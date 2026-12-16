import { useMemo, useState } from 'react'
import {
  filterAndSortOptions,
  SearchableOptionCombobox,
  type ComboboxOption,
} from '@/components/searchable-option-combobox'
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
  FieldTitle,
} from '@/components/ui/field'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { ShedOptions } from '@/features/settings/components/preferences-settings/shed-options'
import { StockFilterOptions } from '@/features/settings/components/preferences-settings/stock-filter-options'
import { useUpdateFacilityPreferences } from '@/features/settings/hooks/use-facility-preferences'
import type {
  ShedOption,
  StockFilterOption,
  UpdateColdStoragePreferencesInput,
} from '@/features/settings/types'

function savingField(
  input: UpdateColdStoragePreferencesInput | undefined,
  pending: boolean,
): keyof UpdateColdStoragePreferencesInput | null {
  if (!pending || !input) return null
  if (input.stockFilterEnabled !== undefined) return 'stockFilterEnabled'
  if (input.shedEnabled !== undefined) return 'shedEnabled'
  if (input.customMarkaEnabled !== undefined) return 'customMarkaEnabled'
  if ('markaFormat' in input) return 'markaFormat'
  if (input.configureFarmerBilling !== undefined) return 'configureFarmerBilling'
  if (input.enableWeightTracking !== undefined) return 'enableWeightTracking'
  return null
}

function SettingRow({
  title,
  description,
  checked,
  disabled,
  onCheckedChange,
}: {
  title: string
  description: string
  checked: boolean
  disabled: boolean
  onCheckedChange: (checked: boolean) => void
}) {
  const labelId = title.toLowerCase().replaceAll(' ', '-')

  return (
    <Field orientation="horizontal" className="items-start">
      <FieldContent>
        <FieldTitle id={labelId}>{title}</FieldTitle>
        <FieldDescription>{description}</FieldDescription>
      </FieldContent>
      <Switch
        checked={checked}
        disabled={disabled}
        aria-labelledby={labelId}
        onCheckedChange={onCheckedChange}
      />
    </Field>
  )
}

const markaFormatOptions: ComboboxOption[] = [
  { id: 'Account Number', label: 'Account Number' },
  { id: 'Gate Pass Number', label: 'Gate Pass Number' },
  { id: 'Manual Parchi Number', label: 'Manual Parchi Number' },
]

function MarkaFormatField({
  saved,
  disabled,
  onSave,
}: {
  saved: string | null
  disabled: boolean
  onSave: (value: string | null) => void
}) {
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(false)
  const sortedOptions = useMemo(
    () => filterAndSortOptions(search, markaFormatOptions),
    [search],
  )

  return (
    <Field className="gap-2">
      <FieldLabel htmlFor="marka-format">Marka format</FieldLabel>
      <div className="max-w-xs">
        <SearchableOptionCombobox
          id="marka-format"
          name="markaFormat"
          value={saved ?? ''}
          onValueChange={(value) => {
            const next = value.length === 0 ? null : value
            if (next === saved) return
            onSave(next)
          }}
          onBlur={() => undefined}
          isInvalid={false}
          placeholder="Select a format"
          popupSearchPlaceholder="Search formats"
          emptyMessage="No formats found."
          options={markaFormatOptions}
          sortedOptions={sortedOptions}
          search={search}
          setSearch={setSearch}
          open={open}
          setOpen={setOpen}
          disabled={disabled}
        />
      </div>
      <FieldDescription>Number used when a new marka is created.</FieldDescription>
    </Field>
  )
}

function GeneralSettingsForm({
  organizationId,
  stockFilterEnabled,
  shedEnabled,
  customMarkaEnabled,
  markaFormat,
  configureFarmerBilling,
  enableWeightTracking,
  stockFilterOptions,
  shedOptions,
}: {
  organizationId: string
  stockFilterEnabled: boolean
  shedEnabled: boolean
  customMarkaEnabled: boolean
  markaFormat: string | null
  configureFarmerBilling: boolean
  enableWeightTracking: boolean
  stockFilterOptions: StockFilterOption[]
  shedOptions: ShedOption[]
}) {
  const update = useUpdateFacilityPreferences(organizationId)
  const saving = savingField(update.variables, update.isPending)

  return (
    <div className="flex flex-col gap-5">
      <SettingRow
        title="Custom marka"
        description="Use one of your numbers as the marka."
        checked={customMarkaEnabled}
        disabled={saving === 'customMarkaEnabled'}
        onCheckedChange={(checked) => update.mutate({ customMarkaEnabled: checked })}
      />
      {customMarkaEnabled ? (
        <div className="bg-muted/40 rounded-2xl px-4 py-3.5">
          <MarkaFormatField
            saved={markaFormat}
            disabled={saving === 'markaFormat'}
            onSave={(value) => update.mutate({ markaFormat: value })}
          />
        </div>
      ) : null}
      <Separator />
      <SettingRow
        title="Stock filter"
        description="Ask for a stock filter when recording incoming stock."
        checked={stockFilterEnabled}
        disabled={saving === 'stockFilterEnabled'}
        onCheckedChange={(checked) => update.mutate({ stockFilterEnabled: checked })}
      />
      {stockFilterEnabled ? <StockFilterOptions organizationId={organizationId} options={stockFilterOptions} /> : null}
      <Separator />
      <SettingRow
        title="Shed"
        description="Manage shed names for this cold storage."
        checked={shedEnabled}
        disabled={saving === 'shedEnabled'}
        onCheckedChange={(checked) => update.mutate({ shedEnabled: checked })}
      />
      {shedEnabled ? <ShedOptions organizationId={organizationId} options={shedOptions} /> : null}
      <Separator />
      <SettingRow
        title="Configure farmer billing"
        description="Set up billing for farmers on this cold storage."
        checked={configureFarmerBilling}
        disabled={saving === 'configureFarmerBilling'}
        onCheckedChange={(checked) => update.mutate({ configureFarmerBilling: checked })}
      />
      <Separator />
      <SettingRow
        title="Enable weight tracking"
        description="Track weight when recording stock."
        checked={enableWeightTracking}
        disabled={saving === 'enableWeightTracking'}
        onCheckedChange={(checked) => update.mutate({ enableWeightTracking: checked })}
      />
    </div>
  )
}

export function GeneralSettings({
  organizationId,
  preferences,
}: {
  organizationId: string
  preferences: {
    stockFilterEnabled: boolean
    shedEnabled: boolean
    customMarkaEnabled: boolean
    markaFormat: string | null
    configureFarmerBilling: boolean
    enableWeightTracking: boolean
    stockFilterOptions: StockFilterOption[]
    shedOptions: ShedOption[]
  }
}) {
  return (
    <GeneralSettingsForm
      organizationId={organizationId}
      stockFilterEnabled={preferences.stockFilterEnabled}
      shedEnabled={preferences.shedEnabled}
      customMarkaEnabled={preferences.customMarkaEnabled}
      markaFormat={preferences.markaFormat ?? null}
      configureFarmerBilling={preferences.configureFarmerBilling}
      enableWeightTracking={preferences.enableWeightTracking}
      stockFilterOptions={preferences.stockFilterOptions}
      shedOptions={preferences.shedOptions}
    />
  )
}
