import { useEffect, useState, type RefObject } from "react"
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion"

export type ScenePhase = "waiting" | "ready" | "off"

function supportsWebGL(): boolean {
  try {
    return Boolean(document.createElement("canvas").getContext("webgl2"))
  } catch {
    return false
  }
}

/**
 * The life of one 3D scene: it loads when its box comes near the screen, draws only while the box and
 * the tab are visible, and turns "off" (the static picture stays) with reduced motion, without WebGL,
 * or after an error or a lost context.
 */
export function useScene(box: RefObject<HTMLElement | null>) {
  const reduced = usePrefersReducedMotion()
  const [status, setStatus] = useState<ScenePhase>("waiting")
  const [near, setNear] = useState(false)
  const [load, setLoad] = useState(false)
  const [visible, setVisible] = useState(false)

  const phase: ScenePhase = reduced ? "off" : status
  const live = load && phase !== "off"

  useEffect(() => {
    const element = box.current
    if (!element) return
    let onScreen = false
    const update = () => setVisible(onScreen && document.visibilityState === "visible")
    // One pixel in: a box that only touches the edge of the screen counts as intersecting.
    const screen = new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting
        update()
      },
      { rootMargin: "-1px 0px" },
    )
    const approach = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        setNear(true)
        approach.disconnect()
      },
      { rootMargin: "75% 0px" },
    )
    screen.observe(element)
    approach.observe(element)
    document.addEventListener("visibilitychange", update)
    return () => {
      screen.disconnect()
      approach.disconnect()
      document.removeEventListener("visibilitychange", update)
    }
  }, [box])

  useEffect(() => {
    if (!near || reduced || load || status === "off") return
    const start = () => (supportsWebGL() ? setLoad(true) : setStatus("off"))
    if ("requestIdleCallback" in window) {
      const id = requestIdleCallback(start, { timeout: 1200 })
      return () => cancelIdleCallback(id)
    }
    const id = setTimeout(start, 300)
    return () => clearTimeout(id)
  }, [near, reduced, load, status])

  // Reduced motion can take the scene away and bring it back: the next one starts from its first frame.
  useEffect(() => {
    if (live) return () => setStatus((current) => (current === "ready" ? "waiting" : current))
  }, [live])

  return {
    phase,
    live,
    visible,
    onReady: () => setStatus("ready"),
    onLost: () => setStatus("off"),
  }
}
