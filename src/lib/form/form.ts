import { createFormHook } from '@tanstack/react-form'
import { fieldContext, formContext } from '@/lib/form/form-context'

export const { useAppForm, withForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: {},
  formComponents: {},
})
