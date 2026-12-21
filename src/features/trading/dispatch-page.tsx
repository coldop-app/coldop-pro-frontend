import { useMemo, useState } from 'react'
import { getRouteApi, useNavigate } from '@tanstack/react-router'

import { DatePickerInput } from '@/components/date-picker'
import { HistoryBackButton } from '@/components/layout/history-back-button'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { FormStepper } from '@/components/ui/form-stepper'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { parseDateKey, toDateKey } from '@/features/finances/shared/date-keys'
import { useThekedarLedgers } from '@/features/incoming/hooks/use-thekedar-ledgers'
import { useCharges } from '@/features/settings/hooks/use-charges'
import { createTradingDispatch } from '@/features/trading/api.ts'
import {
  useFacilityTradingLedgers,
  useTradingDispatchLots,
} from '@/features/trading/hooks.ts'
import {
  TradingComboboxField,
  TradingSelectField,
  tradingErrorMessage,
} from '@/features/trading/ui.tsx'
import { TRUCK_NUMBER_MAX_LENGTH } from '@/lib/form-utils'
import { cn } from '@/lib/utils'
import { useSessionStore } from '@/stores/session-store'

export const TRADING_DISPATCH_STEPS = ['details', 'lots', 'charges', 'review'] as const
export type TradingDispatchStep = (typeof TRADING_DISPATCH_STEPS)[number]

const STEP_LABELS: Record<TradingDispatchStep, string> = {
  details: 'Details',
  lots: 'Graded lot',
  charges: 'Charges',
  review: 'Review',
}

const routeApi = getRouteApi('/_authenticated/shed/trading-dispatch-new')

function todayKey() {
  return toDateKey(new Date())
}

export function TradingDispatchPage() {
  const organizationId = useSessionStore((state) => state.activeOrganizationId)
  const navigate = useNavigate()
  const routeNavigate = routeApi.useNavigate()
  const { step } = routeApi.useSearch()
  const activeStep: TradingDispatchStep = step ?? 'details'
  const activeStepIndex = TRADING_DISPATCH_STEPS.indexOf(activeStep)

  const ledgers = useFacilityTradingLedgers(organizationId)
  const charges = useCharges(organizationId)
  const thekedars = useThekedarLedgers(organizationId)
  const [tradingLedgerId, setTradingLedgerId] = useState('')
  const [entryDate, setEntryDate] = useState(todayKey())
  const [truckNumber, setTruckNumber] = useState('')
  const lots = useTradingDispatchLots(organizationId, tradingLedgerId || undefined)
  const [sourceLotId, setSourceLotId] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [chargeId, setChargeId] = useState('')
  const [thekedarId, setThekedarId] = useState('')
  const [pending, setPending] = useState(false)

  const shedCharges = (charges.data ?? []).filter(
    (row) => row.category === 'SHED' && row.status === 'active',
  )
  const selectedLot = (lots.data ?? []).find((row) => row.sourceLotId === sourceLotId)
  const ledgerLabel =
    (ledgers.data ?? []).find((row) => row.id === tradingLedgerId)?.name ?? '—'
  const chargeLabel =
    shedCharges.find((row) => row.id === chargeId)?.activity ?? 'No shed charge'
  const thekedarLabel =
    (thekedars.data ?? []).find((row) => row.id === thekedarId)?.name ?? '—'

  const detailsReady =
    Boolean(tradingLedgerId) && Boolean(truckNumber.trim()) && Boolean(entryDate)
  const lotsReady = Boolean(sourceLotId) && Number(quantity) > 0 && Number.isInteger(Number(quantity))
  const chargesReady = !chargeId || Boolean(thekedarId)
  const furthestIndex = detailsReady ? (lotsReady ? (chargesReady ? 3 : 2) : 1) : 0

  const partyOptions = useMemo(
    () =>
      (ledgers.data ?? []).map((row) => ({
        id: row.id,
        label: row.phone ? `${row.name} · ${row.phone}` : row.name,
      })),
    [ledgers.data],
  )

  function goToStep(next: TradingDispatchStep, options?: { replace?: boolean }) {
    void routeNavigate({ search: { step: next }, replace: options?.replace })
  }

  function resetForm() {
    setTradingLedgerId('')
    setEntryDate(todayKey())
    setTruckNumber('')
    setSourceLotId('')
    setQuantity('1')
    setChargeId('')
    setThekedarId('')
    goToStep('details', { replace: true })
  }

  function goBack() {
    if (activeStep === 'lots') goToStep('details')
    if (activeStep === 'charges') goToStep('lots')
    if (activeStep === 'review') goToStep('charges')
  }

  function goNext() {
    if (activeStep === 'details') {
      if (!detailsReady) {
        toast.add({ type: 'error', title: 'Select a trading ledger, date, and truck number.' })
        return
      }
      goToStep('lots')
      return
    }
    if (activeStep === 'lots') {
      if (!lotsReady) {
        toast.add({ type: 'error', title: 'Select a graded lot and a whole-number quantity.' })
        return
      }
      if (selectedLot && Number(quantity) > selectedLot.remaining) {
        toast.add({
          type: 'error',
          title: `This lot has ${selectedLot.remaining.toLocaleString('en-IN')} bags remaining.`,
        })
        return
      }
      goToStep('charges')
      return
    }
    if (activeStep === 'charges') {
      if (!chargesReady) {
        toast.add({ type: 'error', title: 'Select a thekedar for the shed charge.' })
        return
      }
      goToStep('review')
    }
  }

  function submit() {
    if (!organizationId || !detailsReady || !lotsReady || !chargesReady) {
      toast.add({ type: 'error', title: 'Review the form before submitting.' })
      return
    }
    setPending(true)
    void createTradingDispatch({
      organizationId,
      tradingLedgerId,
      entryDate,
      fromLocation: 'Shed',
      toLocation: 'Buyer',
      truckNumber,
      allocations: [{ sourceLotId, quantityIssued: Number(quantity) }],
      charges: chargeId
        ? [
            {
              chargeId,
              quantity: Number(quantity),
              labourThekedarLedgerId: thekedarId,
            },
          ]
        : [],
    })
      .then(() => {
        toast.add({ type: 'success', title: 'Trading dispatch posted' })
        void navigate({ to: '/shed' })
      })
      .catch((error: unknown) => {
        toast.add({
          type: 'error',
          title: tradingErrorMessage(error, 'Could not post trading dispatch'),
        })
      })
      .finally(() => setPending(false))
  }

  if (!organizationId) {
    return (
      <div className="mx-auto w-full max-w-4xl p-4">
        <p className="text-muted-foreground text-sm">
          Select a cold storage to create a trading dispatch.
        </p>
      </div>
    )
  }

  if (ledgers.isPending || charges.isPending) {
    return (
      <div className="mx-auto grid w-full max-w-4xl gap-3 p-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-72" />
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-3 p-4 pb-28 md:pb-4">
      <HistoryBackButton fallbackTo="/shed" />
      <div className="flex w-full flex-col gap-4">
        <Card>
          <CardHeader className="border-b">
            <CardTitle>New trading dispatch</CardTitle>
            <CardDescription>
              Dispatch graded company stock for the selected trading ledger.
            </CardDescription>
            <FormStepper
              steps={TRADING_DISPATCH_STEPS.map((id) => ({
                id,
                label: STEP_LABELS[id],
              }))}
              currentIndex={activeStepIndex}
              furthestIndex={furthestIndex}
              onStepSelect={(index) => {
                const next = TRADING_DISPATCH_STEPS[index]
                if (!next || index > furthestIndex) return
                goToStep(next)
              }}
            />
          </CardHeader>
          <CardContent className="p-4 sm:p-6">
            {activeStep === 'details' ? (
              <FieldGroup className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <TradingComboboxField
                  id="dispatch-ledger"
                  label="Trading ledger"
                  value={tradingLedgerId}
                  onValueChange={(value) => {
                    setTradingLedgerId(value)
                    setSourceLotId('')
                  }}
                  placeholder="Search parties…"
                  emptyMessage="No trading ledgers found."
                  options={partyOptions}
                />
                <Field>
                  <DatePickerInput
                    id="dispatch-date"
                    label="Date"
                    value={parseDateKey(entryDate)}
                    onChange={(date) => setEntryDate(date ? toDateKey(date) : todayKey())}
                  />
                </Field>
                <Field className="md:col-span-2">
                  <FieldLabel htmlFor="dispatch-truck">Truck number</FieldLabel>
                  <Input
                    id="dispatch-truck"
                    value={truckNumber}
                    maxLength={TRUCK_NUMBER_MAX_LENGTH}
                    onChange={(event) => setTruckNumber(event.target.value)}
                    required
                  />
                </Field>
              </FieldGroup>
            ) : null}

            {activeStep === 'lots' ? (
              <FieldGroup className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <TradingSelectField
                  id="dispatch-lot"
                  label="Graded lot"
                  value={sourceLotId}
                  onValueChange={setSourceLotId}
                  placeholder={
                    tradingLedgerId ? 'Select graded lot' : 'Select a ledger first'
                  }
                  disabled={!tradingLedgerId}
                  options={(lots.data ?? []).map((row) => ({
                    value: row.sourceLotId,
                    label: `${row.varietyName} ${row.sizeLabel} · ${row.remaining}`,
                  }))}
                />
                <Field>
                  <FieldLabel htmlFor="dispatch-qty">Quantity</FieldLabel>
                  <Input
                    id="dispatch-qty"
                    inputMode="numeric"
                    value={quantity}
                    onChange={(event) => setQuantity(event.target.value)}
                  />
                </Field>
                {lots.isPending ? <Skeleton className="h-4 w-40 md:col-span-2" /> : null}
                {tradingLedgerId && (lots.data ?? []).length === 0 && !lots.isPending ? (
                  <p className="text-muted-foreground text-sm md:col-span-2">
                    This ledger has no graded company stock in the shed.
                  </p>
                ) : null}
              </FieldGroup>
            ) : null}

            {activeStep === 'charges' ? (
              <FieldGroup className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <TradingSelectField
                  id="dispatch-charge"
                  label="Shed charges"
                  value={chargeId}
                  onValueChange={(value) => {
                    setChargeId(value)
                    if (!value) setThekedarId('')
                  }}
                  placeholder="Optional shed charge"
                  options={shedCharges.map((row) => ({
                    value: row.id,
                    label: row.activity,
                  }))}
                />
                <TradingSelectField
                  id="dispatch-thekedar"
                  label="Thekedar"
                  value={thekedarId}
                  onValueChange={setThekedarId}
                  placeholder={chargeId ? 'Select thekedar' : 'Select a charge first'}
                  disabled={!chargeId}
                  options={(thekedars.data ?? []).map((row) => ({
                    value: row.id,
                    label: row.name,
                  }))}
                />
              </FieldGroup>
            ) : null}

            {activeStep === 'review' ? (
              <dl className="grid gap-3 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Trading ledger</dt>
                  <dd className="font-medium">{ledgerLabel}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Date</dt>
                  <dd className="font-medium">{entryDate}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Truck</dt>
                  <dd className="font-medium">{truckNumber}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Graded lot</dt>
                  <dd className="font-medium">
                    {selectedLot
                      ? `${selectedLot.varietyName} ${selectedLot.sizeLabel}`
                      : '—'}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Quantity</dt>
                  <dd className="font-medium tabular-nums">{quantity}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Shed charge</dt>
                  <dd className="font-medium">{chargeLabel}</dd>
                </div>
                {chargeId ? (
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted-foreground">Thekedar</dt>
                    <dd className="font-medium">{thekedarLabel}</dd>
                  </div>
                ) : null}
              </dl>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <div
        className={cn(
          'border-border/60 bg-background/95 supports-backdrop-filter:bg-background/80 fixed inset-x-0 z-40 border-t backdrop-blur md:static md:z-auto md:mx-auto md:mt-0 md:mb-4 md:w-full md:max-w-4xl md:border-0 md:bg-transparent md:px-0 md:backdrop-blur-none',
        )}
        style={{
          bottom: 'var(--mobile-tab-bar-clearance, 0px)',
        }}
      >
        <div className="flex items-center justify-between gap-3 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:rounded-xl md:border md:px-4 md:py-3 md:pb-3">
          <Button
            type="button"
            variant="outline"
            disabled={activeStepIndex === 0 || pending}
            onClick={goBack}
            className="min-w-24"
          >
            Back
          </Button>
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={resetForm}
              className="min-w-24"
            >
              Reset form
            </Button>
            <Button
              type="button"
              disabled={pending}
              onClick={() => {
                if (activeStep === 'review') submit()
                else goNext()
              }}
              className="min-w-28"
            >
              {activeStep === 'review' ? (pending ? 'Submitting…' : 'Confirm & submit') : 'Next'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
