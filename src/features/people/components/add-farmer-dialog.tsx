import { useId, useMemo, useState, type FormEvent } from "react"
import { useQuery } from "@tanstack/react-query"
import {
  IndianRupeeIcon,
  InfoIcon,
  Loader2Icon,
  SparklesIcon,
  UserPlusIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Sheet, SheetContent } from "@/components/ui/sheet"
import { Textarea } from "@/components/ui/textarea"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { toast } from "@/components/ui/toast"
import { useIsMobile } from "@/hooks/use-mobile"
import { useCreateFarmer } from "@/features/people/hooks/use-create-farmer"
import { toFarmerStorageLink } from "@/features/people/map-farmer"
import { facilityPreferencesQueryOptions } from "@/features/settings/hooks/use-facility-preferences"
import type {
  CreateFarmerBillingTermInput,
  CreateFarmerInput,
  FarmerBillingTermDraft,
  FarmerStorageLink,
} from "@/features/people/types"
import {
  createEmptyBillingTerm,
  FarmerBillingTermsSection,
  FarmerBillingTermsSkeleton,
  type BillingTermFieldErrors,
} from "@/features/people/components/farmer-billing-terms-section"

type AddFarmerDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  organizationId: string
  links?: FarmerStorageLink[]
  onSuccess?: (link: FarmerStorageLink) => void
  isPending?: boolean
}

type FarmerDraft = {
  name: string
  mobileNumber: string
  address: string
  accountNumber: string
  rate: string
  openingBalance: string
  billingTerms: FarmerBillingTermDraft[]
}

type RequiredField =
  | "accountNumber"
  | "name"
  | "mobileNumber"
  | "address"
  | "rate"
  | "openingBalance"

const FORM_ID = "add-farmer-form"
const RATE_PATTERN = /^\d+(?:\.\d{1,2})?$/

// 44px touch targets on mobile (and 16px text to avoid iOS zoom), compact from md up.
const inputClass = "h-11 rounded-2xl text-base md:h-9 md:rounded-3xl md:text-sm"
const textareaClass = "min-h-24 rounded-2xl md:min-h-20"

function getNextAccountNumber(links: readonly FarmerStorageLink[]) {
  return links.reduce((max, link) => Math.max(max, link.accountNumber), 0) + 1
}

function nationalDigits(mobileNumber: string) {
  const digits = mobileNumber.replace(/\D/g, "")
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2)
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1)
  return digits
}

function toE164Phone(mobileNumber: string) {
  return `+91${nationalDigits(mobileNumber)}`
}

function validateMoneyField(value: string, label: string): string | undefined {
  const trimmed = value.trim()
  if (!trimmed) return `Enter ${label.toLowerCase()}.`
  if (!RATE_PATTERN.test(trimmed))
    return `Enter ${label.toLowerCase()} with up to 2 decimal places.`
  if (Number(trimmed) < 0) return `${label} must be zero or greater.`
  return undefined
}

function validateIdentity(
  draft: FarmerDraft,
  usedAccountNumbers: ReadonlySet<number>,
): Partial<Record<RequiredField, string>> {
  const errors: Partial<Record<RequiredField, string>> = {}
  if (!draft.accountNumber.trim()) errors.accountNumber = "Enter an account number."
  else if (usedAccountNumbers.has(Number(draft.accountNumber)))
    errors.accountNumber = "This account number is already in use."
  if (!draft.name.trim()) errors.name = "Enter the farmer's name."
  const digits = nationalDigits(draft.mobileNumber)
  if (!draft.mobileNumber.trim()) errors.mobileNumber = "Enter a mobile number."
  else if (digits.length !== 10)
    errors.mobileNumber = "Enter a valid 10-digit mobile number."
  if (!draft.address.trim()) errors.address = "Enter the farmer's address."

  const rateError = validateMoneyField(draft.rate, "Rate")
  if (rateError) errors.rate = rateError

  const openingTrimmed = draft.openingBalance.trim()
  if (openingTrimmed) {
    const openingError = validateMoneyField(openingTrimmed, "Opening balance")
    if (openingError) errors.openingBalance = openingError
  }

  return errors
}

function windowsOverlap(
  aFrom: string,
  aTo: string | null,
  bFrom: string,
  bTo: string | null,
) {
  const aEnd = aTo ?? "9999-12-31"
  const bEnd = bTo ?? "9999-12-31"
  return aFrom <= bEnd && bFrom <= aEnd
}

function validateBillingTerms(
  terms: FarmerBillingTermDraft[],
): BillingTermFieldErrors[] {
  const openCountByCommodity = new Map<string, number>()
  for (const term of terms) {
    if (!term.commodityId.trim()) continue
    if (term.effectiveTo == null || !term.effectiveTo.trim()) {
      openCountByCommodity.set(
        term.commodityId,
        (openCountByCommodity.get(term.commodityId) ?? 0) + 1,
      )
    }
  }

  return terms.map((term, index) => {
    const errors: BillingTermFieldErrors = {}

    if (!term.commodityId.trim()) {
      errors.commodityId = "Select a commodity."
    } else {
      const openCount = openCountByCommodity.get(term.commodityId) ?? 0
      const isOpen = term.effectiveTo == null || !term.effectiveTo.trim()
      if (isOpen && openCount > 1) {
        errors.commodityId = "Only one open rate is allowed per commodity."
      } else {
        const overlaps = terms.some((other, otherIndex) => {
          if (otherIndex === index) return false
          if (other.commodityId !== term.commodityId) return false
          if (!other.effectiveFrom.trim() || !term.effectiveFrom.trim()) return false
          return windowsOverlap(
            term.effectiveFrom,
            term.effectiveTo?.trim() ? term.effectiveTo : null,
            other.effectiveFrom,
            other.effectiveTo?.trim() ? other.effectiveTo : null,
          )
        })
        if (overlaps) {
          errors.commodityId = "Rate windows for this commodity overlap."
        }
      }
    }

    const rate = term.rate.trim()
    if (!rate) errors.rate = "Enter a rate."
    else if (!RATE_PATTERN.test(rate))
      errors.rate = "Enter a rate with up to 2 decimal places."
    else if (Number(rate) < 0) errors.rate = "Rate must be zero or greater."

    if (!term.effectiveFrom.trim()) {
      errors.effectiveFrom = "Pick an effective date."
    }

    const effectiveTo = term.effectiveTo?.trim() ? term.effectiveTo.trim() : null
    if (
      effectiveTo &&
      term.effectiveFrom.trim() &&
      effectiveTo < term.effectiveFrom.trim()
    ) {
      errors.effectiveTo = "Must be on or after Effective from."
    }

    return errors
  })
}

function hasBillingErrors(errors: BillingTermFieldErrors[]) {
  return errors.some((row) => Object.keys(row).length > 0)
}

function buildCreateFarmerInput(
  organizationId: string,
  draft: FarmerDraft,
  configureFarmerBilling: boolean,
): CreateFarmerInput {
  const input: CreateFarmerInput = {
    organizationId,
    localName: draft.name.trim(),
    phoneNumber: toE164Phone(draft.mobileNumber),
    accountNumber: draft.accountNumber.trim(),
    address: draft.address.trim(),
    openingBalance: draft.openingBalance.trim()
      ? Number(draft.openingBalance.trim())
      : 0,
    rate: Number(draft.rate.trim()),
  }

  if (configureFarmerBilling) {
    input.billingTerms = draft.billingTerms.map(
      (term): CreateFarmerBillingTermInput => ({
        commodityId: term.commodityId,
        rate: Number(term.rate.trim()),
        rateUnit: term.rateUnit,
        ratePeriod: term.ratePeriod,
        billingCycle: term.billingCycle,
        effectiveFrom: term.effectiveFrom.trim(),
        effectiveTo: term.effectiveTo?.trim() ? term.effectiveTo.trim() : null,
      }),
    )
  }

  return input
}

const dialogContentClassName = {
  default:
    "flex max-h-[min(90dvh,720px)] max-w-lg flex-col gap-0 overflow-hidden p-0 sm:max-w-lg",
  billing:
    "flex max-h-[min(90dvh,820px)] max-w-lg flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl",
} as const

export function AddFarmerDialog({
  open,
  onOpenChange,
  organizationId,
  links = [],
  onSuccess,
  isPending = false,
}: AddFarmerDialogProps) {
  const isMobile = useIsMobile()
  const preferencesQuery = useQuery({
    ...facilityPreferencesQueryOptions(organizationId),
    enabled: open && Boolean(organizationId),
  })
  const preferencesPending = open && preferencesQuery.isPending
  const configureFarmerBilling =
    preferencesQuery.data?.configureFarmerBilling ?? false

  // Form mounts only while open so it resets on every open. Preferences /
  // commodities load in the background without blocking the dialog chrome.
  const content = open ? (
    <AddFarmerForm
      organizationId={organizationId}
      links={links}
      isPending={isPending}
      onOpenChange={onOpenChange}
      onSuccess={onSuccess}
      configureFarmerBilling={configureFarmerBilling}
      preferencesPending={preferencesPending}
    />
  ) : null

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          className="max-h-[92dvh] gap-0 overflow-hidden rounded-t-3xl p-0 font-sans"
        >
          <div
            aria-hidden
            className="bg-muted-foreground/30 mx-auto mt-2 h-1 w-10 shrink-0 rounded-full"
          />
          {content}
        </SheetContent>
      </Sheet>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open ? (
        <DialogContent
          className={
            configureFarmerBilling || preferencesPending
              ? dialogContentClassName.billing
              : dialogContentClassName.default
          }
        >
          {content}
        </DialogContent>
      ) : null}
    </Dialog>
  )
}

function AddFarmerForm({
  organizationId,
  links,
  isPending: isPendingProp,
  onOpenChange,
  onSuccess,
  configureFarmerBilling,
  preferencesPending,
}: {
  organizationId: string
  links: FarmerStorageLink[]
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: (link: FarmerStorageLink) => void
  configureFarmerBilling: boolean
  preferencesPending: boolean
}) {
  const createFarmer = useCreateFarmer()
  const isPending =
    isPendingProp || createFarmer.isPending || preferencesPending

  const usedAccountNumbers = useMemo(
    () => new Set(links.map((link) => link.accountNumber)),
    [links],
  )
  const usedAccountNumbersList = useMemo(
    () => [...usedAccountNumbers].sort((a, b) => a - b),
    [usedAccountNumbers],
  )
  const nextAccountNumber = useMemo(() => getNextAccountNumber(links), [links])
  const baseId = useId()

  const [draft, setDraft] = useState<FarmerDraft>(() => ({
    name: "",
    mobileNumber: "",
    address: "",
    accountNumber: String(nextAccountNumber),
    rate: "",
    openingBalance: "",
    billingTerms: [createEmptyBillingTerm()],
  }))
  const [touched, setTouched] = useState<Partial<Record<RequiredField, boolean>>>({})
  const [submitted, setSubmitted] = useState(false)

  const identityErrors = validateIdentity(draft, usedAccountNumbers)
  const billingErrors = configureFarmerBilling
    ? validateBillingTerms(draft.billingTerms)
    : []
  const errorFor = (field: RequiredField) =>
    submitted || touched[field] ? identityErrors[field] : undefined

  function update<K extends keyof FarmerDraft>(key: K, value: FarmerDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }))
  }

  function touch(field: RequiredField) {
    setTouched((current) => ({ ...current, [field]: true }))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (preferencesPending) return
    setSubmitted(true)
    if (Object.keys(identityErrors).length > 0) return
    if (configureFarmerBilling) {
      if (draft.billingTerms.length === 0) return
      if (hasBillingErrors(billingErrors)) return
    }

    const input = buildCreateFarmerInput(
      organizationId,
      draft,
      configureFarmerBilling,
    )
    createFarmer.mutate(input, {
      onSuccess: (result) => {
        toast.add({
          type: "success",
          title: "Farmer added",
        })
        onSuccess?.(toFarmerStorageLink(result, input.rate))
        onOpenChange(false)
      },
    })
  }

  const ids = {
    name: `${baseId}-name`,
    mobile: `${baseId}-mobile`,
    address: `${baseId}-address`,
    account: `${baseId}-account`,
    rate: `${baseId}-rate`,
    opening: `${baseId}-opening`,
  }
  const isSuggestedApplied = draft.accountNumber === String(nextAccountNumber)

  return (
    <>
      <DialogHeader className="border-border shrink-0 border-b px-5 py-4 pr-14 sm:px-6 sm:py-5">
        <div className="flex items-center gap-3">
          <span className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-full">
            <UserPlusIcon className="size-5" />
          </span>
          <div className="flex min-w-0 flex-col gap-1.5">
            <DialogTitle className="text-xl leading-none">Add farmer</DialogTitle>
            <DialogDescription className="truncate">
              Fields marked with <span className="text-destructive">*</span> are required.
            </DialogDescription>
          </div>
        </div>
      </DialogHeader>

      <form
        id={FORM_ID}
        noValidate
        onSubmit={handleSubmit}
        className="flex min-h-0 flex-1 flex-col"
      >
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">
          <FieldGroup className="gap-5">
            <Field data-invalid={!!errorFor("accountNumber")}>
              <div className="flex items-center justify-between gap-2">
                <FieldLabel htmlFor={ids.account}>
                  Account number <span className="text-destructive">*</span>
                </FieldLabel>
                <Tooltip defaultOpen>
                  <TooltipTrigger
                    closeOnClick={false}
                    render={
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        className="shrink-0"
                        aria-label="View used account numbers"
                      />
                    }
                  >
                    <InfoIcon className="text-muted-foreground size-4" />
                  </TooltipTrigger>
                  <TooltipContent side="top" className="max-w-xs text-sm">
                    {usedAccountNumbersList.length > 0 ? (
                      <span>
                        Used account numbers:{" "}
                        <span className="tabular-nums">
                          {usedAccountNumbersList.join(", ")}
                        </span>
                      </span>
                    ) : (
                      "No account numbers in use yet."
                    )}
                  </TooltipContent>
                </Tooltip>
              </div>
              <InputGroup className="h-11 rounded-2xl md:h-9 md:rounded-3xl">
                <InputGroupInput
                  id={ids.account}
                  inputMode="numeric"
                  value={draft.accountNumber}
                  onChange={(event) =>
                    update("accountNumber", event.target.value.replace(/\D/g, ""))
                  }
                  onBlur={() => touch("accountNumber")}
                  placeholder={`e.g. ${nextAccountNumber}`}
                  autoComplete="off"
                  enterKeyHint="next"
                  aria-invalid={!!errorFor("accountNumber")}
                  className="text-base tabular-nums md:text-sm"
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={isSuggestedApplied}
                    onClick={() => {
                      update("accountNumber", String(nextAccountNumber))
                      touch("accountNumber")
                    }}
                    className="h-8 rounded-xl px-2.5 text-xs font-medium md:h-7"
                  >
                    <SparklesIcon className="size-3.5" />
                    {isSuggestedApplied ? "Suggested applied" : "Use suggested"}
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
              {errorFor("accountNumber") ? (
                <FieldError>{errorFor("accountNumber")}</FieldError>
              ) : (
                <FieldDescription className="text-xs">
                  Suggested next account number: #{nextAccountNumber}
                </FieldDescription>
              )}
            </Field>

            <Field data-invalid={!!errorFor("name")}>
              <FieldLabel htmlFor={ids.name}>
                Full name <span className="text-destructive">*</span>
              </FieldLabel>
              <Input
                id={ids.name}
                value={draft.name}
                onChange={(event) => update("name", event.target.value)}
                onBlur={() => touch("name")}
                placeholder="e.g. Ramesh Kumar"
                autoComplete="off"
                enterKeyHint="next"
                aria-invalid={!!errorFor("name")}
                className={inputClass}
              />
              <FieldError>{errorFor("name")}</FieldError>
            </Field>

            <Field data-invalid={!!errorFor("mobileNumber")}>
              <FieldLabel htmlFor={ids.mobile}>
                Mobile number <span className="text-destructive">*</span>
              </FieldLabel>
              <Input
                id={ids.mobile}
                type="tel"
                inputMode="tel"
                value={draft.mobileNumber}
                onChange={(event) => update("mobileNumber", event.target.value)}
                onBlur={() => touch("mobileNumber")}
                placeholder="10-digit mobile number"
                autoComplete="off"
                enterKeyHint="next"
                aria-invalid={!!errorFor("mobileNumber")}
                className={inputClass}
              />
              <FieldError>{errorFor("mobileNumber")}</FieldError>
            </Field>

            <Field data-invalid={!!errorFor("address")}>
              <FieldLabel htmlFor={ids.address}>
                Address <span className="text-destructive">*</span>
              </FieldLabel>
              <Textarea
                id={ids.address}
                rows={3}
                value={draft.address}
                onChange={(event) => update("address", event.target.value)}
                onBlur={() => touch("address")}
                placeholder="Village, post office, district"
                autoComplete="off"
                aria-invalid={!!errorFor("address")}
                className={textareaClass}
              />
              <FieldError>{errorFor("address")}</FieldError>
            </Field>

            <Field data-invalid={!!errorFor("rate")}>
              <FieldLabel htmlFor={ids.rate}>
                Rate <span className="text-destructive">*</span>
              </FieldLabel>
              <InputGroup className="h-11 rounded-2xl md:h-9 md:rounded-3xl">
                <InputGroupAddon>
                  <IndianRupeeIcon />
                </InputGroupAddon>
                <InputGroupInput
                  id={ids.rate}
                  inputMode="decimal"
                  value={draft.rate}
                  onChange={(event) =>
                    update("rate", event.target.value.replace(/[^\d.]/g, ""))
                  }
                  onBlur={() => touch("rate")}
                  placeholder="0.00"
                  autoComplete="off"
                  enterKeyHint="next"
                  aria-invalid={!!errorFor("rate")}
                  className="text-base tabular-nums md:text-sm"
                />
              </InputGroup>
              <FieldError>{errorFor("rate")}</FieldError>
            </Field>

            <Field data-invalid={!!errorFor("openingBalance")}>
              <FieldLabel htmlFor={ids.opening}>Opening balance</FieldLabel>
              <InputGroup className="h-11 rounded-2xl md:h-9 md:rounded-3xl">
                <InputGroupAddon>
                  <IndianRupeeIcon />
                </InputGroupAddon>
                <InputGroupInput
                  id={ids.opening}
                  inputMode="decimal"
                  value={draft.openingBalance}
                  onChange={(event) =>
                    update(
                      "openingBalance",
                      event.target.value.replace(/[^\d.]/g, ""),
                    )
                  }
                  onBlur={() => touch("openingBalance")}
                  placeholder="0.00"
                  autoComplete="off"
                  enterKeyHint={configureFarmerBilling ? "next" : "done"}
                  aria-invalid={!!errorFor("openingBalance")}
                  className="text-base tabular-nums md:text-sm"
                />
              </InputGroup>
              {errorFor("openingBalance") ? (
                <FieldError>{errorFor("openingBalance")}</FieldError>
              ) : (
                <FieldDescription className="text-xs">
                  Money still pending from the farmer for the previous season.
                </FieldDescription>
              )}
            </Field>

            {preferencesPending ? <FarmerBillingTermsSkeleton /> : null}
            {!preferencesPending && configureFarmerBilling ? (
              <FarmerBillingTermsSection
                organizationId={organizationId}
                terms={draft.billingTerms}
                onChange={(billingTerms) => update("billingTerms", billingTerms)}
                errors={billingErrors}
                showErrors={submitted}
                baseId={`${baseId}-billing`}
              />
            ) : null}
          </FieldGroup>
        </div>

        <DialogFooter className="border-border bg-popover shrink-0 gap-2 border-t px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
            className="h-11 rounded-2xl sm:h-9 sm:rounded-4xl"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form={FORM_ID}
            disabled={isPending}
            className="h-11 rounded-2xl sm:h-9 sm:rounded-4xl"
          >
            {isPending ? (
              <>
                <Loader2Icon className="size-4 animate-spin" />
                Saving…
              </>
            ) : (
              <>
                <UserPlusIcon className="size-4" />
                Save farmer
              </>
            )}
          </Button>
        </DialogFooter>
      </form>
    </>
  )
}
