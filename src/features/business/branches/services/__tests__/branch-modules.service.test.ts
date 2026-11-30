import { beforeEach, describe, expect, it, vi } from "vitest"

import { api } from "@/config/axios-client"
import { getModuleUsage } from "@/features/business/branches/services/branch-modules.service"

vi.mock("@/config/axios-client", () => ({
  api: { get: vi.fn(), post: vi.fn(), delete: vi.fn() },
}))

const get = vi.mocked(api.get)

const tenantModule = (overrides: Record<string, unknown> = {}) => ({
  id: "tm-1",
  moduleId: "m-1",
  moduleCode: "MESAS",
  moduleName: "Mesas",
  moduleDescription: null,
  isEnabled: true,
  quantity: 2,
  isBranchScoped: true,
  ...overrides,
})

describe("getModuleUsage", () => {
  beforeEach(() => get.mockReset())

  it("reads the usage from /api/tenant-modules only", async () => {
    get.mockResolvedValueOnce({
      data: [tenantModule({ assignedCount: 1, assignedBranches: [{ branchPublicId: "a", branchName: "Sede a" }] })],
    })

    const usage = await getModuleUsage()

    expect(usage["tm-1"]).toEqual({
      quantity: 2,
      used: 1,
      assignedBranches: [{ branchPublicId: "a", branchName: "Sede a" }],
    })
    expect(get).toHaveBeenCalledTimes(1)
    expect(get).toHaveBeenCalledWith("/api/tenant-modules")
  })

  it("does not query branches when a module has no usage fields", async () => {
    get.mockResolvedValueOnce({ data: [tenantModule()] })

    const usage = await getModuleUsage()

    expect(usage["tm-1"].used).toBe(0)
    expect(get).toHaveBeenCalledTimes(1)
  })
})
