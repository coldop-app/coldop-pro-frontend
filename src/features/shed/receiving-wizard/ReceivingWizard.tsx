import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSelector } from '@tanstack/react-form'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { FormStepper } from '@/components/ui/form-stepper'
import { HistoryBackButton } from '@/components/layout/history-back-button'
import type { ComboboxOption } from '@/components/searchable-option-combobox'
import { CreateReceivingFormSkeleton } from '@/features/shed/components/create-receiving-form-skeleton'
import {
  getActiveSizesForCommodity,
  getBagSizeIdsForCommodity,
  getCommodityById,
  getDefaultCommodityId,
  resolveLabel,
  shouldShowCommoditySelect,
  toComboboxOptions,
} from '@/features/incoming/utils/incoming-preferences'
import { labourChargesFromForm } from '@/features/incoming/wizard/charges-form'
import { focusFirstInvalid } from '@/features/incoming/wizard/wizard-utils'
import { useCharges } from '@/features/settings/hooks/use-charges'
import { useCommodities } from '@/features/settings/hooks/use-commodities'
import { useFacilityPreferences } from '@/features/settings/hooks/use-facility-preferences'
import type { ColdStoragePreferences, Commodity } from '@/features/settings/types'
import { createReceivingGatePass } from '@/features/trading/api.ts'
import {
  useFacilityTradingLedgers,
  useNextReceivingGatePassNumber,
} from '@/features/trading/hooks.ts'
import type { TradingLedgerPicker } from '@/features/trading/api.ts'
import { shedDaybookQueryKey } from '@/features/shed-daybook/hooks/use-shed-daybook-entries'
import type { ReceivingFormSchemaConfig } from '@/features/shed/schemas/receiving-form-schema'
import { createReceivingFormSchema } from '@/features/shed/schemas/receiving-form-schema'
import { toCreateReceivingGatePassInput } from '@/features/shed/utils/to-create-receiving-gate-pass-input'
import { ReceivingChargesStep } from '@/features/shed/receiving-wizard/charges-step'
import {
  clearReceivingWizardDraft,
  useReceivingWizardDraft,
} from '@/features/shed/receiving-wizard/draft-store'
import { ReceivingDetailsStep } from '@/features/shed/receiving-wizard/details-step'
import {
  createEmptyReceivingWizardValues,
  receivingWizardFormOptions,
} from '@/features/shed/receiving-wizard/options'
import { ReceivingReviewStep } from '@/features/shed/receiving-wizard/review-step'
import {
  createReceivingWizardSchema,
  getFurthestStepIndex,
  STEPS,
  STEP_LABELS,
  type ReceivingWizardValues,
  type StepId,
} from '@/features/shed/receiving-wizard/schema'
import { ApiError } from '@/lib/api/client'
import { useAppForm } from '@/lib/form/form'
import { cn } from '@/lib/utils'
import { useSessionStore } from '@/stores/session-store'

function getReceivingDefaultCommodityId(commodities: Commodity[]): string {
  const potato = commodities.find((commodity) =>
    commodity.name.toLowerCase().includes('potato'),
  )
  if (potato) return potato.id
  return getDefaultCommodityId(commodities)
}

type Props = {
  step: StepId | undefined
  onStepChange: (step: StepId, options?: { replace?: boolean }) => void
  onComplete: () => Promise<void> | void
}

export function ReceivingWizard(props: Props) {
  const organizationId = useSessionStore((state) => state.activeOrganizationId)
  const preferencesQuery = useFacilityPreferences(organizationId)
  const commoditiesQuery = useCommodities(organizationId)
  const ledgersQuery = useFacilityTradingLedgers(organizationId)

  if (!organizationId) {
    return (
      <div className="mx-auto w-full max-w-4xl p-4">
        <p className="text-muted-foreground text-sm">
          Select a cold storage to create a receiving gate pass.
        </p>
      </div>
    )
  }

  const failed = [preferencesQuery, commoditiesQuery, ledgersQuery].find((query) => query.isError)
  if (failed) {
    const message =
      failed.error instanceof ApiError && failed.error.message
        ? failed.error.message
        : 'Could not load the data needed for a receiving gate pass.'
    return (
      <div className="mx-auto flex w-full max-w-4xl flex-col items-start gap-3 p-4">
        <p role="alert" className="text-destructive text-sm">
          {message}
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            for (const query of [preferencesQuery, commoditiesQuery, ledgersQuery]) {
              if (query.isError) void query.refetch()
            }
          }}
        >
          Try again
        </Button>
      </div>
    )
  }

  if (!preferencesQuery.data || !commoditiesQuery.data || !ledgersQuery.data) {
    return <CreateReceivingFormSkeleton />
  }

  return (
    <ReceivingWizardForm
      {...props}
      organizationId={organizationId}
      coldStoragePreferences={preferencesQuery.data}
      commodities={commoditiesQuery.data}
      ledgers={ledgersQuery.data}
    />
  )
}

type FormProps = Props & {
  organizationId: string
  coldStoragePreferences: ColdStoragePreferences
  commodities: Commodity[]
  ledgers: TradingLedgerPicker[]
}

function ReceivingWizardForm({
  step,
  onStepChange,
  onComplete,
  organizationId,
  coldStoragePreferences,
  commodities,
  ledgers,
}: FormProps) {
  const [todayIso] = useState(() => new Date().toISOString())
  const queryClient = useQueryClient()
  const chargesQuery = useCharges(organizationId)
  const charges = chargesQuery.data
  const { data: nextGatePass, isPending: isNextGatePassPending } =
    useNextReceivingGatePassNumber(organizationId)

  const activeCommodities = useMemo(
    () => commodities.filter((commodity) => commodity.active),
    [commodities],
  )
  const initialCommodityId = getReceivingDefaultCommodityId(activeCommodities)
  const showCommoditySelect = shouldShowCommoditySelect(activeCommodities)

  const [selectedCommodityId, setSelectedCommodityId] = useState(initialCommodityId)
  const resolvedCommodityId = selectedCommodityId || initialCommodityId

  const schemaConfig = useMemo<ReceivingFormSchemaConfig>(
    () => ({
      bagSizes: getBagSizeIdsForCommodity(
        getCommodityById(activeCommodities, resolvedCommodityId),
      ),
      requireWeight: false,
    }),
    [activeCommodities, resolvedCommodityId],
  )

  const detailsSchema = useMemo(
    () => createReceivingFormSchema(schemaConfig),
    [schemaConfig],
  )
  const wizardSchema = useMemo(
    () => createReceivingWizardSchema(schemaConfig),
    [schemaConfig],
  )
  const wizardSchemaRef = useRef(wizardSchema)
  wizardSchemaRef.current = wizardSchema

  const [defaultValues, setDefaultValues] = useState(() => {
    const draft = useReceivingWizardDraft.getState().values
    const hasDraft =
      useReceivingWizardDraft.getState().savedAt > 0 &&
      (draft.receivingDetails.tradingLedgerId !== '' ||
        draft.receivingDetails.shedOptionId !== '' ||
        draft.receivingDetails.varietyId !== '' ||
        draft.charges.selectedIds.length > 0 ||
        draft.receivingDetails.quantities.some((row) => (row.qty ?? 0) > 0))

    if (hasDraft) return draft
    return createEmptyReceivingWizardValues(todayIso, {
      commodityId: initialCommodityId,
      bagSizeIds: getBagSizeIdsForCommodity(
        getCommodityById(activeCommodities, initialCommodityId),
      ),
    })
  })

  useEffect(() => {
    const draftCommodityId = defaultValues.receivingDetails.commodityId
    if (draftCommodityId) setSelectedCommodityId(draftCommodityId)
  }, [defaultValues.receivingDetails.commodityId])

  const saveValues = useReceivingWizardDraft((s) => s.saveValues)
  const saveStep = useReceivingWizardDraft((s) => s.saveStep)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [wizardResetKey, setWizardResetKey] = useState(0)
  const skipDraftPersistRef = useRef(false)

  const form = useAppForm({
    ...receivingWizardFormOptions,
    defaultValues,
    validators: {
      onDynamic: ({ value }) => {
        const result = wizardSchemaRef.current.safeParse(value)
        if (result.success) return undefined
        return result.error.issues.map((issue) => issue.message)
      },
    },
    onSubmitInvalid: ({ value }) => {
      onStepChange(STEPS[getFurthestStepIndex(value, detailsSchema)])
      focusFirstInvalid()
    },
    onSubmit: async ({ value }) => {
      setSubmitError(null)
      let payload: ReceivingWizardValues
      try {
        payload = wizardSchemaRef.current.parse(value)
      } catch {
        setSubmitError('Some details are invalid. Review each step and try again.')
        return
      }

      const activeShedIds = new Set(
        (charges ?? [])
          .filter((charge) => charge.category === 'SHED' && charge.status === 'active')
          .map((charge) => charge.id),
      )
      const chargeIds = payload.charges.selectedIds.filter((id) => activeShedIds.has(id))
      const input = toCreateReceivingGatePassInput(
        organizationId,
        payload.receivingDetails,
        labourChargesFromForm(payload.charges, chargeIds),
      )

      setIsSubmitting(true)
      try {
        await createReceivingGatePass(input)
        await queryClient.invalidateQueries({ queryKey: shedDaybookQueryKey })
        await queryClient.invalidateQueries({ queryKey: ['trading', 'receiving'] })
      } catch (error) {
        setSubmitError(
          error instanceof ApiError && error.message
            ? error.message
            : error instanceof Error && error.message
              ? error.message
              : 'We could not create the receiving gate pass. Please try again.',
        )
        return
      } finally {
        setIsSubmitting(false)
      }

      skipDraftPersistRef.current = true
      clearReceivingWizardDraft()
      await onComplete()
    },
  })

  useEffect(() => {
    const subscription = form.store.subscribe(() => {
      if (skipDraftPersistRef.current) return
      saveValues(form.store.state.values)
    })
    return () => {
      subscription.unsubscribe()
    }
  }, [form.store, saveValues])

  const furthest = useSelector(form.store, (s) => getFurthestStepIndex(s.values, detailsSchema))
  const requested = step ?? useReceivingWizardDraft.getState().step
  const requestedIndex = STEPS.indexOf(requested)
  const activeStep = STEPS[Math.min(requestedIndex === -1 ? 0 : requestedIndex, furthest)]

  useEffect(() => {
    if (activeStep !== step) onStepChange(activeStep, { replace: true })
  }, [activeStep, step, onStepChange])

  useEffect(() => {
    if (skipDraftPersistRef.current) return
    saveStep(activeStep)
  }, [activeStep, saveStep])

  const headingRef = useRef<HTMLHeadingElement>(null)
  const previousStep = useRef(activeStep)
  useEffect(() => {
    if (previousStep.current === activeStep) return
    previousStep.current = activeStep
    headingRef.current?.focus()
  }, [activeStep])

  const ledgerOptions = useMemo<ComboboxOption[]>(
    () =>
      ledgers.map((row) => ({
        id: row.id,
        label: row.phone ? `${row.name} · ${row.phone}` : row.name,
      })),
    [ledgers],
  )
  const activeShedOptions = useMemo(
    () => coldStoragePreferences.shedOptions.filter((option) => option.active),
    [coldStoragePreferences.shedOptions],
  )
  const shedOptions = useMemo(() => toComboboxOptions(activeShedOptions), [activeShedOptions])
  const commodityOptions = useMemo(
    () => toComboboxOptions(activeCommodities),
    [activeCommodities],
  )
  const selectedCommodity = useMemo(
    () => getCommodityById(activeCommodities, resolvedCommodityId),
    [activeCommodities, resolvedCommodityId],
  )
  const varietyOptions = useMemo(
    () =>
      toComboboxOptions((selectedCommodity?.varieties ?? []).filter((variety) => variety.active)),
    [selectedCommodity],
  )
  const bagSizeOptions = useMemo(
    () =>
      getActiveSizesForCommodity(selectedCommodity).map((size) => ({
        id: size.id,
        label: size.name,
      })),
    [selectedCommodity],
  )
  const bagSizeLabelById = useMemo(
    () => new Map(bagSizeOptions.map((option) => [option.id, option.label])),
    [bagSizeOptions],
  )

  const getPartyLabel = useCallback(
    (tradingLedgerId: string) =>
      ledgerOptions.find((option) => option.id === tradingLedgerId)?.label ?? tradingLedgerId,
    [ledgerOptions],
  )

  const getBagSizeIds = useCallback(
    (commodityId: string) =>
      getBagSizeIdsForCommodity(getCommodityById(activeCommodities, commodityId)),
    [activeCommodities],
  )

  const activeIndex = STEPS.indexOf(activeStep)
  const stepperSteps = STEPS.map((id) => ({ id, label: STEP_LABELS[id] }))

  const goNext = useCallback(() => {
    const next = STEPS[Math.min(activeIndex + 1, STEPS.length - 1)]
    onStepChange(next)
  }, [activeIndex, onStepChange])

  const goBack = useCallback(() => {
    const prev = STEPS[Math.max(activeIndex - 1, 0)]
    onStepChange(prev)
  }, [activeIndex, onStepChange])

  const submitCurrentStep = useCallback(() => {
    if (activeStep === 'receivingDetails') {
      const el = document.getElementById('receiving-details-step') as HTMLFormElement | null
      el?.requestSubmit()
      return
    }
    if (activeStep === 'charges') {
      const el = document.getElementById('receiving-charges-step') as HTMLFormElement | null
      el?.requestSubmit()
      return
    }
    const el = document.getElementById('receiving-review-step') as HTMLFormElement | null
    el?.requestSubmit()
  }, [activeStep])

  const handleReset = useCallback(() => {
    skipDraftPersistRef.current = true

    const resetValues = createEmptyReceivingWizardValues(new Date().toISOString(), {
      commodityId: initialCommodityId,
      bagSizeIds: getBagSizeIds(initialCommodityId),
    })

    setDefaultValues(resetValues)
    form.reset(resetValues)
    setSelectedCommodityId(resetValues.receivingDetails.commodityId || initialCommodityId)
    setSubmitError(null)
    setWizardResetKey((key) => key + 1)
    clearReceivingWizardDraft()
    onStepChange('receivingDetails', { replace: true })

    queueMicrotask(() => {
      skipDraftPersistRef.current = false
    })
  }, [form, getBagSizeIds, initialCommodityId, onStepChange])

  const isBusy = form.state.isSubmitting || isSubmitting
  const nextGatePassLabel = nextGatePass
    ? `#${nextGatePass.gatePassNumber.toLocaleString('en-IN')}`
    : isNextGatePassPending
      ? '…'
      : 'New'

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="mx-auto flex w-full max-w-7xl min-h-0 flex-1 flex-col gap-3 p-4 pb-[calc(5.5rem+var(--mobile-tab-bar-clearance,0px))] md:pb-4">
        <HistoryBackButton fallbackTo="/shed" className="hidden md:inline-flex" />

        <Card className="flex min-h-0 w-full flex-1 flex-col shadow-sm">
          <CardHeader className="bg-muted/30 space-y-4 border-b px-4 pb-5 sm:px-6">
            <div className="flex items-start gap-3 md:hidden">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="mt-0.5 shrink-0"
                onClick={() => {
                  if (activeIndex === 0) {
                    window.history.back()
                    return
                  }
                  goBack()
                }}
                aria-label={activeIndex === 0 ? 'Go back' : 'Previous step'}
              >
                <ArrowLeft className="size-5" />
              </Button>
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                  Receiving gate pass{' '}
                  <span className="text-primary tabular-nums">{nextGatePassLabel}</span>
                </p>
                <p className="font-heading text-xl font-semibold tracking-tight">
                  {STEP_LABELS[activeStep]}
                </p>
              </div>
            </div>

            <div className="hidden md:block">
              <CardTitle className="font-heading text-xl font-semibold tracking-tight sm:text-2xl">
                Receiving gate pass{' '}
                <span className="text-primary tabular-nums">{nextGatePassLabel}</span>
              </CardTitle>
              <CardDescription className="mt-1.5">
                Receive company-owned stock against a trading ledger in three steps.
              </CardDescription>
            </div>

            <h1 ref={headingRef} tabIndex={-1} className="font-heading sr-only outline-none">
              {STEP_LABELS[activeStep]}
            </h1>

            <FormStepper
              steps={stepperSteps}
              currentIndex={activeIndex}
              furthestIndex={furthest}
              onStepSelect={(index) => onStepChange(STEPS[index])}
            />
          </CardHeader>

          <CardContent className="min-h-0 flex-1 overflow-y-auto px-4 pt-6 pb-6 sm:px-6">
            {submitError ? (
              <p role="alert" className="text-destructive mb-4 text-sm">
                {submitError}
              </p>
            ) : null}

            {activeStep === 'receivingDetails' ? (
              <ReceivingDetailsStep
                key={`details-${wizardResetKey}`}
                form={form as never}
                onNext={goNext}
                ledgerOptions={ledgerOptions}
                commodityOptions={commodityOptions}
                varietyOptions={varietyOptions}
                shedOptions={shedOptions}
                bagSizeOptions={bagSizeOptions}
                showCommoditySelect={showCommoditySelect}
                schemaConfig={schemaConfig}
                onCommodityChange={setSelectedCommodityId}
                getBagSizeIdsForCommodity={getBagSizeIds}
              />
            ) : null}

            {activeStep === 'charges' ? (
              <ReceivingChargesStep
                key={`charges-${wizardResetKey}`}
                form={form as never}
                onNext={goNext}
              />
            ) : null}

            {activeStep === 'review' ? (
              <form.Subscribe
                key={`review-${wizardResetKey}`}
                selector={(state) => state.values.receivingDetails}
              >
                {(details) => (
                  <ReceivingReviewStep
                    form={form as never}
                    onEdit={onStepChange}
                    partyLabel={getPartyLabel(details.tradingLedgerId)}
                    commodityLabel={resolveLabel(commodityOptions, details.commodityId)}
                    varietyLabel={resolveLabel(varietyOptions, details.varietyId)}
                    shedLabel={resolveLabel(shedOptions, details.shedOptionId)}
                    bagSizeLabelById={bagSizeLabelById}
                    showCommodity={showCommoditySelect}
                    schemaConfig={schemaConfig}
                  />
                )}
              </form.Subscribe>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <div
        className={cn(
          'border-border/60 bg-background/95 supports-backdrop-filter:bg-background/80 fixed inset-x-0 z-40 border-t backdrop-blur md:static md:z-auto md:mx-auto md:mt-0 md:mb-4 md:w-full md:max-w-7xl md:border-0 md:bg-transparent md:px-4 md:backdrop-blur-none',
        )}
        style={{
          bottom: 'var(--mobile-tab-bar-clearance, 0px)',
        }}
      >
        <div className="flex items-center justify-between gap-3 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:rounded-xl md:border md:px-4 md:py-3 md:pb-3">
          <Button
            type="button"
            variant="outline"
            disabled={activeIndex === 0 || isBusy}
            onClick={goBack}
            className="min-w-24"
          >
            Back
          </Button>
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              disabled={isBusy}
              onClick={handleReset}
              className="min-w-24"
            >
              Reset form
            </Button>
            <Button
              type="button"
              disabled={isBusy}
              onClick={submitCurrentStep}
              className="min-w-28"
            >
              {activeStep === 'review' ? (isBusy ? 'Submitting…' : 'Confirm & submit') : 'Next'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
