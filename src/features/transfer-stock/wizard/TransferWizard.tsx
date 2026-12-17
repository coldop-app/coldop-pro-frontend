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
import { focusFirstInvalid } from '@/features/incoming/wizard/wizard-utils'
import type { OutgoingUiIncomingPass } from '@/features/outgoing/types'
import { useFarmers } from '@/features/people/hooks/use-farmers'
import { toFarmerStorageLink } from '@/features/people/map-farmer'
import { useFacilityPreferences } from '@/features/settings/hooks/use-facility-preferences'
import { CreateTransferFormSkeleton } from '@/features/transfer-stock/components/create-transfer-form-skeleton'
import { useCreateStockTransfer } from '@/features/transfer-stock/hooks/use-create-stock-transfer'
import {
  createTransferFormSchema,
  type TransferFormSchemaConfig,
} from '@/features/transfer-stock/schemas/transfer-form-schema'
import type { StorageGatePass } from '@/features/transfer-stock/types/storage-gate-pass'
import { toCreateStockTransferInput } from '@/features/transfer-stock/utils/to-create-stock-transfer-input'
import {
  clearTransferWizardDraft,
  hasMeaningfulDraft,
  readTransferWizardDraft,
  transferDraftKey,
  useTransferWizardDrafts,
} from '@/features/transfer-stock/wizard/draft-store'
import {
  createEmptyTransferWizardValues,
  transferWizardFormOptions,
} from '@/features/transfer-stock/wizard/options'
import { TransferReviewStep } from '@/features/transfer-stock/wizard/review-step'
import {
  createTransferWizardSchema,
  getFurthestStepIndex,
  STEP_LABELS,
  STEPS,
  type StepId,
  type TransferWizardValues,
} from '@/features/transfer-stock/wizard/schema'
import { TransferDetailsStep } from '@/features/transfer-stock/wizard/transfer-details-step'
import { ApiError } from '@/lib/api/client'
import { useAppForm } from '@/lib/form/form'
import { cn } from '@/lib/utils'
import { useSessionStore } from '@/stores/session-store'

type Props = {
  step: StepId | undefined
  onStepChange: (step: StepId, options?: { replace?: boolean }) => void
  onComplete: () => Promise<void> | void
}

export function TransferWizard(props: Props) {
  const organizationId = useSessionStore((state) => state.activeOrganizationId)
  const preferencesQuery = useFacilityPreferences(organizationId)
  const farmersQuery = useFarmers(organizationId)

  if (!organizationId) {
    return (
      <div className="mx-auto w-full max-w-4xl p-4">
        <p className="text-muted-foreground text-sm">
          Select a cold storage to create a stock transfer.
        </p>
      </div>
    )
  }

  const failed = [preferencesQuery, farmersQuery].find((query) => query.isError)
  if (failed) {
    const message =
      failed.error instanceof ApiError && failed.error.message
        ? failed.error.message
        : 'Could not load the data needed for a transfer.'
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
    return <CreateTransferFormSkeleton />
  }

  return (
    <TransferWizardForm
      {...props}
      organizationId={organizationId}
      farmers={farmersQuery.data}
    />
  )
}

type FormProps = Props & {
  organizationId: string
  farmers: NonNullable<ReturnType<typeof useFarmers>['data']>
}

function sanitizeDraftValues(
  draft: TransferWizardValues,
  activeFarmerIds: Set<string>,
): TransferWizardValues {
  let next = draft
  if (
    draft.transferDetails.fromFarmerAccountId !== '' &&
    !activeFarmerIds.has(draft.transferDetails.fromFarmerAccountId)
  ) {
    next = {
      ...next,
      transferDetails: {
        ...next.transferDetails,
        fromFarmerAccountId: '',
        commodityId: '',
        stockFilterOptionId: '',
        allocations: {},
      },
    }
  }
  if (
    draft.transferDetails.toFarmerAccountId !== '' &&
    !activeFarmerIds.has(draft.transferDetails.toFarmerAccountId)
  ) {
    next = {
      ...next,
      transferDetails: {
        ...next.transferDetails,
        toFarmerAccountId: '',
      },
    }
  }
  return next
}

function TransferWizardForm({
  step,
  onStepChange,
  onComplete,
  organizationId,
  farmers,
}: FormProps) {
  const userId = useSessionStore((state) => state.user?.id)
  const draftKey = transferDraftKey(organizationId, userId)
  const preferencesQuery = useFacilityPreferences(organizationId)
  const stockFilterEnabled = preferencesQuery.data?.stockFilterEnabled ?? false
  const createTransfer = useCreateStockTransfer(organizationId)

  const [todayIso] = useState(() => new Date().toISOString())
  const [schemaConfig, setSchemaConfig] = useState<TransferFormSchemaConfig>({
    requireStockFilter: false,
    availableByAllocationKey: {},
  })
  const [visiblePasses, setVisiblePasses] = useState<OutgoingUiIncomingPass[]>([])
  const [storagePasses, setStoragePasses] = useState<StorageGatePass[]>([])
  const [commodityOptions, setCommodityOptions] = useState<ComboboxOption[]>([])
  const [stockFilterOptions, setStockFilterOptions] = useState<ComboboxOption[]>([])

  const transferDetailsSchema = useMemo(
    () => createTransferFormSchema(schemaConfig),
    [schemaConfig],
  )
  const wizardSchema = useMemo(() => createTransferWizardSchema(schemaConfig), [schemaConfig])
  const wizardSchemaRef = useRef(wizardSchema)
  wizardSchemaRef.current = wizardSchema

  const [initialDraft] = useState(() => {
    const draft = readTransferWizardDraft(draftKey)
    if (!hasMeaningfulDraft(draft)) return null
    return {
      step: draft.step,
      values: sanitizeDraftValues(
        draft.values,
        new Set(farmers.filter((farmer) => farmer.status === 'active').map((farmer) => farmer.id)),
      ),
    }
  })

  const [defaultValues, setDefaultValues] = useState(
    () => initialDraft?.values ?? createEmptyTransferWizardValues(todayIso),
  )

  const saveDraft = useTransferWizardDrafts((s) => s.saveDraft)
  const saveStep = useTransferWizardDrafts((s) => s.saveStep)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [wizardResetKey, setWizardResetKey] = useState(0)
  const skipDraftPersistRef = useRef(false)
  const activeStepRef = useRef<StepId>(initialDraft?.step ?? 'transferDetails')

  const form = useAppForm({
    ...transferWizardFormOptions,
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
        STEPS[getFurthestStepIndex(value, transferDetailsSchema)] ?? 'transferDetails',
      )
      focusFirstInvalid()
    },
    onSubmit: async ({ value }) => {
      setSubmitError(null)
      let payload: TransferWizardValues
      try {
        payload = wizardSchemaRef.current.parse(value)
      } catch {
        setSubmitError('Some details are invalid. Review each step and try again.')
        return
      }

      try {
        await createTransfer.mutateAsync(
          toCreateStockTransferInput(payload.transferDetails, {
            stockFilterEnabled,
            passes: visiblePasses,
          }),
        )
      } catch (error) {
        setSubmitError(
          error instanceof ApiError && error.message
            ? error.message
            : error instanceof Error && error.message
              ? error.message
              : 'We could not create the transfer. Please try again.',
        )
        return
      }

      skipDraftPersistRef.current = true
      clearTransferWizardDraft(draftKey)
      await onComplete()
    },
  })

  useEffect(() => {
    const subscription = form.store.subscribe(() => {
      if (skipDraftPersistRef.current) return
      saveDraft(draftKey, form.store.state.values, activeStepRef.current)
    })
    return () => {
      subscription.unsubscribe()
    }
  }, [form.store, saveDraft, draftKey])

  const furthest = useSelector(form.store, (s) =>
    getFurthestStepIndex(s.values, transferDetailsSchema),
  )
  const requested = step ?? initialDraft?.step ?? 'transferDetails'
  const requestedIndex = STEPS.indexOf(requested)
  const clampedIndex = Math.min(requestedIndex === -1 ? 0 : requestedIndex, furthest)
  const activeStep = STEPS[clampedIndex] ?? 'transferDetails'
  activeStepRef.current = activeStep

  useEffect(() => {
    if (activeStep !== step) onStepChange(activeStep, { replace: true })
  }, [activeStep, step, onStepChange])

  useEffect(() => {
    if (skipDraftPersistRef.current) return
    saveStep(draftKey, activeStep)
  }, [activeStep, saveStep, draftKey])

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

  const onSchemaConfigChange = useCallback((config: TransferFormSchemaConfig) => {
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

  const activeIndex = STEPS.indexOf(activeStep)
  const stepperSteps = STEPS.map((id) => ({ id, label: STEP_LABELS[id] }))

  const goNext = useCallback(() => {
    onStepChange(STEPS[Math.min(activeIndex + 1, STEPS.length - 1)] ?? 'review')
  }, [activeIndex, onStepChange])

  const goBack = useCallback(() => {
    onStepChange(STEPS[Math.max(activeIndex - 1, 0)] ?? 'transferDetails')
  }, [activeIndex, onStepChange])

  const submitCurrentStep = useCallback(() => {
    const formId =
      activeStep === 'transferDetails' ? 'transfer-details-step' : 'transfer-review-step'
    ;(document.getElementById(formId) as HTMLFormElement | null)?.requestSubmit()
  }, [activeStep])

  const handleReset = useCallback(() => {
    skipDraftPersistRef.current = true
    const resetValues = createEmptyTransferWizardValues(new Date().toISOString())
    setDefaultValues(resetValues)
    form.reset(resetValues)
    setSubmitError(null)
    setWizardResetKey((key) => key + 1)
    setVisiblePasses([])
    setStoragePasses([])
    setCommodityOptions([])
    setStockFilterOptions([])
    setSchemaConfig({ requireStockFilter: false, availableByAllocationKey: {} })
    clearTransferWizardDraft(draftKey)
    onStepChange('transferDetails', { replace: true })
    queueMicrotask(() => {
      skipDraftPersistRef.current = false
    })
  }, [draftKey, form, onStepChange])

  const isBusy = form.state.isSubmitting || createTransfer.isPending
  const showCommoditySelect = commodityOptions.length > 1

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
                  Stock Transfer <span className="text-primary tabular-nums">Auto</span>
                </p>
                <p className="font-heading text-xl font-semibold tracking-tight">
                  {STEP_LABELS[activeStep]}
                </p>
              </div>
            </div>

            <div className="hidden md:block">
              <CardTitle className="font-heading text-xl font-semibold tracking-tight sm:text-2xl">
                Stock Transfer <span className="text-primary tabular-nums">Auto</span>
              </CardTitle>
              <CardDescription className="mt-1.5">
                Transfer bags from one farmer account to another.
              </CardDescription>
            </div>

            <h1 ref={headingRef} tabIndex={-1} className="font-heading sr-only outline-none">
              {STEP_LABELS[activeStep]}
            </h1>

            <FormStepper
              steps={stepperSteps}
              currentIndex={Math.max(activeIndex, 0)}
              furthestIndex={furthest}
              onStepSelect={(index) => onStepChange(STEPS[index] ?? 'transferDetails')}
            />
          </CardHeader>

          <CardContent className="min-h-0 flex-1 overflow-y-auto px-4 pt-6 pb-6 sm:px-6">
            {submitError ? (
              <p role="alert" className="text-destructive mb-4 text-sm">
                {submitError}
              </p>
            ) : null}

            <div className={activeStep === 'transferDetails' ? undefined : 'hidden'}>
              <TransferDetailsStep
                key={`transfer-details-${wizardResetKey}`}
                form={form as never}
                onNext={goNext}
                farmerOptions={farmerOptions}
                onSchemaConfigChange={onSchemaConfigChange}
                onPassesChange={onPassesChange}
              />
            </div>

            {activeStep === 'review' ? (
              <form.Subscribe
                key={`review-${wizardResetKey}`}
                selector={(state) => state.values.transferDetails}
              >
                {(transferDetails) => (
                  <TransferReviewStep
                    form={form as never}
                    onEdit={onStepChange}
                    fromFarmerLabel={getFarmerLabel(transferDetails.fromFarmerAccountId)}
                    toFarmerLabel={getFarmerLabel(transferDetails.toFarmerAccountId)}
                    commodityLabel={resolveLabel(commodityOptions, transferDetails.commodityId)}
                    stockFilterLabel={
                      transferDetails.stockFilterOptionId
                        ? resolveLabel(stockFilterOptions, transferDetails.stockFilterOptionId)
                        : undefined
                    }
                    storagePasses={storagePasses}
                    showCommodity={showCommoditySelect}
                    transferDetailsSchema={transferDetailsSchema}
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
