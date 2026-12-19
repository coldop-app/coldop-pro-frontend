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
import { CreateDirectShedFormSkeleton } from '@/features/shed/components/create-direct-shed-form-skeleton'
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
import { useCreateDirectEntryToShed } from '@/features/shed/hooks/use-create-direct-entry-to-shed'
import { useNextDirectEntryToShedNumber } from '@/features/shed/hooks/use-next-direct-entry-to-shed-number'
import { useUpdateDirectEntryToShed } from '@/features/shed/hooks/use-update-direct-entry-to-shed'
import type { DirectShedFormSchemaConfig } from '@/features/shed/schemas/direct-shed-form-schema'
import { createDirectShedFormSchema } from '@/features/shed/schemas/direct-shed-form-schema'
import type { DirectEntryToShedDetails } from '@/features/shed/types'
import { toCreateDirectEntryToShedInput } from '@/features/shed/utils/to-create-direct-entry-to-shed-input'
import { toEditDirectShedWizardValues } from '@/features/shed/utils/to-edit-direct-shed-wizard-values'
import { DirectShedChargesStep } from '@/features/shed/direct-wizard/charges-step'
import {
  clearDirectShedWizardDraft,
  useDirectShedWizardDraft,
} from '@/features/shed/direct-wizard/draft-store'
import { DirectShedFarmerBillingStep } from '@/features/shed/direct-wizard/farmer-billing-step'
import { DirectShedDetailsStep } from '@/features/shed/direct-wizard/details-step'
import {
  createEmptyDirectShedWizardValues,
  directShedWizardFormOptions,
} from '@/features/shed/direct-wizard/options'
import { DirectShedReviewStep } from '@/features/shed/direct-wizard/review-step'
import {
  createDirectShedWizardSchema,
  getFurthestStepIndex,
  STEPS,
  STEP_LABELS,
  type DirectShedWizardValues,
  type StepId,
} from '@/features/shed/direct-wizard/schema'
import { ApiError } from '@/lib/api/client'
import { useAppForm } from '@/lib/form/form'
import { cn } from '@/lib/utils'
import { useSessionStore } from '@/stores/session-store'

type Props = {
  step: StepId | undefined
  onStepChange: (step: StepId, options?: { replace?: boolean }) => void
  onComplete: () => Promise<void> | void
  mode?: 'create' | 'edit'
  editGatePass?: DirectEntryToShedDetails
}

export function DirectShedWizard(props: Props) {
  const mode = props.mode ?? 'create'
  const organizationId = useSessionStore((state) => state.activeOrganizationId)
  const preferencesQuery = useFacilityPreferences(organizationId)
  const commoditiesQuery = useCommodities(organizationId)
  const farmersQuery = useFarmers(organizationId)

  if (!organizationId) {
    return (
      <div className="mx-auto w-full max-w-4xl p-4">
        <p className="text-muted-foreground text-sm">
          Select a cold storage to {mode === 'edit' ? 'edit' : 'create'} a direct shed entry.
        </p>
      </div>
    )
  }

  const failed = [preferencesQuery, commoditiesQuery, farmersQuery].find((query) => query.isError)
  if (failed) {
    const message =
      failed.error instanceof ApiError && failed.error.message
        ? failed.error.message
        : 'Could not load the data needed for a direct shed entry.'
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
    return <CreateDirectShedFormSkeleton />
  }

  return (
    <DirectShedWizardForm
      {...props}
      mode={mode}
      organizationId={organizationId}
      coldStoragePreferences={preferencesQuery.data}
      commodities={commoditiesQuery.data}
      farmers={farmersQuery.data}
    />
  )
}

type FormProps = Props & {
  mode: 'create' | 'edit'
  organizationId: string
  coldStoragePreferences: ColdStoragePreferences
  commodities: Commodity[]
  farmers: NonNullable<ReturnType<typeof useFarmers>['data']>
}

function DirectShedWizardForm({
  step,
  onStepChange,
  onComplete,
  mode,
  editGatePass,
  organizationId,
  coldStoragePreferences,
  commodities,
  farmers,
}: FormProps) {
  const isEdit = mode === 'edit' && editGatePass != null
  const [todayIso] = useState(() => new Date().toISOString())
  const chargesQuery = useCharges(organizationId)
  const charges = chargesQuery.data
  const createDirectEntryToShed = useCreateDirectEntryToShed(organizationId)
  const updateDirectEntryToShed = useUpdateDirectEntryToShed(organizationId)
  const { data: nextGatePass, isPending: isNextGatePassPending } =
    useNextDirectEntryToShedNumber(isEdit ? null : organizationId)

  const enableWeightTracking = coldStoragePreferences.enableWeightTracking
  const activeCommodities = useMemo(
    () => commodities.filter((commodity) => commodity.active),
    [commodities],
  )
  const initialCommodityId = getDefaultCommodityId(activeCommodities)
  const showCommoditySelect = shouldShowCommoditySelect(activeCommodities)

  const editBagSizeIds = useMemo(
    () =>
      editGatePass
        ? getBagSizeIdsForCommodity(
            getCommodityById(activeCommodities, editGatePass.commodityId) ??
              getCommodityById(commodities, editGatePass.commodityId),
          )
        : [],
    [activeCommodities, commodities, editGatePass],
  )

  const editInitialValues = useMemo(
    () => (editGatePass ? toEditDirectShedWizardValues(editGatePass, editBagSizeIds) : null),
    [editBagSizeIds, editGatePass],
  )

  const [selectedCommodityId, setSelectedCommodityId] = useState(
    () =>
      editInitialValues?.directShedDetails.commodityId ||
      initialCommodityId,
  )
  const resolvedCommodityId = selectedCommodityId || initialCommodityId

  const schemaConfig = useMemo<DirectShedFormSchemaConfig>(
    () => ({
      bagSizes: getBagSizeIdsForCommodity(
        getCommodityById(activeCommodities, resolvedCommodityId),
      ),
      requireWeight: enableWeightTracking,
    }),
    [activeCommodities, enableWeightTracking, resolvedCommodityId],
  )

  const detailsSchema = useMemo(
    () => createDirectShedFormSchema(schemaConfig),
    [schemaConfig],
  )
  const wizardSchema = useMemo(
    () => createDirectShedWizardSchema(schemaConfig),
    [schemaConfig],
  )
  const wizardSchemaRef = useRef(wizardSchema)
  wizardSchemaRef.current = wizardSchema

  // Kept in state so Reset can update it. TanStack Form's layout `update(opts)`
  // re-applies `defaultValues` whenever the form is untouched — and `reset()`
  // clears isTouched — so a stale draft default would immediately undo reset.
  const [defaultValues, setDefaultValues] = useState(() => {
    if (isEdit && editInitialValues) return editInitialValues

    const draft = useDirectShedWizardDraft.getState().values
    const hasDraft =
      useDirectShedWizardDraft.getState().savedAt > 0 &&
      (draft.directShedDetails.farmerAccountId !== '' ||
        draft.directShedDetails.shedOptionId !== '' ||
        draft.directShedDetails.varietyId !== '' ||
        draft.charges.selectedIds.length > 0 ||
        draft.farmerBilling.selectedIds.length > 0 ||
        draft.directShedDetails.quantities.some((row) => (row.qty ?? 0) > 0))

    if (hasDraft) return draft
    return createEmptyDirectShedWizardValues(todayIso, {
      commodityId: initialCommodityId,
      bagSizeIds: getBagSizeIdsForCommodity(
        getCommodityById(activeCommodities, initialCommodityId),
      ),
    })
  })

  useEffect(() => {
    const draftCommodityId = defaultValues.directShedDetails.commodityId
    if (draftCommodityId) setSelectedCommodityId(draftCommodityId)
  }, [defaultValues.directShedDetails.commodityId])

  const saveValues = useDirectShedWizardDraft((s) => s.saveValues)
  const saveStep = useDirectShedWizardDraft((s) => s.saveStep)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [wizardResetKey, setWizardResetKey] = useState(0)
  const skipDraftPersistRef = useRef(false)

  const form = useAppForm({
    ...directShedWizardFormOptions,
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
      let payload: DirectShedWizardValues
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

      const input = toCreateDirectEntryToShedInput(payload.directShedDetails, {
        labourCharges: labourChargesFromForm(payload.charges, chargeIds),
        recoverChargeIds,
        enableWeightTracking,
      })

      try {
        if (isEdit && editGatePass) {
          await updateDirectEntryToShed.mutateAsync({
            directEntryToShedId: editGatePass.id,
            input,
          })
        } else {
          await createDirectEntryToShed.mutateAsync(input)
        }
      } catch (error) {
        setSubmitError(
          error instanceof ApiError && error.message
            ? error.message
            : error instanceof Error && error.message
              ? error.message
              : isEdit
                ? 'We could not update the direct shed entry. Please try again.'
                : 'We could not create the direct shed entry. Please try again.',
        )
        return
      }

      skipDraftPersistRef.current = true
      if (!isEdit) clearDirectShedWizardDraft()
      await onComplete()
    },
  })

  useEffect(() => {
    if (isEdit) return
    const subscription = form.store.subscribe(() => {
      if (skipDraftPersistRef.current) return
      saveValues(form.store.state.values)
    })
    return () => {
      subscription.unsubscribe()
    }
  }, [form.store, isEdit, saveValues])

  const furthest = useSelector(form.store, (s) =>
    getFurthestStepIndex(s.values, detailsSchema),
  )
  const requested = step ?? (isEdit ? 'directShedDetails' : useDirectShedWizardDraft.getState().step)
  const requestedIndex = STEPS.indexOf(requested)
  const activeStep = STEPS[Math.min(requestedIndex === -1 ? 0 : requestedIndex, furthest)]

  useEffect(() => {
    if (activeStep !== step) onStepChange(activeStep, { replace: true })
  }, [activeStep, step, onStepChange])

  useEffect(() => {
    if (isEdit || skipDraftPersistRef.current) return
    saveStep(activeStep)
  }, [activeStep, isEdit, saveStep])

  const headingRef = useRef<HTMLHeadingElement>(null)
  const previousStep = useRef(activeStep)
  useEffect(() => {
    if (previousStep.current === activeStep) return
    previousStep.current = activeStep
    headingRef.current?.focus()
  }, [activeStep])

  const allFarmerLinks = useMemo(
    () => farmers.map((item) => toFarmerStorageLink(item)),
    [farmers],
  )
  const farmerLinks = useMemo(
    () => allFarmerLinks.filter((link) => link.isActive),
    [allFarmerLinks],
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

  const getFarmerLabel = useCallback(
    (farmerAccountId: string) =>
      farmerOptions.find((option) => option.id === farmerAccountId)?.label ?? farmerAccountId,
    [farmerOptions],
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
    if (activeStep === 'directShedDetails') {
      const el = document.getElementById('direct-shed-details-step') as HTMLFormElement | null
      el?.requestSubmit()
      return
    }
    if (activeStep === 'charges') {
      const el = document.getElementById('direct-shed-charges-step') as HTMLFormElement | null
      el?.requestSubmit()
      return
    }
    if (activeStep === 'farmerBilling') {
      const el = document.getElementById(
        'direct-shed-farmer-billing-step',
      ) as HTMLFormElement | null
      el?.requestSubmit()
      return
    }
    const el = document.getElementById('direct-shed-review-step') as HTMLFormElement | null
    el?.requestSubmit()
  }, [activeStep])

  const handleReset = useCallback(() => {
    skipDraftPersistRef.current = true

    const resetValues =
      isEdit && editGatePass
        ? toEditDirectShedWizardValues(editGatePass, editBagSizeIds)
        : createEmptyDirectShedWizardValues(new Date().toISOString(), {
            commodityId: initialCommodityId,
            bagSizeIds: getBagSizeIds(initialCommodityId),
          })

    // Same reference for React props and form.reset so the next layout update()
    // does not treat defaultValues as changed and rewrite the store.
    setDefaultValues(resetValues)
    form.reset(resetValues)
    setSelectedCommodityId(
      resetValues.directShedDetails.commodityId || initialCommodityId,
    )
    setSubmitError(null)
    setWizardResetKey((key) => key + 1)
    if (!isEdit) clearDirectShedWizardDraft()
    onStepChange('directShedDetails', { replace: true })

    queueMicrotask(() => {
      skipDraftPersistRef.current = false
    })
  }, [
    editBagSizeIds,
    editGatePass,
    form,
    getBagSizeIds,
    initialCommodityId,
    isEdit,
    onStepChange,
  ])

  const isBusy =
    form.state.isSubmitting ||
    createDirectEntryToShed.isPending ||
    updateDirectEntryToShed.isPending
  const nextGatePassLabel =
    isEdit && editGatePass
      ? `#${editGatePass.gatePassNumber.toLocaleString('en-IN')}`
      : nextGatePass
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
                  Direct Shed Incoming{' '}
                  <span className="text-primary tabular-nums">{nextGatePassLabel}</span>
                </p>
                <p className="font-heading text-xl font-semibold tracking-tight">
                  {STEP_LABELS[activeStep]}
                </p>
              </div>
            </div>

            <div className="hidden md:block">
              <CardTitle className="font-heading text-xl font-semibold tracking-tight sm:text-2xl">
                Direct Shed Incoming{' '}
                <span className="text-primary tabular-nums">{nextGatePassLabel}</span>
              </CardTitle>
              <CardDescription className="mt-1.5">
                Record material that arrives directly at the shed in four steps.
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

            {activeStep === 'directShedDetails' ? (
              <DirectShedDetailsStep
                key={`details-${wizardResetKey}`}
                form={form as never}
                onNext={goNext}
                farmerOptions={farmerOptions}
                allFarmerLinks={allFarmerLinks}
                commodityOptions={commodityOptions}
                varietyOptions={varietyOptions}
                shedOptions={shedOptions}
                bagSizeOptions={bagSizeOptions}
                showCommoditySelect={showCommoditySelect}
                enableWeightTracking={enableWeightTracking}
                schemaConfig={schemaConfig}
                onCommodityChange={setSelectedCommodityId}
                getBagSizeIdsForCommodity={getBagSizeIds}
              />
            ) : null}

            {activeStep === 'charges' ? (
              <DirectShedChargesStep
                key={`charges-${wizardResetKey}`}
                form={form as never}
                onNext={goNext}
              />
            ) : null}

            {activeStep === 'farmerBilling' ? (
              <DirectShedFarmerBillingStep
                key={`farmer-billing-${wizardResetKey}`}
                form={form as never}
                onNext={goNext}
              />
            ) : null}

            {activeStep === 'review' ? (
              <form.Subscribe
                key={`review-${wizardResetKey}`}
                selector={(state) => state.values.directShedDetails}
              >
                {(details) => (
                  <DirectShedReviewStep
                    form={form as never}
                    onEdit={onStepChange}
                    farmerLabel={getFarmerLabel(details.farmerAccountId)}
                    commodityLabel={resolveLabel(commodityOptions, details.commodityId)}
                    varietyLabel={resolveLabel(varietyOptions, details.varietyId)}
                    shedLabel={resolveLabel(shedOptions, details.shedOptionId)}
                    bagSizeLabelById={bagSizeLabelById}
                    showCommodity={showCommoditySelect}
                    enableWeightTracking={enableWeightTracking}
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
              {activeStep === 'review'
                ? isBusy
                  ? isEdit
                    ? 'Saving…'
                    : 'Submitting…'
                  : isEdit
                    ? 'Confirm & save'
                    : 'Confirm & submit'
                : 'Next'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
