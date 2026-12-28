/**
 * The five chapters (analyze, preview, confirm, clean, report) and how far each one moves the scene:
 * 0 closed, 1 scanned, 2 open for review, 3 cleaned, 4 seen whole again. Confirming moves nothing.
 */
const MOVES = [1, 1, 0, 1, 1] as const

export type StoryShot = "scanned" | "preview" | "cleaned"

/**
 * Scene position for a scroll position. `tops` are the chapters' distances from the top of the screen,
 * as fractions of its height. A move runs while its chapter rises from `from` to `to`, then holds still
 * for reading. Same scroll, same scene, in both directions.
 */
export function storyAt(tops: readonly number[], from: number, to: number): number {
  return tops.reduce(
    (story, top, i) => story + (MOVES[i] ?? 0) * Math.min(1, Math.max(0, (from - top) / (from - to))),
    0,
  )
}

/** The static picture that stands for a scene position. */
export function shotAt(story: number): StoryShot {
  if (story < 1.5) return "scanned"
  return story < 2.5 ? "preview" : "cleaned"
}
