import assert from "node:assert/strict"
import { test } from "node:test"
import { APPDATA, LOCAL } from "../src/lib/sample-folders.ts"
import { squarify } from "../src/lib/squarify.ts"
import {
  INITIAL,
  ITEMS,
  demoReducer,
  driveOf,
  freedBy,
  goalStatus,
  inBulk,
  isQuick,
  type DemoAction,
  type DemoState,
} from "../src/components/demo/demo-state.ts"

const run = (state: DemoState, ...actions: DemoAction[]) => actions.reduce(demoReducer, state)
const clean = (state: DemoState) => {
  let next = run(state, { type: "start" })
  while (next.stage === "cleaning") next = run(next, { type: "tick" })
  return next
}
const EMPTY: DemoState = { ...INITIAL, picked: [] }

test("the window opens on the app's own numbers", () => {
  assert.deepEqual(driveOf(INITIAL), { used: 426.6, blue: 20.9, free: 27.5, now: 27.5 })
  assert.ok(isQuick(INITIAL))
})

test("a goal stops at the target, starts by what is safe and never takes what loses data", () => {
  assert.deepEqual(run(EMPTY, { type: "goal", target: 10 }).picked, ["gradle", "temp"])
  const far = run(EMPTY, { type: "goal", target: 30 })
  assert.deepEqual(far.picked, ["gradle", "temp", "npm", "modules", "target"])
  assert.deepEqual(goalStatus(far), { target: 30, missing: 13.5, closing: 5.5, more: false })
  // Short of the goal, but with something left to take: "the rest is up to you" would be false.
  const short = run(INITIAL, { type: "goal", target: 10 }, { type: "toggle", id: "gradle" })
  assert.equal(goalStatus(short)?.more, true)
})

test("a goal gives back what it took, and respects a refusal", () => {
  const twenty = run(INITIAL, { type: "goal", target: 20 })
  assert.equal(driveOf(twenty).blue, 25.1)
  assert.equal(run(twenty, { type: "goal", target: 10 }).picked.length, 5)
  const refused = run(twenty, { type: "toggle", id: "target" }, { type: "goal", target: 30 })
  assert.ok(!refused.picked.includes("target"))
})

test("select all leaves out what loses data, and can be taken back", () => {
  const bulk = ITEMS.filter(inBulk).map((item) => item.id)
  assert.ok(!bulk.some((id) => ["bin", "claude", "avd", "old"].includes(id)))
  const all = run(EMPTY, { type: "bulk", ids: bulk })
  assert.deepEqual([...all.picked].sort(), [...bulk].sort())
  assert.deepEqual(run(all, { type: "bulk", ids: bulk }).picked, [])
  // With a search on, only the rows on screen change.
  assert.equal(run(INITIAL, { type: "bulk", ids: ["uv"] }).picked.length, 4)
})

test("what the report says came back is what left the drive", () => {
  const report = clean(INITIAL)
  assert.equal(freedBy(report), 20.9)
  assert.deepEqual(driveOf(report), { used: 426.6, blue: 20.9, free: 27.5, now: 48.4 })
  const list = run(report, { type: "stage", stage: "list" })
  assert.deepEqual(driveOf(list), { used: 426.6, blue: 0, free: 48.4, now: 48.4 })
})

test("a step that waits for a program frees nothing and stays selected", () => {
  const report = clean(run(EMPTY, { type: "toggle", id: "edge" }))
  assert.equal(freedBy(report), 0)
  assert.deepEqual(report.picked, ["edge"])
})

test("stopping keeps what did not run", () => {
  const stopped = run(INITIAL, { type: "start" }, { type: "tick" }, { type: "stop" }, { type: "tick" })
  assert.equal(stopped.stage, "report")
  assert.equal(freedBy(stopped), 8.4)
  assert.equal(stopped.picked.length, 4)
})

test("the sample folders add up, and hold the sizes of the cleanup", () => {
  for (const folder of [APPDATA, LOCAL]) {
    const inside = folder.children!.reduce((total, child) => total + child.gb, 0)
    assert.equal(Math.round(inside * 10), folder.gb * 10)
    const items = folder.children!.flatMap((child) => child.items ?? [])
    assert.deepEqual([...items].sort(), [...folder.items!].sort())
    for (const child of folder.children!) {
      const gb = (child.items ?? []).reduce((total, id) => total + ITEMS.find((item) => item.id === id)!.gb, 0)
      assert.ok(gb <= child.gb + 1e-9, child.name)
    }
  }
})

test("the map covers its area exactly, each folder in proportion", () => {
  const sizes = LOCAL.children!.map((child) => child.gb)
  for (const [w, h] of [[816, 430], [358, 400]]) {
    const boxes = squarify(sizes, w, h)
    boxes.forEach(([x, y, bw, bh], i) => {
      assert.ok(Math.abs((bw * bh) / 100 - (sizes[i] / LOCAL.gb) * 100) < 1e-6)
      assert.ok(x >= -1e-9 && y >= -1e-9 && x + bw <= 100 + 1e-6 && y + bh <= 100 + 1e-6)
    })
  }
})
