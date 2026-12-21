import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { isCompanyBooks } from '@/features/finances/books-source'
import { useFinancesContext } from '@/features/finances/hooks/finances-context'
import type { FinancesPeriod } from '@/features/finances/search'

export function LedgerStatementLink({
  ledgerId,
  period,
  className,
  children,
}: {
  ledgerId: string
  period: FinancesPeriod
  className?: string
  children: ReactNode
}) {
  const { organizationId } = useFinancesContext()

  if (isCompanyBooks(organizationId)) {
    return (
      <Link
        to="/trading/books/ledgers/$id"
        params={{ id: ledgerId }}
        search={{ period }}
        className={className}
      >
        {children}
      </Link>
    )
  }

  return (
    <Link
      to="/finances/ledgers/$id"
      params={{ id: ledgerId }}
      search={{ period }}
      className={className}
    >
      {children}
    </Link>
  )
}
