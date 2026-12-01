export type AppLocale = "es" | "en"

const STORAGE_KEY = "pos-manager-storage"

/**
 * Idioma guardado por el selector de la barra superior (zustand persist).
 * i18n arrancaba siempre en español, así que al recargar la pantalla mostraba
 * «English» en el selector pero los textos seguían en español (EC-184).
 */
export function readPersistedLocale(storage?: Pick<Storage, "getItem">): AppLocale {
  try {
    const raw = (storage ?? window.localStorage).getItem(STORAGE_KEY)
    const locale = raw ? JSON.parse(raw)?.state?.locale : null
    return locale === "en" ? "en" : "es"
  } catch {
    return "es"
  }
}
