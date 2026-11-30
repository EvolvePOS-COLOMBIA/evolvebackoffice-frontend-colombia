import { useState } from "react"
import { Sparkles } from "lucide-react"

import { Sheet, SheetContent, SheetHeader } from "@/components/ui/sheet"
// DialogTitle/DialogDescription son los primitivos de Radix: los SheetTitle/
// SheetDescription son divs simples y NO satisfacen la verificación de
// accesibilidad de Radix (consola: "DialogContent requires a DialogTitle").
import { DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { useTranslation } from "@/i18n/use-i18n"
import { useAiAssistantVisible } from "../hooks/use-ai-assistant-visible"
import { ChatPanel } from "./chat-panel"

/**
 * Widget flotante del asistente de IA (área business). Solo se muestra si el
 * tenant tiene el módulo "IA" habilitado y no está en la página dedicada del
 * chat (/business/ai-chat).
 */
export function AiChatWidget() {
  const { t } = useTranslation("business-ai-chat")
  const visible = useAiAssistantVisible()
  const [open, setOpen] = useState(false)

  if (!visible) return null

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t("open_assistant")}
        title={t("open_assistant")}
        className="fixed right-5 bottom-5 z-40 flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xl transition-transform hover:scale-105"
      >
        <Sparkles className="size-6" />
      </button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="right"
          className="w-[min(96vw,460px)] p-0 data-[state=open]:slide-in-from-right sm:max-w-none"
        >
          <SheetHeader className="border-b border-border/70 pr-14 pb-4">
            <DialogTitle className="flex items-center gap-2 text-lg font-semibold text-foreground">
              <Sparkles className="size-4 text-primary" />
              {t("title")}
            </DialogTitle>
            <DialogDescription className="sr-only">{t("welcome_desc")}</DialogDescription>
          </SheetHeader>
          <div className="min-h-0 flex-1">
            <ChatPanel variant="sheet" />
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}
