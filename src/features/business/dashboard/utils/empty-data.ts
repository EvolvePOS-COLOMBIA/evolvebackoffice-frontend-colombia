import type { DepartmentSale, VsPreviousMonthWeek, YearOnYearMonth } from "../mock/dashboard-data"

/**
 * An empty state is shown when there is nothing to plot: the list is empty (Semana and the
 * tender/department endpoints answer `[]`) or every numeric value of the given keys is 0
 * (Día answers 24 hourly points, all zero). Non numeric values (labels) are ignored.
 */
export function isEmptySeries<T extends object>(
  points: readonly T[] | null | undefined,
  keys: readonly (keyof T)[]
): boolean {
  if (!points || points.length === 0) return true
  return points.every((point) =>
    keys.every((key) => {
      const value = point[key]
      return typeof value !== "number" || value === 0
    })
  )
}

/** The 12 months at zero, so the year-on-year axes keep their labels when the API sends nothing. */
export function buildPlaceholderMonths(locale: string): YearOnYearMonth[] {
  const formatter = new Intl.DateTimeFormat(locale, { month: "long", timeZone: "UTC" })
  return Array.from({ length: 12 }, (_, index) => ({
    month: formatter.format(new Date(Date.UTC(2026, index, 1))),
    year2025: 0,
    year2026: 0,
  }))
}

/** Weeks at zero for the vs-previous-month chart; the caller supplies the (localized) label. */
export function buildPlaceholderWeeks(labelFor: (week: number) => string, count = 4): VsPreviousMonthWeek[] {
  return Array.from({ length: count }, (_, index) => ({
    label: labelFor(index + 1),
    sublabel: "",
    previousMonth: 0,
    currentMonth: 0,
  }))
}

/** Heights (0–1 of the axis) of the decorative bars drawn when there are no department sales. */
export const GHOST_BAR_RATIOS = [0.72, 0.38, 0.22, 0.17, 0.12, 0.07]

/** Faint placeholder bars. They carry no label and no real figure: they only keep the chart frame. */
export function buildGhostDepartments(axisMax: number): DepartmentSale[] {
  return GHOST_BAR_RATIOS.map((ratio) => ({ department: "", sales: Math.round(ratio * axisMax) }))
}
