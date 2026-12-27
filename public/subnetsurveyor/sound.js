// All sound is synthesized here with Web Audio, so there are no audio files. Each effect is (ctx, out, t).
{
// One quack: a buzzy source through two nasal formants, with the pitch falling as the beak closes.
function quack(ctx, out, t, { from, to, len, vol, rough }) {
  const o = ctx.createOscillator(), o2 = ctx.createOscillator(), env = ctx.createGain(), mix = ctx.createGain();
  o.type = 'sawtooth'; o2.type = 'square'; o2.detune.value = 14;
  for (const x of [o, o2]) { x.frequency.setValueAtTime(from * .82, t); x.frequency.linearRampToValueAtTime(from, t + len * .18); x.frequency.exponentialRampToValueAtTime(to, t + len); x.connect(mix); x.start(t); x.stop(t + len + .03); }
  mix.gain.value = .5;
  if (rough) { const am = ctx.createOscillator(), d = ctx.createGain(); am.type = 'square'; am.frequency.value = rough; d.gain.value = .22; am.connect(d).connect(mix.gain); am.start(t); am.stop(t + len + .03); }
  for (const [hz, q, g] of [[1050, 5, 1], [1900, 6, .75], [3000, 7, .3]]) {
    const b = ctx.createBiquadFilter(), v = ctx.createGain(); b.type = 'bandpass'; b.Q.value = q; v.gain.value = g;
    b.frequency.setValueAtTime(hz * .7, t); b.frequency.linearRampToValueAtTime(hz * 1.1, t + len * .3); b.frequency.linearRampToValueAtTime(hz * .8, t + len); mix.connect(b).connect(v).connect(env); }
  env.gain.setValueAtTime(.0001, t); env.gain.exponentialRampToValueAtTime(vol, t + .018); env.gain.setValueAtTime(vol, t + len * .55); env.gain.exponentialRampToValueAtTime(.0001, t + len); env.connect(out);
}
function note(ctx, out, t, hz, len, vol, type) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = hz;
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(vol * .45, t + len * .6); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .02);
}
function step(ctx, out, t, vol) {       // a soft footstep: filtered noise
  const n = Math.floor(ctx.sampleRate * .05), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'bandpass'; f.frequency.value = 1700; g.gain.value = vol; s.buffer = b; s.connect(f).connect(g).connect(out); s.start(t);
}
const hz = m => 440 * 2 ** ((m - 69) / 12), E8 = .19;  // MIDI number to frequency, and the length of an eighth note
const LEAD = [[67, 1], [72, 1], [74, 1], [76, 2], [79, 1], [81, 1], [79, 1], [76, 1], [79, 3], [77, 1], [76, 1], [74, 1], [72, 3]];
const BASS = [[48, 0], [55, 2], [52, 4], [53, 6], [57, 8], [48, 9], [55, 11], [55, 12], [48, 15]], EIGHTHS = 18;
const FX = {
  happy(c, o, t) { quack(c, o, t, { from: 300, to: 245, len: .15, vol: 0.80 }); quack(c, o, t + .2, { from: 385, to: 300, len: .22, vol: 0.88 }); },
  angry(c, o, t) { quack(c, o, t, { from: 205, to: 150, len: .2, vol: 0.96, rough: 44 }); quack(c, o, t + .25, { from: 195, to: 140, len: .2, vol: 0.96, rough: 44 }); quack(c, o, t + .5, { from: 215, to: 105, len: .42, vol: 1.04, rough: 38 }); },
  journey(c, o, t) { let e = 0; for (const [m, n] of LEAD) { note(c, o, t + e * E8, hz(m), n * E8 * .95, .2, 'triangle'); note(c, o, t + e * E8, hz(m + 12), n * E8 * .5, .035, 'square'); e += n; }
    for (const [m, at] of BASS) note(c, o, t + at * E8, hz(m), E8 * 1.8, .17, 'triangle'); for (const m of [60, 64, 67]) note(c, o, t + 15 * E8, hz(m), E8 * 3, .06, 'triangle'); for (let i = 0; i < EIGHTHS - 2; i += 1.5) step(c, o, t + i * E8, .3); },
  // the journey tune again, then higher with harmony and drums, then a last chord and two quacks
  finale(c, o, t) { const e8 = .17, play = (at, up, vol) => { let e = at; for (const [m, n] of LEAD) { note(c, o, t + e * e8, hz(m + up), n * e8 * .95, vol, 'triangle'); note(c, o, t + e * e8, hz(m + up + 12), n * e8 * .5, .03, 'square'); if (up) note(c, o, t + e * e8, hz(m + up - (m % 12 === 0 || m % 12 === 7 ? 5 : 3)), n * e8 * .9, .07, 'triangle'); e += n; }
      for (const [m, b] of BASS) note(c, o, t + (at + b) * e8, hz(m + up), e8 * 1.8, .15, 'triangle'); };
    [60, 64, 67, 72].forEach((m, i) => note(c, o, t + i * .11, hz(m), .3, .15, 'triangle')); const s = 4; play(s, 0, .18); play(s + 18, 5, .2);
    for (let i = 0; i < 36; i += 1.5) step(c, o, t + (s + i) * e8, i >= 18 ? .45 : .25);
    const z = t + (s + 36) * e8; [[65, 0], [69, .12], [72, .24], [77, .36]].forEach(([m, d]) => note(c, o, z + d, hz(m), 1.5 - d, .11, 'triangle')); note(c, o, z, hz(41), 1.5, .16, 'triangle'); FX.happy(c, o, z + 1.1); },
  ok(c, o, t) { [660, 880].forEach((h, i) => note(c, o, t + i * .08, h, .15, .12, 'triangle')); },
  no(c, o, t) { [220, 180].forEach((h, i) => note(c, o, t + i * .08, h, .15, .14, 'triangle')); },
  win(c, o, t) { [523, 659, 784, 1046].forEach((h, i) => note(c, o, t + i * .09, h, .2, .14, 'triangle')); },
};
let ctx = null, out = null;
window.Sound = { FX, journeyMs: EIGHTHS * E8 * 1000,
  play(name) { if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); this.stop(); out = ctx.createGain(); out.gain.value = .8; out.connect(ctx.destination); FX[name](ctx, out, ctx.currentTime + .03); this.last = name; } catch (e) {} },
  stop() { if (out) { try { const g = out; g.gain.setTargetAtTime(0, ctx.currentTime, .015); setTimeout(() => g.disconnect(), 120); } catch (e) {} out = null; } } };
}
