# Product Requirements Document (PRD)
## MandiPulse — Agriculture Market Price Intelligence

**Document Version:** 1.0  
**Last Updated:** December 16, 2026  
**Project Directory:** `C:\Users\nelpa\.gemini\antigravity\scratch\mandipulse`  
**Application Type:** Offline-capable Progressive Web App (PWA) with Express/Node backend  

---

## 1. Product Overview & Vision

**MandiPulse** is an accessible agricultural market intelligence platform designed to help Indian farmers, traders, agricultural cooperatives, and mandi officials discover verified wholesale crop rates, evaluate 7-day and 30-day price trends, calculate true net take-home profit across nearby mandis, and report or verify anomalous market pricing.

### Problem Statement
Farmers and rural traders often face fragmented, delayed, or opaque wholesale market information:
- Mandi rates vary widely across neighboring districts and states, yet comparing only headline modal prices ignores transport distance and mandi commission fees.
- Connectivity in rural areas can be intermittent, making web apps unusable without offline caching.
- Language and literacy barriers limit adoption of English-only dashboards.
- Unverified or stale price quotes erode trust unless community flagging and board verification exist.

### Product Goals
1. **Transparent Daily Price Discovery:** Present verified minimum, modal (average), and maximum wholesale prices across crops, states, districts, and mandis in both **per quintal (100 kg)** and **per kg** units, alongside Minimum Support Price (MSP) benchmarks where applicable.
2. **Actionable Selling Decisions:** Rank nearby mandis by **net take-home profit** after deducting estimated transport cost and mandi fees for a farmer's specific harvest quantity.
3. **Market Timing Intelligence:** Provide 30-day historical trends, 7-day forecasts, demand outlook signals (`High Demand`, `Moderate Demand`, `Surplus Supply`), and configurable target price alerts.
4. **Inclusive Rural UX:** Support 4 Indian-market languages (`English`, `हिन्दी`, `తెలుగు`, `मराठी`), browser voice search (`SpeechRecognition`), and audio readouts (`speechSynthesis`), plus installable offline-first PWA support.
5. **Data Integrity & Governance:** Enable community reporting of incorrect prices and role-based publishing/auditing via a dedicated Data Desk.

---

## 2. Target Users & Roles

MandiPulse defines three authenticated user roles (`UserRole`: `'farmer' | 'reporter' | 'admin'`), while keeping public market browsing accessible without login.

| Role | Persona | Core Capabilities |
| :--- | :--- | :--- |
| **Public / Unauthenticated Visitor** | Visiting farmer, trader, or researcher | Browse & filter live prices, switch units (`quintal`/`kg`) and languages (`en`/`hi`/`te`/`mr`), use voice search & audio readout, view 7d/30d trends, compare nearby markets, submit incorrect-price reports, use offline cached data. |
| **Farmer / Kisan Member (`farmer`)** | Individual farmer or FPO member | All public capabilities plus creating, viewing, and deleting personal **Smart Price Alerts** (up to 25 active alerts) via SMS, WhatsApp, or Push notification channels. |
| **Verified Market Reporter (`reporter`)** | Accredited mandi enumerator / cooperative reporter | All farmer capabilities plus publishing and updating daily crop rates (`minPrice`, `modalPrice`, `maxPrice`, `arrivalsTonnes`, `variety`) in the **Data Desk**. |
| **Mandi Board Admin (`admin`)** | Agricultural marketing board moderator | All reporter capabilities plus inspecting the **Incorrect Price Report** queue and resolving reports (`verify_update` with corrected modal rate or `dismiss`). |

---

## 3. Supported Domain Coverage (Initial Seed Catalog)

### 3.1 Crops (`CROPS` in `server/data.ts`)
- **Grains:** Wheat (`Sharbati / Lokwan`, MSP ₹2,275/q), Rice / Paddy (`Sona Masoori / Grade-A`, MSP ₹2,300/q), Maize (`Yellow Dry Hybrid`, MSP ₹2,225/q)
- **Fiber:** Cotton (`Long Staple H-4`, MSP ₹7,121/q)
- **Vegetables:** Tomato (`Desi Hybrid Red`), Onion (`Nasik Red / Garwa`)
- **Oilseeds:** Soybean (`Yellow Bold JS-335`, MSP ₹4,892/q)
- **Spices:** Turmeric (`Salem / Nizamabad Finger`)

### 3.2 Markets (`MARKETS` in `server/data.ts`)
Covers 8 major mandis across 5 states (`Maharashtra`, `Telangana`, `Madhya Pradesh`, `Punjab`, `Gujarat`), each configured with `distanceKm`, `mandiFeePercent`, `transportPerKmPerQuintal`, and `verifiedBoard` metadata:
- Lasalgaon APMC (Nashik, MH)
- Pune Gultekdi Market (Pune, MH)
- Warangal Enumamula Mandi (Warangal, TS)
- Nizamabad Agricultural Market (Nizamabad, TS)
- Indore Devi Ahilya Mandi (Indore, MP)
- Sehore Grain Mandi (Sehore, MP)
- Khanna Asia Grain Market (Ludhiana, PB)
- Rajkot Bedi APMC (Rajkot, GJ)

---

## 4. Functional Requirements

### 4.1 Today's Prices (`prices` view in `src/App.tsx`)
- **Multi-dimensional Filtering:** Filter listings by Crop, State, cascading District, cascading Mandi, and free-text search across market name, district, state, variety, and localized crop names (`en`, `hi`, `te`, `mr`).
- **Unit Toggle:** Switch seamlessly between **Per Quintal (100 kg)** and **Per Kilogram (1 kg)** (`quintalPrice / 100`).
- **Price Card Details:** Display crop thumbnail, variety, market/district/state, verified source badge, relative update timestamp, Min / Modal (Avg) / Max prices, day-over-day percentage change (`changePercent`), arrivals volume in tonnes, and MSP comparison when defined.
- **Flag Inaccurate Data:** Every listing provides a "Report Incorrect Price" action opening `ReportPriceModal`.

### 4.2 Multilingual, Voice Search & Audio Readout (`src/i18n/translations.ts`, `src/hooks/useSpeech.ts`)
- **Supported Languages:** English (`en-IN`), Hindi (`hi-IN`), Telugu (`te-IN`), and Marathi (`mr-IN`).
- **Voice Search:** Uses the Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) configured to the active language locale, populating the search query automatically. Gracefully notifies users if unsupported or unclear.
- **Text-to-Speech (Listen):** Uses `window.speechSynthesis` (at `0.92` rate in the active language) to read out individual crop price cards, trend summaries, and nearby market recommendations.

### 4.3 Trends & Smart Price Alerts (`src/components/TrendsAndAlertsView.tsx`, `src/components/PriceTrendChart.tsx`)
- **Interactive Trend Visualization:** Toggle between **7-day** and **30-day** windows showing `history30d` and `forecast7d` series (`minPrice`, `modalPrice`, `maxPrice`).
- **Market Signals:** Display `demandOutlook` (`High Demand`, `Moderate Demand`, `Surplus Supply`), 7-day and 30-day percentage changes, and a localized/human-readable `forecastSummary`.
- **Smart Price Alerts (Authenticated):**
  - Signed-in users can set alerts for a selected crop and mandi with a `targetPriceQuintal` (₹100–₹1,00,000), condition (`above` / `below`), and delivery channel (`whatsapp`, `sms`, `push`).
  - Users can view and delete their active alerts (capped at 25 alerts per user).

### 4.4 Nearby Markets Profit Calculator (`src/components/NearbyMarketsView.tsx`)
- **Quantity Input:** Users enter harvest quantity in quintals (default `25`).
- **Net Profit Calculation per Mandi:**
  - `grossRevenue = modalPrice * quantityQuintals`
  - `transportCost = Math.round(distanceKm * transportPerKmPerQuintal * quantityQuintals)`
  - `mandiFee = Math.round((grossRevenue * mandiFeePercent) / 100)`
  - `netTakeHome = grossRevenue - transportCost - mandiFee`
- **Ranking & Insights:** Sorts mandis by highest `netTakeHome`, highlights the **Best Return** market, and computes the monetary advantage over the geographically closest mandi.

### 4.5 Data Desk & Anti-Fraud Moderation (`src/components/DataDeskView.tsx`, `src/components/ReportPriceModal.tsx`)
- **Community Fraud Reporting (Public, Rate-Limited):**
  - Users can report a listing with reason codes: `price_too_high`, `price_too_low`, `stale_date`, or `wrong_grade`, an optional `suggestedPriceModal` (₹100–₹1,00,000), and notes (up to 280 chars).
- **Daily Rate Publishing (`reporter` & `admin` only):**
  - Publish or update a `(cropId, marketId)` listing with strict validation: `100 <= minPrice <= modalPrice <= maxPrice <= 100000` and `1 <= arrivalsTonnes <= 50000`.
  - Automatically recalculates `prevModalPrice`, `changePercent`, timestamp, and verified badge (`Verified Reporter` or `Admin Verified Rate`).
- **Admin Moderation Queue (`admin` only):**
  - View all `pending`, `verified_updated`, and `dismissed` price reports.
  - Resolve reports via `verify_update` (optionally correcting the listing's modal price, adjusting min/max bounds if needed, and stamping `Admin Audited Rate`) or `dismiss`.

### 4.6 Offline-First PWA & Caching (`vite.config.ts`, `src/hooks/useOfflineMarketData.ts`, `src/components/PWAInstallControl.tsx`)
- **Installability:** Configured via `vite-plugin-pwa` with manifest (`display: 'standalone'`, `theme_color: '#14532D'`), 192px/512px/maskable icons, and an in-app install prompt (`usePWAInstall`).
- **Service Worker Caching:** Workbox `NetworkFirst` runtime caching (3s timeout, up to 50 entries, 7-day expiration) for `/api/(prices|markets|trends).*`.
- **Client Snapshot Persistence:** Saves `crops`, `markets`, `states`, `listings`, `trendsByCrop`, and `syncedAt` in `localStorage` (`mandipulse_offline_cache_v1`). When offline or unreachable, displays an offline banner with last-synced timestamp using cached data.

### 4.7 Passwordless Phone + OTP Authentication (`src/components/AuthModal.tsx`, `server.ts`)
- **OTP Flow:**
  - Normalizes Indian 10-digit (`^[6-9]`) and international 10–14 digit phone numbers.
  - Supports role selection (`farmer`, `reporter`, `admin`) and optional display name during sign-in.
  - Generates a 6-digit OTP stored as an HMAC-SHA256 hash with a 5-minute TTL and max 5 verification attempts.
  - Includes a sandbox preview OTP mode when `SMS_PROVIDER_ENABLED !== 'true'`.
- **Session Management:**
  - Issues HMAC-SHA256 signed bearer tokens (`12h` expiration) containing pseudonymous `usr_<hmac>` ID and masked phone (`•••• XXXX`).
  - Client stores auth token and user strictly in React memory (never `localStorage`) to protect session credentials.

---

## 5. Non-Functional Requirements

### 5.1 Security & Privacy
- **No Raw Phone Persistence/Exposure:** Derives pseudonymous user IDs via HMAC-SHA256 and returns only `maskedPhone`.
- **Input Sanitization:** Strips `<` / `>`, control characters, and enforces max string lengths on all API inputs.
- **Rate Limiting:** Sliding-window in-memory rate limits:
  - OTP requests: 8/5min per IP, 3/2min per phone number.
  - OTP verification: 15/5min per IP, max 5 failed attempts per challenge.
  - Fraud reports: 6/5min per IP.
- **HTTP Security Headers:** Sets `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Cache-Control: no-store` (with `public, max-age=300` on `/api/meta`).
- **Role-Based Access Control (RBAC):** Enforced server-side via `requireAuth` and `requireRole` middleware.

### 5.2 Performance & Reliability
- Works gracefully under offline or high-latency rural network conditions via `localStorage` snapshot fallback and Workbox `NetworkFirst` caching.
- Clean typography (`DM Sans`, `Plus Jakarta Sans`, `JetBrains Mono`) and high-contrast accessible UI built with Tailwind CSS v4 and `lucide-react`.

---

## 6. Technical Architecture

| Layer | Technology | Key Files |
| :--- | :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, `vite-plugin-pwa`, `lucide-react` | [src/App.tsx](file:///C:/Users/nelpa/.gemini/antigravity/scratch/mandipulse/src/App.tsx), [vite.config.ts](file:///C:/Users/nelpa/.gemini/antigravity/scratch/mandipulse/vite.config.ts) |
| **Shared Types** | TypeScript interfaces | [src/shared/types.ts](file:///C:/Users/nelpa/.gemini/antigravity/scratch/mandipulse/src/shared/types.ts) |
| **Backend Server** | Node.js, Express 4, `tsx`, `node:crypto` | [server.ts](file:///C:/Users/nelpa/.gemini/antigravity/scratch/mandipulse/server.ts) |
| **Data Layer** | In-memory arrays & Maps seeded from static catalog | [server/data.ts](file:///C:/Users/nelpa/.gemini/antigravity/scratch/mandipulse/server/data.ts) |
| **AI SDK (Configured)** | `@google/genai` (`GEMINI_API_KEY` in `.env.example`) | [package.json](file:///C:/Users/nelpa/.gemini/antigravity/scratch/mandipulse/package.json), [.env.example](file:///C:/Users/nelpa/.gemini/antigravity/scratch/mandipulse/.env.example) |

---

## 7. API Specification

| Method & Endpoint | Auth / Role | Purpose |
| :--- | :--- | :--- |
| `GET /api/health` | Public | Health check returning status and ISO timestamp |
| `GET /api/meta` | Public | Returns `crops`, `markets`, and sorted `states` |
| `GET /api/prices` | Public | Filterable listings (`cropId`, `state`, `district`, `marketId`, `q`) |
| `GET /api/trends/:cropId` | Public | Returns 30d history, 7d forecast, and demand outlook for a crop |
| `POST /api/auth/request-otp` | Public (rate-limited) | Initiates 6-digit OTP challenge for phone + role |
| `POST /api/auth/verify-otp` | Public (rate-limited) | Verifies OTP and issues signed 12h bearer token |
| `GET /api/auth/me` | Authenticated | Returns verified `AuthUser` profile |
| `GET /api/alerts` | Authenticated | Lists authenticated user's price alerts |
| `POST /api/alerts` | Authenticated | Creates a price alert (max 25 per user) |
| `DELETE /api/alerts/:id` | Authenticated | Deletes a specific alert owned by the user |
| `POST /api/reports/incorrect-price` | Public (rate-limited) | Submits an incorrect-price report to the review queue |
| `POST /api/prices` | `reporter` or `admin` | Publishes or updates daily mandi prices |
| `GET /api/admin/reports` | `admin` | Lists all submitted incorrect-price reports |
| `PATCH /api/admin/reports/:id` | `admin` | Resolves a report (`verify_update` or `dismiss`) |

---

## 8. Current Limitations & Recommended Roadmap

### Current Prototype / MVP Boundaries
1. **In-Memory Persistence:** Listings, alerts, OTP challenges, rate limits, and fraud reports reset on server restart (`server.ts`).
2. **Simulated Market Feed & Auth Roles:** Seeded catalog data (`server/data.ts`) and self-selected demo roles (`farmer` / `reporter` / `admin`) during OTP login; sandbox OTP preview when `SMS_PROVIDER_ENABLED` is not `'true'`.
3. **Alert Dispatch & AI Integration:** Price alerts are stored per user, and `@google/genai` is declared in `package.json`, but live outbound WhatsApp/SMS/Push dispatchers and Gemini-powered advisory endpoints are not yet wired into `server.ts`.

### Roadmap (Next Milestones)
- **Phase 1 — Persistence & Security Hardening:** Migrate in-memory stores to PostgreSQL/SQLite; restrict `reporter`/`admin` elevation to verified board allowlists or invite codes; enforce persistent `SESSION_SECRET` and `OTP_SECRET`.
- **Phase 2 — Live Data & Notification Dispatch:** Integrate Agmarknet / e-NAM market feeds and a background job to evaluate and dispatch `PriceAlert` notifications via SMS, WhatsApp, and Web Push.
- **Phase 3 — Gemini AI Intelligence:** Leverage `@google/genai` (`GEMINI_API_KEY`) on the server for localized crop-selling advisories, natural-language price Q&A, and automated anomaly detection on submitted rates.
- **Phase 4 — Geolocation & Expanded Coverage:** Use device geolocation to compute real driving distances for Nearby Markets and expand crop/mandi coverage nationwide.
