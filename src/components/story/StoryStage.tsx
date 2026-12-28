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
    const chapters = [...(box.current?.closest("section")?.querySelectorAll("[data-chapter]") ?? [])]
    const read = () => {
      const height = window.innerHeight
      // On narrow screens the drive holds the top third, and a chapter moves it once its title is up.
      const [from, to] = matchMedia("(width >= 64rem)").matches ? [0.85, 0.35] : [0.8, 0.45]
      progress.current = storyAt(chapters.map((c) => c.getBoundingClientRect().top / height), from, to)
      setShot(shotAt(progress.current))
      setFound(progress.current > 0.75) // the scan has reached the blue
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
