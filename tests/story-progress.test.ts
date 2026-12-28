import assert from "node:assert/strict"
import { test } from "node:test"
import { shotAt, storyAt } from "../src/components/story/story-progress.ts"

const at = (...tops: number[]) => storyAt(tops, 0.8, 0.3)

test("the scene is closed before the first chapter and whole again after the last", () => {
  assert.equal(at(1, 2, 3, 4, 5), 0)
  assert.equal(at(-4, -3, -2, -1, 0), 4)
})

test("each chapter lands on its own scene and holds it while it is read", () => {
  assert.equal(at(0.3, 1, 2, 3, 4), 1)
  assert.equal(at(0, 0.9, 2, 3, 4), 1)
  assert.equal(at(-1, 0.3, 1, 2, 3), 2)
  assert.equal(at(-2, -1, 0.3, 1, 2), 2, "confirming deletes nothing")
  assert.equal(at(-3, -2, -1, 0.3, 1), 3)
})

test("scrolling never runs the story backwards", () => {
  const tops = [0.9, 1.6, 2.3, 3, 3.7]
  let last = 0
  for (let scroll = 0; scroll <= 4; scroll += 0.01) {
    const now = storyAt(tops.map((top) => top - scroll), 0.8, 0.3)
    assert.ok(now >= last)
    last = now
  }
  assert.equal(last, 4)
})

test("static pictures follow the same story", () => {
  assert.deepEqual([0, 1, 2, 3, 4].map(shotAt), ["scanned", "scanned", "preview", "cleaned", "cleaned"])
})
