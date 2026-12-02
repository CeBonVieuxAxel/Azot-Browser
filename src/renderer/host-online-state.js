(() => {
  window.__azotHostController = true;
  let selectedMode = 'local';
  let tunnelState = 'idle';
  let hostState = {};
  let selectedFolder = '';

  const pageOpen = () => document.querySelector('#page')?.classList.contains('open') && document.querySelector('#page h1')?.textContent === 'Azot Host';
  const esc = value => String(value || '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const online = () => hostState.status === 'local' || hostState.status === 'preparing' || hostState.status === 'public';
  const statusText = () => {
    if (tunnelState === 'starting') return 'Connexion du tunnel public en cours...';
    if (tunnelState === 'error') return hostState.tunnelStatus || 'Impossible de connecter le tunnel public.';
    return hostState.tunnelStatus || (online() ? 'En ligne · Local' : 'Hors ligne');
  };
  const copy = async (value, button) => {
    await navigator.clipboard.writeText(value);
    button.textContent = 'Copié';
    window.AzotSound?.click('host');
    setTimeout(() => { button.textContent = 'Copier'; }, 1200);
  };

  function render() {
    if (!pageOpen()) return;
    window.__azotHostSelectedMode = selectedMode;
    const modeOnline = selectedMode === 'online';
    const folder = selectedFolder || hostState.folder || '';
    const publicCard = hostState.publicUrl ? `<article class="public" data-flex-ready="1"><span class="url-text"><small>Lien public sécurisé</small><code>${esc(hostState.publicUrl)}</code></span><span class="url-actions"><button data-copy="${esc(hostState.publicUrl)}">Copier</button><button id="openPublic">Ouvrir</button></span></article>` : '';
    const spinner = tunnelState === 'starting' ? '<span class="host-tunnel-spinner" aria-hidden="true"></span>' : '';
    window.pageShell('Azot Host', `<div class="host-card host-polished"><header><span class="host-status ${online() ? 'online' : ''}"></span><div><h2>Azot Host</h2><small>${spinner}${esc(statusText())}</small></div></header><div class="host-folder"><button id="hostFolder" class="folder-button">Choisir un dossier</button><code>${esc(folder || 'Aucun dossier sélectionné')}</code></div><div class="host-segmented"><i class="${modeOnline ? 'right' : ''}"></i><button id="localMode" class="${modeOnline ? '' : 'active'}">Mode Local</button><button id="publicMode" class="${modeOnline ? 'active' : ''}">Mode En ligne</button></div><div class="host-actions"><button id="hostStart" ${tunnelState === 'starting' ? 'disabled' : ''}>${tunnelState === 'starting' ? 'Connexion…' : 'Démarrer'}</button><button id="hostOpen" ${hostState.localUrl ? '' : 'disabled'}>Ouvrir</button><button id="hostStop" ${online() ? '' : 'disabled'}>Arrêter</button></div>${tunnelState === 'starting' ? '<div class="tunnel-progress indeterminate"><i></i></div>' : ''}${hostState.status === 'public' ? '<div class="packet-track"><i class="host-packet"></i><i class="host-packet"></i><i class="host-packet"></i></div>' : ''}<div class="host-urls">${hostState.localUrl ? `<article><small>Cet appareil</small><code>${esc(hostState.localUrl)}</code><button data-copy="${esc(hostState.localUrl)}">Copier</button></article>` : ''}${hostState.lanUrl ? `<article><small>Réseau local (Wi-Fi / LAN)</small><code>${esc(hostState.lanUrl)}</code><button data-copy="${esc(hostState.lanUrl)}">Copier</button></article>` : ''}${publicCard}</div></div>`);
    document.querySelector('#hostFolder').onclick = async () => { selectedFolder = await window.azot.host.chooseFolder(); render(); };
    document.querySelector('#localMode').onclick = () => { selectedMode = 'local'; tunnelState = 'idle'; window.__azotHostSelectedMode = selectedMode; render(); };
    document.querySelector('#publicMode').onclick = async () => {
      selectedMode = 'online';
      tunnelState = hostState.localUrl ? 'starting' : 'idle';
      window.__azotHostSelectedMode = selectedMode;
      render();
      if (!hostState.localUrl && !selectedFolder) return;
      try { hostState = await window.azot.host.startOnline(selectedFolder || hostState.folder); }
      catch (error) { tunnelState = 'error'; hostState = { ...hostState, tunnelStatus: error.message }; render(); }
    };
    document.querySelector('#hostStart').onclick = async () => {
      try {
        if (selectedMode === 'online') tunnelState = 'starting';
        render();
        hostState = await window.azot.host.start(selectedFolder || hostState.folder, selectedMode === 'online' ? 'public' : 'local');
      } catch (error) { tunnelState = 'error'; hostState = { ...hostState, tunnelStatus: error.message }; }
      render();
    };
    document.querySelector('#hostOpen').onclick = () => window.azot.host.open(hostState.localUrl);
    document.querySelector('#hostStop').onclick = async () => { hostState = await window.azot.host.stop(); tunnelState = 'idle'; selectedMode = 'local'; window.__azotHostSelectedMode = selectedMode; render(); };
    document.querySelector('#openPublic')?.addEventListener('click', () => window.azot.tabs.create(hostState.publicUrl));
    document.querySelectorAll('[data-copy]').forEach(button => { button.onclick = () => copy(button.dataset.copy, button); });
  }

  document.querySelector('#host').onclick = async () => { hostState = await window.azot.host.get(); if (hostState.status === 'public' || hostState.status === 'preparing') selectedMode = 'online'; tunnelState = hostState.tunnelState || (hostState.status === 'preparing' ? 'starting' : hostState.status === 'public' ? 'connected' : 'idle'); window.pageShell('Azot Host', ''); render(); };
  window.azot.host.onState(state => { hostState = state; if (state.status === 'public' || state.status === 'preparing') selectedMode = 'online'; if (pageOpen()) requestAnimationFrame(render); });
  window.azot.host.onStatus(state => { hostState = { ...hostState, ...state }; tunnelState = state.tunnelState || tunnelState; if (tunnelState === 'starting' || tunnelState === 'connected') selectedMode = 'online'; if (pageOpen()) requestAnimationFrame(render); });
})();
