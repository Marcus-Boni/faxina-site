import { Suspense, lazy, useEffect, useRef, useState, type ReactNode } from "react"
import { SceneBoundary } from "@/components/three/SceneBoundary"
import { useScene } from "@/components/three/use-scene"
import { DiskLabels } from "@/components/hero/DiskLabels"
import { HALFWAY_GB, SAMPLE } from "@/components/hero/disk-model"
import { sizeFormatter } from "@/components/hero/size"
import { useDarkTheme } from "@/hooks/use-dark-theme"
import type { HeroCopy } from "@/i18n/hero"
import type { Locale } from "@/i18n/config"
import { shotAt, storyAt, type StoryShot } from "./story-progress"

const DiskScene = lazy(() => import("@/components/hero/DiskScene"))

interface StoryStageProps {
  locale: Locale
  copy: Pick<HeroCopy, "items" | "upTo" | "toFree" | "back" | "sampleShort">
  children?: ReactNode
}

/** The drive beside the chapters. The page scroll is its only clock; `children` are the static pictures. */
export function StoryStage({ locale, copy, children }: StoryStageProps) {
  const dark = useDarkTheme()
  const box = useRef<HTMLDivElement>(null)
  const labelRefs = useRef<(HTMLElement | null)[]>([])
  const progress = useRef(0)
  const [shot, setShot] = useState<StoryShot>("preview")
  const [found, setFound] = useState(false)
  const { phase, live, visible, onReady, onLost } = useScene(box)

  useEffect(() => {
    const section = box.current?.closest("section")
    const chapters = [...(section?.querySelectorAll("[data-chapter]") ?? [])]
    const next = section?.nextElementSibling // the app's window: the drive turns into its bar on the way there
    const read = () => {
      const height = window.innerHeight
      // On narrow screens the drive holds the top third, and a chapter moves it once its title is up.
      const wide = matchMedia("(width >= 64rem)").matches
      const [from, to] = wide ? [0.85, 0.35] : [0.8, 0.45]
      const tops = chapters.map((c) => c.getBoundingClientRect().top / height)
      // Beside the text, the first move waits for the drive to be pinned: the dive is worth seeing whole.
      if (wide) tops[0] = to + (tops[0] - 0.12) * ((from - to) / 0.43)
      const told = storyAt(tops, from, to)
      progress.current = told
      if (next) {
        // The turn into the bar starts where the last chapter ends, even on a short screen, and is over while the drive is still in view.
        const top = next.getBoundingClientRect().top / height
        const end = to + (wide ? 0.3 : 0)
        const start = Math.min(end + from - to, to + top - tops[tops.length - 1])
        progress.current += storyAt([top], Math.max(start, end + 0.01), end)
      }
      setShot(shotAt(told))
      setFound(told > 0.75) // the scan has reached the blue
    }
    read()
    window.addEventListener("scroll", read, { passive: true })
    window.addEventListener("resize", read)
    return () => {
      window.removeEventListener("scroll", read)
      window.removeEventListener("resize", read)
    }
  }, [])

  // Without the scene the pictures take over: fetch them all now, so none is missing when its chapter comes.
  useEffect(() => {
    if (phase !== "off") return
    const theme = dark ? "dark" : "light"
    for (const image of box.current!.querySelectorAll<HTMLImageElement>(`img[data-theme="${theme}"]`)) image.loading = "eager"
  }, [phase, dark])

  const size = sizeFormatter(locale, copy.upTo)
  const freed = shot === "cleaned" ? SAMPLE.reclaimGb : shot === "cleaning" ? HALFWAY_GB : 0

  return (
    <div ref={box} className="story-stage" data-scene={phase} data-shot={shot} data-found={found || undefined} aria-hidden="true">
      <div className="story-still">{children}</div>
      {live && (
        <SceneBoundary onError={onLost}>
          <Suspense fallback={null}>
            <div className="hero-canvas">
              <DiskScene
                progress={progress}
                labelRefs={labelRefs}
                dark={dark}
                visible={visible}
                onReady={onReady}
                onLost={onLost}
              />
            </div>
          </Suspense>
        </SceneBoundary>
      )}
      {live && <DiskLabels labelRefs={labelRefs} items={copy.items} size={size} />}
      <p className="hero-key">
        {copy.sampleShort}
        <span data-swatch="reclaim">{freed ? copy.back : copy.toFree}</span>
        <b>{size(freed || SAMPLE.reclaimGb, !freed)}</b>
      </p>
    </div>
  )
}
