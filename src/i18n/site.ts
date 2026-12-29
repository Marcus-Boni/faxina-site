import type { ItemId } from "@/components/hero/disk-model"
import type { Locale } from "@/i18n/config"

/** Between backticks: code, set in monospace by `InlineText`. A chapter of the cleanup story. `lines` quotes the app (crates/app/src/ui, v0.10.0) on its sample data. */
interface Chapter {
  title: string
  text: string
}

interface CatalogRow {
  group: string
  /** Same order as `catalog.levels`. */
  items: readonly [safe: string, rebuild: string, loss: string, shown: string]
}

export interface SiteCopy {
  skip: { content: string; demo: string }
  story: {
    title: string
    chapters: readonly [Chapter, Chapter, Chapter, Chapter, Chapter]
    analyzed: string
    /** What each sample item runs or removes, in the order of the app's preview. */
    steps: readonly { id: ItemId; run: string }[]
    confirm: { question: string; body: string }
    /** Two of the five steps are over. */
    clean: { title: string; body: string }
    report: { title: string; body: string }
  }
  demo: { title: string; lead: string; shotAlt: string; shotCaption: string }
  catalog: {
    title: string
    lead: string
    groupHeader: string
    levels: readonly { name: string; rule: string }[]
    none: string
    rows: readonly CatalogRow[]
  }
  explore: { title: string; text: string; turbo: string; mapLabel: string; legend: string; sample: string; loose: string; clean: string }
  history: { title: string; text: string; freed: string; months: readonly { label: string; gb: number }[]; again: string; rows: readonly { name: string; detail: string; now: string }[]; pace: string; paceDetail: string }
  checkup: { title: string; text: string; result: string; resultDetail: string; memory: string; memoryFree: string; rows: readonly { name: string; detail: string; size: string }[]; readOnly: string }
  safety: { title: string; lead: string; rows: readonly { term: string; text: string }[] }
  cli: { title: string; text: string; commands: readonly { does: string; run: string }[]; note: string }
  download: {
    title: string
    lead: string
    leadInstaller: string
    zip: string
    button: string
    version: string
    file: string
    size: string
    published: string
    checksums: string
    notes: string
    notesLink: string
    unsignedTitle: string
    unsigned: string
    remove: string
    removeInstaller: string
  }
  copy: { idle: string; done: string; failed: string }
  footer: { license: string; source: string; releases: string; notices: string; privacy: string }
}

export const SITE_COPY: Record<Locale, SiteCopy> = {
  en: {
    skip: { content: "Skip to content", demo: "Skip the interactive window" },
    story: {
      title: "How a cleanup runs",
      chapters: [
        {
          title: "Analyze",
          text: "Faxina measures what your tools left on the drive. A file that appears in several folders counts once, so the number can be lower than in File Explorer.",
        },
        {
          title: "Preview",
          text: "You see the exact paths and commands, in the order they will run. Nothing has been deleted yet.",
        },
        {
          title: "Confirm",
          text: "Deletion is permanent, so Faxina asks once more. If something you selected loses data, the question lists it by name.",
        },
        {
          title: "Clean",
          text: "Files in use are kept. The folders you protect are checked again at the moment of deletion, and you can stop at any time.",
        },
        {
          title: "Report",
          text: "You see how much came back, what was kept and which program was holding it. You can retry what is left.",
        },
      ],
      analyzed: "5 items · up to 20.9 GB",
      steps: [
        { id: "gradle", run: "C:\\Users\\ana\\.gradle\\caches" },
        { id: "temp", run: "C:\\Users\\ana\\AppData\\Local\\Temp" },
        { id: "npm", run: "npm cache clean --force" },
        { id: "uv", run: "uv cache prune" },
        { id: "pnpm", run: "pnpm store prune" },
      ],
      confirm: {
        question: "Delete up to 20.9 GB?",
        body: "Files do not go to the Recycle Bin and this cannot be undone.",
      },
      clean: {
        title: "10.7 GB freed so far",
        body: "Cleaned: Gradle cache, Temporary files. Queued: npm, uv, pnpm.",
      },
      report: {
        title: "20.9 GB back",
        body: "Drive C: had 27.5\u00a0GB free and now has 48.4\u00a0GB.",
      },
    },
    demo: {
      title: "Try it on sample data",
      lead: "This window works like the app, with a made-up drive. Nothing on your computer is read or deleted.",
      shotAlt: "The Clean up screen of Faxina, with five items selected and up to 20.9 GB to free on drive C:",
      shotCaption: "Clean up, in the light theme, with sample data.",
    },
    catalog: {
      title: "What it looks for",
      lead: "Every item shows how much it hurts to delete. These are examples from each group.",
      groupHeader: "Group",
      levels: [
        { name: "Safe", rule: "Rebuilds itself or is no longer needed. The only level that can come selected." },
        { name: "Takes work to redo", rule: "Comes back with a download, an install or a build." },
        { name: "Loses data", rule: "Does not come back. “Select all” and space goals leave it out." },
        { name: "Only shown", rule: "Faxina explains what you can do and never deletes it." },
      ],
      none: "Nothing at this level",
      rows: [
        { group: "Windows", items: ["Temporary files, graphics card cache, crash dumps", "", "Recycle Bin, songs stored by Spotify, projects forgotten in the temporary folder", "Windows hibernation"] },
        { group: "Package managers", items: ["Caches of npm, Yarn, Bun, pip, Go and Gradle, uv leftovers, unused pnpm packages", "The entire uv cache, NuGet packages, Cypress versions, old Playwright browsers", "Maven local repository", "Node versions from nvm, Rust versions from rustup"] },
        { group: "Idle projects", items: ["Build cache (`.next`, `.turbo`)", "`node_modules`, Rust `target`, Python environments", "Folders found by your own rules", ""] },
        { group: "Code editors", items: ["Cache and extension installers of VS Code, Cursor and Windsurf", "Repeated Biome copies", "Data of projects that no longer exist", ""] },
        { group: "Browsers and apps", items: ["Cache of Chrome, Edge, Brave, Discord and Teams", "Content stored for offline use", "", ""] },
        { group: "Docker", items: ["", "", "Stopped containers and build leftovers", "Docker virtual disk"] },
        { group: "AI tools", items: ["", "Hugging Face models", "Old Claude Code chats, browsers used by agents", "Ollama models"] },
        { group: "Android", items: ["", "", "", "Emulators, images and compilers"] },
        { group: "Worth a look", items: ["", "", "", "A program's folder in AppData over 100 MB with no change in 90 days"] },
      ],
    },
    explore: {
      title: "See what takes up space",
      text: "Explore lists the largest folders or draws them as a map. Blue marks what Clean up offers, and nothing else: what loses data stays gray.",
      turbo: "On NTFS drives, the turbo scan reads the disk index at once. It is the only step that asks for administrator permission, used only to read.",
      mapLabel: "Map of",
      legend: "In blue, what Clean up offers: up to 18.0 GB in this folder. What loses data is not marked.",
      sample: "Sample data",
      loose: "Files directly in this folder",
      clean: "can be cleaned",
    },
    history: {
      title: "See what fills up again",
      text: "History keeps, only on your computer, how much each month gave back and what filled up again.",
      freed: "26.3 GB freed since Oct 2026",
      months: [
        { label: "Dec 2026", gb: 6.9 },
        { label: "Nov 2026", gb: 11.1 },
        { label: "Oct 2026", gb: 8.3 },
      ],
      again: "What fills up again",
      rows: [
        { name: "Edge cache", detail: "Cleaned on 3 days · 7.1 GB after the first time", now: "5.5 GB now" },
        { name: "Temporary files", detail: "Cleaned on 3 days · 3.0 GB after the first time", now: "2.3 GB now" },
        { name: "npm", detail: "Cleaned on 3 days · 2.1 GB after the first time", now: "1.6 GB now" },
      ],
      pace: "Drive C: will be full in about 5 weeks",
      paceDetail: "It had 38.0 GB free on Dec 12 and 27.5 GB in the last analysis.",
    },
    checkup: {
      title: "Check whether memory comes back",
      text: "On some computers, programs that already closed stay in memory, and Task Manager does not show them. Checkup opens 20 small processes of its own, sees whether Windows lets them go and tells you what to do if it doesn't.",
      result: "Closed programs leave memory",
      resultDetail: "All 20 test processes left memory.",
      memory: "What uses the most memory",
      memoryFree: "5.0 GB free of 16.0 GB",
      rows: [
        { name: "WSL, Linux inside Windows", detail: "To give it back, run `wsl --shutdown` in Terminal. Save your work first: that closes everything running in Linux, including Docker Desktop.", size: "4.2 GB" },
        { name: "Example Editor", detail: "47 processes, with node, git, terminal", size: "2.1 GB" },
        { name: "Windows", detail: "The system itself. It grows and shrinks on its own.", size: "1.4 GB" },
      ],
      readOnly: "Checkup only reads. None of your programs are closed.",
    },
    safety: {
      title: "What it will not do",
      lead: "A cleaner deletes files for good. These limits are built into the app.",
      rows: [
        { term: "Delete system folders", text: "Windows, Program Files, Docker and Android virtual disks, and the pnpm store are never deleted directly." },
        { term: "Touch what you protect", text: "Folders you protect in Settings are never touched. The list is checked again at the moment of deletion. It does not cover the Recycle Bin or Docker." },
        { term: "Select what loses data", text: "Old chats, the Recycle Bin and other items that lose data never come selected." },
        { term: "Delete your code", text: "In idle projects, Faxina offers only generated folders, such as `node_modules` and `target`. If git tracks the folder, it stays out. Projects forgotten in the temporary folder are a separate item: it is marked “Loses data” and never comes selected." },
        { term: "Send your data", text: "No telemetry, and no scan data is sent. When the window opens, Faxina asks GitHub once if there is a newer version, and you can turn that off. Cleanup works offline." },
        { term: "Run in the background", text: "It does not stay in the tray and does not install a service. When you close the window, it is gone." },
      ],
    },
    cli: {
      title: "A command line that only reads",
      text: "It lists and previews, and never deletes. Cleaning always goes through the window.",
      commands: [
        { does: "List what can be cleaned", run: ".\\faxina.exe list | Out-Host" },
        { does: "Preview some items", run: ".\\faxina.exe simulate npm pip | Out-Host" },
        { does: "Use the list in a script", run: ".\\faxina.exe list --json | ConvertFrom-Json" },
      ],
      note: "Keep the pipe: without it, the terminal does not wait for the answer.",
    },
    download: {
      title: "Download Faxina",
      lead: "Extract the ZIP and open `faxina.exe`. There is no installer.",
      leadInstaller: "Open the file and Faxina is ready, with a Start menu shortcut. It needs no administrator.",
      zip: "Use it without installing (ZIP)",
      button: "Download {tag} for Windows",
      version: "Version",
      file: "File",
      size: "Size",
      published: "Published",
      checksums: "Checksums",
      notes: "Release notes",
      notesLink: "What changed in {tag}",
      unsignedTitle: "Windows may show a warning",
      unsigned: "The program is not code-signed, so SmartScreen may warn you the first time. With the GitHub CLI, you can check that the file came from this repository:",
      remove: "To remove Faxina, delete the extracted folder and `%APPDATA%\\dev.faxina.app`, where the settings, the cleanup records and the history are. The graphics cache in `%LOCALAPPDATA%\\rune\\pipeline-cache` is small and shared with other apps made with Rune.",
      removeInstaller: "To remove Faxina, uninstall it in Windows Settings and delete `%APPDATA%\\dev.faxina.app`, where the settings, the cleanup records and the history are. The graphics cache in `%LOCALAPPDATA%\\rune\\pipeline-cache` is small and shared with other apps made with Rune.",
    },
    copy: { idle: "Copy", done: "Copied", failed: "Select and copy" },
    footer: {
      license: "MIT license",
      source: "Source code",
      releases: "All releases",
      notices: "Third-party notices",
      privacy: "This page has no analytics. Its only outside request asks GitHub for the latest release, as the app does.",
    },
  },
  "pt-br": {
    skip: { content: "Pular para o conteúdo", demo: "Pular a janela interativa" },
    story: {
      title: "Como uma limpeza acontece",
      chapters: [
        {
          title: "Analisar",
          text: "O Faxina mede o que as suas ferramentas deixaram no disco. Um arquivo que aparece em várias pastas conta uma vez só, por isso o número pode ser menor que o do Explorer.",
        },
        {
          title: "Simular",
          text: "Você vê os caminhos e os comandos exatos, na ordem em que vão rodar. Nada foi apagado ainda.",
        },
        {
          title: "Confirmar",
          text: "A exclusão é permanente, então o Faxina pergunta mais uma vez. Se algo que você marcou perde dados, a pergunta mostra o nome.",
        },
        {
          title: "Limpar",
          text: "Arquivo em uso não é apagado. As pastas que você protege são conferidas de novo no instante de apagar, e dá para parar a qualquer momento.",
        },
        {
          title: "Relatório",
          text: "Você vê quanto voltou, o que ficou e qual programa estava usando. Dá para tentar de novo o que faltou.",
        },
      ],
      analyzed: "5 itens · até 20,9 GB",
      steps: [
        { id: "gradle", run: "C:\\Users\\ana\\.gradle\\caches" },
        { id: "temp", run: "C:\\Users\\ana\\AppData\\Local\\Temp" },
        { id: "npm", run: "npm cache clean --force" },
        { id: "uv", run: "uv cache prune" },
        { id: "pnpm", run: "pnpm store prune" },
      ],
      confirm: {
        question: "Apagar até 20,9 GB?",
        body: "Os arquivos não vão para a Lixeira e não dá para desfazer.",
      },
      clean: {
        title: "10,7 GB liberados até agora",
        body: "Limpo: Cache do Gradle, Arquivos temporários. Na fila: npm, uv, pnpm.",
      },
      report: {
        title: "20,9 GB de volta",
        body: "O disco C: tinha 27,5\u00a0GB livres e agora tem 48,4\u00a0GB.",
      },
    },
    demo: {
      title: "Experimente com dados de exemplo",
      lead: "Esta janela funciona como o aplicativo, com um disco inventado. Nada do seu computador é lido ou apagado.",
      shotAlt: "A tela Limpeza do Faxina, com cinco itens marcados e até 20,9 GB a liberar no disco C:",
      shotCaption: "Limpeza, no tema escuro, com dados de exemplo.",
    },
    catalog: {
      title: "O que ele procura",
      lead: "Cada item mostra quanto dói apagar. Estes são exemplos de cada grupo.",
      groupHeader: "Grupo",
      levels: [
        { name: "Seguro", rule: "Se refaz sozinho ou não faz falta. É o único nível que pode vir marcado." },
        { name: "Dá trabalho refazer", rule: "Volta baixando, instalando ou compilando de novo." },
        { name: "Perde dados", rule: "Não volta. “Marcar tudo” e as metas de espaço não incluem." },
        { name: "Só mostrado", rule: "O Faxina explica o que você pode fazer e nunca apaga." },
      ],
      none: "Nada neste nível",
      rows: [
        { group: "Windows", items: ["Arquivos temporários, cache da placa de vídeo, registros de programas que travaram", "", "Lixeira, músicas guardadas pelo Spotify, projetos esquecidos na pasta temporária", "Hibernação do Windows"] },
        { group: "Gerenciadores de pacotes", items: ["Caches do npm, Yarn, Bun, pip, Go e Gradle, sobras do uv, pacotes sem uso do pnpm", "O cache inteiro do uv, pacotes do NuGet, versões do Cypress, navegadores antigos do Playwright", "Repositório local do Maven", "Versões do Node do nvm, versões do Rust do rustup"] },
        { group: "Projetos parados", items: ["Cache de compilação (`.next`, `.turbo`)", "`node_modules`, `target` do Rust, ambientes Python", "Pastas achadas por regras suas", ""] },
        { group: "Editores de código", items: ["Cache e instaladores de extensões do VS Code, Cursor e Windsurf", "Cópias repetidas do Biome", "Dados de projetos que não existem mais", ""] },
        { group: "Navegadores e apps", items: ["Cache do Chrome, Edge, Brave, Discord e Teams", "Conteúdo guardado para uso sem internet", "", ""] },
        { group: "Docker", items: ["", "", "Contêineres parados e sobras de compilação", "Disco virtual do Docker"] },
        { group: "Inteligência artificial", items: ["", "Modelos do Hugging Face", "Conversas antigas do Claude Code, navegadores usados por agentes", "Modelos do Ollama"] },
        { group: "Android", items: ["", "", "", "Emuladores, imagens e compiladores"] },
        { group: "Vale a pena olhar", items: ["", "", "", "Pasta de programa no AppData com mais de 100 MB e sem mudanças há 90 dias"] },
      ],
    },
    explore: {
      title: "Veja o que ocupa o disco",
      text: "Explorar lista as maiores pastas ou desenha um mapa delas. O azul marca o que a Limpeza oferece, e só isso: o que perde dados continua cinza.",
      turbo: "Em discos NTFS, a varredura turbo lê o índice do disco de uma vez. É a única etapa que pede permissão de administrador, usada só para ler.",
      mapLabel: "Mapa de",
      legend: "Em azul, o que a Limpeza oferece: até 18,0 GB nesta pasta. O que perde dados não é marcado.",
      sample: "Dados de exemplo",
      loose: "Arquivos soltos nesta pasta",
      clean: "dá para limpar",
    },
    history: {
      title: "Veja o que volta a encher",
      text: "O Histórico guarda, só no seu computador, quanto cada mês devolveu e o que voltou a encher.",
      freed: "26,3 GB devolvidos desde out 2026",
      months: [
        { label: "dez 2026", gb: 6.9 },
        { label: "nov 2026", gb: 11.1 },
        { label: "out 2026", gb: 8.3 },
      ],
      again: "O que mais volta a encher",
      rows: [
        { name: "Cache do Edge", detail: "Limpo em 3 dias diferentes · 7,1 GB depois da primeira vez", now: "5,5 GB agora" },
        { name: "Arquivos temporários", detail: "Limpo em 3 dias diferentes · 3,0 GB depois da primeira vez", now: "2,3 GB agora" },
        { name: "npm", detail: "Limpo em 3 dias diferentes · 2,1 GB depois da primeira vez", now: "1,6 GB agora" },
      ],
      pace: "O disco C: enche em cerca de 5 semanas",
      paceDetail: "Tinha 38,0 GB livres em 12 dez e 27,5 GB na última análise.",
    },
    checkup: {
      title: "Confira se a memória volta",
      text: "Em alguns computadores, programas que já fecharam continuam na memória, e o Gerenciador de Tarefas não mostra. O Check-up abre 20 processos pequenos dele mesmo, vê se o Windows os solta e diz o que fazer se não soltar.",
      result: "Os programas que fecham saem da memória",
      resultDetail: "Os 20 processos do teste saíram da memória.",
      memory: "Quem mais usa a memória",
      memoryFree: "5,0 GB livres de 16,0 GB",
      rows: [
        { name: "WSL, o Linux dentro do Windows", detail: "Para devolver, rode `wsl --shutdown` no Terminal. Salve seu trabalho antes: isso fecha tudo o que roda no Linux, também o Docker Desktop.", size: "4,2 GB" },
        { name: "Editor Exemplo", detail: "47 processos, com node, git, terminal", size: "2,1 GB" },
        { name: "Windows", detail: "O próprio sistema. Cresce e encolhe sozinho.", size: "1,4 GB" },
      ],
      readOnly: "O Check-up só lê. Nenhum programa seu é fechado.",
    },
    safety: {
      title: "O que ele não faz",
      lead: "Um limpador apaga arquivos de vez. Estes limites fazem parte do aplicativo.",
      rows: [
        { term: "Apagar pastas do sistema", text: "Windows, Arquivos de Programas, discos virtuais do Docker e do Android e o store do pnpm nunca são apagados direto." },
        { term: "Tocar no que você protege", text: "As pastas que você protege em Ajustes nunca são tocadas. A lista é conferida de novo no instante de apagar. Não vale para a Lixeira e o Docker." },
        { term: "Marcar o que perde dados", text: "Conversas antigas, Lixeira e outros itens que perdem dados nunca vêm marcados." },
        { term: "Apagar seu código", text: "Em projetos parados, o Faxina só oferece pastas geradas, como `node_modules` e `target`. Se o git acompanha a pasta, ela fica de fora. Projetos esquecidos na pasta temporária são um item à parte: ele aparece como “Perde dados” e nunca vem marcado." },
        { term: "Enviar seus dados", text: "Não há telemetria nem envio de dados da análise. Ao abrir a janela, o Faxina pergunta uma vez ao GitHub se há versão mais nova, e você pode desligar isso. A limpeza funciona sem internet." },
        { term: "Rodar em segundo plano", text: "Ele não fica na bandeja nem instala serviço. Fechou a janela, acabou." },
      ],
    },
    cli: {
      title: "Uma linha de comando que só lê",
      text: "Lista e simula, e nunca apaga. Limpar é sempre pela janela.",
      commands: [
        { does: "Listar o que dá para limpar", run: ".\\faxina.exe list | Out-Host" },
        { does: "Simular alguns itens", run: ".\\faxina.exe simulate npm pip | Out-Host" },
        { does: "Usar a lista em um script", run: ".\\faxina.exe list --json | ConvertFrom-Json" },
      ],
      note: "Mantenha a barra vertical: sem ela, o terminal não espera a resposta.",
    },
    download: {
      title: "Baixe o Faxina",
      lead: "Extraia o ZIP e abra o `faxina.exe`. Não há instalador.",
      leadInstaller: "Abra o arquivo e o Faxina fica pronto, com atalho no Menu Iniciar. Não precisa de administrador.",
      zip: "Usar sem instalar (ZIP)",
      button: "Baixar {tag} para Windows",
      version: "Versão",
      file: "Arquivo",
      size: "Tamanho",
      published: "Publicação",
      checksums: "Somas de verificação",
      notes: "Notas da versão",
      notesLink: "O que mudou na {tag}",
      unsignedTitle: "O Windows pode mostrar um aviso",
      unsigned: "O programa não tem assinatura digital, então o SmartScreen pode avisar na primeira vez. Com o GitHub CLI, dá para conferir que o arquivo veio deste repositório:",
      remove: "Para remover o Faxina, apague a pasta extraída e a `%APPDATA%\\dev.faxina.app`, onde ficam os ajustes, os registros das limpezas e o histórico. O cache gráfico em `%LOCALAPPDATA%\\rune\\pipeline-cache` é pequeno e dividido com outros aplicativos feitos com o Rune.",
      removeInstaller: "Para remover o Faxina, desinstale nas Configurações do Windows e apague a `%APPDATA%\\dev.faxina.app`, onde ficam os ajustes, os registros das limpezas e o histórico. O cache gráfico em `%LOCALAPPDATA%\\rune\\pipeline-cache` é pequeno e dividido com outros aplicativos feitos com o Rune.",
    },
    copy: { idle: "Copiar", done: "Copiado", failed: "Selecione e copie" },
    footer: {
      license: "Licença MIT",
      source: "Código-fonte",
      releases: "Todas as versões",
      notices: "Licenças de terceiros",
      privacy: "Esta página não tem analytics. A única consulta externa pergunta ao GitHub qual é a versão mais nova, como o aplicativo faz.",
    },
  },
}
