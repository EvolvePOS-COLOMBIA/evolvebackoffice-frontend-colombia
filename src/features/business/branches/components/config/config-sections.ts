import { Bike, Clock, Info, Monitor, Puzzle, Store, Truck, type LucideIcon } from "lucide-react"

export type ConfigSectionId = "info" | "schedule" | "modules" | "delivery" | "terminals" | "woocommerce" | "cluvi"
export type ConfigGroupId = "general" | "operation" | "integrations"

export interface ConfigSectionDef {
  id: ConfigSectionId
  group: ConfigGroupId
  icon: LucideIcon
  /** Offered only while the branch has this module assigned and enabled. */
  requiresModule?: string
}

export const CONFIG_GROUPS: ConfigGroupId[] = ["general", "operation", "integrations"]

/**
 * Registry of the branch settings. A new setting is one more entry here plus its section component:
 * the navigation, the deep link (`?tab=`) and the group headings pick it up from this list.
 */
export const CONFIG_SECTIONS: ConfigSectionDef[] = [
  { id: "info", group: "general", icon: Info },
  { id: "schedule", group: "general", icon: Clock },
  { id: "modules", group: "operation", icon: Puzzle },
  { id: "delivery", group: "operation", icon: Bike, requiresModule: "DOMICILIOS" },
  { id: "terminals", group: "operation", icon: Monitor },
  { id: "woocommerce", group: "integrations", icon: Store, requiresModule: "WOOCOMMERCE" },
  { id: "cluvi", group: "integrations", icon: Truck, requiresModule: "CLUVI" },
]

/** Deep links from before the redesign. */
const LEGACY_SECTIONS: Record<string, ConfigSectionId> = { serials: "terminals" }

export function parseConfigSection(param: string | null): ConfigSectionId {
  if (!param) return "info"
  if (param in LEGACY_SECTIONS) return LEGACY_SECTIONS[param]
  return CONFIG_SECTIONS.some((section) => section.id === param) ? (param as ConfigSectionId) : "info"
}

/**
 * Sections offered for a branch. `assignedModuleCodes` are the enabled modules of the branch;
 * `null` means they are still loading, so every section is kept (a deep link does not flash to "info").
 */
export function sectionsForBranch(assignedModuleCodes: readonly string[] | null): ConfigSectionDef[] {
  if (assignedModuleCodes === null) return CONFIG_SECTIONS
  return CONFIG_SECTIONS.filter(
    (section) => !section.requiresModule || assignedModuleCodes.includes(section.requiresModule)
  )
}
