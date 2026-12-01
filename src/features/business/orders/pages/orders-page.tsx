import { useState, useEffect, useMemo, useRef } from "react"
// import { useNavigate } from "react-router-dom"
import { useTranslation } from "@/i18n/use-i18n"
import { useNotify } from "@/hooks/use-notify"
import { useAppStore } from "@/store/app-store"
import Spinner from "@/components/Spinner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ExpandableTabs } from "@/components/ui/expandable-tabs"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  ShoppingCart,
  AlertTriangle,
  Bike,
  Maximize2,
  Minimize2,
  Search,
  SlidersHorizontal,
  ShoppingCartIcon,
} from "lucide-react"
import { useQueries } from "@tanstack/react-query"
import { useBranches } from "@/features/business/branches/hooks/use-branches"
import {
  branchModulesKeys,
  useBranchModules,
  useTenantModules,
} from "@/features/business/branches/hooks/use-branch-modules"
import { getBranchModules } from "@/features/business/branches/services/branch-modules.service"
import { BranchSelector } from "@/features/business/items/catalog/components/branch-selector"
// import { useBranchIntegrations } from "@/features/business/branches/hooks/use-branch-integrations"
import { SelectionActionBar } from "@/components/share/selection-action-bar"
import { AssignDeliveryUserDialog } from "@/features/business/delivery/components/assign-delivery-user-dialog"
import { DeliverOrderDialog } from "@/features/business/delivery/components/deliver-order-dialog"
import { useBranchDeliverySettings } from "@/features/business/delivery/hooks/use-delivery"
import { ADVANCE_MODE } from "@/features/business/delivery/types"
import {
  useCurrentPeriodOrders,
  useUpdateOrderStatus,
  useBulkUpdateOrderStatus,
  useNotifyOrderRoute,
} from "../hooks/use-orders"
import { routeNotificationToast } from "../utils/route-notification"
import { WHATSAPP_MODULE_CODE } from "@/features/business/settings/whatsapp/types"
import { OrdersKanban } from "../components/orders-kanban"
import { OrderDetailDialog } from "../components/order-detail-dialog"
import { CancelOrderDialog } from "../components/cancel-order-dialog"
import { ManualOrderDialog } from "../components/manual-order-dialog"
import { EditOrderDialog } from "../components/edit-order-dialog"
import { OrdersActionsMenu } from "../components/orders-actions-menu"
import { OrdersFiltersDialog, type OrdersSortOrder } from "../components/orders-filters-dialog"
import { KANBAN_COLUMNS, ORDER_STATUS_CONFIG } from "../types"
import { checkOrderStock, getOrderById } from "../services/orders.service"
import { usePrintComanda } from "../hooks/use-print-comanda"
import type { OrderListItem, OrderStatus, OrderStockItem, RouteNotification } from "../types/api"

type PlatformFilter = "all" | "CLUVI" | "WOOCOMMERCE" | "POSCO"

/** Clave de localStorage para recordar la sucursal consultada en Órdenes. */
const ORDERS_BRANCH_STORAGE_KEY = "business.orders.branchId"

/** Etiquetas legibles de plataforma para búsqueda (POSCO se busca como "local"). */
const PLATFORM_SEARCH_LABELS: Record<string, string> = {
  POSCO: "local",
  CLUVI: "cluvi",
  WOOCOMMERCE: "woocommerce",
}

/** Formatea una fecha ISO a dd/MM/yyyy para que también pueda buscarse así. */
const formatSearchDate = (iso: string): string => {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ""
  const pad = (value: number) => String(value).padStart(2, "0")
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`
}

/**
 * Página principal de gestión de pedidos en tablero Kanban.
 * Incluye filtrado por sucursal, plataforma de origen, verificación de stock,
 * asignación de domiciliarios, cancelación granular y operaciones por lote.
 */
export function OrdersPage() {
  const { t } = useTranslation("business-orders")
  // const navigate = useNavigate()
  const notify = useNotify()
  const [selectedOrder, setSelectedOrder] = useState<OrderListItem | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [createOrderOpen, setCreateOrderOpen] = useState(false)
  const [editOrderOpen, setEditOrderOpen] = useState(false)
  const [platformFilter, setPlatformFilter] = useState<PlatformFilter>("all")
  const [cancellingOrder, setCancellingOrder] = useState<OrderListItem | null>(null)
  const [showCancelled, setShowCancelled] = useState(false)
  // Búsqueda en cliente por # de orden / dirección y modal de filtros.
  const [searchQuery, setSearchQuery] = useState("")
  const [sortOrder, setSortOrder] = useState<OrdersSortOrder>("recent")
  const [filtersOpen, setFiltersOpen] = useState(false)

  // Modo maximizado (estilo Jira): oculta navbar y sidebar desde AppLayout.
  const isMaximized = useAppStore((s) => s.isMaximized)
  const setIsMaximized = useAppStore((s) => s.setIsMaximized)

  // Escape sale del modo maximizado (el AppLayout lo restablece al navegar).
  useEffect(() => {
    if (!isMaximized) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsMaximized(false)
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [isMaximized, setIsMaximized])

  // Sucursal consultada: selección visible con persistencia local.
  // (Antes se tomaba branches[0] a ciegas y no se veía cuál era.)
  // "__ALL__" = todas las sucursales (como el catálogo global de artículos).
  const ALL_BRANCHES = "__ALL__"
  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(() =>
    localStorage.getItem(ORDERS_BRANCH_STORAGE_KEY)
  )
  const showAllBranches = selectedBranchId === ALL_BRANCHES
  const { data: branchesData } = useBranches(1, 50)
  const branches = useMemo(() => branchesData?.data ?? [], [branchesData])

  // Módulos de cada sucursal (misma query key que useBranchModules → caché compartida)
  const moduleQueries = useQueries({
    queries: branches.map((b) => ({
      queryKey: branchModulesKeys.list(b.id),
      queryFn: () => getBranchModules(b.id),
      staleTime: 60_000,
    })),
  })
  // Solo sucursales con el módulo ORDERS activo se muestran en el selector
  const branchesWithOrdersModule = branches.filter(
    (_, i) => moduleQueries[i]?.data?.some((m) => m.moduleCode === "ORDERS" && m.isEnabled) ?? false
  )

  const branchId = showAllBranches
    ? ""
    : selectedBranchId && branchesWithOrdersModule.some((b) => b.id === selectedBranchId)
      ? selectedBranchId
      : (branchesWithOrdersModule[0]?.id ?? "")

  /** Cambia la sucursal activa seleccionada o selecciona todas las sucursales. */
  const handleBranchChange = (id: string | null) => {
    // null = "Todas las sucursales"
    const value = id ?? ALL_BRANCHES
    localStorage.setItem(ORDERS_BRANCH_STORAGE_KEY, value)
    setSelectedBranchId(value)
  }

  const { data: branchModules } = useBranchModules(branchId)
  const hasOrdersModule = showAllBranches
    ? branchesWithOrdersModule.length > 0
    : branchModules?.some((m) => m.moduleCode === "ORDERS" && m.isEnabled)

  // const { data: integrations } = useBranchIntegrations(branchId)

  // La configuración de Cluvi solo se expone si el módulo CLUVI está
  // habilitado para el tenant (licencia dada de baja en la consola de plataforma).
  const { data: tenantModules = [], isLoading: tenantModulesLoading } = useTenantModules()
  // const hasCluviModule = !tenantModulesLoading && tenantModules.some((m) => m.moduleCode === "CLUVI" && m.isEnabled)

  /** Estado de una integración en la sucursal seleccionada. */
  // const integrationState = (platform: string): "active" | "configured" | "none" => {
  //   if (!branchId) return "none"
  //   const row = integrations?.find((i) => i.platformCode === platform)
  //   if (!row) return "none"
  //   return row.isActive ? "active" : "configured"
  // }

  // Solo el turno actual (día operativo), completo. Las órdenes de días
  // anteriores no se muestran aquí: se resuelven en el cierre de su día.
  // enabled=!!branchId: no se pide sin sucursal mientras carga la lista; en
  // "todas" se pide sin branchId (cada sucursal con su propio turno).
  const { data: ordersData, isLoading } = useCurrentPeriodOrders(branchId, !!branchId || showAllBranches)
  const updateStatusMutation = useUpdateOrderStatus()
  const bulkStatusMutation = useBulkUpdateOrderStatus()
  const notifyRouteMutation = useNotifyOrderRoute()
  const { printCustomerReceipt, customerReceiptAutoPrintEnabled } = usePrintComanda()

  // ───── Asignación de domiciliarios (módulo DOMICILIOS) ─────
  // Licencia del tenant y sucursales con el módulo asignado (misma caché de
  // branchModulesKeys que usa el selector de sucursales).
  const hasDeliveryLicense =
    !tenantModulesLoading && tenantModules.some((m) => m.moduleCode === "DOMICILIOS" && m.isEnabled)
  const branchesWithDeliveryModule = useMemo(
    () =>
      new Set(
        branches
          .filter((_, i) => moduleQueries[i]?.data?.some((m) => m.moduleCode === "DOMICILIOS" && m.isEnabled) ?? false)
          .map((b) => b.id)
      ),
    [branches, moduleQueries]
  )
  /** Con el módulo WHATSAPP la ruta se envía al domiciliario al asignarle pedidos. */
  const hasWhatsApp =
    !tenantModulesLoading && tenantModules.some((m) => m.moduleCode === WHATSAPP_MODULE_CODE && m.isEnabled)

  /** Avisa el resultado del envío de la ruta por WhatsApp (silencioso si el módulo está apagado). */
  const showRouteNotification = (notification: RouteNotification | null | undefined) => {
    const toast = routeNotificationToast(notification)
    if (toast) notify[toast.tone](t(toast.key, toast.params))
  }

  const handleResendRoute = (order: OrderListItem) => {
    notifyRouteMutation.mutate(order.id, {
      onSuccess: showRouteNotification,
      onError: () => notify.error(t("route_failed")),
    })
  }

  /** Con DOMICILIOS habilitado el pedido exige domiciliario al pasar a En camino. */
  const orderNeedsCourier = (order: OrderListItem) => {
    const bid = order.branchId ?? branchId
    return Boolean(bid && branchesWithDeliveryModule.has(bid))
  }

  // Selección múltiple en la columna "Listo" (para asignar varios a la vez).
  const [selectedReadyIds, setSelectedReadyIds] = useState<Set<string>>(new Set())
  const [assignTargets, setAssignTargets] = useState<OrderListItem[]>([])
  // Pedido en camino que se suelta en "Entregado": registro de entrega con cobro.
  const [deliverTarget, setDeliverTarget] = useState<OrderListItem | null>(null)
  const { data: deliverSettings } = useBranchDeliverySettings(
    deliverTarget ? (deliverTarget.branchId ?? branchId) || null : null
  )

  const toggleSelect = (orderId: string) => {
    setSelectedReadyIds((prev) => {
      const next = new Set(prev)
      if (next.has(orderId)) next.delete(orderId)
      else next.add(orderId)
      return next
    })
  }

  // Memoizado para que los useMemo dependientes (filtros/conteos) no se
  // recalculen en cada render por una referencia nueva.
  const allOrders = useMemo(() => ordersData?.data ?? [], [ordersData])

  const filteredOrders = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    // Fragmento numérico para buscar por precio ("$22.000" o "22000" → "22000").
    const priceQuery = query.replace(/[^\d.]/g, "")

    return allOrders.filter((order) => {
      if (platformFilter !== "all" && order.platformCode !== platformFilter) return false
      if (!query) return true

      // Precio: total, subtotal y costo de envío (coincidencia parcial).
      if (priceQuery) {
        const prices = [order.total, order.subTotal, order.shippingCost]
        const priceMatches = prices.some(
          (price) => price != null && (String(price).includes(priceQuery) || price.toFixed(2).includes(priceQuery))
        )
        if (priceMatches) return true
      }

      // Casi todo lo demás: # de orden, plataforma, estado, sucursal, origen,
      // método de pago, dirección y fechas (ISO y dd/MM/yyyy).
      const searchableFields = [
        order.orderNumber,
        order.externalOrderId,
        order.id,
        order.platformCode,
        PLATFORM_SEARCH_LABELS[order.platformCode],
        order.origin,
        order.branchName,
        order.statusCode,
        order.statusName,
        order.paymentMethod,
        order.shippingStreet,
        order.shippingCity,
        order.createdAt,
        formatSearchDate(order.createdAt),
      ]
      return searchableFields.some((field) => field?.toLowerCase().includes(query))
    })
  }, [allOrders, platformFilter, searchQuery])

  // const cancelledOrdersCount = useMemo(
  //   () => filteredOrders.filter((o) => o.statusCode === "Cancelled").length,
  //   [filteredOrders]
  // )

  const kanbanStatusKeys = useMemo(
    () => (showCancelled ? ([...KANBAN_COLUMNS, "Cancelled"] as const) : KANBAN_COLUMNS),
    [showCancelled]
  )

  const ordersByStatus = kanbanStatusKeys.reduce(
    (acc, status) => {
      const orders = filteredOrders.filter((o) => o.statusCode === status)
      // Orden dentro de cada columna según el modal de filtros.
      acc[status] = orders.sort((a, b) =>
        sortOrder === "recent" ? b.createdAt.localeCompare(a.createdAt) : a.createdAt.localeCompare(b.createdAt)
      )
      return acc
    },
    {} as Record<string, OrderListItem[]>
  )

  // Pedidos seleccionados realmente visibles en "Listo" (la selección se limpia
  // sola cuando las tarjetas cambian de columna o se refresca el tablero).
  const selectedReadyOrders = useMemo(
    () => (ordersByStatus["Ready"] ?? []).filter((o) => selectedReadyIds.has(o.id)),
    [ordersByStatus, selectedReadyIds]
  )

  const platformCounts = useMemo(
    () => ({
      all: allOrders.length,
      CLUVI: allOrders.filter((o) => o.platformCode === "CLUVI").length,
      WOOCOMMERCE: allOrders.filter((o) => o.platformCode === "WOOCOMMERCE").length,
      POSCO: allOrders.filter((o) => o.platformCode === "POSCO").length,
    }),
    [allOrders]
  )

  const [stockWarning, setStockWarning] = useState<OrderStockItem[] | null>(null)
  const pendingConfirmRef = useRef<{ orderId: string; status: OrderStatus } | null>(null)

  const applyStatus = (orderId: string, newStatus: OrderStatus, deliveryUserId?: string | null) => {
    updateStatusMutation.mutate(
      { id: orderId, status: newStatus, deliveryUserId: deliveryUserId ?? null },
      {
        onSuccess: ({ courierNotification }) => {
          notify.success(
            t("status") +
              " → " +
              (ORDER_STATUS_CONFIG[newStatus] ? t(ORDER_STATUS_CONFIG[newStatus].labelKey) : newStatus)
          )
          // Al pasar a Entregado se avisa al domiciliario con el cuadre de su turno.
          const toast = routeNotificationToast(courierNotification, "notice")
          if (toast) notify[toast.tone](t(toast.key, toast.params))
          if (newStatus === "Ready" && customerReceiptAutoPrintEnabled) {
            void (async () => {
              try {
                const detail = await getOrderById(orderId)
                await printCustomerReceipt(detail, { autoOnly: true })
              } catch {
                // No interrumpir el flujo de estados si falla la obtención o impresión
              }
            })()
          }
        },
        onError: (error: unknown) => {
          const message = (error as { response?: { data?: { message?: string } } })?.response?.data?.message
          notify.error(message || t("status_update_failed"))
        },
      }
    )
  }

  /**
   * Al pasar la orden a "Confirmado" se consulta el inventario de la sucursal.
   * Si falta stock se muestra la advertencia y el usuario decide: nunca se
   * bloquea la orden, solo se avisa antes de enviar el cambio.
   * Con DOMICILIOS habilitado en la sucursal, pasar a "En camino" abre el
   * diálogo de asignación de domiciliario (requisito del backend).
   */
  const handleDragEnd = async (orderId: string, newStatus: OrderStatus) => {
    const order = allOrders.find((o) => o.id === orderId)
    // Arrastre dentro de la misma columna: no cambia nada.
    if (!order || order.statusCode === newStatus) return
    // Cancelar requiere seleccionar tipo de disposición (Restocked / Waste) y motivo individualizado
    if (newStatus === "Cancelled") {
      setCancellingOrder(order)
      return
    }
    if (newStatus === "Shipped") {
      if (orderNeedsCourier(order)) {
        setAssignTargets([order])
        return
      }
    }
    // Con domiciliario, la entrega registra el cobro del comprador en su turno:
    // se abre el mismo formulario de entrega del módulo de domicilios.
    if (newStatus === "Delivered" && order.statusCode === "Shipped" && orderNeedsCourier(order)) {
      setDeliverTarget(order)
      return
    }
    if (newStatus === "Confirmed") {
      try {
        const check = await checkOrderStock(orderId)
        if (check.hasShortage) {
          pendingConfirmRef.current = { orderId, status: newStatus }
          setStockWarning(check.items.filter((item) => !item.sufficient))
          return
        }
      } catch {
        // Sin verificación no se bloquea el movimiento.
      }
    }
    applyStatus(orderId, newStatus)
  }

  /** Confirma el cambio de estado a pesar de existir advertencia de inventario insuficiente. */
  const handleConfirmDespiteShortage = () => {
    const pending = pendingConfirmRef.current
    pendingConfirmRef.current = null
    setStockWarning(null)
    if (pending) applyStatus(pending.orderId, pending.status)
  }

  /**
   * Confirma la asignación del domiciliario elegido: un pedido pasa a "En camino"
   * con `deliveryUserId`; varios usan el cambio de estado múltiple y se resume el
   * resultado por pedido en un toast.
   */
  const handleAssignConfirm = (userId: string) => {
    if (assignTargets.length === 1) {
      const order = assignTargets[0]
      updateStatusMutation.mutate(
        { id: order.id, status: "Shipped", deliveryUserId: userId },
        {
          onSuccess: ({ routeNotification }) => {
            notify.success(t("status") + " → " + t(ORDER_STATUS_CONFIG.Shipped.labelKey))
            showRouteNotification(routeNotification)
            setAssignTargets([])
            setSelectedReadyIds((prev) => {
              const next = new Set(prev)
              next.delete(order.id)
              return next
            })
          },
          onError: (error: unknown) => {
            const message = (error as { response?: { data?: { message?: string } } })?.response?.data?.message
            notify.error(message || t("status_update_failed"))
          },
        }
      )
      return
    }
    bulkStatusMutation.mutate(
      { ids: assignTargets.map((o) => o.id), status: "Shipped", deliveryUserId: userId },
      {
        onSuccess: (result) => {
          const ok = result.results.filter((r) => r.success).length
          const failed = result.results.length - ok
          if (failed === 0) notify.success(t("assign_done"))
          else if (ok === 0) notify.error(t("assign_failed"))
          else notify.info(t("assign_partial", { ok, failed }))
          result.routeNotifications?.forEach(showRouteNotification)
          setAssignTargets([])
          setSelectedReadyIds(new Set())
        },
        onError: (error: unknown) => {
          const message = (error as { response?: { data?: { message?: string } } })?.response?.data?.message
          notify.error(message || t("assign_failed"))
        },
      }
    )
  }

  /** Abre el modal con el detalle completo de la orden seleccionada. */
  const handleViewDetail = (order: OrderListItem) => {
    setSelectedOrder(order)
    setDetailOpen(true)
  }

  /** Navega a la pestaña de integración de la sucursal en Sucursales. */
  // const goToIntegration = (tab: "cluvi" | "woocommerce") => {
  //   if (!branchId) return
  //   navigate(`/business/branches/${branchId}/config?tab=${tab}`)
  // }

  // min-h-0 (sin shrink-0): la única forma de que esta sección — y el
  // kanban debajo — se contraiga al alto disponible en vez de medir su
  // contenido. Header/filtros no llevan min-h-0: su min-height default
  // (auto) los protege de comprimirse.
  return (
    <section className="flex min-h-0 grow flex-col gap-3 overflow-hidden border-border/80 shadow-none">
      {/* Header */}
      <header className="flex flex-col gap-3 border-b border-border/70 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("orders")}</h1>
          <p className="text-muted-foreground">{t("orders_desc")}</p>
        </div>
        <div className="flex flex-wrap items-center justify-start gap-2 sm:justify-end">
          <BranchSelector
            options={[
              { id: null, name: t("all_branches") },
              ...branchesWithOrdersModule.map((b) => ({ id: b.id as string | null, name: b.name })),
            ]}
            selectedId={showAllBranches ? null : branchId || null}
            onSelect={handleBranchChange}
          />

          {/* <Button size="sm" onClick={() => setCreateOrderOpen(true)} disabled={!branchId}>
            <Plus className="mr-2 h-4 w-4" />
            {t("create_order")}
          </Button>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RefreshCw className="mr-2 h-4 w-4" />
            {t("refresh")}
          </Button>
          <Button variant="outline" size="sm" onClick={() => navigate("/business/orders/closing")}>
            <Lock className="mr-2 h-4 w-4" />
            {t("closing_entry")}
          </Button> */}
          {/*           
          {hasCluviModule && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => goToIntegration("cluvi")}
              disabled={!hasOrdersModule || showAllBranches}
              title={integrationTitle(integrationState("CLUVI"), t)}
            >
              <Truck className="mr-2 h-4 w-4" />
              Cluvi
              {!showAllBranches && <StatusDot state={integrationState("CLUVI")} />}
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => goToIntegration("woocommerce")}
            disabled={!hasOrdersModule || showAllBranches}
            title={integrationTitle(integrationState("WOOCOMMERCE"), t)}
          >
            <Store className="mr-2 h-4 w-4" />
            WooCommerce
            {!showAllBranches && <StatusDot state={integrationState("WOOCOMMERCE")} />}
          </Button> */}
        </div>
      </header>

      {/* Warning if ORDERS module not active */}
      {!hasOrdersModule && (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="flex items-center gap-3 py-3">
            <AlertTriangle className="h-5 w-5 text-amber-600" />
            <div>
              <p className="text-sm font-medium text-amber-800">{t("orders_module_warning_title")}</p>
              <p className="text-xs text-amber-700">{t("orders_module_warning_desc")}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filtros de plataforma + búsqueda + kanban/lista */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* Búsqueda en cliente (# de orden / dirección) */}
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("search_orders")}
              aria-label={t("search_orders")}
              className="h-9 w-96 bg-background/90 pl-8"
            />
          </div>

          {/* Modal de filtros (canceladas + orden) */}
          <Button
            variant="outline"
            className="relative"
            onClick={() => setFiltersOpen(true)}
            aria-label={t("filters")}
            title={t("filters")}
          >
            <SlidersHorizontal className="size-4" />
            {t("filters")}
            {showCancelled && (
              <span className="absolute -top-1 -right-1 size-2 rounded-full bg-primary" aria-hidden="true" />
            )}
          </Button>

          {/* Platform Filter Tabs: colapsables (solo la seleccionada + expandir) */}
          <ExpandableTabs
            value={platformFilter}
            onValueChange={(v) => setPlatformFilter(v as PlatformFilter)}
            expandLabel={t("expand_platform_filters")}
            collapseLabel={t("collapse_platform_filters")}
            options={[
              {
                value: "all",
                label: t("platform_all"),
                icon: <ShoppingCart className="h-3.5 w-3.5" />,
                badge: (
                  <Badge tone="neutral" className="ml-1 text-[10px]">
                    {platformCounts.all}
                  </Badge>
                ),
              },
              {
                value: "POSCO",
                label: t("platform_local"),
                badge: (
                  <Badge tone="neutral" className="ml-1 text-[10px]">
                    {platformCounts.POSCO}
                  </Badge>
                ),
              },
              {
                value: "CLUVI",
                label: "Cluvi",
                badge: (
                  <Badge tone="neutral" className="ml-1 text-[10px]">
                    {platformCounts.CLUVI}
                  </Badge>
                ),
              },
              {
                value: "WOOCOMMERCE",
                label: "WooCommerce",
                badge: (
                  <Badge tone="neutral" className="ml-1 text-[10px]">
                    {platformCounts.WOOCOMMERCE}
                  </Badge>
                ),
              },
            ]}
          />
        </div>

        {/* Botón para ver/ocultar órdenes canceladas */}
        {/* <Button
          variant={showCancelled ? "secondary" : "outline"}
          size="sm"
          onClick={() => setShowCancelled(!showCancelled)}
          className="gap-1.5"
        >
          <Ban className="size-3.5 text-destructive" />
          <span>{showCancelled ? t("hide_cancelled_orders") : t("show_cancelled_orders")}</span>
          <Badge tone="neutral" className="ml-0.5 text-[10px]">
            {cancelledOrdersCount}
          </Badge>
        </Button> */}

        <div className="flex items-center gap-2">
          <Button size="sm" onClick={() => setCreateOrderOpen(true)} disabled={!branchId}>
            <ShoppingCartIcon className="size-4" />
            {t("create_order")}
          </Button>

          <div className="flex items-center gap-2 rounded-xl border border-border/70 bg-background/90 p-1">
            <OrdersActionsMenu />

            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsMaximized(!isMaximized)}
              aria-label={isMaximized ? t("minimize_view") : t("maximize_view")}
              title={isMaximized ? t("minimize_view") : t("maximize_view")}
            >
              {isMaximized ? <Minimize2 /> : <Maximize2 />}
            </Button>
          </div>
        </div>
      </div>

      {/* Kanban Board (los encabezados con conteo viven en la columna, sin fila de títulos duplicada) */}
      {isLoading ? (
        <div className="flex justify-center py-16">
          <Spinner className="h-8 w-8" />
        </div>
      ) : (
        <OrdersKanban
          ordersByStatus={ordersByStatus}
          onDragEnd={handleDragEnd}
          onViewDetail={handleViewDetail}
          onCancelOrder={(order) => setCancellingOrder(order)}
          onResendRoute={hasWhatsApp ? handleResendRoute : undefined}
          showBranch={showAllBranches}
          showCancelled={showCancelled}
          selectableStatus={hasDeliveryLicense ? "Ready" : undefined}
          selectedIds={selectedReadyIds}
          onToggleSelect={toggleSelect}
        />
      )}

      {/* Barra de acciones de la selección múltiple en «Listo» (asignar domiciliario) */}
      <SelectionActionBar
        count={selectedReadyOrders.length}
        label={t("selection_label")}
        onClear={() => setSelectedReadyIds(new Set())}
        actions={[
          {
            label: t("assign_courier"),
            icon: Bike,
            variant: "default",
            onClick: () => setAssignTargets(selectedReadyOrders),
          },
        ]}
      />

      {/* Asignación de domiciliario: individual (arrastre a «En camino») o múltiple (selección) */}
      <AssignDeliveryUserDialog
        open={assignTargets.length > 0}
        onOpenChange={(open) => {
          if (!open) setAssignTargets([])
        }}
        orders={assignTargets.map((o) => ({ id: o.id, branchId: (o.branchId ?? branchId) || null }))}
        onConfirm={handleAssignConfirm}
        isPending={updateStatusMutation.isPending || bulkStatusMutation.isPending}
      />

      <DeliverOrderDialog
        open={Boolean(deliverTarget)}
        onOpenChange={(open) => !open && setDeliverTarget(null)}
        order={deliverTarget}
        advanceMode={deliverSettings?.advanceMode ?? ADVANCE_MODE.Advance}
      />

      <OrderDetailDialog
        open={detailOpen}
        onOpenChange={setDetailOpen}
        order={selectedOrder}
        onEdit={() => setEditOrderOpen(true)}
      />
      <CancelOrderDialog
        open={cancellingOrder !== null}
        onOpenChange={(open) => {
          if (!open) setCancellingOrder(null)
        }}
        order={cancellingOrder}
        onSuccess={() => {
          setCancellingOrder(null)
          setShowCancelled(true)
        }}
      />
      <EditOrderDialog open={editOrderOpen} onOpenChange={setEditOrderOpen} orderId={selectedOrder?.id ?? null} />

      {/* Modal de filtros (canceladas + orden) */}
      <OrdersFiltersDialog
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        showCancelled={showCancelled}
        onShowCancelledChange={setShowCancelled}
        sortOrder={sortOrder}
        onSortOrderChange={setSortOrder}
        onClear={() => {
          setShowCancelled(false)
          setSortOrder("recent")
        }}
      />

      {/* Advertencia de inventario insuficiente antes de confirmar la orden */}
      <AlertDialog
        open={stockWarning !== null}
        onOpenChange={(open) => {
          if (!open) {
            pendingConfirmRef.current = null
            setStockWarning(null)
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("stock_warning_title")}</AlertDialogTitle>
            <AlertDialogDescription>{t("stock_warning_desc")}</AlertDialogDescription>
          </AlertDialogHeader>
          <ul className="max-h-60 space-y-1 overflow-y-auto">
            {(stockWarning ?? []).map((item, index) => (
              <li
                key={item.itemId ?? index}
                className="flex items-center justify-between gap-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900"
              >
                <span className="min-w-0 truncate font-medium">{item.name}</span>
                <span className="shrink-0 font-mono tabular-nums">
                  {t("stock_warning_line", { requested: item.requested, available: item.available })}
                </span>
              </li>
            ))}
          </ul>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("stock_warning_cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmDespiteShortage}>{t("stock_warning_confirm")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Creación manual de órdenes (venta de caja / domicilio) */}
      <ManualOrderDialog open={createOrderOpen} onOpenChange={setCreateOrderOpen} branchId={branchId || null} />
    </section>
  )
}

// type IntegrationState = "active" | "configured" | "none"

/**
 * Círculo indicativo del estado de la integración en la sucursal seleccionada:
 * verde = activa · ámbar/naranja = configurada (inactiva) · rojo = no configurada.
 * Colores ya usados en la app (emerald/amber/red de las wizards de integración).
 */
// function StatusDot({ state }: { state: IntegrationState }) {
//   return (
//     <span
//       aria-hidden
//       className={`ml-1.5 inline-block size-2.5 shrink-0 rounded-full ${
//         state === "active" ? "bg-emerald-500" : state === "configured" ? "bg-amber-500" : "bg-red-500"
//       }`}
//     />
//   )
// }

// function integrationTitle(state: IntegrationState, t: ReturnType<typeof useTranslation>["t"]): string {
//   return state === "active" ? t("active") : state === "configured" ? t("int_configured") : t("int_none")
// }
