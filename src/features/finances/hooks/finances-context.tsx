import { createContext, useContext } from 'react'

import type { PeriodFilter } from '@/features/finances/shared/constants'

type FinancesContextValue = {
  organizationId: string
  period: PeriodFilter
}

export const FinancesContext = createContext<FinancesContextValue | null>(null)

export function useFinancesContext(): FinancesContextValue {
  const context = useContext(FinancesContext)
  if (!context) {
    throw new Error('useFinancesContext must be used inside FinancesContext.Provider')
  }
  return context
}
