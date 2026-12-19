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
import { CreateIncomingFormSkeleton } from '@/features/incoming/components/create-incoming-form-skeleton'
import { useCreateIncomingGatePass } from '@/features/incoming/hooks/use-create-incoming-gate-pass'
import { useNextGatePassNumber } from '@/features/incoming/hooks/use-next-gate-pass-number'
import { useUpdateIncomingGatePass } from '@/features/incoming/hooks/use-update-incoming-gate-pass'
import { createIncomingFormSchema } from '@/features/incoming/schemas/incoming-form-schema'
import type { IncomingGatePassDetails } from '@/features/incoming/types'
import {
  activeStockFilterOptions,
  buildIncomingFormSchemaConfig,
  getActiveSizesForCommodity,
  getBagSizeIdsForCommodity,
  getCommodityById,
  getDefaultCommodityId,
  resolveLabel,
  shouldShowCommoditySelect,
  toComboboxOptions,
} from '@/features/incoming/utils/incoming-preferences'
import { toCreateIncomingGatePassInput } from '@/features/incoming/utils/to-create-incoming-gate-pass-input'
import {
  stockMovedLotIds,
  toEditIncomingWizardValues,
} from '@/features/incoming/utils/to-edit-incoming-wizard-values'
import { toUpdateIncomingGatePassInput } from '@/features/incoming/utils/to-update-incoming-gate-pass-input'
import { labourChargesFromForm } from '@/features/incoming/wizard/charges-form'
import { ChargesStep } from '@/features/incoming/wizard/charges-step'
import {
  clearIncomingWizardDraft,
  hasMeaningfulDraft,
  incomingDraftKey,
  readIncomingWizardDraft,
  useIncomingWizardDrafts,
} from '@/features/incoming/wizard/draft-store'
import { FarmerBillingStep } from '@/features/incoming/wizard/farmer-billing-step'
import { GatePassStep } from '@/features/incoming/wizard/gate-pass-step'
import {
  createEmptyIncomingWizardValues,
  incomingWizardFormOptions,
} from '@/features/incoming/wizard/options'
import { ReviewStep } from '@/features/incoming/wizard/review-step'
import {
  createIncomingWizardSchema,
  getFurthestStepIndex,
  STEP_LABELS,
  wizardSteps,
  type IncomingWizardValues,
  type StepId,
} from '@/features/incoming/wizard/schema'
import { focusFirstInvalid } from '@/features/incoming/wizard/wizard-utils'
import { useFarmers } from '@/features/people/hooks/use-farmers'
import { toFarmerStorageLink } from '@/features/people/map-farmer'
import { useChambers } from '@/features/settings/hooks/use-chambers'
import { useCharges } from '@/features/settings/hooks/use-charges'
import { useCommodities } from '@/features/settings/hooks/use-commodities'
import { useFacilityPreferences } from '@/features/settings/hooks/use-facility-preferences'
import { useFacilityProfile } from '@/features/settings/hooks/use-facility-profile'
import type {
  ChamberWithFloors,
  ColdStoragePreferences,
  Commodity,
} from '@/features/settings/types'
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
  editGatePass?: IncomingGatePassDetails
}

/**
 * Loads the reference data the wizard depends on, then mounts the form once.
 * The form's initial values come from the saved draft + this data, so they must not change later.
 */
export function IncomingWizard(props: Props) {
  const organizationId = useSessionStore((state) => state.activeOrganizationId)
  const preferencesQuery = useFacilityPreferences(organizationId)
  const commoditiesQuery = useCommodities(organizationId)
  const farmersQuery = useFarmers(organizationId)
  const chambersQuery = useChambers(organizationId)

  const mode = props.mode ?? 'create'

  if (!organizationId) {
    return (
      <div className="mx-auto w-full max-w-4xl p-4">
        <p className="text-muted-foreground text-sm">
          Select a cold storage to {mode === 'edit' ? 'edit' : 'create'} an incoming gate pass.
        </p>
      </div>
    )
  }

  const failed = [preferencesQuery, commoditiesQuery, farmersQuery, chambersQuery].find(
    (query) => query.isError,
  )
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
            for (const query of [preferencesQuery, commoditiesQuery, farmersQuery, chambersQuery]) {
              if (query.isError) void query.refetch()
            }
          }}
        >
          Try again
        </Button>
      </div>
    )
  }

  if (
    !preferencesQuery.data ||
    !commoditiesQuery.data ||
    !farmersQuery.data ||
    !chambersQuery.data
  ) {
    return <CreateIncomingFormSkeleton />
  }

  return (
    <IncomingWizardForm
      {...props}
      organizationId={organizationId}
      coldStoragePreferences={preferencesQuery.data}
      commodities={commoditiesQuery.data}
      farmers={farmersQuery.data}
      chambers={chambersQuery.data}
    />
  )
}

type FormProps = Props & {
  organizationId: string
  coldStoragePreferences: ColdStoragePreferences
  commodities: Commodity[]
  farmers: NonNullable<ReturnType<typeof useFarmers>['data']>
  chambers: ChamberWithFloors[]
}

/** Drop draft references that no longer exist (deleted farmer, retired size, moved chamber, …). */
function sanitizeDraftValues(
  draft: IncomingWizardValues,
  context: {
    activeCommodities: Commodity[]
    fallbackCommodityId: string
    activeFarmerIds: Set<string>
    stockFilterIds: Set<string>
    chambers: ChamberWithFloors[]
  },
): IncomingWizardValues {
  const { activeCommodities, fallbackCommodityId, activeFarmerIds, stockFilterIds, chambers } =
    context
  const gatePass = { ...draft.gatePass }

  const commodityKnown = activeCommodities.some((item) => item.id === gatePass.commodity)
  const commodityId = commodityKnown ? gatePass.commodity : fallbackCommodityId
  const commodity = getCommodityById(activeCommodities, commodityId)
  const sizeIds = getBagSizeIdsForCommodity(commodity)

  if (!commodityKnown) {
    gatePass.commodity = commodityId
    gatePass.variety = ''
    gatePass.stockFilter = ''
    gatePass.quantities = createEmptyIncomingWizardValues('', sizeIds).gatePass.quantities
  }

  if (!activeFarmerIds.has(gatePass.farmerAccountId)) gatePass.farmerAccountId = ''
  if (!(commodity?.varieties ?? []).some((v) => v.active && v.id === gatePass.variety)) {
    gatePass.variety = ''
  }
  if (!stockFilterIds.has(gatePass.stockFilter)) gatePass.stockFilter = ''

  const sizeSet = new Set(sizeIds)
  if (gatePass.quantities.some((row) => row.size !== '' && !sizeSet.has(row.size))) {
    gatePass.quantities = createEmptyIncomingWizardValues('', sizeIds).gatePass.quantities
  }

  const chamberById = new Map(chambers.map((group) => [group.chamber.id, group]))
  gatePass.quantities = gatePass.quantities.map((row) => {
    if (row.chamber === '') return row
    const group = chamberById.get(row.chamber)
    if (!group) return { ...row, chamber: '', floor: '' }
    if (row.floor !== '' && !group.floors.some((floor) => floor.id === row.floor)) {
      return { ...row, floor: '' }
    }
    return row
  })

  return { ...draft, gatePass }
}

function IncomingWizardForm({
  step,
  onStepChange,
  onComplete,
  organizationId,
  coldStoragePreferences,
  commodities,
  farmers,
  chambers,
  mode = 'create',
  editGatePass,
}: FormProps) {
  const isEdit = mode === 'edit' && editGatePass != null
  const userId = useSessionStore((state) => state.user?.id)
  const draftKey = incomingDraftKey(organizationId, userId)
  const profileQuery = useFacilityProfile(organizationId)
  const profileReady = profileQuery.isSuccess || profileQuery.isError
  const financesEnabled =
    profileQuery.data?.enabledFeatures.includes('FINANCES') ?? false
  const steps = useMemo(() => wizardSteps(financesEnabled), [financesEnabled])

  const [todayIso] = useState(() => new Date().toISOString())
  const chargesQuery = useCharges(
    profileReady && financesEnabled ? organizationId : null,
  )
  const charges = chargesQuery.data
  const createGatePass = useCreateIncomingGatePass(organizationId)
  const updateGatePass = useUpdateIncomingGatePass(organizationId)
  const { data: nextGatePass, isPending: isNextGatePassPending } = useNextGatePassNumber(
    isEdit ? null : organizationId,
  )
  const quantityLockedRowIds = useMemo(
    () => (editGatePass ? stockMovedLotIds(editGatePass) : undefined),
    [editGatePass],
  )
  const existingLotIds = useMemo(
    () => new Set(editGatePass?.lots.map((lot) => lot.id) ?? []),
    [editGatePass],
  )
  const nextGatePassLabel = isEdit
    ? `#${editGatePass.gatePassNumber.toLocaleString('en-IN')}`
    : nextGatePass
      ? `#${nextGatePass.gatePassNumber.toLocaleString('en-IN')}`
      : 'New'

  const enableWeightTracking = coldStoragePreferences.enableWeightTracking
  const stockFilterEnabled = coldStoragePreferences.stockFilterEnabled
  const customMarkaEnabled = coldStoragePreferences.customMarkaEnabled
  const markaFormat = coldStoragePreferences.markaFormat

  const activeCommodities = useMemo(
    () => commodities.filter((commodity) => commodity.active),
    [commodities],
  )
  const initialCommodityId = getDefaultCommodityId(activeCommodities)
  const initialBagSizeIds = getBagSizeIdsForCommodity(
    getCommodityById(activeCommodities, initialCommodityId),
  )

  const [initialDraft] = useState(() => {
    if (isEdit) return null
    const draft = readIncomingWizardDraft(draftKey)
    if (!hasMeaningfulDraft(draft)) return null
    return {
      step: draft.step,
      values: sanitizeDraftValues(draft.values, {
        activeCommodities,
        fallbackCommodityId: initialCommodityId,
        activeFarmerIds: new Set(
          farmers.filter((farmer) => farmer.status === 'active').map((farmer) => farmer.id),
        ),
        stockFilterIds: new Set(
          activeStockFilterOptions(coldStoragePreferences.stockFilterOptions).map(
            (option) => option.id,
          ),
        ),
        chambers,
      }),
    }
  })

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
    () =>
      editGatePass ? toEditIncomingWizardValues(editGatePass, editBagSizeIds) : null,
    [editBagSizeIds, editGatePass],
  )

  const [selectedCommodityId, setSelectedCommodityId] = useState(
    () =>
      editInitialValues?.gatePass.commodity ||
      initialDraft?.values.gatePass.commodity ||
      initialCommodityId,
  )
  const resolvedCommodityId = selectedCommodityId || initialCommodityId

  const schemaConfig = useMemo(
    () => ({
      ...buildIncomingFormSchemaConfig(
        activeCommodities,
        resolvedCommodityId,
        coldStoragePreferences,
      ),
      requireWeight: enableWeightTracking,
    }),
    [activeCommodities, resolvedCommodityId, coldStoragePreferences, enableWeightTracking],
  )
  const gatePassSchema = useMemo(() => createIncomingFormSchema(schemaConfig), [schemaConfig])
  const wizardSchema = useMemo(() => createIncomingWizardSchema(schemaConfig), [schemaConfig])

  // Kept in state so Reset can update it. TanStack Form's layout `update(opts)`
  // re-applies `defaultValues` whenever the form is untouched — and `reset()`
  // clears isTouched — so a stale draft default would immediately undo reset.
  const [defaultValues, setDefaultValues] = useState(
    () =>
      editInitialValues ??
      initialDraft?.values ??
      createEmptyIncomingWizardValues(initialCommodityId, initialBagSizeIds, todayIso),
  )

  const saveDraft = useIncomingWizardDrafts((s) => s.saveDraft)
  const saveStep = useIncomingWizardDrafts((s) => s.saveStep)
  const [submitError, setSubmitError] = useState<string | null>(null)
  /** Bumps to remount step UIs (clears combobox local state). */
  const [wizardResetKey, setWizardResetKey] = useState(0)
  /** Skip draft persist while resetting or after a successful submit. */
  const skipDraftPersistRef = useRef(false)
  const activeStepRef = useRef<StepId>(initialDraft?.step ?? 'gatePass')

  const form = useAppForm({
    ...incomingWizardFormOptions,
    defaultValues,
    onSubmitInvalid: ({ value }) => {
      onStepChange(steps[getFurthestStepIndex(value, gatePassSchema, steps)] ?? 'gatePass')
      focusFirstInvalid()
    },
    onSubmit: async ({ value }) => {
      setSubmitError(null)
      const payload = wizardSchema.parse(value)

      const activeIncomingIds = new Set(
        (charges ?? [])
          .filter((charge) => charge.category === 'INCOMING' && charge.status === 'active')
          .map((charge) => charge.id),
      )
      const chargeIds = financesEnabled
        ? payload.charges.selectedIds.filter((id) => activeIncomingIds.has(id))
        : []
      const chargeIdSet = new Set(chargeIds)
      const recoverChargeIds = financesEnabled
        ? payload.farmerBilling.selectedIds.filter((id) => chargeIdSet.has(id))
        : []

      const mappingOptions = {
        stockFilterEnabled,
        enableWeightTracking,
        labourCharges: labourChargesFromForm(payload.charges, chargeIds),
        recoverChargeIds,
      }

      try {
        if (isEdit && editGatePass) {
          await updateGatePass.mutateAsync({
            gatePassId: editGatePass.id,
            input: toUpdateIncomingGatePassInput(payload.gatePass, {
              ...mappingOptions,
              existingLotIds,
            }),
          })
        } else {
          await createGatePass.mutateAsync(
            toCreateIncomingGatePassInput(payload.gatePass, mappingOptions),
          )
        }
      } catch (error) {
        // The mutation already raised a toast; keep the reason visible next to the form too.
        setSubmitError(
          error instanceof ApiError && error.message
            ? error.message
            : `We could not ${isEdit ? 'update' : 'create'} the gate pass. Please try again.`,
        )
        return
      }

      skipDraftPersistRef.current = true
      if (!isEdit) clearIncomingWizardDraft(draftKey)
      await onComplete()
    },
  })

  useEffect(() => {
    const subscription = form.store.subscribe(() => {
      const values = form.store.state.values
      const commodity = values.gatePass.commodity
      if (commodity && commodity !== selectedCommodityId) {
        setSelectedCommodityId(commodity)
      }
      if (isEdit || skipDraftPersistRef.current) return
      saveDraft(draftKey, values, activeStepRef.current)
    })
    return () => {
      subscription.unsubscribe()
    }
  }, [form.store, saveDraft, draftKey, selectedCommodityId, isEdit])

  const furthest = useSelector(form.store, (s) =>
    getFurthestStepIndex(s.values, gatePassSchema, steps),
  )
  const requested = step ?? initialDraft?.step ?? 'gatePass'
  const requestedIndex = steps.indexOf(requested)
  const clampedIndex = Math.min(requestedIndex === -1 ? 0 : requestedIndex, furthest)
  const activeStep = steps[clampedIndex] ?? 'gatePass'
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

  const allFarmerLinks = useMemo(() => farmers.map((item) => toFarmerStorageLink(item)), [farmers])
  const farmerLinks = useMemo(
    () => allFarmerLinks.filter((link) => link.isActive),
    [allFarmerLinks],
  )
  const farmerOptions = useMemo(
    () =>
      farmerLinks.map((link) => ({
        id: link._id,
        label: `${link.name} — Acct #${link.accountNumber}`,
      })),
    [farmerLinks],
  )

  const showCommoditySelect = shouldShowCommoditySelect(activeCommodities)
  const selectedCommodity = useMemo(
    () => getCommodityById(activeCommodities, resolvedCommodityId),
    [activeCommodities, resolvedCommodityId],
  )
  const varietyOptions = useMemo(
    () =>
      toComboboxOptions((selectedCommodity?.varieties ?? []).filter((variety) => variety.active)),
    [selectedCommodity],
  )
  const stockFilterOptions = useMemo(
    () =>
      toComboboxOptions(
        activeStockFilterOptions(coldStoragePreferences.stockFilterOptions).map((option) => ({
          id: option.id,
          label: option.label,
        })),
      ),
    [coldStoragePreferences.stockFilterOptions],
  )
  const commodityOptions = useMemo(() => toComboboxOptions(activeCommodities), [activeCommodities])
  const bagSizeOptions = useMemo(
    () =>
      getActiveSizesForCommodity(selectedCommodity).map((size) => ({
        id: size.id,
        label: size.name,
      })),
    [selectedCommodity],
  )
  const sizeLabelById = useMemo(
    () => new Map(bagSizeOptions.map((option) => [option.id, option.label])),
    [bagSizeOptions],
  )
  const chamberLabelById = useMemo(() => {
    const map = new Map<string, string>()
    for (const group of chambers) {
      map.set(group.chamber.id, group.chamber.name?.trim() || group.chamber.id)
      for (const floor of group.floors) {
        map.set(floor.id, floor.name?.trim() || floor.id)
      }
    }
    return map
  }, [chambers])

  const getFarmerLabel = useCallback(
    (farmerAccountId: string) =>
      farmerOptions.find((option) => option.id === farmerAccountId)?.label ?? farmerAccountId,
    [farmerOptions],
  )
  const getFarmerCostPerBag = useCallback(
    (farmerAccountId: string) =>
      farmerLinks.find((link) => link._id === farmerAccountId)?.costPerBag,
    [farmerLinks],
  )
  const getFarmerRateUnit = useCallback(
    (farmerAccountId: string) =>
      farmerLinks.find((link) => link._id === farmerAccountId)?.rateUnit ?? 'bag',
    [farmerLinks],
  )

  const activeIndex = steps.indexOf(activeStep)
  const stepperSteps = steps.map((id) => ({ id, label: STEP_LABELS[id] }))

  const goNext = useCallback(() => {
    onStepChange(steps[Math.min(activeIndex + 1, steps.length - 1)] ?? 'review')
  }, [activeIndex, onStepChange, steps])

  const goBack = useCallback(() => {
    onStepChange(steps[Math.max(activeIndex - 1, 0)] ?? 'gatePass')
  }, [activeIndex, onStepChange, steps])

  const submitCurrentStep = useCallback(() => {
    const formId = {
      gatePass: 'incoming-gate-pass-step',
      charges: 'incoming-charges-step',
      farmerBilling: 'incoming-farmer-billing-step',
      review: 'incoming-review-step',
    }[activeStep]
    ;(document.getElementById(formId) as HTMLFormElement | null)?.requestSubmit()
  }, [activeStep])

  const handleReset = useCallback(() => {
    skipDraftPersistRef.current = true

    const resetValues =
      isEdit && editGatePass
        ? toEditIncomingWizardValues(editGatePass, editBagSizeIds)
        : createEmptyIncomingWizardValues(
            initialCommodityId,
            getBagSizeIdsForCommodity(getCommodityById(activeCommodities, initialCommodityId)),
            new Date().toISOString(),
          )

    // Same reference for React props and form.reset so the next layout update()
    // does not treat defaultValues as changed and rewrite the store.
    setDefaultValues(resetValues)
    form.reset(resetValues)
    setSelectedCommodityId(resetValues.gatePass.commodity || initialCommodityId)
    setSubmitError(null)
    setWizardResetKey((key) => key + 1)
    if (!isEdit) clearIncomingWizardDraft(draftKey)
    onStepChange('gatePass', { replace: true })

    // Re-enable draft persistence after reset side-effects settle.
    queueMicrotask(() => {
      skipDraftPersistRef.current = false
    })
  }, [
    activeCommodities,
    draftKey,
    editBagSizeIds,
    editGatePass,
    form,
    initialCommodityId,
    isEdit,
    onStepChange,
  ])

  const isBusy =
    form.state.isSubmitting || createGatePass.isPending || updateGatePass.isPending

  if (!profileReady) {
    return <CreateIncomingFormSkeleton />
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="mx-auto flex min-h-0 w-full max-w-4xl flex-1 flex-col gap-3 p-4 pb-[calc(5.5rem+var(--mobile-tab-bar-clearance,0px))] md:pb-4">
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
                  Incoming Gate Pass{' '}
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
                Incoming Gate Pass{' '}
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
                  ? financesEnabled
                    ? 'Edit this incoming gate pass in four steps.'
                    : 'Edit this incoming gate pass.'
                  : financesEnabled
                    ? 'Create an incoming gate pass in four steps.'
                    : 'Create an incoming gate pass.'}
              </CardDescription>
            </div>

            <h1 ref={headingRef} tabIndex={-1} className="font-heading sr-only outline-none">
              {STEP_LABELS[activeStep]}
            </h1>

            <FormStepper
              steps={stepperSteps}
              currentIndex={Math.max(activeIndex, 0)}
              furthestIndex={furthest}
              onStepSelect={(index) => onStepChange(steps[index] ?? 'gatePass')}
            />
          </CardHeader>

          <CardContent className="min-h-0 flex-1 px-4 pt-6 pb-6 sm:px-6">
            {submitError ? (
              <p role="alert" className="text-destructive mb-4 text-sm">
                {submitError}
              </p>
            ) : null}

            {activeStep === 'gatePass' ? (
              <GatePassStep
                key={`gate-pass-${wizardResetKey}`}
                // withForm props.form is invariant across validator generics; shared options keep runtime aligned.
                form={form as never}
                onNext={goNext}
                gatePassSchema={gatePassSchema}
                commodities={commodities}
                farmerLinks={farmerLinks}
                allFarmerLinks={allFarmerLinks}
                chambers={chambers}
                coldStoragePreferences={coldStoragePreferences}
                organizationId={organizationId}
                nextGatePassNumber={nextGatePass?.gatePassNumber}
                enableWeightTracking={enableWeightTracking}
                customMarkaEnabled={customMarkaEnabled}
                markaFormat={markaFormat}
                quantityLockedRowIds={quantityLockedRowIds}
              />
            ) : null}

            {financesEnabled && activeStep === 'charges' ? (
              <ChargesStep key={`charges-${wizardResetKey}`} form={form as never} onNext={goNext} />
            ) : null}

            {financesEnabled && activeStep === 'farmerBilling' ? (
              <FarmerBillingStep
                key={`farmer-billing-${wizardResetKey}`}
                form={form as never}
                onNext={goNext}
              />
            ) : null}

            {activeStep === 'review' ? (
              <form.Subscribe
                key={`review-${wizardResetKey}`}
                selector={(state) => state.values.gatePass.farmerAccountId}
              >
                {(farmerAccountId) => (
                  <ReviewStep
                    form={form as never}
                    onEdit={onStepChange}
                    farmerLabel={getFarmerLabel(farmerAccountId)}
                    costPerBag={getFarmerCostPerBag(farmerAccountId)}
                    rateUnit={getFarmerRateUnit(farmerAccountId)}
                    commodityLabel={resolveLabel(
                      commodityOptions,
                      form.state.values.gatePass.commodity,
                    )}
                    varietyLabel={resolveLabel(varietyOptions, form.state.values.gatePass.variety)}
                    stockFilterLabel={
                      form.state.values.gatePass.stockFilter
                        ? resolveLabel(stockFilterOptions, form.state.values.gatePass.stockFilter)
                        : undefined
                    }
                    sizeLabelById={sizeLabelById}
                    chamberLabelById={chamberLabelById}
                    showCommodity={showCommoditySelect}
                    enableWeightTracking={enableWeightTracking}
                    gatePassSchema={gatePassSchema}
                    showCharges={financesEnabled}
                  />
                )}
              </form.Subscribe>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <div
        className={cn(
          'border-border/60 bg-background/95 supports-backdrop-filter:bg-background/80 fixed inset-x-0 z-40 border-t backdrop-blur md:static md:z-auto md:mx-auto md:mt-0 md:mb-4 md:w-full md:max-w-4xl md:border-0 md:bg-transparent md:px-4 md:backdrop-blur-none',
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
