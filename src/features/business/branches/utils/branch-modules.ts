import { isBranchScopedModule } from "@/utils/module-scope"

import type { BranchModuleResponseDto, TenantModuleResponseDto } from "../types/modules"

/**
 * Módulos del tenant que se pueden asignar a una sucursal: habilitados y de
 * alcance por sucursal. Los globales (CREDITO, IA, FIDELIZACION) ya aplican a
 * todo el negocio y el backend rechaza asignarlos.
 */
export function getAssignableTenantModules(tenantModules: TenantModuleResponseDto[]): TenantModuleResponseDto[] {
  return tenantModules.filter((tm) => tm.isEnabled && isBranchScopedModule(tm.moduleCode, tm.isBranchScoped))
}

/** Asignaciones de la sucursal que corresponden a módulos por sucursal. */
export function getBranchScopedAssignments(branchModules: BranchModuleResponseDto[]): BranchModuleResponseDto[] {
  return branchModules.filter((bm) => isBranchScopedModule(bm.moduleCode))
}

/**
 * PublicIds de los TenantModule ya asignados a la sucursal. Cruza por
 * `tenantModulePublicId`; con APIs anteriores (sin ese campo) cae al código.
 */
export function isTenantModuleAssigned(tm: TenantModuleResponseDto, branchModules: BranchModuleResponseDto[]): boolean {
  return branchModules.some((bm) =>
    bm.tenantModulePublicId ? bm.tenantModulePublicId === tm.id : bm.moduleCode === tm.moduleCode
  )
}

/**
 * Dependencias entre módulos. El backend no las expone, así que se fijan aquí:
 * un módulo dependiente solo funciona en sucursales que ya tienen su módulo base.
 */
export const MODULE_DEPENDENCIES: Record<string, string[]> = {
  DOMICILIOS: ["ORDERS"],
  CLUVI: ["ORDERS"],
  WOOCOMMERCE: ["ORDERS"],
}

/** Por qué no se puede cambiar un módulo en la sucursal por una dependencia. */
export type ModuleDependencyLock =
  /** Falta asignar `moduleCodes` (módulos base) para poder activarlo. */
  | { kind: "requires"; moduleCodes: string[] }
  /** No se puede quitar mientras `moduleCodes` (dependientes) estén asignados. */
  | { kind: "required-by"; moduleCodes: string[] }

/**
 * Bloqueo de un módulo según los módulos ya asignados a la sucursal (`assignedCodes`).
 * Un dependiente ya asignado sí se puede quitar aunque falte su base (estado heredado).
 */
export function getModuleDependencyLock(
  moduleCode: string | null,
  assignedCodes: readonly string[]
): ModuleDependencyLock | null {
  if (!moduleCode) return null

  if (!assignedCodes.includes(moduleCode)) {
    const missing = (MODULE_DEPENDENCIES[moduleCode] ?? []).filter((base) => !assignedCodes.includes(base))
    if (missing.length > 0) return { kind: "requires", moduleCodes: missing }
  }

  const dependents = Object.keys(MODULE_DEPENDENCIES).filter(
    (dependent) => MODULE_DEPENDENCIES[dependent].includes(moduleCode) && assignedCodes.includes(dependent)
  )
  return dependents.length > 0 ? { kind: "required-by", moduleCodes: dependents } : null
}
