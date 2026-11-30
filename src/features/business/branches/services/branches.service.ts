import { api } from "@/config/axios-client"
import type {
  BranchResponseDto,
  CreateBranchDto,
  PagedBranchesResponse,
  UpdateBranchDto,
} from "@/features/business/branches/types/api"
import type { Branch, PagedBranches } from "@/features/business/branches/types"

export interface BranchListOptions {
  searchField?: string
  searchValue?: string
}

// El adaptador es la frontera entre los DTO del Swagger y el modelo que usa la UI.
function mapBranchResponseToBranch(dto: BranchResponseDto): Branch {
  return {
    id: dto.id,
    name: dto.name ?? "",
    identification: dto.identification ?? "",
    address: dto.address ?? "",
    phone: dto.phone ?? "",
    email: dto.email ?? "",
    isActive: dto.isActive,
    adminUserId: dto.adminUserPublicId,
    adminUserName: dto.adminUserName ?? "",
    createdAt: dto.createdAt,
    isSupplier: dto.isSupplier ?? false,
    latitude: dto.latitude == null ? "" : String(dto.latitude),
    longitude: dto.longitude == null ? "" : String(dto.longitude),
    timeZoneId: dto.timeZoneId ?? undefined,
  }
}

/**
 * El Swagger no documenta el cuerpo del 200 de `GET /api/Branches`, así que
 * aceptamos tanto el sobre paginado como un array plano. Si el backend define
 * una sola forma, este normalizador se puede simplificar.
 */
function normalizePagedResponse(
  payload: PagedBranchesResponse | BranchResponseDto[] | null | undefined,
  pageNumber: number,
  pageSize: number
): PagedBranches {
  if (Array.isArray(payload)) {
    return {
      data: payload.map(mapBranchResponseToBranch),
      pageNumber,
      pageSize,
      totalCount: payload.length,
      totalPages: 1,
    }
  }

  const items = payload?.data ?? []

  return {
    data: items.map(mapBranchResponseToBranch),
    pageNumber: payload?.pageNumber ?? pageNumber,
    pageSize: payload?.pageSize ?? pageSize,
    totalCount: payload?.totalCount ?? items.length,
    totalPages: payload?.totalPages ?? 1,
  }
}

export async function getBranches(
  pageNumber = 1,
  pageSize = 20,
  options: BranchListOptions = {}
): Promise<PagedBranches> {
  const { data } = await api.get<PagedBranchesResponse | BranchResponseDto[]>("/api/Branches", {
    params: { pageNumber, pageSize, ...options },
  })

  return normalizePagedResponse(data, pageNumber, pageSize)
}

/** Usado por el gate del onboarding: solo necesita saber si hay alguna sucursal. */
export async function getBranchesCount(): Promise<number> {
  const page = await getBranches(1, 1)
  return page.totalCount
}

const STATUS_COUNT_PAGE_SIZE = 100

/**
 * Totales reales de activas/inactivas. `GET /api/Branches` no tiene filtro por estado, así que se
 * recorre el listado completo (páginas de 100); el número de sucursales por negocio es pequeño.
 */
export async function getBranchStatusCounts(): Promise<{ active: number; inactive: number }> {
  let active = 0
  let inactive = 0
  let totalPages = 1
  for (let page = 1; page <= totalPages; page++) {
    const result = await getBranches(page, STATUS_COUNT_PAGE_SIZE)
    for (const branch of result.data) {
      if (branch.isActive) active++
      else inactive++
    }
    totalPages = result.totalPages
  }
  return { active, inactive }
}

export async function getBranchById(id: string): Promise<Branch> {
  const { data } = await api.get<BranchResponseDto>(`/api/Branches/${id}`)
  return mapBranchResponseToBranch(data)
}

export async function createBranch(payload: CreateBranchDto): Promise<Branch> {
  const { data } = await api.post<BranchResponseDto>("/api/Branches", payload)
  return mapBranchResponseToBranch(data)
}

export async function updateBranch(id: string, payload: UpdateBranchDto): Promise<Branch> {
  const { data } = await api.put<BranchResponseDto>(`/api/Branches/${id}`, payload)
  return mapBranchResponseToBranch(data)
}

/** La eliminación en el backend es lógica: la sucursal queda disponible para reactivarse. */
export async function deactivateBranch(id: string): Promise<void> {
  await api.delete(`/api/Branches/${id}`)
}

export async function activateBranch(id: string): Promise<void> {
  await api.post(`/api/Branches/${id}/activate`)
}
