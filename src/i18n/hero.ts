import type { ItemId } from "@/components/hero/disk-model"
import type { Locale } from "@/i18n/config"

/** Disk and item labels repeat the app's own strings (crates/app/src/ui, v0.10.0). */
export interface HeroCopy {
  title: string
  description: string
  /** One sentence per line block, so a line never mixes the end of one with the start of the other. */
  headline: readonly [string, string]
  lead: string
  /** `{tag}` is replaced with the release tag. */
  download: string
  source: string
  portable: string
  installer: string
  notes: string
  sample: string
  sampleShort: string
  inUse: string
  toFree: string
  back: string
  free: string
  freeBefore: string
  upTo: string
  items: Record<ItemId, string>
  itemsLabel: string
  /** `{size}` is replaced with a formatted size. */
  freeOnDrive: string
  clean: string
  restart: string
  statusPreview: string
  statusCleaned: string
  themeToggle: string
}

export const HERO_COPY: Record<Locale, HeroCopy> = {
  en: {
    title: "Faxina: disk cleaner for developers on Windows",
    description:
      "Finds the caches your dev tools leave behind, shows every path and command first, and deletes only what you confirm. Native, free and open source.",
    headline: ["Clear your dev caches.", "See everything before it goes."],
    lead: "Faxina is a free, open-source disk cleaner for developers on Windows. It finds the caches your tools leave behind, previews the exact paths and commands, and deletes only what you confirm.",
    download: "Download {tag} for Windows",
    source: "View source",
    portable: "Portable ZIP, no installer",
    installer: "Installer, no administrator needed",
    notes: "Release notes",
    sample: "Sample data: a 475 GB drive, drawn to scale.",
    sampleShort: "Sample drive",
    inUse: "In use",
    toFree: "To free",
    back: "Back",
    free: "Free",
    freeBefore: "Free before",
    upTo: "up to",
    items: { uv: "uv", pnpm: "pnpm", npm: "npm", temp: "Temporary files", gradle: "Gradle cache" },
    itemsLabel: "What the sample drive can free",
    freeOnDrive: "{size} free on drive C:",
    clean: "Clean this sample",
    restart: "Start over",
    statusPreview: "Nothing has been deleted yet.",
    statusCleaned: "{size} back.",
    themeToggle: "Switch between dark and light theme",
  },
  "pt-br": {
    title: "Faxina: limpador de disco para quem programa no Windows",
    description:
      "Encontra os caches que as ferramentas de desenvolvimento deixam para trás, mostra cada caminho e comando antes e apaga só o que você confirmar. Nativo, gratuito e de código aberto.",
    headline: ["Limpe os caches de dev.", "Veja tudo antes de apagar."],
    lead: "O Faxina é um limpador de disco gratuito e de código aberto para quem programa no Windows. Encontra os caches das ferramentas, mostra os caminhos e comandos exatos e apaga só o que você confirmar.",
    download: "Baixar {tag} para Windows",
    source: "Ver o código",
    portable: "ZIP portátil, sem instalador",
    installer: "Instalador, sem administrador",
    notes: "Notas da versão",
    sample: "Dados de exemplo: um disco de 475 GB, em escala.",
    sampleShort: "Disco de exemplo",
    inUse: "Em uso",
    toFree: "A liberar",
    back: "De volta",
    free: "Livre",
    freeBefore: "Livre antes",
    upTo: "até",
    items: { uv: "uv", pnpm: "pnpm", npm: "npm", temp: "Arquivos temporários", gradle: "Cache do Gradle" },
    itemsLabel: "O que dá para liberar no disco de exemplo",
    freeOnDrive: "{size} livres no disco C:",
    clean: "Limpar este exemplo",
    restart: "Recomeçar",
    statusPreview: "Nada foi apagado ainda.",
    statusCleaned: "{size} de volta.",
    themeToggle: "Alternar entre tema escuro e claro",
  },
}
