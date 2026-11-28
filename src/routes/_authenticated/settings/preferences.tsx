import { createFileRoute } from '@tanstack/react-router'
import { PreferencesSettingsPage } from '@/features/settings/components/preferences-settings-page'

export const Route = createFileRoute('/_authenticated/settings/preferences')({
  component: PreferencesSettingsPage,
})
