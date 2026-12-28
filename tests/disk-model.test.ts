import assert from "node:assert/strict"
import test from "node:test"
import { sizeFormatter } from "../src/components/hero/size.ts"
import {
  CACHE_PIECES,
  DRIVE,
  RECLAIM_LENGTH,
  SAMPLE,
  USED_LENGTH,
} from "../src/components/hero/disk-model.ts"

const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`)

test("the sample drive adds up and one cubic unit is one GB", () => {
  near(SAMPLE.usedGb + SAMPLE.reclaimGb + SAMPLE.freeGb, SAMPLE.totalGb)
  near(DRIVE.length * DRIVE.side ** 2, SAMPLE.totalGb)
  near(
    CACHE_PIECES.reduce((sum, piece) => sum + piece.gb, 0),
    SAMPLE.reclaimGb,
  )
})

test("each blue piece has the volume of its size in GB", () => {
  for (const piece of CACHE_PIECES) near(piece.width * piece.height * RECLAIM_LENGTH, piece.gb)
})

test("pieces tile the cross-section without overlap", () => {
  const face = DRIVE.side
  for (const a of CACHE_PIECES) {
    assert.ok(a.y >= -1e-9 && a.z >= -1e-9)
    assert.ok(a.y + a.height <= face + 1e-9 && a.z + a.width <= face + 1e-9)
    for (const b of CACHE_PIECES) {
      if (a === b) continue
      const overlapY = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y)
      const overlapZ = Math.min(a.z + a.width, b.z + b.width) - Math.max(a.z, b.z)
      assert.ok(overlapY < 1e-9 || overlapZ < 1e-9, `${a.id} overlaps ${b.id}`)
    }
  }
})

test("open pieces stay inside the drive's free space", () => {
  for (const piece of CACHE_PIECES) {
    assert.ok(USED_LENGTH + RECLAIM_LENGTH + piece.slide < DRIVE.length, piece.id)
  }
})

test("sizes are written as the app writes them", () => {
  const en = sizeFormatter("en", "up to")
  const pt = sizeFormatter("pt-br", "até")
  assert.deepEqual([en(8.4), en(20.9, true), en(0.3), en(0)], ["8.4 GB", "up to 20.9 GB", "307 MB", "0.0 GB"])
  assert.deepEqual([pt(8.4), pt(0.3)], ["8,4 GB", "307 MB"])
})
