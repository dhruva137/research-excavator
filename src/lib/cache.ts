import { Redis } from '@upstash/redis'

// Initialize Redis only if the env vars exist, allowing the app to gracefully fallback if missing
const getRedisClient = () => {
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    return new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN,
    })
  }
  return null
}

export const redis = getRedisClient()

export async function withCache<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttlSeconds: number = 3600 * 24 * 7 // Default 1 week cache
): Promise<T> {
  if (!redis) return fetcher()

  try {
    const cached = await redis.get<T>(key)
    if (cached) return cached

    const data = await fetcher()
    await redis.set(key, data, { ex: ttlSeconds })
    return data
  } catch (error) {
    console.warn(`[Redis Cache Warning] failed for key ${key}, falling back to fetcher.`, error)
    return fetcher()
  }
}
