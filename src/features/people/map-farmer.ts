import type {
  FarmerAccountStatus,
  FarmerStorageLink,
  RateUnit,
} from '@/features/people/types'

type FarmerAccountLike = {
  id: string
  localName: string
  accountNumber: string
  phoneNumber: string | null
  address: string
  status: FarmerAccountStatus
  createdAt: string
  farmerId?: string
  organizationId?: string
  rate?: number | null
  rateUnit?: RateUnit | null
}

export function toFarmerStorageLink(
  result: FarmerAccountLike,
  rateOverride?: number,
): FarmerStorageLink {
  return {
    _id: result.id,
    farmerId: result.farmerId,
    coldStorageId: result.organizationId,
    accountNumber: Number(result.accountNumber),
    name: result.localName,
    address: result.address,
    mobileNumber: result.phoneNumber ?? '',
    isActive: result.status === 'active',
    costPerBag: rateOverride ?? result.rate ?? 0,
    rateUnit: result.rateUnit ?? 'bag',
    createdAt: result.createdAt,
  }
}
