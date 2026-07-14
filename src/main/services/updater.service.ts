import { autoUpdater, UpdateInfo } from 'electron-updater'
import { BrowserWindow } from 'electron'
import { getConfig, saveConfig } from '../storage/store'

let mainWindow: BrowserWindow | null = null
let isChecking = false

interface RendererUpdateInfo {
  version: string
  releaseDate: string
  releaseNotes: string
}

export interface UpdateState {
  status: 'idle' | 'checking' | 'available' | 'downloading' | 'downloaded' | 'error' | 'disabled'
  info?: RendererUpdateInfo
  progress?: {
    percent: number
    bytesPerSecond: number
    transferred: number
    total: number
  }
  error?: string
}

let updateState: UpdateState = { status: 'idle' }

export function setMainWindow(win: BrowserWindow): void {
  mainWindow = win
}

function sendToRenderer(channel: string, data?: any): void {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send(channel, data)
  }
}

export function initAutoUpdater(): void {
  autoUpdater.autoDownload = false
  autoUpdater.autoInstallOnAppQuit = false

  autoUpdater.on('checking-for-update', () => {
    isChecking = true
    updateState = { status: 'checking' }
    sendToRenderer('updater:checking')
  })

  autoUpdater.on('update-available', (info: UpdateInfo) => {
    isChecking = false
    const rendererInfo = {
      version: info.version,
      releaseDate: info.releaseDate,
      releaseNotes: Array.isArray(info.releaseNotes)
        ? info.releaseNotes.map((note) => note.note).join('\n')
        : info.releaseNotes || '暂无更新说明'
    }
    updateState = { status: 'available', info: rendererInfo }
    sendToRenderer('updater:available', rendererInfo)
  })

  autoUpdater.on('update-not-available', () => {
    isChecking = false
    updateState = { status: 'idle' }
    sendToRenderer('updater:not-available')
  })

  autoUpdater.on('download-progress', (progress) => {
    const rendererProgress = {
      percent: progress.percent,
      bytesPerSecond: progress.bytesPerSecond,
      transferred: progress.transferred,
      total: progress.total
    }
    updateState = { ...updateState, status: 'downloading', progress: rendererProgress }
    sendToRenderer('updater:progress', rendererProgress)
  })

  autoUpdater.on('update-downloaded', () => {
    updateState = { ...updateState, status: 'downloaded', progress: undefined }
    sendToRenderer('updater:downloaded')
  })

  autoUpdater.on('error', (error) => {
    isChecking = false
    updateState = { ...updateState, status: 'error', error: error.message }
    sendToRenderer('updater:error', error.message)
  })
}

export async function checkForUpdates(manual = false): Promise<void> {
  if (isChecking) return

  const config = getConfig()
  if (!manual && config.preferences.autoUpdateEnabled === false) {
    updateState = { status: 'disabled' }
    sendToRenderer('updater:disabled')
    return
  }

  try {
    await autoUpdater.checkForUpdates()
  } catch (error: any) {
    if (manual) {
      sendToRenderer('updater:error', error.message || '检查更新失败')
    }
  }
}

export async function downloadUpdate(): Promise<void> {
  try {
    updateState = { ...updateState, status: 'downloading', error: undefined }
    await autoUpdater.downloadUpdate()
  } catch (error: any) {
    sendToRenderer('updater:error', error.message || '下载更新失败')
  }
}

export function installUpdate(): void {
  autoUpdater.quitAndInstall(false, true)
}

export function getUpdateConfig(): { autoUpdateEnabled: boolean } {
  const config = getConfig()
  return {
    autoUpdateEnabled: config.preferences.autoUpdateEnabled !== false
  }
}

export function getUpdateState(): UpdateState {
  return {
    ...updateState,
    info: updateState.info ? { ...updateState.info } : undefined,
    progress: updateState.progress ? { ...updateState.progress } : undefined
  }
}

export function setAutoUpdateEnabled(enabled: boolean): void {
  const config = getConfig()
  const updated = {
    ...config,
    preferences: {
      ...config.preferences,
      autoUpdateEnabled: enabled
    }
  }
  saveConfig(updated)
  if (enabled && updateState.status === 'disabled') {
    updateState = { status: 'idle' }
  }
}
