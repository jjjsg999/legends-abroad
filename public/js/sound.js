// sound.js: every sound is made on the spot, so there are no files to load.
(function (root) {
'use strict';
let ac = null, out = null, noise = null; const S = { on: true };
S.wake = () => { try { if (!ac) { ac = new (root.AudioContext || root.webkitAudioContext)(); out = ac.createDynamicsCompressor(); const g = ac.createGain(); g.gain.value = .5; out.connect(g); g.connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate * .6, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (ac.state !== 'running') ac.resume(); } catch (e) { S.on = false; } };
S.awake = () => !S.on || !!ac && ac.state === 'running';
const env = (n, v, t, d) => { const g = ac.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); n.connect(g); g.connect(out); };
const tone = (type, a, b, d, v, w) => { const t = ac.currentTime + (w || 0), o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, b), t + d); env(o, v, t, d); o.start(t); o.stop(t + d); };
const hiss = (kind, a, b, d, v, w) => { const t = ac.currentTime + (w || 0), s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = noise; f.type = kind; f.frequency.setValueAtTime(a, t); f.frequency.exponentialRampToValueAtTime(b, t + d); s.connect(f); env(f, v, t, d); s.start(t, Math.random() * .1); s.stop(t + d); };
S.event = e => {
  if (!S.on || !ac || ac.state !== 'running') return;
  switch (e.k) {
    case 'hit': if (e.big) { tone('sine', 170, 42, .2, 1); hiss('lowpass', 2600, 300, .16, .8); tone('square', 110, 50, .08, .22); } else { tone('sine', 230, 80, .09, .6); hiss('bandpass', 1900, 700, .06, .6); } break;
    case 'swing': hiss('bandpass', e.big ? 500 : 900, e.big ? 1700 : 2400, .1, e.big ? .22 : .12); break;
    case 'block': tone('triangle', 620, 420, .08, .4); hiss('highpass', 3000, 2000, .05, .3); break;
    case 'armour': tone('triangle', 330, 240, .08, .4); break;
    case 'break': hiss('lowpass', 4000, 400, .25, .7); tone('square', 420, 90, .25, .25); break;
    case 'shoot': if (e.kind === 'frost') { tone('sine', 1500, 700, .25, .2); hiss('highpass', 4000, 6000, .2, .14); } else if (e.kind === 'cracker') { hiss('highpass', 3000, 5000, .3, .16); } else if (e.kind === 'wave') { tone('sawtooth', 200, 520, .14, .25); hiss('bandpass', 700, 2200, .14, .35); } else { hiss('bandpass', 2600, 900, .1, .4); tone('triangle', 520, 170, .07, .35); } break;
    case 'jump': tone('sine', 220, 420, .1, .14); break;
    case 'land': tone('sine', e.big ? 120 : 90, 40, .14, e.big ? .7 : .35); break;
    case 'grab': tone('triangle', 260, 190, .07, .4); break; case 'throw': hiss('bandpass', 400, 1800, .2, .4); break;
    case 'quake': tone('sine', 95, 28, .45, 1); hiss('lowpass', 900, 90, .4, .9); break;
    case 'ice': case 'spike': tone('triangle', 1900, 900, .1, .16); hiss('highpass', 5000, 3000, .08, .2); break;
    case 'freeze': [1250, 1660, 2200].forEach((q, i) => tone('sine', q, q * .96, .22, .16, i * .045)); break;
    case 'shatter': case 'chip': hiss('highpass', 6000, 2500, .22, .5); [2600, 3300, 2100].forEach((q, i) => tone('sine', q, q * .7, .1, .1, i * .03)); break;
    case 'wind': hiss('bandpass', 500, 1300, .6, .4); break; case 'drop': hiss('bandpass', 2400, 700, .06, .22); break;
    case 'dizzy': tone('sine', 900, 600, .25, .12); break; case 'nomana': tone('square', 170, 120, .1, .12); break;
    case 'ko': tone('sine', 140, 30, .7, 1); hiss('lowpass', 3000, 120, .5, .8); tone('triangle', 520, 516, .9, .22, .06); break;
    case 'bell': tone('triangle', 1050, 1040, .7, .35); tone('sine', 2110, 2090, .4, .14); break;
    case 'won': [523, 659, 784, 1047].forEach((q, i) => tone('triangle', q, q, .3, .3, i * .12)); break;
    case 'lost': [392, 330, 262].forEach((q, i) => tone('triangle', q, q * .98, .34, .28, i * .17)); break;
    case 'bang': hiss('lowpass', 5000, 300, .22, .9); tone('square', 300, 60, .12, .4); [0.05, 0.1, 0.16].forEach(w => hiss('highpass', 4000, 2000, .05, .35, w)); break;
    case 'horn': tone('sawtooth', 392, 388, .28, .22); tone('sawtooth', 494, 490, .28, .18); tone('sawtooth', 392, 388, .3, .22, .36); tone('sawtooth', 494, 490, .3, .18, .36); break;
    case 'car': hiss('bandpass', 260, 900, 1.1, .5); tone('sawtooth', 70, 120, 1, .2); break;
    case 'splash': hiss('lowpass', 3200, 500, .5, .8); hiss('bandpass', 1400, 400, .3, .5, .08); break;
    case 'clang': [1180, 1710, 2430].forEach(q => tone('triangle', q, q * .99, .3, .16)); break;
    case 'crash': tone('sine', 90, 24, .6, 1); hiss('lowpass', 2400, 120, .5, 1); [900, 1340].forEach(q => tone('triangle', q, q * .98, .5, .2)); break;
    case 'windup': tone('sine', 130, e.key === 'charge' ? 260 : 190, .8, .3); break;
    case 'energy': tone('sine', 660, 1180, .16, .14); break;
    case 'revive': [523, 659, 880].forEach((q, i) => tone('triangle', q, q, .2, .26, i * .08)); break;
    case 'go': [784, 1047].forEach((q, i) => tone('triangle', q, q, .16, .26, i * .12)); break;
    case 'clear': [523, 659, 784, 1047, 1319].forEach((q, i) => tone('triangle', q, q, .3, .3, i * .12)); break;
    case 'wipe': [330, 262, 196].forEach((q, i) => tone('triangle', q, q * .97, .4, .3, i * .2)); break;
    case 'tap': tone('triangle', 620, 760, .05, .2); break;
  }
};
root.SOUND = S;
})(globalThis);
