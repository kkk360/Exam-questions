import { contextBridge, ipcRenderer } from 'electron'

const electronAPI = {
  questions: {
    list: (filters?: any) => ipcRenderer.invoke('questions:list', filters),
    getById: (id: string) => ipcRenderer.invoke('questions:getById', id),
    create: (data: any) => ipcRenderer.invoke('questions:create', data),
    update: (id: string, data: any) => ipcRenderer.invoke('questions:update', id, data),
    delete: (id: string) => ipcRenderer.invoke('questions:delete', id),
    batchDelete: (ids: string[]) => ipcRenderer.invoke('questions:batchDelete', ids)
  },
  exams: {
    list: () => ipcRenderer.invoke('exams:list'),
    getById: (id: string) => ipcRenderer.invoke('exams:getById', id),
    getWithQuestions: (id: string) => ipcRenderer.invoke('exams:getWithQuestions', id),
    create: (data: any) => ipcRenderer.invoke('exams:create', data),
    update: (id: string, data: any) => ipcRenderer.invoke('exams:update', id, data),
    delete: (id: string) => ipcRenderer.invoke('exams:delete', id),
    duplicate: (id: string) => ipcRenderer.invoke('exams:duplicate', id),
    listTrash: () => ipcRenderer.invoke('exams:listTrash'),
    restore: (id: string) => ipcRenderer.invoke('exams:restore', id),
    permanentDelete: (id: string) => ipcRenderer.invoke('exams:permanentDelete', id),
    emptyTrash: () => ipcRenderer.invoke('exams:emptyTrash')
  },
  export: {
    toPdf: (examId: string, outputPath: string) =>
      ipcRenderer.invoke('export:toPdf', examId, outputPath),
    toWord: (examId: string, outputPath: string) =>
      ipcRenderer.invoke('export:toWord', examId, outputPath),
    showSaveDialog: (defaultName: string, filters: any[]) =>
      ipcRenderer.invoke('export:showSaveDialog', defaultName, filters),
    showOpenDialog: (filters: any[]) => ipcRenderer.invoke('export:showOpenDialog', filters)
  },
  data: {
    importQuestions: (filePath: string) => ipcRenderer.invoke('data:importQuestions', filePath),
    exportQuestions: (filePath: string, ids?: string[]) =>
      ipcRenderer.invoke('data:exportQuestions', filePath, ids),
    importExams: (filePath: string, overwrite?: boolean) =>
      ipcRenderer.invoke('data:importExams', filePath, overwrite),
    exportExams: (filePath: string, ids?: string[]) =>
      ipcRenderer.invoke('data:exportExams', filePath, ids)
  },
  answerKeys: {
    list: () => ipcRenderer.invoke('answerKeys:list'),
    create: (data: any) => ipcRenderer.invoke('answerKeys:create', data),
    upsert: (data: any) => ipcRenderer.invoke('answerKeys:upsert', data),
    delete: (id: string) => ipcRenderer.invoke('answerKeys:delete', id),
    exportPdf: (id: string, outputPath: string) =>
      ipcRenderer.invoke('answerKeys:exportPdf', id, outputPath)
  },
  system: {
    getAppInfo: () => ipcRenderer.invoke('system:getAppInfo'),
    getConfig: () => ipcRenderer.invoke('system:getConfig'),
    updateConfig: (partial: any) => ipcRenderer.invoke('system:updateConfig', partial),
    selectDirectory: () => ipcRenderer.invoke('system:selectDirectory'),
    openPath: (path: string) => ipcRenderer.invoke('system:openPath', path)
  },
  updater: {
    check: (manual: boolean) => ipcRenderer.invoke('updater:check', manual),
    download: () => ipcRenderer.invoke('updater:download'),
    install: () => ipcRenderer.invoke('updater:install'),
    getConfig: () => ipcRenderer.invoke('updater:getConfig'),
    getState: () => ipcRenderer.invoke('updater:getState'),
    setEnabled: (enabled: boolean) => ipcRenderer.invoke('updater:setEnabled', enabled),
    onChecking: (cb: () => void) => {
      const listener = () => cb()
      ipcRenderer.on('updater:checking', listener)
      return () => ipcRenderer.removeListener('updater:checking', listener)
    },
    onAvailable: (cb: (info: any) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, info: any) => cb(info)
      ipcRenderer.on('updater:available', listener)
      return () => ipcRenderer.removeListener('updater:available', listener)
    },
    onNotAvailable: (cb: () => void) => {
      const listener = () => cb()
      ipcRenderer.on('updater:not-available', listener)
      return () => ipcRenderer.removeListener('updater:not-available', listener)
    },
    onProgress: (cb: (progress: any) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, progress: any) => cb(progress)
      ipcRenderer.on('updater:progress', listener)
      return () => ipcRenderer.removeListener('updater:progress', listener)
    },
    onDownloaded: (cb: () => void) => {
      const listener = () => cb()
      ipcRenderer.on('updater:downloaded', listener)
      return () => ipcRenderer.removeListener('updater:downloaded', listener)
    },
    onError: (cb: (message: string) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, message: string) => cb(message)
      ipcRenderer.on('updater:error', listener)
      return () => ipcRenderer.removeListener('updater:error', listener)
    },
    onDisabled: (cb: () => void) => {
      const listener = () => cb()
      ipcRenderer.on('updater:disabled', listener)
      return () => ipcRenderer.removeListener('updater:disabled', listener)
    }
  }
}

contextBridge.exposeInMainWorld('electron', electronAPI)
