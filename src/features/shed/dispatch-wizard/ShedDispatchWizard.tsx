import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSelector } from '@tanstack/react-form'
import { HistoryBackButton } from '@/components/layout/history-back-button'
import type { ComboboxOption } from '@/components/searchable-option-combobox'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { FormStepper } from '@/components/ui/form-stepper'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import {
  getActiveSizesForCommodity,
  getCommodityById,
  getDefaultCommodityId,
  toComboboxOptions,
} from '@/features/incoming/utils/incoming-preferences'
import { focusFirstInvalid } from '@/features/incoming/wizard/wizard-utils'
import { toFarmerStorageLink } from '@/features/people/map-farmer'
import { useFarmers } from '@/features/people/hooks/use-farmers'
import { useCommodities } from '@/features/settings/hooks/use-commodities'
import { listEligibleShedDispatchLots, proposeShedDispatchAllocations } from '@/features/shed/api'
import { CreateShedDispatchFormSkeleton } from '@/features/shed/components/create-shed-dispatch-form-skeleton'
import { DispatchDetailsStep } from '@/features/shed/dispatch-wizard/dispatch-details-step'
import { DispatchReviewStep } from '@/features/shed/dispatch-wizard/dispatch-review-step'
import { DispatchSourceLotsStep } from '@/features/shed/dispatch-wizard/dispatch-source-lots-step'
import {
  clearShedDispatchWizardDraft,
  useShedDispatchWizardDraft,
} from '@/features/shed/dispatch-wizard/draft-store'
import {
  DISPATCH_STEP_LABELS,
  DISPATCH_STEPS,
  getFurthestDispatchStepIndex,
  type DispatchStepId,
} from '@/features/shed/dispatch-wizard/schema'
import { useCreateShedDispatch } from '@/features/shed/hooks/use-create-shed-dispatch'
import { useEligibleShedDispatchLots } from '@/features/shed/hooks/use-eligible-shed-dispatch-lots'
import { useNextShedDispatchNumber } from '@/features/shed/hooks/use-next-shed-dispatch-number'
import {
  createDefaultShedDispatchBagLines,
  createDefaultShedDispatchFormValues,
  shedDispatchFormSchema,
  type ShedDispatchFormValues,
} from '@/features/shed/schemas/shed-dispatch-form-schema'
import type {
  ShedDispatchAllocationProposal,
  ProposeShedDispatchAllocationsResult,
} from '@/features/shed/types'
import { buildShedDispatchStockSummary } from '@/features/shed/utils/build-shed-dispatch-stock-summary'
import { mergeFifoAllocationsOntoEligibleLots } from '@/features/shed/utils/merge-fifo-allocations'
import {
  allocationTotalsMatchBagLines,
  buildAllocationRequestLines,
  toCreateShedDispatchInput,
} from '@/features/shed/utils/to-create-shed-dispatch-input'
import { ApiError } from '@/lib/api/client'
import { useAppForm } from '@/lib/form/form'
import { cn } from '@/lib/utils'
import { useFacilityProfile } from '@/features/settings/hooks/use-facility-profile'
import { useSessionStore } from '@/stores/session-store'

type Props = {
  step: DispatchStepId | undefined
  onStepChange: (step: DispatchStepId, options?: { replace?: boolean }) => void
  onComplete: () => Promise<void> | void
}

/** 3-step stock-only shed dispatch: details → source lots → review. */
export function ShedDispatchWizard(props: Props) {
  const organizationId = useSessionStore((state) => state.activeOrganizationId)
  const commoditiesQuery = useCommodities(organizationId)
  const farmersQuery = useFarmers(organizationId)
  const profileQuery = useFacilityProfile(organizationId)
  const hideOwnerDispatch = profileQuery.data?.potatoTradingEnabled ?? false

  if (!organizationId) {
    return (
      <div className="mx-auto w-full max-w-4xl p-4">
        <p className="text-muted-foreground text-sm">
          Select a cold storage to create a shed dispatch.
        </p>
      </div>
    )
  }

  const failed = [commoditiesQuery, farmersQuery].find((query) => query.isError)
  if (failed) {
    const message =
      failed.error instanceof ApiError && failed.error.message
        ? failed.error.message
        : 'Could not load the data needed for shed dispatch.'
    return (
      <div className="mx-auto flex w-full max-w-4xl flex-col items-start gap-3 p-4">
        <p role="alert" className="text-destructive text-sm">
          {message}
        </p>
      </div>
    )
  }

  if (commoditiesQuery.isPending || farmersQuery.isPending) {
    return <CreateShedDispatchFormSkeleton />
  }

  return (
    <ShedDispatchWizardLoaded
      {...props}
      organizationId={organizationId}
      commodities={commoditiesQuery.data ?? []}
      farmers={farmersQuery.data ?? []}
      hideOwnerDispatch={hideOwnerDispatch}
    />
  )
}

function ShedDispatchWizardLoaded({
  step,
  onStepChange,
  onComplete,
  organizationId,
  commodities,
  farmers,
  hideOwnerDispatch,
}: Props & {
  organizationId: string
  commodities: NonNullable<ReturnType<typeof useCommodities>['data']>
  farmers: NonNullable<ReturnType<typeof useFarmers>['data']>
  hideOwnerDispatch: boolean
}) {
  const createDispatch = useCreateShedDispatch(organizationId)
  const nextNumberQuery = useNextShedDispatchNumber(organizationId)
  const saveValues = useShedDispatchWizardDraft((s) => s.saveValues)
  const saveStep = useShedDispatchWizardDraft((s) => s.saveStep)
  const skipDraftPersistRef = useRef(false)

  const defaultCommodityId = getDefaultCommodityId(commodities)
  const selectedCommodity =
    getCommodityById(commodities, defaultCommodityId) ?? commodities[0]

  const bagSizeDefs = useMemo(
    () =>
      getActiveSizesForCommodity(selectedCommodity).map((size) => ({
        id: size.id,
        name: size.name.trim() || size.id,
      })),
    [selectedCommodity],
  )

  const [todayIso] = useState(() => new Date().toISOString())
  // Kept in state so Reset can update it. TanStack Form's layout `update(opts)`
  // re-applies `defaultValues` whenever the form is untouched — and `reset()`
  // clears isTouched — so a stale draft default would immediately undo reset.
  const [defaultValues, setDefaultValues] = useState(() => {
    const draft = useShedDispatchWizardDraft.getState()
    if (draft.savedAt > 0 && draft.values.bagLines.length > 0) {
      return {
        ...createDefaultShedDispatchFormValues({ date: todayIso }),
        ...draft.values,
      }
    }
    return createDefaultShedDispatchFormValues({
      date: todayIso,
      bagLines: createDefaultShedDispatchBagLines(bagSizeDefs),
    })
  })

  const form = useAppForm({
    defaultValues,
    onSubmit: async () => undefined,
  })

  const [allocations, setAllocations] = useState<ShedDispatchAllocationProposal[]>([])
  const [shortfalls, setShortfalls] = useState<
    ProposeShedDispatchAllocationsResult['shortfalls']
  >([])
  const [lotsLoading, setLotsLoading] = useState(false)
  const [wizardResetKey, setWizardResetKey] = useState(0)
  const hydratedStep = useRef(false)

  const farmerOptions: ComboboxOption[] = useMemo(
    () =>
      farmers
        .map((item) => toFarmerStorageLink(item))
        .filter((link) => link.isActive)
        .map((link) => ({
          id: link._id,
          label: `${link.name} — Acct #${link.accountNumber}`,
        })),
    [farmers],
  )

  const varietyOptions: ComboboxOption[] = useMemo(() => {
    if (!selectedCommodity) return []
    return toComboboxOptions(
      (selectedCommodity.varieties ?? []).filter((variety) => variety.active),
    )
  }, [selectedCommodity])

  const dispatchKind = useSelector(form.store, (state) => state.values.dispatchKind)
  const farmerAccountId = useSelector(
    form.store,
    (state) => state.values.farmerAccountId,
  )
  const eligibleLotsQuery = useEligibleShedDispatchLots(
    organizationId,
    dispatchKind,
    farmerAccountId,
  )
  const stockSummary = useMemo(() => {
    if (!eligibleLotsQuery.data) return null
    return buildShedDispatchStockSummary(eligibleLotsQuery.data, bagSizeDefs)
  }, [bagSizeDefs, eligibleLotsQuery.data])

  const activeStep: DispatchStepId = step ?? 'details'
  const activeStepIndex = DISPATCH_STEPS.indexOf(activeStep)

  const allocationsOk =
    allocations.length > 0 &&
    shortfalls.length === 0 &&
    allocationTotalsMatchBagLines(form.state.values, allocations)

  const furthestIndex = getFurthestDispatchStepIndex(form.state.values, allocationsOk)

  useEffect(() => {
    if (hydratedStep.current) return
    hydratedStep.current = true
    const draft = useShedDispatchWizardDraft.getState()
    if (!step && draft.savedAt > 0) {
      onStepChange(draft.step, { replace: true })
    }
  }, [onStepChange, step])

  useEffect(() => {
    const subscription = form.store.subscribe(() => {
      if (skipDraftPersistRef.current) return
      saveValues(form.store.state.values)
    })
    return () => {
      subscription.unsubscribe()
    }
  }, [form.store, saveValues])

  useEffect(() => {
    if (skipDraftPersistRef.current) return
    saveStep(activeStep)
  }, [activeStep, saveStep])

  const goToStep = useCallback(
    (next: DispatchStepId, options?: { replace?: boolean }) => {
      onStepChange(next, options)
    },
    [onStepChange],
  )

  const loadAllocations = useCallback(async () => {
    const values = form.store.state.values
    const parsed = shedDispatchFormSchema.safeParse(values)
    if (!parsed.success) {
      focusFirstInvalid()
      return false
    }

    const lines = buildAllocationRequestLines(values)
    if (lines.length === 0) {
      toast.add({ type: 'error', title: 'Enter quantity for at least one size.' })
      return false
    }

    setLotsLoading(true)
    try {
      const [eligible, proposed] = await Promise.all([
        listEligibleShedDispatchLots(organizationId, {
          dispatchKind: values.dispatchKind,
          ...(values.dispatchKind === 'farmer'
            ? { farmerAccountId: values.farmerAccountId }
            : {}),
        }),
        proposeShedDispatchAllocations(organizationId, {
          dispatchKind: values.dispatchKind,
          ...(values.dispatchKind === 'farmer'
            ? { farmerAccountId: values.farmerAccountId }
            : {}),
          lines,
        }),
      ])

      const varietySizeKeys = new Set(lines.map((line) => `${line.varietyId}::${line.commoditySizeId}`))
      const filteredEligible = eligible.filter((lot) =>
        varietySizeKeys.has(`${lot.varietyId}::${lot.commoditySizeId}`),
      )
      const merged = mergeFifoAllocationsOntoEligibleLots(
        filteredEligible,
        proposed.allocations,
      )
      setAllocations(merged)
      setShortfalls(proposed.shortfalls)
      if (proposed.shortfalls.length > 0) {
        toast.add({
          type: 'error',
          title: 'Not enough shed stock for one or more bag lines.',
        })
      }
      return true
    } catch (error) {
      const message =
        error instanceof ApiError && error.message
          ? error.message
          : 'Could not load source lots.'
      toast.add({ type: 'error', title: message })
      return false
    } finally {
      setLotsLoading(false)
    }
  }, [form.store, organizationId])

  async function handleDetailsNext() {
    const ok = await loadAllocations()
    if (!ok) return
    goToStep('sourceLots')
  }

  function handleSourceLotsNext() {
    const values = form.store.state.values
    if (shortfalls.length > 0) {
      toast.add({ type: 'error', title: 'Resolve stock shortfalls before continuing.' })
      return
    }
    if (!allocationTotalsMatchBagLines(values, allocations)) {
      toast.add({
        type: 'error',
        title: 'Source lot takes must match bag-line quantities per variety and size.',
      })
      return
    }
    goToStep('review')
  }

  async function handleSubmit() {
    const values = form.store.state.values
    const parsed = shedDispatchFormSchema.safeParse(values)
    if (!parsed.success || !allocationTotalsMatchBagLines(values, allocations)) {
      toast.add({ type: 'error', title: 'Review the form before submitting.' })
      return
    }

    try {
      await createDispatch.mutateAsync(
        toCreateShedDispatchInput({
          values,
          allocations: allocations.filter((row) => row.quantity > 0),
        }),
      )
      skipDraftPersistRef.current = true
      clearShedDispatchWizardDraft()
      await onComplete()
    } catch {
      // Toast handled in the mutation hook.
    }
  }

  const handleReset = useCallback(() => {
    skipDraftPersistRef.current = true

    const bagLines = createDefaultShedDispatchBagLines(bagSizeDefs)
    const next = createDefaultShedDispatchFormValues({
      date: new Date().toISOString(),
      bagLines,
    })

    // Same reference for React props and form.reset so the next layout update()
    // does not treat defaultValues as changed and rewrite the store.
    setDefaultValues(next)
    form.reset(next)
    setAllocations([])
    setShortfalls([])
    setWizardResetKey((key) => key + 1)
    clearShedDispatchWizardDraft()
    goToStep('details', { replace: true })

    queueMicrotask(() => {
      skipDraftPersistRef.current = false
    })
  }, [bagSizeDefs, form, goToStep])

  function goBack() {
    if (activeStep === 'sourceLots') {
      goToStep('details')
      return
    }
    if (activeStep === 'review') {
      goToStep('sourceLots')
    }
  }

  function submitCurrentStep() {
    if (activeStep === 'details') {
      const el = document.getElementById(
        'shed-dispatch-details-step',
      ) as HTMLFormElement | null
      el?.requestSubmit()
      return
    }
    if (activeStep === 'sourceLots') {
      handleSourceLotsNext()
      return
    }
    void handleSubmit()
  }

  const isBusy = lotsLoading || createDispatch.isPending
  const nextDisabled =
    isBusy ||
    (activeStep === 'sourceLots' &&
      (allocations.length === 0 || shortfalls.length > 0))

  function handleQuantityChange(index: number, quantity: number | undefined) {
    setAllocations((current) =>
      current.map((row, i) => {
        if (i !== index) return row
        const nextQty = Math.max(0, Math.min(row.remainingBefore, quantity ?? 0))
        return { ...row, quantity: nextQty }
      }),
    )
    setShortfalls([])
  }

  const farmerLabel =
    farmerOptions.find((option) => option.id === form.state.values.farmerAccountId)?.label ??
    null

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-3 p-4 pb-28 md:pb-4">
      <HistoryBackButton fallbackTo="/shed" />
      <div className="flex w-full flex-col gap-4">
        <Card>
          <CardHeader className="border-b">
            <CardTitle>New shed dispatch</CardTitle>
            <CardDescription>
              Cut bags from shed floor stock onto a truck. Stock only — no trading finance in
              this flow.
            </CardDescription>
            <FormStepper
              steps={DISPATCH_STEPS.map((id) => ({
                id,
                label: DISPATCH_STEP_LABELS[id],
              }))}
              currentIndex={activeStepIndex}
              furthestIndex={furthestIndex}
              onStepSelect={(index) => {
                const next = DISPATCH_STEPS[index]
                if (!next || index > furthestIndex) return
                goToStep(next)
              }}
            />
          </CardHeader>
          <CardContent className="p-4 sm:p-6">
            {activeStep === 'details' ? (
              <form.Subscribe selector={(state) => state.values}>
                {(values) => (
                  <DispatchDetailsStep
                    key={`details-${wizardResetKey}`}
                    values={values as ShedDispatchFormValues}
                    onChange={(patch) => {
                      for (const [key, value] of Object.entries(patch)) {
                        form.setFieldValue(
                          key as keyof ShedDispatchFormValues,
                          value as never,
                        )
                      }
                    }}
                    farmerOptions={farmerOptions}
                    varietyOptions={varietyOptions}
                    stockSummary={stockSummary}
                    stockSummaryLoading={
                      eligibleLotsQuery.isPending &&
                      eligibleLotsQuery.fetchStatus !== 'idle'
                    }
                    stockSummaryError={eligibleLotsQuery.error}
                    onRetryStockSummary={() => {
                      void eligibleLotsQuery.refetch()
                    }}
                    hideOwnerDispatch={hideOwnerDispatch}
                    onDispatchKindChange={() => {
                      setAllocations([])
                      setShortfalls([])
                    }}
                    onNext={() => void handleDetailsNext()}
                  />
                )}
              </form.Subscribe>
            ) : null}

            {activeStep === 'sourceLots' ? (
              <DispatchSourceLotsStep
                key={`source-lots-${wizardResetKey}`}
                allocations={allocations}
                shortfalls={shortfalls}
                onChangeQuantity={handleQuantityChange}
                isLoading={lotsLoading}
                disabled={createDispatch.isPending}
              />
            ) : null}

            {activeStep === 'review' ? (
              <form.Subscribe selector={(state) => state.values}>
                {(values) => (
                  <DispatchReviewStep
                    key={`review-${wizardResetKey}`}
                    values={values as ShedDispatchFormValues}
                    allocations={allocations}
                    farmerLabel={farmerLabel}
                    nextNumber={nextNumberQuery.data?.dispatchNumber ?? null}
                  />
                )}
              </form.Subscribe>
            ) : null}

            {nextNumberQuery.isPending ? (
              <Skeleton className="mt-4 h-4 w-40" />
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
            disabled={activeStepIndex === 0 || isBusy}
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
              disabled={nextDisabled}
              onClick={submitCurrentStep}
              className="min-w-28"
            >
              {activeStep === 'review'
                ? isBusy
                  ? 'Submitting…'
                  : 'Confirm & submit'
                : activeStep === 'details' && lotsLoading
                  ? 'Loading lots…'
                  : 'Next'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
