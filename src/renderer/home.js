let spiderNodes = [];
    let spiderRipples = [];
    const spiderPointer = { x: -9999, y: -9999 };

    function resizeSpiderCanvas() {
      const canvas = document.getElementById('spiderweb-canvas');
      if (!canvas || !canvas.parentElement) return;
      canvas.width = canvas.parentElement.clientWidth || window.innerWidth;
      canvas.height = canvas.parentElement.clientHeight || window.innerHeight;
      const count = Math.min(64, Math.max(30, Math.floor((canvas.width * canvas.height) / 18000)));
      spiderNodes = Array.from({ length: count }, () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4
      }));
    }

    function spawnSpiderRipple(x, y) {
      if (preferences.extremeHibernation) return;
      spiderRipples.push({ x, y, r: 8, alpha: 0.5 });
    }

    function initSpiderEvents() {
      const canvas = document.getElementById('spiderweb-canvas');
      if (!canvas) return;
      canvas.addEventListener('mousemove', (e) => {
        const rect = canvas.getBoundingClientRect();
        spiderPointer.x = e.clientX - rect.left;
        spiderPointer.y = e.clientY - rect.top;
      });
      canvas.addEventListener('mouseleave', () => {
        spiderPointer.x = -9999;
        spiderPointer.y = -9999;
      });
      canvas.addEventListener('click', (e) => {
        const rect = canvas.getBoundingClientRect();
        spawnSpiderRipple(e.clientX - rect.left, e.clientY - rect.top);
      });
    }

    function animateSpiderWeb() {
      const canvas = document.getElementById('spiderweb-canvas');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const rgb = getComputedStyle(document.documentElement).getPropertyValue('--mesh-stroke').trim() || '255, 255, 255';

      for (let i = spiderRipples.length - 1; i >= 0; i--) {
        const rp = spiderRipples[i];
        rp.r += 4;
        rp.alpha *= 0.96;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${rgb}, ${rp.alpha})`;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        if (rp.alpha < 0.015) spiderRipples.splice(i, 1);
      }

      for (let i = 0; i < spiderNodes.length; i++) {
        const n = spiderNodes[i];
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 0 || n.x > canvas.width) n.vx *= -1;
        if (n.y < 0 || n.y > canvas.height) n.vy *= -1;

        const pDist = Math.hypot(n.x - spiderPointer.x, n.y - spiderPointer.y);
        if (pDist < 170 && pDist > 1) {
          n.x -= ((n.x - spiderPointer.x) / pDist) * 0.35;
          n.y -= ((n.y - spiderPointer.y) / pDist) * 0.35;
        }

        ctx.beginPath();
        ctx.arc(n.x, n.y, 1.9, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb}, 0.38)`;
        ctx.fill();

        for (let j = i + 1; j < spiderNodes.length; j++) {
          const m = spiderNodes[j];
          const d = Math.hypot(n.x - m.x, n.y - m.y);
          if (d < 135) {
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(m.x, m.y);
            ctx.strokeStyle = `rgba(${rgb}, ${(1 - d / 135) * 0.18})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }

        if (pDist < 180) {
          ctx.beginPath();
          ctx.moveTo(n.x, n.y);
          ctx.lineTo(spiderPointer.x, spiderPointer.y);
          ctx.strokeStyle = `rgba(${rgb}, ${(1 - pDist / 180) * 0.42})`;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }
      meshFrame = preferences.extremeHibernation ? 0 : requestAnimationFrame(animateSpiderWeb);
    }

    /* Audio Menu 3DS isolé */
    let audioCtx = null;
    let masterGain = null;
    let ambientEnabled = false;
    let ambientTimer = null;
    let ambientVolume = 0.14;
    const chords = [
      [261.63, 329.63, 392.00, 493.88],
      [220.00, 261.63, 329.63, 392.00],
      [174.61, 220.00, 261.63, 329.63],
      [196.00, 246.94, 293.66, 392.00]
    ];
    let chordIdx = 0;

    function playAmbientPad() {
      if (!audioCtx || !ambientEnabled) return;
      const now = audioCtx.currentTime;
      const notes = chords[chordIdx % chords.length];
      chordIdx++;
      const canvas = document.getElementById('spiderweb-canvas');
      if (canvas) spawnSpiderRipple(canvas.width / 2, canvas.height / 2);

      notes.forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const noteGain = audioCtx.createGain();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        noteGain.gain.setValueAtTime(0.0001, now);
        noteGain.gain.exponentialRampToValueAtTime(0.06, now + 1.1);
        noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 4.1);
        osc.connect(noteGain);
        noteGain.connect(masterGain);
        osc.start(now);
        osc.stop(now + 4.2);
      });
    }


let meshFrame = 0;
function refreshHome() {
  $('#view-home').inert = $('#page').classList.contains('open');
  const visible = !preferences.extremeHibernation && homeVisible && !document.hidden && !$('#page').classList.contains('open');
  if (visible && !meshFrame) { resizeSpiderCanvas(); animateSpiderWeb(); }
  if (!visible) { cancelAnimationFrame(meshFrame); meshFrame = 0; }
  if (preferences.extremeHibernation && audioCtx) {
    clearInterval(ambientTimer);
    ambientEnabled = false;
    audioCtx.close().catch(console.warn);
    audioCtx = null;
    masterGain = null;
  }
  const enabled = visible && document.hasFocus() && preferences.menuMusic !== false && Boolean(preferences.searchEngine);
  ambientVolume = Number(preferences.menuMusicVolume ?? .13);
  if (audioCtx && masterGain) masterGain.gain.value = enabled ? ambientVolume : 0;
  if (enabled !== ambientEnabled) {
    ambientEnabled = enabled;
    clearInterval(ambientTimer);
    if (enabled) {
      if (!audioCtx) {
        audioCtx = new AudioContext();
        masterGain = audioCtx.createGain();
        masterGain.connect(audioCtx.destination);
      }
      masterGain.gain.value = ambientVolume;
      audioCtx.resume();
      playAmbientPad();
      ambientTimer = setInterval(playAmbientPad,3800);
    } else audioCtx?.suspend();
  }
  $('#ambient-svg-btn').classList.toggle('music-active',enabled);
  $('#ambient-svg-btn').classList.toggle('music-muted',!enabled);
  $('#ambient-svg-btn').setAttribute('aria-pressed',String(enabled));
}
$('#ambient-svg-btn').onclick = () => api.settings.save({menuMusic:preferences.menuMusic === false});
initSpiderEvents();
new ResizeObserver(() => {
  if (!homeVisible) return;
  resizeSpiderCanvas();
  if (preferences.extremeHibernation) animateSpiderWeb();
}).observe($('#view-home'));
new MutationObserver(refreshHome).observe($('#page'),{attributes:true,attributeFilter:['class']});
for (const event of ['focus','blur','visibilitychange']) window.addEventListener(event,refreshHome,true);

