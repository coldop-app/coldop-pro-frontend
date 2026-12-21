import { createContext, useContext } from 'react'

import { isCompanyBooks } from '@/features/finances/books-source'
import type { PeriodFilter } from '@/features/finances/shared/constants'

type FinancesContextValue = {
  organizationId: string
  period: PeriodFilter
  readOnly: boolean
}

export const FinancesContext = createContext<FinancesContextValue | null>(null)

export function useFinancesContext(): FinancesContextValue {
  const context = useContext(FinancesContext)
  if (!context) {
    throw new Error('useFinancesContext must be used inside FinancesContext.Provider')
  }
  return context
}

export function financesStatementTo(booksId: string) {
  return isCompanyBooks(booksId)
    ? ('/trading/books/ledgers/$id' as const)
    : ('/finances/ledgers/$id' as const)
}

export function financesHomeTo(booksId: string) {
  return isCompanyBooks(booksId) ? ('/trading/books' as const) : ('/finances' as const)
}
