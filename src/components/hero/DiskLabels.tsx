import type { RefObject } from "react"
import type { HeroCopy } from "@/i18n/hero"
import { CACHE_PIECES } from "./disk-model"

interface DiskLabelsProps {
  labelRefs: RefObject<(HTMLElement | null)[]>
  items: HeroCopy["items"]
  size: (gb: number, upTo?: boolean) => string
}

/** Names on the drawers. The scene places them and sets their opacity. */
export function DiskLabels({ labelRefs, items, size }: DiskLabelsProps) {
  return CACHE_PIECES.map((piece, i) => (
    <span
      key={piece.id}
      ref={(el) => {
        labelRefs.current[i] = el
      }}
      className="hero-label"
      data-side={piece.label}
    >
      <span>
        {items[piece.id]}
        <b>{size(piece.gb, piece.upTo)}</b>
      </span>
    </span>
  ))
}
