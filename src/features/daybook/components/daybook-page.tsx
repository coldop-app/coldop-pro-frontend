import {
  IncomingGatePassCard,
  IncomingGatePassCardSkeleton,
} from "@/components/incoming-gate-pass-card"
import { PageContent } from "@/components/layout/page-content"

import { DaybookFilters } from "./daybook-filters"
import { DaybookSummary } from "./daybook-summary"

export function DaybookPage() {
  return (
    <PageContent>
      <DaybookSummary totalGatePasses={185} onRefresh={() => {}} />
      <DaybookFilters />
      <div className="flex flex-col gap-3">
        <IncomingGatePassCard />
        <IncomingGatePassCardSkeleton />
      </div>
    </PageContent>
  )
}
