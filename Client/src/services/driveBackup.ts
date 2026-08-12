import { getGoogleDriveAccessToken } from '@/services/googleAuth'
import { STORAGE_KEYS } from '@/services/storage/keys'
import { StorageService, type TabnestBackup } from '@/services/storage/storage.service'

const DRIVE_UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files'
const DRIVE_FILES = 'https://www.googleapis.com/drive/v3/files'
const BACKUP_FILENAME = 'tabnest-backup.json'
const BOUNDARY = 'tabnest_drive_boundary'

export interface DriveBackupMeta {
  fileId: string
  at: string
}

function getStoredFileId(): string | null {
  return localStorage.getItem(STORAGE_KEYS.driveBackupFileId)
}

function setStoredMeta(fileId: string, at: string) {
  localStorage.setItem(STORAGE_KEYS.driveBackupFileId, fileId)
  localStorage.setItem(STORAGE_KEYS.driveBackupAt, at)
}

export function getDriveBackupMeta(): DriveBackupMeta | null {
  const fileId = getStoredFileId()
  const at = localStorage.getItem(STORAGE_KEYS.driveBackupAt)
  if (!fileId || !at) return null
  return { fileId, at }
}

function multipartBody(metadata: object, jsonBody: string): string {
  return (
    `--${BOUNDARY}\r\n` +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    `${JSON.stringify(metadata)}\r\n` +
    `--${BOUNDARY}\r\n` +
    'Content-Type: application/json\r\n\r\n' +
    `${jsonBody}\r\n` +
    `--${BOUNDARY}--`
  )
}

async function driveFetch(
  url: string,
  accessToken: string,
  init: RequestInit = {},
): Promise<Response> {
  const headers = new Headers(init.headers)
  headers.set('Authorization', `Bearer ${accessToken}`)
  return fetch(url, { ...init, headers })
}

async function findExistingBackupFileId(accessToken: string): Promise<string | null> {
  const q = encodeURIComponent(
    `name = '${BACKUP_FILENAME}' and trashed = false`,
  )
  const res = await driveFetch(
    `${DRIVE_FILES}?q=${q}&spaces=drive&fields=files(id,name,modifiedTime)&pageSize=1`,
    accessToken,
  )
  if (!res.ok) {
    const err = (await res.json().catch(() => null)) as { error?: { message?: string } } | null
    throw new Error(err?.error?.message || 'Could not search Google Drive for backup')
  }
  const data = (await res.json()) as { files?: { id: string }[] }
  return data.files?.[0]?.id ?? null
}

async function createBackupFile(
  accessToken: string,
  jsonBody: string,
): Promise<string> {
  const body = multipartBody(
    { name: BACKUP_FILENAME, mimeType: 'application/json' },
    jsonBody,
  )
  const res = await driveFetch(`${DRIVE_UPLOAD}?uploadType=multipart&fields=id`, accessToken, {
    method: 'POST',
    headers: {
      'Content-Type': `multipart/related; boundary=${BOUNDARY}`,
    },
    body,
  })
  if (!res.ok) {
    const err = (await res.json().catch(() => null)) as { error?: { message?: string } } | null
    throw new Error(err?.error?.message || 'Failed to create Drive backup')
  }
  const data = (await res.json()) as { id?: string }
  if (!data.id) throw new Error('Drive did not return a file id')
  return data.id
}

async function updateBackupFile(
  accessToken: string,
  fileId: string,
  jsonBody: string,
): Promise<void> {
  const body = multipartBody({ mimeType: 'application/json' }, jsonBody)
  const res = await driveFetch(
    `${DRIVE_UPLOAD}/${encodeURIComponent(fileId)}?uploadType=multipart`,
    accessToken,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': `multipart/related; boundary=${BOUNDARY}`,
      },
      body,
    },
  )
  if (!res.ok) {
    const err = (await res.json().catch(() => null)) as { error?: { message?: string } } | null
    throw new Error(err?.error?.message || 'Failed to update Drive backup')
  }
}

/** Export local Tabnest data and upsert `tabnest-backup.json` on Google Drive. */
export async function backupToDrive(): Promise<DriveBackupMeta> {
  const accessToken = await getGoogleDriveAccessToken()
  const backup = await StorageService.exportAll()
  const jsonBody = JSON.stringify(backup)

  let fileId = getStoredFileId()
  if (!fileId) {
    fileId = await findExistingBackupFileId(accessToken)
  }

  if (fileId) {
    try {
      await updateBackupFile(accessToken, fileId, jsonBody)
    } catch {
      fileId = await createBackupFile(accessToken, jsonBody)
    }
  } else {
    fileId = await createBackupFile(accessToken, jsonBody)
  }

  const at = new Date().toISOString()
  setStoredMeta(fileId, at)
  return { fileId, at }
}

/** Download Drive backup JSON and import into local storage (caller may reload). */
export async function restoreFromDrive(): Promise<TabnestBackup> {
  const accessToken = await getGoogleDriveAccessToken()

  let fileId = getStoredFileId()
  if (!fileId) {
    fileId = await findExistingBackupFileId(accessToken)
  }
  if (!fileId) {
    throw new Error(
      'No Tabnest backup found on Google Drive. Use “Backup to Drive” first.',
    )
  }

  const res = await driveFetch(
    `${DRIVE_FILES}/${encodeURIComponent(fileId)}?alt=media`,
    accessToken,
  )
  if (!res.ok) {
    // Stale id — search again
    const found = await findExistingBackupFileId(accessToken)
    if (!found) {
      throw new Error(
        'No Tabnest backup found on Google Drive. Use “Backup to Drive” first.',
      )
    }
    fileId = found
    const retry = await driveFetch(
      `${DRIVE_FILES}/${encodeURIComponent(fileId)}?alt=media`,
      accessToken,
    )
    if (!retry.ok) {
      throw new Error('Could not download backup from Google Drive')
    }
    const text = await retry.text()
    const parsed: unknown = JSON.parse(text)
    await StorageService.importAll(parsed)
    setStoredMeta(fileId, new Date().toISOString())
    return parsed as TabnestBackup
  }

  const text = await res.text()
  const parsed: unknown = JSON.parse(text)
  await StorageService.importAll(parsed)
  setStoredMeta(fileId, new Date().toISOString())
  return parsed as TabnestBackup
}
