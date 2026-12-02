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
  root.style.removeProperty('--accent');
  if (/^#[\da-f]{6}$/i.test(next.customAccent)) root.style.setProperty('--accent',next.customAccent);
  if ($('#azotTheme')) $('#azotTheme').value = root.dataset.theme;
  if ($('#navLayout')) $('#navLayout').value = next.navigationLayout || 'vertical';
  const horizontal = next.navigationLayout === 'horizontal';
  shell.classList.toggle('layout-horizontal',horizontal);
  shell.classList.toggle('layout-vertical',!horizontal);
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
$('#layoutToggle').onclick = () => api.settings.save({navigationLayout:shell.classList.contains('layout-horizontal')?'vertical':'horizontal'});
$('#pin').onclick = () => api.settings.save({sidebarPinned:preferences.sidebarPinned === false});
$('#replaySplash').onclick = api.layout.replay;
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
  select.onchange = () => api.settings.save({interfaceTheme:select.value,customAccent:null});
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
    update.textContent = result.available ? 'Installer '+result.version : 'Azot est à jour';
    if (result.available) update.onclick = () => api.updates.open(result.url);
  };
  box.append(update);
  const swatches = document.createElement('div');
  swatches.className = 'theme-swatches';
  for (const name of themeNames.slice(0,6)) {
    const button = document.createElement('button');
    button.dataset.theme = name;
    button.className = 'azot-btn';
    button.textContent = name[0].toUpperCase()+name.slice(1);
    button.onclick = () => api.settings.save({interfaceTheme:name,customAccent:null});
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
  function current() {
    return { name:name.value.trim() || document.documentElement.dataset.theme, base:document.documentElement.dataset.theme, accent:color.value };
  }
  async function activate(preset) {
    await api.settings.save({interfaceTheme:preset.base || 'obsidian',customAccent:preset.accent});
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
      const preset = JSON.parse(await file.files[0].text());
      if (!themeNames.includes(preset.base) || typeof preset.name !== 'string' || !/^#[\da-f]{6}$/i.test(preset.accent)) throw Error('Preset invalide');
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


