import { memoryStage } from './scheduler'
import { TRACKS, type CardRecord, type Facet, type Track } from './types'
import { path } from './curriculum'
import { cardsForLesson, cardsForPassage } from './cards'
import { passages } from '../content/bible'

const VERSE_TRACKS = new Set<Track>(['verse-en', 'verse-ja'])

export interface TrackSummary {
  track: Track
  possible: number
  introduced: number
  learning: number
  young: number
  mature: number
  knownByFacet: Record<Facet, number>
  possibleByFacet: Record<Facet, number>
}

const possibleSpecs = () => [
  ...path.flatMap((n) => cardsForLesson(n.id)),
  ...passages.flatMap((p) => [...cardsForPassage(p, 'en'), ...cardsForPassage(p, 'ja')]),
]

export function summarize(cards: readonly CardRecord[]): TrackSummary[] {
  const possible = possibleSpecs()
  return TRACKS.map((track) => {
    const mine = cards.filter((c) => c.track === track && c.reps > 0)
    const stages = mine.map((c) => memoryStage(c))
    const known = (facet: Facet) =>
      mine.filter((c) => c.facet === facet && ['young', 'mature'].includes(memoryStage(c))).length
    const possibleIn = (facet: Facet) => possible.filter((s) => s.track === track && s.facet === facet).length
    const curated = possible.filter((s) => s.track === track).length
    return {
      track,
      possible: VERSE_TRACKS.has(track) ? mine.length : curated,
      introduced: mine.length,
      learning: stages.filter((s) => s === 'learning').length,
      young: stages.filter((s) => s === 'young').length,
      mature: stages.filter((s) => s === 'mature').length,
      knownByFacet: { recognition: known('recognition'), recall: known('recall') },
      possibleByFacet: {
        recognition: possibleIn('recognition'),
        recall: VERSE_TRACKS.has(track) ? mine.length : possibleIn('recall'),
      },
    }
  })
}

export function overallProgress(summaries: readonly TrackSummary[]): number {
  const possible = summaries.reduce((n, s) => n + s.possible, 0)
  const known = summaries.reduce((n, s) => n + s.young + s.mature, 0)
  return possible === 0 ? 0 : known / possible
}
