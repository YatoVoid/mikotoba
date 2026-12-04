import { translations } from './content/bible'
import { loadAnalysis, loadBook } from './content/bible/store'

export async function loadScripture(bookIds: string[], options: { analysis?: boolean } = {}) {
  await Promise.all(
    bookIds.flatMap((book) => [
      ...translations.map((t) => loadBook(t.id, book)),
      ...(options.analysis === false ? [] : [loadAnalysis(book)]),
    ]),
  )
}
