export interface BookInfo {
  id: string
  en: string
  ja: string
}

export const books: Record<string, BookInfo> = {
  GEN: { id: 'GEN', en: 'Genesis', ja: '{創世記|そうせいき}' },
  PSA: { id: 'PSA', en: 'Psalms', ja: '{詩篇|しへん}' },
  JHN: { id: 'JHN', en: 'John', ja: 'ヨハネ{傳福音書|でんふくいんしょ}' },
}

export const bookOrder = ['GEN', 'PSA', 'JHN']
