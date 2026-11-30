import { useState, useEffect } from "react"
import { Outlet, useLocation } from "react-router-dom"

import { Navbar } from "@/components/layout/navbar"
import { Sidebar } from "@/components/layout/sidebar"
import { useAppStore } from "@/store/app-store"
import { cn } from "@/lib/utils"
import { useAuth } from "@/features/auth/hooks/use-auth"
import { ChangePasswordDialog } from "@/features/auth/components/change-password-dialog"
import { useNewOrderNotifications } from "@/features/business/orders/hooks/use-new-order-notifications"
import { AiChatWidget } from "@/features/business/ai-chat/components/ai-chat-widget"
import { useAiAssistantVisible } from "@/features/business/ai-chat/hooks/use-ai-assistant-visible"

export function AppLayout() {
  const { session } = useAuth()
  const [passwordChanged, setPasswordChanged] = useState(false)
  const [isCollapsed, setIsCollapsed] = useState(false)
  const { pathname } = useLocation()

  // Modo maximizado (estilo Jira): lo controla la página activa y se
  // restablece automáticamente al navegar a otra ruta.
  const isMaximized = useAppStore((s) => s.isMaximized)
  const setIsMaximized = useAppStore((s) => s.setIsMaximized)

  useEffect(() => {
    setIsMaximized(false)
  }, [pathname, setIsMaximized])

  // Notificaciones en tiempo real de órdenes nuevas (solo sesiones de tenant:
  // la sesión de plataforma no tiene tenantId). Sonido + toast + escritorio.
  useNewOrderNotifications(Boolean(session?.tenantId))

  const assistantVisible = useAiAssistantVisible()

  const mustChangePassword = session?.forcePasswordChange === true && !passwordChanged

  return (
    <div className="relative h-svh overflow-hidden bg-background text-foreground">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-x-0 top-0 h-72 bg-[radial-gradient(circle_at_top,rgba(41,161,255,0.18),transparent_40%)] dark:bg-[radial-gradient(circle_at_top,rgba(41,161,255,0.22),transparent_36%)]" />
        <div className="absolute right-0 bottom-0 h-80 w-80 bg-[radial-gradient(circle,rgba(41,161,255,0.12),transparent_55%)] dark:bg-[radial-gradient(circle,rgba(41,161,255,0.16),transparent_55%)]" />
      </div>

      <div className="relative flex h-full">
        {/* Sidebar: colapsa suavemente a ancho 0 en modo maximizado */}
        <Sidebar isCollapsed={isCollapsed} />

        <section className="flex h-full min-w-0 flex-1 flex-col overflow-hidden">
          {/* Navbar: colapsa suavemente a altura 0 (grid-rows 1fr → 0fr) */}
          <div
            className={cn(
              "grid overflow-hidden transition-all duration-300 ease-out",
              isMaximized ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100"
            )}
          >
            <div className="overflow-hidden">
              <Navbar isCollapsed={isCollapsed} onToggleCollapse={() => setIsCollapsed(!isCollapsed)} />
            </div>
          </div>

          {/* El padding vive en el scroller (no en el wrapper) para que el
              espacio inferior exista también al final del scroll en páginas
              más altas que el viewport. */}
          <div
            className={cn(
              "min-h-0 flex-1 overflow-y-auto",
              isMaximized ? "p-6" : "p-3 sm:p-4 lg:p-5",
              // Reserva el espacio del botón flotante del asistente (top a
              // 76px del borde): nada queda debajo de él. Los prefijos sm:/lg:
              // son necesarios: sin ellos los sm:p-4/lg:p-5 de arriba ganan.
              assistantVisible && "pb-24 sm:pb-24 lg:pb-24"
            )}
          >
            <div
              className={cn(
                // flex + h-full: el outlet ocupa exactamente el alto visible
                // (sin alturas mágicas de 100vh en cada página). La altura
                // definitiva hace que grow/h-full de las páginas (kanban)
                // resuelvan de verdad; si una página crece más, su contenido
                // se desborda visible y el scroll lo hace este contenedor.
                "flex h-full w-full flex-col transition-all duration-300 ease-out",
                isMaximized && "animate-in duration-300 fade-in-0 zoom-in-95"
              )}
            >
              <Outlet />
            </div>
          </div>
        </section>
      </div>

      <ChangePasswordDialog open={mustChangePassword} onPasswordChanged={() => setPasswordChanged(true)} />
      <AiChatWidget />
    </div>
  )
}
