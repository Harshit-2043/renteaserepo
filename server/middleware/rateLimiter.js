// RentEase Rate Limiter Middleware (Token Bucket Algorithm)
// Implements PRD Section 4.1 thresholds with in-memory token state tracking.

const buckets = new Map();

// Helper to clean up expired buckets to prevent memory leaks
setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of buckets.entries()) {
    if (now - bucket.lastRefill > 60000) {
      buckets.delete(key);
    }
  }
}, 30000);

/**
 * Configure rate limiter limits
 * @param {string} ip - Client IP
 * @param {string} userId - Auth user ID if logged in
 * @param {string} routeType - 'read', 'mutation', 'search', 'public'
 */
function checkLimit(ip, userId, routeType) {
  const now = Date.now();
  const clientId = userId ? `user:${userId}` : `ip:${ip}`;
  const bucketKey = `${clientId}:${routeType}`;

  // PRD Threshold configurations
  let maxTokens = 5;
  let refillRate = 5; // tokens per second

  if (userId) {
    if (routeType === 'search') {
      maxTokens = 2;
      refillRate = 2;
    } else if (routeType === 'read') {
      maxTokens = 30;
      refillRate = 30;
    } else if (routeType === 'mutation') {
      maxTokens = 10;
      refillRate = 10;
    }
  } else {
    // Unauthenticated limits
    if (routeType === 'search') {
      maxTokens = 2;
      refillRate = 2;
    } else {
      maxTokens = 5;
      refillRate = 5;
    }
  }

  let bucket = buckets.get(bucketKey);

  if (!bucket) {
    bucket = {
      tokens: maxTokens,
      lastRefill: now,
      maxTokens,
      refillRate
    };
    buckets.set(bucketKey, bucket);
    return { allowed: true, retryAfter: 0 };
  }

  // Refill tokens based on elapsed time (in seconds)
  const elapsed = (now - bucket.lastRefill) / 1000;
  bucket.tokens = Math.min(bucket.maxTokens, bucket.tokens + elapsed * bucket.refillRate);
  bucket.lastRefill = now;

  if (bucket.tokens >= 1) {
    bucket.tokens -= 1;
    buckets.set(bucketKey, bucket);
    return { allowed: true, retryAfter: 0 };
  }

  // Calculate retry after time in milliseconds
  const missingTokens = 1 - bucket.tokens;
  const retryAfter = Math.ceil((missingTokens / bucket.refillRate) * 1000);
  return { allowed: false, retryAfter };
}

export function rateLimiter(routeType = 'public') {
  return (req, res, next) => {
    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    // Extract user ID from Supabase Auth token header (added by standard auth middleware)
    const userId = req.user?.id || null;

    const { allowed, retryAfter } = checkLimit(ip, userId, routeType);

    if (!allowed) {
      res.setHeader('Retry-After', retryAfter);
      return res.status(429).json({
        error: 'Too Many Requests',
        message: `Rate limit exceeded. Please retry after ${retryAfter}ms.`,
        retryAfterMs: retryAfter
      });
    }

    next();
  };
}
