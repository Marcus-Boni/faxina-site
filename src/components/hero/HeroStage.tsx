import { Component, Suspense, lazy, useEffect, useRef, useState, type ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { useDarkTheme } from "@/hooks/use-dark-theme"
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion"
import type { HeroCopy } from "@/i18n/hero"
import type { Locale } from "@/i18n/config"
import { CACHE_PIECES, SAMPLE } from "./disk-model"

// Three.js lives only behind this import: visitors without WebGL or with reduced motion never fetch it.
const DiskScene = lazy(() => import("./DiskScene"))

type Stage = "preview" | "cleaned"
type SceneStatus = "waiting" | "ready" | "off"

function supportsWebGL(): boolean {
  try {
    return Boolean(document.createElement("canvas").getContext("webgl2"))
  } catch {
    return false
  }
}

class SceneBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.onError()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

interface HeroStageProps {
  locale: Locale
  copy: HeroCopy
  children?: ReactNode
}

/** `children` is the static render shown until, or instead of, the live scene. */
export function HeroStage({ locale, copy, children }: HeroStageProps) {
  const reduced = usePrefersReducedMotion()
  const dark = useDarkTheme()
  const [status, setStatus] = useState<SceneStatus>("waiting")
  const [load, setLoad] = useState(false)
  const [stage, setStage] = useState<Stage>("preview")
  const [visible, setVisible] = useState(true)
  const stageRef = useRef<HTMLDivElement>(null)
  const labelRefs = useRef<(HTMLElement | null)[]>([])

  const phase: SceneStatus = reduced ? "off" : status
  const live = load && phase !== "off"
  // The static picture shows the preview, so the numbers beside it must match.
  const cleaned = live && stage === "cleaned"

  useEffect(() => {
    if (reduced || load || status === "off") return
    const start = () => (supportsWebGL() ? setLoad(true) : setStatus("off"))
    if ("requestIdleCallback" in window) {
      const id = requestIdleCallback(start, { timeout: 1200 })
      return () => cancelIdleCallback(id)
    }
    const id = setTimeout(start, 300)
    return () => clearTimeout(id)
  }, [reduced, load, status])

  // Reduced motion can take the scene away and bring it back: the next one starts from its first frame.
  useEffect(() => {
    if (!live) return
    return () => {
      setStatus((current) => (current === "ready" ? "waiting" : current))
      setStage("preview") // a scene that comes back must not clean without a new press
    }
  }, [live])

  useEffect(() => {
    const element = stageRef.current
    if (!element) return
    let onScreen = true
    const update = () => setVisible(onScreen && document.visibilityState === "visible")
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting
      update()
    })
    observer.observe(element)
    document.addEventListener("visibilitychange", update)
    return () => {
      observer.disconnect()
      document.removeEventListener("visibilitychange", update)
    }
  }, [])

  const number = new Intl.NumberFormat(locale === "pt-br" ? "pt-BR" : "en-US", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })
  const size = (gb: number, upTo = false) => `${upTo ? `${copy.upTo} ` : ""}${number.format(gb)} GB`
  const percent = (value: number) => `${(value / SAMPLE.totalGb) * 100}%`

  return (
    <>
      <div ref={stageRef} className="hero-stage" data-scene={phase} aria-hidden="true">
        <div className="hero-still">{children}</div>
        {/* On narrow screens the legend sits below the fold, so the picture carries its own key. */}
        <p className="hero-key">
          {copy.sampleShort}
          <span data-swatch="reclaim">{cleaned ? copy.back : copy.toFree}</span>
          <b>{size(SAMPLE.reclaimGb, !cleaned)}</b>
        </p>
        {live && (
          <SceneBoundary onError={() => setStatus("off")}>
            <Suspense fallback={null}>
              <div className="hero-canvas">
                <DiskScene
                  stage={stage}
                  labelRefs={labelRefs}
                  dark={dark}
                  visible={visible}
                  onReady={() => setStatus("ready")}
                  onLost={() => setStatus("off")}
                />
              </div>
            </Suspense>
          </SceneBoundary>
        )}
        {live &&
          CACHE_PIECES.map((piece, i) => (
            <span
              key={piece.id}
              ref={(el) => {
                labelRefs.current[i] = el
              }}
              className="hero-label"
              data-side={piece.label}
            >
              <span>
                {copy.items[piece.id]}
                <b>{size(piece.gb, piece.upTo)}</b>
              </span>
            </span>
          ))}
      </div>

      <div className="hero-disk">
        <div className="hero-disk-head">
          <p className="hero-disk-title">
            {copy.freeOnDrive.replace("{size}", size(cleaned ? SAMPLE.freeGb + SAMPLE.reclaimGb : SAMPLE.freeGb))}
          </p>
          <div className="hero-control" data-live={live && status === "ready"}>
            <p role="status">{cleaned ? copy.statusCleaned.replace("{size}", size(SAMPLE.reclaimGb)) : copy.statusPreview}</p>
            <Button variant="outline" size="lg" onClick={() => setStage(cleaned ? "preview" : "cleaned")}>
              {cleaned ? copy.restart : copy.clean}
            </Button>
          </div>
        </div>
        <div className="hero-bar" aria-hidden="true">
          <span className="hero-bar-used" style={{ width: percent(SAMPLE.usedGb) }} />
          <span className="hero-bar-reclaim" style={{ width: percent(SAMPLE.reclaimGb) }} />
        </div>
        <div className="hero-disk-foot">
          <dl className="hero-legend">
            <div>
              <dt data-swatch="used">{copy.inUse}</dt>
              <dd>{size(SAMPLE.usedGb)}</dd>
            </div>
            <div>
              <dt data-swatch="reclaim">{cleaned ? copy.back : copy.toFree}</dt>
              <dd className="text-brand-blue-text">{size(SAMPLE.reclaimGb, !cleaned)}</dd>
            </div>
            <div>
              <dt data-swatch="free">{cleaned ? copy.freeBefore : copy.free}</dt>
              <dd>{size(SAMPLE.freeGb)}</dd>
            </div>
          </dl>
          <p className="text-[0.8125rem] text-muted-foreground">{copy.sample}</p>
        </div>
        <ul className="hero-items" aria-label={copy.itemsLabel}>
          {CACHE_PIECES.map((piece) => (
            <li key={piece.id}>
              <span>{copy.items[piece.id]}</span>
              <span>{size(piece.gb, piece.upTo)}</span>
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}
