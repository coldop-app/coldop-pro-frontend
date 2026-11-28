import {
  IncomingGatePassCard,
  IncomingGatePassCardSkeleton,
} from "@/components/incoming-gate-pass-card"

import { DaybookFilters } from "./daybook-filters"
import { DaybookSummary } from "./daybook-summary"

export function DaybookPage() {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 p-4">
      <DaybookSummary totalGatePasses={185} onRefresh={() => {}} />
      <DaybookFilters />
      <div className="flex flex-col gap-3">
        <IncomingGatePassCard />
        <IncomingGatePassCardSkeleton />
      </div>
    </div>
  )
}
