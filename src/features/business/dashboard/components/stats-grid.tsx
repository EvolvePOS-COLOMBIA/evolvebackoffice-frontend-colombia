import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { Skeleton } from "@/components/ui/skeleton"
import { useCountUp } from "@/hooks/use-count-up"
import { useLocaleFormat } from "@/hooks/use-locale-format"
import { useTranslation } from "@/i18n/use-i18n"
import type { StatsData } from "../mock/dashboard-data"
import { DollarSign, Users, XCircle, Ban, Package, Globe, Truck, Undo2, HandCoins, Banknote } from "lucide-react"
import { CHART_PRIMARY, CHART_SECONDARY } from "../constants"

interface StatsGridProps {
  stats: StatsData
  /** Primera carga sin datos: muestra skeletons en lugar de ceros. */
  isLoading?: boolean
}

type StatIcon = React.ComponentType<{ className?: string; style?: React.CSSProperties }>

interface BreakdownRow {
  label: string
  value: number
}

interface StatCardProps {
  label: string
  value: number
  style?: "currency" | "number"
  accent?: string
  icon: StatIcon
  /** Filas secundarias bajo el valor principal (p. ej. "Sin impuestos" / "Impuestos"). */
  breakdown?: BreakdownRow[]
  isLoading?: boolean
}

function StatCard({ label, value, accent, style = "currency", icon: Icon, breakdown, isLoading }: StatCardProps) {
  const { locale, formatCurrency, formatNumber } = useLocaleFormat()
  const display = useCountUp(value, {
    locale,
    decimals: 0,
    formatter: style === "currency" ? formatCurrency : formatNumber,
  })

  return (
    <Card
      aria-busy={isLoading || undefined}
      className="group relative overflow-hidden border-border/50 bg-card/50 backdrop-blur-sm transition-all duration-300 hover:border-border hover:bg-card hover:shadow-lg hover:shadow-black/10"
    >
      {accent && (
        <div
          className="absolute inset-y-0 left-0 w-1 rounded-l-lg transition-all duration-300 group-hover:w-1.5"
          style={{ backgroundColor: accent }}
        />
      )}
      <CardContent className="p-3 pl-4 sm:p-4 sm:pl-5">
        <div className="mb-1.5 flex items-center gap-1.5 sm:mb-2 sm:gap-2">
          <div
            className="flex size-6 items-center justify-center rounded-md transition-transform duration-300 group-hover:scale-110 sm:size-7"
            style={{ backgroundColor: `color-mix(in oklch, ${accent} 15%, transparent)` }}
          >
            <Icon className="size-3.5 sm:size-4" style={{ color: accent }} />
          </div>
          {/* Dos líneas reservadas: los valores de una fila quedan alineados aunque una etiqueta sea más larga. */}
          <p className="flex min-h-[2.5em] items-center text-[10px] leading-tight font-semibold tracking-wider text-muted-foreground uppercase">
            {label}
          </p>
        </div>
        {isLoading ? (
          <Skeleton className="h-6 w-24 sm:h-7" />
        ) : (
          <p
            className={cn(
              "text-[clamp(1.05rem,2.1vw,1.3rem)] font-bold tracking-tight tabular-nums",
              value === 0 ? "text-muted-foreground" : "text-foreground"
            )}
          >
            {display}
          </p>
        )}

        {breakdown && breakdown.length > 0 && (
          <div className="mt-2 space-y-1 border-t border-border/60 pt-2">
            {breakdown.map((row) =>
              isLoading ? (
                <div key={row.label} className="flex items-baseline justify-between gap-2 text-[11px]">
                  <span className="truncate text-muted-foreground">{row.label}</span>
                  <Skeleton className="h-3 w-14 rounded-sm" />
                </div>
              ) : (
                <BreakdownLine key={row.label} label={row.label} value={row.value} />
              )
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function BreakdownLine({ label, value }: BreakdownRow) {
  const { formatCurrency } = useLocaleFormat()

  return (
    <div className="flex items-baseline justify-between gap-2 text-[11px]">
      <span className="truncate text-muted-foreground">{label}</span>
      <span
        className={cn("shrink-0 font-semibold tabular-nums", value === 0 ? "text-muted-foreground" : "text-foreground")}
      >
        {formatCurrency(value)}
      </span>
    </div>
  )
}

export function StatsGrid({ stats, isLoading }: StatsGridProps) {
  const { t } = useTranslation("business-dashboard")

  // Impuesto total recaudado en el periodo (POS + órdenes web + manuales).
  const totalTaxes = stats.taxes + stats.webOrderTax + stats.manualOrderTax

  return (
    // @container: las columnas dependen del ancho de este bloque, no del de la ventana (el Dashboard
    // reserva una columna lateral, así que el bloque mide mucho menos que la ventana).
    <div className="@container space-y-2" aria-busy={isLoading || undefined}>
      {isLoading && <span className="sr-only">{t("loading")}</span>}
      {/* Orígenes de ventas: cada card muestra el total (con impuestos) y su
          desglose "sin impuestos / impuestos". POS + Web + Manuales = Total. */}
      <div className="grid grid-cols-1 gap-2 @lg:grid-cols-2 @3xl:grid-cols-4">
        <StatCard
          isLoading={isLoading}
          label={t("gross_sales")}
          value={stats.grossSales}
          accent={CHART_PRIMARY}
          icon={DollarSign}
          breakdown={[
            { label: t("without_tax"), value: stats.netSales },
            { label: t("taxes"), value: stats.taxes },
          ]}
        />
        <StatCard
          isLoading={isLoading}
          label={t("web_sales")}
          value={stats.webOrderSales}
          accent={CHART_SECONDARY}
          icon={Globe}
          breakdown={[
            { label: t("without_tax"), value: stats.webOrderSales - stats.webOrderTax },
            { label: t("taxes"), value: stats.webOrderTax },
          ]}
        />
        <StatCard
          isLoading={isLoading}
          label={t("manual_sales")}
          value={stats.manualOrderSales}
          accent={CHART_PRIMARY}
          icon={HandCoins}
          breakdown={[
            { label: t("without_tax"), value: stats.manualOrderSales - stats.manualOrderTax },
            { label: t("taxes"), value: stats.manualOrderTax },
          ]}
        />
        <StatCard
          isLoading={isLoading}
          label={t("sales_total")}
          value={stats.totalSales}
          accent={CHART_SECONDARY}
          icon={Banknote}
          breakdown={[
            { label: t("without_tax"), value: stats.totalSales - totalTaxes },
            { label: t("taxes"), value: totalTaxes },
          ]}
        />
      </div>

      {/* Métricas del periodo:6 cards que reparten exactas en2/3/6 columnas
          (sin huecos en ningún breakpoint). */}
      <div className="grid grid-cols-2 gap-2 @lg:grid-cols-3 @4xl:grid-cols-6">
        <StatCard
          isLoading={isLoading}
          label={t("customers")}
          value={stats.customers}
          style="number"
          accent={CHART_SECONDARY}
          icon={Users}
        />
        <StatCard
          isLoading={isLoading}
          label={t("voided_amount")}
          value={stats.voidedAmount}
          accent={CHART_PRIMARY}
          icon={XCircle}
        />
        <StatCard
          isLoading={isLoading}
          label={t("void_count")}
          value={stats.voidCount}
          style="number"
          accent={CHART_SECONDARY}
          icon={Undo2}
        />
        {/* Trans. Canceladas: cantidad de ventas de caja canceladas en el
            periodo (antes se mostraba el monto con formato de moneda). */}
        <StatCard
          isLoading={isLoading}
          label={t("cancel_trans")}
          value={stats.cancelTransCount}
          style="number"
          accent={CHART_PRIMARY}
          icon={Ban}
        />
        <StatCard
          isLoading={isLoading}
          label={t("items_sold")}
          value={stats.itemsSold}
          style="number"
          accent={CHART_SECONDARY}
          icon={Package}
        />
        {/* Domicilios cobrados: dinero recibido que NO se contabiliza como
            venta (regla contable — el informe de cierre sumará ventas +
            domicilios). */}
        <StatCard
          isLoading={isLoading}
          label={t("shipping_collected")}
          value={stats.shippingCollected}
          accent={CHART_PRIMARY}
          icon={Truck}
        />
      </div>
    </div>
  )
}
