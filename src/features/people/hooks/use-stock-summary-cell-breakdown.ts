import { useMemo } from 'react'
import type { DaybookItem } from '@/features/daybook/types'
import type { StockMetric } from '@/features/people/types'
import { buildStockSummaryCellBreakdown } from '@/features/people/utils/build-stock-summary-cell-breakdown'

type UseStockSummaryCellBreakdownArgs = {
  enabled: boolean
  entries: DaybookItem[]
  commodityId: string
  metric: StockMetric
  varietyId: string | null
  commoditySizeId: string
  stockFilterOptionId: string | null
}

export function useStockSummaryCellBreakdown({
  enabled,
  entries,
  commodityId,
  metric,
  varietyId,
  commoditySizeId,
  stockFilterOptionId,
}: UseStockSummaryCellBreakdownArgs) {
  const lines = useMemo(
    () =>
      enabled
        ? buildStockSummaryCellBreakdown({
            entries,
            metric,
            commodityId,
            varietyId,
            commoditySizeId,
            stockFilterOptionId,
          })
        : [],
    [
      commodityId,
      commoditySizeId,
      enabled,
      entries,
      metric,
      stockFilterOptionId,
      varietyId,
    ],
  )

  return {
    lines,
    isLoading: false,
    isError: false,
    errorMessage: null as string | null,
  }
}
