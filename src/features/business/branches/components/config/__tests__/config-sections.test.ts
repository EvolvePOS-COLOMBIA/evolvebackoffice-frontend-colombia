import { describe, expect, it } from "vitest"

import { CONFIG_SECTIONS, parseConfigSection, sectionsForBranch } from "../config-sections"

describe("parseConfigSection", () => {
  it("accepts every registered section", () => {
    for (const section of CONFIG_SECTIONS) {
      expect(parseConfigSection(section.id)).toBe(section.id)
    }
  })

  it("keeps old deep links working", () => {
    expect(parseConfigSection("serials")).toBe("terminals")
  })

  it("falls back to the info section", () => {
    expect(parseConfigSection(null)).toBe("info")
    expect(parseConfigSection("nonsense")).toBe("info")
  })
})

describe("sectionsForBranch", () => {
  const ids = (codes: string[] | null) => sectionsForBranch(codes).map((s) => s.id)

  it("hides delivery, woocommerce and cluvi when the branch has none of those modules", () => {
    const result = ids([])
    for (const id of ["delivery", "woocommerce", "cluvi"]) expect(result).not.toContain(id)
    expect(result).toEqual(expect.arrayContaining(["info", "schedule", "modules", "terminals"]))
  })

  it("offers each section only for its own module", () => {
    expect(ids(["DOMICILIOS"])).toContain("delivery")
    expect(ids(["DOMICILIOS"])).not.toContain("cluvi")
    expect(ids(["WOOCOMMERCE"])).toContain("woocommerce")
    expect(ids(["CLUVI"])).toContain("cluvi")
  })

  it("keeps every section while the branch modules are still loading", () => {
    expect(ids(null)).toEqual(CONFIG_SECTIONS.map((s) => s.id))
  })

  it("keeps the sections of each group together and in order", () => {
    const groups = sectionsForBranch(["DOMICILIOS", "WOOCOMMERCE", "CLUVI"]).map((s) => s.group)
    expect(groups).toEqual(
      [...groups].sort(
        (a, b) =>
          ["general", "operation", "integrations"].indexOf(a) - ["general", "operation", "integrations"].indexOf(b)
      )
    )
  })
})
