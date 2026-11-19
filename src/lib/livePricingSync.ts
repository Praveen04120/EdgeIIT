"use client";

import { useState, useEffect, useCallback } from "react";

export interface CoursePricingCardInfo {
  actualPrice: number;
  discountedPrice: number;
  hasDiscount: boolean;
  courseDiscount: number;
  sellingPrice: number;
  courseCode?: string;
  courseName?: string;
}

const DEFAULT_FALLBACK_PRICING: CoursePricingCardInfo = {
  actualPrice: 1499,
  discountedPrice: 999,
  hasDiscount: true,
  courseDiscount: 500,
  sellingPrice: 999,
};

const BROADCAST_CHANNEL_NAME = "edgeiit_pricing_sync_v1";
const STORAGE_KEY = "edgeiit_pricing_last_sync";

let memoryPricing: Record<string, CoursePricingCardInfo> | null = null;
let lastFetchTimestamp = 0;
const subscribers = new Set<(pricing: Record<string, CoursePricingCardInfo>) => void>();
let broadcastChannel: BroadcastChannel | null = null;
let isInitialized = false;

function notifySubscribers(pricing: Record<string, CoursePricingCardInfo>) {
  memoryPricing = pricing;
  subscribers.forEach((cb) => {
    try {
      cb(pricing);
    } catch (err) {
      console.warn("[Pricing Subscriber Error]:", err);
    }
  });
}

/**
 * Broadcast pricing update across tabs and windows
 */
export function broadcastPricingUpdate(freshPricing?: Record<string, CoursePricingCardInfo>) {
  if (freshPricing) {
    notifySubscribers(freshPricing);
  }

  if (typeof window !== "undefined") {
    // 1. BroadcastChannel for modern zero-latency cross-tab communication
    if (broadcastChannel) {
      try {
        broadcastChannel.postMessage({
          type: "PRICING_UPDATED",
          timestamp: Date.now(),
          pricing: freshPricing || null,
        });
      } catch {
        // ignore
      }
    }

    // 2. Storage event fallback for older browsers or if channel closed
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ timestamp: Date.now() })
      );
    } catch {
      // ignore
    }
  }
}

/**
 * Fetch latest pricing from server with immediate cache invalidation
 */
export async function fetchLivePricing(force = false): Promise<Record<string, CoursePricingCardInfo> | null> {
  const now = Date.now();
  if (!force && memoryPricing && now - lastFetchTimestamp < 8000) {
    return memoryPricing;
  }

  try {
    const res = await fetch(`/api/courses/pricing?t=${now}`, {
      cache: "no-store",
      headers: {
        Pragma: "no-cache",
        "Cache-Control": "no-cache",
      },
    });

    if (!res.ok) return memoryPricing;

    const data = await res.json();
    if (data.success && data.pricing) {
      lastFetchTimestamp = Date.now();
      notifySubscribers(data.pricing);
      return data.pricing;
    }
  } catch (err) {
    console.warn("[Live Pricing Sync Fetch Error]:", err);
  }

  return memoryPricing;
}

/**
 * Initialize event listeners for focus, visibility, and cross-tab broadcasts
 */
function initLivePricingSync() {
  if (isInitialized || typeof window === "undefined") return;
  isInitialized = true;

  // BroadcastChannel setup
  if ("BroadcastChannel" in window) {
    try {
      broadcastChannel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
      broadcastChannel.onmessage = (event) => {
        if (event.data?.type === "PRICING_UPDATED") {
          if (event.data.pricing) {
            notifySubscribers(event.data.pricing);
          } else {
            fetchLivePricing(true);
          }
        }
      };
    } catch (err) {
      console.warn("[BroadcastChannel init error]:", err);
    }
  }

  // Cross-tab storage fallback
  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEY) {
      fetchLivePricing(true);
    }
  });

  // Re-fetch on tab focus if stale
  window.addEventListener("focus", () => {
    if (Date.now() - lastFetchTimestamp > 12000) {
      fetchLivePricing(true);
    }
  });

  // Re-fetch when tab becomes visible if stale
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && Date.now() - lastFetchTimestamp > 12000) {
      fetchLivePricing(true);
    }
  });

  // Quiet background sync every 30 seconds (only when tab is visible)
  setInterval(() => {
    if (typeof document !== "undefined" && document.visibilityState === "visible") {
      if (Date.now() - lastFetchTimestamp > 25000) {
        fetchLivePricing();
      }
    }
  }, 30000);
}

/**
 * Custom React Hook providing live, automatically synchronized batch pricing
 */
export function useLiveCoursePricing(initialMap?: Record<string, CoursePricingCardInfo>) {
  const [pricingMap, setPricingMap] = useState<Record<string, CoursePricingCardInfo>>(
    initialMap || memoryPricing || {}
  );

  useEffect(() => {
    initLivePricingSync();

    // Subscribe to all live updates
    const subscriber = (fresh: Record<string, CoursePricingCardInfo>) => {
      setPricingMap({ ...fresh });
    };

    subscribers.add(subscriber);

    // Initial fetch if we don't have fresh memory pricing
    if (!memoryPricing || Date.now() - lastFetchTimestamp > 15000) {
      fetchLivePricing(true);
    } else {
      setPricingMap({ ...memoryPricing });
    }

    return () => {
      subscribers.delete(subscriber);
    };
  }, []);

  const getPricingForProgram = useCallback(
    (courseKey: string): CoursePricingCardInfo => {
      const cleanKey = (courseKey || "").toUpperCase().replace(/[\s-]+/g, "_");
      return pricingMap[cleanKey] || memoryPricing?.[cleanKey] || DEFAULT_FALLBACK_PRICING;
    },
    [pricingMap]
  );

  return {
    pricingMap,
    getPricingForProgram,
    refreshPricing: () => fetchLivePricing(true),
  };
}
