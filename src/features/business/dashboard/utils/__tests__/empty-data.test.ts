import { describe, expect, it } from "vitest"

import {
  GHOST_BAR_RATIOS,
  buildGhostDepartments,
  buildPlaceholderMonths,
  buildPlaceholderWeeks,
  isEmptySeries,
} from "../empty-data"

describe("isEmptySeries", () => {
  it("is empty for an empty or missing list (Semana: the API sends empty lists)", () => {
    expect(isEmptySeries([], ["sales"])).toBe(true)
    expect(isEmptySeries(undefined, ["sales"])).toBe(true)
    expect(isEmptySeries(null, ["sales"])).toBe(true)
  })

  it("is empty when every value of the given keys is 0 (Día: 24 hourly points all zero)", () => {
    const hours = Array.from({ length: 24 }, (_, i) => ({ label: `${i}`, sales: 0, transactions: 0 }))
    expect(isEmptySeries(hours, ["sales", "transactions"])).toBe(true)
  })

  it("is not empty as soon as one value of the given keys is not 0", () => {
    const points = [
      { label: "a", sales: 0, transactions: 0 },
      { label: "b", sales: 0, transactions: 2 },
    ]
    expect(isEmptySeries(points, ["sales", "transactions"])).toBe(false)
    expect(isEmptySeries(points, ["sales"])).toBe(true)
  })

  it("ignores non-numeric values such as labels", () => {
    expect(isEmptySeries([{ label: "Lun", sales: 0 }], ["label", "sales"])).toBe(true)
  })
})

describe("buildPlaceholderMonths", () => {
  it("returns the 12 months of the year at zero for both years", () => {
    const months = buildPlaceholderMonths("en")
    expect(months).toHaveLength(12)
    expect(months[0]).toEqual({ month: "January", year2025: 0, year2026: 0 })
    expect(months[11].month).toBe("December")
  })

  it("localizes the month names", () => {
    expect(buildPlaceholderMonths("es")[0].month.toLowerCase()).toBe("enero")
  })
})

describe("buildPlaceholderWeeks", () => {
  it("returns the requested number of weeks at zero, labelled by the caller", () => {
    const weeks = buildPlaceholderWeeks((n) => `W${n}`)
    expect(weeks).toEqual(
      [1, 2, 3, 4].map((n) => ({ label: `W${n}`, sublabel: "", previousMonth: 0, currentMonth: 0 }))
    )
    expect(buildPlaceholderWeeks((n) => `W${n}`, 5)).toHaveLength(5)
  })
})

describe("buildGhostDepartments", () => {
  it("returns faint decorative bars with a blank label, one per ratio", () => {
    const bars = buildGhostDepartments(100)
    expect(bars).toHaveLength(GHOST_BAR_RATIOS.length)
    expect(bars.every((b) => b.department.trim() === "")).toBe(true)
    expect(bars[0].sales).toBe(Math.round(GHOST_BAR_RATIOS[0] * 100))
  })
})
