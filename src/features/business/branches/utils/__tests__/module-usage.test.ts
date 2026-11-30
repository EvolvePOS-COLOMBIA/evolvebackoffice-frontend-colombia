import { describe, expect, it } from "vitest"

import type { ModuleUsage, TenantModuleResponseDto } from "../../types/modules"
import { licenseState, moduleUsageKey, usageFromTenantModules } from "../module-usage"

function tm(code: string, overrides: Partial<TenantModuleResponseDto> = {}): TenantModuleResponseDto {
  return {
    id: `tm-${code}`,
    moduleId: `m-${code}`,
    moduleCode: code,
    moduleName: code,
    moduleDescription: null,
    isEnabled: true,
    quantity: 3,
    isBranchScoped: true,
    ...overrides,
  }
}

describe("moduleUsageKey", () => {
  it("prefers the public id and falls back to the code", () => {
    expect(moduleUsageKey({ id: "abc", moduleCode: "MESAS" })).toBe("abc")
    expect(moduleUsageKey({ id: "", moduleCode: "MESAS" })).toBe("MESAS")
  })
})

describe("usageFromTenantModules", () => {
  it("uses assignedBranches when the backend sends it", () => {
    const usage = usageFromTenantModules([
      tm("MESAS", { assignedBranches: [{ branchPublicId: "a", branchName: "Norte" }] }),
    ])
    expect(usage["tm-MESAS"].used).toBe(1)
    expect(usage["tm-MESAS"].assignedBranches).toEqual([{ branchPublicId: "a", branchName: "Norte" }])
  })

  it("uses assignedCount when only the count is sent", () => {
    const usage = usageFromTenantModules([tm("MESAS", { assignedCount: 2 })])
    expect(usage["tm-MESAS"].used).toBe(2)
    expect(usage["tm-MESAS"].assignedBranches).toEqual([])
  })

  it("counts zero usage when a branch-scoped module carries neither field", () => {
    const usage = usageFromTenantModules([tm("MESAS")])
    expect(usage["tm-MESAS"]).toEqual({ quantity: 3, used: 0, assignedBranches: [] })
  })

  it("ignores global modules when deciding", () => {
    const usage = usageFromTenantModules([tm("IA", { isBranchScoped: false }), tm("MESAS", { assignedCount: 0 })])
    expect(Object.keys(usage)).toEqual(["tm-MESAS"])
  })
})

describe("licenseState", () => {
  const usage = (quantity: number | null, used: number): ModuleUsage => ({
    quantity,
    used,
    assignedBranches: [],
  })

  it("reports free licenses", () => {
    expect(licenseState(usage(3, 1), false)).toEqual({
      used: 1,
      total: 3,
      free: 2,
      unlimited: false,
      exhausted: false,
      canEnable: true,
    })
  })

  it("blocks enabling when exhausted and the branch does not have it", () => {
    const state = licenseState(usage(2, 2), false)
    expect(state.exhausted).toBe(true)
    expect(state.free).toBe(0)
    expect(state.canEnable).toBe(false)
  })

  it("lets a branch that already has it turn it off", () => {
    expect(licenseState(usage(2, 2), true).canEnable).toBe(true)
  })

  it("treats null or non-positive quantity as unlimited", () => {
    for (const q of [null, 0, -1]) {
      const state = licenseState(usage(q, 5), false)
      expect(state.unlimited).toBe(true)
      expect(state.total).toBeNull()
      expect(state.free).toBeNull()
      expect(state.exhausted).toBe(false)
      expect(state.canEnable).toBe(true)
    }
  })

  it("never reports negative free licenses", () => {
    expect(licenseState(usage(1, 3), false).free).toBe(0)
  })

  it("does not block when usage is unknown", () => {
    expect(licenseState(undefined, false).canEnable).toBe(true)
  })
})
