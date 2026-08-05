import { useState } from 'react'
import {
  useDeletePageMutation,
  useUpdatePageMutation,
} from '@/features/pages/pageApi'
import { setActivePageId } from '@/features/pages/slice'
import { useUpdateSettingsMutation } from '@/features/settings/settingsApi'
import { useAppDispatch } from '@/store/hooks'
import type { Page } from '@/types'

/** Shared rename / share / delete flows for page tabs and dock icons. */
export function usePageActions(page: Page) {
  const dispatch = useAppDispatch()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [updatePage] = useUpdatePageMutation()
  const [deletePage, deleteState] = useDeletePageMutation()
  const [updateSettings] = useUpdateSettingsMutation()

  const renamePage = async () => {
    const name = window.prompt('Rename page', page.name)
    if (!name?.trim() || name.trim() === page.name) return
    await updatePage({ id: page.id, name: name.trim() })
  }

  const sharePage = async () => {
    const text = `Tabnest page: ${page.name}`
    try {
      if (navigator.share) {
        await navigator.share({ title: page.name, text })
        return
      }
    } catch {
      // fall through to clipboard
    }
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      window.prompt('Copy page name', page.name)
    }
  }

  const onDelete = async (opts: {
    isActive: boolean
    fallbackPageId: string | null
  }) => {
    await deletePage(page.id).unwrap()
    if (opts.isActive && opts.fallbackPageId) {
      dispatch(setActivePageId(opts.fallbackPageId))
      await updateSettings({ activePageId: opts.fallbackPageId })
    }
    setConfirmDelete(false)
  }

  return {
    confirmDelete,
    setConfirmDelete,
    renamePage,
    sharePage,
    onDelete,
    deleteLoading: deleteState.isLoading,
  }
}
