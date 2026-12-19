import {
  createDefaultGradingQuantities,
  type ShedGradingFormValues,
} from '@/features/shed/schemas/shed-grading-form-types'
import {
  getBagSizeIdsForCommodity,
  getCommodityById,
} from '@/features/incoming/utils/incoming-preferences'
import type { Commodity } from '@/features/settings/types'

/** Apply a partial update to grading details with commodity/variety reset rules. */
export function mergeGradingDetailsPatch(
  prev: ShedGradingFormValues,
  patch: Partial<ShedGradingFormValues>,
  activeCommodities: Commodity[],
): ShedGradingFormValues {
  const next = { ...prev, ...patch }
  if (patch.farmerAccountId != null && patch.farmerAccountId !== prev.farmerAccountId) {
    next.commodityId = ''
    next.varietyId = ''
    next.selectedSources = []
    next.quantities = createDefaultGradingQuantities()
  }
  if (patch.commodityId != null && patch.commodityId !== prev.commodityId) {
    const commodity = getCommodityById(activeCommodities, patch.commodityId)
    next.quantities = createDefaultGradingQuantities(getBagSizeIdsForCommodity(commodity))
    next.varietyId = ''
    next.selectedSources = []
  }
  if (patch.varietyId != null && patch.varietyId !== prev.varietyId) {
    next.selectedSources = []
  }
  return next
}
