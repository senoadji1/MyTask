import type { NextRequest } from "next/server";
import { AppError } from "@/server/errors/app-error";

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

interface RateLimitState {
  store: Map<string, RateLimitEntry>;
  lastCleanupAt: number;
}

export interface RateLimitOptions {
  maxRequests?: number;
  windowMs?: number;
}

const DEFAULT_MAX_REQUESTS = 10;
const DEFAULT_WINDOW_MS = 60_000;
const MAX_STORE_SIZE = 5_000;

const globalForRateLimit = globalThis as unknown as {
  __rateLimitState?: RateLimitState;
};

function getRateLimitState(): RateLimitState {
  if (!globalForRateLimit.__rateLimitState) {
    globalForRateLimit.__rateLimitState = {
      store: new Map<string, RateLimitEntry>(),
      lastCleanupAt: Date.now(),
    };
  }
  return globalForRateLimit.__rateLimitState;
}

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const firstIp = forwarded.split(",")[0]?.trim();
    if (firstIp) {
      return firstIp;
    }
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp || "unknown";
}

function cleanupStore(state: RateLimitState, now: number, windowMs: number): void {
  const shouldSweep =
    now - state.lastCleanupAt >= windowMs || state.store.size >= MAX_STORE_SIZE;

  if (!shouldSweep) {
    return;
  }

  for (const [key, entry] of state.store) {
    if (entry.resetAt <= now) {
      state.store.delete(key);
    }
  }
  state.lastCleanupAt = now;

  while (state.store.size >= MAX_STORE_SIZE) {
    const oldestKey = state.store.keys().next().value;
    if (oldestKey === undefined) {
      break;
    }
    state.store.delete(oldestKey);
  }
}

export function enforceRateLimit(
  request: NextRequest,
  routeKey: string,
  options: RateLimitOptions = {},
): void {
  const maxRequests = options.maxRequests ?? DEFAULT_MAX_REQUESTS;
  const windowMs = options.windowMs ?? DEFAULT_WINDOW_MS;
  const now = Date.now();
  const state = getRateLimitState();
  const key = `${routeKey}:${getClientIp(request)}`;

  const existing = state.store.get(key);

  if (!existing || existing.resetAt <= now) {
    if (existing) {
      state.store.delete(key);
    }
    cleanupStore(state, now, windowMs);
    state.store.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }

  if (existing.count >= maxRequests) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((existing.resetAt - now) / 1000),
    );
    throw AppError.tooManyRequests(
      "Terlalu banyak percobaan. Silakan coba lagi nanti.",
      retryAfterSeconds,
    );
  }

  existing.count += 1;
}
