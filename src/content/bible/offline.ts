import manifestData from './manifest.json' with { type: 'json' }
import { bookOrder } from './books'
import { GLOSSARY_PATH, dataUrl } from './store'
import { glossaryInfo, translations } from './manifest'

export const SCRIPTURE_CACHE = 'scripture-data'
const CONCURRENCY = 4
const FETCH_TIMEOUT_MS = 30_000

export interface OfflinePack {
  id: string
  name: string
  note?: string
  noun: 'books' | 'files'
  paths: string[]
  bytes: number
}

export interface PackStorage {
  has(url: string): Promise<boolean>
  put(url: string, response: Response): Promise<void>
}

export interface DownloadDeps {
  storage: PackStorage
  fetchFn?: typeof fetch
  signal?: AbortSignal
  onProgress?: (done: number, total: number) => void
}

const analysisBytes = (manifestData as { analysis?: { gzipBytes?: number } }).analysis?.gzipBytes ?? 0

export const offlinePacks: OfflinePack[] = [
  ...translations.map((t) => ({
    id: t.id,
    name: t.name,
    noun: 'books' as const,
    paths: bookOrder.map((book) => `${t.id}/${book}`),
    bytes: t.gzipBytes ?? 0,
  })),
  {
    id: 'bungo-analysis',
    name: 'Japanese pronunciations and word breaks',
    note: 'Needed to read or memorize Japanese verses outside the 15 curated ones. Includes the JMdict dictionary entries.',
    noun: 'files',
    paths: [...bookOrder.map((book) => `bungo-analysis/${book}`), GLOSSARY_PATH],
    bytes: analysisBytes + glossaryInfo.gzipBytes,
  },
]

export function browserStorage(): PackStorage | null {
  if (typeof caches === 'undefined') return null
  return {
    has: async (url) => (await caches.match(url, { ignoreSearch: true })) !== undefined,
    put: async (url, response) => {
      const cache = await caches.open(SCRIPTURE_CACHE)
      await cache.put(url, response)
    },
  }
}

export async function savedPaths(pack: OfflinePack, storage: PackStorage): Promise<string[]> {
  const flags = await Promise.all(pack.paths.map((path) => storage.has(dataUrl(path))))
  return pack.paths.filter((_, i) => flags[i])
}

export async function downloadPack(pack: OfflinePack, { storage, fetchFn = fetch, signal, onProgress }: DownloadDeps): Promise<void> {
  const have = new Set(await savedPaths(pack, storage))
  const queue = pack.paths.filter((path) => !have.has(path))
  const total = pack.paths.length
  let done = total - queue.length
  let failure: unknown
  onProgress?.(done, total)

  const worker = async () => {
    while (failure === undefined) {
      signal?.throwIfAborted()
      const path = queue.shift()
      if (path === undefined) return
      try {
        const url = dataUrl(path)
        const timeout = AbortSignal.timeout(FETCH_TIMEOUT_MS)
        const response = await fetchFn(url, { signal: signal ? AbortSignal.any([signal, timeout]) : timeout })
        if (!response.ok) throw new Error(`${url}: ${response.status}`)
        await storage.put(url, response)
        done += 1
        onProgress?.(done, total)
      } catch (error) {
        failure ??= error
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, queue.length) }, worker))
  if (failure !== undefined) throw failure
}

export async function requestPersistentStorage(): Promise<boolean> {
  try {
    return (await navigator.storage?.persist?.()) ?? false
  } catch {
    return false
  }
}
