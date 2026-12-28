import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { readFileSync, readdirSync } from "node:fs"
import { test } from "node:test"

// Every picture shows another moment, theme or shape. Two equal files mean the camera saw something else, such as an error page.
for (const [folder, count] of [["hero", 8], ["story", 20]] as const)
  test(`the ${folder} has ${count} different pictures`, () => {
    const root = new URL(`../src/assets/${folder}/`, import.meta.url)
    const prints = readdirSync(root).map((file) => createHash("sha1").update(readFileSync(new URL(file, root))).digest("hex"))
    assert.equal(new Set(prints).size, count)
  })
