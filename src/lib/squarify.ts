/** A box in percent of the whole: x, y, width, height. */
export type Box = readonly [x: number, y: number, w: number, h: number]

/** A folder's place in the two layouts of `.map`: wide, and narrow for phones (sections.css). */
export const mapStyle = (wide: Box, narrow: Box) =>
  Object.fromEntries(
    ["x", "y", "w", "h"].flatMap((side, i) => [[`--w${side}`, wide[i].toFixed(3)], [`--n${side}`, narrow[i].toFixed(3)]]),
  )

export const layouts = (sizes: readonly number[]) => ({
  wide: squarify(sizes, 816, 480),
  narrow: squarify(sizes, 350, 400),
})

/** Squarified treemap: rows laid against the shorter side, as in the app (crates/app/src/map.rs). Sizes come largest first. */
export function squarify(sizes: readonly number[], width: number, height: number): Box[] {
  const scale = (width * height) / sizes.reduce((a, b) => a + b, 0)
  const areas = sizes.map((size) => size * scale)
  const boxes: Box[] = []
  let [x, y, w, h] = [0, 0, width, height]

  while (boxes.length < areas.length) {
    const side = Math.min(w, h)
    const rest = areas.slice(boxes.length)
    /** The worst aspect ratio in a row of the first `n` areas. */
    const worst = (n: number) => {
      const row = rest.slice(0, n)
      const depth = row.reduce((a, b) => a + b, 0) / side
      return Math.max(...row.map((area) => Math.max((depth * depth) / area, area / (depth * depth))))
    }
    let n = 1
    while (n < rest.length && worst(n + 1) <= worst(n)) n += 1

    const depth = rest.slice(0, n).reduce((a, b) => a + b, 0) / side
    let along = 0
    for (const area of rest.slice(0, n)) {
      const length = area / depth
      const [bx, by, bw, bh] = w >= h ? [x, y + along, depth, length] : [x + along, y, length, depth]
      boxes.push([(bx / width) * 100, (by / height) * 100, (bw / width) * 100, (bh / height) * 100])
      along += length
    }
    if (w >= h) [x, w] = [x + depth, w - depth]
    else [y, h] = [y + depth, h - depth]
  }
  return boxes
}
