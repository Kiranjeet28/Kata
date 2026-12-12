type CacheEntry<T> = {
  promise: Promise<T>
  validUntil: number
}

export function createResponseCache<T>(ttlMs: number) {
  const entries = new Map<string, CacheEntry<T>>()

  return {
    read(key: string, request: () => Promise<T>): Promise<T> {
      const now = Date.now()
      for (const [entryKey, entry] of entries) {
        if (entry.validUntil <= now) entries.delete(entryKey)
      }

      const cached = entries.get(key)
      if (cached) return cached.promise

      const entry: CacheEntry<T> = {
        validUntil: Infinity,
        promise: request(),
      }
      entries.set(key, entry)
      void entry.promise.then(
        () => { entry.validUntil = Date.now() + ttlMs },
        () => { if (entries.get(key) === entry) entries.delete(key) },
      )
      return entry.promise
    },
    invalidate() {
      entries.clear()
    },
  }
}
