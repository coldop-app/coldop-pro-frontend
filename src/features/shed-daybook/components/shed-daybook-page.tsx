import { useCallback, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { FileTextIcon } from 'lucide-react'

import { PageContent } from '@/components/layout/page-content'
import { Button } from '@/components/ui/button'
import { ShedDaybookFilters } from '@/features/shed-daybook/components/shed-daybook-filters'
import { ShedDaybookSummary } from '@/features/shed-daybook/components/shed-daybook-summary'
import {
  DEFAULT_SHED_DAYBOOK_LIST_QUERY,
  type ShedDaybookListQuery,
} from '@/features/shed-daybook/types'
import { useSessionStore } from '@/stores/session-store'

export function ShedDaybookPage() {
  const organizationId = useSessionStore((state) => state.activeOrganizationId)
  const [listQuery, setListQuery] = useState<ShedDaybookListQuery>(
    DEFAULT_SHED_DAYBOOK_LIST_QUERY,
  )

  const searching = Boolean(listQuery.q.trim())

  const patchListQuery = useCallback((patch: Partial<ShedDaybookListQuery>) => {
    setListQuery((current) => ({ ...current, ...patch }))
  }, [])

  return (
    <PageContent>
      <ShedDaybookSummary totalEntries={0} onRefresh={() => undefined} />
      <ShedDaybookFilters listQuery={listQuery} onListQueryChange={patchListQuery} />
      {!organizationId ? (
        <p className="text-muted-foreground py-10 text-center text-sm">
          Select a cold storage to see its shed entries.
        </p>
      ) : (
        <div className="border-border/60 flex flex-col items-center gap-3 rounded-2xl border border-dashed px-4 py-12 text-center">
          <span className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-xl">
            <FileTextIcon className="size-5" />
          </span>
          <div className="space-y-1">
            <p className="text-sm font-medium">
              {searching ? 'No shed entries match your search' : 'No shed entries yet'}
            </p>
            <p className="text-muted-foreground text-xs">
              {searching
                ? 'Try a different document number, parchi or remark.'
                : 'Move stock to the shed, add a direct entry, grade, or dispatch to get started.'}
            </p>
          </div>
          {searching ? null : (
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button nativeButton={false} size="sm" render={<Link to="/shed/new" />}>
                Storage to Shed
              </Button>
              <Button
                nativeButton={false}
                size="sm"
                variant="outline"
                render={<Link to="/shed/direct-new" />}
              >
                Direct Entry
              </Button>
            </div>
          )}
        </div>
      )}
    </PageContent>
  )
}
