import type { ComboboxOption } from '@/components/searchable-option-combobox'
import { toast } from '@/components/ui/toast'
import { focusFirstInvalid, submitWith } from '@/features/incoming/wizard/wizard-utils'
import { ShedGradingSelectStep } from '@/features/shed/forms/shed-grading-select-step'
import { mergeGradingDetailsPatch } from '@/features/shed/grading-wizard/merge-grading-details-patch'
import { gradingWizardFormOptions } from '@/features/shed/grading-wizard/options'
import { selectSourcesStepSchema } from '@/features/shed/grading-wizard/schema'
import type { Commodity } from '@/features/settings/types'
import type { GradingSourcePass } from '@/features/shed/utils/grading-source-pass'
import { withForm } from '@/lib/form/form'

export const GradingSelectSourcesStep = withForm({
  ...gradingWizardFormOptions,
  props: {
    onNext: () => {},
    farmerOptions: [] as ComboboxOption[],
    commodityOptions: [] as ComboboxOption[],
    varietyOptions: [] as ComboboxOption[],
    showCommoditySelect: false,
    candidatePasses: [] as GradingSourcePass[],
    candidatesLoading: false,
    stockLoading: false,
    selectedGatePasses: [] as GradingSourcePass[],
    activeCommodities: [] as Commodity[],
  },
  render: function GradingSelectSourcesStepRender({
    form,
    onNext,
    farmerOptions,
    commodityOptions,
    varietyOptions,
    showCommoditySelect,
    candidatePasses,
    candidatesLoading,
    stockLoading,
    selectedGatePasses,
    activeCommodities,
  }) {
    function tryAdvance() {
      const details = form.getFieldValue('gradingDetails')
      const parsed = selectSourcesStepSchema.safeParse(details)
      if (!parsed.success) {
        focusFirstInvalid()
        return
      }
      const selectedShedIds = new Set(selectedGatePasses.map((pass) => pass.shedOptionId))
      if (selectedShedIds.size > 1) {
        toast.add({
          type: 'error',
          title: 'Selected shed gate passes must belong to the same shed',
        })
        return
      }
      onNext()
    }

    return (
      <form
        id="grading-select-sources-step"
        noValidate
        className="space-y-5"
        onSubmit={submitWith(async () => {
          tryAdvance()
        })}
      >
        <form.Subscribe selector={(state) => state.values.gradingDetails}>
          {(values) => (
            <ShedGradingSelectStep
              values={values}
              onChange={(patch) => {
                const prev = form.getFieldValue('gradingDetails')
                form.setFieldValue(
                  'gradingDetails',
                  mergeGradingDetailsPatch(prev, patch, activeCommodities),
                )
              }}
              farmerOptions={farmerOptions}
              commodityOptions={commodityOptions}
              varietyOptions={varietyOptions}
              showCommoditySelect={showCommoditySelect}
              candidatePasses={candidatePasses}
              candidatesLoading={candidatesLoading}
              stockLoading={stockLoading}
            />
          )}
        </form.Subscribe>
      </form>
    )
  },
})