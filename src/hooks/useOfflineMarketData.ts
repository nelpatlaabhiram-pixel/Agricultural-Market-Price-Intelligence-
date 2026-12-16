import { useCallback, useEffect, useState } from 'react';
import type { CropInfo, CropTrendResponse, MandiPriceListing, MarketLocation } from '../shared/types';

const CACHE_KEY = 'mandipulse_offline_cache_v1';

interface CachedMarketSnapshot {
  crops: CropInfo[];
  markets: MarketLocation[];
  states: string[];
  listings: MandiPriceListing[];
  trendsByCrop: Record<string, CropTrendResponse>;
  syncedAt: string;
}

function readCache(): CachedMarketSnapshot | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as CachedMarketSnapshot;
  } catch {
    return null;
  }
}

function writeCache(snapshot: CachedMarketSnapshot) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function useOfflineMarketData() {
  const initialCache = readCache();
  const [crops, setCrops] = useState<CropInfo[]>(initialCache?.crops || []);
  const [markets, setMarkets] = useState<MarketLocation[]>(initialCache?.markets || []);
  const [states, setStates] = useState<string[]>(initialCache?.states || []);
  const [listings, setListings] = useState<MandiPriceListing[]>(initialCache?.listings || []);
  const [trendsByCrop, setTrendsByCrop] = useState<Record<string, CropTrendResponse>>(
    initialCache?.trendsByCrop || {}
  );
  const [syncedAt, setSyncedAt] = useState<string | null>(initialCache?.syncedAt || null);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [isUsingCachedData, setIsUsingCachedData] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(!initialCache);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const fetchAll = useCallback(async () => {
    setError(null);
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setIsUsingCachedData(true);
      setIsLoading(false);
      return;
    }

    try {
      const [metaRes, pricesRes] = await Promise.all([
        fetch('/api/meta'),
        fetch('/api/prices'),
      ]);

      if (!metaRes.ok || !pricesRes.ok) {
        throw new Error('Unable to reach market server');
      }

      const metaData = (await metaRes.json()) as {
        crops: CropInfo[];
        markets: MarketLocation[];
        states: string[];
      };
      const pricesData = (await pricesRes.json()) as {
        listings: MandiPriceListing[];
        syncedAt: string;
      };

      setCrops(metaData.crops);
      setMarkets(metaData.markets);
      setStates(metaData.states);
      setListings(pricesData.listings);
      setSyncedAt(pricesData.syncedAt);
      setIsUsingCachedData(false);

      const existing = readCache();
      writeCache({
        crops: metaData.crops,
        markets: metaData.markets,
        states: metaData.states,
        listings: pricesData.listings,
        trendsByCrop: existing?.trendsByCrop || {},
        syncedAt: pricesData.syncedAt,
      });
    } catch {
      const cached = readCache();
      if (cached && cached.listings.length > 0) {
        setCrops(cached.crops);
        setMarkets(cached.markets);
        setStates(cached.states);
        setListings(cached.listings);
        setTrendsByCrop(cached.trendsByCrop || {});
        setSyncedAt(cached.syncedAt);
        setIsUsingCachedData(true);
      } else {
        setError('Could not load market rates. Check your connection and retry.');
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  const fetchTrendForCrop = useCallback(async (cropId: string): Promise<CropTrendResponse | null> => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      const cached = readCache();
      return cached?.trendsByCrop?.[cropId] || null;
    }

    try {
      const res = await fetch(`/api/trends/${encodeURIComponent(cropId)}`);
      if (!res.ok) return null;
      const data = (await res.json()) as CropTrendResponse;
      setTrendsByCrop((prev) => {
        const next = { ...prev, [cropId]: data };
        const cached = readCache();
        if (cached) {
          writeCache({ ...cached, trendsByCrop: next });
        }
        return next;
      });
      return data;
    } catch {
      const cached = readCache();
      return cached?.trendsByCrop?.[cropId] || null;
    }
  }, []);

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  useEffect(() => {
    if (isOnline) {
      void fetchAll();
    } else {
      setIsUsingCachedData(true);
    }
  }, [isOnline, fetchAll]);

  return {
    crops,
    markets,
    states,
    listings,
    trendsByCrop,
    syncedAt,
    isOnline,
    isUsingCachedData,
    isLoading,
    error,
    refresh: fetchAll,
    fetchTrendForCrop,
  };
}
