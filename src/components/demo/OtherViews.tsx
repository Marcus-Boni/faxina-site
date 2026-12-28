import { useEffect, useRef, useState } from "react"
import { ActivityIcon, ChevronRightIcon, CircleCheckIcon, FileIcon, FolderIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { fill } from "@/i18n/demo"
import { APPDATA, LOCAL, LOOSE, type SampleFolder } from "@/lib/sample-folders"
import { layouts, mapStyle } from "@/lib/squarify"
import type { ViewProps } from "./CleanView"
import { DRIVE, ITEMS, driveOf, type DemoItemId } from "./demo-state"

const FILES = [
  ["docker_data.vhdx", "C:\\Users\\ana\\AppData\\Local\\Docker", 24.2],
  ["hiberfil.sys", "C:\\", 6.7],
] as const

export function ExploreView({ state, dispatch, copy, size }: ViewProps) {
  const text = copy.explore
  const [tab, setTab] = useState<keyof typeof text.tabs>("folders")
  const [inside, setInside] = useState(false)
  const folder = inside ? LOCAL : APPDATA
  const place = useRef<HTMLElement>(null)
  const shown = useRef(inside)

  // The button that opened the folder is gone, so the focus moves to its name.
  useEffect(() => {
    if (shown.current === inside) return
    shown.current = inside
    place.current?.focus({ preventScroll: true })
  }, [inside])

  /** What is left of a folder after the demo's own cleanups, and how much of that Clean up offers. */
  const measure = ({ gb, items = [] }: SampleFolder) => {
    const of = (gone: boolean) =>
      ITEMS.reduce((total, item) => total + (items.includes(item.id) && state.gone.includes(item.id) === gone ? item.gb : 0), 0)
    return { gb: gb - of(true), clean: of(false) }
  }
  const rows = folder.children!
    .map((child) => ({ child, name: child.name === LOOSE ? text.loose : child.name, ...measure(child) }))
    .filter((row) => row.gb > 0.05)
    .sort((a, b) => b.gb - a.gb)
  const { wide, narrow } = layouts(rows.map((row) => row.gb))
  const whole = measure(folder)

  return (
    <>
      <div className="app-head">
        <h3>{text.title}</h3>
        <div className="app-tools">
          <div className="app-segments" role="group" aria-label={text.title}>
            {(Object.keys(text.tabs) as (keyof typeof text.tabs)[]).map((key) => (
              <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)}>{text.tabs[key]}</button>
            ))}
          </div>
          {tab !== "files" && (
            <nav className="app-crumbs" aria-label="C:\Users\ana\AppData">
              {inside ? <button type="button" onClick={() => setInside(false)}>AppData</button> : <b ref={place} tabIndex={-1} aria-current="location">AppData</b>}
              {inside && <><span aria-hidden="true">/</span><b ref={place} tabIndex={-1} aria-current="location">Local</b></>}
              <b>{size(whole.gb)}</b>
            </nav>
          )}
        </div>
      </div>

      {tab === "folders" && (
        <ul className="app-scroll app-rows" tabIndex={0} aria-label={text.tabs.folders}>
          {rows.map(({ child, name, gb, clean }) => {
            const row = (
              <>
                {child.name === LOOSE ? <FileIcon aria-hidden="true" /> : <FolderIcon aria-hidden="true" />}
                <span className="app-name">
                  <b>{name}</b>
                  {clean > 0 && <small>{fill(text.offer, { size: size(clean) })}</small>}
                </span>
                <span className="app-share" aria-hidden="true">
                  <i style={{ transform: `scaleX(${gb / whole.gb})` }} />
                  <i data-part="reclaim" style={{ transform: `scaleX(${clean / whole.gb})` }} />
                </span>
                <b className="app-size">{size(gb)}</b>
                <span className="app-go">{child === LOCAL && <ChevronRightIcon aria-hidden="true" />}</span>
              </>
            )
            return (
              <li key={name}>
                {child === LOCAL ? <button type="button" onClick={() => setInside(true)}>{row}</button> : <div>{row}</div>}
              </li>
            )
          })}
        </ul>
      )}

      {tab === "map" && (
        <ul className="map app-map" aria-label={text.tabs.map}>
          {rows.map(({ child, name, gb, clean }, i) => {
            const all = clean > 0 && clean >= gb - 0.05
            const block = (
              <>
                <span>{name}</span>
                <b>{size(gb)}</b>
                {clean > 0 && <small>{fill(text.offer, { size: size(clean) })}</small>}
                {clean > 0 && !all && <i style={{ width: `${(clean / gb) * 100}%` }} aria-hidden="true" />}
              </>
            )
            return (
              <li
                key={name}
                data-kind={child.name === LOOSE ? "loose" : all ? "whole" : "part"}
                style={mapStyle(wide[i], narrow[i])}
              >
                {child === LOCAL ? <button type="button" onClick={() => setInside(true)}>{block}</button> : <div>{block}</div>}
              </li>
            )
          })}
        </ul>
      )}

      {tab === "files" && (
        <ul className="app-scroll app-rows" tabIndex={0} aria-label={text.tabs.files}>
          {FILES.map(([name, path, gb]) => (
            <li key={name}>
              <div>
                <FileIcon aria-hidden="true" />
                <span className="app-name"><b>{name}</b><small>{path}</small></span>
                <b className="app-size">{size(gb)}</b>
              </div>
            </li>
          ))}
        </ul>
      )}

      {tab !== "files" && whole.clean > 0 && (
        <footer className="app-foot">
          <p>{fill(text.legend, { size: size(whole.clean) })}</p>
          <Button variant="outline" size="lg" onClick={() => dispatch({ type: "show", view: "clean" })}>{text.see}</Button>
        </footer>
      )}
    </>
  )
}

function Rows({ rows }: { rows: readonly (readonly string[])[] }) {
  return (
    <ul className="app-rows">
      {rows.map(([name, detail, value]) => (
        <li key={name}>
          <div>
            <span className="app-name"><b>{name}</b><small>{detail}</small></span>
            <b className="app-size">{value}</b>
          </div>
        </li>
      ))}
    </ul>
  )
}

/** The items of `copy.history.rows`, in that order. */
const REFILLS: readonly DemoItemId[] = ["edge", "uv", "temp", "npm"]

export function HistoryView({ state, copy, size, months: before }: ViewProps & { months: readonly { label: string; gb: number }[] }) {
  const text = copy.history
  // What the visitor cleaned here counts too, in the current month, which comes first.
  const freed = driveOf(state).now - DRIVE.free
  const months = before.map((month, i) => (i === 0 ? { ...month, gb: month.gb + freed } : month))
  const largest = Math.max(...months.map((month) => month.gb))
  const [paceTitle, pace, paceDetail] = text.pace
  return (
    <div className="app-scroll app-read" tabIndex={0} role="region" aria-label={copy.nav.history}>
      <h3>{fill(text.title, { size: size(months.reduce((total, month) => total + month.gb, 0)) })}</h3>
      <p>{text.note}</p>
      {/* As in the app, a cleanup restarts the pace. */}
      {freed === 0 && (
        <>
          <h4>{paceTitle}</h4>
          <Rows rows={[[pace, paceDetail, ""]]} />
        </>
      )}
      <h4>{text.again}</h4>
      <Rows rows={text.rows.map(([name, detail, now], i) => [name, detail, state.gone.includes(REFILLS[i]) ? "" : now])} />
      <h4>{text.monthly}</h4>
      <dl className="months">
        {months.map((month) => (
          <div key={month.label}>
            <dt>{month.label}</dt>
            <dd><i style={{ "--share": month.gb / largest } as React.CSSProperties} aria-hidden="true" />{size(month.gb)}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

export function CheckupView({ copy }: ViewProps) {
  const text = copy.checkup
  const [phase, setPhase] = useState<"idle" | "running" | "done">("idle")
  useEffect(() => {
    if (phase !== "running") return
    const timer = setTimeout(() => setPhase("done"), 1800)
    return () => clearTimeout(timer)
  }, [phase])

  return (
    <div className="app-scroll app-read" tabIndex={0} role="region" aria-label={copy.nav.checkup}>
      <h3>{text.title}</h3>
      <p>{text.text}</p>
      {/* `aria-disabled` keeps the focus on the button while the test runs. */}
      <Button size="lg" aria-disabled={phase === "running"} onClick={() => phase !== "running" && setPhase("running")}>
        <ActivityIcon aria-hidden="true" />
        {phase === "running" ? text.running : phase === "done" ? text.again : text.run}
      </Button>
      <div role="status">
        {phase === "done" && (
          <div className="app-result">
            <CircleCheckIcon aria-hidden="true" />
            <div><b>{text.fine}</b><p>{text.fineText}</p></div>
          </div>
        )}
      </div>
      {phase === "done" && (
        <>
          <h4>{text.memory}</h4>
          <p><small>{text.memoryFree}</small></p>
          <Rows rows={text.rows} />
        </>
      )}
    </div>
  )
}
