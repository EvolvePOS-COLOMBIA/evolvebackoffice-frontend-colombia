const EDITABLE_TAGS = new Set(["INPUT", "TEXTAREA", "SELECT"])

type ShortcutEvent = Pick<KeyboardEvent, "key" | "ctrlKey" | "metaKey" | "altKey" | "repeat" | "defaultPrevented"> & {
  target: EventTarget | null
}

function isEditableTarget(target: EventTarget | null): boolean {
  const element = target as HTMLElement | null
  if (!element || typeof element.tagName !== "string") return false
  if (EDITABLE_TAGS.has(element.tagName)) return true
  return element.isContentEditable === true || element.getAttribute?.("role") === "textbox"
}

/**
 * Atajo de teclado del tema: la tecla "d" sola. No se activa con modificadores (Ctrl+D, Cmd+D…), con la
 * tecla mantenida, si otro manejador ya lo consumió ni mientras se escribe en un campo editable.
 */
export function isThemeShortcut(event: ShortcutEvent): boolean {
  if (event.key.toLowerCase() !== "d") return false
  if (event.ctrlKey || event.metaKey || event.altKey || event.repeat || event.defaultPrevented) return false
  return !isEditableTarget(event.target)
}
