import { describe, expect, it } from "vitest"

import { isThemeShortcut } from "../theme-shortcut"

const press = (overrides: Partial<Parameters<typeof isThemeShortcut>[0]> = {}) =>
  isThemeShortcut({
    key: "d",
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    repeat: false,
    defaultPrevented: false,
    target: document.body,
    ...overrides,
  })

describe("isThemeShortcut", () => {
  it("fires on the plain d key, upper or lower case", () => {
    expect(press()).toBe(true)
    expect(press({ key: "D" })).toBe(true)
  })

  it("ignores other keys", () => {
    expect(press({ key: "e" })).toBe(false)
  })

  it("ignores modifier combinations such as Ctrl+D or Cmd+D", () => {
    expect(press({ ctrlKey: true })).toBe(false)
    expect(press({ metaKey: true })).toBe(false)
    expect(press({ altKey: true })).toBe(false)
  })

  it("ignores a held key and events another handler already consumed", () => {
    expect(press({ repeat: true })).toBe(false)
    expect(press({ defaultPrevented: true })).toBe(false)
  })

  it("ignores typing in editable fields", () => {
    for (const tag of ["input", "textarea", "select"]) {
      expect(press({ target: document.createElement(tag) })).toBe(false)
    }
    const editable = document.createElement("div")
    editable.setAttribute("contenteditable", "true")
    Object.defineProperty(editable, "isContentEditable", { value: true })
    expect(press({ target: editable })).toBe(false)
    const textbox = document.createElement("div")
    textbox.setAttribute("role", "textbox")
    expect(press({ target: textbox })).toBe(false)
  })
})
