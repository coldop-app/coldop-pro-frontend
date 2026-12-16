import type { FormEvent } from 'react'

export function focusFirstInvalid() {
  requestAnimationFrame(() => {
    document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  })
}

export function submitWith(submit: () => Promise<unknown>) {
  return (event: FormEvent) => {
    event.preventDefault()
    event.stopPropagation()
    void submit()
  }
}
