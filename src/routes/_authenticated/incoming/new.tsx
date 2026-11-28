import { createFileRoute } from '@tanstack/react-router'
import { CreateIncomingForm } from '@/features/incoming/components/create-incoming-form'

export const Route = createFileRoute('/_authenticated/incoming/new')({
  component: CreateIncomingForm,
})
