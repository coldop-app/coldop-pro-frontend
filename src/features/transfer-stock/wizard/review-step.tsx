import { submitWith } from '@/features/incoming/wizard/wizard-utils'
import { TransferReviewSummary } from '@/features/transfer-stock/forms/transfer-summary'
import type { TransferFormValues } from '@/features/transfer-stock/types'
import type { StorageGatePass } from '@/features/transfer-stock/types/storage-gate-pass'
import { transferWizardFormOptions } from '@/features/transfer-stock/wizard/options'
import type { StepId } from '@/features/transfer-stock/wizard/schema'
import { withForm } from '@/lib/form/form'

type ReviewStepProps = {
  onEdit: (step: StepId) => void
  fromFarmerLabel: string
  toFarmerLabel: string
  commodityLabel?: string
  stockFilterLabel?: string
  storagePasses: StorageGatePass[]
  showCommodity?: boolean
  transferDetailsSchema: {
    safeParse: (value: unknown) => { success: boolean; data?: TransferFormValues }
  }
}

export const TransferReviewStep = withForm({
  ...transferWizardFormOptions,
  props: {
    onEdit: (_step: StepId) => {},
    fromFarmerLabel: '',
    toFarmerLabel: '',
    commodityLabel: undefined as string | undefined,
    stockFilterLabel: undefined as string | undefined,
    storagePasses: [] as StorageGatePass[],
    showCommodity: false,
    transferDetailsSchema: {
      safeParse: () => ({ success: false }),
    } as ReviewStepProps['transferDetailsSchema'],
  },
  render: function TransferReviewStepRender({
    form,
    onEdit,
    fromFarmerLabel,
    toFarmerLabel,
    commodityLabel,
    stockFilterLabel,
    storagePasses,
    showCommodity = false,
    transferDetailsSchema,
  }) {
    return (
      <form
        id="transfer-review-step"
        noValidate
        className="space-y-7"
        onSubmit={submitWith(() => form.handleSubmit())}
      >
        <form.Subscribe selector={(state) => state.values}>
          {(values) => {
            const parsed = transferDetailsSchema.safeParse(values.transferDetails)
            const summaryValues = parsed.success ? parsed.data : null

            return (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-foreground/70 text-[11px] font-bold tracking-widest uppercase">
                    Stock transfer
                  </span>
                  <button
                    type="button"
                    onClick={() => onEdit('transferDetails')}
                    className="text-primary text-xs font-medium hover:underline"
                  >
                    Edit
                  </button>
                </div>
                {summaryValues ? (
                  <TransferReviewSummary
                    values={summaryValues}
                    fromFarmerLabel={fromFarmerLabel}
                    toFarmerLabel={toFarmerLabel}
                    commodityLabel={commodityLabel}
                    stockFilterLabel={stockFilterLabel}
                    storagePasses={storagePasses}
                    showCommodity={showCommodity}
                  />
                ) : (
                  <div className="border-border/50 bg-muted/20 rounded-xl border border-dashed px-4 py-8 text-center">
                    <p className="text-sm font-medium">Transfer details are incomplete</p>
                    <button
                      type="button"
                      className="text-primary mt-2 text-sm font-medium hover:underline"
                      onClick={() => onEdit('transferDetails')}
                    >
                      Go back to transfer details
                    </button>
                  </div>
                )}
                <p className="text-muted-foreground text-xs">
                  Confirming creates an outgoing gate pass for the from farmer and an incoming gate
                  pass for the to farmer (stock only — no rent or labour).
                </p>
              </div>
            )
          }}
        </form.Subscribe>

        <div className="hidden" aria-hidden>
          <form.Subscribe selector={(state) => state.isSubmitting}>
            {(busy) => (
              <button type="submit" disabled={busy}>
                {busy ? 'Submitting…' : 'Confirm & submit'}
              </button>
            )}
          </form.Subscribe>
        </div>
      </form>
    )
  },
})
