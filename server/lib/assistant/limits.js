// server/lib/assistant/limits.js
// Rate limiting for the Guild Assistant.
// Salted-hash allow() counters plus a global daily cap as your cost valve.
// The in-memory store is per warm instance — treat it as a burst guard only.
// For production behind a load balancer, back this with Redis.

import { createHmac, timingSafeEqual } from 'crypto'

const DAY_MS = 24 * 60 * 60 * 1000

// Salt from env; never commit it. If missing, fall back to a dev default.
const SALT = process.env.LIMIT_SALT || 'agu-assistant-dev-salt-change-me'

// In-memory counters: key -> { count, windowStart }
const counters = new Map()

// Hash a client identifier with the salt so raw IPs/ids are not stored.
function hashKey(key) {
  return createHmac('sha256', SALT).update(key).digest('hex')
}

// allow(key, limit, windowMs) -> { allowed: boolean, remaining: number, resetAt: number }
// Returns true if the request is within the limit. Increments the counter.
export function allow(key, limit, windowMs = DAY_MS) {
  const hashed = hashKey(key)
  const now = Date.now()
  const entry = counters.get(hashed)

  if (!entry || now - entry.windowStart >= windowMs) {
    counters.set(hashed, { count: 1, windowStart: now })
    return { allowed: true, remaining: limit - 1, resetAt: now + windowMs }
  }

  if (entry.count >= limit) {
    return { allowed: false, remaining: 0, resetAt: entry.windowStart + windowMs }
  }

  entry.count += 1
  return { allowed: true, remaining: limit - entry.count, resetAt: entry.windowStart + windowMs }
}

// Reset all counters (mostly for tests)
export function resetCounters() {
  counters.clear()
}

// Default limits (overridable via env)
export const VISITOR_LIMIT_PER_10MIN = parseInt(process.env.ASSISTANT_MAX_PER_10MIN || '40', 10)
export const GLOBAL_DAILY_CAP = parseInt(process.env.ASSISTANT_GLOBAL_DAILY || '500', 10)