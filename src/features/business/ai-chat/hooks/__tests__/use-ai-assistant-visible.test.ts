import { describe, expect, it } from "vitest"

import { isAssistantVisible } from "../use-ai-assistant-visible"

const base = {
  isBusinessAdmin: true,
  hasTenantSession: true,
  isLoading: false,
  pathname: "/business/items/catalog",
  isPlatformAdmin: false,
  modules: [{ moduleCode: "IA", isEnabled: true }],
}

describe("isAssistantVisible", () => {
  it("is visible when the tenant has the IA module enabled", () => {
    expect(isAssistantVisible(base)).toBe(true)
  })

  it("is hidden for non business admins", () => {
    expect(isAssistantVisible({ ...base, isBusinessAdmin: false })).toBe(false)
  })

  it("is hidden without a tenant session", () => {
    expect(isAssistantVisible({ ...base, hasTenantSession: false })).toBe(false)
  })

  it("is hidden while modules load", () => {
    expect(isAssistantVisible({ ...base, isLoading: true })).toBe(false)
  })

  it("is hidden on the dedicated chat page", () => {
    expect(isAssistantVisible({ ...base, pathname: "/business/ai-chat" })).toBe(false)
  })

  it("is hidden when the IA module is missing", () => {
    expect(isAssistantVisible({ ...base, modules: [{ moduleCode: "ORDERS", isEnabled: true }] })).toBe(false)
    expect(isAssistantVisible({ ...base, modules: undefined })).toBe(false)
  })

  it("is hidden when the IA module is disabled", () => {
    expect(isAssistantVisible({ ...base, modules: [{ moduleCode: "IA", isEnabled: false }] })).toBe(false)
  })

  it("is visible for platform admins without the module", () => {
    expect(isAssistantVisible({ ...base, isPlatformAdmin: true, modules: [] })).toBe(true)
  })
})
