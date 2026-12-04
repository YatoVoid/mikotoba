import manifestData from './manifest.json' with { type: 'json' }

export interface TranslationInfo {
  id: string
  language: 'en' | 'ja'
  name: string
  short: string
  license: string
  source: string
  textSource?: string
  emptyVerses?: string[]
  gzipBytes?: number
}

export interface BookInfo {
  id: string
  en: string
  ja: string
  chapters: number[]
}

export const translations = manifestData.translations as TranslationInfo[]
export const bookList = manifestData.books as BookInfo[]

export interface GlossaryInfo {
  name: string
  source: string
  licence: string
  licenceUrl: string
  jmdictDate: string
  entries: number
  gzipBytes: number
}

export const glossaryInfo = (manifestData as { glossary: GlossaryInfo }).glossary
