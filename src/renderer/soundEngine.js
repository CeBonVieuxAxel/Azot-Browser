/* Synthese locale, sans asset audio externe. */
window.AzotSound = (() => {
  let context; let enabled = true; let volume = .35;
  const tones = { back: 620, forward: 740, reload: 820, newtab: 980, history: 700, downloads: 540, settings: 610, shield: 660, guard: 580, extensions: 780 };
  function set(options = {}) { enabled = options.enabled ?? enabled; volume = Number(options.volume ?? volume); }
  function play(frequency, duration = .025, offset = 0) {
    if (!enabled || volume <= 0) return;
    context ||= new AudioContext();
    const now = context.currentTime + offset, oscillator = context.createOscillator(), gain = context.createGain();
    oscillator.type = 'sine'; oscillator.frequency.setValueAtTime(frequency, now);
    gain.gain.setValueAtTime(.0001, now); gain.gain.exponentialRampToValueAtTime(.03 * volume, now + .004); gain.gain.exponentialRampToValueAtTime(.0001, now + duration);
    oscillator.connect(gain).connect(context.destination); oscillator.start(now); oscillator.stop(now + duration + .01);
  }
  function hover(action) { play(tones[action] || 680, .02); }
  function click(action) { const f = tones[action] || 680; if (action === 'back') { play(f, .035); play(f * .82, .035, .035); } else if (action === 'forward') { play(f * .82, .035); play(f, .035, .035); } else if (action === 'shield') { play(f * .75, .055); play(f, .035, .025); } else play(f, action === 'downloads' ? .055 : .035); }
  async function playKeystroke(key) {
    if (!enabled || volume <= 0) return;
    context ||= new AudioContext();
    if (context.state === 'suspended') await context.resume();
    const now = context.currentTime, duration = .018, lowKey = String(key).toLowerCase();
    const baseFrequency = (key === 'Backspace' || key === 'Enter') ? 280 : 350;
    const frequency = baseFrequency * (.94 + Math.random() * .12);
    const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < data.length; index += 1) data[index] = (Math.random() * 2 - 1) * (1 - index / data.length);
    const noise = context.createBufferSource(), filter = context.createBiquadFilter(), noiseGain = context.createGain();
    const oscillator = context.createOscillator(), toneGain = context.createGain();
    noise.buffer = buffer; filter.type = 'bandpass'; filter.frequency.value = lowKey === 'backspace' || lowKey === 'enter' ? 780 : 1200; filter.Q.value = 1.8;
    noiseGain.gain.setValueAtTime(.0001, now); noiseGain.gain.exponentialRampToValueAtTime(.06 * volume, now + .002); noiseGain.gain.exponentialRampToValueAtTime(.0001, now + duration);
    oscillator.type = 'triangle'; oscillator.frequency.setValueAtTime(frequency, now); toneGain.gain.setValueAtTime(.0001, now); toneGain.gain.exponentialRampToValueAtTime(.035 * volume, now + .002); toneGain.gain.exponentialRampToValueAtTime(.0001, now + duration);
    noise.connect(filter).connect(noiseGain).connect(context.destination); oscillator.connect(toneGain).connect(context.destination);
    noise.start(now); oscillator.start(now); noise.stop(now + duration); oscillator.stop(now + duration);
  }
  function bind(root = document) { root.querySelectorAll('[data-sound]').forEach(element => { if (element.dataset.soundBound) return; element.dataset.soundBound = '1'; element.addEventListener('mouseenter', () => hover(element.dataset.sound)); element.addEventListener('click', () => click(element.dataset.sound)); }); }
  return { set, bind, hover, click, playKeystroke };
})();
