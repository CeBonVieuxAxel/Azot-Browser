const { app, BrowserWindow, WebContentsView, ipcMain, dialog, session, shell, screen } = require('electron');
const path = require('path');
const fs = require('fs');
const http = require('http');
const net = require('net');
const { spawn, execFile } = require('child_process');
const https = require('https');
const dns = require('dns');
const os = require('os');
module.exports = function startAzot(iconPath) {
app.commandLine.appendSwitch('js-flags', '--max-old-space-size=128 --optimize-for-size --expose-gc');
app.commandLine.appendSwitch('disk-cache-size', '10485760');
app.commandLine.appendSwitch('media-cache-size', '10485760');
app.commandLine.appendSwitch('renderer-process-limit', '2');
app.commandLine.appendSwitch('disable-gpu-shader-disk-cache');
app.commandLine.appendSwitch('enable-features', 'QuickIntensiveWakeUpThrottling');
app.commandLine.appendSwitch('disable-background-networking');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
const VIEW_MARGIN = 8;
let viewportBounds = null;
const HOME_URL = 'about:blank#azot-home';
const STORE_FILE = () => path.join(app.getPath('userData'), 'azot.json');
const defaults = { closedTabs: [], history: [], downloads: [], popupLog: [], sessionTabs: [], settings: { shieldEnabled: true, shieldMode: 'standard', popupBlocker: true, blocked: 0, siteShield: {}, searchEngine: 'DuckDuckGo', customSearchUrl: '', startup: 'newtab', shortcuts: true, guardEnabled: true, thirdPartyCookies: true, sidebarPinned: true, sidebarPosition: 'left', navigationLayout: 'vertical', glassOpacity: .72, downloadPath: '', uiSounds: true, soundVolume: .35, menuMusic: true, menuMusicVolume: .13, virusTotalApiKey: '', certificatePolicy: 'system' }, extensions: [], themes: [] };
defaults.settings.tabSleepMinutes = 3;
defaults.settings.extremeHibernation = false;
let store = defaults, mainWindow, shieldWindow, splashWindow, tabs = [], activeTabId = null, overlayOpen = false;
let hostServer, hostProcess, hostState = { status: 'offline', folder: '', localUrl: '', publicUrl: '' };
function readStore() { try { store = { ...defaults, ...JSON.parse(fs.readFileSync(STORE_FILE(), 'utf8')) }; } catch (_) { store = structuredClone(defaults); } }
function saveStore() { fs.writeFileSync(STORE_FILE(), JSON.stringify(store, null, 2)); }
function emitDownloads() { if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('downloads:state', store.downloads); }
function id() { return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`; }
function canNavigate(webContents, direction) { const history = webContents.navigationHistory; const modern = history && typeof history[`canGo${direction}`] === 'function'; return modern ? history[`canGo${direction}`]() : webContents[`canGo${direction}`](); }
function emitState() { syncVisibility(); const state = { tabs: tabs.map(tabSummary), activeTabId, blocked: store.settings.blocked, shieldEnabled: store.settings.shieldEnabled }; if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('tabs:state', state); if (shieldWindow && !shieldWindow.isDestroyed()) shieldWindow.webContents.send('tabs:state', state); }
function isThreat(url) { try { const p = new URL(url), h = p.hostname.toLowerCase(); if (['testsafebrowsing.appspot.com', 'malware.testing.google.test', 'phishing.test'].includes(h)) return 'Domaine présent dans la liste locale de menaces.'; if (h.includes('xn--')) return 'Nom de domaine internationalisé (Punycode) potentiellement trompeur.'; if (p.protocol === 'http:' && /(login|account|bank|secure|wallet|signin)/i.test(url)) return 'Page sensible servie sans chiffrement HTTPS.'; } catch (_) { return 'Adresse invalide.'; } return null; }
function warningPage(url, reason) { return 'data:text/html;charset=utf-8,' + encodeURIComponent(`<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#10131d;color:#eef2ff;font:16px system-ui;display:grid;place-items:center;height:100vh}main{max-width:580px;padding:42px;border:1px solid #f59e0b55;border-radius:20px;background:#171c2a}h1{color:#fbbf24}code{word-break:break-all;color:#b7c4dc}button{padding:11px 16px;border:0;border-radius:9px;background:#7dd3fc;color:#06202b;font-weight:700;cursor:pointer}</style><main><h1>Navigation bloquée par Azot Guard</h1><p>${reason}</p><code>${url}</code><p>Cette page peut essayer d’imiter un site fiable ou de récupérer vos données.</p><button onclick="history.back()">Retourner en sécurité</button></main>`); }
function installNavigation(tab) { const wc = tab.view.webContents; wc.on('did-fail-load', (_event, errorCode, _description, validatedUrl, isMainFrame) => { if (isMainFrame && errorCode === -106 && !String(validatedUrl).startsWith('data:')) { wc.loadURL(offlinePage(validatedUrl)); return; } if (isMainFrame && errorCode === -105 && /\.trycloudflare\.com(?:[/:]|$)/i.test(validatedUrl || '') && !tab.retryingTunnelDns) { tab.retryingTunnelDns = true; setTimeout(() => { if (!wc.isDestroyed()) wc.reload(); }, 1500); } }); wc.on('did-navigate', (_event, url) => { tab.url = url; if (url === HOME_URL) tab.title = 'Accueil'; emitState(); }); wc.on('page-title-updated', (_, title) => { tab.title = title || 'Nouvel onglet'; emitState(); }); wc.on('page-favicon-updated', (_, icons) => { tab.favicon = icons[0] || ''; emitState(); }); wc.on('did-start-loading', () => { tab.loading = true; emitState(); }); wc.on('did-stop-loading', () => { tab.loading = false; tab.url = wc.getURL(); if (!tab.isPrivate && tab.url !== HOME_URL && !tab.url.startsWith(offlineUrl) && !tab.url.startsWith('data:')) { store.history = [{ id: id(), title: tab.title, url: originalAddress(tab.url), favicon: tab.favicon, at: Date.now() }, ...store.history.filter(item => item.url !== tab.url)].slice(0, 500); saveStore(); } emitState(); }); wc.on('will-navigate', (event, url) => { const reason = store.settings.guardEnabled && isThreat(url); if (reason) { event.preventDefault(); wc.loadURL(warningPage(url, reason)); } }); wc.setWindowOpenHandler(({ url }) => { if (!store.settings.popupBlocker) { createTab(url, true, tab.isPrivate); return { action: 'deny' }; } if (tab.isPrivate) return { action: 'deny' }; let sourceDomain = ''; try { sourceDomain = new URL(wc.getURL()).hostname; } catch (_) {} const popup = { id: id(), url, sourceDomain, timestamp: Date.now() }; store.popupLog = [popup, ...store.popupLog].slice(0, 30); saveStore(); if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('shield:popups', store.popupLog); if (shieldWindow && !shieldWindow.isDestroyed()) shieldWindow.webContents.send('shield:popups', store.popupLog); return { action: 'deny' }; }); }
function searchUrl(query) { const engines = { DuckDuckGo: 'https://duckduckgo.com/?q=', Google: 'https://www.google.com/search?q=', 'Brave Search': 'https://search.brave.com/search?q=', Startpage: 'https://www.startpage.com/do/dsearch?query=' }; const custom = store.settings.customSearchUrl; const base = store.settings.searchEngine === 'Custom' && custom ? custom : (engines[store.settings.searchEngine] || engines.DuckDuckGo); return base.includes('%s') ? base.replace('%s', encodeURIComponent(query)) : `${base}${encodeURIComponent(query)}`; }
function toUrl(input) { const value = input.trim(); if (/^[a-z][a-z\d+.-]*:/i.test(value)) return value; if (/^[^\s]+\.[^\s]+/.test(value) && !value.includes(' ')) return `https://${value}`; return searchUrl(value); }
function currentTab() { return tabs.find(t => t.id === activeTabId); }
async function setupShield(ses = session.defaultSession) { ses.webRequest.onBeforeRequest((details, callback) => { let host = ''; try { host = new URL(details.url).hostname; } catch (_) { return callback({ cancel: false }); } const tab = tabs.find(item => item.view?.webContents.id === details.webContentsId); let site = ''; try { site = tab ? new URL(tab.url).hostname : ''; } catch (_) {} const disabled = !store.settings.shieldEnabled || store.settings.shieldMode === 'disabled' || (site && store.settings.siteShield[site] === false); const standard = /doubleclick|googlesyndication|google-analytics|facebook\.net|scorecardresearch|adsystem|analytics/i; const aggressive = /doubleclick|googlesyndication|google-analytics|facebook\.net|scorecardresearch|adsystem|analytics|telemetry|fingerprint|metrics|segment\.io|hotjar/i; const blocked = !disabled && (store.settings.shieldMode === 'aggressive' ? aggressive : standard).test(host); if (blocked) { store.settings.blocked++; if (tab) tab.blocked = (tab.blocked || 0) + 1; emitState(); } callback({ cancel: blocked }); }); ses.webRequest.onBeforeSendHeaders((details, callback) => { const tab = tabs.find(item => item.view?.webContents.id === details.webContentsId); try { applyStoreHeaders(details); if (!store.settings.thirdPartyCookies || !tab) return callback({ requestHeaders: details.requestHeaders }); const firstParty = new URL(tab.url).hostname; const requestHost = new URL(details.url).hostname; if (firstParty !== requestHost) delete details.requestHeaders.Cookie; } catch (_) {} callback({ requestHeaders: details.requestHeaders }); }); if (ses !== session.defaultSession) return; try { const { ElectronBlocker } = require('@ghostery/adblocker-electron'); const fetch = require('cross-fetch'); const blocker = await ElectronBlocker.fromPrebuiltAdsAndTracking(fetch); blocker.enableBlockingInSession(ses); } catch (e) { console.warn('Azot Shield fallback rules active:', e.message); } }
async function loadExtensions() { for (const ext of store.extensions.filter(x => x.enabled)) { try { const loaded = await session.defaultSession.loadExtension(ext.path); ext.id = loaded.id; } catch (_) { ext.enabled = false; } } saveStore(); }
const CHROME_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
function applyStoreHeaders(details) {
  const host = new URL(details.url).hostname;
  if (!['chromewebstore.google.com','chrome.google.com','clients2.google.com'].includes(host)) return;
  const headers = details.requestHeaders;
  headers['User-Agent'] = CHROME_UA;
  headers['sec-ch-ua'] = '"Google Chrome";v="131", "Chromium";v="131", "Not_A Brand";v="24"';
  headers['sec-ch-ua-mobile'] = '?0';
  headers['sec-ch-ua-platform'] = '"Windows"';
}
function createSplash() {
  if (splashWindow && !splashWindow.isDestroyed()) return;
  const splash = new BrowserWindow({ title: 'Azot', icon: iconPath, ...mainWindow.getBounds(), frame: false, parent: mainWindow,
    backgroundColor: '#050507', show: false, resizable: false, skipTaskbar: true,
    webPreferences: { backgroundThrottling: true, contextIsolation: true, sandbox: true, nodeIntegration: false } });
  splashWindow = splash;
  syncVisibility();
  splash.once('ready-to-show', () => { if (!splash.isDestroyed()) splash.showInactive(); });
  const finish = () => {
    if (!splash.isDestroyed()) splash.destroy();
  };
  const watchdog = setTimeout(finish, 2500);
  splash.once('closed', () => {
    clearTimeout(watchdog);
    splashWindow = null;
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.show();
      syncVisibility();
      if (typeof global.gc === 'function') {
        if (mainWindow.webContents.isLoadingMainFrame()) mainWindow.webContents.once('did-finish-load', global.gc);
        else global.gc();
      }
    }
  });
  splash.webContents.once('did-finish-load', () => {
    // The overlay's departure animation includes its start delay.
    splash.webContents.executeJavaScript(
      "Promise.all(document.querySelector('#splash-overlay').getAnimations().map(animation => animation.finished)).then(() => true)"
    ).then(finish, finish);
  });
  splash.loadFile(path.join(__dirname, '../renderer/splash.html')).catch(finish);
}
function downloadBuffer(url, redirects = 0) {
  return new Promise((resolve, reject) => https.get(url, { headers: { 'User-Agent': CHROME_UA } }, response => {
    if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location && redirects < 5) return resolve(downloadBuffer(new URL(response.headers.location, url).href, redirects + 1));
    if (response.statusCode === 204) return reject(new Error('Le Store ne propose aucun paquet compatible pour cet identifiant et cette version de Chromium.'));
    if (response.statusCode !== 200) return reject(new Error(`Chrome Web Store a répondu ${response.statusCode}.`));
    const chunks = []; response.on('data', chunk => chunks.push(chunk)); response.once('end', () => resolve(Buffer.concat(chunks))); response.once('error', reject);
  }).once('error', reject));
}
function extractZip(zipPath, destination) {
  return new Promise((resolve, reject) => {
    const child = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', `Expand-Archive -LiteralPath '${zipPath.replace(/'/g, "''")}' -DestinationPath '${destination.replace(/'/g, "''")}' -Force`], { windowsHide: true });
    child.once('error', reject); child.once('close', code => code === 0 ? resolve() : reject(new Error('Extraction CRX impossible.')));
  });
}
async function installChromeStoreExtension(extensionId) {
  if (!/^[a-p]{32}$/.test(extensionId)) throw new Error('Identifiant Chrome Web Store invalide.');
  const url = `https://clients2.google.com/service/update2/crx?response=redirect&prodversion=131.0&acceptformat=crx2,crx3&x=id%3D${extensionId}%26uc`;
  const crx = await downloadBuffer(url); let offset = 0;
  if (crx.subarray(0, 4).toString() === 'Cr24') { const version = crx.readUInt32LE(4); offset = version === 3 ? 12 + crx.readUInt32LE(8) : version === 2 ? 16 : 0; }
  const zipOffset = crx.indexOf(Buffer.from([0x50, 0x4b, 0x03, 0x04]), Math.max(0, offset));
  if (zipOffset < 0) throw new Error('Le Store a renvoyé un package CRX invalide.');
  const root = path.join(app.getPath('userData'), 'extensions'); const folder = path.join(root, extensionId); fs.mkdirSync(root, { recursive: true }); fs.rmSync(folder, { recursive: true, force: true }); fs.mkdirSync(folder);
  const zipPath = path.join(root, `${extensionId}.zip`); fs.writeFileSync(zipPath, crx.subarray(zipOffset));
  try { await extractZip(zipPath, folder); const loaded = await session.defaultSession.loadExtension(folder, { allowFileAccess: true }); store.extensions = store.extensions.filter(item => item.id !== extensionId && item.path !== folder); store.extensions.push({ id: loaded.id, path: folder, name: loaded.name, version: loaded.version, description: loaded.description || '', enabled: true, source: 'chrome-web-store' }); saveStore(); return store.extensions; }
  finally { try { fs.unlinkSync(zipPath); } catch (_) {} }
}
const STORE_BUTTON_SCRIPT = `(()=>{if(window.__azotStoreButton)return;window.__azotStoreButton=true;const sync=()=>{const id=location.pathname.match(/[a-p]{32}/)?.[0];let b=document.querySelector('#azot-store-install');if(!id){b?.remove();return}if(b?.dataset.extensionId===id)return;b?.remove();b=document.createElement('button');b.dataset.extensionId=id;b.id='azot-store-install';b.textContent='+ Installer dans Azot';b.style.cssText='position:fixed;bottom:24px;right:24px;z-index:2147483647;padding:12px 18px;border:1px solid #ffffff66;border-radius:12px;background:#101116;color:#f5f5f7;font:600 14px system-ui;box-shadow:0 14px 36px #0009;cursor:pointer';b.onclick=()=>{b.disabled=true;b.textContent='Installation…';location.href='azot-extension://install/'+id};document.documentElement.append(b)};sync();new MutationObserver(sync).observe(document.documentElement,{childList:true,subtree:true});setInterval(sync,800)})()`;
function injectStoreButton(webContents) { const url = webContents.getURL(); if (/^https:\/\/(chromewebstore\.google\.com|chrome\.google\.com\/webstore)/.test(url)) webContents.executeJavaScript(STORE_BUTTON_SCRIPT).catch(() => {}); }
function persistSession() { store.sessionTabs = tabs.filter(tab => !tab.isPrivate).map(tab => ({ url: originalAddress(tab.url), active: tab.id === activeTabId })).filter(tab => tab.url && tab.url !== HOME_URL && !tab.url.startsWith('data:')); saveStore(); }
function createShieldWindow() { if (shieldWindow && !shieldWindow.isDestroyed()) return shieldWindow; shieldWindow = new BrowserWindow({ title: 'Azot', width: 340, height: 440, frame: false, transparent: true, resizable: false, skipTaskbar: true, parent: mainWindow, show: false, icon: iconPath, backgroundColor: '#00000000', webPreferences: { backgroundThrottling: true, preload: path.join(__dirname, '../preload/shield.js'), contextIsolation: true, nodeIntegration: false, sandbox: true } }); shieldWindow.loadFile(path.join(__dirname, '../renderer/shield-popover.html')); shieldWindow.on('blur', () => shieldWindow?.hide()); shieldWindow.on('closed', () => { shieldWindow = null; }); shieldWindow.webContents.on('before-input-event', (_event, input) => { if (input.key === 'Escape') shieldWindow.hide(); }); return shieldWindow; }
function toggleShieldWindow(rect) { const window = createShieldWindow(); if (window.isVisible()) { window.hide(); return; } const bounds = mainWindow.getContentBounds(); const anchor = { x: bounds.x + Math.round(rect.left), y: bounds.y + Math.round(rect.bottom) + 8 }; const area = screen.getDisplayNearestPoint(anchor).workArea; const x = Math.max(area.x + 8, Math.min(anchor.x, area.x + area.width - 348)); const y = Math.max(area.y + 8, Math.min(anchor.y, area.y + area.height - 448)); window.setPosition(x, y); window.show(); window.focus(); emitState(); window.webContents.send('shield:popups', store.popupLog); }
function createMainWindow() { mainWindow = new BrowserWindow({ title: 'Azot', show: false, width: 1280, height: 820, minWidth: 720, minHeight: 500, frame: false, transparent: true, backgroundColor: '#00000000', icon: iconPath, titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'hidden', vibrancy: process.platform === 'darwin' ? 'under-window' : undefined, webPreferences: { backgroundThrottling: true, preload: path.join(__dirname, '../preload/index.js'), contextIsolation: true, nodeIntegration: false, sandbox: true } }); mainWindow.loadFile(path.join(__dirname, '../renderer/index.html')); mainWindow.on('resize', layout); mainWindow.on('close', () => {
    persistSession();
    for (const tab of tabs.splice(0)) tab.view?.webContents.close();
    activeTabId = null;
    clearPrivateSession();
  }); mainWindow.on('closed', () => { clearInterval(purgeTimer); mainWindow = null; }); const sessionTabs = store.settings.startup === 'restore' ? store.sessionTabs : []; if (sessionTabs?.length) { sessionTabs.forEach(tab => createTab(tab.url, Boolean(tab.active))); if (!activeTabId) showTab(tabs[0]); } else createTab(); configureHibernation(); }
// Vues recréables : un onglet en veille ne garde aucun renderer Chromium en mémoire.
let privateSession;
function getPrivateSession() {
  if (!privateSession) {
    privateSession = session.fromPartition('incognito-' + id(), { cache: false });
    setupShield(privateSession);
    privateSession.on('will-download', event => event.preventDefault());
  }
  return privateSession;
}
async function clearPrivateSession() {
  if (!privateSession || tabs.some(tab => tab.isPrivate)) return;
  const retired = privateSession;
  privateSession = null;
  await Promise.all([retired.clearStorageData(), retired.clearCache(), retired.closeAllConnections()]);
}
function makeView(tab) { const view = new WebContentsView({ webPreferences: { preload: path.join(__dirname, '../preload/tab-memory.js'), backgroundThrottling: true, session: tab.isPrivate ? getPrivateSession() : session.defaultSession, contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true } }); view.setBorderRadius?.(15); tab.view = view; tab.sleeping = false; view.setVisible(false); mainWindow.contentView.addChildView(view);
  view.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown' || !(input.control || input.meta)) return;
    if (input.shift && input.key.toLowerCase() === 'n') {
      event.preventDefault();
      if (!input.isAutoRepeat) createTab(undefined, true, true);
      return;
    }
    if (['l','h','j','t','T','w',',','E'].includes(input.key)) {
      event.preventDefault();
      mainWindow.webContents.focus();
      mainWindow.webContents.send('chrome:shortcut', input.key);
    }
  });
 installNavigation(tab); if (!tab.isPrivate) view.webContents.on('did-finish-load', () => { const url = view.webContents.getURL(); if (!/https:\/\/(chromewebstore\.google\.com|chrome\.google\.com\/webstore)/.test(url)) return; view.webContents.setUserAgent(CHROME_UA); view.webContents.executeJavaScript(`(() => { try { window.chrome = window.chrome || {}; window.chrome.runtime = window.chrome.runtime || { id: undefined }; window.chrome.webstorePrivate = window.chrome.webstorePrivate || {}; Object.defineProperty(navigator, 'userAgent', { get: () => ${JSON.stringify(CHROME_UA)}, configurable: true }); } catch (_) {} document.addEventListener('click', event => { const button = event.target.closest('button,[role="button"]'); if (!button || !/Ajouter à Chrome|Add to Chrome/i.test(button.textContent || '')) return; const id = location.href.match(/[a-p]{32}/)?.[0]; if (id) { event.preventDefault(); event.stopImmediatePropagation(); location.href = 'azot-extension://install/' + id; } }, true); })()`).catch(() => {}); }); view.webContents.loadURL(originalAddress(tab.url) || newTabPage()).catch(error => { if (![-106,-3].includes(error.errno)) console.warn(error.message); }); return view; }
function tabSummary(tab) { return { isPrivate: Boolean(tab.isPrivate), id: tab.id, title: tab.title, url: originalAddress(tab.url), favicon: tab.favicon, loading: tab.loading, blocked: tab.blocked || 0, sleeping: Boolean(tab.sleeping), canGoBack: tab.view ? canNavigate(tab.view.webContents, 'Back') : false, canGoForward: tab.view ? canNavigate(tab.view.webContents, 'Forward') : false }; }
function layout() {
  if (!mainWindow || !viewportBounds) return;
  for (const tab of tabs) tab.view?.setBounds(viewportBounds);
}
function syncVisibility() {
  for (const tab of tabs) {
    tab.view?.setVisible(Boolean(viewportBounds) && !splashWindow && !overlayOpen &&
      tab.id === activeTabId && tab.url !== HOME_URL);
  }
}
function showTab(tab) {
  if (!tab) return;
  const previous = currentTab();
  if (previous && previous !== tab) previous.view?.webContents.setBackgroundThrottling(true);
  activeTabId = tab.id;
  if (store.settings.extremeHibernation) sleepInactiveTabs(true);
  if (!tab.view && tab.url !== HOME_URL) makeView(tab);
  tab.lastActive = Date.now();
  layout();
  emitState();
}
function createTab(url = newTabPage(), activate = true, isPrivate = false) { const tab = { id: id(), isPrivate, title: 'Nouvel onglet', url, favicon: '', loading: false, blocked: 0, sleeping: false, lastActive: Date.now(), view: null }; tabs.push(tab); if (activate) showTab(tab); else emitState(); return tab; }
function sleepTab(tab) { if (!tab?.view || tab.id === activeTabId) return false; tab.url = tab.view.webContents.getURL() || tab.url; tab.title = tab.view.webContents.getTitle() || tab.title || 'Onglet en veille'; mainWindow.contentView.removeChildView(tab.view); tab.view.webContents.close({ waitForBeforeUnload: false }); tab.view = null; tab.loading = false; tab.sleeping = true; emitState(); return true; }
function sleepInactiveTabs(force = false) { const minutes = Number(store.settings.tabSleepMinutes); if (!force && (!minutes || minutes < 1)) return 0; const age = (minutes || 3) * 60 * 1000; let count = 0; for (const tab of tabs) if (tab.id !== activeTabId && tab.view && (force || Date.now() - (tab.lastActive || 0) >= age)) count += Number(sleepTab(tab)); return count; }
async function closeTab(tabId) { const index = tabs.findIndex(tab => tab.id === tabId); if (index < 0) return; const [tab] = tabs.splice(index, 1); if (!tab.isPrivate) { store.closedTabs.unshift({ title: tab.title, url: tab.url }); store.closedTabs = store.closedTabs.slice(0, 20); saveStore(); } if (tab.view) { mainWindow.contentView.removeChildView(tab.view); tab.view.webContents.close(); } const cleanup = tab.isPrivate && clearPrivateSession(); if (activeTabId === tabId) showTab(tabs[index] || tabs[index - 1] || createTab()); else emitState(); await cleanup; }
ipcMain.on('window:minimize', () => mainWindow.minimize()); ipcMain.on('window:maximize', () => mainWindow.isMaximized() ? mainWindow.unmaximize() : mainWindow.maximize()); ipcMain.on('window:close', () => mainWindow.close());
ipcMain.handle('shield:window-toggle', (_, rect) => toggleShieldWindow(rect));
ipcMain.handle('shield:window-hide', () => shieldWindow?.hide());
function findFreePort() { return new Promise(resolve => { const probe = net.createServer(); probe.listen(0, '127.0.0.1', () => { const port = probe.address().port; probe.close(() => resolve(port)); }); }); }
function hostMime(file) { return ({ '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8', '.woff2': 'font/woff2' })[path.extname(file).toLowerCase()] || 'application/octet-stream'; }
async function stopHost() { hostProcess?.kill(); hostProcess = null; await new Promise(resolve => hostServer ? hostServer.close(resolve) : resolve()); hostServer = null; hostState = { status: 'offline', folder: '', localUrl: '', publicUrl: '' }; return hostState; }
async function startHost(folder, mode = 'local') { await stopHost(); const port = await findFreePort(); const base = path.resolve(folder); hostServer = http.createServer((request, response) => { const requestPath = decodeURIComponent((request.url || '/').split('?')[0]); const target = path.resolve(base, requestPath === '/' ? 'index.html' : `.${requestPath}`); if (!target.startsWith(base + path.sep) && target !== path.join(base, 'index.html')) { response.writeHead(403); return response.end(); } fs.readFile(target, (error, data) => { if (error) { response.writeHead(error.code === 'ENOENT' ? 404 : 500); return response.end('Not found'); } response.writeHead(200, { 'Content-Type': hostMime(target) }); response.end(data); }); }); await new Promise(resolve => hostServer.listen(port, '127.0.0.1', resolve)); hostState = { status: 'local', folder: base, localUrl: `http://localhost:${port}`, publicUrl: '' }; if (mode === 'public') { const binary = path.join(app.getPath('userData'), 'cloudflared-windows-amd64.exe'); if (!fs.existsSync(binary)) throw new Error('cloudflared absent. Téléchargez cloudflared-windows-amd64.exe dans le dossier userData puis réessayez.'); hostProcess = spawn(binary, ['tunnel', '--url', hostState.localUrl], { windowsHide: true }); hostProcess.stdout.on('data', chunk => { const found = String(chunk).match(/https:\/\/[-\w.]+trycloudflare\.com/); if (found) { hostState.status = 'public'; hostState.publicUrl = found[0]; if (mainWindow) mainWindow.webContents.send('host:state', hostState); } }); } return hostState; }
function compareVersions(a, b) { const left = String(a).replace(/^v/, '').split('.').map(Number), right = String(b).replace(/^v/, '').split('.').map(Number); return left.findIndex((n, i) => n !== (right[i] || 0)) < 0 ? 0 : left.find((n, i) => n !== (right[i] || 0)) > right[left.findIndex((n, i) => n !== (right[i] || 0))] ? 1 : -1; }
function checkUpdates() { return new Promise(resolve => { const request = https.get('https://api.github.com/repos/CeBonVieuxAxel/Azot-Browser/releases/latest', { headers: { 'User-Agent': 'Azot-Browser' } }, response => { let body = ''; response.on('data', chunk => body += chunk); response.on('end', () => { try { const release = JSON.parse(body), newer = compareVersions(release.tag_name, app.getVersion()) > 0; resolve({ available: newer, version: release.tag_name, url: release.assets?.find(asset => /\.exe$/i.test(asset.name))?.browser_download_url || release.html_url }); } catch (_) { resolve({ available: false }); } }); }); request.on('error', () => resolve({ available: false })); request.setTimeout(5000, () => { request.destroy(); resolve({ available: false }); }); }); }
let windowsSample;
function privateWorkingSet(pids) {
  const key = pids.join(',');
  if (windowsSample?.key === key && Date.now() < windowsSample.expires) return windowsSample.result;
  const filter = pids.map(pid => 'IDProcess=' + pid).join(' OR ');
  const query = 'SELECT IDProcess,WorkingSetPrivate FROM Win32_PerfRawData_PerfProc_Process WHERE ' + filter;
  const command = "$ErrorActionPreference='Stop'; Get-CimInstance -Query '" + query +
    "' | ForEach-Object { Write-Output ([string]$_.IDProcess + ',' + [string]$_.WorkingSetPrivate) }";
  const sample = { key, expires: Infinity };
  sample.result = new Promise(resolve => {
    execFile(path.join(process.env.SystemRoot, 'System32/WindowsPowerShell/v1.0/powershell.exe'),
      ['-NoProfile', '-NonInteractive', '-Command', command], { windowsHide: true, timeout: 3500 },
      (error, stdout) => {
        const bytes = new Map();
        for (const line of stdout.trim().split(/\r?\n/)) {
          if (/^\d+,\d+$/.test(line)) {
            const [pid, size] = line.split(',').map(Number);
            bytes.set(pid, size);
          }
        }
        const complete = !error && pids.every(pid => bytes.has(pid));
        sample.expires = Date.now() + (error ? 10000 : 350);
        resolve(complete ? pids.reduce((sum, pid) => sum + bytes.get(pid), 0) / 1048576 : null);
      });
  });
  windowsSample = sample;
  return sample.result;
}
async function realMemoryUsage() {
  const metrics = new Map(app.getAppMetrics().map(metric => [metric.pid, metric.memory]));
  let mb, estimated = false;
  if (process.platform === 'win32') {
    const pids = [...new Set([process.pid, ...metrics.keys()])].sort((a,b) => a-b);
    mb = await privateWorkingSet(pids);
    if (mb === null) {
      // Electron reports private commit in KiB. Only use it as an explicit estimate.
      estimated = true;
      if (!metrics.get(process.pid)) {
        const info = await process.getProcessMemoryInfo();
        metrics.set(process.pid, { privateBytes: info.private });
      }
      mb = [...metrics.values()].reduce((sum, memory) => sum + (memory?.privateBytes ?? NaN), 0) / 1024;
    }
  } else {
    mb = [...metrics.values()].reduce((sum, memory) => sum + (memory?.workingSetSize ?? NaN), 0) / 1024;
  }
  return { ramMb: Number.isFinite(mb) ? Math.round(mb) : null, estimated, sleeping: tabs.filter(tab => tab.sleeping).length };
}
ipcMain.handle('get-real-memory-usage', realMemoryUsage);
ipcMain.handle('memory:get', realMemoryUsage);
ipcMain.handle('memory:release', async () => ({ released: sleepInactiveTabs(true), ...await realMemoryUsage() }));
ipcMain.handle('host:choose-folder', async () => { const result = await dialog.showOpenDialog(mainWindow, { title: 'Dossier du site Azot Host', properties: ['openDirectory'] }); return result.canceled ? '' : result.filePaths[0]; });
function downloadTunnelBinary(url, destination) { return new Promise((resolve, reject) => { https.get(url, response => { if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) return resolve(downloadTunnelBinary(response.headers.location, destination)); if (response.statusCode !== 200) return reject(new Error('Téléchargement cloudflared indisponible.')); const file = fs.createWriteStream(destination); response.pipe(file); file.on('finish', () => file.close(resolve)); }).on('error', reject); }); }
async function ensureCloudflared() { const binary = path.join(app.getPath('userData'), 'cloudflared-windows-amd64.exe'); if (!fs.existsSync(binary)) await downloadTunnelBinary('https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe', binary); return binary; }
ipcMain.handle('host:start', async (_, folder, mode) => { if (mode === 'public' && process.platform === 'win32') await ensureCloudflared(); return startHost(folder, mode); }); ipcMain.handle('host:stop', () => stopHost()); ipcMain.handle('host:open', (_, payload) => { const targetUrl = typeof payload === 'string' ? payload : payload?.url; if (!targetUrl) return { ok: false, url: '' }; createTab(targetUrl, true); return { ok: true, url: targetUrl }; }); ipcMain.handle('host:get', () => hostState);
function localIPv4() { for (const addresses of Object.values(os.networkInterfaces())) for (const address of addresses || []) if (address.family === 'IPv4' && !address.internal) return address.address; return ''; }
function emitHostState() { if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('host:state', hostState); }
function downloadTunnelBinary(url, destination, onProgress) { return new Promise((resolve, reject) => { https.get(url, response => { if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) return resolve(downloadTunnelBinary(response.headers.location, destination, onProgress)); if (response.statusCode !== 200) return reject(new Error('Téléchargement cloudflared indisponible.')); fs.mkdirSync(path.dirname(destination), { recursive: true }); const total = Number(response.headers['content-length'] || 0); let received = 0; const file = fs.createWriteStream(destination); response.on('data', chunk => { received += chunk.length; onProgress?.(total ? Math.round(received / total * 100) : 0); }); response.pipe(file); file.on('finish', () => file.close(resolve)); file.on('error', reject); }).on('error', reject); }); }
async function ensureCloudflared() { const bin = path.join(app.getPath('userData'), 'bin'); const binary = path.join(bin, 'cloudflared.exe'); if (!fs.existsSync(binary)) { hostState = { ...hostState, status: 'preparing', tunnelStatus: 'Préparation du tunnel sécurisé...', tunnelProgress: 0 }; emitHostState(); await downloadTunnelBinary('https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe', binary, progress => { hostState.tunnelProgress = progress; emitHostState(); }); } return binary; }
async function startHost(folder, mode = 'local') { if (!folder) throw new Error('Choisissez le dossier du site.'); await stopHost(); const port = await findFreePort(); const base = path.resolve(folder); hostServer = http.createServer((request, response) => { const requestPath = decodeURIComponent((request.url || '/').split('?')[0]); const target = path.resolve(base, requestPath === '/' ? 'index.html' : `.${requestPath}`); if (!target.startsWith(base + path.sep) && target !== path.join(base, 'index.html')) { response.writeHead(403); return response.end(); } fs.readFile(target, (error, data) => { if (error) { response.writeHead(error.code === 'ENOENT' ? 404 : 500); return response.end('Not found'); } response.writeHead(200, { 'Content-Type': hostMime(target) }); response.end(data); }); }); await new Promise((resolve, reject) => { hostServer.once('error', reject); hostServer.listen(port, '0.0.0.0', resolve); }); const lanIp = localIPv4(); hostState = { status: 'local', folder: base, port, localUrl: `http://localhost:${port}`, lanUrl: lanIp ? `http://${lanIp}:${port}` : '', publicUrl: '', tunnelStatus: 'En ligne · Local' }; emitHostState(); if (mode === 'public') { const binary = process.platform === 'win32' ? await ensureCloudflared() : 'cloudflared'; hostState = { ...hostState, status: 'preparing', tunnelStatus: 'Préparation du tunnel sécurisé...', tunnelProgress: 100 }; emitHostState(); hostProcess = spawn(binary, ['tunnel', '--url', `http://127.0.0.1:${port}`, '--no-autoupdate'], { windowsHide: true }); const listen = chunk => { const found = String(chunk).match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i); if (found) { hostState = { ...hostState, status: 'public', publicUrl: found[0], tunnelStatus: 'En ligne · Public' }; emitHostState(); } }; hostProcess.stdout.on('data', listen); hostProcess.stderr.on('data', listen); hostProcess.once('error', error => { hostState = { ...hostState, status: 'local', tunnelStatus: error.message }; emitHostState(); }); } return hostState; }
ipcMain.handle('host:firewall', (_, port) => new Promise(resolve => { if (process.platform !== 'win32') return resolve(false); const child = spawn('netsh', ['advfirewall', 'firewall', 'add', 'rule', 'name=Azot Host', 'dir=in', 'action=allow', 'protocol=TCP', `localport=${port}`], { windowsHide: true }); child.once('close', code => resolve(code === 0)); child.once('error', () => resolve(false)); }));
function localIPv4s() { const virtual = /wsl|vethernet|hyper-v|vmware|virtualbox|docker|loopback|default switch|bluetooth|tap/i; const physical = /wi-?fi|wireless|ethernet|lan/i; const priority = (name, ip) => { if (/^192\.168\.56\./.test(ip)) return 99; const preferred = physical.test(name) ? -10 : 0; if (/^192\.168\./.test(ip)) return preferred; if (/^10\./.test(ip)) return preferred + 10; if (/^172\.(1[6-9]|2\d|3[01])\./.test(ip)) return preferred + 20; return 99; }; const candidates = Object.entries(os.networkInterfaces()).flatMap(([name, list]) => virtual.test(name) ? [] : (list || []).filter(item => item.family === 'IPv4' && !item.internal).map(item => ({ name, ip: item.address, rank: priority(name, item.address), physical: physical.test(name) }))).filter(item => item.rank < 99); const activePhysical = candidates.filter(item => item.physical); return (activePhysical.length ? activePhysical : candidates).sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name)).map(item => item.ip); }
function ensureFirewallRule(port) { port ||= hostState.port; if (process.platform !== 'win32') return; const query = spawn('netsh', ['advfirewall', 'firewall', 'show', 'rule', 'name=Azot Host'], { windowsHide: true }); let output = ''; query.stdout.on('data', chunk => output += chunk); query.once('close', () => { if (!/Azot Host/i.test(output) || /No rules match/i.test(output)) { const argument = `advfirewall firewall add rule name="Azot Host" dir=in action=allow protocol=TCP localport=${port} profile=any`; spawn('powershell.exe', ['-NoProfile', '-WindowStyle', 'Hidden', '-Command', `Start-Process netsh -ArgumentList '${argument.replace(/'/g, "''")}' -Verb RunAs -WindowStyle Hidden`], { windowsHide: true }); } }); }
async function startHost(folder, mode = 'local') { if (!folder) throw new Error('Choisissez le dossier du site.'); await stopHost(); const port = await findFreePort(); const base = path.resolve(folder); hostServer = http.createServer((request, response) => { const requestPath = decodeURIComponent((request.url || '/').split('?')[0]); const target = path.resolve(base, requestPath === '/' ? 'index.html' : `.${requestPath}`); if (!target.startsWith(base + path.sep) && target !== path.join(base, 'index.html')) { response.writeHead(403); return response.end(); } fs.readFile(target, (error, data) => { if (error) { response.writeHead(error.code === 'ENOENT' ? 404 : 500); return response.end('Not found'); } response.writeHead(200, { 'Content-Type': hostMime(target) }); response.end(data); }); }); await new Promise((resolve, reject) => { hostServer.once('error', reject); hostServer.listen(port, '0.0.0.0', resolve); }); const ips = localIPv4s(); const lanUrls = ips.map(ip => `http://${ip}:${port}`); hostState = { status: 'local', folder: base, port, localUrl: `http://localhost:${port}`, lanUrl: lanUrls[0] || '', lanUrls, publicUrl: '', tunnelStatus: 'En ligne · Local' }; ensureFirewallRule(); emitHostState(); if (mode === 'public') { const binary = process.platform === 'win32' ? await ensureCloudflared() : 'cloudflared'; hostState = { ...hostState, status: 'preparing', tunnelStatus: 'Préparation du tunnel sécurisé...', tunnelProgress: 100 }; emitHostState(); hostProcess = spawn(binary, ['tunnel', '--url', `http://127.0.0.1:${port}`, '--no-autoupdate'], { windowsHide: true }); const listen = chunk => { const found = String(chunk).match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i); if (found) { hostState = { ...hostState, status: 'public', publicUrl: found[0], tunnelStatus: 'En ligne · Public' }; emitHostState(); } }; hostProcess.stdout.on('data', listen); hostProcess.stderr.on('data', listen); hostProcess.once('error', error => { hostState = { ...hostState, status: 'local', tunnelStatus: error.message }; emitHostState(); }); } return hostState; }
ipcMain.handle('updates:check', () => checkUpdates()); ipcMain.handle('updates:open', (_, url) => url && shell.openExternal(url));
ipcMain.handle('tabs:create-private', () => createTab(undefined, true, true).id);
ipcMain.handle('tabs:create', (_, url) => createTab(url ? toUrl(url) : undefined).id); ipcMain.handle('tabs:close', (_, tabId) => closeTab(tabId)); ipcMain.handle('tabs:select', (_, tabId) => { const tab = tabs.find(t => t.id === tabId); if (tab) showTab(tab); }); ipcMain.handle('tabs:move', (_, from, to) => { const i = tabs.findIndex(t => t.id === from); if (i >= 0) { const [tab] = tabs.splice(i, 1); tabs.splice(Math.max(0, Math.min(to, tabs.length)), 0, tab); emitState(); } }); ipcMain.handle('tabs:duplicate', (_, tabId) => { const tab = tabs.find(t => t.id === tabId); if (tab) createTab(tab.url, true, tab.isPrivate); }); ipcMain.handle('tabs:reopen', () => { const tab = store.closedTabs.shift(); if (tab) { saveStore(); createTab(tab.url); } });
ipcMain.handle('navigate', (_, action, value) => { const tab = currentTab();
  if (!tab) return;
  if (!tab.view) {
    if (action !== 'go') return;
    const url = toUrl(value);
    if (url === HOME_URL) return;
    tab.url = url;
    showTab(tab);
    return;
  }
  if (action === 'home') tab.view.webContents.loadURL(HOME_URL); if (action === 'go') tab.view.webContents.loadURL(toUrl(value)).catch(error => { if (![-106,-3].includes(error.errno)) console.warn(error.message); }); if (action === 'back' && canNavigate(tab.view.webContents, 'Back')) tab.view.webContents.goBack(); if (action === 'forward' && canNavigate(tab.view.webContents, 'Forward')) tab.view.webContents.goForward(); if (action === 'reload') { if (tab.url.startsWith(offlineUrl)) tab.view.webContents.loadURL(originalAddress(tab.url)); else tab.view.webContents.reload(); } });
ipcMain.handle('shield:toggle', (_, domain) => { if (domain) store.settings.siteShield[domain] = store.settings.siteShield[domain] === false; else store.settings.shieldEnabled = !store.settings.shieldEnabled; saveStore(); currentTab()?.view?.webContents.reload(); emitState(); return store.settings; });
ipcMain.handle('shield:get', () => ({ settings: store.settings, popups: store.popupLog, tab: currentTab() ? tabSummary(currentTab()) : null }));
ipcMain.handle('shield:save', (_, next) => { store.settings = { ...store.settings, ...next }; saveStore(); currentTab()?.view?.webContents.reload(); emitState(); return store.settings; });
ipcMain.handle('shield:clear-popups', () => { store.popupLog = []; saveStore(); return store.popupLog; });
ipcMain.handle('shield:open-popup', (_, popupId) => { const popup = store.popupLog.find(item => item.id === popupId); if (popup) createTab(popup.url, true); });
ipcMain.handle('shield:virustotal', (_, popupId) => { const popup = store.popupLog.find(item => item.id === popupId); if (!popup) return; const urlId = Buffer.from(popup.url).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); createTab(`https://www.virustotal.com/gui/url/${urlId}/detection`, true); });
ipcMain.handle('themes:get', () => store.themes); ipcMain.handle('themes:save', (_, themes) => { store.themes = themes; saveStore(); }); ipcMain.handle('extensions:get', () => store.extensions);
ipcMain.handle('history:get', () => store.history); ipcMain.handle('history:delete', (_, entryId) => { store.history = store.history.filter(item => item.id !== entryId); saveStore(); return store.history; }); ipcMain.handle('history:clear', (_, range = 'all') => { const cutoff = range === '7h' ? Date.now() - 7 * 3600 * 1000 : range === '24h' ? Date.now() - 24 * 3600 * 1000 : 0; store.history = cutoff ? store.history.filter(item => item.at < cutoff) : []; saveStore(); return store.history; });
let purgeTimer;
let purging = false;
function configureHibernation() {
  clearInterval(purgeTimer);
  if (!store.settings.extremeHibernation || !mainWindow) return;
  purgeTimer = setInterval(purgeHibernationMemory, 15000);
  void purgeHibernationMemory();
}
async function purgeHibernationMemory() {
  if (purging || !mainWindow || !store.settings.extremeHibernation) return;
  purging = true;
  try {
    const sessions = new Set([session.defaultSession]);
    if (privateSession) sessions.add(privateSession);
    const results = await Promise.allSettled([...sessions].flatMap(ses => [
      ses.clearCache(), ses.clearCodeCaches({}), ses.clearHostResolverCache()
    ]));
    for (const result of results) if (result.status === 'rejected') console.warn('Hibernation :', result.reason);
    if (!store.settings.extremeHibernation || !mainWindow || mainWindow.isDestroyed()) return;
    currentTab()?.view?.webContents.send('memory:trim-tab');
    // The main Node isolate can already exist when Chromium reads js-flags.
    if (typeof global.gc !== 'function') {
      require('node:v8').setFlagsFromString('--expose-gc');
      global.gc = require('node:vm').runInNewContext('gc');
    }
    global.gc();
    windowsSample = undefined;
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('memory:refresh');
  } finally {
    purging = false;
  }
}
ipcMain.handle('settings:get', () => store.settings); ipcMain.handle('settings:save', async (_, settings) => {
  const activating = settings.extremeHibernation === true && !store.settings.extremeHibernation;
  store.settings = { ...store.settings, ...settings };
  saveStore();
  if (activating) sleepInactiveTabs(true);
  mainWindow.webContents.send('settings:changed', store.settings);
  layout();
  if (activating || settings.extremeHibernation === false) configureHibernation();
  return store.settings;
}); ipcMain.handle('data:clear', async () => { store.history = []; await session.defaultSession.clearStorageData({ storages: ['cookies', 'localstorage', 'indexdb', 'serviceworkers', 'cachestorage'] }); await session.defaultSession.clearCache(); saveStore(); return true; });
ipcMain.handle('downloads:get', () => store.downloads);
ipcMain.handle('downloads:open', (_, downloadId) => { const item = store.downloads.find(entry => entry.id === downloadId); return item?.path ? shell.openPath(item.path) : ''; });
ipcMain.handle('downloads:show', (_, downloadId) => { const item = store.downloads.find(entry => entry.id === downloadId); if (item?.path) shell.showItemInFolder(item.path); });
ipcMain.handle('downloads:clear', () => { store.downloads = []; saveStore(); emitDownloads(); return []; });
ipcMain.handle('downloads:delete', (_, downloadId) => { store.downloads = store.downloads.filter(entry => entry.id !== downloadId); saveStore(); emitDownloads(); return store.downloads; });
ipcMain.handle('downloads:choose-folder', async () => { const result = await dialog.showOpenDialog(mainWindow, { title: 'Dossier de téléchargement Azot', properties: ['openDirectory', 'createDirectory'] }); if (!result.canceled) { store.settings.downloadPath = result.filePaths[0]; saveStore(); } return store.settings.downloadPath; });
ipcMain.handle('layout:viewport', (event, bounds) => {
  if (event.sender !== mainWindow?.webContents || !['x','y','width','height'].every(key => Number.isSafeInteger(bounds?.[key]) && bounds[key] >= 0)) return;
  viewportBounds = bounds;
  layout();
  syncVisibility();
});
ipcMain.handle('tabs:get', () => ({ tabs: tabs.map(tabSummary), activeTabId,
  blocked: store.settings.blocked, shieldEnabled: store.settings.shieldEnabled }));
ipcMain.handle('splash:show', createSplash);
ipcMain.handle('overlay:set', (_, open) => { overlayOpen = Boolean(open); syncVisibility(); });
ipcMain.handle('extensions:add', async () => { const result = await dialog.showOpenDialog(mainWindow, { title: 'Choisir le dossier de l’extension', properties: ['openDirectory'] }); if (result.canceled) return store.extensions; if (!fs.existsSync(path.join(result.filePaths[0], 'manifest.json'))) throw new Error('Aucun manifest.json dans ce dossier.'); try { const loaded = await session.defaultSession.loadExtension(result.filePaths[0]); store.extensions.push({ id: loaded.id, path: result.filePaths[0], name: loaded.name, version: loaded.version, description: loaded.description || '', enabled: true }); saveStore(); } catch (e) { throw new Error(`Extension invalide : ${e.message}`); } return store.extensions; }); ipcMain.handle('extensions:install-store', (_, extensionId) => installChromeStoreExtension(extensionId)); ipcMain.handle('extensions:toggle', async (_, extensionId) => { const ext = store.extensions.find(x => x.id === extensionId); if (!ext) return store.extensions; if (ext.enabled) { session.defaultSession.removeExtension(ext.id); ext.enabled = false; } else { const loaded = await session.defaultSession.loadExtension(ext.path); ext.id = loaded.id; ext.name = loaded.name; ext.version = loaded.version; ext.description = loaded.description || ext.description || ''; ext.enabled = true; } saveStore(); return store.extensions; });
ipcMain.handle('extensions:remove', (_, extensionId) => { const ext = store.extensions.find(x => x.id === extensionId); if (ext?.enabled) session.defaultSession.removeExtension(ext.id); store.extensions = store.extensions.filter(x => x.id !== extensionId); saveStore(); return store.extensions; });
function setupDownloads() {
  session.defaultSession.on('will-download', (_event, item, webContents) => {
    if (store.settings.downloadPath) item.setSavePath(path.join(store.settings.downloadPath, item.getFilename()));
    let domain = '';
    try { domain = new URL(item.getURL() || webContents.getURL()).hostname; } catch (_) {}
    const entry = { id: id(), name: item.getFilename(), size: item.getTotalBytes(), received: 0, domain, at: Date.now(), status: 'downloading', path: item.getSavePath() };
    store.downloads.unshift(entry); store.downloads = store.downloads.slice(0, 200); saveStore(); emitDownloads();
    item.on('updated', (_e, state) => { entry.received = item.getReceivedBytes(); entry.size = item.getTotalBytes() || entry.size; entry.status = state === 'interrupted' ? 'interrupted' : 'downloading'; entry.path = item.getSavePath(); saveStore(); emitDownloads(); });
    item.once('done', (_e, state) => { entry.received = item.getReceivedBytes(); entry.size = item.getTotalBytes() || entry.size; entry.status = state === 'completed' ? 'completed' : state; entry.path = item.getSavePath(); saveStore(); emitDownloads(); });
  });
}
// Azot Host: l'intention du renderer et le cycle de vie du tunnel restent séparés.
function emitHostStatus() {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('azot-host:status', hostState);
}

function hostStaticServer(base) {
  return http.createServer((request, response) => {
    const requestPath = decodeURIComponent((request.url || '/').split('?')[0]);
    const target = path.resolve(base, requestPath === '/' ? 'index.html' : `.${requestPath}`);
    if (!target.startsWith(base + path.sep) && target !== path.join(base, 'index.html')) {
      response.writeHead(403); return response.end();
    }
    fs.readFile(target, (error, data) => {
      if (error) { response.writeHead(error.code === 'ENOENT' ? 404 : 500); return response.end('Not found'); }
      response.writeHead(200, { 'Content-Type': hostMime(target) }); response.end(data);
    });
  });
}

async function stopHost() {
  if (hostProcess) { hostProcess.kill(); hostProcess = null; }
  if (hostServer) await new Promise(resolve => hostServer.close(() => resolve()));
  hostServer = null;
  hostState = { status: 'offline', folder: '', localUrl: '', lanUrl: '', lanUrls: [], publicUrl: '', tunnelState: 'idle', tunnelStatus: 'Hors ligne' };
  emitHostState(); emitHostStatus();
  return hostState;
}

async function waitForTunnelDns(publicUrl) {
  const hostname = new URL(publicUrl).hostname;
  let lastError;
  for (let attempt = 0; attempt < 4; attempt++) {
    try { await dns.promises.lookup(hostname); return true; }
    catch (error) { lastError = error; if (attempt < 3) await new Promise(resolve => setTimeout(resolve, 500)); }
  }
  console.warn(`Azot Host: DNS du tunnel non confirmé pour ${hostname}: ${lastError?.code || lastError?.message}`);
  return false;
}

async function startPublicTunnel() {
  if (!hostServer || !hostState.port) throw new Error('Le serveur local doit être démarré avant le tunnel public.');
  if (hostProcess) hostProcess.kill();
  hostProcess = null;
  hostState = { ...hostState, status: 'preparing', publicUrl: '', tunnelState: 'starting', tunnelStatus: 'Connexion du tunnel public en cours...' };
  emitHostState(); emitHostStatus();
  try {
    const binary = process.platform === 'win32' ? await ensureCloudflared() : 'cloudflared';
    // Le téléchargement peut mettre à jour hostState : on réaffirme l'état de connexion à son terme.
    hostState = { ...hostState, status: 'preparing', tunnelState: 'starting', tunnelStatus: 'Connexion du tunnel public en cours...' };
    emitHostState(); emitHostStatus();
    const child = spawn(binary, ['tunnel', '--url', `http://127.0.0.1:${hostState.port}`, '--no-autoupdate'], { windowsHide: true });
    hostProcess = child;
    let output = '', resolvingPublic = false;
    const inspect = async chunk => {
      output = `${output}${String(chunk)}`.slice(-8000);
      const found = output.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i);
      if (!found || hostProcess !== child || resolvingPublic) return;
      resolvingPublic = true;
      await waitForTunnelDns(found[0]);
      if (hostProcess !== child) return;
      hostState = { ...hostState, status: 'public', publicUrl: found[0], tunnelState: 'connected', tunnelStatus: 'En ligne · Public' };
      emitHostState(); emitHostStatus();
    };
    child.stdout.on('data', inspect);
    child.stderr.on('data', inspect);
    child.once('error', error => {
      if (hostProcess !== child) return;
      hostProcess = null;
      hostState = { ...hostState, status: 'local', tunnelState: 'error', tunnelStatus: error.message };
      emitHostState(); emitHostStatus();
    });
    child.once('close', code => {
      if (hostProcess !== child || hostState.tunnelState === 'connected') return;
      hostProcess = null;
      hostState = { ...hostState, status: 'local', tunnelState: 'error', tunnelStatus: `Tunnel cloudflared arrêté (code ${code ?? 'inconnu'}).` };
      emitHostState(); emitHostStatus();
    });
    return hostState;
  } catch (error) {
    hostState = { ...hostState, status: 'local', tunnelState: 'error', tunnelStatus: error.message };
    emitHostState(); emitHostStatus();
    throw error;
  }
}

async function startHost(folder, mode = 'local') {
  if (!folder) throw new Error('Choisissez le dossier du site.');
  await stopHost();
  const port = await findFreePort();
  const base = path.resolve(folder);
  hostServer = hostStaticServer(base);
  await new Promise((resolve, reject) => { hostServer.once('error', reject); hostServer.listen(port, '0.0.0.0', resolve); });
  const lanUrls = localIPv4s().map(ip => `http://${ip}:${port}`);
  hostState = { status: 'local', folder: base, port, localUrl: `http://localhost:${port}`, lanUrl: lanUrls[0] || '', lanUrls, publicUrl: '', tunnelState: 'idle', tunnelStatus: 'En ligne · Local' };
  ensureFirewallRule(port); emitHostState(); emitHostStatus();
  return mode === 'public' || mode === 'online' ? startPublicTunnel() : hostState;
}

// Pages internes isolées : aucun script de ces pages n'a accès au preload Azot.
const newTabPage = () => HOME_URL;
const offlineUrl = require('node:url').pathToFileURL(path.join(__dirname, '../renderer/offline.html')).href;
function offlinePage(url) {
  const parameters = new URLSearchParams({ url, theme: store.settings.interfaceTheme || 'obsidian' });
  return offlineUrl + '#' + parameters;
}
function originalAddress(url) {
  if (!url?.startsWith(offlineUrl + '#')) return url;
  return new URLSearchParams(url.slice(offlineUrl.length + 1)).get('url') || url;
}
ipcMain.handle('host:start-online', async (_, folder) => {
  if (!hostServer) return startHost(folder, 'online');
  return startPublicTunnel();
});

app.on('web-contents-created', (_event, contents) => {
  if (contents.session === privateSession) return;
  const inject = () => injectStoreButton(contents);
  for (const name of ['did-finish-load','did-navigate','did-navigate-in-page']) contents.on(name,inject);
  contents.on('will-navigate', async (event, url) => {
    const match = /^azot-extension:\/\/install\/([a-p]{32})$/.exec(url);
    if (!match) return;
    event.preventDefault();
    const page = new URL(contents.getURL());
    if (!['https://chromewebstore.google.com','https://chrome.google.com'].includes(page.origin) ||
        !page.pathname.split('/').includes(match[1])) return;
    let message;
    try {
      await installChromeStoreExtension(match[1]);
      message = 'Installée ✓';
    } catch (error) { message = 'Erreur : ' + error.message; }
    if (!contents.isDestroyed() && contents.getURL() === page.href) {
      contents.executeJavaScript(`(() => { const b=document.querySelector('#azot-store-install');
        if (b) { b.textContent=${JSON.stringify(message)}; b.disabled=${message === 'Installée ✓'}; } })()`).catch(() => {});
    }
  });
});
app.whenReady().then(async () => { readStore();  createMainWindow(); createSplash(); setupShield(); setupDownloads(); await loadExtensions(); setInterval(() => sleepInactiveTabs(), 30000); checkUpdates().then(update => { if (update.available && mainWindow) mainWindow.webContents.send('updates:available', update); }); app.on('activate', () => { if (!mainWindow) { viewportBounds = null; overlayOpen = false; createMainWindow(); createSplash(); } }); }); app.on('before-quit', () => { hostProcess?.kill(); splashWindow?.destroy(); }); app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });

};
