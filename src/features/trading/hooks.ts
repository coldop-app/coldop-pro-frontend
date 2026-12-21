import { queryOptions, useQuery } from '@tanstack/react-query'
import {
  getCompanyProfile,
  getNextReceivingGatePassNumber,
  getTradingCatalog,
  listCompanyDispatches,
  listCompanyReceives,
  listFacilityTradingLedgers,
  listPurchaseLinks,
  listPurchases,
  listReceivingGatePasses,
  listSaleLinks,
  listSales,
  listTradingDispatchLots,
  listTradingLedgers,
} from '@/features/trading/api.ts'

export const companyProfileQueryOptions = queryOptions({
  queryKey: ['trading', 'company'] as const,
  queryFn: getCompanyProfile,
})

export function useCompanyProfile(enabled = true) {
  return useQuery({ ...companyProfileQueryOptions, enabled })
}

export function usePotatoTradingEnabled(isOwner: boolean) {
  const query = useCompanyProfile(isOwner)
  return query.data?.enabledFeatures.includes('POTATO_TRADING') ?? false
}

export const tradingLedgersQueryKey = ['trading', 'ledgers'] as const

export const tradingLedgersQueryOptions = queryOptions({
  queryKey: tradingLedgersQueryKey,
  queryFn: listTradingLedgers,
})

export function useTradingLedgers() {
  return useQuery(tradingLedgersQueryOptions)
}

export const purchasesQueryOptions = queryOptions({
  queryKey: ['trading', 'purchases'] as const,
  queryFn: listPurchases,
})

export const salesQueryOptions = queryOptions({
  queryKey: ['trading', 'sales'] as const,
  queryFn: listSales,
})

export const companyReceivesQueryOptions = queryOptions({
  queryKey: ['trading', 'receives'] as const,
  queryFn: listCompanyReceives,
})

export const companyDispatchesQueryOptions = queryOptions({
  queryKey: ['trading', 'dispatches'] as const,
  queryFn: listCompanyDispatches,
})

export const purchaseLinksQueryOptions = queryOptions({
  queryKey: ['trading', 'purchase-links'] as const,
  queryFn: listPurchaseLinks,
})

export const saleLinksQueryOptions = queryOptions({
  queryKey: ['trading', 'sale-links'] as const,
  queryFn: listSaleLinks,
})

export function useTradingCatalog() {
  return useQuery({
    queryKey: ['trading', 'catalog'] as const,
    queryFn: getTradingCatalog,
  })
}

export function usePurchases() {
  return useQuery(purchasesQueryOptions)
}

export function useSales() {
  return useQuery(salesQueryOptions)
}

export function useCompanyReceives() {
  return useQuery(companyReceivesQueryOptions)
}

export function useCompanyDispatches() {
  return useQuery(companyDispatchesQueryOptions)
}

export function usePurchaseLinks() {
  return useQuery(purchaseLinksQueryOptions)
}

export function useSaleLinks() {
  return useQuery(saleLinksQueryOptions)
}

export function facilityTradingLedgersQueryKey(organizationId: string) {
  return ['trading', 'picker', organizationId] as const
}

export function facilityTradingLedgersQueryOptions(organizationId: string) {
  return queryOptions({
    queryKey: facilityTradingLedgersQueryKey(organizationId),
    queryFn: () => listFacilityTradingLedgers(organizationId),
  })
}

export function useFacilityTradingLedgers(organizationId: string | null) {
  return useQuery({
    ...facilityTradingLedgersQueryOptions(organizationId ?? ''),
    enabled: Boolean(organizationId),
  })
}

export function nextReceivingGatePassNumberQueryKey(organizationId: string) {
  return ['trading', 'receiving', 'next-number', organizationId] as const
}

export function nextReceivingGatePassNumberQueryOptions(organizationId: string) {
  return queryOptions({
    queryKey: nextReceivingGatePassNumberQueryKey(organizationId),
    queryFn: () => getNextReceivingGatePassNumber(organizationId),
    staleTime: 0,
  })
}

export function useNextReceivingGatePassNumber(organizationId: string | null) {
  return useQuery({
    ...nextReceivingGatePassNumberQueryOptions(organizationId ?? ''),
    enabled: Boolean(organizationId),
  })
}

export function useReceivingGatePasses(organizationId: string | null) {
  return useQuery({
    queryKey: ['trading', 'receiving', organizationId] as const,
    queryFn: () => listReceivingGatePasses(organizationId ?? ''),
    enabled: Boolean(organizationId),
  })
}

export function useTradingDispatchLots(
  organizationId: string | null,
  tradingLedgerId?: string,
) {
  return useQuery({
    queryKey: ['trading', 'dispatch-lots', organizationId, tradingLedgerId] as const,
    queryFn: () => listTradingDispatchLots(organizationId ?? '', tradingLedgerId),
    enabled: Boolean(organizationId),
  })
}
