import { translations } from './content/bible'
import { loadAnalysis, loadBook, loadGlossary } from './content/bible/store'

export async function loadScripture(bookIds: string[], options: { analysis?: boolean } = {}) {
  if (options.analysis !== false) await loadGlossary()
  await Promise.all(
    bookIds.flatMap((book) => [
      ...translations.map((t) => loadBook(t.id, book)),
      ...(options.analysis === false ? [] : [loadAnalysis(book)]),
    ]),
  )
}
