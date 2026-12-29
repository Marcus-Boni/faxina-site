import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react"
import { Canvas, useFrame, useThree } from "@react-three/fiber"
import {
  BoxGeometry,
  CanvasTexture,
  Color,
  EdgesGeometry,
  type Group,
  type InstancedMesh,
  type LineSegments,
  Matrix4,
  type Mesh,
  type MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  Vector2,
  Vector3,
  type WebGLProgramParametersWithUniforms,
} from "three"
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js"
import { CACHE_PIECES, DRIVE, RECLAIM_LENGTH, RUN, USED_LENGTH } from "./disk-model"
import { BLOCKS, blockAt, CRUMBS, crumbAt, PITCH } from "./flight"

/** Story position: -1 in the air, 0 closed, 1 scanned, 2 open for review, 3 gathered to confirm, 4 half cleaned, 5 cleaned, 6 seen from the side, as the app's bar. Reversible at any point. */
const STORY = { apart: -1, closed: 0, preview: 2, cleaned: 5 } as const

/** The empty outline holds still for a moment, so the eye finds it before it fills. */
const HOLD_MS = 250
const SECONDS = { build: 2.3, scan: 1.3, open: 0.75, gather: 0.35, clean: 0.85 } as const
/** Reviewed one by one, the pieces stand apart. To be confirmed, they stand as one. */
const GATHERED = 0.65
/** When each piece leaves: which half of the run, and its place in it (0..1). */
const LEAVES = CACHE_PIECES.map(({ id }) => {
  const half = RUN.findIndex((ids) => ids.includes(id))
  return { half, order: RUN[half].indexOf(id) / (RUN[half].length - 1) }
})
const GAP = 0.04
const NEVER = -100

interface SceneProps {
  /** Where the story goes on its own clock. Ignored when `progress` drives it. */
  stage?: "preview" | "cleaned"
  /** Story position written by the page scroll. The camera then closes in on the free end. */
  progress?: RefObject<number>
  labelRefs: RefObject<(HTMLElement | null)[]>
  dark: boolean
  onReady: () => void
  /** The opening is over: the pieces are out and named. */
  onOpen?: () => void
}

interface DiskSceneProps extends SceneProps {
  visible: boolean
  onLost: () => void
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n))
const easeOut = (n: number) => 1 - (1 - n) ** 4
const easeInOut = (n: number) => (n < 0.5 ? 4 * n ** 3 : 1 - (-2 * n + 2) ** 3 / 2)
/** Progress of item `order` (0..1) inside a phase where neighbours overlap. */
const staggered = (phase: number, order: number) => clamp01((phase - order * 0.4) / 0.6)

function readToken(name: string): Color {
  return new Color(getComputedStyle(document.documentElement).getPropertyValue(name).trim())
}

/**
 * Places the lens so the whole drive fits the canvas, whatever its shape, leaving pixels for labels.
 * The angle is authored; only distance and centering are solved.
 */
function frameDrive(width: number, height: number, left = 8, from = 0, view?: Vector3) {
  // Same breakpoint as the labels and the still renders, so the live drive lands where the picture was.
  const narrow = !matchMedia("(width >= 64rem)").matches
  const direction = (view ?? (narrow ? new Vector3(26, 15, 21) : new Vector3(29.6, 12.4, 23))).clone().normalize()
  const gutter = Math.min(64, Math.max(20, width * 0.04)) // the page's own margin
  const pad = !narrow
    ? { top: 64, right: 164, bottom: 84, left }
    : from // the close shot of a phone carries names; a low screen has no room for them
      ? { top: Math.min(40, height * 0.13), right: 76, bottom: Math.min(52, height * 0.17), left: 14 }
      : { top: width < 600 ? 14 : 32, right: gutter, bottom: 14, left: gutter }
  const { length, side } = DRIVE
  const corners = [from, length].flatMap((x) =>
    [0, side].flatMap((y) => [0, side].map((z) => new Vector3(x, y, z))),
  )
  const lens = new PerspectiveCamera(26, width / height)
  const target = new Vector3(from + (length - from) * 0.62, side / 2, side / 2)
  let distance = 40
  const right = new Vector3()
  const up = new Vector3()
  const p = new Vector3()

  for (let i = 0; i < 24; i += 1) {
    lens.position.copy(target).addScaledVector(direction, distance)
    lens.lookAt(target)
    lens.updateMatrixWorld()
    let [minX, maxX, minY, maxY] = [Infinity, -Infinity, Infinity, -Infinity]
    for (const corner of corners) {
      p.copy(corner).project(lens)
      const x = ((p.x + 1) / 2) * width
      const y = ((1 - p.y) / 2) * height
      minX = Math.min(minX, x)
      maxX = Math.max(maxX, x)
      minY = Math.min(minY, y)
      maxY = Math.max(maxY, y)
    }
    const scale = Math.max(
      (maxX - minX) / Math.max(1, width - pad.left - pad.right),
      (maxY - minY) / Math.max(1, height - pad.top - pad.bottom),
    )
    distance *= 1 + (scale - 1) * 0.7
    const unitsPerPixel = (2 * distance * Math.tan((lens.fov * Math.PI) / 360)) / height
    right.setFromMatrixColumn(lens.matrixWorld, 0)
    up.setFromMatrixColumn(lens.matrixWorld, 1)
    // Slack goes to the left and is split evenly in height: the drive hugs the free end.
    target.addScaledVector(right, (maxX - (width - pad.right)) * unitsPerPixel)
    target.addScaledVector(up, ((pad.top + height - pad.bottom) / 2 - (minY + maxY) / 2) * unitsPerPixel)
  }
  return { fov: lens.fov, target, offset: direction.multiplyScalar(distance) }
}

/** The renderer drops its own context when it unmounts, so this must stop listening first. */
function ContextGuard({ onLost }: Pick<DiskSceneProps, "onLost">) {
  const canvas = useThree((state) => state.gl.domElement)
  useEffect(() => {
    canvas.addEventListener("webglcontextlost", onLost)
    return () => canvas.removeEventListener("webglcontextlost", onLost)
  }, [canvas, onLost])
  return null
}

/** Where the close shot starts: a few gray columns stay in view, so the slice keeps its context. */
const CLOSE_FROM = 11.5

const UP = new Vector3(0, 1, 0)

/** How the shot turns (radians) and closes in at each whole story position, from 0 to 6. */
const TURN = [0, 0, 0, -0.2, 0.26, 0, 0] as const
const ZOOM = [1, 1, 1, 0.94, 0.9, 1, 1] as const
function between(keys: readonly number[], at: number) {
  const i = Math.min(keys.length - 2, Math.max(0, Math.floor(at)))
  return keys[i] + (keys[i + 1] - keys[i]) * easeInOut(clamp01(at - i))
}

/** Dragging turns the drive. It comes back on its own, so the labels always return to where they read well. */
function useTurn(enabled: boolean) {
  const { gl, invalidate } = useThree()
  const turn = useRef({ held: false, x: 0, y: 0, toX: 0, toY: 0 })
  useEffect(() => {
    const canvas = gl.domElement
    if (!enabled) return
    const t = turn.current
    let from = { x: 0, y: 0, toX: 0, toY: 0 }
    const down = (event: PointerEvent) => {
      if (event.button !== 0) return
      t.held = true
      from = { x: event.clientX, y: event.clientY, toX: t.x, toY: t.y }
      canvas.setPointerCapture(event.pointerId)
      canvas.style.cursor = "grabbing"
    }
    const move = (event: PointerEvent) => {
      if (!t.held) return
      t.toX = Math.min(0.75, Math.max(-0.42, from.toX - (event.clientX - from.x) * 0.0045))
      t.toY = Math.min(0.3, Math.max(-0.2, from.toY + (event.clientY - from.y) * 0.003))
      invalidate()
    }
    const up = () => {
      t.held = false
      t.toX = t.toY = 0
      canvas.style.cursor = "grab"
      invalidate()
    }
    canvas.style.cursor = "grab"
    canvas.style.touchAction = "pan-y" // a finger still scrolls the page
    canvas.addEventListener("pointerdown", down)
    canvas.addEventListener("pointermove", move)
    canvas.addEventListener("pointerup", up)
    canvas.addEventListener("pointercancel", up)
    return () => {
      canvas.removeEventListener("pointerdown", down)
      canvas.removeEventListener("pointermove", move)
      canvas.removeEventListener("pointerup", up)
      canvas.removeEventListener("pointercancel", up)
    }
  }, [enabled, gl, invalidate])
  return turn
}

function CameraRig({ story, closeUp }: { story: RefObject<number>; closeUp: boolean }) {
  const { camera, size, invalidate } = useThree()
  const pointer = useRef({ x: 0, y: 0 })
  const lean = useRef({ x: 0, y: 0 })
  const turn = useTurn(!closeUp)
  const [whole, close, side] = useMemo(
    // Beside the chapters the canvas touches the edge of the window: the whole drive keeps the page's margin.
    () => [frameDrive(size.width, size.height, closeUp ? 64 : 8), frameDrive(size.width, size.height, 8, CLOSE_FROM), frameDrive(size.width, size.height, 64, 0, new Vector3(0, 0, 1))],
    [size.width, size.height, closeUp],
  )

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return
      pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1
      pointer.current.y = (event.clientY / window.innerHeight) * 2 - 1
      invalidate()
    }
    window.addEventListener("pointermove", onMove, { passive: true })
    return () => window.removeEventListener("pointermove", onMove)
  }, [invalidate])

  useFrame((_, rawDelta) => {
    const k = 1 - Math.exp(-4.5 * Math.min(rawDelta, 1 / 30))
    const l = lean.current
    l.x += (pointer.current.x - l.x) * k
    l.y += (pointer.current.y - l.y) * k

    const at = story.current
    // In for the review, back out for the report.
    const near = closeUp ? easeInOut(clamp01(at - 0.8)) * (1 - easeInOut(clamp01(at - 4))) : 0
    const target = whole.target.clone().lerp(close.target, near)
    const offset = whole.offset.clone().lerp(close.offset, near)
    if (closeUp) {
      // Down beside the scan while it reads the drive, then up again to see what it found.
      const dive = Math.sin(Math.PI * clamp01(at)) ** 2
      target.lerp(new Vector3(2 + clamp01(at) * (DRIVE.length - 4), 3.2, 4), dive * 0.85)
      offset.multiplyScalar((1 - dive * 0.46) * between(ZOOM, at)).applyAxisAngle(UP, between(TURN, at) + dive * 0.3)
      offset.y *= 1 - dive * 0.3
      // Seen from the side, the drive is the bar at the top of the app's window, which comes next.
      const flat = easeInOut(clamp01(at - 5))
      target.lerp(side.target, flat)
      const reach = offset.length() + (side.offset.length() - offset.length()) * flat
      offset.lerp(side.offset, flat).setLength(reach)
    }
    const t = turn.current
    const pull = 1 - Math.exp(-(t.held ? 14 : 3.2) * Math.min(rawDelta, 1 / 30))
    t.x += (t.toX - t.x) * pull
    t.y += (t.toY - t.y) * pull
    offset.multiplyScalar(1 + Math.abs(t.x) * 0.22).applyAxisAngle(UP, l.x * 0.045 + t.x)
    offset.y += t.y * offset.length()
    offset.y -= l.y * offset.length() * 0.025
    camera.position.copy(target).add(offset)
    const lens = camera as PerspectiveCamera
    if (lens.fov !== whole.fov) {
      lens.fov = whole.fov
      lens.updateProjectionMatrix()
    }
    camera.lookAt(target)
    camera.updateMatrixWorld()
    if (Math.abs(pointer.current.x - l.x) + Math.abs(pointer.current.y - l.y) > 0.002) invalidate()
    if (Math.abs(t.toX - t.x) + Math.abs(t.toY - t.y) > 0.0005) invalidate()
  })
  return null
}

const SHADE = 0.2
/** Soft contact shadow under what occupies the drive. Empty space casts none. */
function contactShadow(): CanvasTexture {
  const canvas = document.createElement("canvas")
  canvas.width = 512
  canvas.height = 192
  const context = canvas.getContext("2d")
  if (context) {
    context.filter = "blur(14px)"
    context.fillStyle = "#000"
    context.fillRect(40, 40, 432, 112)
  }
  return new CanvasTexture(canvas)
}

function Drive({ stage = "preview", progress, story, labelRefs, dark, onReady, onOpen }: SceneProps & { story: RefObject<number> }) {
  const { gl, camera, size, invalidate } = useThree()
  const blocks = useRef<InstancedMesh>(null)
  const core = useRef<Mesh>(null)
  const crumbs = useRef<InstancedMesh>(null)
  const shade = useRef<MeshBasicMaterial>(null)
  const seated = useRef(false)
  /** The piece under the pointer, and how far each one has come out to meet it. */
  const picked = useRef(-1)
  const lifts = useRef(CACHE_PIECES.map(() => 0))
  const pieces = useRef<Group>(null)
  const niche = useRef<Group>(null)
  const air = useRef<Mesh>(null)
  const scanLine = useRef<LineSegments>(null)
  const target = STORY[stage]
  const readyAt = useRef(0)
  const dirty = useRef(true)
  const opened = useRef(false)

  const colors = useMemo(() => {
    void dark // the tokens change with the theme class
    const used = readToken("--disk-used")
    const back = readToken("--disk-reclaim")
    return {
      used,
      joint: used.clone().multiplyScalar(dark ? 0.32 : 0.62),
      back,
      floor: back.clone().multiplyScalar(0.78),
      edge: back.clone().lerp(readToken("--foreground"), 0.4),
      ink: readToken("--foreground"),
      outline: new Color(dark ? "#6b6b6b" : "#8a8a8a"),
    }
  }, [dark])

  const geometry = useMemo(
    () => ({
      block: new RoundedBoxGeometry(PITCH - GAP, 1 - GAP, 1 - GAP, 2, 0.04),
      pieces: CACHE_PIECES.map(
        (piece) => new RoundedBoxGeometry(RECLAIM_LENGTH - 0.03, piece.height - 0.06, piece.width - 0.06, 3, 0.055),
      ),
      crumb: new BoxGeometry(1, 1, 1),
      drive: new EdgesGeometry(new BoxGeometry(DRIVE.length, DRIVE.side, DRIVE.side)),
      air: new BoxGeometry(RECLAIM_LENGTH, DRIVE.side, DRIVE.side),
      niche: new EdgesGeometry(new BoxGeometry(RECLAIM_LENGTH, DRIVE.side, DRIVE.side)),
      scan: new EdgesGeometry(new PlaneGeometry(DRIVE.side + 0.04, DRIVE.side + 0.04)),
    }),
    [],
  )

  const uniforms = useMemo(() => ({ uScan: { value: NEVER }, uInk: { value: new Color() } }), [])
  const blockMaterial = useMemo(() => {
    const material = new MeshStandardMaterial({ roughness: 0.72, metalness: 0 })
    // World-space survey front on the real surface. It is neutral: blue only marks what can go.
    material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
      Object.assign(shader.uniforms, uniforms)
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying float vScanX;")
        .replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nvScanX = (instanceMatrix * vec4(transformed, 1.0)).x;",
        )
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\nvarying float vScanX;\nuniform float uScan;\nuniform vec3 uInk;",
        )
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
          float scanD = vScanX - uScan;
          float scanTrail = smoothstep(-3.2, 0.0, scanD) * (1.0 - step(0.0, scanD));
          float scanFront = step(-0.12, scanD) * (1.0 - step(0.0, scanD));
          diffuseColor.rgb = mix(diffuseColor.rgb, uInk, max(scanTrail * scanTrail * 0.24, scanFront * 0.85));`,
        )
    }
    return material
  }, [uniforms])
  const shadowTexture = useMemo(() => contactShadow(), [])

  useEffect(
    () => () => {
      geometry.block.dispose()
      geometry.pieces.forEach((piece) => piece.dispose())
      geometry.crumb.dispose()
      geometry.drive.dispose()
      geometry.air.dispose()
      geometry.niche.dispose()
      geometry.scan.dispose()
      blockMaterial.dispose()
      shadowTexture.dispose()
    },
    [geometry, blockMaterial, shadowTexture],
  )

  useLayoutEffect(() => {
    const instanced = blocks.current
    if (!instanced) return
    const color = new Color()
    BLOCKS.forEach(({ home }, i) => {
      const [x, y, z] = [Math.floor(home.x / PITCH), Math.floor(home.y), Math.floor(home.z)]
      // Fixed tonal variation, as in parts from one batch.
      const shade = 1 + ((((x * 7 + y * 3 + z * 5) * 37) % 17) / 16 - 0.5) * 0.08
      instanced.setColorAt(i, color.copy(colors.used).multiplyScalar(shade))
    })
    if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true
    uniforms.uInk.value.copy(colors.ink)
    dirty.current = true
    invalidate()
  }, [colors, uniforms, invalidate])

  useEffect(() => {
    gl.shadowMap.autoUpdate = false
  }, [gl])

  useEffect(() => invalidate(), [target, size, invalidate])

  // A piece comes out to meet the pointer, and its name answers. With a finger, a tap does it.
  useEffect(() => {
    if (progress) return
    const canvas = gl.domElement
    const ray = new Raycaster()
    const point = new Vector2()
    const pick = (index: number) => {
      if (picked.current === index) return
      picked.current = index
      labelRefs.current.forEach((label, i) => label?.toggleAttribute("data-picked", i === index))
      invalidate()
    }
    const find = (event: PointerEvent) => {
      if (event.type === "pointermove" && (event.pointerType !== "mouse" || event.buttons)) return
      if (story.current !== STORY.preview || !pieces.current) return pick(-1)
      const box = canvas.getBoundingClientRect()
      point.set(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2)
      ray.setFromCamera(point, camera)
      const hit = ray.intersectObjects(pieces.current.children, false)[0]
      pick(hit ? pieces.current.children.indexOf(hit.object) : -1)
    }
    // A finger "leaves" as it lifts: what it tapped stays forward until the next tap.
    const leave = (event: PointerEvent) => event.pointerType === "mouse" && pick(-1)
    canvas.addEventListener("pointermove", find)
    canvas.addEventListener("pointerdown", find)
    canvas.addEventListener("pointerleave", leave)
    return () => {
      canvas.removeEventListener("pointermove", find)
      canvas.removeEventListener("pointerdown", find)
      canvas.removeEventListener("pointerleave", leave)
    }
  }, [progress, story, gl, camera, labelRefs, invalidate])

  useEffect(() => {
    if (!progress) return
    // A chapter that holds still draws nothing.
    const wake = () => progress.current !== story.current && invalidate()
    window.addEventListener("scroll", wake, { passive: true })
    return () => window.removeEventListener("scroll", wake)
  }, [progress, story, invalidate])

  useFrame((_, rawDelta) => {
    const now = story.current
    if (readyAt.current === 0) {
      readyAt.current = performance.now()
      requestAnimationFrame(onReady)
    }
    if (progress) {
      const gap = progress.current - now
      if (gap !== 0) {
        // Follows the scroll with a short tail, and lands exactly.
        story.current = Math.abs(gap) < 0.002 ? progress.current : now + gap * (1 - Math.exp(-9 * Math.min(rawDelta, 1 / 30)))
        dirty.current = true
        invalidate()
      }
    } else if (now !== target && performance.now() - readyAt.current < HOLD_MS) {
      invalidate()
    } else if (now !== target) {
      const forward = target > now
      const phase = forward ? Math.floor(now) : Math.ceil(now) - 1
      const pace = [SECONDS.build, SECONDS.scan, SECONDS.open, SECONDS.gather, SECONDS.clean, SECONDS.clean][phase + 1]
      const step = Math.min(rawDelta, 1 / 15) / pace
      story.current = forward ? Math.min(target, now + step) : Math.max(target, now - step)
      dirty.current = true
      invalidate()
    }
    const s = story.current
    if (!opened.current && s >= STORY.preview) {
      opened.current = true
      onOpen?.()
    }

    lifts.current.forEach((lift, i) => {
      const to = picked.current === i && s === STORY.preview ? 1 : 0
      if (lift === to) return
      const next = lift + (to - lift) * (1 - Math.exp(-14 * Math.min(rawDelta, 1 / 30)))
      lifts.current[i] = Math.abs(to - next) < 0.004 ? to : next
      dirty.current = true
      invalidate()
    })

    if (dirty.current) {
      dirty.current = false
      const matrix = new Matrix4()
      const built = clamp01(s + 1)
      if (blocks.current && core.current && !(seated.current && built === 1)) {
        seated.current = built === 1
        BLOCKS.forEach((block, i) => blocks.current!.setMatrixAt(i, blockAt(block, built, matrix)))
        blocks.current.instanceMatrix.needsUpdate = true
        // The dark inside grows behind the blocks, never ahead of them.
        const reach = Math.max(0.0001, clamp01((built - 0.36) / 0.64))
        core.current.visible = built > 0.36
        core.current.scale.x = reach
        core.current.position.x = (USED_LENGTH * reach) / 2
        if (shade.current) shade.current.opacity = SHADE * built
      }
      const scanning = s > 0 && s < 1
      const scanX = easeInOut(clamp01(s)) * (USED_LENGTH + RECLAIM_LENGTH)
      // The trail outlives the line a little, so the light settles instead of cutting off.
      uniforms.uScan.value = s > 0 && s < 1.4 ? scanX + clamp01((s - 1) / 0.4) * 3.2 : NEVER
      if (scanLine.current) {
        scanLine.current.visible = scanning
        scanLine.current.position.x = scanX
      }

      const open = clamp01(s - 1)
      const gather = easeInOut(clamp01(s - 2))
      // The slice hides in gray until the scan reaches it: finding it is what turns it blue, at once.
      const found = clamp01(((scanX - USED_LENGTH) / RECLAIM_LENGTH) * 4 - 1.5)
      const backs: number[] = []
      const gones: number[] = []
      pieces.current?.children.forEach((child, i) => {
        const piece = CACHE_PIECES[i]
        const material = (child as Mesh).material as MeshStandardMaterial
        material.color.lerpColors(colors.used, colors.back, found)
        const order = i / (CACHE_PIECES.length - 1)
        const out = easeOut(staggered(open, order))
        const slide = piece.slide + (GATHERED - piece.slide) * gather
        // The last ones to arrive when the drive is built, straight in from the free end.
        const late = (1 - clamp01((built - 0.62 - order * 0.12) / 0.26)) ** 3
        const back = USED_LENGTH + 0.03 + slide * out + lifts.current[i] * 0.7 + late * 9
        backs[i] = back
        gones[i] = staggered(clamp01(s - 3 - LEAVES[i].half), LEAVES[i].order)
        child.visible = gones[i] === 0 && late < 1
        child.position.x = back + RECLAIM_LENGTH / 2
      })
      // Deleting breaks a cache into cubes that scatter and vanish: matter becomes room.
      if (crumbs.current) {
        crumbs.current.visible = gones.some((gone) => gone > 0 && gone < 1)
        if (crumbs.current.visible) {
          CRUMBS.forEach((crumb, i) => crumbs.current!.setMatrixAt(i, crumbAt(crumb, gones[crumb.piece], backs[crumb.piece], matrix)))
          crumbs.current.instanceMatrix.needsUpdate = true
        }
      }
      if (niche.current) {
        niche.current.visible = s > 3
        // The space that came back: the first column, then all of it.
        const first = CACHE_PIECES[0].width / DRIVE.side
        niche.current.scale.z = first + (1 - first) * easeInOut(clamp01(s - 4))
      }
      if (air.current) (air.current.material as MeshBasicMaterial).opacity = 0.2 * clamp01(s - 3)
      gl.shadowMap.needsUpdate = true
    }

    const shown = clamp01((s - 1.55) / 0.35) * (1 - clamp01((s - 2) / 0.15))
    const point = new Vector3()
    CACHE_PIECES.forEach((piece, i) => {
      const element = labelRefs.current[i]
      if (!element) return
      const front = USED_LENGTH + RECLAIM_LENGTH + piece.slide + lifts.current[i] * 0.7
      if (piece.label === "right") point.set(front, piece.y + piece.height / 2, piece.z)
      else point.set(front - 0.2, piece.label === "top" ? piece.y + piece.height : piece.y, piece.z + piece.width / 2)
      point.project(camera)
      const x = ((point.x + 1) / 2) * size.width
      const y = ((1 - point.y) / 2) * size.height
      element.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`
      element.style.opacity = shown.toFixed(2)
    })
  })

  const { side, length } = DRIVE
  const middle = side / 2
  return (
    <>
      <instancedMesh ref={blocks} args={[geometry.block, blockMaterial, BLOCKS.length]} receiveShadow frustumCulled={false} />
      {/* Seen only through the joints, which keeps them dark at any distance. */}
      <mesh ref={core} position={[USED_LENGTH / 2, middle, middle]}>
        <boxGeometry args={[USED_LENGTH - 0.1, side - 0.1, side - 0.1]} />
        <meshBasicMaterial color={colors.joint} />
      </mesh>

      <group ref={pieces}>
        {CACHE_PIECES.map((piece, i) => (
          <mesh
            key={piece.id}
            geometry={geometry.pieces[i]}
            position={[USED_LENGTH + RECLAIM_LENGTH / 2, piece.y + piece.height / 2, piece.z + piece.width / 2]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial roughness={0.72} />
          </mesh>
        ))}
      </group>

      <instancedMesh ref={crumbs} args={[geometry.crumb, undefined, CRUMBS.length]} visible={false} castShadow frustumCulled={false}>
        <meshStandardMaterial color={colors.back} roughness={0.72} />
      </instancedMesh>

      <group ref={niche} visible={false} position-z={side}>
        <mesh position={[USED_LENGTH + 0.02, middle, -middle]} rotation-y={Math.PI / 2}>
          <planeGeometry args={[side, side]} />
          {/* The gray blocks show through: this is room, not another piece. */}
          <meshBasicMaterial color={colors.back} transparent opacity={0.5} />
        </mesh>
        <mesh position={[USED_LENGTH + RECLAIM_LENGTH / 2, 0, -middle]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[RECLAIM_LENGTH, side]} />
          <meshBasicMaterial color={colors.floor} />
        </mesh>
        <mesh ref={air} geometry={geometry.air} position={[USED_LENGTH + RECLAIM_LENGTH / 2, middle, -middle]}>
          <meshBasicMaterial color={colors.back} transparent opacity={0} depthWrite={false} />
        </mesh>
        <lineSegments geometry={geometry.niche} position={[USED_LENGTH + RECLAIM_LENGTH / 2, middle, -middle]}>
          <lineBasicMaterial color={colors.edge} />
        </lineSegments>
      </group>

      <lineSegments geometry={geometry.drive} position={[length / 2, middle, middle]}>
        <lineBasicMaterial color={colors.outline} />
      </lineSegments>

      {/* The scan is a line around the drive: nothing covers what it is reading. */}
      <lineSegments ref={scanLine} geometry={geometry.scan} position={[0, middle, middle]} rotation-y={Math.PI / 2} visible={false}>
        <lineBasicMaterial color={colors.ink} />
      </lineSegments>

      {!dark && (
        <mesh position={[(USED_LENGTH + RECLAIM_LENGTH) / 2, -0.02, middle]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[(USED_LENGTH + RECLAIM_LENGTH) * (512 / 432), side * (192 / 112)]} />
          <meshBasicMaterial ref={shade} map={shadowTexture} transparent opacity={SHADE} depthWrite={false} />
        </mesh>
      )}
    </>
  )
}

export default function DiskScene({ visible, onLost, ...scene }: DiskSceneProps) {
  const aim = useMemo(() => new Object3D(), [])
  // The page may already be scrolled into the story when the scene arrives.
  const [start] = useState(() => scene.progress?.current ?? STORY.apart)
  const story = useRef<number>(start)
  return (
    <Canvas
      flat
      shadows="percentage"
      dpr={[1, 1.5]}
      frameloop={visible ? "demand" : "never"}
      gl={{ antialias: true, alpha: true }}
      camera={{ fov: 26, near: 1, far: 200 }}
      style={{ pointerEvents: scene.progress ? "none" : "auto" }}
    >
      <ContextGuard onLost={onLost} />
      <CameraRig story={story} closeUp={Boolean(scene.progress)} />
      {/* Solved for face brightness: free end 1.0, top 0.8, long side 0.5 of the token color. */}
      <ambientLight intensity={0.66} />
      <primitive object={aim} position={[12, 2, 2.5]} />
      <directionalLight
        position={[34.7, 19.6, 11]}
        target={aim}
        intensity={3.3}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-radius={3}
        shadow-normalBias={0.03}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={9}
        shadow-camera-bottom={-9}
        shadow-camera-near={1}
        shadow-camera-far={50}
      />
      <Drive {...scene} story={story} />
    </Canvas>
  )
}
