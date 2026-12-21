import { LoaderCircleIcon, PlusIcon, ReceiptIcon, SaveIcon, Trash2Icon } from 'lucide-react'
import { createContext, useContext, useEffect, useId, useRef, useState } from 'react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { FieldError } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { toast } from '@/components/ui/toast'
import {
  useCharges,
  useCreateCharge,
  useDeleteCharge,
  useUpdateCharge,
} from '@/features/settings/hooks/use-charges'
import {
  chargeCategories,
  chargeCategoryLabels,
  chargeRateUnits,
  chargeRateUnitLabels,
  type Charge,
  type ChargeCategory,
  type ChargeRateUnit,
  type ChargeStatus,
  type ManageableChargeCategory,
  type UpdateChargeInput,
} from '@/features/settings/types'
import { ApiError } from '@/lib/api/client'

const FacilityOrgIdContext = createContext<string>('')

function useFacilityOrgId() {
  return useContext(FacilityOrgIdContext)
}

const categoryOptions = chargeCategories.map((value) => ({
  value,
  label: chargeCategoryLabels[value],
}))

const rateUnitOptions = chargeRateUnits.map((value) => ({
  value,
  label: chargeRateUnitLabels[value],
}))

function isManageableChargeCategory(value: string | null): value is ManageableChargeCategory {
  return value !== null && (chargeCategories as readonly string[]).includes(value)
}

function isChargeRateUnit(value: string | null): value is ChargeRateUnit {
  return value !== null && (chargeRateUnits as readonly string[]).includes(value)
}

const errorTitles: Record<string, string> = {
  unauthorized: 'Sign in required',
  no_company: 'No company',
  company_suspended: 'Company suspended',
  not_found: 'Charge not found',
  no_active_facility: 'Choose a cold storage',
  activity_taken: 'Activity already used',
}

const ratePattern = /^\d+(?:\.\d{1,2})?$/

function errorTitle(error: unknown, fallback: string) {
  if (error instanceof ApiError && error.code && errorTitles[error.code]) {
    return errorTitles[error.code]
  }
  return fallback
}

function errorDescription(error: unknown, fallback: string) {
  if (error instanceof ApiError && error.message) return error.message
  return fallback
}

function failureMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError && error.message) return error.message
  return fallback
}

function formatRate(rate: number) {
  return rate.toFixed(2).replace(/\.?0+$/, '')
}

function parseRate(value: string) {
  const trimmed = value.trim()
  if (!ratePattern.test(trimmed)) return null
  return Number(trimmed)
}

function rateErrorMessage(value: string) {
  if (value.trim().length === 0) return 'Enter a rate.'
  return 'Enter a rate with up to 2 decimal places.'
}

/** Mobile: Activity full-width, then Category|Rate|Unit, Actions. Desktop: 5 aligned columns. */
const chargeGridCols =
  'sm:grid-cols-[minmax(0,1fr)_minmax(9rem,11rem)_7rem_7.5rem_12.5rem]'

const chargeColumnsClass = `grid grid-cols-2 items-start gap-x-2 gap-y-2.5 ${chargeGridCols}`

const chargeCardClass =
  'border-border rounded-xl border bg-muted/15 p-3 sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0'

function ChargeColumnLabels() {
  return (
    <div className={`hidden gap-2 text-sm font-medium sm:grid ${chargeGridCols}`}>
      <span>Activity</span>
      <span>Category</span>
      <span>Rate</span>
      <span>Unit</span>
      <span aria-hidden className="invisible">
        Actions
      </span>
    </div>
  )
}

function FieldCaption({ children }: { children: string }) {
  return <span className="text-muted-foreground text-xs font-medium sm:hidden">{children}</span>
}

function RateInput({
  value,
  disabled,
  invalid,
  label,
  placeholder,
  onChange,
  onBlur,
  onEscape,
}: {
  value: string
  disabled: boolean
  invalid: boolean
  label: string
  placeholder?: string
  onChange: (value: string) => void
  onBlur?: () => void
  onEscape?: () => void
}) {
  return (
    <div className="relative w-full">
      <span className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm">
        ₹
      </span>
      <Input
        value={value}
        disabled={disabled}
        aria-invalid={invalid ? true : undefined}
        aria-label={label}
        placeholder={placeholder}
        inputMode="decimal"
        autoComplete="off"
        className="w-full pl-7"
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        onKeyDown={(event) => {
          if (event.key !== 'Escape' || !onEscape) return
          event.preventDefault()
          onEscape()
        }}
      />
    </div>
  )
}

function ChargeRow({ charge, onRemove }: { charge: Charge; onRemove: () => void }) {
  const save = useUpdateCharge(useFacilityOrgId())
  const statusUpdate = useUpdateCharge(useFacilityOrgId())
  const statusLabelId = useId()
  const [activity, setActivity] = useState(charge.activity)
  const [savedActivity, setSavedActivity] = useState(charge.activity)
  const [category, setCategory] = useState<ChargeCategory>(charge.category)
  const [savedCategory, setSavedCategory] = useState(charge.category)
  const [rate, setRate] = useState(() => formatRate(charge.rate))
  const [savedRate, setSavedRate] = useState(charge.rate)
  const [rateUnit, setRateUnit] = useState<ChargeRateUnit>(charge.rateUnit)
  const [savedRateUnit, setSavedRateUnit] = useState(charge.rateUnit)
  const [status, setStatus] = useState<ChargeStatus>(charge.status)
  const [savedStatus, setSavedStatus] = useState(charge.status)
  const [activityError, setActivityError] = useState<string | null>(null)
  const [rateError, setRateError] = useState<string | null>(null)
  const [rateDialogOpen, setRateDialogOpen] = useState(false)

  const trimmedActivity = activity.trim()
  const parsedRate = parseRate(rate)
  const activityChanged = trimmedActivity.length > 0 && trimmedActivity !== charge.activity
  const categoryChanged =
    category !== charge.category && isManageableChargeCategory(category)
  const rateChanged = parsedRate !== null && parsedRate !== charge.rate
  const rateUnitChanged = rateUnit !== charge.rateUnit
  const canSave =
    (activityChanged || categoryChanged || rateChanged || rateUnitChanged) &&
    trimmedActivity.length > 0 &&
    parsedRate !== null &&
    !save.isPending &&
    !statusUpdate.isPending

  const rowCategoryOptions =
    charge.category === 'FARMER_BILLING' || charge.category === 'POTATO_TRADING'
      ? [
          {
            value: charge.category,
            label: chargeCategoryLabels[charge.category],
          },
          ...categoryOptions,
        ]
      : categoryOptions

  if (charge.activity !== savedActivity) {
    setSavedActivity(charge.activity)
    if (trimmedActivity === savedActivity || trimmedActivity === charge.activity) {
      setActivity(charge.activity)
      setActivityError(null)
    }
  }

  if (charge.category !== savedCategory) {
    setSavedCategory(charge.category)
    if (category === savedCategory || category === charge.category) {
      setCategory(charge.category)
    }
  }

  if (charge.rate !== savedRate) {
    setSavedRate(charge.rate)
    if (parsedRate === savedRate || parsedRate === charge.rate) {
      setRate(formatRate(charge.rate))
      setRateError(null)
    }
  }

  if (charge.rateUnit !== savedRateUnit) {
    setSavedRateUnit(charge.rateUnit)
    if (rateUnit === savedRateUnit || rateUnit === charge.rateUnit) {
      setRateUnit(charge.rateUnit)
    }
  }

  if (charge.status !== savedStatus) {
    setSavedStatus(charge.status)
    setStatus(charge.status)
  }

  function buildUpdateInput(applyRateToPastEntries?: boolean): UpdateChargeInput | null {
    if (parsedRate === null) return null
    const input: UpdateChargeInput = {}
    if (trimmedActivity !== charge.activity) input.activity = trimmedActivity
    if (categoryChanged && isManageableChargeCategory(category)) input.category = category
    if (parsedRate !== charge.rate) input.rate = parsedRate
    if (rateUnit !== charge.rateUnit) input.rateUnit = rateUnit
    if (applyRateToPastEntries !== undefined) {
      input.applyRateToPastEntries = applyRateToPastEntries
    }
    return input
  }

  async function saveUpdate(input: UpdateChargeInput) {
    try {
      await save.mutateAsync({ chargeId: charge.id, input })
      setRateDialogOpen(false)
      toast.add({ type: 'success', title: 'Charge updated' })
    } catch (error) {
      if (error instanceof ApiError && error.code === 'activity_taken') {
        setActivityError(failureMessage(error, 'This activity is already used.'))
        return
      }
      toast.add({ type: 'error', title: failureMessage(error, 'Could not save charge') })
    }
  }

  async function commit() {
    if (!canSave || parsedRate === null) return
    if (rateChanged || rateUnitChanged) {
      setRateDialogOpen(true)
      return
    }
    const input = buildUpdateInput()
    if (!input) return
    await saveUpdate(input)
  }

  async function commitRateChoice(applyRateToPastEntries: boolean) {
    if (!canSave || parsedRate === null) return
    const input = buildUpdateInput(applyRateToPastEntries)
    if (!input) return
    await saveUpdate(input)
  }

  async function changeStatus(checked: boolean) {
    const next: ChargeStatus = checked ? 'active' : 'inactive'
    if (next === status || save.isPending || statusUpdate.isPending) return
    const previous = status
    setStatus(next)
    try {
      await statusUpdate.mutateAsync({ chargeId: charge.id, input: { status: next } })
      toast.add({
        type: 'success',
        title: next === 'active' ? 'Charge activated' : 'Charge deactivated',
      })
    } catch (error) {
      setStatus(previous)
      toast.add({ type: 'error', title: failureMessage(error, 'Could not update charge') })
    }
  }

  return (
    <div className={chargeCardClass}>
      <div className={chargeColumnsClass}>
        <div className="col-span-2 flex min-w-0 flex-col gap-1 sm:col-span-1 sm:gap-1.5">
          <FieldCaption>Activity</FieldCaption>
          <Input
            value={activity}
            disabled={save.isPending || statusUpdate.isPending}
            aria-invalid={activityError ? true : undefined}
            aria-label={`Activity ${charge.activity}`}
            autoComplete="off"
            onChange={(event) => {
              setActivity(event.target.value)
              setActivityError(null)
            }}
            onBlur={() => {
              if (activity.trim().length === 0) setActivityError('Enter an activity.')
            }}
            onKeyDown={(event) => {
              if (event.key !== 'Escape') return
              event.preventDefault()
              setActivity(charge.activity)
              setActivityError(null)
            }}
          />
          {activityError ? <FieldError errors={[{ message: activityError }]} /> : null}
        </div>
        <div className="flex min-w-0 flex-col gap-1 sm:gap-1.5">
          <FieldCaption>Category</FieldCaption>
          <Select
            items={rowCategoryOptions}
            value={category}
            onValueChange={(value) => {
              if (value === 'FARMER_BILLING' || isManageableChargeCategory(value)) {
                setCategory(value)
              }
            }}
          >
            <SelectTrigger
              className="border-border bg-background w-full border"
              disabled={save.isPending || statusUpdate.isPending}
              aria-label={`Category ${chargeCategoryLabels[charge.category]}`}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="start" alignItemWithTrigger={false}>
              {rowCategoryOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex min-w-0 flex-col gap-1 sm:gap-1.5">
          <FieldCaption>Rate</FieldCaption>
          <RateInput
            value={rate}
            disabled={save.isPending || statusUpdate.isPending}
            invalid={rateError !== null}
            label={`Rate for ${charge.activity}`}
            onChange={(value) => {
              setRate(value)
              setRateError(null)
            }}
            onBlur={() => {
              if (parseRate(rate) === null) setRateError(rateErrorMessage(rate))
            }}
            onEscape={() => {
              setRate(formatRate(charge.rate))
              setRateError(null)
            }}
          />
          {rateError ? <FieldError errors={[{ message: rateError }]} /> : null}
        </div>
        <div className="flex min-w-0 flex-col gap-1 sm:gap-1.5">
          <FieldCaption>Unit</FieldCaption>
          <Select
            items={rateUnitOptions}
            value={rateUnit}
            onValueChange={(value) => {
              if (isChargeRateUnit(value)) setRateUnit(value)
            }}
          >
            <SelectTrigger
              className="border-border bg-background w-full border"
              disabled={save.isPending || statusUpdate.isPending}
              aria-label={`Rate unit ${chargeRateUnitLabels[charge.rateUnit]}`}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="start" alignItemWithTrigger={false}>
              {rateUnitOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="col-span-2 flex w-full items-center justify-between gap-2 sm:col-span-1 sm:h-9 sm:justify-start">
          <div className="flex items-center gap-2">
            <span id={statusLabelId} className="text-muted-foreground text-sm">
              Active
            </span>
            <Switch
              checked={status === 'active'}
              disabled={save.isPending || statusUpdate.isPending}
              aria-labelledby={statusLabelId}
              onCheckedChange={(value) => {
                void changeStatus(value === true)
              }}
            />
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-9 shrink-0"
              aria-label={`Save ${charge.activity}`}
              disabled={!canSave}
              onClick={() => void commit()}
            >
              {save.isPending ? <LoaderCircleIcon className="animate-spin" /> : <SaveIcon />}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-9 shrink-0"
              aria-label={`Remove ${charge.activity}`}
              disabled={save.isPending || statusUpdate.isPending}
              onClick={onRemove}
            >
              <Trash2Icon />
            </Button>
          </div>
        </div>
      </div>

      <Dialog open={rateDialogOpen} onOpenChange={setRateDialogOpen}>
        <DialogContent showCloseButton={false} className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Update past charges?</DialogTitle>
            <DialogDescription>
              Do you want to update earlier entries with this new rate, or should the new rate apply
              only from now on?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="sm:flex-col sm:space-y-2 sm:justify-stretch">
            <Button
              type="button"
              disabled={save.isPending}
              onClick={() => void commitRateChoice(true)}
            >
              {save.isPending ? <LoaderCircleIcon className="animate-spin" /> : null}
              Update earlier entries
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={save.isPending}
              onClick={() => void commitRateChoice(false)}
            >
              Apply from now on
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={save.isPending}
              onClick={() => setRateDialogOpen(false)}
            >
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function ChargeDraft({ onDone, showLabels }: { onDone: () => void; showLabels: boolean }) {
  const create = useCreateCharge(useFacilityOrgId())
  const activityRef = useRef<HTMLInputElement>(null)
  const [activity, setActivity] = useState('')
  const [category, setCategory] = useState<ManageableChargeCategory>('INCOMING')
  const [rate, setRate] = useState('')
  const [rateUnit, setRateUnit] = useState<ChargeRateUnit>('bag')
  const [activityError, setActivityError] = useState<string | null>(null)
  const [rateError, setRateError] = useState<string | null>(null)
  const trimmedActivity = activity.trim()
  const parsedRate = parseRate(rate)
  const canSave = trimmedActivity.length > 0 && parsedRate !== null && !create.isPending

  useEffect(() => {
    activityRef.current?.focus()
  }, [])

  function cancel() {
    onDone()
  }

  async function commit() {
    if (trimmedActivity.length === 0 || parsedRate === null) {
      if (trimmedActivity.length === 0) setActivityError('Enter an activity.')
      if (parsedRate === null) setRateError(rateErrorMessage(rate))
      return
    }
    try {
      await create.mutateAsync({
        activity: trimmedActivity,
        category,
        rate: parsedRate,
        rateUnit,
      })
      toast.add({ type: 'success', title: 'Charge added' })
      onDone()
    } catch (error) {
      if (error instanceof ApiError && error.code === 'activity_taken') {
        setActivityError(failureMessage(error, 'This activity is already used.'))
        return
      }
      toast.add({ type: 'error', title: failureMessage(error, 'Could not add charge') })
    }
  }

  return (
    <div className="border-border rounded-xl border border-dashed bg-muted/15 p-3 sm:bg-transparent sm:px-0 sm:py-3">
      {showLabels ? <ChargeColumnLabels /> : null}
      <div className={chargeColumnsClass}>
        <div className="col-span-2 flex min-w-0 flex-col gap-1 sm:col-span-1 sm:gap-1.5">
          <FieldCaption>Activity</FieldCaption>
          <Input
            ref={activityRef}
            value={activity}
            disabled={create.isPending}
            aria-invalid={activityError ? true : undefined}
            aria-label="New activity"
            placeholder="Activity"
            autoComplete="off"
            onChange={(event) => {
              setActivity(event.target.value)
              setActivityError(null)
            }}
            onKeyDown={(event) => {
              if (event.key !== 'Escape') return
              event.preventDefault()
              cancel()
            }}
          />
          {activityError ? <FieldError errors={[{ message: activityError }]} /> : null}
        </div>
        <div className="flex min-w-0 flex-col gap-1 sm:gap-1.5">
          <FieldCaption>Category</FieldCaption>
          <Select
            items={categoryOptions}
            value={category}
            onValueChange={(value) => {
              if (isManageableChargeCategory(value)) setCategory(value)
            }}
          >
            <SelectTrigger
              className="border-border bg-background w-full border"
              disabled={create.isPending}
              aria-label="New category"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="start" alignItemWithTrigger={false}>
              {categoryOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex min-w-0 flex-col gap-1 sm:gap-1.5">
          <FieldCaption>Rate</FieldCaption>
          <RateInput
            value={rate}
            disabled={create.isPending}
            invalid={rateError !== null}
            label="New rate"
            placeholder="0.00"
            onChange={(value) => {
              setRate(value)
              setRateError(null)
            }}
            onEscape={cancel}
          />
          {rateError ? <FieldError errors={[{ message: rateError }]} /> : null}
        </div>
        <div className="flex min-w-0 flex-col gap-1 sm:gap-1.5">
          <FieldCaption>Unit</FieldCaption>
          <Select
            items={rateUnitOptions}
            value={rateUnit}
            onValueChange={(value) => {
              if (isChargeRateUnit(value)) setRateUnit(value)
            }}
          >
            <SelectTrigger
              className="border-border bg-background w-full border"
              disabled={create.isPending}
              aria-label="New rate unit"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="start" alignItemWithTrigger={false}>
              {rateUnitOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="col-span-2 flex w-full items-center justify-end sm:col-span-1 sm:h-9 sm:justify-start">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-9 shrink-0"
            aria-label="Save charge"
            disabled={!canSave}
            onClick={() => void commit()}
          >
            {create.isPending ? <LoaderCircleIcon className="animate-spin" /> : <SaveIcon />}
          </Button>
        </div>
      </div>
    </div>
  )
}

function RemoveChargeDialog({
  charge,
  open,
  onOpenChange,
}: {
  charge: Charge | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [serverError, setServerError] = useState<unknown>(null)
  const remove = useDeleteCharge(useFacilityOrgId())

  async function confirm() {
    if (!charge) return
    setServerError(null)
    try {
      await remove.mutateAsync(charge.id)
      toast.add({ type: 'success', title: 'Charge removed' })
      onOpenChange(false)
    } catch (error) {
      setServerError(error)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (remove.isPending) return
        if (!next) setServerError(null)
        onOpenChange(next)
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Remove {charge?.activity ?? 'this charge'}?</DialogTitle>
          <DialogDescription>This charge is removed.</DialogDescription>
        </DialogHeader>
        {serverError ? (
          <Alert variant="destructive">
            <AlertTitle>{errorTitle(serverError, 'Could not delete')}</AlertTitle>
            <AlertDescription>
              {errorDescription(serverError, 'Could not delete this charge.')}
            </AlertDescription>
          </Alert>
        ) : null}
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={remove.isPending}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            disabled={remove.isPending || !charge}
            onClick={() => void confirm()}
          >
            {remove.isPending ? <LoaderCircleIcon className="animate-spin" /> : null}
            {remove.isPending ? 'Removing…' : 'Remove'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function ChargesEmpty() {
  return (
    <div className="border-border flex flex-col items-center gap-2 rounded-2xl border border-dashed px-6 py-8 text-center">
      <div className="bg-muted text-foreground mb-1 flex size-10 items-center justify-center rounded-xl">
        <ReceiptIcon className="size-5" aria-hidden />
      </div>
      <p className="text-sm font-medium">No charges</p>
      <p className="text-muted-foreground max-w-sm text-sm">
        Add labour and other charges for this cold storage.
      </p>
    </div>
  )
}

export function ChargesSection({ organizationId }: { organizationId: string }) {
  const { data: charges = [] } = useCharges(organizationId)
  const [drafting, setDrafting] = useState(false)
  const [removing, setRemoving] = useState<Charge | null>(null)

  return (
    <FacilityOrgIdContext.Provider value={organizationId}>
    <>
      <div className="flex flex-col gap-4">
        {charges.length === 0 && !drafting ? <ChargesEmpty /> : null}
        {charges.length > 0 ? (
          <div className="flex flex-col gap-3">
            <ChargeColumnLabels />
            {charges.map((charge) => (
              <ChargeRow key={charge.id} charge={charge} onRemove={() => setRemoving(charge)} />
            ))}
          </div>
        ) : null}
        {drafting ? (
          <ChargeDraft showLabels={charges.length === 0} onDone={() => setDrafting(false)} />
        ) : null}
        <Button
          type="button"
          variant="outline"
          className="w-full"
          disabled={drafting}
          onClick={() => setDrafting(true)}
        >
          <PlusIcon />
          Add charge
        </Button>
      </div>
      <RemoveChargeDialog
        charge={removing}
        open={removing !== null}
        onOpenChange={(open) => {
          if (!open) setRemoving(null)
        }}
      />
    </>
    </FacilityOrgIdContext.Provider>
  )
}
