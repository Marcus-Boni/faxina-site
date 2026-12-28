import { useEffect, useRef, type ReactNode } from "react"
import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { ReactLenis, type LenisRef } from "lenis/react"
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion"

gsap.registerPlugin(ScrollTrigger)

interface SmoothScrollProps {
  children: ReactNode
}

/**
 * Optional unified scroll clock (Lenis driven by GSAP's ticker + ScrollTrigger sync).
 * Follows the exact architecture in brief/TOOLBOX.md:
 * - autoRaf: false so Lenis shares GSAP's single clock (no pinned-section jitter).
 * - lagSmoothing(0) so scroll position and scrubbed timelines stay locked.
 * - Full bypass when prefers-reduced-motion is active.
 *
 * NOTE: Only mount this if the page uses GSAP ScrollTrigger + Lenis.
 * If using native browser scroll (e.g. build-threejs-scroll-worlds), do not mount Lenis.
 */
export function SmoothScroll({ children }: SmoothScrollProps) {
  const lenisRef = useRef<LenisRef>(null)
  const reduced = usePrefersReducedMotion()

  useEffect(() => {
    if (reduced) return

    const update = (time: number) => {
      lenisRef.current?.lenis?.raf(time * 1000)
    }
    const lenis = lenisRef.current?.lenis

    gsap.ticker.add(update)
    gsap.ticker.lagSmoothing(0)
    lenis?.on("scroll", ScrollTrigger.update)

    return () => {
      gsap.ticker.remove(update)
      lenis?.off("scroll", ScrollTrigger.update)
    }
  }, [reduced])

  if (reduced) {
    return <>{children}</>
  }

  return (
    <ReactLenis root ref={lenisRef} options={{ autoRaf: false }}>
      {children}
    </ReactLenis>
  )
}
