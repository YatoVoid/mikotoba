import { describe, expect, it } from 'vitest'
import { downloadPack, offlinePacks, savedPaths, type OfflinePack, type PackStorage } from './offline'

function memoryStorage(initial: string[] = []): PackStorage & { urls: Set<string> } {
  const urls = new Set(initial)
  return { urls, has: async (url) => urls.has(url), put: async (url) => void urls.add(url) }
}

const pack: OfflinePack = { id: 't', name: 'T', bytes: 10, paths: ['t/A', 't/B', 't/C', 't/D', 't/E', 't/F'] }
const url = (path: string) => `/data/${path}.json`
const okFetch = (async () => new Response('{}')) as typeof fetch

describe('offline packs', () => {
  it('lists every translation and the analysis files, 66 books each', () => {
    expect(offlinePacks.map((p) => p.id)).toEqual(['web', 'kjv', 'asv', 'bungo', 'bungo-analysis'])
    for (const p of offlinePacks) {
      expect(p.paths, p.id).toHaveLength(66)
      expect(p.bytes, p.id).toBeGreaterThan(1_000_000)
    }
  })

  it('reports which files are already saved', async () => {
    const storage = memoryStorage([url('t/B'), url('t/D')])
    expect(await savedPaths(pack, storage)).toEqual(['t/B', 't/D'])
  })
})

describe('downloadPack', () => {
  it('fetches and stores only what is missing, and reports progress to the total', async () => {
    const storage = memoryStorage([url('t/A')])
    const fetched: string[] = []
    const progress: number[] = []
    await downloadPack(pack, {
      storage,
      fetchFn: (async (input: RequestInfo | URL) => { fetched.push(String(input)); return new Response('{}') }) as typeof fetch,
      onProgress: (done) => progress.push(done),
    })
    expect(fetched.sort()).toEqual(['t/B', 't/C', 't/D', 't/E', 't/F'].map(url).sort())
    expect(storage.urls.size).toBe(6)
    expect(progress[0]).toBe(1)
    expect(progress.at(-1)).toBe(6)
  })

  it('does nothing when everything is saved', async () => {
    const storage = memoryStorage(pack.paths.map(url))
    let calls = 0
    await downloadPack(pack, { storage, fetchFn: (async () => { calls += 1; return new Response('{}') }) as typeof fetch })
    expect(calls).toBe(0)
  })

  it('throws on a failed response, keeps what it saved, and a retry finishes the rest', async () => {
    const storage = memoryStorage()
    let failOnce = true
    const flaky = (async (input: RequestInfo | URL) => {
      if (String(input).endsWith('t/C.json') && failOnce) { failOnce = false; return new Response('no', { status: 503 }) }
      return new Response('{}')
    }) as typeof fetch
    await expect(downloadPack(pack, { storage, fetchFn: flaky })).rejects.toThrow('503')
    expect(storage.urls.has(url('t/C'))).toBe(false)
    await downloadPack(pack, { storage, fetchFn: flaky })
    expect(storage.urls.size).toBe(6)
  })

  it('stops when aborted', async () => {
    const controller = new AbortController()
    controller.abort()
    await expect(downloadPack(pack, { storage: memoryStorage(), fetchFn: okFetch, signal: controller.signal })).rejects.toThrow()
  })
})
