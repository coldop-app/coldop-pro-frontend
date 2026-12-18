import {
  createDefaultGradingQuantities,
  createEmptyGradingQuantityRow,
  type ShedGradingQuantityRow,
} from '@/features/shed/schemas/shed-grading-form-types'
import { ShedGradingDetailsStep } from '@/features/shed/forms/shed-grading-details-step'
import { gradingWizardFormOptions } from '@/features/shed/grading-wizard/options'
import { createGradingDetailsStepSchema } from '@/features/shed/grading-wizard/schema'
import type { GradingSourcePass } from '@/features/shed/utils/grading-source-pass'
import { focusFirstInvalid, submitWith } from '@/features/incoming/wizard/wizard-utils'
import { withForm } from '@/lib/form/form'

export const GradingOutputStep = withForm({
  ...gradingWizardFormOptions,
  props: {
    onNext: () => {},
    selectedGatePasses: [] as GradingSourcePass[],
    varietyLabel: '',
    bagSizeOptions: [] as { value: string; label: string }[],
    bagSizeLabelById: new Map<string, string>(),
    bagSizeIds: [] as string[],
    requireWeight: false,
  },
  render: function GradingOutputStepRender({
    form,
    onNext,
    selectedGatePasses,
    varietyLabel,
    bagSizeOptions,
    bagSizeLabelById,
    bagSizeIds,
    requireWeight,
  }) {
    function tryAdvance() {
      const details = form.getFieldValue('gradingDetails')
      const parsed = createGradingDetailsStepSchema({ requireWeight }).safeParse(details)
      if (!parsed.success) {
        focusFirstInvalid()
        return
      }
      onNext()
    }

    function updateQuantity(index: number, patch: Partial<ShedGradingQuantityRow>) {
      const prev = form.getFieldValue('gradingDetails')
      form.setFieldValue('gradingDetails', {
        ...prev,
        quantities: prev.quantities.map((row, i) => (i === index ? { ...row, ...patch } : row)),
      })
    }

    return (
      <form
        id="grading-output-step"
        noValidate
        className="space-y-5"
        onSubmit={submitWith(async () => {
          tryAdvance()
        })}
      >
        <form.Subscribe selector={(state) => state.values.gradingDetails}>
          {(values) => (
            <ShedGradingDetailsStep
              values={values}
              selectedGatePasses={selectedGatePasses}
              varietyLabel={varietyLabel}
              bagSizeOptions={bagSizeOptions}
              bagSizeLabelById={bagSizeLabelById}
              onChange={(patch) => {
                const prev = form.getFieldValue('gradingDetails')
                form.setFieldValue('gradingDetails', { ...prev, ...patch })
              }}
              updateQuantity={updateQuantity}
              addQuantityRow={() => {
                const prev = form.getFieldValue('gradingDetails')
                form.setFieldValue('gradingDetails', {
                  ...prev,
                  quantities: [...prev.quantities, createEmptyGradingQuantityRow()],
                })
              }}
              removeQuantityRow={(index) => {
                const prev = form.getFieldValue('gradingDetails')
                form.setFieldValue('gradingDetails', {
                  ...prev,
                  quantities: prev.quantities.filter((_, i) => i !== index),
                })
              }}
              clearQuantities={() => {
                const prev = form.getFieldValue('gradingDetails')
                form.setFieldValue('gradingDetails', {
                  ...prev,
                  quantities: createDefaultGradingQuantities(bagSizeIds),
                })
              }}
            />
          )}
        </form.Subscribe>
      </form>
    )
  },
})