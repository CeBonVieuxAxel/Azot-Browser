const ramHistory = [];
function drawRamChart() {
      const ramCanvas = document.getElementById('ram-chart');
      if (!ramCanvas) return;
      const ramCtx = ramCanvas.getContext('2d');
      const dpr = window.devicePixelRatio || 1;
      const rect = ramCanvas.getBoundingClientRect();
      if (rect.width > 0 && ramCanvas.width !== Math.round(rect.width * dpr)) {
        ramCanvas.width = Math.round(rect.width * dpr);
        ramCanvas.height = Math.round(rect.height * dpr);
      }
      const w = ramCanvas.width;
      const h = ramCanvas.height;
      if (!w || !h) {
        
        return;
      }

      ramCtx.clearRect(0, 0, w, h);
      const okColor = getComputedStyle(document.documentElement).getPropertyValue('--badge-ok').trim() || '#10b981';
      const borderColor = getComputedStyle(document.documentElement).getPropertyValue('--border').trim() || '#22222c';

      ramCtx.strokeStyle = borderColor;
      ramCtx.lineWidth = 1;
      [0.25, 0.5, 0.75].forEach(r => {
        const gy = Math.round(h * r) + 0.5;
        ramCtx.beginPath();
        ramCtx.moveTo(0, gy);
        ramCtx.lineTo(w, gy);
        ramCtx.stroke();
        const gx = Math.round(w * r) + 0.5;
        ramCtx.beginPath();
        ramCtx.moveTo(gx, 0);
        ramCtx.lineTo(gx, h);
        ramCtx.stroke();
      });

      const low = Math.min(...ramHistory);
      const high = Math.max(...ramHistory);
      const margin = Math.max(4, (high - low) * 0.12);
      const minVal = Math.max(0, Math.floor((low - margin) / 5) * 5);
      const maxVal = Math.ceil((high + margin) / 5) * 5;
      ramCanvas.title = minVal + '–' + maxVal + ' Mo';
      const padY = 4 * dpr;
      const stepX = w / Math.max(1, ramHistory.length - 1);
      const pts = ramHistory.map((v, i) => {
        const norm = Math.max(0, Math.min(1, (v - minVal) / (maxVal - minVal)));
        return { x: i * stepX, y: h - padY - norm * (h - padY * 2) };
      });

      const grad = ramCtx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, okColor + '55');
      grad.addColorStop(1, okColor + '00');

      ramCtx.beginPath();
      ramCtx.moveTo(pts[0].x, h);
      ramCtx.lineTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        const xc = (pts[i - 1].x + pts[i].x) / 2;
        const yc = (pts[i - 1].y + pts[i].y) / 2;
        ramCtx.quadraticCurveTo(pts[i - 1].x, pts[i - 1].y, xc, yc);
      }
      const last = pts[pts.length - 1];
      ramCtx.lineTo(last.x, last.y);
      ramCtx.lineTo(last.x, h);
      ramCtx.closePath();
      ramCtx.fillStyle = grad;
      ramCtx.fill();

      ramCtx.beginPath();
      ramCtx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        const xc = (pts[i - 1].x + pts[i].x) / 2;
        const yc = (pts[i - 1].y + pts[i].y) / 2;
        ramCtx.quadraticCurveTo(pts[i - 1].x, pts[i - 1].y, xc, yc);
      }
      ramCtx.lineTo(last.x, last.y);
      ramCtx.strokeStyle = okColor;
      ramCtx.lineWidth = 1.8 * dpr;
      ramCtx.stroke();

      ramCtx.beginPath();
      ramCtx.arc(last.x - 2 * dpr, last.y, 2.6 * dpr, 0, Math.PI * 2);
      ramCtx.fillStyle = okColor;
      ramCtx.fill();

      
    }


const shell = $('#app-shell');
const nav = $('#nav-chrome');
const frame = $('#viewport-frame');
const themeNames = ['obsidian','paper','cobalt','rose','emerald','amber','oled'];
function applyPreferences(next) {
  const enabled = Boolean(next.extremeHibernation);
  preferences = next;
  $('#hibernate').setAttribute('aria-pressed', String(enabled));
  $('#hibernate small').hidden = !enabled;
  if ($('#hibernate-setting')) $('#hibernate-setting').checked = enabled;
  const period = enabled ? 5000 : 1500;
  if (period !== memoryPeriod) {
    clearInterval(memoryTimer);
    memoryPeriod = period;
    memoryTimer = setInterval(sampleMemory, period);
    sampleMemory();
  }
  const legacy = localStorage.getItem('azot-theme');
  document.documentElement.dataset.theme = next.interfaceTheme || ({light:'paper',oled:'oled'})[legacy] || 'obsidian';
  const root = document.documentElement;
  for (const key of ['bg','surface','border']) {
    root.style.removeProperty('--'+key);
    if (/^#[0-9a-f]{6}$/i.test(next.customColors?.[key])) root.style.setProperty('--'+key,next.customColors[key]);
  }
  for (const [css,key] of Object.entries({'--bg-shell':'bg','--bg-viewport':'bg','--bg-surface':'surface','--bg-sidebar':'surface'})) {
    if (/^#[0-9a-f]{6}$/i.test(next.customColors?.[key])) root.style.setProperty(css,'var(--'+key+')');
    else root.style.removeProperty(css);
  }
  root.style.removeProperty('--accent');
  if (/^#[\da-f]{6}$/i.test(next.customAccent)) root.style.setProperty('--accent',next.customAccent);
  const colors=getComputedStyle(root);
  api.vault.colors(Object.fromEntries(['--surface','--ink','--accent','--border','--card'].map(name=>
    [name,colors.getPropertyValue(name==='--card'?'--bg-surface-hover':name).trim()])));
  if ($('#azotTheme')) $('#azotTheme').value = root.dataset.theme;
  if ($('#navLayout')) $('#navLayout').value = next.navigationLayout || 'vertical';
  const horizontal = next.navigationLayout === 'horizontal';
  shell.classList.toggle('layout-horizontal',horizontal);
  shell.classList.toggle('layout-vertical',!horizontal);
  document.body.classList.toggle('layout-horizontal',horizontal);
  document.body.classList.toggle('layout-vertical',!horizontal);
  shell.classList.toggle('right',!horizontal && next.sidebarPosition === 'right');
  shell.classList.toggle('auto',next.sidebarPinned === false);
  if (next.sidebarPinned !== false) shell.classList.remove('folded');
  else if (!nav.matches(':hover') && !nav.contains(document.activeElement)) shell.classList.add('folded');
  $('#pin').setAttribute('aria-pressed',String(next.sidebarPinned !== false));
  $('#layout-icon').style.transform = horizontal ? 'rotate(90deg)' : '';
  $('#active-engine-badge').textContent = next.searchEngine || 'DuckDuckGo';
  $('#view-home .grid').hidden = next.shortcuts === false;
  $('#guard').setAttribute('aria-pressed',String(next.guardEnabled));
  document.documentElement.style.setProperty('--glass-opacity',next.glassOpacity ?? .72);
  window.AzotSound.set({enabled:next.uiSounds,volume:next.soundVolume});
  refreshHome();
  requestAnimationFrame(syncBounds);
}
let hideTimer;
function revealBar() { clearTimeout(hideTimer); shell.classList.remove('folded'); }
function hideBar() {
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => {
    if (shell.classList.contains('auto') && !nav.matches(':hover') && !$('#omnibox-input').matches(':focus')) shell.classList.add('folded');
  },240);
}
$('#edge').onpointerenter = revealBar;
nav.onpointerenter = revealBar;
nav.onpointerleave = hideBar;
nav.onfocusout = hideBar;
window.setNavigationLayout = async function setNavigationLayout(mode, persist = true) {
  const nextMode = mode === 'horizontal' ? 'horizontal' : 'vertical';
  const horizontal = nextMode === 'horizontal';
  shell.classList.toggle('layout-horizontal', horizontal);
  shell.classList.toggle('layout-vertical', !horizontal);
  document.body.classList.toggle('layout-horizontal', horizontal);
  document.body.classList.toggle('layout-vertical', !horizontal);
  preferences = {...preferences, navigationLayout: nextMode};
  if ($('#navLayout')) $('#navLayout').value = nextMode;
  $('#layout-icon').style.transform = horizontal ? 'rotate(90deg)' : '';
  requestAnimationFrame(syncBounds);
  if (persist) await api.settings.save({navigationLayout: nextMode});
};
$('#layoutToggle').onclick = () => window.setNavigationLayout(shell.classList.contains('layout-horizontal')?'vertical':'horizontal');
document.addEventListener('change', event => {
  if (event.target?.id === 'navLayout') {
    event.stopImmediatePropagation();
    void window.setNavigationLayout(event.target.value);
  }
}, true);
$('#pin').onclick = () => api.settings.save({sidebarPinned:preferences.sidebarPinned === false});
$('#replaySplash').onclick = api.layout.replay;
function workspaceLabel(name){return name.charAt(0).toUpperCase()+name.slice(1);}
async function refreshWorkspaces(){
  const select=$('#workspace-select');
  if(!select)return;
  const info=await api.workspaces.get();
  select.replaceChildren(...info.names.map(name=>new Option(workspaceLabel(name),name)));
  select.add(new Option('＋ Créer un espace…','__create__'));
  select.value=info.active;
}
$('#workspace-select').onchange=async event=>{
  if(event.target.value==='__create__'){
    const name=prompt('Nom du nouvel espace');
    if(name)await api.workspaces.create(name);
  }else await api.workspaces.switch(event.target.value);
  refreshWorkspaces();
};
refreshWorkspaces();
window.__azotPipState=null;
api.media.onState(next=>{window.__azotPipState=next;const tab=state.tabs.find(item=>item.id===state.activeTabId);$('#pip').hidden=!(next.available&&next.tabId===tab?.id);});
$('#pip').onclick=()=>api.media.pip();
function showChromeToast(message){
  let toast=$('#chrome-toast');
  if(!toast){toast=document.createElement('output');toast.id='chrome-toast';toast.style.cssText='position:fixed;left:50%;bottom:22px;z-index:20;transform:translateX(-50%);padding:9px 14px;border:1px solid var(--border);border-radius:999px;background:var(--bg-surface);color:var(--ink);box-shadow:0 12px 30px #0005;font-size:12px;';document.body.append(toast);}
  toast.textContent=message;toast.hidden=false;clearTimeout(showChromeToast.timer);showChromeToast.timer=setTimeout(()=>toast.hidden=true,2400);
}
api.windowControls.onToast(showChromeToast);
api.google.onRelay(({authUrl:url,url:legacyUrl,returnUrl,tabId})=>{
  url=url||legacyUrl;
  document.querySelector('#google-relay-banner')?.remove();
  const card=document.createElement('aside');card.id='google-relay-banner';card.style.cssText='position:fixed;top:18px;left:50%;z-index:25;transform:translateX(-50%);display:flex;flex-direction:column;gap:10px;width:min(460px,calc(100vw - 36px));padding:18px;border:1px solid var(--border);border-radius:16px;background:var(--card,var(--surface,var(--bg-surface)));color:var(--ink);box-shadow:0 16px 42px #0007;font-size:12px;';
  const title=document.createElement('strong');title.textContent='Connexion en cours dans la fenêtre sécurisée Edge / Chrome…';title.style.color='var(--accent)';
  const text=document.createElement('span');text.textContent='Terminez la connexion dans la fenêtre dédiée, puis revenez dans cet onglet Azot.';
  const actions=document.createElement('div');actions.style.cssText='display:flex;flex-wrap:wrap;gap:8px;';
  const open=document.createElement('button');open.className='azot-btn';open.textContent='Rouvrir la page de connexion';
  const back=document.createElement('button');back.className='azot-btn';back.textContent='Revenir à la page précédente';
  const close=document.createElement('button');close.className='azot-btn';close.textContent='Fermer';
  back.hidden=true;
  open.onclick=async()=>{try{await api.google.openSystem(url,tabId);showChromeToast('Page de connexion rouverte dans la fenêtre sécurisée');}catch(error){showChromeToast(error.message||'Ouverture impossible');}};
  back.onclick=async()=>{try{await api.google.goBack(tabId);card.remove();}catch(error){showChromeToast(error.message||'Retour impossible');}};
  close.onclick=()=>card.remove();
  actions.append(open,back,close);card.append(title,text,actions);document.body.append(card);
  window.__googleRelayBackButtons=window.__googleRelayBackButtons||new Map();
  window.__googleRelayBackButtons.set(tabId,{back,title,text,card});
});
api.google.onPopupClosed(({tabId})=>{
  const relay=window.__googleRelayBackButtons?.get(tabId);
  if(!relay)return;
  relay.title.textContent='Fenêtre de connexion fermée';
  relay.text.textContent='Si la connexion est terminée, revenez à la page d’origine.';
  relay.back.hidden=false;
  showChromeToast('La fenêtre de connexion a été fermée');
});
api.vaultSuggestions.onSave(suggestion=>{
  document.querySelector('#vault-save-banner')?.remove();
  const banner=document.createElement('aside');banner.id='vault-save-banner';banner.style.cssText='position:fixed;right:18px;bottom:18px;z-index:19;display:flex;align-items:center;gap:12px;padding:12px 14px;border:1px solid var(--border);border-radius:14px;background:var(--bg-surface);color:var(--ink);box-shadow:0 16px 38px #0006;font-size:12px;';
  const text=document.createElement('span');text.textContent='Enregistrer ce mot de passe dans Azot Vault ?';
  const save=document.createElement('button');save.className='azot-btn';save.textContent='Enregistrer';
  const ignore=document.createElement('button');ignore.className='azot-btn';ignore.textContent='Ignorer';
  ignore.onclick=()=>banner.remove();
  save.onclick=async()=>{save.disabled=true;try{await api.vaultSuggestions.save(suggestion);banner.remove();showChromeToast('Mot de passe enregistré dans Azot Vault');}catch(error){save.disabled=false;showChromeToast(error.message||'Déverrouillez Azot Vault pour enregistrer');}};
  banner.append(text,save,ignore);document.body.append(banner);
});
window.addEventListener('keydown',event=>{if((event.ctrlKey||event.metaKey)&&event.shiftKey&&event.key.toLowerCase()==='s'){event.preventDefault();api.capture();}},true);
function syncBounds() {
  const rect = frame.getBoundingClientRect();
  api.layout.viewport({x:Math.round(rect.left)+1,y:Math.round(rect.top)+1,width:Math.max(0,Math.round(rect.width)-2),height:Math.max(0,Math.round(rect.height)-2)});
  positionPill();
}
new ResizeObserver(syncBounds).observe(frame);
new ResizeObserver(positionPill).observe($('#tabs-container'));
let memoryPeriod, memoryTimer, memoryRequest = 0;
async function sampleMemory() {
  const request = ++memoryRequest;
  const {ramMb,sleeping,estimated} = await api.memory.get();
  if (request !== memoryRequest) return;
  $('#sleep-count').textContent = sleeping ? sleeping+' en veille' : '';
  const value = $('#ram-value');
  value.title = estimated ? 'Estimation selon la mémoire privée engagée' : '';
  value.textContent = ramMb === null ? '—' : (estimated ? '≈ ' : '') + ramMb;
  if (ramMb === null) return;
  ramHistory.push(ramMb);
  if (ramHistory.length > 36) ramHistory.shift();

  drawRamChart();
}
$('#purge').onclick = async () => {
  const sweep = $('#ram-sweep');
  sweep.classList.remove('hidden');
  try { await api.memory.release(); await sampleMemory(); }
  finally { setTimeout(()=>sweep.classList.add('hidden'),700); }
};
api.memory.onRefresh(sampleMemory);
$('#hibernate').onclick = () => api.settings.save({extremeHibernation: !preferences.extremeHibernation});
function addSettings() {
  const box = $('.settings-local');
  if (!box || $('#azotTheme')) return;
  const performance = document.createElement('section');
  performance.innerHTML = '<h2>Performances &amp; Mémoire</h2><label>Hibernation extrême <input id="hibernate-setting" type="checkbox" role="switch"></label>';
  box.append(performance);
  const toggle = performance.querySelector('input');
  toggle.checked = Boolean(preferences.extremeHibernation);
  toggle.onchange = () => api.settings.save({extremeHibernation: toggle.checked});
  const label = document.createElement('label');
  label.textContent = 'Thème';
  const select = document.createElement('select');
  select.id = 'azotTheme';
  for (const name of themeNames) select.add(new Option(name[0].toUpperCase()+name.slice(1),name));
  select.value = document.documentElement.dataset.theme;
  select.onchange = () => api.settings.save({interfaceTheme:select.value,customAccent:null,customColors:null});
  label.append(select);
  box.prepend(label);
  const pin = document.createElement('label');
  pin.textContent = 'Épingler la barre';
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.checked = preferences.sidebarPinned !== false;
  checkbox.onchange = () => api.settings.save({sidebarPinned:checkbox.checked});
  pin.append(checkbox);
  label.after(pin);
  const update = document.createElement('button');
  update.textContent = 'Vérifier les mises à jour';
  update.onclick = async () => {
    const result = await api.updates.check();
    update.textContent = result.available ? 'Installer '+result.version : result.error ? 'GitHub indisponible · Réessayer' : 'Azot est à jour';
    if (result.available) update.onclick = () => api.updates.open(result.url);
  };
  const about = document.createElement('details'); about.innerHTML='<summary>À propos · Azot 1.2.0</summary>'; about.append(update); box.append(about);
  const swatches = document.createElement('div');
  swatches.className = 'theme-swatches';
  for (const name of themeNames.slice(0,6)) {
    const button = document.createElement('button');
    button.dataset.theme = name;
    button.className = 'azot-btn';
    button.textContent = name[0].toUpperCase()+name.slice(1);
    button.onclick = () => api.settings.save({interfaceTheme:name,customAccent:null,customColors:null});
    swatches.append(button);
  }
  label.after(swatches);
  themeStudio(box);
  const clear = document.createElement('button');
  clear.textContent = 'Effacer les données de navigation';
  clear.onclick = () => { if (confirm('Effacer les données de navigation ?')) api.settings.clearData(); };
  box.append(clear);
}
new MutationObserver(addSettings).observe($('#page'),{childList:true,subtree:true});
api.settings.onChange(applyPreferences);
api.settings.get().then(applyPreferences);
api.tabs.onState(renderState);
api.tabs.get().then(renderState);



new ResizeObserver(() => shell.style.setProperty('--nav-height',nav.offsetHeight+'px')).observe(nav);

async function themeStudio(box) {
  const section = document.createElement('details');
  section.className = 'theme-studio';
  section.innerHTML = '<summary>Theme Studio</summary><label>Accent <input type="color"></label><label>Nom du preset <input type="text" maxlength="60"></label><div class="studio-actions"><button>Enregistrer</button><button>Importer JSON</button><button>Exporter JSON</button></div><input hidden type="file" accept=".json,application/json"><div class="saved-themes"></div><output></output>';
  box.append(section);
  const [color,name,file] = section.querySelectorAll('input');
  const [save,importButton,exportButton] = section.querySelectorAll('button');
  let saved = await api.themes.get();
  const colors = {};
  for (const [key,label] of Object.entries({bg:'Fond',surface:'Surface',border:'Bordure'})) {
    const wrap=document.createElement('label'); wrap.textContent=label;
    const input=document.createElement('input'); input.type='color'; colors[key]=input;
    const value=getComputedStyle(document.documentElement).getPropertyValue('--'+key).trim();
    input.value=/^#[0-9a-f]{6}$/i.test(value)?value:({bg:'#121418',surface:'#202228',border:'#41444c'})[key];
    wrap.append(input); section.querySelector('summary').after(wrap);
    input.oninput=()=>api.settings.save({customColors:Object.fromEntries(Object.entries(colors).map(([k,v])=>[k,v.value]))});
  }
  function current() {
    return { name:name.value.trim() || document.documentElement.dataset.theme, base:document.documentElement.dataset.theme, accent:color.value,...Object.fromEntries(Object.entries(colors).map(([key,input])=>[key,input.value])) };
  }
  async function activate(preset) {
    await api.settings.save({interfaceTheme:preset.base || 'obsidian',customAccent:preset.accent,customColors:preset});
    for(const [key,input] of Object.entries(colors)) if(preset[key]) input.value=preset[key];
    color.value = preset.accent;
    name.value = preset.name;
  }
  function draw() {
    const list = section.querySelector('.saved-themes');
    list.replaceChildren();
    for (const preset of saved) {
      if (!preset?.name || !/^#[\da-f]{6}$/i.test(preset.accent)) continue;
      const button = document.createElement('button');
      button.textContent = preset.name; button.onclick = () => activate(preset); list.append(button);
    }
  }
  color.value = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
  color.oninput = () => api.settings.save({customAccent:color.value});
  save.onclick = async () => {
    const preset = current();
    saved = [...saved.filter(item=>item.name !== preset.name),preset];
    await api.themes.save(saved); draw();
  };
  importButton.onclick = () => file.click();
  file.onchange = async () => {
    try {
      if (!file.files.length) return;
      if (file.files[0].size > 65536) throw Error('Preset trop volumineux');
      const preset = JSON.parse(await file.files[0].text());
      if (['bg','surface','border'].some(k=>preset[k] !== undefined && !/^#[0-9a-f]{6}$/i.test(preset[k])) || !themeNames.includes(preset.base) || typeof preset.name !== 'string' || !/^#[\da-f]{6}$/i.test(preset.accent)) throw Error('Preset invalide');
      await activate(preset); await save.onclick();
    } catch (error) { section.querySelector('output').textContent = error.message; }
  };
  exportButton.onclick = () => {
    const link = document.createElement('a');
    link.download = 'azot-theme.json';
    link.href = URL.createObjectURL(new Blob([JSON.stringify(current(),null,2)],{type:'application/json'}));
    link.click(); setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  };
  draw();
}


