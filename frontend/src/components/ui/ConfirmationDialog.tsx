import { useId } from 'react'
import type { ReactNode } from 'react'
import { Button } from './Button'
import { Dialog } from './Dialog'

export function ConfirmDialog({
  title, description, open, pending = false, confirmLabel = 'Confirm', cancelLabel = 'Cancel',
  variant = 'destructive', onConfirm, onCancel, children,
}: {
  title: string
  description: string
  open: boolean
  pending?: boolean
  confirmLabel?: string
  cancelLabel?: string
  variant?: 'primary' | 'destructive'
  onConfirm(): void
  onCancel(): void
  children?: ReactNode
}) {
  const descriptionId = useId()
  return (
    <Dialog title={title} open={open} onClose={onCancel} closeDisabled={pending} describedBy={descriptionId}>
      <div className="grid gap-4">
        <p id={descriptionId}>{description}</p>
        {children}
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" disabled={pending} onClick={onCancel}>{cancelLabel}</Button>
          <Button variant={variant} loading={pending} onClick={onConfirm}>{confirmLabel}</Button>
        </div>
      </div>
    </Dialog>
  )
}

export const ConfirmationDialog = ConfirmDialog
