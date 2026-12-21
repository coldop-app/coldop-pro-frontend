import { api } from '@/lib/api/client.ts'

export type CompanyProfile = {
  id: string
  name: string
  slug: string
  enabledFeatures: string[]
}

export type TradingLedger = {
  id: string
  name: string
  phone: string | null
  address: string
  openingBalance: string
  openingBalanceSide: 'debit' | 'credit'
  companyLedgerId: string
  active: boolean
  balance: number
}

export type TradingLedgerPicker = {
  id: string
  name: string
  phone: string | null
}

export type TradingLine = {
  varietyName: string
  bagSizeName: string
  quantity: number
  rate: number
}

const ownerBase = '/api/v1/owner/trading'
const facilityBase = '/api/v1/owner/facility'

export async function getCompanyProfile(): Promise<CompanyProfile> {
  const { data } = await api.get<CompanyProfile>(`${ownerBase}/company`)
  return data
}

export async function listTradingLedgers(): Promise<TradingLedger[]> {
  const { data } = await api.get<TradingLedger[]>(`${ownerBase}/ledgers`)
  return data
}

export async function createTradingLedger(body: {
  name: string
  phone?: string | null
  address?: string
  openingBalance?: number
  openingBalanceSide?: 'debit' | 'credit'
}) {
  const { data } = await api.post(`${ownerBase}/ledgers`, body)
  return data
}

export async function updateTradingLedger(
  ledgerId: string,
  body: {
    name?: string
    phone?: string | null
    address?: string
    openingBalance?: number
    openingBalanceSide?: 'debit' | 'credit'
  },
) {
  const { data } = await api.patch(`${ownerBase}/ledgers/${ledgerId}`, body)
  return data
}

export async function deleteTradingLedger(ledgerId: string) {
  await api.delete(`${ownerBase}/ledgers/${ledgerId}`)
}

export async function getTradingLedgerStatement(ledgerId: string) {
  const { data } = await api.get(`${ownerBase}/ledgers/${ledgerId}/statement`)
  return data
}

export async function getTradingCatalog(): Promise<{
  varieties: string[]
  bagSizes: string[]
}> {
  const { data } = await api.get(`${ownerBase}/catalog`)
  return data
}

export type TradingDocumentLine = {
  id: string
  varietyName: string
  bagSizeName: string
  quantity: number
  rate: string
  linkedQuantity: number
}

export type TradingDocument = {
  id: string
  tradingLedgerId: string
  tradingLedgerName: string
  kind: string
  documentNumber: number
  entryDate: string
  remarks: string | null
  status: string
  totalQuantity: number
  totalAmount: string
  journalVoucherId: string | null
  linkedQuantity: number
  remainingQuantity: number
  lines: TradingDocumentLine[]
}

export type CompanyReceive = {
  id: string
  tradingLedgerId: string
  tradingLedgerName: string
  gatePassNumber: number
  entryDate: string
  varietyName: string
  totalBags: number
  linkedPurchaseId: string | null
  linkedQuantity: number
  status: string
  isGradedRestock: boolean
  sizeLabels: string[]
  lots: Array<{ sizeLabel: string; quantity: number }>
}

export type CompanyDispatch = {
  id: string
  tradingLedgerId: string
  tradingLedgerName: string
  dispatchNumber: number
  entryDate: string
  totalBags: number
  linkedSaleId: string | null
  linkedQuantity: number
  status: string
  varietyNames: string[]
  sizeLabels: string[]
  lines: Array<{ varietyName: string; sizeLabel: string; quantityIssued: number }>
}

export type PurchaseLink = {
  id: string
  purchaseId: string
  receivingGatePassId: string
  quantity: number
  amount: string
}

export type SaleLink = {
  id: string
  saleId: string
  shedDispatchId: string
  quantity: number
  amount: string
}

export async function listPurchases() {
  const { data } = await api.get<TradingDocument[]>(`${ownerBase}/purchases`)
  return data
}

export async function createPurchase(body: {
  tradingLedgerId: string
  kind: 'direct' | 'entry'
  entryDate: string
  remarks?: string | null
  lines: TradingLine[]
}) {
  const { data } = await api.post(`${ownerBase}/purchases`, body)
  return data
}

export async function listSales() {
  const { data } = await api.get<TradingDocument[]>(`${ownerBase}/sales`)
  return data
}

export async function updatePurchase(
  purchaseId: string,
  body: { remarks?: string | null; entryDate?: string },
) {
  const { data } = await api.patch(`${ownerBase}/purchases/${purchaseId}`, body)
  return data
}

export async function voidPurchase(purchaseId: string) {
  const { data } = await api.post(`${ownerBase}/purchases/${purchaseId}/void`)
  return data
}

export async function updateSale(
  saleId: string,
  body: { remarks?: string | null; entryDate?: string },
) {
  const { data } = await api.patch(`${ownerBase}/sales/${saleId}`, body)
  return data
}

export async function voidSale(saleId: string) {
  const { data } = await api.post(`${ownerBase}/sales/${saleId}/void`)
  return data
}

export async function createSale(body: {
  tradingLedgerId: string
  kind: 'direct' | 'booking'
  entryDate: string
  remarks?: string | null
  lines: TradingLine[]
}) {
  const { data } = await api.post(`${ownerBase}/sales`, body)
  return data
}

export async function listCompanyReceives() {
  const { data } = await api.get<CompanyReceive[]>(`${ownerBase}/receives`)
  return data
}

export async function listCompanyDispatches() {
  const { data } = await api.get<CompanyDispatch[]>(`${ownerBase}/dispatches`)
  return data
}

export async function listPurchaseLinks() {
  const { data } = await api.get<PurchaseLink[]>(`${ownerBase}/purchase-links`)
  return data
}

export async function createPurchaseLink(body: {
  purchaseId: string
  receivingGatePassId: string
  quantity: number
}) {
  const { data } = await api.post(`${ownerBase}/purchase-links`, body)
  return data
}

export async function updatePurchaseLink(
  receivingGatePassId: string,
  quantity: number,
) {
  const { data } = await api.patch(
    `${ownerBase}/purchase-links/${receivingGatePassId}`,
    { quantity },
  )
  return data
}

export async function deletePurchaseLink(receivingGatePassId: string) {
  await api.delete(`${ownerBase}/purchase-links/${receivingGatePassId}`)
}

export async function listSaleLinks() {
  const { data } = await api.get<SaleLink[]>(`${ownerBase}/sale-links`)
  return data
}

export async function createSaleLink(body: {
  saleId: string
  shedDispatchId: string
  quantity: number
}) {
  const { data } = await api.post(`${ownerBase}/sale-links`, body)
  return data
}

export async function updateSaleLink(shedDispatchId: string, quantity: number) {
  const { data } = await api.patch(`${ownerBase}/sale-links/${shedDispatchId}`, {
    quantity,
  })
  return data
}

export async function deleteSaleLink(shedDispatchId: string) {
  await api.delete(`${ownerBase}/sale-links/${shedDispatchId}`)
}

export async function listFacilityTradingLedgers(organizationId: string) {
  const { data } = await api.get<TradingLedgerPicker[]>(
    `${facilityBase}/trading-ledgers`,
    { params: { organizationId } },
  )
  return data
}

export type FacilityReceivingPass = {
  id: string
  gatePassNumber: number
  tradingLedgerNameSnapshot: string
  totalBags: number
  status: string
  isGradedRestock: boolean
}

export async function listReceivingGatePasses(organizationId: string) {
  const { data } = await api.get<FacilityReceivingPass[]>(
    `${facilityBase}/receiving-gate-passes`,
    { params: { organizationId } },
  )
  return data
}

export async function createReceivingGatePass(body: Record<string, unknown>) {
  const { data } = await api.post(`${facilityBase}/receiving-gate-passes`, body)
  return data
}

export async function getNextReceivingGatePassNumber(organizationId: string) {
  const { data } = await api.get<{ gatePassNumber: number }>(
    `${facilityBase}/receiving-gate-passes/next-number`,
    { params: { organizationId } },
  )
  return data
}

export async function voidReceivingGatePass(
  organizationId: string,
  id: string,
  reason?: string,
) {
  const { data } = await api.post(
    `${facilityBase}/receiving-gate-passes/${id}/void`,
    { organizationId, reason: reason ?? null },
  )
  return data
}

export type TradingDispatchLot = {
  sourceLotId: string
  varietyName: string
  sizeLabel: string
  remaining: number
}

export async function listTradingDispatchLots(
  organizationId: string,
  tradingLedgerId?: string,
) {
  const { data } = await api.get<TradingDispatchLot[]>(
    `${facilityBase}/trading-dispatch/eligible-lots`,
    { params: { organizationId, tradingLedgerId } },
  )
  return data
}

export async function createTradingDispatch(body: Record<string, unknown>) {
  const { data } = await api.post(`${facilityBase}/trading-dispatch`, body)
  return data
}

export async function gradeReceiving(
  id: string,
  body: Record<string, unknown>,
) {
  const { data } = await api.post(
    `${facilityBase}/receiving-gate-passes/${id}/grade`,
    body,
  )
  return data
}

export async function moveReceivingToChamber(
  id: string,
  body: Record<string, unknown>,
) {
  const { data } = await api.post(
    `${facilityBase}/receiving-gate-passes/${id}/move-to-chamber`,
    body,
  )
  return data
}
