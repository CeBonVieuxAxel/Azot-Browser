const { contextBridge, ipcRenderer } = require('electron');
const invoke = (channel, ...args) => ipcRenderer.invoke(channel, ...args);
contextBridge.exposeInMainWorld('azotShield', {
  get: () => invoke('shield:get'), save: settings => invoke('shield:save', settings),
  clearPopups: () => invoke('shield:clear-popups'), openPopup: id => invoke('shield:open-popup', id),
  virusTotal: id => invoke('shield:virustotal', id), hide: () => invoke('shield:window-hide'),
  onPopups: callback => ipcRenderer.on('shield:popups', (_, popups) => callback(popups)),
  onState: callback => ipcRenderer.on('tabs:state', (_, state) => callback(state))
});
