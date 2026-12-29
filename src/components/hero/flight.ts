import { Euler, Matrix4, Quaternion, Vector3 } from "three"
import { CACHE_PIECES, DRIVE, RECLAIM_LENGTH, USED_LENGTH } from "./disk-model.ts"

export const COLUMNS = 17
export const PITCH = USED_LENGTH / COLUMNS

const clamp01 = (n: number) => Math.min(1, Math.max(0, n))
/** Fixed noise: every visit, and every scroll back, plays the same flight. */
const noise = (seed: number) => {
  const n = Math.sin(seed * 127.1 + 11.7) * 43758.5453
  return n - Math.floor(n)
}

const position = new Vector3()
const quaternion = new Quaternion()
const scale = new Vector3()
const euler = new Euler()

/** Share of the assembly that one block spends in the air. */
const FLIGHT = 0.36

export interface Block {
  home: Vector3
  from: Vector3
  spin: Vector3
  start: number
}

/** Only the faces the camera can reach: the rest of the 425 blocks would never be drawn. */
export const BLOCKS: readonly Block[] = (() => {
  const blocks: Block[] = []
  const last = DRIVE.side - 1
  for (let x = 0; x < COLUMNS; x += 1)
    for (let y = 0; y < DRIVE.side; y += 1)
      for (let z = 0; z < DRIVE.side; z += 1) {
        if (x !== COLUMNS - 1 && y !== last && z !== last) continue
        const seed = x * 25 + y * 5 + z
        const [a, b, c] = [noise(seed), noise(seed + 500), noise(seed + 900)]
        // Each block comes in through its own face, so none crosses the drive, and from the free end,
        // so none is cut by the edge of the canvas beside the text.
        const from = new Vector3((z === last ? 1.4 : 0.4) + a * 0.5, y === last ? 1.1 : 0.15, z === last ? 1 : 0.1)
          .normalize()
          .multiplyScalar(5 + b * 5)
        blocks.push({
          home: new Vector3((x + 0.5) * PITCH, y + 0.5, z + 0.5),
          from,
          spin: new Vector3(a - 0.5, b - 0.5, c - 0.5).multiplyScalar(5),
          // The far end first, with peers a little out of step.
          start: (0.78 * (x / (COLUMNS - 1)) + 0.22 * c) * (1 - FLIGHT),
        })
      }
  return blocks
})()

/** Where a block is at `phase` of the assembly. At 1 it is exactly home. */
export function blockAt({ home, from, spin, start }: Block, phase: number, out: Matrix4): Matrix4 {
  const flown = clamp01((phase - start) / FLIGHT)
  const left = (1 - flown) ** 3
  position.copy(home).addScaledVector(from, left)
  quaternion.setFromEuler(euler.set(spin.x * left, spin.y * left, spin.z * left))
  return out.compose(position, quaternion, scale.setScalar(Math.min(1, flown * 5)))
}

export interface Crumb {
  piece: number
  home: Vector3
  size: Vector3
  away: Vector3
  spin: Vector3
  start: number
}

/** Each cache, cut into the cubes it breaks into when it is deleted. */
export const CRUMBS: readonly Crumb[] = CACHE_PIECES.flatMap((piece, index) => {
  const [nx, ny, nz] = [2, Math.max(1, Math.round(piece.height / 0.42)), Math.max(1, Math.round(piece.width / 0.42))]
  const size = new Vector3(RECLAIM_LENGTH / nx, piece.height / ny, piece.width / nz)
  return Array.from({ length: nx * ny * nz }, (_, i) => {
    const [x, y, z] = [i % nx, Math.floor(i / nx) % ny, Math.floor(i / (nx * ny))]
    const seed = index * 1000 + i
    const [a, b, c] = [noise(seed), noise(seed + 300), noise(seed + 700)]
    return {
      piece: index,
      home: new Vector3((x + 0.5) * size.x, piece.y + (y + 0.5) * size.y, piece.z + (z + 0.5) * size.z),
      size: size.clone().multiplyScalar(0.94),
      away: new Vector3(1 + a * 3.4, 0.6 + b * 3.4, (c - 0.35) * 4),
      spin: new Vector3(b - 0.5, c - 0.5, a - 0.5).multiplyScalar(7),
      // From the outer face inwards, and from the top down.
      start: 0.5 * (0.35 * (1 - x / nx) + 0.35 * (1 - (y + 1) / ny) + 0.3 * c),
    }
  })
})

/** Where a cube is once `gone` (0..1) of its cache is deleted. `x` is where the back of the cache stands. */
export function crumbAt({ home, size, away, spin, start }: Crumb, gone: number, x: number, out: Matrix4): Matrix4 {
  const t = clamp01((gone - start) / 0.5)
  const flight = t * (2 - t)
  position.copy(home).addScaledVector(away, flight)
  position.x += x
  quaternion.setFromEuler(euler.set(spin.x * t, spin.y * t, spin.z * t))
  return out.compose(position, quaternion, scale.copy(size).multiplyScalar(gone > 0 && gone < 1 ? 1 - t * t : 0))
}
