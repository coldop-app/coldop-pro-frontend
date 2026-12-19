import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSelector } from '@tanstack/react-form'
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
import { Skeleton } from '@/components/ui/skeleton'
import type { ComboboxOption } from '@/components/searchable-option-combobox'
import { labourChargesFromForm } from '@/features/incoming/wizard/charges-form'
import { CreateShedFormSkeleton } from '@/features/shed/components/create-shed-form-skeleton'
import { useCreateStorageToShed } from '@/features/shed/hooks/use-create-storage-to-shed'
import { useNextStorageToShedNumber } from '@/features/shed/hooks/use-next-storage-to-shed-number'
import { useUpdateStorageToShed } from '@/features/shed/hooks/use-update-storage-to-shed'
import type { ShedFormSchemaConfig } from '@/features/shed/schemas/shed-form-schema'
import { createShedFormSchema } from '@/features/shed/schemas/shed-form-schema'
import type { ShedUiIncomingPass, StorageToShedDetails } from '@/features/shed/types'
import { toCreateStorageToShedInput } from '@/features/shed/utils/to-create-storage-to-shed-input'
import {
  restoreQtyBySourceLotId,
  toEditShedWizardValues,
} from '@/features/shed/utils/to-edit-shed-wizard-values'
import { toUpdateStorageToShedInput } from '@/features/shed/utils/to-update-storage-to-shed-input'
import { ShedChargesStep } from '@/features/shed/wizard/charges-step'
import {
  clearShedWizardDraft,
  hasMeaningfulDraft,
  readShedWizardDraft,
  shedDraftKey,
  useShedWizardDrafts,
} from '@/features/shed/wizard/draft-store'
import { ShedFarmerBillingStep } from '@/features/shed/wizard/farmer-billing-step'
import {
  createEmptyShedWizardValues,
  shedWizardFormOptions,
} from '@/features/shed/wizard/options'
import { ShedReviewStep } from '@/features/shed/wizard/review-step'
import {
  createShedWizardSchema,
  getFurthestStepIndex,
  STEPS,
  STEP_LABELS,
  type ShedWizardValues,
  type StepId,
} from '@/features/shed/wizard/schema'
import { ShedDetailsStep } from '@/features/shed/wizard/shed-details-step'
import { resolveLabel, toComboboxOptions } from '@/features/incoming/utils/incoming-preferences'
import { focusFirstInvalid } from '@/features/incoming/wizard/wizard-utils'
import { useFarmers } from '@/features/people/hooks/use-farmers'
import { toFarmerStorageLink } from '@/features/people/map-farmer'
import { useCharges } from '@/features/settings/hooks/use-charges'
import { useFacilityPreferences } from '@/features/settings/hooks/use-facility-preferences'
import type { ColdStoragePreferences } from '@/features/settings/types'
import type { StorageGatePass } from '@/features/transfer-stock/types/storage-gate-pass'
import { ApiError } from '@/lib/api/client'
import { useAppForm } from '@/lib/form/form'
import { cn } from '@/lib/utils'
import { useSessionStore } from '@/stores/session-store'

type Props = {
  step: StepId | undefined
  onStepChange: (step: StepId, options?: { replace?: boolean }) => void
  onComplete: () => Promise<void> | void
  /** Edit mode: prefill from an existing posted gate pass. */
  mode?: 'create' | 'edit'
  editGatePass?: StorageToShedDetails
}

export function ShedWizard(props: Props) {
  const mode = props.mode ?? 'create'
  const organizationId = useSessionStore((state) => state.activeOrganizationId)
  const preferencesQuery = useFacilityPreferences(organizationId)
  const farmersQuery = useFarmers(organizationId)

  if (!organizationId) {
    return (
      <div className="mx-auto w-full max-w-4xl p-4">
        <p className="text-muted-foreground text-sm">
          Select a cold storage to {mode === 'edit' ? 'edit' : 'create'} a shed gate pass.
        </p>
      </div>
    )
  }

  const failed = [preferencesQuery, farmersQuery].find((query) => query.isError)
  if (failed) {
    const message =
      failed.error instanceof ApiError && failed.error.message
        ? failed.error.message
        : 'Could not load the data needed for a shed gate pass.'
    return (
      <div className="mx-auto flex w-full max-w-4xl flex-col items-start gap-3 p-4">
        <p role="alert" className="text-destructive text-sm">
          {message}
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            for (const query of [preferencesQuery, farmersQuery]) {
              if (query.isError) void query.refetch()
            }
          }}
        >
          Try again
        </Button>
      </div>
    )
  }

  if (!preferencesQuery.data || !farmersQuery.data) {
    return <CreateShedFormSkeleton />
  }

  return (
    <ShedWizardForm
      {...props}
      mode={mode}
      organizationId={organizationId}
      coldStoragePreferences={preferencesQuery.data}
      farmers={farmersQuery.data}
    />
  )
}

type FormProps = Props & {
  mode: 'create' | 'edit'
  organizationId: string
  coldStoragePreferences: ColdStoragePreferences
  farmers: NonNullable<ReturnType<typeof useFarmers>['data']>
}

/** Drop draft references that no longer exist (e.g. a deleted farmer). */
function sanitizeDraftValues(
  draft: ShedWizardValues,
  activeFarmerIds: Set<string>,
): ShedWizardValues {
  if (draft.shedDetails.farmerAccountId === '') return draft
  if (activeFarmerIds.has(draft.shedDetails.farmerAccountId)) return draft
  return {
    ...draft,
    shedDetails: {
      ...draft.shedDetails,
      farmerAccountId: '',
      commodityId: '',
      stockFilterOptionId: '',
      allocations: {},
    },
  }
}

function ShedWizardForm({
  step,
  onStepChange,
  onComplete,
  mode,
  editGatePass,
  organizationId,
  coldStoragePreferences,
  farmers,
}: FormProps) {
  const isEdit = mode === 'edit' && editGatePass != null
  const userId = useSessionStore((state) => state.user?.id)
  const draftKey = shedDraftKey(organizationId, userId)
  const [todayIso] = useState(() => new Date().toISOString())
  const chargesQuery = useCharges(organizationId)
  const charges = chargesQuery.data
  const createStorageToShed = useCreateStorageToShed(organizationId)
  const updateStorageToShed = useUpdateStorageToShed(organizationId)
  const { data: nextGatePass, isPending: isNextGatePassPending } =
    useNextStorageToShedNumber(isEdit ? null : organizationId)
  const nextGatePassLabel =
    isEdit && editGatePass
      ? `#${editGatePass.gatePassNumber.toLocaleString('en-IN')}`
      : nextGatePass
        ? `#${nextGatePass.gatePassNumber.toLocaleString('en-IN')}`
        : 'New'

  const restoreByLotId = useMemo(
    () => (editGatePass ? restoreQtyBySourceLotId(editGatePass) : {}),
    [editGatePass],
  )

  const [schemaConfig, setSchemaConfig] = useState<ShedFormSchemaConfig>({
    requireStockFilter: false,
    availableByAllocationKey: {},
  })
  const [visiblePasses, setVisiblePasses] = useState<ShedUiIncomingPass[]>([])
  const [storagePasses, setStoragePasses] = useState<StorageGatePass[]>([])
  const [commodityOptions, setCommodityOptions] = useState<ComboboxOption[]>([])
  const [stockFilterOptions, setStockFilterOptions] = useState<ComboboxOption[]>([])

  const shedDetailsSchema = useMemo(
    () => createShedFormSchema(schemaConfig),
    [schemaConfig],
  )
  const wizardSchema = useMemo(
    () => createShedWizardSchema(schemaConfig),
    [schemaConfig],
  )
  const wizardSchemaRef = useRef(wizardSchema)
  wizardSchemaRef.current = wizardSchema

  const [initialDraft] = useState(() => {
    if (isEdit) return null
    const draft = readShedWizardDraft(draftKey)
    if (!hasMeaningfulDraft(draft)) return null
    return {
      step: draft.step,
      values: sanitizeDraftValues(
        draft.values,
        new Set(farmers.filter((farmer) => farmer.status === 'active').map((farmer) => farmer.id)),
      ),
    }
  })

  const [defaultValues, setDefaultValues] = useState(() =>
    isEdit && editGatePass
      ? toEditShedWizardValues(editGatePass)
      : (initialDraft?.values ?? createEmptyShedWizardValues(todayIso)),
  )

  const saveDraft = useShedWizardDrafts((s) => s.saveDraft)
  const saveStep = useShedWizardDrafts((s) => s.saveStep)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [wizardResetKey, setWizardResetKey] = useState(0)
  const skipDraftPersistRef = useRef(false)
  const activeStepRef = useRef<StepId>(initialDraft?.step ?? 'shedDetails')

  const form = useAppForm({
    ...shedWizardFormOptions,
    defaultValues,
    validators: {
      onDynamic: ({ value }) => {
        const result = wizardSchemaRef.current.safeParse(value)
        if (result.success) return undefined
        return result.error.issues.map((issue) => issue.message)
      },
    },
    onSubmitInvalid: ({ value }) => {
      onStepChange(STEPS[getFurthestStepIndex(value, shedDetailsSchema)])
      focusFirstInvalid()
    },
    onSubmit: async ({ value }) => {
      setSubmitError(null)
      let payload: ShedWizardValues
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
      const chargeIdSet = new Set(chargeIds)
      const recoverChargeIds = payload.farmerBilling.selectedIds.filter((id) =>
        chargeIdSet.has(id),
      )

      try {
        const options = {
          visiblePasses,
          labourCharges: labourChargesFromForm(payload.charges, chargeIds),
          recoverChargeIds,
        }
        if (isEdit && editGatePass) {
          await updateStorageToShed.mutateAsync({
            storageToShedId: editGatePass.id,
            input: toUpdateStorageToShedInput(payload.shedDetails, options),
          })
        } else {
          await createStorageToShed.mutateAsync(
            toCreateStorageToShedInput(payload.shedDetails, options),
          )
        }
      } catch (error) {
        setSubmitError(
          error instanceof ApiError && error.message
            ? error.message
            : error instanceof Error && error.message
              ? error.message
              : isEdit
                ? 'We could not update the shed gate pass. Please try again.'
                : 'We could not create the shed gate pass. Please try again.',
        )
        return
      }

      skipDraftPersistRef.current = true
      if (!isEdit) clearShedWizardDraft(draftKey)
      await onComplete()
    },
  })

  useEffect(() => {
    if (isEdit) return
    const subscription = form.store.subscribe(() => {
      if (skipDraftPersistRef.current) return
      saveDraft(draftKey, form.store.state.values, activeStepRef.current)
    })
    return () => {
      subscription.unsubscribe()
    }
  }, [form.store, saveDraft, draftKey, isEdit])

  const furthest = useSelector(form.store, (s) =>
    getFurthestStepIndex(s.values, shedDetailsSchema),
  )
  const requested = step ?? initialDraft?.step ?? 'shedDetails'
  const requestedIndex = STEPS.indexOf(requested)
  const activeStep =
    STEPS[Math.min(requestedIndex === -1 ? 0 : requestedIndex, furthest)]
  activeStepRef.current = activeStep

  useEffect(() => {
    if (activeStep !== step) onStepChange(activeStep, { replace: true })
  }, [activeStep, step, onStepChange])

  useEffect(() => {
    if (isEdit || skipDraftPersistRef.current) return
    saveStep(draftKey, activeStep)
  }, [activeStep, saveStep, draftKey, isEdit])

  const headingRef = useRef<HTMLHeadingElement>(null)
  const previousStep = useRef(activeStep)
  useEffect(() => {
    if (previousStep.current === activeStep) return
    previousStep.current = activeStep
    headingRef.current?.focus()
  }, [activeStep])

  const farmerLinks = useMemo(
    () =>
      farmers
        .filter((farmer) => farmer.status === 'active')
        .map((item) => toFarmerStorageLink(item)),
    [farmers],
  )
  const farmerOptions = useMemo<ComboboxOption[]>(
    () =>
      farmerLinks.map((link) => ({
        id: link._id,
        label: `${link.name} — Acct #${link.accountNumber}`,
      })),
    [farmerLinks],
  )

  const activeShedOptions = useMemo(
    () => coldStoragePreferences.shedOptions.filter((option) => option.active),
    [coldStoragePreferences.shedOptions],
  )
  const shedOptions = useMemo(() => toComboboxOptions(activeShedOptions), [activeShedOptions])

  const getFarmerLabel = useCallback(
    (farmerAccountId: string) =>
      farmerOptions.find((option) => option.id === farmerAccountId)?.label ?? farmerAccountId,
    [farmerOptions],
  )

  const onSchemaConfigChange = useCallback((config: ShedFormSchemaConfig) => {
    setSchemaConfig(config)
  }, [])

  const onPassesChange = useCallback(
    (
      nextVisible: ShedUiIncomingPass[],
      nextStorage: StorageGatePass[],
      nextCommodities: ComboboxOption[],
      nextStockFilters: ComboboxOption[],
    ) => {
      setVisiblePasses(nextVisible)
      setStoragePasses(nextStorage)
      setCommodityOptions(nextCommodities)
      setStockFilterOptions(nextStockFilters)
    },
    [],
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
    if (activeStep === 'shedDetails') {
      const el = document.getElementById('shed-details-step') as HTMLFormElement | null
      el?.requestSubmit()
      return
    }
    if (activeStep === 'charges') {
      const el = document.getElementById('shed-charges-step') as HTMLFormElement | null
      el?.requestSubmit()
      return
    }
    if (activeStep === 'farmerBilling') {
      const el = document.getElementById('shed-farmer-billing-step') as HTMLFormElement | null
      el?.requestSubmit()
      return
    }
    const el = document.getElementById('shed-review-step') as HTMLFormElement | null
    el?.requestSubmit()
  }, [activeStep])

  const handleReset = useCallback(() => {
    skipDraftPersistRef.current = true
    const resetValues =
      isEdit && editGatePass
        ? toEditShedWizardValues(editGatePass)
        : createEmptyShedWizardValues(new Date().toISOString())
    setDefaultValues(resetValues)
    form.reset(resetValues)
    setSubmitError(null)
    setWizardResetKey((key) => key + 1)
    setVisiblePasses([])
    setStoragePasses([])
    setCommodityOptions([])
    setStockFilterOptions([])
    setSchemaConfig({ requireStockFilter: false, availableByAllocationKey: {} })
    if (!isEdit) clearShedWizardDraft(draftKey)
    onStepChange('shedDetails', { replace: true })
    queueMicrotask(() => {
      skipDraftPersistRef.current = false
    })
  }, [draftKey, editGatePass, form, isEdit, onStepChange])

  const isBusy =
    form.state.isSubmitting ||
    createStorageToShed.isPending ||
    updateStorageToShed.isPending
  const showCommoditySelect = commodityOptions.length > 1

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
                  Shed Gate Pass{' '}
                  {!isEdit && isNextGatePassPending ? (
                    <Skeleton className="inline-block h-3 w-[4ch] align-middle" />
                  ) : (
                    <span className="text-primary tabular-nums">{nextGatePassLabel}</span>
                  )}
                </p>
                <p className="font-heading text-xl font-semibold tracking-tight">
                  {STEP_LABELS[activeStep]}
                </p>
              </div>
            </div>

            <div className="hidden md:block">
              <CardTitle className="font-heading text-xl font-semibold tracking-tight sm:text-2xl">
                Shed Gate Pass{' '}
                {!isEdit && isNextGatePassPending ? (
                  <Skeleton
                    className="inline-block h-[1.1em] w-[5ch] align-[-0.15em]"
                    aria-label="Loading gate pass number"
                  />
                ) : (
                  <span className="text-primary tabular-nums">{nextGatePassLabel}</span>
                )}
              </CardTitle>
              <CardDescription className="mt-1.5">
                {isEdit
                  ? 'Update this shed gate pass in four steps. Farmer cannot be changed.'
                  : 'Move bags from chamber lots onto the shed floor in four steps.'}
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

            {/* Keep mounted so allocation → source-lot mapping stays available on later steps. */}
            <div className={activeStep === 'shedDetails' ? undefined : 'hidden'}>
              <ShedDetailsStep
                key={`shed-details-${wizardResetKey}`}
                form={form as never}
                onNext={goNext}
                farmerOptions={farmerOptions}
                shedOptions={shedOptions}
                farmerLocked={isEdit}
                restoreByLotId={restoreByLotId}
                initialVariety={isEdit ? editGatePass?.varietyLabel : undefined}
                onSchemaConfigChange={onSchemaConfigChange}
                onPassesChange={onPassesChange}
              />
            </div>

            {activeStep === 'charges' ? (
              <ShedChargesStep
                key={`charges-${wizardResetKey}`}
                form={form as never}
                onNext={goNext}
                visiblePasses={visiblePasses}
              />
            ) : null}

            {activeStep === 'farmerBilling' ? (
              <ShedFarmerBillingStep
                key={`farmer-billing-${wizardResetKey}`}
                form={form as never}
                onNext={goNext}
                visiblePasses={visiblePasses}
              />
            ) : null}

            {activeStep === 'review' ? (
              <form.Subscribe
                key={`review-${wizardResetKey}`}
                selector={(state) => state.values.shedDetails}
              >
                {(shedDetails) => (
                  <ShedReviewStep
                    form={form as never}
                    onEdit={onStepChange}
                    farmerLabel={getFarmerLabel(shedDetails.farmerAccountId)}
                    commodityLabel={resolveLabel(commodityOptions, shedDetails.commodityId)}
                    stockFilterLabel={
                      shedDetails.stockFilterOptionId
                        ? resolveLabel(stockFilterOptions, shedDetails.stockFilterOptionId)
                        : undefined
                    }
                    shedLabel={resolveLabel(shedOptions, shedDetails.shedOptionId)}
                    storagePasses={storagePasses}
                    visiblePasses={visiblePasses}
                    showCommodity={showCommoditySelect}
                    shedDetailsSchema={shedDetailsSchema}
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
              {activeStep === 'review'
                ? isBusy
                  ? isEdit
                    ? 'Saving…'
                    : 'Submitting…'
                  : isEdit
                    ? 'Save changes'
                    : 'Confirm & submit'
                : 'Next'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
