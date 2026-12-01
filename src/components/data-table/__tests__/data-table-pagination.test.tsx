import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import i18n from "@/i18n"

import { DataTablePagination } from "../data-table-pagination"

const renderPagination = () =>
  render(<DataTablePagination currentPage={1} totalPages={3} totalCount={26} onPageChange={() => {}} />)

describe("DataTablePagination default labels", () => {
  it("uses the active language when the screen passes no labels", async () => {
    await i18n.changeLanguage("es")
    const { unmount } = renderPagination()
    expect(screen.getByText("Siguiente")).toBeTruthy()
    expect(screen.getByLabelText("Ir a la página siguiente")).toBeTruthy()
    expect(screen.getByText("26 elementos en total")).toBeTruthy()
    unmount()

    await i18n.changeLanguage("en")
    renderPagination()
    expect(screen.getByText("Next")).toBeTruthy()
    expect(screen.getByText("26 items total")).toBeTruthy()
    await i18n.changeLanguage("es")
  })
})
