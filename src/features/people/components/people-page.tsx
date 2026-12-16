import { useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { UserPlusIcon, UsersIcon } from 'lucide-react'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { AddFarmerDialog } from '@/features/people/components/add-farmer-dialog'
import { FarmerCard } from '@/features/people/components/farmer-card'
import { PeopleDirectory } from '@/features/people/components/people-directory'
import type { PeopleSortOption } from '@/features/people/components/people-toolbar'
import { useFarmers } from '@/features/people/hooks/use-farmers'
import { toFarmerStorageLink } from '@/features/people/map-farmer'
import type { FarmerStorageLink } from '@/features/people/types'
import { commoditiesQueryOptions } from '@/features/settings/hooks/use-commodities'
import { facilityPreferencesQueryOptions } from '@/features/settings/hooks/use-facility-preferences'
import { useFacilityProfile } from '@/features/settings/hooks/use-facility-profile'
import { useSessionStore } from '@/stores/session-store'

const farmerSortOptions = [
  { value: 'account-asc', label: 'Account # (Low to high)' },
  { value: 'account-desc', label: 'Account # (High to low)' },
  { value: 'name-asc', label: 'Name (A–Z)' },
  { value: 'name-desc', label: 'Name (Z–A)' },
] as const satisfies readonly PeopleSortOption[]

function compareByName(sort: string, a: { name: string }, b: { name: string }) {
  const order = a.name.localeCompare(b.name, 'en', { sensitivity: 'base' })
  return sort === 'name-desc' ? -order : order
}

function compareFarmers(sort: string, a: FarmerStorageLink, b: FarmerStorageLink) {
  if (sort === 'account-desc') return b.accountNumber - a.accountNumber
  if (sort === 'account-asc') return a.accountNumber - b.accountNumber
  return compareByName(sort, a, b)
}

export function PeoplePage() {
  const [addFarmerOpen, setAddFarmerOpen] = useState(false)
  const queryClient = useQueryClient()
  const activeOrganizationId = useSessionStore(
    (state) => state.activeOrganizationId,
  )
  const profileQuery = useFacilityProfile(activeOrganizationId)
  const potatoTradingEnabled =
    profileQuery.data?.enabledFeatures.includes('POTATO_TRADING') ?? false
  const farmersQuery = useFarmers(activeOrganizationId)
  const farmers = useMemo(
    () => (farmersQuery.data ?? []).map((item) => toFarmerStorageLink(item)),
    [farmersQuery.data],
  )

  function prefetchAddFarmerData() {
    if (!activeOrganizationId) return
    void queryClient.prefetchQuery(
      facilityPreferencesQueryOptions(activeOrganizationId),
    )
    void queryClient.prefetchQuery(
      commoditiesQueryOptions(activeOrganizationId),
    )
  }

  if (!activeOrganizationId) {
    return (
      <div className="flex min-h-0 flex-1 flex-col gap-3 p-4">
        <Card>
          <CardHeader>
            <CardTitle>Select a cold storage</CardTitle>
            <CardDescription>
              Choose a cold storage from the switcher to manage people.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }

  if (farmersQuery.isError) {
    return (
      <div className="flex min-h-0 flex-1 flex-col gap-3 p-4">
        <Card>
          <CardHeader>
            <CardTitle>Could not load farmers</CardTitle>
            <CardDescription>
              {farmersQuery.error instanceof Error
                ? farmersQuery.error.message
                : 'Something went wrong.'}
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 p-4">
      <Tabs defaultValue="farmers" className="gap-3">
        <TabsList className="h-11 w-full sm:h-9 sm:w-fit">
          <TabsTrigger value="farmers" className="sm:flex-none sm:px-4">
            Farmers
          </TabsTrigger>
          {potatoTradingEnabled ? (
            <TabsTrigger value="ledgers" className="sm:flex-none sm:px-4">
              Trading Ledgers
            </TabsTrigger>
          ) : null}
        </TabsList>
        <TabsContent value="farmers">
          <PeopleDirectory
            items={farmers}
            singular="person"
            plural="people"
            icon={UsersIcon}
            sortOptions={farmerSortOptions}
            defaultSort="account-asc"
            compare={compareFarmers}
            addLabel="Add Farmer"
            addIcon={UserPlusIcon}
            emptyMessage="No farmers match this search."
            sortGroupId="farmers"
            getKey={(farmer) => farmer._id}
            renderCard={(farmer) => <FarmerCard farmer={farmer} />}
            onAdd={() => setAddFarmerOpen(true)}
            onAddIntent={prefetchAddFarmerData}
            onRefresh={() => void farmersQuery.refetch()}
          />
        </TabsContent>
        {potatoTradingEnabled ? (
          <TabsContent value="ledgers">
            <div className="flex min-h-0 flex-1 flex-col gap-3">
              <h2 className="text-lg font-medium tracking-tight">
                Trading Ledgers
              </h2>
              <p className="text-muted-foreground text-sm">
                Trading ledgers will appear here soon.
              </p>
            </div>
          </TabsContent>
        ) : null}
      </Tabs>
      <AddFarmerDialog
        open={addFarmerOpen}
        onOpenChange={setAddFarmerOpen}
        organizationId={activeOrganizationId}
        links={farmers}
      />
    </div>
  )
}
