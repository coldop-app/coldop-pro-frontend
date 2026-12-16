import { createFileRoute } from '@tanstack/react-router'
import { UsersSettingsPage } from '@/features/settings/components/user-settings/users-settings-page'

export const Route = createFileRoute('/_authenticated/settings/users')({
  component: UsersSettingsPage,
})
