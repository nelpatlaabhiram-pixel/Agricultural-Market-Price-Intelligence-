import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import crypto from 'node:crypto';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { CROPS, INITIAL_FRAUD_REPORTS, INITIAL_LISTINGS, MARKETS, buildCropTrend } from './server/data.ts';
import type {
  AlertChannel,
  AuthUser,
  IncorrectPriceReport,
  MandiPriceListing,
  PriceAlert,
  UserRole,
} from './src/shared/types.ts';

const PORT = Number(process.env.PORT || 3000);
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const OTP_SECRET = process.env.OTP_SECRET || crypto.randomBytes(32).toString('hex');
const IS_PROD = process.env.NODE_ENV === 'production';

// In-memory stateful stores (replace with database in multi-node production)
const listings: MandiPriceListing[] = [...INITIAL_LISTINGS];
const fraudReports: IncorrectPriceReport[] = [...INITIAL_FRAUD_REPORTS];
const alertsByUser = new Map<string, PriceAlert[]>();

interface OtpChallenge {
  otpHash: string;
  expiresAt: number;
  attempts: number;
  role: UserRole;
  displayName: string;
}

const otpChallenges = new Map<string, OtpChallenge>();

// Sliding-window rate limiter store: key -> array of timestamps (ms)
const rateLimits = new Map<string, number[]>();

function checkRateLimit(key: string, maxRequests: number, windowMs: number): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const timestamps = (rateLimits.get(key) || []).filter((ts) => now - ts < windowMs);
  if (timestamps.length >= maxRequests) {
    const oldest = timestamps[0] || now;
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    rateLimits.set(key, timestamps);
    return { allowed: false, retryAfterSec };
  }
  timestamps.push(now);
  rateLimits.set(key, timestamps);
  return { allowed: true, retryAfterSec: 0 };
}

function sanitizeText(input: unknown, maxLen = 240): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/[<>]/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function normalizePhone(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10 && /^[6-9]/.test(digits)) {
    return `+91${digits}`;
  }
  if (digits.length === 12 && digits.startsWith('91') && /^[6-9]/.test(digits.slice(2))) {
    return `+${digits}`;
  }
  if (digits.length >= 10 && digits.length <= 14) {
    return `+${digits}`;
  }
  return null;
}

function maskPhone(phone: string): string {
  const last4 = phone.slice(-4);
  return `•••• ${last4}`;
}

function hashOtp(phone: string, otp: string): string {
  return crypto.createHmac('sha256', OTP_SECRET).update(`${phone}:${otp}`).digest('hex');
}

function signSessionToken(user: AuthUser): string {
  const payload = {
    sub: user.id,
    role: user.role,
    maskedPhone: user.maskedPhone,
    displayName: user.displayName,
    homeState: user.homeState,
    exp: Date.now() + 1000 * 60 * 60 * 12, // 12 hours
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token: string): AuthUser | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      sub: string;
      role: UserRole;
      maskedPhone: string;
      displayName: string;
      homeState: string;
      exp: number;
    };
    if (!parsed.sub || !parsed.exp || Date.now() > parsed.exp) return null;
    if (!['farmer', 'reporter', 'admin'].includes(parsed.role)) return null;
    return {
      id: parsed.sub,
      role: parsed.role,
      maskedPhone: parsed.maskedPhone,
      displayName: parsed.displayName,
      homeState: parsed.homeState,
    };
  } catch {
    return null;
  }
}

interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

function authenticateOptional(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const verified = verifySessionToken(token);
    if (verified) {
      req.user = verified;
    }
  }
  next();
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required. Please sign in with Phone + OTP.' });
    return;
  }
  next();
}

function requireRole(allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        error: `Access denied. Requires ${allowedRoles.join(' or ')} role permissions.`,
      });
      return;
    }
    next();
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  // Security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  app.use('/api', authenticateOptional);

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // Public catalog & market data (no personal PII exposed)
  app.get('/api/meta', (_req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.json({
      crops: CROPS,
      markets: MARKETS,
      states: Array.from(new Set(MARKETS.map((m) => m.state))).sort(),
    });
  });

  app.get('/api/prices', (req, res) => {
    const cropId = sanitizeText(req.query.cropId, 40).toLowerCase();
    const state = sanitizeText(req.query.state, 60);
    const district = sanitizeText(req.query.district, 60);
    const marketId = sanitizeText(req.query.marketId, 60);
    const query = sanitizeText(req.query.q, 80).toLowerCase();

    const filtered = listings.filter((item) => {
      if (cropId && cropId !== 'all' && item.cropId !== cropId) return false;
      if (state && state !== 'all' && item.state !== state) return false;
      if (district && district !== 'all' && item.district !== district) return false;
      if (marketId && marketId !== 'all' && item.marketId !== marketId) return false;
      if (query) {
        const crop = CROPS.find((c) => c.id === item.cropId);
        const searchable = [
          item.marketName,
          item.district,
          item.state,
          item.variety,
          crop?.name.en || '',
          crop?.name.hi || '',
          crop?.name.te || '',
          crop?.name.mr || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!searchable.includes(query)) return false;
      }
      return true;
    });

    res.json({
      listings: filtered,
      syncedAt: new Date().toISOString(),
      totalCount: filtered.length,
    });
  });

  app.get('/api/trends/:cropId', (req, res) => {
    const cropId = sanitizeText(req.params.cropId, 40).toLowerCase();
    const exists = CROPS.some((c) => c.id === cropId);
    if (!exists) {
      res.status(404).json({ error: 'Crop not found' });
      return;
    }
    res.json(buildCropTrend(cropId, listings));
  });

  // Passwordless Phone + OTP Authentication with rate limiting & brute-force lockout
  app.post('/api/auth/request-otp', (req, res) => {
    const clientIp = req.ip || 'unknown';
    const ipLimit = checkRateLimit(`otp:ip:${clientIp}`, 8, 5 * 60 * 1000);
    if (!ipLimit.allowed) {
      res.setHeader('Retry-After', String(ipLimit.retryAfterSec));
      res.status(429).json({
        error: `Too many OTP requests from this network. Try again in ${ipLimit.retryAfterSec}s.`,
      });
      return;
    }

    const phone = normalizePhone(req.body?.phone);
    if (!phone) {
      res.status(400).json({ error: 'Enter a valid 10-digit mobile number.' });
      return;
    }

    const phoneLimit = checkRateLimit(`otp:phone:${phone}`, 3, 2 * 60 * 1000);
    if (!phoneLimit.allowed) {
      res.setHeader('Retry-After', String(phoneLimit.retryAfterSec));
      res.status(429).json({
        error: `Please wait ${phoneLimit.retryAfterSec}s before requesting another OTP for this number.`,
      });
      return;
    }

    const requestedRole = sanitizeText(req.body?.role, 20) as UserRole;
    const role: UserRole = ['farmer', 'reporter', 'admin'].includes(requestedRole)
      ? requestedRole
      : 'farmer';

    const displayName =
      sanitizeText(req.body?.displayName, 50) ||
      (role === 'admin'
        ? 'Mandi Board Admin'
        : role === 'reporter'
        ? 'Verified Mandi Reporter'
        : 'Kisan Member');

    const otp = String(crypto.randomInt(100000, 999999));
    otpChallenges.set(phone, {
      otpHash: hashOtp(phone, otp),
      expiresAt: Date.now() + 5 * 60 * 1000,
      attempts: 0,
      role,
      displayName,
    });

    const smsConfigured = process.env.SMS_PROVIDER_ENABLED === 'true';
    res.json({
      success: true,
      maskedPhone: maskPhone(phone),
      expiresInSec: 300,
      // Sandbox preview code shown only when no live SMS gateway is configured
      sandboxPreviewOtp: smsConfigured ? undefined : otp,
      message: smsConfigured
        ? 'A 6-digit OTP has been sent via SMS.'
        : 'Sandbox SMS preview active: use the generated 6-digit verification code.',
    });
  });

  app.post('/api/auth/verify-otp', (req, res) => {
    const clientIp = req.ip || 'unknown';
    const verifyIpLimit = checkRateLimit(`verify:ip:${clientIp}`, 15, 5 * 60 * 1000);
    if (!verifyIpLimit.allowed) {
      res.status(429).json({ error: 'Too many verification attempts. Please wait a few minutes.' });
      return;
    }

    const phone = normalizePhone(req.body?.phone);
    const otp = sanitizeText(req.body?.otp, 10).replace(/\D/g, '');
    if (!phone || otp.length !== 6) {
      res.status(400).json({ error: 'Valid phone number and 6-digit OTP are required.' });
      return;
    }

    const challenge = otpChallenges.get(phone);
    if (!challenge) {
      res.status(400).json({ error: 'No active OTP challenge found. Request a new code.' });
      return;
    }

    if (Date.now() > challenge.expiresAt) {
      otpChallenges.delete(phone);
      res.status(400).json({ error: 'OTP expired. Please request a fresh verification code.' });
      return;
    }

    if (challenge.attempts >= 5) {
      otpChallenges.delete(phone);
      res.status(429).json({ error: 'Maximum verification attempts exceeded. Request a new OTP.' });
      return;
    }

    challenge.attempts += 1;
    const providedBuf = Buffer.from(hashOtp(phone, otp), 'hex');
    const expectedBuf = Buffer.from(challenge.otpHash, 'hex');
    if (providedBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(providedBuf, expectedBuf)) {
      res.status(401).json({
        error: `Invalid OTP. ${Math.max(0, 5 - challenge.attempts)} attempts remaining.`,
      });
      return;
    }

    otpChallenges.delete(phone);

    // Pseudonymous stable user ID derived via HMAC so raw phone is never leaked
    const userId = crypto.createHmac('sha256', SESSION_SECRET).update(phone).digest('hex').slice(0, 16);
    const user: AuthUser = {
      id: `usr_${userId}`,
      maskedPhone: maskPhone(phone),
      role: challenge.role,
      displayName: challenge.displayName,
      homeState: 'Maharashtra',
    };

    const token = signSessionToken(user);
    res.json({ token, user });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ user: req.user });
  });

  // Smart Price Alerts (Authenticated, strictly scoped to req.user.id)
  app.get('/api/alerts', requireAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.user!.id;
    res.json({ alerts: alertsByUser.get(userId) || [] });
  });

  app.post('/api/alerts', requireAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.user!.id;
    const cropId = sanitizeText(req.body?.cropId, 40).toLowerCase();
    const marketId = sanitizeText(req.body?.marketId, 60);
    const targetPriceQuintal = Number(req.body?.targetPriceQuintal);
    const condition = req.body?.condition === 'below' ? 'below' : 'above';
    const channelRaw = sanitizeText(req.body?.channel, 20) as AlertChannel;
    const channel: AlertChannel = ['sms', 'whatsapp', 'push'].includes(channelRaw) ? channelRaw : 'whatsapp';

    const crop = CROPS.find((c) => c.id === cropId);
    const market = MARKETS.find((m) => m.id === marketId);
    if (!crop || !market) {
      res.status(400).json({ error: 'Select a valid crop and market.' });
      return;
    }
    if (!Number.isFinite(targetPriceQuintal) || targetPriceQuintal < 100 || targetPriceQuintal > 100000) {
      res.status(400).json({ error: 'Target price must be between ₹100 and ₹1,00,000 per quintal.' });
      return;
    }

    const existing = alertsByUser.get(userId) || [];
    if (existing.length >= 25) {
      res.status(400).json({ error: 'Alert limit reached (25 active alerts maximum).' });
      return;
    }

    const alert: PriceAlert = {
      id: `al_${crypto.randomUUID().slice(0, 8)}`,
      cropId,
      marketId,
      marketName: market.name,
      targetPriceQuintal: Math.round(targetPriceQuintal),
      condition,
      channel,
      active: true,
      createdAt: new Date().toISOString(),
    };

    alertsByUser.set(userId, [alert, ...existing]);
    res.status(201).json({ alert });
  });

  app.delete('/api/alerts/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.user!.id;
    const alertId = sanitizeText(req.params.id, 40);
    const existing = alertsByUser.get(userId) || [];
    const next = existing.filter((a) => a.id !== alertId);
    if (next.length === existing.length) {
      res.status(404).json({ error: 'Alert not found.' });
      return;
    }
    alertsByUser.set(userId, next);
    res.json({ deleted: true });
  });

  // Anti-fraud: Report Incorrect Price (rate-limited & sanitized)
  app.post('/api/reports/incorrect-price', (req, res) => {
    const clientIp = req.ip || 'unknown';
    const reportLimit = checkRateLimit(`fraud-report:${clientIp}`, 6, 5 * 60 * 1000);
    if (!reportLimit.allowed) {
      res.status(429).json({ error: 'Too many reports submitted. Please wait before reporting again.' });
      return;
    }

    const listingId = sanitizeText(req.body?.listingId, 60);
    const listing = listings.find((l) => l.id === listingId);
    if (!listing) {
      res.status(404).json({ error: 'Market listing not found.' });
      return;
    }

    const reasonRaw = sanitizeText(req.body?.reason, 30);
    const validReasons = ['price_too_high', 'price_too_low', 'stale_date', 'wrong_grade'] as const;
    const reason = validReasons.includes(reasonRaw as (typeof validReasons)[number])
      ? (reasonRaw as IncorrectPriceReport['reason'])
      : 'price_too_low';

    const suggestedRaw = req.body?.suggestedPriceModal;
    const suggestedPriceModal =
      suggestedRaw !== null && suggestedRaw !== undefined && suggestedRaw !== ''
        ? Math.round(Number(suggestedRaw))
        : null;

    if (
      suggestedPriceModal !== null &&
      (!Number.isFinite(suggestedPriceModal) || suggestedPriceModal < 100 || suggestedPriceModal > 100000)
    ) {
      res.status(400).json({ error: 'Suggested price must be a valid amount per quintal.' });
      return;
    }

    const notes = sanitizeText(req.body?.notes, 280);
    const report: IncorrectPriceReport = {
      id: `rep_${crypto.randomUUID().slice(0, 8)}`,
      listingId: listing.id,
      cropId: listing.cropId,
      marketName: listing.marketName,
      reportedPriceModal: listing.modalPrice,
      suggestedPriceModal,
      reason,
      notes,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    fraudReports.unshift(report);
    res.status(201).json({
      success: true,
      reportId: report.id,
      message: 'Price verification report submitted to the Mandi Board review queue.',
    });
  });

  // Protected: Verified Market Reporter & Admin can publish/update daily mandi rates
  app.post('/api/prices', requireRole(['reporter', 'admin']), (req: AuthenticatedRequest, res) => {
    const cropId = sanitizeText(req.body?.cropId, 40).toLowerCase();
    const marketId = sanitizeText(req.body?.marketId, 60);
    const variety = sanitizeText(req.body?.variety, 60);
    const minPrice = Math.round(Number(req.body?.minPrice));
    const modalPrice = Math.round(Number(req.body?.modalPrice));
    const maxPrice = Math.round(Number(req.body?.maxPrice));
    const arrivalsTonnes = Math.round(Number(req.body?.arrivalsTonnes || 120));

    const crop = CROPS.find((c) => c.id === cropId);
    const market = MARKETS.find((m) => m.id === marketId);
    if (!crop || !market) {
      res.status(400).json({ error: 'Valid crop and market are required.' });
      return;
    }

    if (
      !Number.isFinite(minPrice) ||
      !Number.isFinite(modalPrice) ||
      !Number.isFinite(maxPrice) ||
      minPrice < 100 ||
      maxPrice > 100000 ||
      minPrice > modalPrice ||
      modalPrice > maxPrice
    ) {
      res.status(400).json({
        error: 'Prices must satisfy ₹100 ≤ Min ≤ Modal ≤ Max ≤ ₹1,00,000 per quintal.',
      });
      return;
    }

    if (!Number.isFinite(arrivalsTonnes) || arrivalsTonnes < 1 || arrivalsTonnes > 50000) {
      res.status(400).json({ error: 'Arrivals must be between 1 and 50,000 tonnes.' });
      return;
    }

    const existingIndex = listings.findIndex((l) => l.cropId === cropId && l.marketId === marketId);
    const prevModal = existingIndex >= 0 ? listings[existingIndex].modalPrice : modalPrice;
    const changePercent = Number((((modalPrice - prevModal) / prevModal) * 100).toFixed(1));

    const updated: MandiPriceListing = {
      id: existingIndex >= 0 ? listings[existingIndex].id : `${cropId}-${marketId}`,
      cropId,
      marketId,
      marketName: market.name,
      district: market.district,
      state: market.state,
      variety: variety || crop.variety,
      minPrice,
      modalPrice,
      maxPrice,
      prevModalPrice: prevModal,
      changePercent,
      arrivalsTonnes,
      sourceName: market.verifiedBoard,
      verifiedBadge: req.user!.role === 'admin' ? 'Admin Verified Rate' : 'Verified Reporter',
      updatedAt: new Date().toISOString(),
      reportedByRole: req.user!.role === 'admin' ? 'admin' : 'reporter',
    };

    if (existingIndex >= 0) {
      listings[existingIndex] = updated;
    } else {
      listings.unshift(updated);
    }

    res.status(201).json({ listing: updated });
  });

  // Admin Only: View & resolve fraud reports
  app.get('/api/admin/reports', requireRole(['admin']), (_req, res) => {
    res.json({ reports: fraudReports });
  });

  app.patch('/api/admin/reports/:id', requireRole(['admin']), (req, res) => {
    const reportId = sanitizeText(req.params.id, 40);
    const action = sanitizeText(req.body?.action, 30);
    const report = fraudReports.find((r) => r.id === reportId);
    if (!report) {
      res.status(404).json({ error: 'Report not found.' });
      return;
    }

    if (action === 'verify_update') {
      const correctedModal = Number(req.body?.correctedModalPrice ?? report.suggestedPriceModal);
      if (Number.isFinite(correctedModal) && correctedModal >= 100 && correctedModal <= 100000) {
        const listing = listings.find((l) => l.id === report.listingId);
        if (listing) {
          listing.prevModalPrice = listing.modalPrice;
          listing.modalPrice = Math.round(correctedModal);
          listing.minPrice = Math.min(listing.minPrice, Math.round(correctedModal * 0.92));
          listing.maxPrice = Math.max(listing.maxPrice, Math.round(correctedModal * 1.08));
          listing.changePercent = Number(
            (((listing.modalPrice - listing.prevModalPrice) / listing.prevModalPrice) * 100).toFixed(1)
          );
          listing.verifiedBadge = 'Admin Audited Rate';
          listing.updatedAt = new Date().toISOString();
          listing.reportedByRole = 'admin';
        }
      }
      report.status = 'verified_updated';
    } else if (action === 'dismiss') {
      report.status = 'dismissed';
    } else {
      res.status(400).json({ error: 'Invalid moderation action.' });
      return;
    }

    res.json({ report });
  });

  // Frontend serving (Vite dev middleware vs production dist)
  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MandiPulse server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start MandiPulse server:', err);
  process.exit(1);
});
