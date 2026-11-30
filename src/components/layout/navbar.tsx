import { Globe, Menu, MoonStar, PanelLeftClose, PanelLeftOpen, SunMedium } from "lucide-react"
import { useState } from "react"

import { SidebarContent } from "@/components/layout/sidebar"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { useAppStore } from "@/store/app-store"
import i18n from "@/i18n"
import { useTranslation } from "@/i18n/use-i18n"

interface NavbarProps {
  isCollapsed: boolean
  onToggleCollapse: () => void
}

export function Navbar({ isCollapsed, onToggleCollapse }: NavbarProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const { t } = useTranslation()

  const theme = useAppStore((s) => s.theme)
  const setTheme = useAppStore((s) => s.setTheme)
  const locale = useAppStore((s) => s.locale)
  const setLocale = useAppStore((s) => s.setLocale)

  const resolvedTheme =
    theme === "system" ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : theme

  const handleLocaleChange = (value: string) => {
    const newLocale = value as "es" | "en"
    setLocale(newLocale)
    i18n.changeLanguage(newLocale)
  }

  return (
    <Card className="sticky top-0 z-20 rounded-none border-x-0 border-t-0 bg-sidebar shadow-none backdrop-blur-xl">
      <div className="flex justify-between gap-4 px-4 py-2 sm:px-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          {/* Botón para pantallas móviles (Sheet) */}
          <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="mt-0.5 lg:hidden" aria-label="Open navigation menu">
                <Menu className="size-4" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="p-0 lg:hidden">
              <SheetHeader className="sr-only">
                <SheetTitle>{t("navigation")}</SheetTitle>
                <SheetDescription>{t("backoffice_colombia")}</SheetDescription>
              </SheetHeader>
              <SidebarContent isMobile onNavigate={() => setIsMobileMenuOpen(false)} />
            </SheetContent>
          </Sheet>

          {/* Botón exclusivo de escritorio para colapsar/expandir el Sidebar */}
          <Button
            variant="outline"
            size="icon"
            className="mt-0.5 hidden bg-background/55 text-muted-foreground hover:text-foreground lg:flex"
            onClick={onToggleCollapse}
            aria-label="Toggle Sidebar"
          >
            {isCollapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2 overflow-x-auto">
          <Select value={locale} onValueChange={handleLocaleChange}>
            <SelectTrigger className="w-max bg-background/55">
              <Globe className="mr-1 size-4" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="es">Español</SelectItem>
              <SelectItem value="en">English</SelectItem>
            </SelectContent>
          </Select>

          {/* Muestra el tema ACTUAL (icono y texto); el tooltip dice a cuál cambia el clic (EC-211). */}
          <Button
            variant="outline"
            className="justify-start bg-background/55"
            title={resolvedTheme === "dark" ? t("theme_switch_to_light") : t("theme_switch_to_dark")}
            onClick={() => {
              setTheme(resolvedTheme === "dark" ? "light" : "dark")
            }}
          >
            {resolvedTheme === "dark" ? <MoonStar className="size-4" /> : <SunMedium className="size-4" />}
            {resolvedTheme === "dark" ? t("dark") : t("light")}
          </Button>
        </div>
      </div>
    </Card>
  )
}
