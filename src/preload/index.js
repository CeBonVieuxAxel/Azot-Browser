const { contextBridge, ipcRenderer } = require('electron');
const invoke = (channel, ...args) => ipcRenderer.invoke(channel, ...args);
contextBridge.exposeInMainWorld('azot', {
  windowControls: { onShortcut: cb => ipcRenderer.on('chrome:shortcut', (_, key) => cb(key)), onToast: cb => ipcRenderer.on('chrome:toast', (_, message) => cb(message)), minimize: () => ipcRenderer.send('window:minimize'), maximize: () => ipcRenderer.send('window:maximize'), close: () => ipcRenderer.send('window:close') },
  tabs: { detach: (id,point)=>invoke('tabs:detach',id,point), get: () => invoke('tabs:get'), createPrivate: () => invoke('tabs:create-private'), create: url => invoke('tabs:create', url), close: id => invoke('tabs:close', id), select: id => invoke('tabs:select', id), move: (from, to) => invoke('tabs:move', from, to), duplicate: id => invoke('tabs:duplicate', id), reopen: () => invoke('tabs:reopen'), onState: callback => ipcRenderer.on('tabs:state', (_, state) => callback(state)) },
  navigate: (action, value) => invoke('navigate', action, value), shieldToggle: domain => invoke('shield:toggle', domain), shieldWindow: { toggle: rect => invoke('shield:window-toggle', rect), hide: () => invoke('shield:window-hide') },
  shield: { get: () => invoke('shield:get'), save: settings => invoke('shield:save', settings), clearPopups: () => invoke('shield:clear-popups'), openPopup: id => invoke('shield:open-popup', id), virusTotal: id => invoke('shield:virustotal', id), onPopups: callback => ipcRenderer.on('shield:popups', (_, popups) => callback(popups)) },
  vault: { colors: values=>invoke('vault:colors',values), run: (action,data) => invoke('vault:action',action,data), onLock: cb => ipcRenderer.on('vault:locked',()=>cb()) },
  vaultSuggestions: { onSave: cb => ipcRenderer.on('vault:save-suggestion',(_,suggestion)=>cb(suggestion)), save: suggestion => invoke('vault:save-suggested',suggestion) },
  media: { onState: cb => ipcRenderer.on('media:pip-state',(_,state)=>cb(state)), pip: () => invoke('media:pip') },
  capture: () => invoke('capture:active'),
  google: { onRelay: callback => ipcRenderer.on('google:relay',(_,payload)=>callback(payload)), onPopupClosed: callback => ipcRenderer.on('google:popup-closed',(_,payload)=>callback(payload)), openSystem: (url,tabId) => invoke('google:open-system',url,tabId), goBack: tabId => invoke('google:go-back',tabId) },
  workspaces: { get: () => invoke('workspace:get'), switch: name => invoke('workspace:switch',name), create: name => invoke('workspace:create',name) },
  splitOpen: query => invoke("split:open",query),
  split: (id,ratio) => invoke('split:set',id,ratio),
  layout: { viewport: bounds => invoke('layout:viewport', bounds), replay: () => invoke('splash:show') },
  overlay: { set: open => invoke('overlay:set', open) },
  themes: { get: () => invoke('themes:get'), save: themes => invoke('themes:save', themes) },
  history: { get: () => invoke('history:get'), delete: id => invoke('history:delete', id), clear: range => invoke('history:clear', range) },
  settings: { onChange: cb => ipcRenderer.on('settings:changed', (_, settings) => cb(settings)), get: () => invoke('settings:get'), save: settings => invoke('settings:save', settings), clearData: () => invoke('data:clear') },
  downloads: { get: () => invoke('downloads:get'), open: id => invoke('downloads:open', id), show: id => invoke('downloads:show', id), clear: () => invoke('downloads:clear'), delete: id => invoke('downloads:delete', id), chooseFolder: () => invoke('downloads:choose-folder'), onState: callback => ipcRenderer.on('downloads:state', (_, downloads) => callback(downloads)) },
  memory: { onRefresh: callback => ipcRenderer.on('memory:refresh', () => callback()), get: () => invoke('get-real-memory-usage'), release: () => invoke('memory:release') },
  host: { chooseFolder: () => invoke('host:choose-folder'), start: (folder, mode) => invoke('host:start', folder, mode), startOnline: folder => invoke('host:start-online', folder), stop: () => invoke('host:stop'), open: url => invoke('host:open', url), firewall: port => invoke('host:firewall', port), get: () => invoke('host:get'), onState: callback => ipcRenderer.on('host:state', (_, state) => callback(state)), onStatus: callback => ipcRenderer.on('azot-host:status', (_, state) => callback(state)) },
  updates: { latest: () => invoke('updates:latest'), check: () => invoke('updates:check'), open: url => invoke('updates:open', url), onAvailable: callback => ipcRenderer.on('updates:available', (_, update) => callback(update) ) },
  extensions: { get: () => invoke('extensions:get'), add: () => invoke('extensions:add'), installStore: id => invoke('extensions:install-store', id), toggle: id => invoke('extensions:toggle', id), remove: id => invoke('extensions:remove', id) }
});
