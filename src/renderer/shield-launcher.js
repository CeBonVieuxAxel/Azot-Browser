(() => {
  const button = document.getElementById('shield');
  button.onclick = event => {
    event.stopPropagation();
    window.AzotSound?.click('shield');
    const rect = button.getBoundingClientRect();
    window.azot.shieldWindow.toggle({ left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height });
  };
})();
