import { useCallback, useEffect, useState } from 'react'

export interface BookData {
  verses: Record<string, string>
  headings: Record<string, string[]>
}

export interface AnalysisData {
  verses: Record<string, Array<[number, string] | [number, string, string[]]>>
}

export interface GlossData {
  entries: Record<string, [string, string]>
}

export const GLOSSARY_PATH = 'jmdict/glosses'

export type DataLoader = (path: string) => Promise<unknown>

const FETCH_TIMEOUT_MS = 20_000

export const dataUrl = (path: string) => `${import.meta.env.BASE_URL}data/${path}.json`

const httpLoader: DataLoader = async (path) => {
  const url = dataUrl(path)
  const response = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) })
  if (!response.ok) throw new Error(`${url}: ${response.status}`)
  return response.json()
}

let loader: DataLoader = httpLoader
const loaded = new Map<string, unknown>()
const pending = new Map<string, Promise<unknown>>()

export function setDataLoader(next: DataLoader) {
  loader = next
  loaded.clear()
  pending.clear()
}

function load<T>(path: string): Promise<T> {
  if (loaded.has(path)) return Promise.resolve(loaded.get(path) as T)
  const inFlight = pending.get(path)
  if (inFlight) return inFlight as Promise<T>
  const request = loader(path)
    .then((data) => {
      loaded.set(path, data)
      return data as T
    })
    .finally(() => pending.delete(path))
  pending.set(path, request)
  return request
}

const textPath = (translationId: string, bookId: string) => `${translationId}/${bookId}`
export const analysisPath = (bookId: string) => `bungo-analysis/${bookId}`

export const loadBook = (translationId: string, bookId: string) => load<BookData>(textPath(translationId, bookId))
export const loadAnalysis = (bookId: string) => load<AnalysisData>(analysisPath(bookId))
export const loadGlossary = () => load<GlossData>(GLOSSARY_PATH)

export const splitKey = (key: string): { bookId: string; local: string } => {
  const dot = key.indexOf('.')
  return { bookId: key.slice(0, dot), local: key.slice(dot + 1) }
}

const peek = <T>(path: string) => loaded.get(path) as T | undefined

export function verseText(translationId: string, key: string): string | undefined {
  const { bookId, local } = splitKey(key)
  return peek<BookData>(textPath(translationId, bookId))?.verses[local]
}

export function bookVerses(translationId: string, bookId: string): Record<string, string> | undefined {
  return peek<BookData>(textPath(translationId, bookId))?.verses
}

export function headingsBefore(translationId: string, key: string): string[] {
  const { bookId, local } = splitKey(key)
  return peek<BookData>(textPath(translationId, bookId))?.headings[local] ?? []
}

export function glossFor(glossKey: string): [string, string] | undefined {
  return peek<GlossData>(GLOSSARY_PATH)?.entries[glossKey]
}

export function analysisBreaks(key: string): AnalysisData['verses'][string] | undefined {
  const { bookId, local } = splitKey(key)
  return peek<AnalysisData>(analysisPath(bookId))?.verses[local]
}

export type LoadState = { status: 'loading' } | { status: 'ready' } | { status: 'error'; message: string }

function useLoaded(paths: readonly string[]): LoadState & { retry: () => void } {
  const signature = paths.join(',')
  const [failure, setFailure] = useState<{ signature: string; message: string } | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [, rerender] = useState(0)
  const ready = paths.every((p) => loaded.has(p))

  useEffect(() => {
    if (paths.every((p) => loaded.has(p))) return
    let active = true
    setFailure(null)
    Promise.all(paths.map((p) => load(p)))
      .then(() => active && rerender((n) => n + 1))
      .catch((error: unknown) => active && setFailure({ signature, message: error instanceof Error ? error.message : 'Could not load the text.' }))
    return () => {
      active = false
    }
  }, [signature, attempt])

  const retry = useCallback(() => setAttempt((n) => n + 1), [])
  if (ready) return { status: 'ready', retry }
  if (failure?.signature === signature) return { status: 'error', message: failure.message, retry }
  return { status: 'loading', retry }
}

export const useBookData = (requests: ReadonlyArray<readonly [string, string]>) =>
  useLoaded(requests.map(([translationId, bookId]) => textPath(translationId, bookId)))

export const useScriptureData = (
  requests: ReadonlyArray<readonly [string, string]>,
  analysisBooks: readonly string[],
) => useLoaded([
  ...requests.map(([translationId, bookId]) => textPath(translationId, bookId)),
  ...analysisBooks.map(analysisPath),
  ...(analysisBooks.length > 0 ? [GLOSSARY_PATH] : []),
])
