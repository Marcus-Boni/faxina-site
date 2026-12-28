/**
 * The app's disk bar as a volume, to scale: in use | to free | free, in that order, along `x`.
 * Same totals as the app's screenshots (crates/app/src/scenes.rs, v0.10.0): not a real drive. The largest item differs:
 * the app's scene preselects the Biome copies, which the real app rates "takes work to redo". Gradle's cache is safe.
 */
export const SAMPLE = { totalGb: 475, usedGb: 426.6, reclaimGb: 20.9, freeGb: 27.5 } as const

/** 19 x 5 x 5 units = 475, so one cubic unit is one GB. */
export const DRIVE = { length: 19, side: 5 } as const

const unitsAlong = (gb: number) => gb / (DRIVE.side * DRIVE.side)
export const USED_LENGTH = unitsAlong(SAMPLE.usedGb)
export const RECLAIM_LENGTH = unitsAlong(SAMPLE.reclaimGb)

export type ItemId = "gradle" | "temp" | "uv" | "pnpm" | "npm"

/** The order in which the app cleans, in two halves: the story stops between them. The first is the first column. */
export const RUN: readonly (readonly ItemId[])[] = [
  ["gradle", "temp"],
  ["npm", "uv", "pnpm"],
]

export interface CachePiece {
  id: ItemId
  gb: number
  /** The app writes "up to" only on sizes it estimates. */
  upTo: boolean
  /** Rectangle on the 5 x 5 cross-section. Area is proportional to size. */
  y: number
  z: number
  height: number
  width: number
  /** How far the piece slides into the free space during the preview. */
  slide: number
  label: "top" | "bottom" | "right"
}

type Entry = Pick<CachePiece, "id" | "gb" | "upTo" | "slide" | "label">

/** Two columns, top to bottom. The second one is the app's "Package managers" group. */
const LAYOUT: readonly (readonly Entry[])[] = [
  [
    { id: "gradle", gb: 8.4, upTo: false, slide: 0.4, label: "top" },
    { id: "temp", gb: 2.3, upTo: false, slide: 0.75, label: "bottom" },
  ],
  [
    { id: "uv", gb: 4.5, upTo: true, slide: 0.95, label: "right" },
    { id: "pnpm", gb: 4.1, upTo: true, slide: 0.6, label: "right" },
    { id: "npm", gb: 1.6, upTo: false, slide: 0.85, label: "right" },
  ],
]

export const CACHE_PIECES: readonly CachePiece[] = (() => {
  const pieces: CachePiece[] = []
  let z: number = DRIVE.side
  for (const column of LAYOUT) {
    const columnGb = column.reduce((sum, entry) => sum + entry.gb, 0)
    const width = (columnGb / SAMPLE.reclaimGb) * DRIVE.side
    z -= width
    let y: number = DRIVE.side
    for (const entry of column) {
      const height = (entry.gb / columnGb) * DRIVE.side
      y -= height
      pieces.push({ ...entry, y, z, height, width })
    }
  }
  return pieces
})()

/** What is back when the first half is over. */
export const HALFWAY_GB = CACHE_PIECES.reduce((sum, { id, gb }) => sum + (RUN[0].includes(id) ? gb : 0), 0)
