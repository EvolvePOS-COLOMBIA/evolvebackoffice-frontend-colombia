import { Bar, BarChart, Cell, XAxis, YAxis, CartesianGrid } from "recharts"
import { BarChart3, Printer, Save } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { useTranslation } from "@/i18n/use-i18n"
import { useLocaleFormat } from "@/hooks/use-locale-format"
import type { DepartmentSale } from "../mock/dashboard-data"
import {
  CHART_HEIGHT_CLASS,
  EMPTY_AXIS_MAX,
  CHART_PRIMARY,
  CHART_PRIMARY_LIGHT,
  CHART_PRIMARY_DARK,
  CHART_SECONDARY,
  CHART_SECONDARY_LIGHT,
  CHART_SECONDARY_DARK,
} from "../constants"
import { buildGhostDepartments, isEmptySeries } from "../utils/empty-data"
import { NoDataState } from "./no-data-state"

interface DepartmentSalesChartProps {
  data: DepartmentSale[]
  dateRange: string
  isLoading?: boolean
  onPrint?: () => void
  onSave?: () => void
}

/** Paleta cíclica por barra — la data real no trae color, lo asigna el chart. */
const BAR_PALETTE = [
  CHART_PRIMARY,
  CHART_PRIMARY_DARK,
  CHART_PRIMARY_LIGHT,
  CHART_SECONDARY,
  CHART_SECONDARY_DARK,
  CHART_SECONDARY_LIGHT,
]

export function DepartmentSalesChart({ data, dateRange, isLoading, onPrint, onSave }: DepartmentSalesChartProps) {
  const { t } = useTranslation("business-dashboard")
  const chartConfig = { sales: { label: t("series_sales"), color: CHART_PRIMARY } } satisfies ChartConfig
  const { formatCurrency } = useLocaleFormat()
  // Empty is only decided once the data has arrived, so the loading skeleton never flickers into it.
  const isEmpty = !isLoading && isEmptySeries(data, ["sales"])
  const chartData = isEmpty ? buildGhostDepartments(EMPTY_AXIS_MAX) : data

  return (
    <Card aria-busy={isLoading || undefined} className="transition-all duration-300 hover:shadow-md">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2">
              <CardTitle className="text-lg font-semibold">{t("department_sales")}</CardTitle>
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
      <CardContent>
        {isLoading ? (
          <div role="status">
            <span className="sr-only">{t("loading")}</span>
            <Skeleton className={`${CHART_HEIGHT_CLASS} w-full`} />
          </div>
        ) : (
          <div className="relative">
            <ChartContainer config={chartConfig} className={`${CHART_HEIGHT_CLASS} w-full`}>
              <BarChart data={chartData} margin={{ top: 10, right: -19, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis
                  dataKey="department"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  fontSize={11}
                  tick={isEmpty ? false : undefined}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tickMargin={4}
                  fontSize={10}
                  domain={isEmpty ? [0, EMPTY_AXIS_MAX] : undefined}
                  tickFormatter={(value: number) => {
                    if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`
                    if (value >= 1_000) return `$${(value / 1_000).toFixed(0)}k`
                    return `$${value}`
                  }}
                />
                {isEmpty ? null : (
                  <ChartTooltip
                    active
                    content={<ChartTooltipContent formatter={(value) => formatCurrency(Number(value))} />}
                  />
                )}
                <Bar
                  dataKey="sales"
                  radius={[4, 4, 0, 0]}
                  barSize={40}
                  isAnimationActive={true}
                  animationDuration={800}
                  animationEasing="ease-out"
                >
                  {chartData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={isEmpty ? "var(--muted)" : entry.fill || BAR_PALETTE[index % BAR_PALETTE.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ChartContainer>
            {isEmpty ? (
              <NoDataState icon={BarChart3} title={t("department_empty")} description={t("department_empty_hint")} />
            ) : null}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
