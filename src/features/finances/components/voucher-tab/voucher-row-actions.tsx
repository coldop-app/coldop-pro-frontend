import { Ban, Lock, Pencil } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useFinancesContext } from '@/features/finances/hooks/finances-context'
import {
  canEditVoucher,
  sourceTypeLabel,
} from '@/features/finances/mappers/map-voucher'
import type { Voucher } from '@/features/finances/types'

type VoucherRowActionsProps = {
  voucher: Voucher
  size: 'icon' | 'icon-sm'
  onEdit: (voucher: Voucher) => void
  onCancel: (voucher: Voucher) => void
}

export function VoucherRowActions({ voucher, size, onEdit, onCancel }: VoucherRowActionsProps) {
  const { readOnly } = useFinancesContext()
  if (readOnly || !canEditVoucher(voucher)) {
    return voucher.sourceType ? (
      <Badge
        variant="secondary"
        className="gap-1 font-normal"
        title={`Posted automatically from ${sourceTypeLabel(voucher.sourceType)}`}
      >
        <Lock className="size-3" />
        Auto
      </Badge>
    ) : null
  }

  return (
    <div className="flex items-center gap-0.5">
      <Button
        type="button"
        variant="ghost"
        size={size}
        aria-label={`Edit voucher ${voucher.voucherNo}`}
        onClick={() => onEdit(voucher)}
      >
        <Pencil className="size-4" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size={size}
        className="text-muted-foreground hover:text-destructive"
        aria-label={`Cancel voucher ${voucher.voucherNo}`}
        onClick={() => onCancel(voucher)}
      >
        <Ban className="size-4" />
      </Button>
    </div>
  )
}
