// EMBERHOLD — tiny synthesised sounds (WebAudio, no audio files). The context is
// created lazily on the first user gesture, so a silent page load stays silent.
let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }
export function ensureAudio() {
  if (ctx || muted) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
  } catch { ctx = null; }
}

function tone(freq, dur, type, gain, when = 0, slideTo = null) {
  if (!ctx || muted) return;
  try {
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch { /* sound is decoration; never break the game */ }
}

export function playEvent(name) {
  if (!ctx || muted) return;
  switch (name) {
    case 'chop': tone(180, 0.08, 'square', 0.05); tone(90, 0.1, 'triangle', 0.08); break;
    case 'pick': tone(1200, 0.05, 'square', 0.04); tone(700, 0.07, 'triangle', 0.05, 0.03); break;
    case 'harvest': tone(523, 0.12, 'sine', 0.07); tone(659, 0.14, 'sine', 0.07, 0.08); break;
    case 'hammer': tone(300, 0.06, 'square', 0.05); break;
    case 'build-done': tone(392, 0.12, 'triangle', 0.07); tone(523, 0.16, 'triangle', 0.07, 0.09); tone(659, 0.2, 'triangle', 0.07, 0.18); break;
    case 'dawn': tone(392, 0.25, 'sine', 0.06); tone(523, 0.3, 'sine', 0.06, 0.15); break;
    case 'arrive': tone(587, 0.14, 'sine', 0.07); tone(880, 0.2, 'sine', 0.06, 0.1); break;
    case 'leave': tone(330, 0.3, 'sine', 0.06, 0, 220); break;
    case 'win': [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.08, i * 0.14)); break;
    case 'lose': [392, 330, 262, 196].forEach((f, i) => tone(f, 0.35, 'sine', 0.07, i * 0.18)); break;
    case 'click': tone(800, 0.04, 'sine', 0.04); break;
    default: break;
  }
}
