import { keepPreviousData, queryOptions } from "@tanstack/react-query"
import type {
  AccountDetail,
  AccountList,
  Role,
  ShipmentDetail,
  ShipmentList,
  TeamMember,
} from "@/lib/domain"
import {
  sanitizeAccountFilters,
  sanitizeShipmentFilters,
  serializeAccountFilters,
  serializeShipmentFilters,
  type AccountFilters,
  type ShipmentFilters,
} from "@/lib/search-params"

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let message = "The desk could not load this data."
    try {
      const body = (await response.json()) as { error?: string }
      if (body.error) message = body.error
    } catch {
      // The status line is enough when the body is empty.
    }
    throw new Error(message)
  }
  return response.json() as Promise<T>
}

export function shipmentListKey(userId: string, role: Role, filters: ShipmentFilters) {
  return ["shipments", "list", userId, role, filters] as const
}

export function shipmentDetailKey(userId: string, role: Role, id: string) {
  return ["shipments", "detail", userId, role, id] as const
}

export function accountListKey(userId: string, filters: AccountFilters) {
  return ["accounts", "list", userId, filters] as const
}

export function accountDetailKey(userId: string, role: Role, id: string) {
  return ["accounts", "detail", userId, role, id] as const
}

export function deskKey(userId: string) {
  return ["desk", userId] as const
}

export function shipmentListOptions(
  userId: string,
  role: Role,
  filters: ShipmentFilters,
) {
  const keyFilters = sanitizeShipmentFilters(filters)
  return queryOptions({
    queryKey: shipmentListKey(userId, role, keyFilters),
    queryFn: async () =>
      readJson<ShipmentList>(
        await fetch(`/api/shipments${serializeShipmentFilters(keyFilters)}`),
      ),
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  })
}

export function shipmentDetailOptions(userId: string, role: Role, id: string) {
  return queryOptions({
    queryKey: shipmentDetailKey(userId, role, id),
    queryFn: async () => readJson<ShipmentDetail>(await fetch(`/api/shipments/${id}`)),
    staleTime: 60_000,
  })
}

export function accountListOptions(userId: string, filters: AccountFilters) {
  const keyFilters = sanitizeAccountFilters(filters)
  return queryOptions({
    queryKey: accountListKey(userId, keyFilters),
    queryFn: async () =>
      readJson<AccountList>(
        await fetch(`/api/accounts${serializeAccountFilters(keyFilters)}`),
      ),
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  })
}

export function accountDetailOptions(userId: string, role: Role, id: string) {
  return queryOptions({
    queryKey: accountDetailKey(userId, role, id),
    queryFn: async () => readJson<AccountDetail>(await fetch(`/api/accounts/${id}`)),
    staleTime: 60_000,
  })
}

export function deskOptions(userId: string) {
  return queryOptions({
    queryKey: deskKey(userId),
    queryFn: async () => readJson<TeamMember[]>(await fetch("/api/desk")),
    staleTime: 60_000,
  })
}
