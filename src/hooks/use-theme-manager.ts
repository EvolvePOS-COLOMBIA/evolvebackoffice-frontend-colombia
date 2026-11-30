import { useEffect } from "react"
import { useAppStore } from "@/store/app-store"
import { isThemeShortcut } from "./theme-shortcut"

export function useThemeManager() {
  const theme = useAppStore((state) => state.theme)
  const setTheme = useAppStore((state) => state.setTheme)

  // Cambia las clases en el HTML según el tema seleccionado
  useEffect(() => {
    const root = window.document.documentElement

    const resolvedTheme =
      theme === "system" ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : theme

    root.classList.remove("light", "dark")
    root.classList.add(resolvedTheme)
  }, [theme])

  // Atajo de teclado con la tecla 'd'. Solo en desarrollo: en producción no se registra (EC-209).
  useEffect(() => {
    if (!import.meta.env.DEV) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isThemeShortcut(event)) return

      const isCurrentlyDark = window.document.documentElement.classList.contains("dark")
      setTheme(isCurrentlyDark ? "light" : "dark")
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [setTheme])
}
