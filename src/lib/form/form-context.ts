import { createContext } from 'react'
import { createFormHookContexts } from '@tanstack/react-form'

export const { fieldContext, formContext, useFieldContext } =
  createFormHookContexts()

export type ServerErrors = Record<
  string,
  { message: string; rejectedValue: unknown }
>

export const ServerErrorsContext = createContext<ServerErrors>({})
