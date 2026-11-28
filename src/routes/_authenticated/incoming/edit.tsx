import { createFileRoute } from '@tanstack/react-router'
import { EditIncomingForm } from '@/features/incoming/components/edit-incoming-form'

export const Route = createFileRoute('/_authenticated/incoming/edit')({
  component: EditIncomingForm,
})
