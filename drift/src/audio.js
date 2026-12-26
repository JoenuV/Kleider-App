import { ENGINES, engine, loop, squeal, SQUEAL } from './engine.js';
const SR = 24000, BANDS = [.1, .42, .84], clamp = (x, a, b) => Math.min(b, Math.max(a, x));
// Ein Motor im Raum: bis zu drei Klangschleifen (tief, mittel, hoch) werden nach Drehzahl überblendet, so bleibt der Klang des Auspuffs echt.
// Gas macht ihn heller und rauer, ohne Gas wird er dumpf
class Voice {
  constructor(snd, to, bands) {
    const c = snd.c; this.snd = snd; this.c = c; this.bands = bands; this.src = []; this.id = null;
    this.in = c.createGain(); this.in.gain.value = 1; const sh = c.createWaveShaper(), k = new Float32Array(513); for (let i = 0; i < 513; i++) k[i] = Math.tanh((i / 256 - 1) * 1.6); sh.curve = k;
    this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.Q.value = .9; this.lp.frequency.value = 800; this.out = c.createGain(); this.out.gain.value = 0; this.in.connect(sh).connect(this.lp).connect(this.out);
    this.pan = c.createStereoPanner?.(); if (this.pan) this.out.connect(this.pan).connect(to); else this.out.connect(to);
  }
  use(id) {
    if (id === this.id || !id) return; this.id = id; const c = this.c, t = c.currentTime, E = this.E = engine(id); for (const s of this.src) { s.g.gain.setTargetAtTime(0, t, .02); s.o.stop(t + .15); }
    this.src = this.bands.map((b) => { const o = c.createBufferSource(), g = c.createGain(), ref = E.idle + (E.red - E.idle) * b; o.buffer = this.snd.motor(id, ref); o.loop = true; g.gain.value = 0; o.connect(g).connect(this.in); o.start(); return { o, g, ref, b }; });
  }
  // rpm und load 0..1, vol = Lautstärke, bend = Doppler (1 = keiner), pan -1..1
  set(rpm, load, vol, bend = 1, pan = 0) {
    if (!this.id) return; const { E } = this, t = this.c.currentTime, n = E.idle + (E.red - E.idle) * Math.max(0, rpm), s = (p, x, k = .025) => p.setTargetAtTime(x, t, k);
    this.src.forEach((q, i) => { const lo = this.src[i - 1]?.b, hi = this.src[i + 1]?.b; let w = 1; if (lo !== undefined && rpm < q.b) w = clamp((rpm - lo) / (q.b - lo), 0, 1); if (hi !== undefined && rpm > q.b) w = clamp((hi - rpm) / (hi - q.b), 0, 1); s(q.o.playbackRate, clamp(n / q.ref * bend, .05, 8), .015); s(q.g.gain, Math.sqrt(w)); });
    s(this.in.gain, .7 + load * 1.5); s(this.lp.frequency, 420 + rpm * 900 + load * (900 + rpm * 6200)); s(this.out.gain, vol * E.gain * (.42 + load * .4 + rpm * .18)); if (this.pan) s(this.pan.pan, clamp(pan, -1, 1), .05);
  }
}
// Alles synthetisch, keine Audiodateien.
export class Sound {
  constructor() { this.on = true; this.cache = new Map(); }
  // Klangschleife eines Motors, einmal berechnet. Leise Mitfahrer brauchen nur eine
  motor(id, ref) { const key = id + Math.round(ref); let b = this.cache.get(key); if (!b) { const d = loop(engine(id), ref, SR); b = this.c.createBuffer(1, d.length, SR); b.getChannelData(0).set(d); this.cache.set(key, b); } return b; }
  start() {
    if (this.c) return this.c.resume(); const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    const c = this.c = new A(), m = this.m = c.createGain(); m.gain.value = this.on ? .5 : 0; const lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 12; lim.attack.value = .002; lim.release.value = .12; m.connect(lim).connect(c.destination);
    const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.noise = b;
    // Auto = Motor und Reifen zusammen. Ein Teil davon geht in den Hall: Häuserschlucht und Galerie werfen ihn zurück, am Strand verliert er sich
    const bus = this.bus = c.createGain(); bus.gain.value = .6; bus.connect(m); this.echo = c.createGain(); this.echo.gain.value = 0; const n = Math.round(c.sampleRate * .8), ir = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const x = ir.getChannelData(ch); let q = 0; for (let i = 0; i < n; i++) { const u = i / n; q += (Math.random() * 2 - 1 - q) * (.55 - .4 * u); x[i] = i < c.sampleRate * .012 ? 0 : q * Math.exp(-u * 6); } } const cv = c.createConvolver(); cv.buffer = ir; bus.connect(this.echo).connect(cv).connect(m);
    this.me = new Voice(this, bus, BANDS); this.other = new Voice(this, bus, [.45]);
    const gain = (to) => { const g = c.createGain(); g.gain.value = 0; g.connect(to); return g; }, osc = (type, to) => { const o = c.createOscillator(); o.type = type; o.connect(to); o.start(); return o; };
    this.tg = gain(bus); this.turbo = osc('sine', this.tg); this.wg = gain(bus); this.whine = osc('triangle', this.wg); this.hg = gain(bus); this.hum = [osc('triangle', this.hg), osc('sine', this.hg)];
    const side = c.createStereoPanner?.(); this.side = side; const tyre = c.createGain(); if (side) tyre.connect(side).connect(bus); else tyre.connect(bus);
    const loops = (type, f, q, to = m) => { const s = c.createBufferSource(), l = c.createBiquadFilter(), g = gain(to); s.buffer = b; s.loop = true; l.type = type; l.frequency.value = f; l.Q.value = q; s.connect(l).connect(g); s.start(0, Math.random() * 2); return { l, g }; };
    const sd = squeal(SR), sb = this.sb = c.createBuffer(1, sd.length, SR); sb.getChannelData(0).set(sd); this.sq = [0, 1.1].map((at) => { const o = c.createBufferSource(), g = gain(tyre); o.buffer = sb; o.loop = true; o.connect(g); o.start(0, at); return { o, g }; }); this.tyre = tyre;
    this.scrub = loops('bandpass', 420, .8, tyre); this.spray = loops('highpass', 1500, .5, tyre); this.grit = loops('bandpass', 1300, .6, tyre); this.roll = loops('lowpass', 190, .6); this.wind = loops('bandpass', 700, .4); this.rain = loops('highpass', 2600, .4);
  }
  // Motoren der anderen Autos nacheinander vorbereiten, damit es beim Fahren nicht ruckelt
  warm(ids) { if (!this.c) return; const l = [...new Set(ids)].filter((id) => ENGINES[id]); const next = () => { const id = l.pop(); if (!id) return; const E = engine(id); this.motor(id, E.idle + (E.red - E.idle) * .45); setTimeout(next, 90); }; setTimeout(next, 90); }
  mute(on) { this.on = on; if (this.c) this.m.gain.setTargetAtTime(on ? .5 : 0, this.c.currentTime, .03); }
  // Jedes Bild: Motor M und Reifen T (engine.js) in Klang umsetzen. ev = Ereignisse der beiden, o: v, wet, air, room (Hall 0..1), live
  drive(dt, M, T, ev, o) {
    if (!this.c) return; const t = this.c.currentTime, s = (p, x, k = .035) => p.setTargetAtTime(x, t, k), k = o.live ? 1 : 0, E = M.E; if (k) this.me.use(M.id); this.me.set(M.rpm, M.load, k * .62);
    s(this.turbo.frequency, 2600 + M.boost * 5200 + M.rpm * 1500, .06); s(this.tg.gain, k * (E.turbo ?? 0) * M.boost ** 2 * .022); s(this.whine.frequency, (E.idle + (E.red - E.idle) * M.rpm) / 60 * 11.5); s(this.wg.gain, k * (E.whine ?? 0) * (.02 + M.load * M.rpm * .1));
    s(this.hum[0].frequency, 92 + o.v * 1.6, .1); s(this.hum[1].frequency, 278 + o.v * 5, .1); s(this.hg.gain, k * (E.hum ?? 0) * (o.air ? .16 : 0), .15);
    const cry = k * T.cry; this.sq.forEach((q, i) => { s(q.o.playbackRate, T.pitch * [1, 1.19][i] * (E.mass > 1.2 ? .74 : 1)); s(q.g.gain, cry * [1.05, .7 * T.cry][i], .03); });
    s(this.scrub.g.gain, k * T.scrub * 1.1); s(this.scrub.l.frequency, 300 + o.v * 9); s(this.spray.g.gain, k * T.spray * .16); s(this.spray.l.frequency, 1700 - T.spray * 800); s(this.grit.g.gain, k * T.grit * (.45 + Math.random() * .4), .02); s(this.grit.l.frequency, 700 + Math.random() * 1300, .02);
    s(this.roll.g.gain, k * T.roll * .4); s(this.wind.g.gain, k * (o.v / 60) ** 2 * .16, .1); s(this.wind.l.frequency, 420 + o.v * 11, .1); s(this.rain.g.gain, o.wet * .05, .3); s(this.echo.gain, k * o.room, .25); if (this.side) s(this.side.pan, T.pan, .05);
    if (!k) return; for (const e of ev) { if (e === 'up') { if (E.turbo && M.boost > .35) this.sigh(E.turbo * M.boost); if (E.crack > .6 && M.rpm > .7) this.pop(.5 * E.crack); } if (e === 'lift') { this.over = .9 * M.rpm; if (E.turbo && M.boost > .3) this.sigh(E.turbo * M.boost, true); } if (e === 'break') this.chirp(.55 * (1 - o.wet) * (1 - T.grit), 1.25); if (e === 'swing') this.chirp(.75 * (1 - o.wet) * (1 - T.grit), 1.1); }
    if (this.over > 0) { this.over -= dt; if (M.load > .4) this.over = 0; else if (Math.random() < dt * 16 * (E.crack ?? 0) * M.rpm) this.pop(.25 + Math.random() * .5); } // Schubknallen, wenn man bei hoher Drehzahl vom Gas geht
  }
  // Das nächste andere Auto: dv = wie schnell es näher kommt (m/s), pan = Seite
  foe(id, rpm, load, near, dv, pan) { if (!this.c) return; if (near > .001 && id) this.other.use(id); this.other.set(rpm, load, near * .5, clamp(1 + dv / 280, .7, 1.45), pan); }
  sigh(k, flutter) { // Turbo bläst ab; geht man ganz vom Gas, flattert es
    const c = this.c, t = c.currentTime, s = c.createBufferSource(), l = c.createBiquadFilter(), a = c.createGain(), d = flutter ? .42 : .24; s.buffer = this.noise; l.type = 'bandpass'; l.Q.value = 1.6; l.frequency.setValueAtTime(4200, t); l.frequency.exponentialRampToValueAtTime(1300, t + d); a.gain.setValueAtTime(.0001, t); a.gain.linearRampToValueAtTime(.3 * k, t + .012);
    if (flutter) for (let i = 1; i < 8; i++) { a.gain.linearRampToValueAtTime(.05 * k * (1 - i / 9), t + i * .05 - .018); a.gain.linearRampToValueAtTime(.3 * k * (1 - i / 9), t + i * .05); } a.gain.exponentialRampToValueAtTime(.0005, t + d); s.connect(l).connect(a).connect(this.bus); s.start(t, Math.random()); s.stop(t + d + .02);
  }
  pop(k) { const c = this.c, t = c.currentTime, s = c.createBufferSource(), l = c.createBiquadFilter(), a = c.createGain(); s.buffer = this.noise; l.type = 'bandpass'; l.Q.value = 1.1; l.frequency.value = 380 + Math.random() * 900; a.gain.setValueAtTime(.9 * k, t); a.gain.exponentialRampToValueAtTime(.001, t + .06); s.connect(l).connect(a).connect(this.bus); s.start(t, Math.random()); s.stop(t + .07); }
  chirp(k, r) { if (k < .05) return; const c = this.c, t = c.currentTime, s = c.createBufferSource(), a = c.createGain(); s.buffer = this.sb; s.playbackRate.setValueAtTime(r * 1.15, t); s.playbackRate.exponentialRampToValueAtTime(r * .85, t + .2); a.gain.setValueAtTime(.0001, t); a.gain.linearRampToValueAtTime(.5 * k, t + .015); a.gain.exponentialRampToValueAtTime(.001, t + .22); s.connect(a).connect(this.tyre); s.start(t, Math.random() * 2); s.stop(t + .24); }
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
