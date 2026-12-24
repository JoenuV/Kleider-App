// Alles synthetisch, keine Audiodateien.
export class Sound {
  constructor() { this.on = true; }
  start() {
    if (this.c) return this.c.resume(); const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    const c = this.c = new A(), m = this.m = c.createGain(); m.gain.value = this.on ? .5 : 0; const lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 12; lim.attack.value = .002; lim.release.value = .12; m.connect(lim).connect(c.destination);
    const osc = (t, g, to) => { const o = c.createOscillator(), a = c.createGain(); o.type = t; a.gain.value = g; o.connect(a).connect(to); o.start(); return { o, a }; };
    const lp = this.lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 3; this.eg = c.createGain(); this.eg.gain.value = 0; lp.connect(this.eg).connect(m);
    this.e = [osc('sawtooth', .3, lp), osc('square', .16, lp), osc('sawtooth', .13, lp)];
    this.fg = c.createGain(); this.fg.gain.value = 0; const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 1100; fl.connect(this.fg).connect(m); this.fe = [osc('sawtooth', .3, fl), osc('square', .14, fl)];
    const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.noise = b;
    const loop = (type, f, q) => { const s = c.createBufferSource(), l = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; l.type = type; l.frequency.value = f; l.Q.value = q; g.gain.value = 0; s.connect(l).connect(g).connect(m); s.start(); return { l, g }; };
    this.sq = loop('bandpass', 1500, 9); this.sq2 = loop('bandpass', 2350, 14); this.wind = loop('lowpass', 500, .5); this.rain = loop('highpass', 2600, .4);
  }
  mute(on) { this.on = on; if (this.c) this.m.gain.setTargetAtTime(on ? .5 : 0, this.c.currentTime, .03); }
  set(rpm, load, slip, v, wet, live) {
    if (!this.c) return; const t = this.c.currentTime, s = (p, x, k = .04) => p.setTargetAtTime(x, t, k), f = 38 + rpm * 130;
    this.e.forEach((e, i) => s(e.o.frequency, f * [1, 2.01, .5][i])); s(this.lp.frequency, 350 + rpm * 1900 * (.4 + load * .6)); s(this.eg.gain, live ? .2 + load * .12 : 0, load > 1 ? .025 : .04);
    const q = live ? slip * (1 - .65 * wet) : 0; s(this.sq.g.gain, q * .55); s(this.sq2.g.gain, q * .3); s(this.sq.l.frequency, 1150 + v * 12 + Math.random() * 120); s(this.sq2.l.frequency, 1900 + v * 16 + Math.random() * 180);
    s(this.wind.g.gain, live ? v * .006 : 0); s(this.rain.g.gain, wet * .05, .3);
  }
  foe(rpm, near, dv) { if (!this.c) return; const t = this.c.currentTime, f = (44 + rpm * 140) * (1 + dv * .004); this.fe.forEach((e, i) => e.o.frequency.setTargetAtTime(f * [1, 1.99][i], t, .05)); this.fg.gain.setTargetAtTime(near * .2, t, .06); } // Motor des Gegners
  hit(f, dur, g) { if (!this.c) return; const c = this.c, s = c.createBufferSource(), l = c.createBiquadFilter(), a = c.createGain(); s.buffer = this.noise; l.type = 'lowpass'; l.frequency.value = f; a.gain.setValueAtTime(g, c.currentTime); a.gain.exponentialRampToValueAtTime(.001, c.currentTime + dur); s.connect(l).connect(a).connect(this.m); s.start(); s.stop(c.currentTime + dur); }
  horn() { if (!this.c) return; const c = this.c, t = c.currentTime, a = c.createGain(); a.gain.setValueAtTime(.0001, t); a.gain.linearRampToValueAtTime(.16, t + .03); a.gain.setValueAtTime(.16, t + .5); a.gain.exponentialRampToValueAtTime(.001, t + .7); a.connect(this.m); for (const f of [392, 494]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * .9, t + .7); o.connect(a); o.start(t); o.stop(t + .72); } }
  boom(g = .9) { if (!this.c) return; const c = this.c, o = c.createOscillator(), a = c.createGain(), t = c.currentTime; o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(38, t + .28); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.001, t + .42); o.connect(a).connect(this.m); o.start(t); o.stop(t + .45); this.hit(1400, .12, g * .6); }
  blast() { // Explosion: tiefer Schlag, langes Grollen, prasselnde Trümmer
    if (!this.c) return; const c = this.c, t = c.currentTime, o = c.createOscillator(), a = c.createGain(), s = c.createBufferSource(), l = c.createBiquadFilter(), g = c.createGain();
    o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(24, t + .9); a.gain.setValueAtTime(1.3, t); a.gain.exponentialRampToValueAtTime(.001, t + 1.1); o.connect(a).connect(this.m); o.start(t); o.stop(t + 1.15);
    s.buffer = this.noise; l.type = 'lowpass'; l.frequency.setValueAtTime(4200, t); l.frequency.exponentialRampToValueAtTime(110, t + 1.5); g.gain.setValueAtTime(1.4, t); g.gain.exponentialRampToValueAtTime(.001, t + 1.8); s.connect(l).connect(g).connect(this.m); s.start(t); s.stop(t + 1.85); setTimeout(() => this.hit(3200, .12, .25), 620); setTimeout(() => this.hit(2100, .15, .2), 840);
  }
  bang(k = 1) { // Fehlzündung: harter Knall mit kurzem Fauchen
    if (!this.c) return; const c = this.c, t = c.currentTime, s = c.createBufferSource(), l = c.createBiquadFilter(), a = c.createGain(), o = c.createOscillator(), b = c.createGain();
    s.buffer = this.noise; l.type = 'bandpass'; l.Q.value = .8; l.frequency.setValueAtTime(2600, t); l.frequency.exponentialRampToValueAtTime(320, t + .2); a.gain.setValueAtTime(1.5 * k, t); a.gain.exponentialRampToValueAtTime(.001, t + .26); s.connect(l).connect(a).connect(this.m); s.start(t, Math.random()); s.stop(t + .28);
    o.type = 'triangle'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + .12); b.gain.setValueAtTime(.9 * k, t); b.gain.exponentialRampToValueAtTime(.001, t + .16); o.connect(b).connect(this.m); o.start(t); o.stop(t + .17);
  }
  blip(fs, g = .16) { if (!this.c) return; const c = this.c; fs.forEach((f, i) => { const o = c.createOscillator(), a = c.createGain(), t = c.currentTime + i * .08; o.type = 'square'; o.frequency.value = f; a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.001, t + .16); o.connect(a).connect(this.m); o.start(t); o.stop(t + .17); }); }
}
