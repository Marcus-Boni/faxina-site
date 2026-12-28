/** The sample drive of the demo window and the app's own selection rules (crates/app/src/state/pick.rs, v0.10.0). */

export type Group = "windows" | "packages" | "projects" | "browsers" | "docker" | "ai" | "android" | "look"
export type Risk = "safe" | "rebuild" | "loss"

interface SampleItem {
  id: string
  group: Group
  gb: number
  risk: Risk
  /** A command decides what goes, so the size is a ceiling. */
  estimate?: boolean
  /** Comes selected: safe, and with nothing to close first. */
  preselect?: boolean
  idleDays?: number
  /** A program to close first. While it is open, the step is skipped. */
  closeFirst?: string
  /** Shown but not selectable: blocked now, or something Faxina only explains. */
  shown?: "blocked" | "guide"
  /** The path or command of the step. */
  run?: string
}

const HOME = "C:\\Users\\ana"

/** In the order of the list: by group, then by size. */
export const ITEMS = [
  { id: "temp", group: "windows", gb: 2.3, risk: "safe", preselect: true, run: `${HOME}\\AppData\\Local\\Temp` },
  { id: "bin", group: "windows", gb: 0.3, risk: "loss", run: "C:\\$Recycle.Bin" },
  { id: "gradle", group: "packages", gb: 8.4, risk: "safe", preselect: true, run: `${HOME}\\.gradle\\caches` },
  { id: "uv", group: "packages", gb: 4.5, estimate: true, risk: "safe", preselect: true, run: "uv cache prune" },
  { id: "pnpm", group: "packages", gb: 4.1, estimate: true, risk: "safe", preselect: true, run: "pnpm store prune" },
  { id: "npm", group: "packages", gb: 1.6, risk: "safe", preselect: true, run: "npm cache clean --force" },
  { id: "target", group: "projects", gb: 4, risk: "rebuild", idleDays: 35, run: `${HOME}\\projetos\\api-pagamentos\\target` },
  { id: "modules", group: "projects", gb: 0.2, risk: "rebuild", idleDays: 107, run: `${HOME}\\projetos\\loja\\node_modules` },
  { id: "edge", group: "browsers", gb: 5.5, risk: "safe", closeFirst: "Microsoft Edge", run: `${HOME}\\AppData\\Local\\Microsoft\\Edge` },
  { id: "docker", group: "docker", gb: 0, risk: "loss", shown: "blocked" },
  { id: "claude", group: "ai", gb: 3.2, risk: "loss", run: `${HOME}\\.claude\\projects` },
  { id: "avd", group: "android", gb: 6.5, risk: "loss", shown: "guide" },
  { id: "old", group: "look", gb: 1.9, risk: "loss", shown: "guide" },
] as const satisfies readonly SampleItem[]

export type DemoItemId = (typeof ITEMS)[number]["id"]
export type DemoItem = SampleItem & { id: DemoItemId }

const ALL: readonly DemoItem[] = ITEMS
export const GROUPS = [...new Set(ALL.map((item) => item.group))]
export const DRIVE = { total: 475, free: 27.5 }
export const GOALS = [10, 20, 30] as const

/** What the preview runs, in the app's order (engine.rs `rank`): folders, commands, pnpm after the projects that link to it, Recycle Bin. */
const RUN_ORDER: readonly DemoItemId[] = ["edge", "claude", "gradle", "modules", "target", "temp", "npm", "uv", "pnpm", "bin"]

export type View = "clean" | "explore" | "history" | "checkup"
export type Stage = "list" | "preview" | "confirm" | "cleaning" | "report"

export interface DemoState {
  view: View
  stage: Stage
  picked: readonly DemoItemId[]
  goal: number | null
  /** What the goal added, and what the visitor unchecked by hand: a goal never puts those back. */
  byGoal: readonly DemoItemId[]
  refused: readonly DemoItemId[]
  gone: readonly DemoItemId[]
  /** The steps of the running or finished cleanup, and how many are over. */
  steps: readonly DemoItemId[]
  done: number
  stopped: boolean
}

export type DemoAction =
  | { type: "show"; view: View }
  | { type: "toggle"; id: DemoItemId }
  /** "Select all" of a group, on the rows that are on screen: a search leaves the hidden ones alone. */
  | { type: "bulk"; ids: readonly DemoItemId[] }
  | { type: "quick" }
  | { type: "goal"; target: number }
  | { type: "stage"; stage: "list" | "preview" | "confirm" }
  | { type: "start" }
  | { type: "tick" }
  | { type: "stop" }
  | { type: "reset" }

const round = (gb: number) => Math.round(gb * 10) / 10
export const sum = (items: readonly DemoItem[]) => round(items.reduce((total, item) => total + item.gb, 0))

const has = (ids: readonly DemoItemId[], item: DemoItem) => ids.includes(item.id)
const without = (ids: readonly DemoItemId[], out: readonly DemoItemId[]) => ids.filter((id) => !out.includes(id))
const idsOf = (items: readonly DemoItem[]) => items.map((item) => item.id)

export const selectable = (item: DemoItem) => !item.shown
/** What "select all" and goals may take: nothing that loses data. */
export const inBulk = (item: DemoItem) => selectable(item) && item.risk !== "loss"

export const itemsLeft = (state: DemoState) => ALL.filter((item) => !has(state.gone, item))
export const pickedItems = (state: DemoState) => ALL.filter((item) => has(state.picked, item))
export const stepsOf = (ids: readonly DemoItemId[]) =>
  RUN_ORDER.filter((id) => ids.includes(id)).map((id) => ALL.find((item) => item.id === id)!)
/** Steps that wait for a program to close free nothing. */
export const runs = (item: DemoItem) => !item.closeFirst

const quickItems = (state: DemoState) => itemsLeft(state).filter((item) => item.preselect)
export const canQuick = (state: DemoState) => quickItems(state).length > 0
export const isQuick = (state: DemoState) => {
  const quick = quickItems(state)
  return (
    state.goal === null &&
    quick.length > 0 &&
    quick.length === state.picked.length &&
    quick.every((item) => has(state.picked, item))
  )
}

/** What a goal may still take: exact sizes, nothing that loses data, and nothing the visitor took out. */
const candidates = (state: DemoState, picked: readonly DemoItemId[]) =>
  itemsLeft(state).filter((item) => inBulk(item) && runs(item) && !item.estimate && !has(picked, item) && !has(state.refused, item))

/** Where the goal stands, counting only exact sizes. `closing` is what waits for a program to close. */
export function goalStatus(state: DemoState) {
  if (state.goal === null) return null
  const counted = sum(pickedItems(state).filter((item) => !item.estimate))
  const closing = sum(itemsLeft(state).filter((item) => inBulk(item) && item.closeFirst && !has(state.picked, item)))
  return { target: state.goal, missing: Math.max(0, round(state.goal - counted)), closing, more: candidates(state, state.picked).length > 0 }
}

function aim(state: DemoState, target: number): DemoState {
  const picked = without(state.picked, state.byGoal)
  let counted = sum(ALL.filter((item) => picked.includes(item.id) && !item.estimate))
  const next = candidates(state, picked).sort(
    (a, b) =>
      Number(a.risk !== "safe") - Number(b.risk !== "safe") || (b.idleDays ?? 0) - (a.idleDays ?? 0) || b.gb - a.gb,
  )
  const byGoal: DemoItemId[] = []
  for (const item of next) {
    if (counted >= target) break
    byGoal.push(item.id)
    counted = round(counted + item.gb)
  }
  return { ...state, goal: target, picked: [...picked, ...byGoal], byGoal }
}

/** Checks or unchecks by hand, which takes the items out of the goal's control. */
function own(state: DemoState, ids: readonly DemoItemId[], on: boolean): DemoState {
  const picked = without(state.picked, ids)
  const refused = without(state.refused, ids)
  return {
    ...state,
    picked: on ? [...picked, ...ids] : picked,
    refused: on ? refused : [...refused, ...ids],
    byGoal: without(state.byGoal, ids),
  }
}

export const INITIAL: DemoState = {
  view: "clean",
  stage: "list",
  picked: idsOf(ALL.filter((item) => item.preselect)),
  goal: null,
  byGoal: [],
  refused: [],
  gone: [],
  steps: [],
  done: 0,
  stopped: false,
}

export function demoReducer(state: DemoState, action: DemoAction): DemoState {
  switch (action.type) {
    case "show":
      return { ...state, view: action.view }
    case "toggle":
      return own(state, [action.id], !state.picked.includes(action.id))
    case "bulk":
      return own(state, action.ids, !action.ids.every((id) => state.picked.includes(id)))
    case "quick":
      return { ...state, picked: idsOf(quickItems(state)), goal: null, byGoal: [], refused: [] }
    case "goal":
      return aim(state, action.target)
    case "stage":
      return { ...state, stage: action.stage }
    case "start":
      return { ...state, stage: "cleaning", steps: idsOf(stepsOf(state.picked)), done: 0, stopped: false }
    case "tick": {
      if (state.stage !== "cleaning") return state
      if (state.stopped || state.done >= state.steps.length) {
        // The cleanup spent the selection that the goal was steering.
        return { ...state, stage: "report", goal: null, byGoal: [], refused: [] }
      }
      const item = ALL.find((each) => each.id === state.steps[state.done])!
      const freed = runs(item) ? [item.id] : []
      return {
        ...state,
        done: state.done + 1,
        gone: [...state.gone, ...freed],
        picked: without(state.picked, freed),
      }
    }
    case "stop":
      return { ...state, stopped: true }
    case "reset":
      return { ...INITIAL, view: state.view }
  }
}

export const freedBy = (state: DemoState) => sum(stepsOf(state.steps).filter((item) => has(state.gone, item)))

/** The disk bar, in GB. The report keeps what came back apart from what was already free. */
export function driveOf(state: DemoState) {
  const now = round(DRIVE.free + sum(ALL.filter((item) => has(state.gone, item))))
  const report = state.stage === "report"
  const blue =
    report ? freedBy(state)
    : state.stage === "list" ? sum(pickedItems(state))
    : sum(pickedItems(state).filter(runs))
  const free = report ? round(now - blue) : now
  return { used: round(DRIVE.total - free - blue), blue, free, now }
}
