import { useCallback, useMemo, useState } from "react"
import { Pie, PieChart, Cell, Sector, ResponsiveContainer, type PieSectorDataItem } from "recharts"
import { PieChart as PieChartIcon, Printer, Save } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table"
import { useTranslation } from "@/i18n/use-i18n"
import { useLocaleFormat } from "@/hooks/use-locale-format"
import type { TenderEntry } from "../mock/dashboard-data"
import { isEmptySeries } from "../utils/empty-data"

/** Single muted slice that draws the ring while there are no payments. */
const EMPTY_RING = [{ name: "", value: 1 }]

/** Etiqueta de categoría estable (clave del namespace de medios de pago). */
const CATEGORY_I18N: Record<string, string> = {
  Cash: "cat_cash",
  Transfer: "cat_transfer",
  CardDebit: "cat_card_debit",
  CardCredit: "cat_card_credit",
  Wallet: "cat_wallet",
  Voucher: "cat_voucher",
  Online: "cat_online",
  Credit: "cat_credit",
}

interface TenderReportCardProps {
  data: TenderEntry[]
  dateRange: string
  isLoading?: boolean
  onPrint?: () => void
  onSave?: () => void
}

const renderActiveShape = (props: PieSectorDataItem & { isActive: boolean }, formatCurrency: (v: number) => string) => {
  const { cx, cy, midAngle, innerRadius, outerRadius, startAngle, endAngle, fill, percent, value, isActive } = props

  const RADIAN = Math.PI / 180
  const sin = Math.sin(-RADIAN * (midAngle ?? 1))
  const cos = Math.cos(-RADIAN * (midAngle ?? 1))
  const sx = (cx ?? 1) + ((outerRadius ?? 0) + 8) * cos
  const sy = (cy ?? 1) + ((outerRadius ?? 0) + 8) * sin
  const mx = (cx ?? 1) + ((outerRadius ?? 0) + 20) * cos
  const my = (cy ?? 1) + ((outerRadius ?? 0) + 20) * sin
  const ex = mx + (cos >= 0 ? 1 : -1) * 15
  const ey = my
  const textAnchor = cos >= 0 ? "start" : "end"

  return (
    <g>
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={innerRadius}
        outerRadius={outerRadius}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
      />
      {isActive && (
        <>
          <Sector
            cx={cx}
            cy={cy}
            startAngle={startAngle}
            endAngle={endAngle}
            innerRadius={(outerRadius ?? 0) + 6}
            outerRadius={(outerRadius ?? 0) + 10}
            fill={fill}
          />
          <path d={`M${sx},${sy}L${mx},${my}L${ex},${ey}`} stroke={fill} strokeWidth={1.5} fill="none" />
          <circle cx={ex} cy={ey} r={2.5} fill={fill} stroke="none" />
          <text
            x={ex + (cos >= 0 ? 1 : -1) * 10}
            y={ey - 2}
            textAnchor={textAnchor}
            className="fill-foreground text-xs font-medium"
          >
            {formatCurrency(value ?? 0)}
          </text>
          <text
            x={ex + (cos >= 0 ? 1 : -1) * 10}
            y={ey + 14}
            textAnchor={textAnchor}
            className="fill-muted-foreground text-[10px]"
          >
            {`${((percent ?? 1) * 100).toFixed(1)}%`}
          </text>
        </>
      )}
    </g>
  )
}

export function TenderReportCard({ data, dateRange, isLoading, onPrint, onSave }: TenderReportCardProps) {
  const { t } = useTranslation("business-dashboard")
  const { t: tPm } = useTranslation("business-payment-methods")
  const { formatCurrency } = useLocaleFormat()
  // Empty only once the data has arrived, so the loading skeleton never flickers into it.
  const isEmpty = !isLoading && isEmptySeries(data, ["sales"])
  const totalSales = data.reduce((sum, entry) => sum + entry.sales, 0)
  const totalQuantity = data.reduce((sum, entry) => sum + entry.quantity, 0)
  const [showDefaultActive, setShowDefaultActive] = useState(false)
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)

  const categoryLabel = useCallback(
    (category?: string) => (category && CATEGORY_I18N[category] ? tPm(CATEGORY_I18N[category]) : "—"),
    [tPm]
  )

  /** Participación del medio: la del backend o calculada (compat con mocks). */
  const shareOf = useCallback(
    (entry: TenderEntry) => entry.share ?? (totalSales > 0 ? (entry.sales / totalSales) * 100 : 0),
    [totalSales]
  )

  /** Agregado por categoría estable (ej. todas las tarjetas juntas). */
  const categoryTotals = useMemo(() => {
    const map = new Map<string, number>()
    for (const entry of data) {
      const key = entry.category ?? "—"
      map.set(key, (map.get(key) ?? 0) + entry.sales)
    }
    return [...map.entries()]
      .map(([category, sales]) => ({
        category,
        sales,
        share: totalSales > 0 ? (sales / totalSales) * 100 : 0,
      }))
      .sort((a, b) => b.sales - a.sales)
  }, [data, totalSales])

  const defaultActiveIndex = data.reduce((maxIdx, entry, idx) => (entry.sales > data[maxIdx].sales ? idx : maxIdx), 0)

  const shape = useCallback(
    (props: PieSectorDataItem & { isActive: boolean }, index: number) => {
      const isDefaultActive = showDefaultActive && hoveredIndex === null && index === defaultActiveIndex
      return renderActiveShape({ ...props, isActive: props.isActive || isDefaultActive }, formatCurrency)
    },
    [formatCurrency, defaultActiveIndex, showDefaultActive, hoveredIndex]
  )

  const handleAnimationEnd = useCallback(() => {
    setShowDefaultActive(true)
  }, [])

  const handlePieMouseEnter = useCallback((_: unknown, index: number) => {
    setHoveredIndex(index)
  }, [])

  const handlePieMouseLeave = useCallback(() => {
    setHoveredIndex(null)
  }, [])

  return (
    <Card
      aria-busy={isLoading || undefined}
      className="flex max-h-175 flex-col transition-all duration-300 hover:shadow-md"
    >
      <CardHeader className="shrink-0 pb-2">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2">
              <CardTitle className="text-lg font-semibold">{t("tender_report")}</CardTitle>
              {isEmpty ? <Badge>{t("no_data")}</Badge> : null}
            </div>
            <CardDescription>{dateRange}</CardDescription>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" size="icon" onClick={onPrint} title={t("print")}>
              <Printer className="size-4" />
            </Button>
            <Button variant="outline" size="icon" onClick={onSave} title={t("save")}>
              <Save className="size-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex min-h-0 flex-1 flex-col space-y-4">
        {isLoading ? (
          <div role="status" className="space-y-4">
            <span className="sr-only">{t("loading")}</span>
            <Skeleton className="h-70 w-full" />
            <div className="flex justify-center gap-5">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-20" />
            </div>
            <Skeleton className="h-24 w-full" />
          </div>
        ) : (
          <>
            <div className="relative h-70 w-full shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  {isEmpty ? (
                    <Pie
                      data={EMPTY_RING}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      dataKey="value"
                      stroke="none"
                      isAnimationActive={false}
                    >
                      <Cell fill="var(--muted)" />
                    </Pie>
                  ) : (
                    <Pie
                      data={data}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      dataKey="sales"
                      nameKey="description"
                      shape={shape}
                      onAnimationEnd={handleAnimationEnd}
                      onMouseEnter={handlePieMouseEnter}
                      onMouseLeave={handlePieMouseLeave}
                      paddingAngle={2}
                      isAnimationActive={true}
                      animationDuration={600}
                      animationEasing="ease-out"
                    >
                      {data.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                  )}
                </PieChart>
              </ResponsiveContainer>
              {isEmpty ? (
                <div role="status" className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="flex max-w-28 flex-col items-center text-center">
                    <PieChartIcon aria-hidden className="mb-1 size-4 text-muted-foreground" />
                    <span className="text-xs font-semibold text-foreground">{t("tender_empty_short")}</span>
                    <span className="text-[11px] text-muted-foreground tabular-nums">{t("tender_empty_count")}</span>
                  </div>
                </div>
              ) : (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <span className="text-base font-semibold text-foreground">
                    {data[defaultActiveIndex]?.description ?? ""}
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
              {isEmpty ? (
                <div className="flex items-center gap-2">
                  <div className="size-3 rounded-full bg-muted" />
                  <span className="text-sm font-medium text-muted-foreground tabular-nums">0</span>
                </div>
              ) : null}
              {data.map((entry) => (
                <div key={entry.description} className="flex items-center gap-2">
                  <div className="size-3 rounded-full" style={{ backgroundColor: entry.color }} />
                  <span className="text-sm font-medium text-muted-foreground">{entry.description}</span>
                </div>
              ))}
            </div>

            {isEmpty ? (
              <div className="flex flex-wrap items-center justify-center gap-2">
                <span className="rounded-md border border-border/60 bg-muted/60 px-2 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">
                  0
                </span>
              </div>
            ) : null}

            {/* F5: agregado por categoría estable (todas las tarjetas juntas, etc.). */}
            {categoryTotals.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                {categoryTotals.map((c) => (
                  <span
                    key={c.category}
                    className="rounded-md border border-border/60 bg-muted/60 px-2 py-0.5 text-[11px] font-medium text-foreground"
                    title={formatCurrency(c.sales)}
                  >
                    {categoryLabel(c.category)} · {c.share.toFixed(1).replace(".", ",")}%
                  </span>
                ))}
              </div>
            )}

            <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
              <div className="grid grid-cols-[1fr_auto_auto_auto] gap-x-3 border-b px-4 py-2">
                <span className="text-xs font-medium text-muted-foreground">{t("description")}</span>
                <span className="text-center text-xs font-medium text-muted-foreground">{t("quantity")}</span>
                <span className="text-right text-xs font-medium text-muted-foreground">{t("sales")}</span>
                <span className="w-14 text-right text-xs font-medium text-muted-foreground">{t("share")}</span>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto">
                <Table>
                  <TableBody>
                    {isEmpty
                      ? [t("tender_empty_row"), ""].map((text, index) => (
                          // Same two-line cell as a payment row, so the empty table is as tall as the data one.
                          <TableRow key={index} className="border-0 hover:bg-transparent">
                            <TableCell colSpan={4} className="text-center text-xs text-muted-foreground">
                              <div className="flex flex-col">
                                <span>{text || " "}</span>
                                <span aria-hidden className="text-[10px]">
                                  {" "}
                                </span>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))
                      : null}
                    {data.map((entry) => (
                      <TableRow key={entry.description}>
                        <TableCell className="text-xs font-medium">
                          <div className="flex flex-col">
                            <span>{entry.description}</span>
                            <span className="text-[10px] font-normal text-muted-foreground">
                              {categoryLabel(entry.category)}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-center text-xs tabular-nums">{entry.quantity}</TableCell>
                        <TableCell className="text-right text-xs tabular-nums">{formatCurrency(entry.sales)}</TableCell>
                        <TableCell className="w-14 text-right text-xs font-semibold tabular-nums">
                          {shareOf(entry).toFixed(1).replace(".", ",")}%
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <div className="grid grid-cols-[1fr_auto_auto_auto] gap-x-3 border-t-2 border-foreground/10 px-4 py-2 font-bold">
                <span className="text-xs">{t("total")}</span>
                <span className="text-center text-xs tabular-nums">{totalQuantity}</span>
                <span className="text-right text-xs tabular-nums">{formatCurrency(totalSales)}</span>
                <span className="w-14 text-right text-xs tabular-nums">{isEmpty ? "0%" : "100%"}</span>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
