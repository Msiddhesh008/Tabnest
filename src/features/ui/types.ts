export type DialogType =
  | 'bookmark'
  | 'bookmarkGroup'
  | 'todo'
  | 'note'
  | 'confirm'
  | null

export interface ConfirmDialogState {
  title: string
  description: string
  confirmLabel?: string
  onConfirmId?: string
}
