(() => {
  let latest = {};
  async function copy(value, button) { await navigator.clipboard.writeText(value); button.textContent = 'Copié'; setTimeout(() => { button.textContent = 'Copier'; }, 1200); window.AzotSound?.click('host'); }
  function decorate() {
    const card = document.querySelector('.host-polished');
    if (!card) return;
    card.querySelector('#firewall')?.remove();
    const publicMode = window.__azotHostSelectedMode === 'online' || latest.status === 'public' || latest.status === 'preparing';
    const slider = card.querySelector('.host-segmented i');
    slider?.classList.toggle('right', publicMode);
    card.querySelector('#localMode')?.classList.toggle('active', !publicMode);
    card.querySelector('#publicMode')?.classList.toggle('active', publicMode);
    const publicCard = card.querySelector('.host-urls article.public');
    if (publicCard && !publicCard.dataset.flexReady) {
      publicCard.dataset.flexReady = '1';
      const buttons = [...publicCard.querySelectorAll('button')];
      const actions = document.createElement('span'); actions.className = 'url-actions';
      buttons.forEach(button => { if (button.dataset.copy) button.textContent = 'Copier'; actions.append(button); });
      const text = document.createElement('span'); text.className = 'url-text';
      const label = publicCard.querySelector('small'), code = publicCard.querySelector('code');
      if (label) text.append(label); if (code) text.append(code);
      publicCard.replaceChildren(text, actions);
    }
    const list = card.querySelector('.host-urls');
    if (!list || !Array.isArray(latest.lanUrls)) return;
    list.querySelectorAll('[data-lan-extra]').forEach(item => item.remove());
    latest.lanUrls.slice(1).forEach(url => {
      const article = document.createElement('article');
      const label = document.createElement('small'); label.textContent = 'Réseau local (Wi-Fi / LAN)';
      const code = document.createElement('code'); code.textContent = url;
      const button = document.createElement('button'); button.textContent = 'Copier'; button.onclick = () => copy(url, button);
      article.dataset.lanExtra = '1'; article.append(label, code, button); list.append(article);
    });
  }
  window.azot.host.onState(state => { latest = state; requestAnimationFrame(decorate); });
  window.azot.host.get().then(state => { latest = state; decorate(); });
  new MutationObserver(() => requestAnimationFrame(decorate)).observe(document.getElementById('page'), { childList: true, subtree: true });
})();
