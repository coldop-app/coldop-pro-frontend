import { useMemo, useState, type ReactNode } from "react"
import type { LucideIcon } from "lucide-react"

import { PeopleSummary } from "@/features/people/components/people-summary"
import {
  PeopleToolbar,
  type PeopleSortOption,
} from "@/features/people/components/people-toolbar"

export function PeopleDirectory<T extends { name: string }>({
  items,
  singular,
  plural,
  icon,
  sortOptions,
  defaultSort,
  compare,
  addLabel,
  addIcon,
  emptyMessage,
  sortGroupId,
  getKey,
  renderCard,
  onAdd,
  onAddIntent,
  onRefresh,
}: {
  items: readonly T[]
  singular: string
  plural: string
  icon: LucideIcon
  sortOptions: readonly PeopleSortOption[]
  defaultSort: string
  compare: (sort: string, a: T, b: T) => number
  addLabel: string
  addIcon: LucideIcon
  emptyMessage: string
  sortGroupId: string
  getKey: (item: T) => string
  renderCard: (item: T) => ReactNode
  onAdd?: () => void
  onAddIntent?: () => void
  onRefresh?: () => void
}) {
  const [query, setQuery] = useState("")
  const [sort, setSort] = useState(defaultSort)

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const matched = needle
      ? items.filter((item) => item.name.toLowerCase().includes(needle))
      : items

    return [...matched].sort((a, b) => compare(sort, a, b))
  }, [items, query, sort, compare])

  return (
    <div className="flex flex-col gap-3">
      <PeopleSummary
        count={items.length}
        singular={singular}
        plural={plural}
        icon={icon}
        onRefresh={onRefresh ?? (() => {})}
      />
      <PeopleToolbar
        query={query}
        onQueryChange={setQuery}
        sort={sort}
        onSortChange={setSort}
        sortOptions={sortOptions}
        defaultSort={defaultSort}
        addLabel={addLabel}
        addIcon={addIcon}
        sortGroupId={sortGroupId}
        onAdd={onAdd ?? (() => {})}
        onAddIntent={onAddIntent}
      />
      {visible.length === 0 ? (
        <p className="text-muted-foreground px-1 py-8 text-center text-sm">{emptyMessage}</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((item) => (
            <li key={getKey(item)}>{renderCard(item)}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
