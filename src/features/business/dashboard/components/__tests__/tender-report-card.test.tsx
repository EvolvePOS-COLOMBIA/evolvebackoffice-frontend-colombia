/// <reference types="@testing-library/jest-dom/vitest" />
import { describe, expect, it, vi } from "vitest"
import { render, screen } from "@testing-library/react"

import { TenderReportCard } from "../tender-report-card"

vi.mock("@/i18n/use-i18n", () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: "es" } }),
}))

vi.mock("recharts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("recharts")>()
  return { ...actual, ResponsiveContainer: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }
})

describe("TenderReportCard", () => {
  it("shows the no-data tag, the message inside the ring and an empty table when there are no payments", () => {
    render(<TenderReportCard data={[]} dateRange="Hoy" />)

    expect(screen.getByText("no_data")).toBeInTheDocument()
    expect(screen.getByRole("status")).toHaveTextContent("tender_empty_short")
    expect(screen.getByRole("status")).toHaveTextContent("tender_empty_count")
    expect(screen.getByText("tender_empty_row")).toBeInTheDocument()
  })

  it("never shows the empty state while loading", () => {
    render(<TenderReportCard data={[]} dateRange="Hoy" isLoading />)

    expect(screen.queryByText("no_data")).toBeNull()
    expect(screen.queryByText("tender_empty_row")).toBeNull()
  })
})
