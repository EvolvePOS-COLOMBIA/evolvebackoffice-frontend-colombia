import { describe, expect, it } from "vitest"

import { readPersistedLocale } from "../persisted-locale"

const storageWith = (value: string | null) => ({ getItem: () => value })

describe("readPersistedLocale", () => {
  it("returns the language saved by the selector", () => {
    expect(readPersistedLocale(storageWith(JSON.stringify({ state: { locale: "en" } })))).toBe("en")
    expect(readPersistedLocale(storageWith(JSON.stringify({ state: { locale: "es" } })))).toBe("es")
  })

  it("falls back to Spanish when nothing valid is stored", () => {
    expect(readPersistedLocale(storageWith(null))).toBe("es")
    expect(readPersistedLocale(storageWith("not json"))).toBe("es")
    expect(readPersistedLocale(storageWith(JSON.stringify({ state: { locale: "fr" } })))).toBe("es")
    expect(
      readPersistedLocale({
        getItem: () => {
          throw new Error("blocked")
        },
      })
    ).toBe("es")
  })
})
