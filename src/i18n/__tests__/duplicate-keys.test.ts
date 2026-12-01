import { readFileSync, readdirSync, statSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

const SRC = join(__dirname, "..", "..")

function jsonFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return jsonFiles(path)
    return path.includes("i18n") && path.endsWith(".json") ? [path] : []
  })
}

/** Una clave repetida en un JSON se sobrescribe sin avisar: la primera deja de existir. */
function duplicatedTopLevelKeys(source: string): string[] {
  const seen = new Set<string>()
  const duplicates: string[] = []
  for (const line of source.split("\n")) {
    const match = line.match(/^ {2}"([^"]+)"\s*:/)
    if (!match) continue
    if (seen.has(match[1])) duplicates.push(match[1])
    seen.add(match[1])
  }
  return duplicates
}

describe("i18n files", () => {
  it("detects a repeated key", () => {
    expect(duplicatedTopLevelKeys('{\n  "a": "1",\n  "b": "2",\n  "a": "3"\n}')).toEqual(["a"])
  })

  it("have no duplicated keys", () => {
    const offenders = jsonFiles(SRC)
      .map((file) => ({ file, keys: duplicatedTopLevelKeys(readFileSync(file, "utf8")) }))
      .filter(({ keys }) => keys.length > 0)
    expect(offenders).toEqual([])
  })
})
