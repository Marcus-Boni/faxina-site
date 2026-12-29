import assert from "node:assert/strict"
import { test } from "node:test"
import { Matrix4, Quaternion, Vector3 } from "three"
import { CACHE_PIECES, RECLAIM_LENGTH } from "../src/components/hero/disk-model.ts"
import { BLOCKS, blockAt, CRUMBS, crumbAt } from "../src/components/hero/flight.ts"

const pose = (matrix: Matrix4) => {
  const [position, turn, scale] = [new Vector3(), new Quaternion(), new Vector3()]
  matrix.decompose(position, turn, scale)
  return { position, turn, scale }
}

test("a finished assembly leaves every block exactly in its place", () => {
  for (const block of BLOCKS) {
    assert.ok(blockAt(block, 1, new Matrix4()).equals(new Matrix4().setPosition(block.home)))
    // Nothing is there before the first block flies in.
    assert.equal(new Vector3().setFromMatrixScale(blockAt(block, 0, new Matrix4())).length(), 0)
  }
})

test("the cubes fill their cache, then leave nothing behind", () => {
  CACHE_PIECES.forEach((piece, index) => {
    const cubes = CRUMBS.filter((crumb) => crumb.piece === index)
    const volume = cubes.reduce((total, { size }) => total + (size.x * size.y * size.z) / 0.94 ** 3, 0)
    assert.ok(Math.abs(volume - RECLAIM_LENGTH * piece.height * piece.width) < 1e-6)
  })
  for (const crumb of CRUMBS) {
    // At the first instant the cubes stand where the piece stood.
    const first = pose(crumbAt(crumb, 1e-6, 3, new Matrix4()))
    assert.ok(first.position.distanceTo(crumb.home.clone().setX(crumb.home.x + 3)) < 1e-3)
    for (const gone of [0, 1]) assert.equal(new Vector3().setFromMatrixScale(crumbAt(crumb, gone, 3, new Matrix4())).length(), 0)
  }
})
