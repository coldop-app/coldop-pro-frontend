import { useMemo, useState } from 'react'
import type { ComboboxOption } from '@/components/searchable-option-combobox'
import {
  SearchableOptionCombobox,
  filterAndSortOptions,
} from '@/components/searchable-option-combobox'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import type {
  ShedGradingFormValues,
  ShedGradingSelectedSource,
} from '@/features/shed/schemas/shed-grading-form-types'
import { sourceKey } from '@/features/shed/schemas/shed-grading-form-types'
import {
  formatGradingCount,
  formatGradingGatePassDate,
  formatGradingKg,
} from '@/features/shed/utils/grading-formatters'
import type { GradingSourcePass } from '@/features/shed/utils/grading-source-pass'
import { sourcePassKey } from '@/features/shed/utils/grading-source-pass'

type ShedGradingSelectStepProps = {
  values: ShedGradingFormValues
  onChange: (patch: Partial<ShedGradingFormValues>) => void
  farmerOptions: ComboboxOption[]
  commodityOptions: ComboboxOption[]
  varietyOptions: ComboboxOption[]
  showCommoditySelect: boolean
  candidatePasses: GradingSourcePass[]
  candidatesLoading?: boolean
  stockLoading?: boolean
}

export function ShedGradingSelectStep({
  values,
  onChange,
  farmerOptions,
  commodityOptions,
  varietyOptions,
  showCommoditySelect,
  candidatePasses,
  candidatesLoading = false,
  stockLoading = false,
}: ShedGradingSelectStepProps) {
  const [farmerSearch, setFarmerSearch] = useState('')
  const [farmerOpen, setFarmerOpen] = useState(false)
  const [commoditySearch, setCommoditySearch] = useState('')
  const [commodityOpen, setCommodityOpen] = useState(false)
  const [varietySearch, setVarietySearch] = useState('')
  const [varietyOpen, setVarietyOpen] = useState(false)
  const [gatePassSearch, setGatePassSearch] = useState('')

  const sortedFarmers = useMemo(
    () => filterAndSortOptions(farmerSearch, farmerOptions),
    [farmerSearch, farmerOptions],
  )
  const sortedCommodities = useMemo(
    () => filterAndSortOptions(commoditySearch, commodityOptions),
    [commoditySearch, commodityOptions],
  )
  const sortedVarieties = useMemo(
    () => filterAndSortOptions(varietySearch, varietyOptions),
    [varietySearch, varietyOptions],
  )

  const scopeReady =
    Boolean(values.farmerAccountId) &&
    Boolean(values.commodityId) &&
    Boolean(values.varietyId)

  const filteredGatePasses = useMemo(() => {
    const q = gatePassSearch.trim()
    if (!q) return candidatePasses
    return candidatePasses.filter((gp) => {
      const manual = gp.manualParchiNumber ?? ''
      return (
        String(gp.gatePassNumber).includes(q) ||
        manual.includes(q) ||
        (gp.varietyLabel ?? '').toLowerCase().includes(q.toLowerCase())
      )
    })
  }, [candidatePasses, gatePassSearch])

  const selectedKeys = useMemo(
    () => new Set(values.selectedSources.map(sourceKey)),
    [values.selectedSources],
  )

  function toggleGatePass(pass: GradingSourcePass) {
    const key = sourcePassKey(pass)
    const next: ShedGradingSelectedSource[] = selectedKeys.has(key)
      ? values.selectedSources.filter((source) => sourceKey(source) !== key)
      : [...values.selectedSources, { kind: pass.kind, id: pass.id }]
    onChange({ selectedSources: next })
  }

  function toggleAllVisible(checked: boolean) {
    if (checked) {
      const merged = new Map(values.selectedSources.map((source) => [sourceKey(source), source]))
      for (const pass of filteredGatePasses) {
        merged.set(sourcePassKey(pass), { kind: pass.kind, id: pass.id })
      }
      onChange({ selectedSources: [...merged.values()] })
      return
    }
    const remove = new Set(filteredGatePasses.map(sourcePassKey))
    onChange({
      selectedSources: values.selectedSources.filter(
        (source) => !remove.has(sourceKey(source)),
      ),
    })
  }

  const allVisibleSelected =
    filteredGatePasses.length > 0 &&
    filteredGatePasses.every((gp) => selectedKeys.has(sourcePassKey(gp)))

  return (
    <div className="flex flex-col gap-8">
      <FieldGroup className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="shed-grading-farmer">Farmer Link</FieldLabel>
          <SearchableOptionCombobox
            id="shed-grading-farmer"
            name="farmerAccountId"
            value={values.farmerAccountId}
            onValueChange={(value) =>
              onChange({
                farmerAccountId: value,
                selectedSources: [],
              })
            }
            onBlur={() => undefined}
            isInvalid={false}
            placeholder="Search farmers…"
            emptyMessage="No farmers found."
            options={farmerOptions}
            sortedOptions={sortedFarmers}
            search={farmerSearch}
            setSearch={setFarmerSearch}
            open={farmerOpen}
            setOpen={setFarmerOpen}
          />
        </Field>

        {showCommoditySelect ? (
          <Field>
            <FieldLabel htmlFor="shed-grading-commodity">Commodity</FieldLabel>
            <SearchableOptionCombobox
              id="shed-grading-commodity"
              name="commodityId"
              value={values.commodityId}
              onValueChange={(value) =>
                onChange({
                  commodityId: value,
                  varietyId: '',
                  selectedSources: [],
                  quantities: [],
                })
              }
              onBlur={() => undefined}
              isInvalid={false}
              placeholder={
                !values.farmerAccountId
                  ? 'Select a farmer first…'
                  : stockLoading
                    ? 'Loading commodities…'
                    : 'Search commodities…'
              }
              emptyMessage="No remaining shed commodities for this farmer."
              options={commodityOptions}
              sortedOptions={sortedCommodities}
              search={commoditySearch}
              setSearch={setCommoditySearch}
              open={commodityOpen}
              setOpen={setCommodityOpen}
              disabled={!values.farmerAccountId || stockLoading}
            />
          </Field>
        ) : null}

        <Field>
          <FieldLabel htmlFor="shed-grading-variety">Variety</FieldLabel>
          <SearchableOptionCombobox
            id="shed-grading-variety"
            name="varietyId"
            value={values.varietyId}
            onValueChange={(value) =>
              onChange({
                varietyId: value,
                selectedSources: [],
              })
            }
            onBlur={() => undefined}
            isInvalid={false}
            placeholder={
              !values.farmerAccountId
                ? 'Select a farmer first…'
                : stockLoading
                  ? 'Loading varieties…'
                  : !values.commodityId
                    ? 'Select a commodity first…'
                    : 'Search varieties…'
            }
            emptyMessage="No remaining shed varieties for this farmer."
            options={varietyOptions}
            sortedOptions={sortedVarieties}
            search={varietySearch}
            setSearch={setVarietySearch}
            open={varietyOpen}
            setOpen={setVarietyOpen}
            disabled={!values.farmerAccountId || !values.commodityId || stockLoading}
          />
        </Field>
      </FieldGroup>

      <div className="flex flex-col gap-3">
        <FieldLabel>Shed gate passes</FieldLabel>
        <FieldDescription>
          Passes for this farmer and variety. Select one or more entire passes; all remaining bags
          on each will be taken for grading.
        </FieldDescription>

        <Input
          type="search"
          placeholder="Filter by gate pass # or manual #…"
          value={gatePassSearch}
          onChange={(event) => setGatePassSearch(event.target.value)}
          className="max-w-xs"
          disabled={!scopeReady}
        />

        <div className="border-border relative w-full overflow-auto rounded-lg border">
          <table className="w-full min-w-[720px] caption-bottom text-sm">
            <thead className="border-border bg-muted/50 border-b">
              <tr className="text-left">
                <th className="h-10 w-12 px-3">
                  <Checkbox
                    checked={allVisibleSelected}
                    disabled={filteredGatePasses.length === 0}
                    onCheckedChange={(checked) => toggleAllVisible(checked === true)}
                    aria-label="Select all on this page"
                  />
                </th>
                <th className="text-muted-foreground h-10 px-3 font-medium">GP #</th>
                <th className="text-muted-foreground h-10 px-3 font-medium">Type</th>
                <th className="text-muted-foreground h-10 px-3 font-medium">Manual #</th>
                <th className="text-muted-foreground h-10 px-3 font-medium">Date</th>
                <th className="text-muted-foreground h-10 px-3 text-right font-medium">
                  Bags remaining
                </th>
                <th className="text-muted-foreground h-10 px-3 text-right font-medium">
                  Weight remaining
                </th>
              </tr>
            </thead>
            <tbody>
              {!scopeReady ? (
                <tr>
                  <td
                    colSpan={7}
                    className="text-muted-foreground px-3 py-10 text-center text-sm"
                  >
                    Select farmer and variety to load shed gate passes.
                  </td>
                </tr>
              ) : candidatesLoading ? (
                <tr>
                  <td
                    colSpan={7}
                    className="text-muted-foreground px-3 py-10 text-center text-sm"
                  >
                    Loading shed gate passes…
                  </td>
                </tr>
              ) : filteredGatePasses.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="text-muted-foreground px-3 py-10 text-center text-sm"
                  >
                    No shed gate passes with remaining bags for this selection.
                  </td>
                </tr>
              ) : (
                filteredGatePasses.map((gp) => {
                  const selected = selectedKeys.has(sourcePassKey(gp))
                  return (
                    <tr
                      key={sourcePassKey(gp)}
                      className="border-border hover:bg-muted/50 border-b transition-colors"
                    >
                      <td className="px-3 py-2.5">
                        <Checkbox
                          checked={selected}
                          onCheckedChange={() => toggleGatePass(gp)}
                          aria-label={`Select gate pass ${gp.gatePassNumber}`}
                        />
                      </td>
                      <td className="px-3 py-2.5 text-sm font-medium tabular-nums">
                        #{gp.gatePassNumber}
                      </td>
                      <td className="px-3 py-2.5">
                        <Badge variant="secondary">
                          {gp.kind === 'storage_to_shed' ? 'Storage→shed' : 'Direct entry'}
                        </Badge>
                      </td>
                      <td className="px-3 py-2.5 text-sm tabular-nums">
                        {gp.manualParchiNumber ?? '—'}
                      </td>
                      <td className="px-3 py-2.5 text-sm">
                        {formatGradingGatePassDate(gp.entryDate)}
                      </td>
                      <td className="px-3 py-2.5 text-right text-sm font-medium tabular-nums">
                        {formatGradingCount(gp.remainingBags)}
                      </td>
                      <td className="px-3 py-2.5 text-right text-sm font-medium tabular-nums">
                        {gp.remainingWeightKg == null ? (
                          <span className="text-muted-foreground">—</span>
                        ) : (
                          <>
                            {formatGradingKg(gp.remainingWeightKg)}
                            <span className="text-muted-foreground ml-1 text-xs font-normal">
                              kg
                            </span>
                          </>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
