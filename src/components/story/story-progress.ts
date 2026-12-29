export type StoryShot = "scanned" | "preview" | "confirm" | "cleaning" | "cleaned"

/**
 * Scene position for a scroll position. Each of the five chapters (analyze, preview, confirm, clean, report)
 * moves the scene by one, and so does what comes after them: 0 closed, 1 scanned, 2 open for review, 3 gathered, 4 half cleaned, 5 cleaned and whole, 6 seen from the side.
 * `tops` are the chapters' distances from the top of the screen, as fractions of its height. A move runs while
 * its chapter rises from `from` to `to`, then holds still for reading. Same scroll, same scene, both ways.
 */
export function storyAt(tops: readonly number[], from: number, to: number): number {
  return tops.reduce((story, top) => story + Math.min(1, Math.max(0, (from - top) / (from - to))), 0)
}

/** The static picture that stands for a scene position. */
export function shotAt(story: number): StoryShot {
  if (story < 1.5) return "scanned"
  if (story < 2.5) return "preview"
  if (story < 3.5) return "confirm"
  return story < 4.5 ? "cleaning" : "cleaned"
}
