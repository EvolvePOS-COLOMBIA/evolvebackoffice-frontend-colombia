/// <reference types="@testing-library/jest-dom/vitest" />
import { describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"
import { BarChart3 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { NoDataState } from "../no-data-state"

describe.each(["overlay", "fill"] as const)("NoDataState (%s)", (variant) => {
  it("renders title and description inside a status region", () => {
    render(<NoDataState variant={variant} icon={BarChart3} title="Sin ventas hoy" description="Se actualiza pronto." />)

    const status = screen.getByRole("status")
    expect(status).toHaveTextContent("Sin ventas hoy")
    expect(status).toHaveTextContent("Se actualiza pronto.")
  })

  it("runs the action when it is clicked", () => {
    const onClick = vi.fn()
    render(
      <NoDataState variant={variant} icon={BarChart3} title="Vacío" action={<Button onClick={onClick}>Crear</Button>} />
    )

    fireEvent.click(screen.getByRole("button", { name: "Crear" }))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it("keeps the icon decorative", () => {
    const { container } = render(<NoDataState variant={variant} icon={BarChart3} title="Vacío" />)

    const svg = container.querySelector("svg")
    expect(svg).not.toBeNull()
    expect(svg?.closest('[aria-hidden="true"]') ?? svg).toHaveAttribute("aria-hidden", "true")
  })
})

describe("NoDataState layout", () => {
  it("overlays the chart box without blocking it", () => {
    render(<NoDataState icon={BarChart3} title="Vacío" />)
    expect(screen.getByRole("status")).toHaveClass("absolute", "inset-0", "pointer-events-none")
  })

  it("fills its own box in the fill variant", () => {
    render(<NoDataState variant="fill" icon={BarChart3} title="Vacío" />)
    expect(screen.getByRole("status")).not.toHaveClass("absolute")
  })
})
