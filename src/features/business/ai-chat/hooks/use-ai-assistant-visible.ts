import { useLocation } from "react-router-dom"

import { useAuth } from "@/features/auth/hooks/use-auth"
import { useTenantModules } from "@/features/business/branches/hooks/use-branch-modules"

export const AI_CHAT_PATH = "/business/ai-chat"

interface AssistantVisibilityInput {
  isBusinessAdmin: boolean
  hasTenantSession: boolean
  isLoading: boolean
  pathname: string
  isPlatformAdmin: boolean
  modules: ReadonlyArray<{ moduleCode?: string | null; isEnabled?: boolean }> | undefined
}

/** Regla pura: ¿se muestra el botón flotante del asistente de IA? */
export function isAssistantVisible({
  isBusinessAdmin,
  hasTenantSession,
  isLoading,
  pathname,
  isPlatformAdmin,
  modules,
}: AssistantVisibilityInput): boolean {
  if (!isBusinessAdmin || !hasTenantSession) return false
  if (isLoading) return false
  if (pathname === AI_CHAT_PATH) return false
  return isPlatformAdmin || (modules ?? []).some((m) => m.moduleCode === "IA" && m.isEnabled)
}

/** Comparte la query de módulos del tenant (sin requests extra). */
export function useAiAssistantVisible(): boolean {
  const { isBusinessAdmin, isPlatformAdmin, session } = useAuth()
  const { pathname } = useLocation()
  const hasTenantSession = Boolean(session?.tenantId)
  const { data, isLoading } = useTenantModules(isBusinessAdmin && hasTenantSession)

  return isAssistantVisible({
    isBusinessAdmin,
    hasTenantSession,
    isLoading,
    pathname,
    isPlatformAdmin,
    modules: data,
  })
}
