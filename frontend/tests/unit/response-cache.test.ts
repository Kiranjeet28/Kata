import { afterEach, describe, expect, it, vi } from 'vitest'
import { createResponseCache } from '../../src/services/cache'

afterEach(() => vi.useRealTimers())

describe('response cache', () => {
  it('starts the TTL after a successful response', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    const cache = createResponseCache<string>(1000)
    const request = vi.fn().mockResolvedValueOnce('initial').mockResolvedValueOnce('fresh')

    await expect(cache.read('event', request)).resolves.toBe('initial')
    vi.setSystemTime(Date.now() + 999)
    await expect(cache.read('event', request)).resolves.toBe('initial')
    vi.setSystemTime(Date.now() + 1)
    await expect(cache.read('event', request)).resolves.toBe('fresh')
    expect(request).toHaveBeenCalledTimes(2)
  })

  it('retries a rejected request instead of caching the failure', async () => {
    const cache = createResponseCache<string>(1000)
    const request = vi.fn().mockRejectedValueOnce(new Error('Offline')).mockResolvedValueOnce('available')

    await expect(cache.read('event', request)).rejects.toThrow('Offline')
    await expect(cache.read('event', request)).resolves.toBe('available')
    expect(request).toHaveBeenCalledTimes(2)
  })
})
