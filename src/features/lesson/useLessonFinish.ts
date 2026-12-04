import { useCallback } from 'react'
import { completeLesson, reviewCard } from '../../db/repo'
import { cardsForLesson } from '../../domain/cards'
import type { DrillResult } from '../../components/drill/DrillRunner'

export function useLessonFinish(lessonId: string, alreadyCompleted: boolean) {
  return useCallback(
    async (results: DrillResult[]) => {
      if (alreadyCompleted) return
      const now = Date.now()
      await completeLesson(lessonId, now)
      const valid = new Set(cardsForLesson(lessonId).map((c) => c.id))
      for (const result of results) {
        if (valid.has(result.cardId)) await reviewCard(result.cardId, result.rating, now)
      }
    },
    [lessonId, alreadyCompleted],
  )
}
