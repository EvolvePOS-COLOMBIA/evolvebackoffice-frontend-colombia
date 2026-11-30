import type { PlatformLoginFormValues, TenantLoginFormValues } from "@/features/auth/types"

export interface LoginDefaults {
  business: TenantLoginFormValues
  platform: PlatformLoginFormValues
}

const EMPTY_LOGIN_DEFAULTS: LoginDefaults = {
  business: { tenantPublicId: "", email: "", password: "" },
  platform: { email: "", password: "" },
}

/**
 * Credenciales de desarrollo precargadas en el formulario de login (solo en `bun run dev`).
 * Los valores viven dentro de la rama `import.meta.env.DEV`: el build de producción la reemplaza por `false`
 * y los elimina del bundle, así que ya no aparecen en el login público (EC-34 / EC-176).
 */
const DEV_LOGIN_DEFAULTS: LoginDefaults | null = import.meta.env.DEV
  ? {
      business: {
        tenantPublicId: "joaquin-4bb4e4d0",
        email: "joaquin@URSPOS.COM",
        password: "Guar123!",
      },
      platform: {
        email: "giovany@urspos.com",
        password: "Guar123!",
      },
    }
  : null

/** Valores iniciales del login: los de desarrollo en dev; vacíos en cualquier otro entorno. */
export function resolveLoginDefaults(dev: LoginDefaults | null = DEV_LOGIN_DEFAULTS): LoginDefaults {
  return dev ?? EMPTY_LOGIN_DEFAULTS
}
