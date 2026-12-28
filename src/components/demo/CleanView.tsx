import { useEffect, useRef, useState, type Dispatch, type ReactNode, type RefObject } from "react"
import { ChevronDownIcon, CircleCheckIcon, InfoIcon, LoaderCircleIcon, MinusIcon, SearchIcon, TriangleAlertIcon } from "lucide-react"
import type { sizeFormatter } from "@/components/hero/size"
import { PathText } from "@/components/InlineText"
import { Button } from "@/components/ui/button"
import { fill, type DemoCopy } from "@/i18n/demo"
import {
  GOALS,
  GROUPS,
  INITIAL,
  canQuick,
  driveOf,
  freedBy,
  goalStatus,
  inBulk,
  isQuick,
  itemsLeft,
  pickedItems,
  runs,
  selectable,
  stepsOf,
  sum,
  type DemoAction,
  type DemoItem,
  type DemoState,
} from "./demo-state"

export interface ViewProps {
  state: DemoState
  dispatch: Dispatch<DemoAction>
  copy: DemoCopy
  size: ReturnType<typeof sizeFormatter>
}

/** Every stage of a cleanup, in the page frame of the app: title, drive bar, list, footer. */
export function CleanView(props: ViewProps) {
  const { state } = props
  if (state.stage === "list") return <List {...props} />
  if (state.stage === "cleaning" || state.stage === "report") return <Cleaning {...props} />
  return <Preview {...props} />
}

/** The button that opened this stage is gone, so the focus moves to its title. Not when the window only came into view. */
function Title({ still = false, children }: { still?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    const active = document.activeElement
    if (still) return
    if (!active || active === document.body) ref.current?.focus({ preventScroll: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only how the stage opened matters
  }, [])
  return <h3 ref={ref} tabIndex={-1}>{children}</h3>
}

function DriveBar({ state, copy, size }: ViewProps) {
  const drive = driveOf(state)
  const total = drive.used + drive.blue + drive.free
  const report = state.stage === "report"
  return (
    <div className="app-drive">
      <div className="app-bar" aria-hidden="true">
        <i data-part="reclaim" style={{ transform: `scaleX(${(drive.blue + drive.free) / total})` }} />
        <i data-part="free" style={{ transform: `scaleX(${drive.free / total})` }} />
      </div>
      <dl>
        <div>
          <dt><i data-part="used" aria-hidden="true" />{copy.used}</dt>
          <dd>{size(drive.used)}</dd>
        </div>
        {drive.blue > 0 && (
          <div data-blue>
            <dt><i data-part="reclaim" aria-hidden="true" />{report ? copy.came : copy.toFree}</dt>
            <dd data-testid="demo-blue">{size(drive.blue)}</dd>
          </div>
        )}
        <div>
          <dt><i data-part="free" aria-hidden="true" />{report ? copy.freeBefore : copy.free}</dt>
          <dd>{size(drive.free)}</dd>
        </div>
      </dl>
    </div>
  )
}

function Badge({ item, copy }: { item: DemoItem; copy: DemoCopy }) {
  if (item.risk === "safe" || !selectable(item)) return null
  return <span className="app-badge" data-risk={item.risk}>{copy.risk[item.risk]}</span>
}

function status({ state, copy, size }: ViewProps): string {
  const goal = goalStatus(state)
  if (!goal) return isQuick(state) ? copy.quickHint : state.picked.length > 0 ? copy.ownHint : ""
  const want = `${goal.target} GB`
  if (goal.missing === 0) return fill(copy.goalReached, { want })
  return [
    fill(copy.goalShort, { left: size(goal.missing), want }),
    goal.closing > 0 && fill(copy.goalClosing, { size: size(goal.closing) }),
    !goal.more && copy.goalRest,
  ].filter(Boolean).join(" ")
}

function List(props: ViewProps) {
  const { state, dispatch, copy, size } = props
  const [query, setQuery] = useState("")
  const [open, setOpen] = useState<string | null>(null)
  const wanted = query.trim().toLowerCase()
  const items = itemsLeft(state).filter((item) => copy.items[item.id].join(" ").toLowerCase().includes(wanted))
  const picked = pickedItems(state)

  return (
    <>
      <div className="app-head">
        <Title still={state === INITIAL}>{fill(copy.freeOn, { size: size(driveOf(state).now) })}</Title>
        <DriveBar {...props} />
        <div className="app-tools">
          <label className="app-search">
            <SearchIcon aria-hidden="true" />
            <span className="sr-only">{copy.search}</span>
            <input type="search" value={query} placeholder={copy.search} onChange={(event) => setQuery(event.target.value)} />
          </label>
          <div role="group" aria-label={copy.select}>
            <span aria-hidden="true">{copy.select}</span>
            <div className="app-segments">
              <button type="button" aria-pressed={isQuick(state)} disabled={!canQuick(state)} onClick={() => dispatch({ type: "quick" })}>{copy.quick}</button>
              <button type="button" aria-pressed="false" disabled>{copy.last}</button>
            </div>
          </div>
          <div role="group" aria-label={copy.goal}>
            <span aria-hidden="true">{copy.goal}</span>
            <div className="app-segments">
              {GOALS.map((target) => (
                <button key={target} type="button" aria-pressed={state.goal === target} onClick={() => dispatch({ type: "goal", target })}>
                  {`${target} GB`}
                </button>
              ))}
            </div>
          </div>
        </div>
        <p className="app-status" role="status">{status(props)}</p>
      </div>

      <div className="app-scroll" tabIndex={0} role="region" aria-label={copy.nav.clean}>
        <div role="status">{items.length === 0 && <p className="app-empty">{copy.noMatch}</p>}</div>
        {GROUPS.map((group) => {
          const rows = items.filter((item) => item.group === group)
          if (rows.length === 0) return null
          const bulk = rows.filter(inBulk)
          const on = bulk.filter((item) => state.picked.includes(item.id)).length
          const some = rows.some((item) => state.picked.includes(item.id))
          const total = sum(rows.filter(selectable))
          return (
            <section key={group} className="app-group">
              <header>
                {bulk.length > 0 ? (
                  <Check
                    id={`demo-${group}`}
                    label={`${copy.selectAll}: ${copy.groups[group]}`}
                    checked={on === bulk.length}
                    partial={some && on < bulk.length}
                    onChange={() => dispatch({ type: "bulk", ids: bulk.map((item) => item.id) })}
                  />
                ) : (
                  <span className="app-check" />
                )}
                <h4>{bulk.length > 0 ? <label htmlFor={`demo-${group}`}>{copy.groups[group]}</label> : copy.groups[group]}</h4>
                {total > 0 && <span>{size(total)}</span>}
              </header>
              <ul>
                {rows.map((item) => {
                  const [name, text] = copy.items[item.id]
                  const facts = [
                    item.closeFirst && fill(copy.closeFirst, { program: item.closeFirst }),
                    item.idleDays && `${fill(copy.idle, { days: item.idleDays })} ·`,
                    text,
                  ]
                  return (
                    <li key={item.id} data-open={open === item.id || undefined}>
                      <label className="app-row">
                        {item.shown === "guide" ? (
                          <span className="app-check"><InfoIcon aria-hidden="true" /></span>
                        ) : (
                          <Check
                            checked={state.picked.includes(item.id)}
                            disabled={!selectable(item)}
                            onChange={() => dispatch({ type: "toggle", id: item.id })}
                          />
                        )}
                        <span className="app-name">
                          <b>{name}</b>
                          <small>{facts.filter(Boolean).join(" ")}</small>
                        </span>
                        <Badge item={item} copy={copy} />
                        <span className="app-size">
                          {item.shown === "blocked" ? (
                            <small>{copy.notMeasured}</small>
                          ) : (
                            <>
                              {item.estimate && <small>{copy.upTo} </small>}
                              <b>{size(item.gb)}</b>
                            </>
                          )}
                        </span>
                      </label>
                      <button
                        type="button"
                        className="app-more"
                        aria-label={`${copy.details}: ${name}`}
                        aria-expanded={open === item.id}
                        onClick={() => setOpen(open === item.id ? null : item.id)}
                      >
                        <ChevronDownIcon aria-hidden="true" />
                      </button>
                      <div className="app-details" inert={open !== item.id}>
                        <div>{item.run ? <code><PathText text={item.run} /></code> : <p>{copy.guides[item.id]}</p>}</div>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })}
      </div>

      <footer className="app-foot">
        <p data-testid="demo-summary">
          {picked.length === 0 ? copy.none : `${count(picked.length, copy)} · ${size(sum(picked), true)}`}
        </p>
        <Button size="lg" disabled={picked.length === 0} onClick={() => dispatch({ type: "stage", stage: "preview" })}>
          {copy.preview}
        </Button>
      </footer>
    </>
  )
}

const count = (n: number, copy: DemoCopy) => (n === 1 ? copy.count.one : fill(copy.count.many, { n }))

function Check({ id, label, checked, partial = false, disabled, onChange }: {
  id?: string
  label?: string
  checked: boolean
  partial?: boolean
  disabled?: boolean
  onChange: () => void
}) {
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    ref.current!.indeterminate = partial
  }, [partial])
  return (
    <span className="app-check">
      <input ref={ref} id={id} type="checkbox" aria-label={label} checked={checked} disabled={disabled} onChange={onChange} />
    </span>
  )
}

function Preview(props: ViewProps) {
  const { state, dispatch, copy, size } = props
  const steps = stepsOf(state.picked)
  const gain = size(sum(steps.filter(runs)))
  const asking = state.stage === "confirm"
  const opener = useRef<HTMLButtonElement>(null)

  return (
    <>
      <div className="app-page" inert={asking}>
        <div className="app-head">
          <Title>{copy.previewTitle}</Title>
          <p>{fill(copy.previewLead, { size: gain })}</p>
          <DriveBar {...props} />
        </div>
        <ol className="app-scroll app-steps" tabIndex={0} aria-label={copy.previewTitle}>
          {steps.map((item) => (
            <li key={item.id}>
              <div>
                <b>{copy.items[item.id][0]}</b>
                <Badge item={item} copy={copy} />
                <span className="app-size">
                  {item.estimate && <small>{copy.upTo} </small>}
                  <b>{size(item.gb)}</b>
                </span>
              </div>
              {item.closeFirst && (
                <p className="app-callout"><TriangleAlertIcon aria-hidden="true" />{fill(copy.waits, { program: item.closeFirst })}</p>
              )}
              {item.run && <code><PathText text={item.run} /></code>}
            </li>
          ))}
        </ol>
        <footer className="app-foot">
          <Button variant="ghost" size="lg" onClick={() => dispatch({ type: "stage", stage: "list" })}>{copy.goBack}</Button>
          <Button ref={opener} size="lg" disabled={!steps.some(runs)} onClick={() => dispatch({ type: "stage", stage: "confirm" })}>
            {fill(copy.delete, { size: gain })}
          </Button>
        </footer>
      </div>
      {asking && <Confirm {...props} opener={opener} gain={gain} losses={steps.filter((item) => item.risk === "loss")} />}
    </>
  )
}

interface ConfirmProps extends ViewProps {
  opener: RefObject<HTMLButtonElement | null>
  gain: string
  losses: DemoItem[]
}

function Confirm({ dispatch, copy, opener, gain, losses }: ConfirmProps) {
  const cancel = useRef<HTMLButtonElement>(null)
  const close = () => dispatch({ type: "stage", stage: "preview" })
  useEffect(() => {
    const button = opener.current
    cancel.current?.focus({ preventScroll: true })
    // By then the page under the question is no longer inert.
    return () => button?.focus({ preventScroll: true })
  }, [opener])

  return (
    // The second click of a double click on "Delete" lands here: it is not an answer.
    <div
      className="app-scrim"
      onMouseDown={(event) => event.target === event.currentTarget && event.preventDefault()} // the focus stays in the question
      onClick={(event) => event.target === event.currentTarget && event.detail < 2 && close()}
    >
      <div
        role="alertdialog"
        tabIndex={-1} // keeps the focus, and Escape, inside after a click on the text
        aria-labelledby="demo-confirm"
        aria-describedby="demo-confirm-text"
        className="app-dialog"
        onKeyDown={(event) => event.key === "Escape" && close()}
      >
        <h3 id="demo-confirm">{fill(copy.confirmTitle, { size: gain })}</h3>
        <p id="demo-confirm-text">{copy.confirmText}</p>
        {losses.length > 0 && (
          <>
            <p><b>{losses.length === 1 ? copy.lossOne : fill(copy.lossMany, { n: losses.length })}</b></p>
            <ul>
              {losses.map((item) => (
                <li key={item.id}><b>{copy.items[item.id][0]}</b><small>{copy.items[item.id][1]}</small></li>
              ))}
            </ul>
          </>
        )}
        <div>
          <Button ref={cancel} variant="outline" size="lg" onClick={close}>{copy.cancel}</Button>
          <Button size="lg" className="app-danger bg-[#dc2626] hover:bg-[#b91c1c]" onClick={() => dispatch({ type: "start" })}>{copy.deleteForGood}</Button>
        </div>
      </div>
    </div>
  )
}

/** The running cleanup and its report share the list: each step only changes its mark. */
function Cleaning(props: ViewProps) {
  const { state, dispatch, copy, size } = props
  const report = state.stage === "report"
  const freed = freedBy(state)
  const { now } = driveOf(state)
  const result = fill(copy.reportLead, { before: size(now - freed), after: size(now) })
  const title =
    report ? (state.stopped ? copy.stoppedTitle : fill(copy.reportTitle, { size: size(freed) }))
    : state.stopped ? copy.stopping
    : copy.cleaning

  return (
    <>
      <div className="app-head">
        <Title>{title}</Title>
        <p>{report ? result : fill(copy.freedSoFar, { size: size(freed) })}</p>
        {/* Read aloud at the start and at the end, not at every step. */}
        <p role="status" className="sr-only">{report ? `${title}. ${result}` : title}</p>
        <DriveBar {...props} />
      </div>
      <ol className="app-scroll app-steps" tabIndex={0} aria-label={title}>
        {stepsOf(state.steps).map((item, i) => {
          const over = i < state.done
          const cleaned = over && runs(item)
          const kept = report && cleaned && item.id === "temp"
          const [Mark, label] =
            cleaned ? (kept ? [TriangleAlertIcon, copy.cleanedKept] as const : [CircleCheckIcon, copy.cleaned] as const)
            : over || report ? [MinusIcon, copy.skipped] as const
            : i === state.done ? [LoaderCircleIcon, copy.cleaning] as const
            : [MinusIcon, copy.queued] as const
          return (
            <li key={item.id} data-state={kept ? "kept" : cleaned ? "done" : !over && !report && i === state.done ? "running" : "idle"}>
              <div>
                <Mark role="img" aria-label={label} />
                <b>{copy.items[item.id][0]}</b>
                <span className="app-size">
                  {cleaned || !report ? <b>{size(item.gb)}</b> : <small>{copy.skipped}</small>}
                </span>
              </div>
              {kept && (
                <div className="app-kept">
                  <p>{copy.kept}</p>
                  <code><PathText text={`${item.run}\\bun-1234\\chroma.exe`} /></code>
                  <p>{copy.usedBy} bun.exe (8124) ← claude.exe (4410)</p>
                </div>
              )}
              {report && item.closeFirst && <p className="app-kept">{fill(copy.closeFirst, { program: item.closeFirst })}</p>}
            </li>
          )
        })}
      </ol>
      <footer className="app-foot">
        {report ? (
          <Button size="lg" onClick={() => dispatch({ type: "stage", stage: "list" })}>{copy.toList}</Button>
        ) : (
          <Button variant="outline" size="lg" aria-disabled={state.stopped} onClick={() => dispatch({ type: "stop" })}>{copy.stop}</Button>
        )}
      </footer>
    </>
  )
}
