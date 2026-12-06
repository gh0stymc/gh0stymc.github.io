// Sonidos suaves de recreativa sintetizados con WebAudio. Sin archivos externos.
const SOUND_KEY = 'amochito-2026-claw-sound';

function readMuted() {
  try {
    return localStorage.getItem(SOUND_KEY) === 'off';
  } catch {
    return false;
  }
}

export function createClawAudio() {
  let context = null;
  let master = null;
  let muted = readMuted();
  let lastMove = 0;

  function ensure() {
    if (!context) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return false;
      context = new AudioCtor();
      master = context.createGain();
      master.gain.value = 0.085;
      master.connect(context.destination);
    }
    if (context.state === 'suspended') context.resume().catch(() => {});
    return true;
  }

  function tone(frequency, duration = 0.12, type = 'sine', delay = 0, volume = 1) {
    if (muted || !ensure()) return;
    const start = context.currentTime + delay;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.9 * volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + duration + 0.03);
  }

  function slide(from, to, duration = 0.5, type = 'sine', volume = 0.7) {
    if (muted || !ensure()) return;
    const start = context.currentTime;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, to), start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.8 * volume, start + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + duration + 0.03);
  }

  return {
    unlock() {
      ensure();
    },
    get muted() {
      return muted;
    },
    toggle() {
      muted = !muted;
      try {
        localStorage.setItem(SOUND_KEY, muted ? 'off' : 'on');
      } catch {
        // El botón sigue funcionando durante esta visita aunque no haya storage.
      }
      if (!muted) {
        ensure();
        tone(660, 0.09, 'triangle');
      }
      return muted;
    },
    click() {
      tone(640, 0.06, 'triangle', 0, 0.5);
    },
    move() {
      const now = performance.now();
      if (now - lastMove < 120) return;
      lastMove = now;
      tone(250 + Math.random() * 30, 0.04, 'sine', 0, 0.22);
    },
    drop() {
      slide(420, 130, 0.6, 'triangle', 0.7);
    },
    clamp() {
      tone(160, 0.07, 'square', 0, 0.4);
      tone(120, 0.09, 'square', 0.08, 0.35);
    },
    lift() {
      slide(240, 520, 0.45, 'sine', 0.5);
    },
    release() {
      tone(300, 0.08, 'triangle', 0, 0.4);
      tone(220, 0.1, 'triangle', 0.09, 0.3);
    },
    win(rarity = 'common') {
      const notes = rarity === 'legendary'
        ? [523, 659, 784, 1047, 1319, 1568]
        : rarity === 'rare'
          ? [523, 659, 784, 1047]
          : [523, 659, 784];
      notes.forEach((note, index) => tone(note, 0.22, 'sine', index * 0.09, 0.6));
      if (rarity === 'legendary') {
        notes.forEach((note, index) => tone(note * 2, 0.18, 'triangle', 0.55 + index * 0.05, 0.18));
      }
    },
    start() {
      [392, 523, 659].forEach((note, index) => tone(note, 0.2, 'sine', index * 0.1, 0.45));
    }
  };
}
