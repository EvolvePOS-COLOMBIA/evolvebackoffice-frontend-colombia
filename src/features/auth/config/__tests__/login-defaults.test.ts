import { describe, expect, it } from "vitest"

import { resolveLoginDefaults, type LoginDefaults } from "../login-defaults"

const dev: LoginDefaults = {
  business: { tenantPublicId: "tenant-dev", email: "dev@example.com", password: "dev-pass" },
  platform: { email: "platform@example.com", password: "platform-pass" },
}

describe("resolveLoginDefaults", () => {
  it("returns empty fields when there are no development defaults (any non-dev build)", () => {
    const defaults = resolveLoginDefaults(null)
    expect(defaults.business).toEqual({ tenantPublicId: "", email: "", password: "" })
    expect(defaults.platform).toEqual({ email: "", password: "" })
  })

  it("returns the development defaults when they are provided", () => {
    expect(resolveLoginDefaults(dev)).toBe(dev)
  })
})
