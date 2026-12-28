import { Fragment, useEffect, useId, useState } from "react"
import { CheckIcon, CopyIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { SiteCopy } from "@/i18n/site"

interface CommandLineProps {
  command: string
  copy: SiteCopy["copy"]
  /** What the command does, for the button's accessible name. */
  label: string
}

/** One command, selectable, with a copy button. Without JavaScript the button is hidden (sections.css). */
export function CommandLine({ command, copy, label }: CommandLineProps) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle")
  const id = useId()

  useEffect(() => {
    if (state === "idle") return
    const timer = setTimeout(() => setState("idle"), 2500)
    return () => clearTimeout(timer)
  }, [state])

  return (
    <div className="command">
      <code id={id}>
        {/* An option stays with its value. */}
        {command.split(/(?<! --\w+) /).map((word, i) => (
          <Fragment key={i}>
            {i > 0 && " "}
            <span>{word}</span>
          </Fragment>
        ))}
      </code>
      <Button
        variant="ghost"
        size="lg"
        className="command-copy"
        data-failed={state === "failed" || undefined}
        aria-label={`${copy.idle}: ${label}`}
        aria-describedby={id}
        onClick={() => {
          // `clipboard` is missing on plain HTTP, and the browser can refuse it.
          Promise.resolve()
            .then(() => navigator.clipboard.writeText(command))
            .then(
              () => setState("done"),
              () => setState("failed"),
            )
        }}
      >
        {state === "done" ? <CheckIcon aria-hidden="true" /> : <CopyIcon aria-hidden="true" />}
        <span aria-hidden="true">{copy[state]}</span>
      </Button>
      <span role="status" className="sr-only">
        {state !== "idle" && copy[state]}
      </span>
    </div>
  )
}
