import type {
  ShedDispatchAllocationProposal,
  ShedDispatchEligibleLot,
} from '@/features/shed/types'

function lotKey(
  lot: Pick<ShedDispatchEligibleLot, 'sourceType' | 'sourceLotId'>,
): string {
  return `${lot.sourceType}:${lot.sourceLotId}`
}

/**
 * Merge FIFO proposals onto the full eligible-lot list. Unused lots keep take 0.
 */
export function mergeFifoAllocationsOntoEligibleLots(
  eligibleLots: ShedDispatchEligibleLot[],
  proposed: ShedDispatchAllocationProposal[],
): ShedDispatchAllocationProposal[] {
  const proposedByKey = new Map(proposed.map((row) => [lotKey(row), row] as const))

  return eligibleLots.map((lot) => {
    const match = proposedByKey.get(lotKey(lot))
    return {
      sourceType: lot.sourceType,
      sourceLotId: lot.sourceLotId,
      passId: lot.passId,
      passNumber: lot.passNumber,
      entryDate: lot.entryDate,
      commodityId: lot.commodityId,
      commodityLabel: lot.commodityLabel,
      varietyId: lot.varietyId,
      varietyLabel: lot.varietyLabel,
      commoditySizeId: lot.commoditySizeId,
      sizeLabel: lot.sizeLabel,
      quantity: match?.quantity ?? 0,
      remainingBefore: lot.remaining,
      lotNumber: lot.lotNumber,
    }
  })
}
