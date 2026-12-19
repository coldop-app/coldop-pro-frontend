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
import type { ComboboxOption } from '@/components/searchable-option-combobox'
import { resolveLabel } from '@/features/incoming/utils/incoming-preferences'
import { labourChargesFromForm } from '@/features/incoming/wizard/charges-form'
import { focusFirstInvalid } from '@/features/incoming/wizard/wizard-utils'
import { CreateOutgoingFormSkeleton } from '@/features/outgoing/components/create-outgoing-form-skeleton'
import { useCreateOutgoingGatePass } from '@/features/outgoing/hooks/use-create-outgoing-gate-pass'
import { useUpdateOutgoingGatePass } from '@/features/outgoing/hooks/use-update-outgoing-gate-pass'
import {
  createOutgoingFormSchema,
  type OutgoingFormSchemaConfig,
} from '@/features/outgoing/schemas/outgoing-form-schema'
import type { OutgoingGatePassDetails, OutgoingUiIncomingPass } from '@/features/outgoing/types'
import { toCreateOutgoingGatePassInput } from '@/features/outgoing/utils/to-create-outgoing-gate-pass-input'
import {
  allocationsFromOutgoingDetails,
  restoreQtyBySourceLotId,
  restoreWeightBySourceLotId,
  toEditOutgoingWizardValues,
} from '@/features/outgoing/utils/to-edit-outgoing-wizard-values'
import { toUpdateOutgoingGatePassInput } from '@/features/outgoing/utils/to-update-outgoing-gate-pass-input'
import { OutgoingChargesStep } from '@/features/outgoing/wizard/charges-step'
import {
  clearOutgoingWizardDraft,
  hasMeaningfulDraft,
  outgoingDraftKey,
  readOutgoingWizardDraft,
  useOutgoingWizardDrafts,
} from '@/features/outgoing/wizard/draft-store'
import { OutgoingFarmerBillingStep } from '@/features/outgoing/wizard/farmer-billing-step'
import {
  createEmptyOutgoingWizardValues,
  outgoingWizardFormOptions,
} from '@/features/outgoing/wizard/options'
import { OutgoingDetailsStep } from '@/features/outgoing/wizard/outgoing-details-step'
import { OutgoingReviewStep } from '@/features/outgoing/wizard/review-step'
import {
  createOutgoingWizardSchema,
  getFurthestStepIndex,
  STEP_LABELS,
  wizardSteps,
  type OutgoingWizardValues,
  type StepId,
} from '@/features/outgoing/wizard/schema'
import { useFarmers } from '@/features/people/hooks/use-farmers'
import { toFarmerStorageLink } from '@/features/people/map-farmer'
import { useCharges } from '@/features/settings/hooks/use-charges'
import { useFacilityPreferences } from '@/features/settings/hooks/use-facility-preferences'
import { useFacilityProfile } from '@/features/settings/hooks/use-facility-profile'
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
  editGatePass?: OutgoingGatePassDetails
}

/**
 * Loads the reference data the wizard depends on, then mounts the form once.
 * The form's initial values come from the saved draft + this data, so they must not change later.
 */
export function OutgoingWizard(props: Props) {
  const mode = props.mode ?? 'create'
  const organizationId = useSessionStore((state) => state.activeOrganizationId)
  const preferencesQuery = useFacilityPreferences(organizationId)
  const farmersQuery = useFarmers(organizationId)

  if (!organizationId) {
    return (
      <div className="mx-auto w-full max-w-4xl p-4">
        <p className="text-muted-foreground text-sm">
          Select a cold storage to {mode === 'edit' ? 'edit' : 'create'} an outgoing gate pass.
        </p>
      </div>
    )
  }

  const failed = [preferencesQuery, farmersQuery].find((query) => query.isError)
  if (failed) {
    const message =
      failed.error instanceof ApiError && failed.error.message
        ? failed.error.message
        : 'Could not load the data needed for a gate pass.'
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
    return <CreateOutgoingFormSkeleton />
  }

  return (
    <OutgoingWizardForm
      {...props}
      mode={mode}
      organizationId={organizationId}
      farmers={farmersQuery.data}
    />
  )
}

type FormProps = Props & {
  mode: 'create' | 'edit'
  organizationId: string
  farmers: NonNullable<ReturnType<typeof useFarmers>['data']>
}

/** Drop draft references that no longer exist (e.g. a deleted farmer). */
function sanitizeDraftValues(
  draft: OutgoingWizardValues,
  activeFarmerIds: Set<string>,
): OutgoingWizardValues {
  if (draft.outgoingDetails.farmerAccountId === '') return draft
  if (activeFarmerIds.has(draft.outgoingDetails.farmerAccountId)) return draft
  return {
    ...draft,
    outgoingDetails: {
      ...draft.outgoingDetails,
      farmerAccountId: '',
      commodityId: '',
      stockFilterOptionId: '',
      allocations: {},
    },
  }
}

function OutgoingWizardForm({
  step,
  onStepChange,
  onComplete,
  mode,
  editGatePass,
  organizationId,
  farmers,
}: FormProps) {
  const isEdit = mode === 'edit' && editGatePass != null
  const userId = useSessionStore((state) => state.user?.id)
  const draftKey = outgoingDraftKey(organizationId, userId)
  const profileQuery = useFacilityProfile(organizationId)
  const preferencesQuery = useFacilityPreferences(organizationId)
  const profileReady = profileQuery.isSuccess || profileQuery.isError
  const financesEnabled = profileQuery.data?.enabledFeatures.includes('FINANCES') ?? false
  const steps = useMemo(() => wizardSteps(financesEnabled), [financesEnabled])
  const stockFilterEnabled = preferencesQuery.data?.stockFilterEnabled ?? false

  const chargesQuery = useCharges(profileReady && financesEnabled ? organizationId : null)
  const charges = chargesQuery.data
  const createGatePass = useCreateOutgoingGatePass(organizationId)
  const updateGatePass = useUpdateOutgoingGatePass(organizationId)

  const [todayIso] = useState(() => new Date().toISOString())
  const nextGatePassLabel =
    isEdit && editGatePass
      ? `#${editGatePass.gatePassNumber.toLocaleString('en-IN')}`
      : 'Auto'

  const restoreByLotId = useMemo(
    () => (editGatePass ? restoreQtyBySourceLotId(editGatePass) : {}),
    [editGatePass],
  )
  const restoreWeightByLotId = useMemo(
    () => (editGatePass ? restoreWeightBySourceLotId(editGatePass) : {}),
    [editGatePass],
  )

  const [schemaConfig, setSchemaConfig] = useState<OutgoingFormSchemaConfig>({
    requireStockFilter: false,
    availableByAllocationKey: {},
  })
  const [visiblePasses, setVisiblePasses] = useState<OutgoingUiIncomingPass[]>([])
  const [storagePasses, setStoragePasses] = useState<StorageGatePass[]>([])
  const [commodityOptions, setCommodityOptions] = useState<ComboboxOption[]>([])
  const [stockFilterOptions, setStockFilterOptions] = useState<ComboboxOption[]>([])

  const outgoingDetailsSchema = useMemo(
    () => createOutgoingFormSchema(schemaConfig),
    [schemaConfig],
  )
  const wizardSchema = useMemo(() => createOutgoingWizardSchema(schemaConfig), [schemaConfig])
  // Form options ship a static schema with empty stock caps; keep a live ref so
  // validation uses the current availableByAllocationKey.
  const wizardSchemaRef = useRef(wizardSchema)
  wizardSchemaRef.current = wizardSchema

  const [initialDraft] = useState(() => {
    if (isEdit) return null
    const draft = readOutgoingWizardDraft(draftKey)
    if (!hasMeaningfulDraft(draft)) return null
    return {
      step: draft.step,
      values: sanitizeDraftValues(
        draft.values,
        new Set(farmers.filter((farmer) => farmer.status === 'active').map((farmer) => farmer.id)),
      ),
    }
  })

  // Kept in state so Reset can update it. TanStack Form's layout `update(opts)`
  // re-applies `defaultValues` whenever the form is untouched — and `reset()`
  // clears isTouched — so a stale draft default would immediately undo reset.
  const [defaultValues, setDefaultValues] = useState(() =>
    isEdit && editGatePass
      ? toEditOutgoingWizardValues(editGatePass)
      : (initialDraft?.values ?? createEmptyOutgoingWizardValues(todayIso)),
  )

  const allocationsPrefillDone = useRef(false)

  const saveDraft = useOutgoingWizardDrafts((s) => s.saveDraft)
  const saveStep = useOutgoingWizardDrafts((s) => s.saveStep)
  const [submitError, setSubmitError] = useState<string | null>(null)
  /** Bumps to remount step UIs (clears combobox local state). */
  const [wizardResetKey, setWizardResetKey] = useState(0)
  /** Skip draft persist while resetting or after a successful submit. */
  const skipDraftPersistRef = useRef(false)
  const activeStepRef = useRef<StepId>(initialDraft?.step ?? 'outgoingDetails')

  const form = useAppForm({
    ...outgoingWizardFormOptions,
    defaultValues,
    validators: {
      onDynamic: ({ value }) => {
        const result = wizardSchemaRef.current.safeParse(value)
        if (result.success) return undefined
        return result.error.issues.map((issue) => issue.message)
      },
    },
    onSubmitInvalid: ({ value }) => {
      onStepChange(
        steps[getFurthestStepIndex(value, outgoingDetailsSchema, steps)] ?? 'outgoingDetails',
      )
      focusFirstInvalid()
    },
    onSubmit: async ({ value }) => {
      setSubmitError(null)
      let payload: OutgoingWizardValues
      try {
        payload = wizardSchemaRef.current.parse(value)
      } catch {
        setSubmitError('Some details are invalid. Review each step and try again.')
        return
      }

      const activeOutgoingIds = new Set(
        (charges ?? [])
          .filter((charge) => charge.category === 'OUTGOING' && charge.status === 'active')
          .map((charge) => charge.id),
      )
      const chargeIds = financesEnabled
        ? payload.charges.selectedIds.filter((id) => activeOutgoingIds.has(id))
        : []
      const chargeIdSet = new Set(chargeIds)
      const recoverChargeIds = financesEnabled
        ? payload.farmerBilling.selectedIds.filter((id) => chargeIdSet.has(id))
        : []

      try {
        const options = {
          stockFilterEnabled,
          labourCharges: labourChargesFromForm(payload.charges, chargeIds),
          recoverChargeIds,
          passes: visiblePasses,
        }
        if (isEdit && editGatePass) {
          await updateGatePass.mutateAsync({
            gatePassId: editGatePass.id,
            input: toUpdateOutgoingGatePassInput(payload.outgoingDetails, options),
          })
        } else {
          await createGatePass.mutateAsync(
            toCreateOutgoingGatePassInput(payload.outgoingDetails, options),
          )
        }
      } catch (error) {
        // The mutation already raised a toast; keep the reason visible next to the form too.
        setSubmitError(
          error instanceof ApiError && error.message
            ? error.message
            : error instanceof Error && error.message
              ? error.message
              : isEdit
                ? 'We could not update the gate pass. Please try again.'
                : 'We could not create the gate pass. Please try again.',
        )
        return
      }

      skipDraftPersistRef.current = true
      if (!isEdit) clearOutgoingWizardDraft(draftKey)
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

  // Prefill allocations once restored source lots are visible in edit mode.
  useEffect(() => {
    if (!isEdit || !editGatePass || allocationsPrefillDone.current) return
    if (visiblePasses.length === 0) return
    const next = allocationsFromOutgoingDetails(editGatePass, visiblePasses)
    if (Object.keys(next).length === 0) return
    form.setFieldValue('outgoingDetails.allocations', next)
    allocationsPrefillDone.current = true
  }, [editGatePass, form, isEdit, visiblePasses])

  const furthest = useSelector(form.store, (s) =>
    getFurthestStepIndex(s.values, outgoingDetailsSchema, steps),
  )
  const requested = step ?? initialDraft?.step ?? 'outgoingDetails'
  const requestedIndex = steps.indexOf(requested)
  const clampedIndex = Math.min(requestedIndex === -1 ? 0 : requestedIndex, furthest)
  const activeStep = steps[clampedIndex] ?? 'outgoingDetails'
  activeStepRef.current = activeStep

  useEffect(() => {
    if (!profileReady) return
    if (activeStep !== step) onStepChange(activeStep, { replace: true })
  }, [activeStep, step, onStepChange, profileReady])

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
    () => farmers.map((item) => toFarmerStorageLink(item)).filter((link) => link.isActive),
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

  const getFarmerLabel = useCallback(
    (farmerAccountId: string) =>
      farmerOptions.find((option) => option.id === farmerAccountId)?.label ?? farmerAccountId,
    [farmerOptions],
  )

  const onSchemaConfigChange = useCallback((config: OutgoingFormSchemaConfig) => {
    setSchemaConfig(config)
  }, [])

  const onPassesChange = useCallback(
    (
      nextVisible: OutgoingUiIncomingPass[],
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

  const activeIndex = steps.indexOf(activeStep)
  const stepperSteps = steps.map((id) => ({ id, label: STEP_LABELS[id] }))

  const goNext = useCallback(() => {
    onStepChange(steps[Math.min(activeIndex + 1, steps.length - 1)] ?? 'review')
  }, [activeIndex, onStepChange, steps])

  const goBack = useCallback(() => {
    onStepChange(steps[Math.max(activeIndex - 1, 0)] ?? 'outgoingDetails')
  }, [activeIndex, onStepChange, steps])

  const submitCurrentStep = useCallback(() => {
    const formId = {
      outgoingDetails: 'outgoing-details-step',
      charges: 'outgoing-charges-step',
      farmerBilling: 'outgoing-farmer-billing-step',
      review: 'outgoing-review-step',
    }[activeStep]
    ;(document.getElementById(formId) as HTMLFormElement | null)?.requestSubmit()
  }, [activeStep])

  const handleReset = useCallback(() => {
    skipDraftPersistRef.current = true
    const resetValues =
      isEdit && editGatePass
        ? toEditOutgoingWizardValues(editGatePass)
        : createEmptyOutgoingWizardValues(new Date().toISOString())
    // Same reference for React props and form.reset so the next layout update()
    // does not treat defaultValues as changed and rewrite the store.
    setDefaultValues(resetValues)
    form.reset(resetValues)
    setSubmitError(null)
    setWizardResetKey((key) => key + 1)
    setVisiblePasses([])
    setStoragePasses([])
    setCommodityOptions([])
    setStockFilterOptions([])
    setSchemaConfig({ requireStockFilter: false, availableByAllocationKey: {} })
    allocationsPrefillDone.current = false
    if (!isEdit) clearOutgoingWizardDraft(draftKey)
    onStepChange('outgoingDetails', { replace: true })
    // Re-enable draft persistence after reset side-effects settle.
    queueMicrotask(() => {
      skipDraftPersistRef.current = false
    })
  }, [draftKey, editGatePass, form, isEdit, onStepChange])

  const isBusy =
    form.state.isSubmitting || createGatePass.isPending || updateGatePass.isPending
  const showCommoditySelect = commodityOptions.length > 1

  if (!profileReady) {
    return <CreateOutgoingFormSkeleton />
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="mx-auto flex w-full max-w-7xl min-h-0 flex-1 flex-col gap-3 p-4 pb-[calc(5.5rem+var(--mobile-tab-bar-clearance,0px))] md:pb-4">
        <HistoryBackButton fallbackTo="/daybook" className="hidden md:inline-flex" />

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
                  Outgoing Gate Pass{' '}
                  <span className="text-primary tabular-nums">{nextGatePassLabel}</span>
                </p>
                <p className="font-heading text-xl font-semibold tracking-tight">
                  {STEP_LABELS[activeStep]}
                </p>
              </div>
            </div>

            <div className="hidden md:block">
              <CardTitle className="font-heading text-xl font-semibold tracking-tight sm:text-2xl">
                Outgoing Gate Pass{' '}
                <span className="text-primary tabular-nums">{nextGatePassLabel}</span>
              </CardTitle>
              <CardDescription className="mt-1.5">
                {isEdit
                  ? financesEnabled
                    ? 'Update this outgoing gate pass in four steps. Farmer cannot be changed.'
                    : 'Update this outgoing gate pass. Farmer cannot be changed.'
                  : financesEnabled
                    ? 'Send bags out of cold storage in four steps.'
                    : 'Send bags out of cold storage.'}
              </CardDescription>
            </div>

            <h1 ref={headingRef} tabIndex={-1} className="font-heading sr-only outline-none">
              {STEP_LABELS[activeStep]}
            </h1>

            <FormStepper
              steps={stepperSteps}
              currentIndex={Math.max(activeIndex, 0)}
              furthestIndex={furthest}
              onStepSelect={(index) => onStepChange(steps[index] ?? 'outgoingDetails')}
            />
          </CardHeader>

          <CardContent className="min-h-0 flex-1 overflow-y-auto px-4 pt-6 pb-6 sm:px-6">
            {submitError ? (
              <p role="alert" className="text-destructive mb-4 text-sm">
                {submitError}
              </p>
            ) : null}

            {/* Keep mounted so allocation → source-lot mapping stays available on later steps / draft resume. */}
            <div className={activeStep === 'outgoingDetails' ? undefined : 'hidden'}>
              <OutgoingDetailsStep
                key={`outgoing-details-${wizardResetKey}`}
                // withForm props.form is invariant across validator generics; shared options keep runtime aligned.
                form={form as never}
                onNext={goNext}
                farmerOptions={farmerOptions}
                farmerLocked={isEdit}
                restoreByLotId={restoreByLotId}
                restoreWeightByLotId={restoreWeightByLotId}
                onSchemaConfigChange={onSchemaConfigChange}
                onPassesChange={onPassesChange}
              />
            </div>

            {financesEnabled && activeStep === 'charges' ? (
              <OutgoingChargesStep
                key={`charges-${wizardResetKey}`}
                form={form as never}
                onNext={goNext}
                visiblePasses={visiblePasses}
              />
            ) : null}

            {financesEnabled && activeStep === 'farmerBilling' ? (
              <OutgoingFarmerBillingStep
                key={`farmer-billing-${wizardResetKey}`}
                form={form as never}
                onNext={goNext}
                visiblePasses={visiblePasses}
              />
            ) : null}

            {activeStep === 'review' ? (
              <form.Subscribe
                key={`review-${wizardResetKey}`}
                selector={(state) => state.values.outgoingDetails}
              >
                {(outgoingDetails) => (
                  <OutgoingReviewStep
                    form={form as never}
                    onEdit={onStepChange}
                    farmerLabel={getFarmerLabel(outgoingDetails.farmerAccountId)}
                    commodityLabel={resolveLabel(commodityOptions, outgoingDetails.commodityId)}
                    stockFilterLabel={
                      outgoingDetails.stockFilterOptionId
                        ? resolveLabel(stockFilterOptions, outgoingDetails.stockFilterOptionId)
                        : undefined
                    }
                    storagePasses={storagePasses}
                    visiblePasses={visiblePasses}
                    showCommodity={showCommoditySelect}
                    showCharges={financesEnabled}
                    outgoingDetailsSchema={outgoingDetailsSchema}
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
            <Button type="button" disabled={isBusy} onClick={submitCurrentStep} className="min-w-28">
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
