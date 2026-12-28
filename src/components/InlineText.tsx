import { Fragment } from "react"

/** A path that breaks only after a backslash, so every folder name stays whole. */
export function PathText({ text }: { text: string }) {
  return text.split(/(?<=\\)/).map((part, i) => (
    <Fragment key={i}>
      {i > 0 && <wbr />}
      {part}
    </Fragment>
  ))
}

/** A sentence of the copy, with what is between backticks set as code. */
export function InlineText({ text }: { text: string }) {
  return text.split("`").map((part, i) =>
    i % 2 ? <code key={i}><PathText text={part} /></code> : <Fragment key={i}>{part}</Fragment>,
  )
}
