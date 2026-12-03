const $ = selector => document.querySelector(selector);
const api = window.azot;
const HOME_URL = 'about:blank#azot-home';
let state = { tabs: [], activeTabId: null };
let preferences = {};
let homeVisible = false;

function closePage() {
  $('#page').classList.remove('open');
  $('#scrim').classList.remove('open');
  $('#page').replaceChildren();
  api.overlay.set(false);
}
function pageShell(title, html) {
  $('#page').innerHTML = '<header class="page-head"><h1></h1><button type="button">Fermer</button></header>' + html;
  $('#page h1').textContent = title;
  $('#page header button').onclick = closePage;
  $('#page').classList.add('open');
  $('#scrim').classList.add('open');
  api.overlay.set(true);
}
function positionPill() {
  const tab = $('.tab-item.active');
  const pill = $('#tab-slide-pill');
  pill.hidden = !tab;
  if (!tab) return;
  pill.style.width = tab.offsetWidth + 'px';
  pill.style.height = tab.offsetHeight + 'px';
  pill.style.transform = 'translate(' + tab.offsetLeft + 'px,' + tab.offsetTop + 'px)';
}
function makeTab(id) {
  const row = document.createElement('div');
  row.className = 'tab-item';
  row.dataset.id = id;
  row.tabIndex = 0;
  row.draggable = true;
  row.setAttribute('role','tab');
  row.innerHTML = '<span class="tab-symbol" aria-hidden="true"><img hidden alt=""><svg width="12" height="12" fill="none" stroke="currentColor"><use href="#i-search"/></svg></span><small class="private-tab" hidden>Privé</small><span class="tab-title"></span><button aria-label="Fermer cet onglet">×</button>';
  row.onclick = () => { closePage(); api.tabs.select(id); };
  row.onkeydown = event => { if (event.target === row && event.key === 'Enter') row.click(); };
  row.querySelector('button').onclick = async event => {
    event.stopPropagation();
    await row.animate([{opacity:1},{opacity:0,transform:'scale(.94)'}],{duration:120}).finished;
    api.tabs.close(id);
  };
  row.ondragstart = event => {
    event.dataTransfer.effectAllowed='move';
    event.dataTransfer.setData('application/x-azot-tab',id);
  };
  row.ondragend = event=>api.tabs.detach(id,{x:event.screenX,y:event.screenY});
  row.ondragover = event => event.preventDefault();
  row.ondrop = event => { event.preventDefault(); api.tabs.move(event.dataTransfer.getData('application/x-azot-tab'),state.tabs.findIndex(t => t.id === id)); };
  row.animate([{opacity:0,transform:'scale(.94)'},{opacity:1,transform:'none'}],{duration:220,easing:'cubic-bezier(.22,1,.36,1)'});
  return row;
}
function renderState(next) {
  const previous = state.activeTabId;
  state = next;
  if (previous && previous !== next.activeTabId) closePage();
  const container = $('#tabs-container');
  const existing = new Map(Array.from(container.querySelectorAll('.tab-item'),row => [row.dataset.id,row]));
  const oldPositions = new Map([...existing].map(([id,row])=>[id,[row.offsetLeft,row.offsetTop]]));
  next.tabs.forEach((tab,index) => {
    const row = existing.get(tab.id) || makeTab(tab.id);
    existing.delete(tab.id);
    if (container.children[index+1] !== row) container.insertBefore(row,container.children[index+1] || null);
    row.querySelector('.tab-title').textContent = tab.url === HOME_URL ? 'Accueil' : tab.title;
    row.querySelector('.private-tab').hidden = !tab.isPrivate;
    const image = row.querySelector('img');
    const favicon = !tab.isPrivate && /^(https?:|data:image\/)/i.test(tab.favicon || '') ? tab.favicon : '';
    if (favicon && image.getAttribute('src') !== favicon) image.src = favicon;
    image.hidden = !favicon;
    row.querySelector('.tab-symbol svg').toggleAttribute('hidden',Boolean(favicon));
    row.title = row.querySelector('.tab-title').textContent;
    row.classList.toggle('active',tab.id === next.activeTabId);
    row.setAttribute('aria-selected',String(tab.id === next.activeTabId));
    row.classList.toggle('suspended',tab.sleeping);
  });
  existing.forEach(row=>row.remove());
  for (const row of container.querySelectorAll('.tab-item')) {
    const before = oldPositions.get(row.dataset.id);
    if (before && (before[0] !== row.offsetLeft || before[1] !== row.offsetTop))
      row.animate([{transform:'translate('+(before[0]-row.offsetLeft)+'px,'+(before[1]-row.offsetTop)+'px)'},{transform:'none'}],{duration:240,easing:'cubic-bezier(.22,1,.36,1)'});
  }
  if (previous !== next.activeTabId) $('.tab-item.active')?.scrollIntoView({block:'nearest',inline:'nearest'});
  positionPill();
  const tab = next.tabs.find(t=>t.id===next.activeTabId);
  $('#private-address').hidden = !tab?.isPrivate;
  homeVisible = tab?.url === HOME_URL;
  $('#view-home').classList.toggle('active',homeVisible);
  const input = $('#omnibox-input');
  if (previous !== next.activeTabId || document.activeElement !== input) input.value = /^https?:/.test(tab?.url) ? tab.url : '';
  $('#back').disabled = !tab?.canGoBack;
  $('#forward').disabled = !tab?.canGoForward;
  $('#reload').classList.toggle('loading',Boolean(tab?.loading));
  $('#blocked').textContent = next.blocked;
  $('#shield').classList.toggle('off',!next.shieldEnabled);
  const pipState=window.__azotPipState;
  $('#pip').hidden=!(pipState?.available && pipState.tabId===next.activeTabId);
  if(next.workspace) $('#workspace-select').value=next.workspace;
  refreshHome();
}
for (const key of ['back','forward','reload','home']) $('#'+key).onclick = () => { closePage(); api.navigate(key); };
$('#brandHome').onclick = $('#home').onclick;
$('#privateTab').onclick = () => api.tabs.createPrivate();
$('#newTab').onclick = () => api.tabs.create();
$('#guard').onclick = async () => { const settings = await api.settings.get(); api.settings.save({guardEnabled:!settings.guardEnabled}); };
for (const [id,method] of [['min','minimize'],['max','maximize'],['close','close']]) $('#'+id).onclick = api.windowControls[method];
$('.drag-zone').ondblclick = event => { if (!event.target.closest('button')) api.windowControls.maximize(); };
for (const input of document.querySelectorAll('#omnibox-input,#home-search-input')) input.onkeydown = event => {
  if (event.key === 'Enter' && input.value.trim()) { closePage(); api.navigate('go',input.value); input.blur(); }
};
$('#scrim').onclick = closePage;
document.querySelectorAll('[data-open]').forEach(button => button.onclick = () => button.dataset.open === 'media'
  ? api.tabs.create(new URL('media.html#'+document.documentElement.dataset.theme,location.href).href)
  : $('#'+button.dataset.open).click());
function shortcut(key) {
  if (key === 'l') { revealBar(); $('#omnibox-input').focus(); $('#omnibox-input').select(); }
  else if (key === 't') api.tabs.create();
  else if (key === 'w') api.tabs.close(state.activeTabId);
  else if (key === 'T') api.tabs.reopen();
  else ({h:()=>$('#history').click(),j:()=>$('#downloads').click(),',':()=>$('#settings').click(),E:()=>$('#extensions').click()})[key]?.();
}
document.addEventListener('keydown',event => {
  if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.code === 'KeyN') { event.preventDefault(); if (!event.repeat) api.tabs.createPrivate(); return; }
  if (event.key === 'Escape') { closePage(); document.activeElement?.blur(); }
  if ((event.ctrlKey || event.metaKey) && ['l','h','j','t','T','w',',','E'].includes(event.key)) { event.preventDefault(); shortcut(event.key); }
});
api.windowControls.onShortcut(shortcut);
window.AzotSound.bind();



document.addEventListener('keydown', event => {
  if (!event.repeat && !event.ctrlKey && !event.altKey && !event.metaKey && (event.key.length === 1 || ['Backspace','Enter'].includes(event.key)))
    window.AzotSound.playKeystroke(event.key);
}, true);
