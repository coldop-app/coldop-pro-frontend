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
import { CreateShedGradingFormSkeleton } from '@/features/shed/components/create-shed-grading-form-skeleton'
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
import { toFarmerStorageLink } from '@/features/people/map-farmer'
import { useFarmers } from '@/features/people/hooks/use-farmers'
import { useCharges } from '@/features/settings/hooks/use-charges'
import { useCommodities } from '@/features/settings/hooks/use-commodities'
import { useFacilityPreferences } from '@/features/settings/hooks/use-facility-preferences'
import type { ColdStoragePreferences, Commodity } from '@/features/settings/types'
import { GradingShedChargesStep } from '@/features/shed/grading-wizard/charges-step'
import {
  clearGradingShedWizardDraft,
  useGradingShedWizardDraft,
} from '@/features/shed/grading-wizard/draft-store'
import { GradingShedFarmerBillingStep } from '@/features/shed/grading-wizard/farmer-billing-step'
import { GradingOutputStep } from '@/features/shed/grading-wizard/grading-output-step'
import {
  createEmptyGradingWizardValues,
  gradingWizardFormOptions,
} from '@/features/shed/grading-wizard/options'
import { GradingShedReviewStep } from '@/features/shed/grading-wizard/review-step'
import {
  createGradingDetailsStepSchema,
  createGradingWizardSchema,
  getFurthestStepIndex,
  STEPS,
  STEP_LABELS,
  type GradingWizardValues,
  type StepId,
} from '@/features/shed/grading-wizard/schema'
import { GradingSelectSourcesStep } from '@/features/shed/grading-wizard/select-sources-step'
import { useCreateShedGrading } from '@/features/shed/hooks/use-create-shed-grading'
import { useNextShedGradingNumber } from '@/features/shed/hooks/use-next-shed-grading-number'
import { useShedGradingSourcePasses } from '@/features/shed/hooks/use-shed-grading-source-passes'
import { mergeGradingDetailsPatch } from '@/features/shed/grading-wizard/merge-grading-details-patch'
import { createDefaultGradingQuantities } from '@/features/shed/schemas/shed-grading-form-types'
import { sourceKey } from '@/features/shed/schemas/shed-grading-form-types'
import { toCreateShedGradingInput } from '@/features/shed/utils/to-create-shed-grading-input'
import {
  inferCommodityOptionsFromGradingPasses,
  inferVarietyOptionsFromGradingPasses,
  mapGradingSourcePasses,
} from '@/features/shed/utils/grading-source-pass'
import { ApiError } from '@/lib/api/client'
import { useAppForm } from '@/lib/form/form'
import { cn } from '@/lib/utils'
import { useSessionStore } from '@/stores/session-store'

type Props = {
  step: StepId | undefined
  onStepChange: (step: StepId, options?: { replace?: boolean }) => void
  onComplete: () => Promise<void> | void
}

export function GradingShedWizard(props: Props) {
  const organizationId = useSessionStore((state) => state.activeOrganizationId)
  const preferencesQuery = useFacilityPreferences(organizationId)
  const commoditiesQuery = useCommodities(organizationId)
  const farmersQuery = useFarmers(organizationId)

  if (!organizationId) {
    return (
      <div className="mx-auto w-full max-w-4xl p-4">
        <p className="text-muted-foreground text-sm">
          Select a cold storage to create a shed grading pass.
        </p>
      </div>
    )
  }

  const failed = [preferencesQuery, commoditiesQuery, farmersQuery].find((query) => query.isError)
  if (failed) {
    const message =
      failed.error instanceof ApiError && failed.error.message
        ? failed.error.message
        : 'Could not load the data needed for shed grading.'
    return (
      <div className="mx-auto flex w-full max-w-4xl flex-col items-start gap-3 p-4">
        <p role="alert" className="text-destructive text-sm">
          {message}
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            for (const query of [preferencesQuery, commoditiesQuery, farmersQuery]) {
              if (query.isError) void query.refetch()
            }
          }}
        >
          Try again
        </Button>
      </div>
    )
  }

  if (!preferencesQuery.data || !commoditiesQuery.data || !farmersQuery.data) {
    return <CreateShedGradingFormSkeleton />
  }

  return (
    <GradingShedWizardForm
      {...props}
      organizationId={organizationId}
      coldStoragePreferences={preferencesQuery.data}
      commodities={commoditiesQuery.data}
      farmers={farmersQuery.data}
    />
  )
}

type FormProps = Props & {
  organizationId: string
  coldStoragePreferences: ColdStoragePreferences
  commodities: Commodity[]
  farmers: NonNullable<ReturnType<typeof useFarmers>['data']>
}

function GradingShedWizardForm({
  step,
  onStepChange,
  onComplete,
  organizationId,
  coldStoragePreferences,
  commodities,
  farmers,
}: FormProps) {
  const [todayIso] = useState(() => new Date().toISOString())
  const chargesQuery = useCharges(organizationId)
  const charges = chargesQuery.data
  const createShedGrading = useCreateShedGrading(organizationId)
  const { data: nextGrading, isPending: isNextGradingPending } =
    useNextShedGradingNumber(organizationId)

  const enableWeightTracking = coldStoragePreferences.enableWeightTracking
  const activeCommodities = useMemo(
    () => commodities.filter((commodity) => commodity.active),
    [commodities],
  )
  const initialCommodityId = getDefaultCommodityId(activeCommodities)
  const facilityHasMultipleCommodities = shouldShowCommoditySelect(activeCommodities)

  const [selectedCommodityId, setSelectedCommodityId] = useState(initialCommodityId)
  const resolvedCommodityId = selectedCommodityId || initialCommodityId

  const detailsSchema = useMemo(() => createGradingDetailsStepSchema(), [])
  const wizardSchema = useMemo(() => createGradingWizardSchema(), [])
  const wizardSchemaRef = useRef(wizardSchema)
  wizardSchemaRef.current = wizardSchema

  // Kept in state so Reset can update it. TanStack Form's layout `update(opts)`
  // re-applies `defaultValues` whenever the form is untouched — and `reset()`
  // clears isTouched — so a stale draft default would immediately undo reset.
  const [defaultValues, setDefaultValues] = useState(() => {
    const draft = useGradingShedWizardDraft.getState().values
    const hasDraft =
      useGradingShedWizardDraft.getState().savedAt > 0 &&
      (draft.gradingDetails.farmerAccountId !== '' ||
        draft.gradingDetails.varietyId !== '' ||
        draft.gradingDetails.selectedSources.length > 0 ||
        draft.charges.selectedIds.length > 0 ||
        draft.farmerBilling.selectedIds.length > 0 ||
        draft.gradingDetails.quantities.some((row) => (row.qty ?? 0) > 0))

    if (hasDraft) return draft
    return createEmptyGradingWizardValues(
      getBagSizeIdsForCommodity(getCommodityById(activeCommodities, initialCommodityId)),
      todayIso,
      initialCommodityId,
    )
  })

  useEffect(() => {
    const draftCommodityId = defaultValues.gradingDetails.commodityId
    if (draftCommodityId) setSelectedCommodityId(draftCommodityId)
  }, [defaultValues.gradingDetails.commodityId])

  const saveValues = useGradingShedWizardDraft((s) => s.saveValues)
  const saveStep = useGradingShedWizardDraft((s) => s.saveStep)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [wizardResetKey, setWizardResetKey] = useState(0)
  const skipDraftPersistRef = useRef(false)
  const headingRef = useRef<HTMLHeadingElement>(null)

  const form = useAppForm({
    ...gradingWizardFormOptions,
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
      let payload: GradingWizardValues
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
        await createShedGrading.mutateAsync(
          toCreateShedGradingInput(payload.gradingDetails, {
            labourCharges: labourChargesFromForm(payload.charges, chargeIds),
            recoverChargeIds,
            enableWeightTracking,
          }),
        )
      } catch (error) {
        setSubmitError(
          error instanceof ApiError && error.message
            ? error.message
            : error instanceof Error && error.message
              ? error.message
              : 'We could not create the shed grading pass. Please try again.',
        )
        return
      }

      skipDraftPersistRef.current = true
      clearGradingShedWizardDraft()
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

  const gradingDetails = useSelector(form.store, (s) => s.values.gradingDetails)

  useEffect(() => {
    if (gradingDetails.commodityId) setSelectedCommodityId(gradingDetails.commodityId)
  }, [gradingDetails.commodityId])

  useEffect(() => {
    if (gradingDetails.commodityId || !initialCommodityId) return
    const commodity = getCommodityById(activeCommodities, initialCommodityId)
    form.setFieldValue('gradingDetails', {
      ...form.getFieldValue('gradingDetails'),
      commodityId: initialCommodityId,
      quantities: createDefaultGradingQuantities(getBagSizeIdsForCommodity(commodity)),
    })
  }, [activeCommodities, form, gradingDetails.commodityId, initialCommodityId])

  const furthest = useSelector(form.store, (s) =>
    getFurthestStepIndex(s.values, detailsSchema),
  )
  const requested = step ?? useGradingShedWizardDraft.getState().step
  const requestedIndex = STEPS.indexOf(requested)
  const activeStep = STEPS[Math.min(requestedIndex === -1 ? 0 : requestedIndex, furthest)]

  useEffect(() => {
    if (activeStep !== step) onStepChange(activeStep, { replace: true })
  }, [activeStep, step, onStepChange])

  useEffect(() => {
    if (skipDraftPersistRef.current) return
    saveStep(activeStep)
  }, [activeStep, saveStep])

  const previousStep = useRef(activeStep)
  useEffect(() => {
    if (previousStep.current === activeStep) return
    previousStep.current = activeStep
    headingRef.current?.focus()
  }, [activeStep])

  const farmerOptions = useMemo<ComboboxOption[]>(() => {
    return farmers
      .map((item) => toFarmerStorageLink(item))
      .filter((link) => link.isActive)
      .map((link) => ({
        id: link._id,
        label: `${link.name} — Acct #${link.accountNumber}`,
      }))
  }, [farmers])

  const facilityCommodityOptions = useMemo(
    () => toComboboxOptions(activeCommodities),
    [activeCommodities],
  )
  const selectedCommodity = useMemo(
    () => getCommodityById(activeCommodities, resolvedCommodityId),
    [activeCommodities, resolvedCommodityId],
  )
  const facilityVarietyOptions = useMemo(
    () => toComboboxOptions(selectedCommodity?.varieties ?? []),
    [selectedCommodity],
  )
  const bagSizeOptions = useMemo(
    () =>
      getActiveSizesForCommodity(selectedCommodity).map((size) => ({
        value: size.id,
        label: size.name,
      })),
    [selectedCommodity],
  )
  const bagSizeLabelById = useMemo(
    () => new Map(bagSizeOptions.map((option) => [option.value, option.label])),
    [bagSizeOptions],
  )
  const bagSizeIds = useMemo(
    () => getBagSizeIdsForCommodity(selectedCommodity),
    [selectedCommodity],
  )

  const sourcePassesQuery = useShedGradingSourcePasses(
    organizationId,
    gradingDetails.farmerAccountId || null,
  )
  const sourcePassesLoading =
    Boolean(gradingDetails.farmerAccountId) && sourcePassesQuery.isPending

  const mappedSourcePasses = useMemo(
    () => mapGradingSourcePasses(sourcePassesQuery.data ?? []),
    [sourcePassesQuery.data],
  )

  const commodityOptions = useMemo(() => {
    if (!gradingDetails.farmerAccountId || sourcePassesLoading) return []
    return inferCommodityOptionsFromGradingPasses(mappedSourcePasses, activeCommodities)
  }, [
    activeCommodities,
    gradingDetails.farmerAccountId,
    mappedSourcePasses,
    sourcePassesLoading,
  ])
  const varietyOptions = useMemo(() => {
    if (!gradingDetails.farmerAccountId || !gradingDetails.commodityId || sourcePassesLoading) {
      return []
    }
    return inferVarietyOptionsFromGradingPasses(
      mappedSourcePasses,
      gradingDetails.commodityId,
    )
  }, [
    gradingDetails.commodityId,
    gradingDetails.farmerAccountId,
    mappedSourcePasses,
    sourcePassesLoading,
  ])
  const showCommoditySelect =
    facilityHasMultipleCommodities &&
    (!gradingDetails.farmerAccountId ||
      sourcePassesLoading ||
      commodityOptions.length !== 1)

  useEffect(() => {
    if (!gradingDetails.farmerAccountId || !sourcePassesQuery.isSuccess) return
    if (commodityOptions.length !== 1) return
    const onlyId = commodityOptions[0]?.id
    if (!onlyId || gradingDetails.commodityId === onlyId) return
    form.setFieldValue(
      'gradingDetails',
      mergeGradingDetailsPatch(
        form.getFieldValue('gradingDetails'),
        { commodityId: onlyId },
        activeCommodities,
      ),
    )
  }, [
    activeCommodities,
    commodityOptions,
    form,
    gradingDetails.commodityId,
    gradingDetails.farmerAccountId,
    sourcePassesQuery.isSuccess,
  ])

  useEffect(() => {
    if (!gradingDetails.farmerAccountId || !sourcePassesQuery.isSuccess) return
    const details = form.getFieldValue('gradingDetails')
    const commodityStillPresent =
      !details.commodityId ||
      commodityOptions.some((option) => option.id === details.commodityId)
    if (!commodityStillPresent && facilityHasMultipleCommodities) {
      form.setFieldValue(
        'gradingDetails',
        mergeGradingDetailsPatch(
          details,
          { commodityId: '', varietyId: '', selectedSources: [] },
          activeCommodities,
        ),
      )
      return
    }
    const varietyStillPresent =
      !details.varietyId ||
      varietyOptions.some((option) => option.id === details.varietyId)
    if (varietyStillPresent) return
    form.setFieldValue(
      'gradingDetails',
      mergeGradingDetailsPatch(
        details,
        { varietyId: '', selectedSources: [] },
        activeCommodities,
      ),
    )
  }, [
    activeCommodities,
    commodityOptions,
    form,
    gradingDetails.commodityId,
    gradingDetails.farmerAccountId,
    facilityHasMultipleCommodities,
    gradingDetails.varietyId,
    sourcePassesQuery.isSuccess,
    varietyOptions,
  ])

  const candidatePasses = useMemo(() => {
    if (!gradingDetails.farmerAccountId || !gradingDetails.commodityId || !gradingDetails.varietyId) {
      return []
    }
    return mappedSourcePasses
      .filter(
        (pass) =>
          pass.commodityId === gradingDetails.commodityId &&
          pass.varietyId === gradingDetails.varietyId &&
          pass.remainingBags > 0,
      )
      .sort((a, b) => b.gatePassNumber - a.gatePassNumber)
  }, [
    gradingDetails.farmerAccountId,
    gradingDetails.commodityId,
    gradingDetails.varietyId,
    mappedSourcePasses,
  ])

  const selectedGatePasses = useMemo(() => {
    const selected = new Set(gradingDetails.selectedSources.map(sourceKey))
    return candidatePasses
      .filter((pass) => selected.has(`${pass.kind}:${pass.id}`))
      .sort((a, b) => b.gatePassNumber - a.gatePassNumber)
  }, [candidatePasses, gradingDetails.selectedSources])

  const farmerLabel =
    farmerOptions.find((option) => option.id === gradingDetails.farmerAccountId)?.label ??
    gradingDetails.farmerAccountId
  const varietyLabel =
    resolveLabel(facilityVarietyOptions, gradingDetails.varietyId) ||
    resolveLabel(varietyOptions, gradingDetails.varietyId) ||
    gradingDetails.varietyId
  const commodityLabel =
    resolveLabel(facilityCommodityOptions, gradingDetails.commodityId) ||
    resolveLabel(commodityOptions, gradingDetails.commodityId) ||
    gradingDetails.commodityId
  const nextGradingLabel = nextGrading
    ? `#${nextGrading.gradingNumber.toLocaleString('en-IN')}`
    : isNextGradingPending
      ? '…'
      : 'New'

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
    const formIdByStep: Record<StepId, string> = {
      selectSources: 'grading-select-sources-step',
      gradingDetails: 'grading-output-step',
      charges: 'grading-shed-charges-step',
      farmerBilling: 'grading-shed-farmer-billing-step',
      review: 'grading-shed-review-step',
    }
    const el = document.getElementById(formIdByStep[activeStep]) as HTMLFormElement | null
    el?.requestSubmit()
  }, [activeStep])

  const handleReset = useCallback(() => {
    skipDraftPersistRef.current = true

    const resetValues = createEmptyGradingWizardValues(
      getBagSizeIdsForCommodity(getCommodityById(activeCommodities, initialCommodityId)),
      new Date().toISOString(),
      initialCommodityId,
    )

    // Same reference for React props and form.reset so the next layout update()
    // does not treat defaultValues as changed and rewrite the store.
    setDefaultValues(resetValues)
    form.reset(resetValues)
    setSelectedCommodityId(initialCommodityId)
    setSubmitError(null)
    setWizardResetKey((key) => key + 1)
    clearGradingShedWizardDraft()
    onStepChange('selectSources', { replace: true })

    queueMicrotask(() => {
      skipDraftPersistRef.current = false
    })
  }, [activeCommodities, form, initialCommodityId, onStepChange])

  const isBusy = form.state.isSubmitting || createShedGrading.isPending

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
                  Grading gate pass{' '}
                  {isNextGradingPending ? (
                    <Skeleton className="inline-block h-3 w-[4ch] align-middle" />
                  ) : (
                    <span className="text-primary tabular-nums">{nextGradingLabel}</span>
                  )}
                </p>
                <p className="font-heading text-xl font-semibold tracking-tight">
                  {STEP_LABELS[activeStep]}
                </p>
              </div>
            </div>

            <div className="hidden md:block">
              <CardTitle className="font-heading text-xl font-semibold tracking-tight sm:text-2xl">
                Grading Gate Pass{' '}
                {isNextGradingPending ? (
                  <Skeleton
                    className="inline-block h-[1.1em] w-[5ch] align-[-0.15em]"
                    aria-label="Loading grading number"
                  />
                ) : (
                  <span className="text-primary font-mono tabular-nums">{nextGradingLabel}</span>
                )}
              </CardTitle>
              <CardDescription className="mt-1.5">
                Combine shed gate passes and record graded output in five steps.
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

            {activeStep === 'selectSources' ? (
              <GradingSelectSourcesStep
                key={`select-${wizardResetKey}`}
                form={form as never}
                onNext={goNext}
                farmerOptions={farmerOptions}
                commodityOptions={commodityOptions}
                varietyOptions={varietyOptions}
                showCommoditySelect={showCommoditySelect}
                candidatePasses={candidatePasses}
                candidatesLoading={sourcePassesLoading}
                stockLoading={sourcePassesLoading}
                selectedGatePasses={selectedGatePasses}
                activeCommodities={activeCommodities}
              />
            ) : null}

            {activeStep === 'gradingDetails' ? (
              <GradingOutputStep
                key={`output-${wizardResetKey}`}
                form={form as never}
                onNext={goNext}
                selectedGatePasses={selectedGatePasses}
                varietyLabel={varietyLabel}
                bagSizeOptions={bagSizeOptions}
                bagSizeLabelById={bagSizeLabelById}
                bagSizeIds={bagSizeIds}
              />
            ) : null}

            {activeStep === 'charges' ? (
              <GradingShedChargesStep
                key={`charges-${wizardResetKey}`}
                form={form as never}
                onNext={goNext}
              />
            ) : null}

            {activeStep === 'farmerBilling' ? (
              <GradingShedFarmerBillingStep
                key={`farmer-billing-${wizardResetKey}`}
                form={form as never}
                onNext={goNext}
              />
            ) : null}

            {activeStep === 'review' ? (
              <GradingShedReviewStep
                key={`review-${wizardResetKey}`}
                form={form as never}
                onEdit={onStepChange}
                farmerLabel={farmerLabel}
                varietyLabel={varietyLabel}
                commodityLabel={commodityLabel}
                selectedGatePasses={selectedGatePasses}
                bagSizeLabelById={bagSizeLabelById}
                gatePassNoLabel={nextGradingLabel}
              />
            ) : null}
          </CardContent>
        </Card>
      </div>

      <div
        className={cn(
          'border-border/60 bg-background/95 supports-backdrop-filter:bg-background/80 fixed inset-x-0 z-40 border-t backdrop-blur md:static md:z-auto md:mx-auto md:mt-0 md:mb-4 md:w-full md:max-w-7xl md:border-0 md:bg-transparent md:px-4 md:backdrop-blur-none',
        )}
        style={{ bottom: 'var(--mobile-tab-bar-clearance, 0px)' }}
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
                  ? 'Submitting…'
                  : 'Confirm & submit'
                : 'Next'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
