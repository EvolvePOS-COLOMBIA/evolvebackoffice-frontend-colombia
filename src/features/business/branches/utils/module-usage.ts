import { isBranchScopedModule } from "@/utils/module-scope"

import type { LicenseState, ModuleUsage, ModuleUsageMap, TenantModuleResponseDto } from "../types/modules"

/** Clave del uso de un módulo: public id del tenant module; si falta, el código. */
export function moduleUsageKey(module: { id?: string | null; moduleCode?: string | null }): string {
  return module.id || module.moduleCode || ""
}

function consumesLicense(module: TenantModuleResponseDto): boolean {
  return isBranchScopedModule(module.moduleCode, module.isBranchScoped)
}

/**
 * Uso leído de /api/tenant-modules (`assignedBranches` con nombres o `assignedCount`).
 * Un módulo por sucursal sin ninguno de los dos campos cuenta como sin uso.
 */
export function usageFromTenantModules(tenantModules: TenantModuleResponseDto[]): ModuleUsageMap {
  const result: ModuleUsageMap = {}
  for (const module of tenantModules.filter(consumesLicense)) {
    const assignedBranches = (module.assignedBranches ?? []).map((branch) => ({
      branchPublicId: branch.branchPublicId ?? branch.id ?? "",
      branchName: branch.branchName ?? branch.name ?? "",
    }))
    const used = module.assignedBranches ? assignedBranches.length : (module.assignedCount ?? 0)
    result[moduleUsageKey(module)] = { quantity: module.quantity, used, assignedBranches }
  }
  return result
}

/** Estado de licencias de un módulo para la sucursal actual. Sin datos de uso no se bloquea nada. */
export function licenseState(usage: ModuleUsage | undefined, currentBranchHasIt: boolean): LicenseState {
  if (!usage) {
    return { used: 0, total: null, free: null, unlimited: true, exhausted: false, canEnable: true }
  }
  const unlimited = usage.quantity === null || usage.quantity <= 0
  const total = unlimited ? null : usage.quantity
  const free = total === null ? null : Math.max(0, total - usage.used)
  const exhausted = free === 0
  return {
    used: usage.used,
    total,
    free,
    unlimited,
    exhausted,
    canEnable: currentBranchHasIt || !exhausted,
  }
}
