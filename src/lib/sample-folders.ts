import type { DemoItemId } from "@/components/demo/demo-state"

/** A folder of the sample drive. `items` are the cleanup items inside it, so every screen shows the same sizes. */
export interface SampleFolder {
  name: string
  gb: number
  items?: readonly DemoItemId[]
  children?: readonly SampleFolder[]
}

/** Loose files of a folder have no name: each language writes its own label. */
export const LOOSE = ""

export const LOCAL: SampleFolder = {
  name: "Local",
  gb: 104,
  items: ["edge", "uv", "pnpm", "temp", "npm"],
  children: [
    { name: "Docker", gb: 68 },
    { name: LOOSE, gb: 13.9 },
    { name: "Microsoft", gb: 9.6, items: ["edge"] },
    { name: "uv", gb: 4.5, items: ["uv"] },
    { name: "pnpm", gb: 4.1, items: ["pnpm"] },
    { name: "Temp", gb: 2.3, items: ["temp"] },
    { name: "npm-cache", gb: 1.6, items: ["npm"] },
  ],
}

export const APPDATA: SampleFolder = {
  name: "AppData",
  gb: 146,
  items: [...LOCAL.items!, "biome"],
  children: [
    LOCAL,
    { name: "Roaming", gb: 38, items: ["biome"] },
    { name: LOOSE, gb: 2.8 },
    { name: "LocalLow", gb: 1.2 },
  ],
}
