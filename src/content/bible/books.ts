import { bookList, type BookInfo } from './manifest'

export type { BookInfo }

export const books: Record<string, BookInfo> = Object.fromEntries(bookList.map((b) => [b.id, b]))

export const bookOrder = bookList.map((b) => b.id)
