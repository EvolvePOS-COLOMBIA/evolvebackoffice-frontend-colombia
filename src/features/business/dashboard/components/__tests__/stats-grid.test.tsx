/// <reference types="@testing-library/jest-dom/vitest" />
import { describe, expect, it, vi } from "vitest"
import { render, screen } from "@testing-library/react"

import { StatsGrid } from "../stats-grid"

vi.mock("@/i18n/use-i18n", () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: "es" } }),
}))

const stats = {
  grossSales: 123456,
  taxes: 1000,
  netSales: 122456,
  customers: 7,
  voidedAmount: 0,
  voidCount: 0,
  cancelTrans: 0,
  cancelTransCount: 0,
  itemsSold: 42,
  webSales: 0,
  webOrderSales: 0,
  webOrderTax: 0,
  manualOrderSales: 0,
  manualOrderTax: 0,
  totalSales: 123456,
  shippingCollected: 0,
}

describe("StatsGrid", () => {
  it("renders skeletons and no zero values while loading", () => {
    const { container } = render(<StatsGrid stats={{ ...stats, grossSales: 0, totalSales: 0 }} isLoading />)
    expect(container.querySelectorAll('[data-slot="skeleton"]').length).toBeGreaterThan(0)
    expect(screen.queryByText(/\$\s?0/)).toBeNull()
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull()
  })

  it("renders the values once loaded", () => {
    const { container } = render(<StatsGrid stats={stats} />)
    expect(container.querySelectorAll('[data-slot="skeleton"]')).toHaveLength(0)
    expect(container.querySelector('[aria-busy="true"]')).toBeNull()
    expect(screen.getAllByText(/123\.456/).length).toBeGreaterThan(0)
    expect(screen.getByText("42")).toBeInTheDocument()
  })

  it("keeps real zeros but renders them muted, and non-zero values at full contrast", () => {
    render(<StatsGrid stats={{ ...stats, customers: 0 }} />)
    const zeros = screen.getAllByText("0", { selector: "p" })
    expect(zeros.length).toBeGreaterThan(0)
    zeros.forEach((zero) => expect(zero).toHaveClass("text-muted-foreground"))
    expect(screen.getByText("42")).toHaveClass("text-foreground")
  })

  // EC-178: el Dashboard reserva una columna lateral, así que las columnas deben depender del ancho
  // del propio bloque (container queries) y no del de la ventana (sm:/lg:), que cortaba montos y etiquetas.
  it("lays out its two rows by container width, not by viewport width", () => {
    const { container } = render(<StatsGrid stats={stats} />)
    const root = container.firstElementChild as HTMLElement
    expect(root).toHaveClass("@container")
    const [primary, secondary] = Array.from(root.querySelectorAll(":scope > div.grid"))
    expect(primary).toHaveClass("grid-cols-1", "@lg:grid-cols-2", "@3xl:grid-cols-4")
    expect(secondary).toHaveClass("grid-cols-2", "@lg:grid-cols-3", "@4xl:grid-cols-6")
    for (const grid of [primary, secondary]) {
      expect(grid.className).not.toMatch(/(^|\s)(sm|md|lg|xl):grid-cols/)
    }
  })

  it("reserves two label lines so the values of a row stay aligned", () => {
    render(<StatsGrid stats={stats} />)
    const label = screen.getByText("customers")
    expect(label).toHaveClass("min-h-[2.5em]")
  })
})
