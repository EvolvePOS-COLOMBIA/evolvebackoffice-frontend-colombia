import type { ComponentType, ReactNode } from "react"

import { EmptyState } from "@/components/share"
import { cn } from "@/lib/utils"

export type NoDataStateProps = {
  icon: ComponentType<{ className?: string }>
  title: string
  description?: ReactNode
  action?: ReactNode
  /**
   * - `overlay`: a compact panel centered on top of a chart box (the chart keeps its axes and grid behind it).
   * - `fill`: fills a box of its own, with the height of the content it replaces.
   */
  variant?: "overlay" | "fill"
  className?: string
}

/**
 * "No data" message for a dashboard card. The root is a polite live region; the icon is decorative.
 *
 * @example
 * <div className="relative"><ChartContainer .../><NoDataState icon={TrendingUp} title="Sin ventas hoy" /></div>
 */
export function NoDataState({
  icon: Icon,
  title,
  description,
  action,
  variant = "overlay",
  className,
}: NoDataStateProps) {
  if (variant === "fill") {
    return (
      <div
        role="status"
        className={cn(
          "flex h-65.5 w-full items-center justify-center rounded-xl border border-border bg-muted/40 px-4",
          className
        )}
      >
        <EmptyState icon={Icon} title={title} description={description} action={action} />
      </div>
    )
  }

  return (
    <div
      role="status"
      className={cn("pointer-events-none absolute inset-0 flex items-center justify-center p-4", className)}
    >
      <div className="pointer-events-auto flex max-w-[78%] flex-col items-center rounded-xl border border-border bg-card px-4 py-3 text-center shadow-sm">
        <div
          aria-hidden
          className="mb-1.5 flex size-9 items-center justify-center rounded-full border border-border/70 bg-accent/60 text-muted-foreground"
        >
          <Icon className="size-4.5" />
        </div>
        <p className="text-sm font-semibold text-foreground">{title}</p>
        {description ? <p className="mt-0.5 text-xs leading-5 text-muted-foreground">{description}</p> : null}
        {action ? <div className="mt-3">{action}</div> : null}
      </div>
    </div>
  )
}
