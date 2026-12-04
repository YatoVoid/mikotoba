import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const root = new URL('..', import.meta.url).pathname
const cache = join(root, '.cache')
const outDir = join(root, 'src/content/bible')
const manifest = JSON.parse(readFileSync(join(root, 'scripts/passages.json'), 'utf8'))
const userAgent = 'mikotoba-content-build/0.1'

mkdirSync(cache, { recursive: true })
mkdirSync(outDir, { recursive: true })

const verseKey = (book, chapter, verse) => `${book}.${chapter}.${verse}`

function* versesIn(ranges, book) {
  for (const r of ranges.filter((x) => x.book === book)) {
    for (let v = r.from; v <= r.to; v++) yield [r.chapter, v]
  }
}

async function download(url, file) {
  if (existsSync(file)) return
  const res = await fetch(url, { headers: { 'user-agent': userAgent } })
  if (!res.ok) throw new Error(`${url}: ${res.status}`)
  writeFileSync(file, Buffer.from(await res.arrayBuffer()))
}

function cleanUsfm(text) {
  return text
    .replace(/\\f .*?\\f\*/gs, '')
    .replace(/\\x .*?\\x\*/gs, '')
    .replace(/\\\+?w ([^|\\]*)\|[^\\]*\\\+?w\*/g, '$1')
    .replace(/\\\+?[a-z]+\d*\*?/g, '')
    .replace(/¶/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function parseUsfm(usfm) {
  const verses = new Map()
  let chapter = 0
  let current = null
  for (const line of usfm.split('\n')) {
    const c = line.match(/^\\c (\d+)/)
    if (c) { chapter = Number(c[1]); current = null; continue }
    const v = line.match(/^\\v (\d+)(?:-\d+)? (.*)$/)
    if (v) {
      current = `${chapter}.${v[1]}`
      verses.set(current, v[2])
    } else if (current && /^\\(q\d?|p|m|b|li\d?)\b/.test(line)) {
      verses.set(current, `${verses.get(current)} ${line.replace(/^\\\S+\s?/, '')}`)
    }
  }
  return new Map([...verses].map(([k, t]) => [k, cleanUsfm(t)]))
}

async function buildEnglish(tr) {
  const zip = join(cache, `${tr.id}.zip`)
  await download(tr.url, zip)
  const names = execFileSync('unzip', ['-Z1', zip], { encoding: 'utf8' }).split('\n')
  const out = {}
  for (const book of new Set(manifest.ranges.map((r) => r.book))) {
    const name = names.find((n) => new RegExp(`\\d+-${book}.*\\.usfm$`, 'i').test(n))
    if (!name) throw new Error(`${tr.id}: no file for ${book}`)
    const verses = parseUsfm(execFileSync('unzip', ['-p', zip, name], { encoding: 'utf8', maxBuffer: 64e6 }))
    for (const [chapter, verse] of versesIn(manifest.ranges, book)) {
      const text = verses.get(`${chapter}.${verse}`)
      if (!text) throw new Error(`${tr.id}: missing ${book} ${chapter}:${verse}`)
      out[verseKey(book, chapter, verse)] = text
    }
  }
  return out
}

async function wikisource(title) {
  const file = join(cache, `ws-${Buffer.from(title).toString('hex').slice(0, 24)}.txt`)
  if (!existsSync(file)) {
    const url = new URL('https://ja.wikisource.org/w/api.php')
    url.search = new URLSearchParams({ action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', titles: title, format: 'json', formatversion: '2' })
    const res = await fetch(url, { headers: { 'user-agent': userAgent } })
    if (!res.ok) throw new Error(`wikisource ${title}: ${res.status}`)
    const page = (await res.json()).query.pages[0]
    if (page.missing) throw new Error(`wikisource page missing: ${title}`)
    writeFileSync(file, page.revisions[0].slots.main.content)
  }
  return readFileSync(file, 'utf8')
}

const decodeEntities = (s) => s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
const stripMarkup = (s) => decodeEntities(s).replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/<[^>]+>/g, '').replace(/\s+/g, '')
const stripRuby = (s) => s.replace(/\{([^|}]+)\|[^}]+\}/g, '$1')

function parseRubyTemplate(wikitext) {
  const verses = new Map()
  for (const line of wikitext.split('\n')) {
    const m = line.match(/^\{\{verse\|(\d+)\|(\d+)\}\}(.*)$/)
    if (!m) continue
    const body = decodeEntities(m[3]).replace(/\{\{ruby\|([^|}]+)\|([^}]+)\}\}/g, '{$1|$2}').replace(/\s+/g, '')
    verses.set(`${m[1]}.${m[2]}`, body)
  }
  return verses
}

function parsePlainHeadings(wikitext) {
  const verses = new Map()
  const re = /^==== (\d+):(\d+) ====\n([^\n]*)/gm
  for (const m of wikitext.matchAll(re)) verses.set(`${m[1]}.${m[2]}`, stripMarkup(m[3]))
  return verses
}

function readAnnotations(path) {
  const map = new Map()
  for (const line of readFileSync(join(root, path), 'utf8').split('\n')) {
    const m = line.match(/^(\d+):(\d+)\s+(.+)$/)
    if (m) map.set(`${m[1]}.${m[2]}`, m[3].trim().replace(/[\s　]+/g, '　'))
  }
  return map
}

async function buildJapanese() {
  const out = {}
  for (const [book, src] of Object.entries(manifest.japaneseSources)) {
    const wanted = [...versesIn(manifest.ranges, book)]
    if (wanted.length === 0) continue
    const wikitext = await wikisource(src.title)
    const plain = src.kind === 'ruby-template' ? null : parsePlainHeadings(wikitext)
    const rubied = src.kind === 'ruby-template' ? parseRubyTemplate(wikitext) : readAnnotations(src.annotations)
    for (const [chapter, verse] of wanted) {
      const key = `${chapter}.${verse}`
      const annotated = rubied.get(key)
      if (!annotated) throw new Error(`${book} ${key}: no ruby text`)
      if (plain) {
        const source = plain.get(key)
        const normalize = (s) => s.replace(/[\s　]/g, '')
        if (normalize(stripRuby(annotated)) !== normalize(source)) {
          throw new Error(`${book} ${key}: annotation does not match source\n  source:    ${source}\n  annotated: ${stripRuby(annotated)}`)
        }
      }
      out[verseKey(book, chapter, verse)] = annotated
    }
  }
  return out
}

const write = (id, meta, verses) =>
  writeFileSync(join(outDir, `${id}.json`), JSON.stringify({ id, ...meta, verses }, null, 1) + '\n')

for (const tr of manifest.english) {
  write(tr.id, { language: 'en', name: tr.name, license: tr.license, source: tr.source }, await buildEnglish(tr))
  console.log('wrote', tr.id)
}
const ja = manifest.japanese
write(ja.id, { language: 'ja', name: ja.name, license: ja.license, source: ja.source }, await buildJapanese())
console.log('wrote', ja.id)
