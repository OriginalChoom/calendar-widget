const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  // calendar data
  getStore: () => ipcRenderer.invoke('store:get'),
  patchStore: patch => ipcRenderer.send('store:patch', patch),
  onStoreChanged: cb => ipcRenderer.on('store:changed', (_e, p) => cb(p)),

  // day panel
  openDay: msg => ipcRenderer.send('day:open', msg),
  fitPanel: height => ipcRenderer.send('panel:fit', height),
  closeDay: () => ipcRenderer.send('day:close'),
  updateDay: msg => ipcRenderer.send('day:update', msg),
  skipRecurring: msg => ipcRenderer.send('recurring:skip', msg),        // { id, key }: remove it from that one day
  restoreRecurring: id => ipcRenderer.send('recurring:restore', id),
  onDaySelect: cb => ipcRenderer.on('day:select', (_e, p) => cb(p)),
  onDayChanged: cb => ipcRenderer.on('day:changed', (_e, p) => cb(p)),
  onDayClosed: cb => ipcRenderer.on('day:closed', () => cb()),
  onPanelSide: cb => ipcRenderer.on('panel:side', (_e, s) => cb(s)),

  // settings
  getSettings: () => ipcRenderer.invoke('settings:get'),
  setSettings: patch => ipcRenderer.send('settings:set', patch),
  onSettingsChanged: cb => ipcRenderer.on('settings:changed', (_e, p) => cb(p)),
  setAutoStart: on => ipcRenderer.send('autostart:set', on),
  listFonts: () => ipcRenderer.invoke('fonts:list'),
  openSettings: tab => ipcRenderer.send('settings:open', tab),
  onShowTab: cb => ipcRenderer.on('settings:tab', (_e, tab) => cb(tab)),
  closeSettings: () => ipcRenderer.send('settings:close'),

  // save location
  chooseDataDir: () => ipcRenderer.invoke('data:chooseDir'),
  resetDataDir: () => ipcRenderer.invoke('data:resetDir'),
  openDataDir: () => ipcRenderer.send('data:openDir'),

  // window
  getBounds: () => ipcRenderer.invoke('win:getBounds'),
  resizeWindow: msg => ipcRenderer.send('win:resize', msg),
  quit: () => ipcRenderer.send('app:quit'),
});
