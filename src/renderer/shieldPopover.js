(() => {
  const popover = document.getElementById('shieldPopover');
  const shieldButton = document.getElementById('shield');
  let shield = { settings: { shieldEnabled: true, shieldMode: 'standard', popupBlocker: true, blocked: 0 }, popups: [], tab: null };

  const timeSaved = count => {
    const milliseconds = count * 140;
    return milliseconds < 1000 ? `~${milliseconds} ms` : milliseconds < 60000 ? `~${(milliseconds / 1000).toFixed(1)} s` : `~${(milliseconds / 60000).toFixed(1)} min`;
  };
  function render() {
    const { settings, popups, tab } = shield;
    const active = settings.shieldEnabled && settings.shieldMode !== 'disabled';
    const current = tab?.blocked || 0;
    popover.innerHTML = `<header class="shield-head"><span><b>Azot Shield</b><small>${active ? 'Actif' : 'En pause'}</small></span><button id="shieldMainSwitch" class="switch ${active ? 'on' : ''}" aria-label="Activer Azot Shield"><i></i></button></header>
      <div class="shield-stats"><div><b>${current}</b><small>bloqués ici</small></div><div><b>${settings.blocked || 0}</b><small>total cumulé</small></div><div><b>${timeSaved(settings.blocked || 0)}</b><small>temps gagné</small></div></div>
      <section><small class="shield-label">Mode de blocage</small><div class="shield-modes">${[['standard','Standard'],['aggressive','Agressif'],['disabled','Désactivé']].map(([value,label]) => `<button data-mode="${value}" class="${settings.shieldMode === value ? 'active' : ''}">${label}</button>`).join('')}</div></section>
      <label class="shield-toggle-row"><span>Bloquer tous les pop-ups</span><input id="popupBlocker" type="checkbox" ${settings.popupBlocker ? 'checked' : ''}></label>
      <section class="popup-trace"><div class="shield-section-head"><small>Pop-ups interceptés</small><button id="clearPopups">Vider</button></div><div id="popupItems">${popups.length ? popups.map(item => `<article><span title="${item.url}"><b>${item.sourceDomain || 'Lien externe'}</b><small>${new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small></span><button data-open="${item.id}">Ouvrir</button><button data-scan="${item.id}">Scanner</button></article>`).join('') : '<p>Aucun pop-up intercepté.</p>'}</div></section>`;
    popover.querySelector('#shieldMainSwitch').onclick = async () => { sound(); shield.settings = await window.azot.shield.save({ shieldEnabled: !settings.shieldEnabled }); render(); };
    popover.querySelectorAll('[data-mode]').forEach(button => button.onclick = async () => { sound(); shield.settings = await window.azot.shield.save({ shieldMode: button.dataset.mode, shieldEnabled: button.dataset.mode !== 'disabled' }); render(); });
    popover.querySelector('#popupBlocker').onchange = async event => { sound(); shield.settings = await window.azot.shield.save({ popupBlocker: event.target.checked }); render(); };
    popover.querySelector('#clearPopups').onclick = async () => { sound(); shield.popups = await window.azot.shield.clearPopups(); render(); };
    popover.querySelectorAll('[data-open]').forEach(button => button.onclick = () => { sound(); window.azot.shield.openPopup(button.dataset.open); });
    popover.querySelectorAll('[data-scan]').forEach(button => button.onclick = () => { sound(); window.azot.shield.virusTotal(button.dataset.scan); });
  }
  const sound = () => window.AzotSound?.click('shield');
  async function open() { shield = await window.azot.shield.get(); render(); popover.classList.add('open'); popover.setAttribute('aria-hidden', 'false'); }
  function close() { popover.classList.remove('open'); popover.setAttribute('aria-hidden', 'true'); }
  shieldButton.onclick = event => { event.stopPropagation(); sound(); popover.classList.contains('open') ? close() : open(); };
  document.addEventListener('click', event => { if (!popover.contains(event.target) && !shieldButton.contains(event.target)) close(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') close(); });
  window.azot.shield.onPopups(popups => { shield.popups = popups; if (popover.classList.contains('open')) render(); });
  window.azot.tabs.onState(state => { shield.tab = state.tabs.find(tab => tab.id === state.activeTabId) || null; if (popover.classList.contains('open')) render(); });
})();
