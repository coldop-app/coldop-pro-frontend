import { useMemo, useState } from 'react'
import { BookUser, Plus } from 'lucide-react'

import { PageContent } from '@/components/layout/page-content'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { TradingLedgerCard } from '@/features/trading/ledger-card.tsx'
import { LedgerFormDialog } from '@/features/trading/ledger-form.tsx'
import { remainingToReceive, remainingToSend } from '@/features/trading/linking.ts'
import {
  usePurchases,
  useSales,
  useTradingLedgers,
} from '@/features/trading/hooks.ts'
import {
  TradingCountStrip,
  TradingEmpty,
  TradingFab,
  TradingToolbar,
} from '@/features/trading/list-chrome.tsx'

const SORT_OPTIONS = [
  { value: 'name-asc', label: 'Name (A–Z)' },
  { value: 'name-desc', label: 'Name (Z–A)' },
  { value: 'balance-desc', label: 'Outstanding (high to low)' },
  { value: 'balance-asc', label: 'Outstanding (low to high)' },
] as const

type LedgerSort = (typeof SORT_OPTIONS)[number]['value']

function isLedgerSort(value: string | null): value is LedgerSort {
  return SORT_OPTIONS.some((option) => option.value === value)
}

export function TradingLedgersPage() {
  const ledgers = useTradingLedgers()
  const purchases = usePurchases()
  const sales = useSales()
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<LedgerSort>('name-asc')
  const [formOpen, setFormOpen] = useState(false)

  const remainingByLedger = useMemo(() => {
    const purchaseRows = purchases.data ?? []
    const saleRows = sales.data ?? []
    const map = new Map<string, { receive: number; send: number }>()
    for (const ledger of ledgers.data ?? []) {
      map.set(ledger.id, {
        receive: remainingToReceive(purchaseRows, ledger.id),
        send: remainingToSend(saleRows, ledger.id),
      })
    }
    return map
  }, [ledgers.data, purchases.data, sales.data])

  const rows = useMemo(() => {
    const query = search.trim().toLowerCase()
    return (ledgers.data ?? [])
      .filter((ledger) => {
        if (!query) return true
        return [ledger.name, ledger.phone ?? '', ledger.address]
          .join(' ')
          .toLowerCase()
          .includes(query)
      })
      .sort((left, right) => {
        if (sort === 'balance-desc') return Math.abs(right.balance) - Math.abs(left.balance)
        if (sort === 'balance-asc') return Math.abs(left.balance) - Math.abs(right.balance)
        const order = left.name.localeCompare(right.name, 'en', { sensitivity: 'base' })
        return sort === 'name-desc' ? -order : order
      })
  }, [ledgers.data, search, sort])

  const total = ledgers.data?.length ?? 0
  const isRefreshing = ledgers.isFetching || purchases.isFetching || sales.isFetching

  function openCreate() {
    setFormOpen(true)
  }

  function refresh() {
    void Promise.all([ledgers.refetch(), purchases.refetch(), sales.refetch()])
  }

  return (
    <PageContent className="pb-24 md:pb-4">
      <TradingCountStrip
        icon={BookUser}
        label={total === 1 ? '1 trading ledger' : `${total} trading ledgers`}
        isRefreshing={isRefreshing}
        onRefresh={refresh}
      />
      <TradingToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search trading ledgers…"
        filters={
          <Select
            items={SORT_OPTIONS}
            value={sort}
            onValueChange={(value) => {
              if (isLedgerSort(value)) setSort(value)
            }}
          >
            <SelectTrigger className="w-full min-w-44 md:w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
        action={
          <Button type="button" className="w-full md:w-auto" onClick={openCreate}>
            <Plus />
            Add ledger
          </Button>
        }
      />
      {ledgers.isPending ? (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {['a', 'b', 'c'].map((key) => (
            <li key={key} className="bg-muted h-40 animate-pulse rounded-4xl" />
          ))}
        </ul>
      ) : rows.length === 0 ? (
        <TradingEmpty
          icon={BookUser}
          title={search ? 'No matching ledgers' : 'No trading ledgers yet'}
          description={
            search
              ? 'Try a different name or phone number.'
              : 'Create a party to start purchases, sales, and receiving.'
          }
        />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((ledger) => {
            const remaining = remainingByLedger.get(ledger.id) ?? { receive: 0, send: 0 }
            return (
              <li key={ledger.id}>
                <TradingLedgerCard
                  ledger={ledger}
                  remainingReceive={remaining.receive}
                  remainingSend={remaining.send}
                />
              </li>
            )
          })}
        </ul>
      )}
      <TradingFab label="Add ledger" onClick={openCreate} />
      {formOpen ? (
        <LedgerFormDialog
          key="create"
          open={formOpen}
          ledger={null}
          onOpenChange={setFormOpen}
          onSaved={refresh}
        />
      ) : null}
    </PageContent>
  )
}
