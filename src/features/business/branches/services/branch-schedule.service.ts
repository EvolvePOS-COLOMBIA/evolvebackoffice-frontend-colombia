import { api } from "@/config/axios-client"
import {
  parseScheduleResponse,
  type ScheduleResponse,
  type WeekDay,
  type WeekSchedule,
} from "@/features/business/branches/utils/schedule"

export type { WeekDay, WeekSchedule }

/** Weekly schedule of a branch (`{ timeZoneId, days[7] }`). It defines the window of the orders closing. */
export async function getBranchSchedule(branchId: string): Promise<WeekSchedule> {
  const { data } = await api.get<ScheduleResponse>(`/api/branches/${branchId}/schedule`)
  return parseScheduleResponse(data)
}

export async function updateBranchSchedule(branchId: string, days: WeekDay[]): Promise<WeekSchedule> {
  const { data } = await api.put<ScheduleResponse | undefined>(`/api/branches/${branchId}/schedule`, { days })
  return data ? parseScheduleResponse(data) : { days }
}
