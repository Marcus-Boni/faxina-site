import { useEffect, useReducer, useState } from "react"
import { ActivityIcon, ChartPieIcon, ClockIcon, ListChecksIcon, RotateCcwIcon } from "lucide-react"
import { sizeFormatter } from "@/components/hero/size"
import { Button } from "@/components/ui/button"
import type { Locale } from "@/i18n/config"
import type { DemoCopy } from "@/i18n/demo"
import { CleanView } from "./CleanView"
import { CheckupView, ExploreView, HistoryView } from "./OtherViews"
import { INITIAL, demoReducer, type View } from "./demo-state"

const NAV: readonly [View, typeof ClockIcon][] = [
  ["clean", ListChecksIcon],
  ["explore", ChartPieIcon],
  ["history", ClockIcon],
  ["checkup", ActivityIcon],
]

interface DemoWindowProps {
  locale: Locale
  copy: DemoCopy
  months: readonly { label: string; gb: number }[]
  /** The app's mark, optimized at build time. */
  icon: string
}

/** The app's window, working on a sample drive. Real controls, no script: the visitor is the one who cleans. */
export function DemoWindow({ locale, copy, months, icon }: DemoWindowProps) {
  const [state, dispatch] = useReducer(demoReducer, INITIAL)
  const [round, setRound] = useState(0)

  // Lives here, so the cleanup goes on while the visitor looks at another screen.
  useEffect(() => {
    if (state.stage !== "cleaning") return
    const timer = setTimeout(() => dispatch({ type: "tick" }), 600)
    return () => clearTimeout(timer)
  }, [state.stage, state.done])

  const view = { state, dispatch, copy, size: sizeFormatter(locale, copy.upTo) }

  return (
    <div className="app-demo">
      <div className="app-window" role="group" aria-label={copy.window}>
        <div className="app-side" inert={state.view === "clean" && state.stage === "confirm"}>
          <p className="app-brand"><img src={icon} alt="" width="24" height="24" />Faxina</p>
          <nav aria-label={copy.screens}>
            {NAV.map(([id, Icon]) => (
              <button key={id} type="button" aria-current={state.view === id ? "page" : undefined} onClick={() => dispatch({ type: "show", view: id })}>
                <Icon aria-hidden="true" />
                {copy.nav[id]}
              </button>
            ))}
          </nav>
        </div>
        <div className="app-main" key={round}>
          <svg className="app-caption" viewBox="0 0 102 10" aria-hidden="true">
            <path d="M0 5h10 M46.5 0.5h9v9h-9z M92 0l10 10 M102 0L92 10" />
          </svg>
          {state.view === "clean" && <CleanView {...view} />}
          {state.view === "explore" && <ExploreView {...view} />}
          {state.view === "history" && <HistoryView {...view} months={months} />}
          {state.view === "checkup" && <CheckupView {...view} />}
        </div>
      </div>
      <p className="app-note">
        {copy.sample}
        <Button variant="ghost" size="lg" onClick={() => (dispatch({ type: "reset" }), setRound(round + 1))}>
          <RotateCcwIcon aria-hidden="true" />
          {copy.reset}
        </Button>
      </p>
    </div>
  )
}
