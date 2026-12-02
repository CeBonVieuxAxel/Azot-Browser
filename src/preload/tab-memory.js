const { ipcRenderer, webFrame } = require('electron');

ipcRenderer.on('memory:trim-tab', () => {
  webFrame.clearCache();
  globalThis.gc?.();
});
