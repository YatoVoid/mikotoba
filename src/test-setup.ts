import 'fake-indexeddb/auto'
import { readFile } from 'node:fs/promises'
import { setDataLoader } from './content/bible/store'

setDataLoader(async (path) => JSON.parse(await readFile(`public/data/${path}.json`, 'utf8')))
