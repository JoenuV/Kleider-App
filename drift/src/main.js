import * as THREE from 'three';
import { Track, HALF_W } from './track.js';
import { CARS, newCar, step, newRun, score, GATE } from './physics.js';
import { U } from './shader.js';
import { buildCar } from './car.js';
import { World, sky } from './world.js';
import { Puffs, Ribbon, Skids, Rain, Flame } from './fx.js';
import { Overlay } from './overlay.js';
import { Sound } from './audio.js';
import { Pixel } from './pixel.js';

const $ = (id) => document.getElementById(id), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('nightpass.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('nightpass.' + k, JSON.stringify(v)); } catch { /* privat */ } } };
const num = (n) => Math.round(n).toLocaleString('en-US');

function boot() {
  THREE.ColorManagement.enabled = false;
  const gl = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' });
  gl.outputColorSpace = THREE.LinearSRGBColorSpace;
  gl.setClearColor(0x050a1a); const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .1, 900), dome = sky(); scene.add(dome);
  const world = new World(scene), puffs = new Puffs(scene), skids = new Skids(scene), rain = new Rain(scene), flames = [0, 1].map(() => new Flame(scene)), trails = [0, 1].map(() => new Ribbon(scene)), ink = new Overlay($('ink')), snd = new Sound();
  const models = CARS.map((c) => { const m = buildCar(c.id); m.root.visible = false; scene.add(m.root); return m; });

  let sel = clamp(store.get('auto', 0), 0, CARS.length - 1), wet = store.get('regen', false), mode = 'garage', track, car, run, model, acc = 0, last = 0, cama = 0, roll = 0, shake = 0, count = 0, orb = 2.5, tilt = .19, spin = 0, idle = 9, held = null, burn = 0, launch = 0, fire = 0, blast = 0, flared = false, slow = 0, frames = 0, ratio = Math.min(devicePixelRatio || 1, 2), smokeT = 0, rumble = 0, gear = 1, boosted = false;
  const pixel = new Pixel(); let px = store.get('pixel', false), popK = 0;
  const input = { steer: 0, drift: false, brake: false }, keys = new Set();

  function resize() { const w = innerWidth, h = innerHeight; cam.aspect = w / h; document.body.classList.toggle('px', px);
    if (px) { // rund 160 Bildpunkte auf der kurzen Seite, hochskaliert wird per CSS
      const dpr = devicePixelRatio || 1, cell = Math.max(1, Math.round((Math.min(w, h) * dpr) / 160)) / dpr, lw = Math.round(w / cell), lh = Math.round(h / cell);
      gl.setPixelRatio(1); gl.setSize(lw, lh, false); pixel.rt.setSize(lw, lh); puffs.m.uniforms.uS.value = lh * .8; ink.size(w, h, 1 / cell); return;
    }
    gl.setPixelRatio(ratio); gl.setSize(w, h, false); puffs.m.uniforms.uS.value = h * ratio * .8; ink.size(w, h, Math.min(ratio, 1.5)); }
  const draw = () => (px ? pixel.render(gl, scene, cam) : gl.render(scene, cam));
  function setup(seed) {
    track = new Track(seed); car = newCar(track, CARS[sel], wet); run = newRun(wet); U.uWet.value = wet ? 1 : 0; rain.o.visible = wet;
    U.uFog.value.set(wet ? 0x101a30 : 0x0c1832); world.reset(track); trails.forEach((t) => t.clear()); skids.clear(); ink.clear(); cama = 0; roll = 0; boosted = false; pose(0); hud();
  }
  function pose(dt) {
    if (mode === 'garage') { car.d = -2.4; const p = track.at(car.s); car.x = p.x + Math.cos(p.a) * car.d; car.z = p.z + Math.sin(p.a) * car.d; }
    model = models[sel]; models.forEach((m, i) => (m.root.visible = i === sel));
    const p = track.at(car.s), g = (track.at(car.s + 2).y - p.y) / 2, h = car.phi + car.beta, r = model.root;
    r.rotation.order = 'YXZ'; r.position.set(car.x, p.y, car.z); r.rotation.set(Math.atan(g * Math.cos(h - p.a)), -h, 0);
    model.body.rotation.z = clamp(car.beta * .09 + car.steer * car.v * .0012, -.1, .1); model.body.rotation.x = (car.braking ? -.025 : .008) + launch * .035; if (burn) model.body.rotation.z += (Math.random() - .5) * .014 * burn;
    for (const w of model.wheels) { w.sp.rotation.x -= ((car.v / .31) * (w.front ? 1 : car.drift ? 1.5 : 1) + (w.front ? 0 : burn * 60)) * dt; if (w.front) w.st.rotation.y = -(car.drift ? -car.beta * .75 + car.steer * .1 : car.steer * .4); }
    popK += (1 - popK) * (1 - Math.exp(-dt * 5)); model.pop?.(Math.max(0, popK));
    model.brake(car.braking || mode === 'garage'); r.updateMatrixWorld();
    U.uCar.value.set(car.x, p.y, car.z); U.uF.value.set(Math.sin(h), g, -Math.cos(h)); U.uR.value.set(Math.cos(h), 0, Math.sin(h)); U.uBrake.value += ((car.braking ? 1 : 0) - U.uBrake.value) * .3;
  }
  function camera(dt) {
    const port = cam.aspect < 1, p = car;
    if (mode === 'garage') {
      // rundum drehbar: der Finger führt, danach Schwung, nach kurzer Pause dreht es von selbst weiter
      idle += dt; if (held === null) { orb += spin * dt; spin *= Math.exp(-dt * 3); orb += dt * .22 * clamp((idle - 1.5) / 1.5, 0, 1); }
      const R = port ? 8.1 : 7.4, x = Math.sin(orb), z = Math.cos(orb), sx = port ? 0 : 1.9; cam.fov = port ? 56 : 42; cam.up.set(0, 1, 0);
      cam.position.set(p.x + x * R * Math.cos(tilt), p.y + .3 + R * Math.sin(tilt) + Math.max(0, -x) * .8, p.z - z * R * Math.cos(tilt)); cam.lookAt(p.x - z * sx, p.y + (port ? -.8 : .45), p.z - x * sx - z * (port ? 0 : .2));
    } else {
      const k = 1 - Math.exp(-dt * 6.5), v = car.v / 45; cama += (car.phi + car.beta * .12 - cama) * k; roll += (car.beta * -.13 - roll) * (1 - Math.exp(-dt * 4)); shake *= Math.exp(-dt * 7);
      const R = (port ? 5.9 : 5.6) + v * .7, H = port ? 3.05 : 2.5, s = Math.sin(cama), c = Math.cos(cama), j = ink.calm ? 0 : shake + (car.boost > 0 ? .03 : 0), n = () => (Math.random() - .5) * j;
      const side = clamp(-car.d * .12, -.6, .6); cam.position.set(p.x - s * R + c * side + n(), p.y + H + n(), p.z + c * R + s * side + n()); cam.up.set(c * Math.sin(roll), Math.cos(roll), s * Math.sin(roll));
      aim.set(p.x + s * 3.2, p.y + (port ? -.05 : .55), p.z - c * 3.2); if (mode === 'count' && !ink.calm) return intro(port);
      cam.lookAt(aim); cam.fov += ((port ? 64 : 50) + v * 11 + (car.boost > 0 ? 6 : 0) - cam.fov) * k;
    }
    settle();
  }
  const aim = new THREE.Vector3(), eye = new THREE.Vector3(), at3 = new THREE.Vector3();
  function settle() {
    cam.updateProjectionMatrix(); dome.position.set(cam.position.x, cam.position.y + 14, cam.position.z); U.uCam.value.copy(cam.position);
  }

  // Countdown als Manga-Panels: 3 Scheinwerfer klappen auf, 2 durchdrehendes Hinterrad, 1 Rauch von hinten und Sprung in die Fahrkamera.
  // Jede Einstellung schlägt mit Weitwinkel ein und zieht sich dann zusammen.
  function intro(port) {
    const s = Math.sin(car.phi), c = Math.cos(car.phi), y = track.at(car.s).y, t = clamp(Math.ceil(count) - count, 0, 1), e = 1 - (1 - t) ** 3, imp = Math.exp(-t * 11), set = (v, f, r, h) => v.set(car.x + s * f + c * r, y + h, car.z - c * f + s * r); let fov, lean;
    if (count > 2) { set(eye, 5.3 - e * .9, -2.5 + e * .8, .3 + t * .1); set(at3, 1, port ? -.1 : 0, port ? 1.15 : .95); fov = port ? 66 : 44; lean = -.15 + t * .04; }
    else if (count > 1) { const x = port ? Math.sign(model.pipes[0][0]) : 1; set(eye, -4.7 + e * .75 + t * .25, x * (2.05 - e * .3), .5); set(at3, -1.7, x * .3, port ? 1 : .74); fov = port ? 62 : 44; lean = x * (.13 - t * .04); }
    else { const q = t * t * t, x = Math.sign(model.pipes[0][0]); set(eye, -5 + e * .5, x * 3, 1.1); set(at3, 0, x * .1, port ? 1.35 : 1.05); eye.lerp(cam.position, q); at3.lerp(aim, q); fov = (port ? 60 : 44) + q * (port ? 4 : 6); lean = x * .12 * (1 - q); }
    const j = () => (Math.random() - .5) * (imp * .16 + burn * .018 + (ink.calm ? 0 : shake * .07)); cam.position.copy(eye); cam.position.x += j(); cam.position.y += j(); cam.up.set(c * Math.sin(lean), Math.cos(lean), s * Math.sin(lean)); cam.lookAt(at3); cam.fov = Math.min(105, fov * (1 + imp * .6)); settle();
    if (count > 2 && t > .34 && !flared) { // die Scheinwerfer sind offen: kurz aufblitzen
      flared = true; snd.hit(3200, .08, .5); cam.updateMatrixWorld(); const [ex, ey, ez] = model.eyes ?? [.54, .69, -1.88]; for (const x of [-ex, ex]) { v3.set(x, ey, ez).applyMatrix4(model.root.matrixWorld).project(cam); ink.star((v3.x + 1) / 2 * W(), (1 - v3.y) / 2 * Hh(), near(.3), .4); }
    }
  }
  // Ein Schlag des Countdowns: Zahl, Farbbalken, Blitz, Paukenschlag
  function beat(n) {
    document.body.dataset.beat = n; txt('count', n ? String(n) : 'Go!'); txt('cap', n === 3 ? CARS[sel].name : n === 2 ? CARS[sel].kind : '');
    for (const id of ['count', 'fx']) { const l = $(id).classList; l.remove('on'); void $(id).offsetWidth; l.add('on'); }
    snd.boom(n ? .8 : 1); snd.blip(n ? [330 + (3 - n) * 55] : [660, 880, 1320], .1); navigator.vibrate?.(n ? 25 : 70);
  }
  // Gasstösse im Stand: Drehzahl 0..1.1 über den Countdown, wroom-wroom bei 3 und 2, Begrenzer bei 1
  const vroom = (t, a, up = .11, down = .15) => (t < a ? 0 : t < a + up ? (t - a) / up : Math.exp(-(t - a - up) / down));
  const revving = () => { const t = Math.ceil(count) - count; return count > 2 ? .14 + .66 * Math.max(vroom(t, .1), vroom(t, .5)) : count > 1 ? .16 + .92 * Math.max(vroom(t, .06), vroom(t, .48, .15)) : Math.min(1, .3 + t * 5) * .96 + (t > .14 && (t * 12) % 1 > .5 ? .1 : 0); };
  // Knall und Stichflamme genau dann, wenn das Gas weggeht
  const BLASTS = [[2.72, .5], [2.3, .6], [1.79, 1], [1.33, 1.25], [.82, .6], [.66, .7], [.5, .6], [.34, .8], [.18, .7]];
  function bang(k) { fire = k; snd.bang(Math.min(1, k * .75) * .55); if (!ink.calm) shake = Math.max(shake, k * .3); const s = Math.sin(car.phi), c = Math.cos(car.phi); for (const q of model.pipes) for (let i = 0; i < 5 * k; i++) { v3.set(q[0], q[1], q[2] + .1).applyMatrix4(model.body.matrixWorld); const b = 2 + Math.random() * 5, o = (Math.random() - .5) * 3; puffs.emit(v3.x, v3.y, v3.z, { size: .05 + Math.random() * .06, grow: 0, spark: 1, g: 8, vy: .5 + Math.random() * 2.2, max: .45, vx: -s * b + c * o, vz: c * b + s * o }); } }
  function exhaust(dt) {
    if (mode === 'count') while (blast < BLASTS.length && count <= BLASTS[blast][0]) { const [at, k] = BLASTS[blast++]; bang(k); if (at < 2 && at > 1) { ink.shout(['BU', 'O', 'N'], W() * (cam.aspect < 1 ? .25 : .86), Hh() * (cam.aspect < 1 ? .375 : .5), near(k > 1.1 ? .19 : .15), k > 1.1 ? -.1 : .06, .36); } }
    if (launch > .35) fire = Math.max(fire, launch * 1.45); fire *= Math.exp(-dt * 7.5); if (fire < .04) fire = 0; U.uFire.value = Math.min(1, fire); flames.forEach((f, i) => f.update(dt, fire, model.pipes[i], model.body));
  }
  // Reifen drehen im Stand durch (1..0) und beim Losfahren (launch 1..0)
  function burnout(dt) {
    burn = mode === 'count' && count < 1.2 ? 1 : 0; if (launch > 0) launch = Math.max(0, launch - dt * 1.1); const k = Math.max(burn, launch), far = count < 1 && !launch; if (!k || (smokeT -= dt) > 0) return; smokeT = .03;
    const s = Math.sin(car.phi), c = Math.cos(car.phi); for (const w of [2, 3]) { v3.setFromMatrixPosition(model.wheels[w].st.matrixWorld); const side = w === 2 ? -1 : 1, b = 2.5 + Math.random() * 3.5, o = side * (far && side === Math.sign(model.pipes[0][0]) ? .1 : .3 + Math.random() * 1.1); puffs.emit(v3.x - s * .3, v3.y - .12, v3.z + c * .3, { size: .3 + Math.random() * .25, grow: (wet ? 1.5 : 2.1) * (far ? .7 : 1), max: .5 + Math.random() * .3, vy: .5 + Math.random() * .9, vx: -s * b + c * o, vz: c * b + s * o }); }
  }
  const v3 = new THREE.Vector3();
  function effects(dt) {
    const h = car.phi + car.beta, rx = Math.cos(h), rz = Math.sin(h), slip = car.drift ? Math.abs(car.beta) : 0, lit = clamp((car.v - 14) / 22, 0, 1) * (.45 + slip) + (car.braking ? .3 : 0);
    model.lamps.forEach((l, i) => { v3.copy(l).applyMatrix4(model.body.matrixWorld); trails[i].update(v3, rx, rz, Math.min(1, lit)); });
    const skid = launch > .25 || car.drift || (car.braking && car.v > 6); smokeT -= dt;
    [2, 3].forEach((w, i) => {
      v3.setFromMatrixPosition(model.wheels[w].st.matrixWorld); v3.y = track.at(car.s - 1.2).y + .02; skids.add(i, skid ? v3 : null, rx, rz);
      if (skid && smokeT <= 0) puffs.emit(v3.x, v3.y + .2, v3.z, { size: .45 + Math.random() * .3, grow: wet ? 1.1 : 2.1, max: wet ? .45 : .85, vx: Math.sin(car.phi) * car.v * .25 + (Math.random() - .5) * 2, vz: -Math.cos(car.phi) * car.v * .25 + (Math.random() - .5) * 2 });
      else if (wet && car.v > 15 && smokeT <= 0) puffs.emit(v3.x, v3.y + .1, v3.z, { size: .25, grow: 1.3, max: .3, vy: 1, vx: Math.sin(car.phi) * car.v * .5, vz: -Math.cos(car.phi) * car.v * .5 });
    }); if (smokeT <= 0) smokeT = .035;
    if (car.touch && car.v > 8) { const p = track.at(car.s + car.touchAt), sd = car.touch; for (let i = 0; i < (car.hit ? 14 : 1); i++) puffs.emit(p.x + Math.cos(p.a) * sd * (HALF_W - .1), p.y + .5, p.z + Math.sin(p.a) * sd * (HALF_W - .1), { size: .07 + Math.random() * .07, grow: 0, spark: 1, g: 9, vy: 1 + Math.random() * 3, max: .5, vx: Math.sin(p.a) * car.v * .6 - Math.cos(p.a) * sd * Math.random() * 4, vz: -Math.cos(p.a) * car.v * .6 - Math.sin(p.a) * sd * Math.random() * 4 }); }
  }
  const W = () => innerWidth, Hh = () => innerHeight, near = (f) => (Math.min(W(), Hh()) * f);
  let wasDrift = 0;
  function events(ev) {
    if (car.drift && car.drift !== wasDrift) { const L = car.drift > 0; ink.shout(['GI', 'YA', 'A'], W() * (L ? .33 : .67), Hh() * .33, near(.2), L ? -.22 : .16, .9); }
    wasDrift = car.drift;
    if (car.hit) { shake = Math.min(1, car.hit * .09); snd.hit(700, .35, Math.min(1, car.hit * .12)); if (car.hit > 4) ink.shout(['GA', 'N'], W() * .5, Hh() * .33, near(.3), -.12, .7); navigator.vibrate?.(40); }
    if (car.boost > 0 && !boosted) { ink.shout(['DO', 'DO', 'DO'], W() * .5, Hh() * .27, near(.18), -.14, .9); snd.hit(2400, .3, .25); } boosted = car.boost > 0;
    for (const e of ev) {
      if (e === 'gate') { toast('+' + Math.round(run.added) + ' s'); snd.blip([660, 880, 1320]); }
      if (e === 'bank') { toast('+' + num(run.banked)); snd.blip([880, 1175], .1); }
      if (e === 'lost') toast('Chain lost');
      if (e === 'mult') { snd.blip([520 + run.mult * 90], .09); $('mult').classList.remove('pop'); void $('mult').offsetWidth; $('mult').classList.add('pop'); }
    }
  }
  let tt; function toast(s) { const t = $('toast'); t.textContent = s; t.classList.remove('show'); void t.offsetWidth; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 1300); }

  const ticks = Array.from({ length: 16 }, () => $('rev').appendChild(document.createElement('i')));
  const txt = (id, s) => { const e = $(id); if (e.textContent !== s) e.textContent = s; };
  function revs() { const u = car.v / (car.spec.top + 5) * 5, g = Math.min(5, 1 + Math.floor(u)); const inG = u - (g - 1); gear = car.v < 1 ? 'N' : g; return clamp((g === 1 ? .12 + inG * .88 : .5 + inG * .5) + (car.drift ? .12 : 0), .1, 1); }
  function hud() {
    const r = mode === 'count' ? revving() : revs(), n = Math.round(r * 16); txt('kmh', String(Math.round(car.v * 3.6))); txt('gear', String(gear)); ticks.forEach((t, i) => t.classList.toggle('on', i < n));
    txt('time', run.time.toFixed(1)); $('time').parentElement.classList.toggle('low', run.time < 8 && mode === 'drive'); txt('score', num(run.score)); txt('dist', num(Math.max(0, run.gate - car.s)) + ' m');
    const on = run.chain > 0; $('chain').classList.toggle('on', on); if (on) { txt('mult', 'x' + run.mult); txt('pts', num(run.chain)); txt('deg', Math.round(Math.abs(car.beta) * 57.3) + '°'); }
    const c = track.corners.find((c) => c.end - 10 > car.s), d = c ? c.s - car.s : 999, show = mode === 'drive' && d < 130; $('note').classList.toggle('on', show);
    if (show) { $('arrow').style.transform = `scaleX(${c.dir})`; txt('kind', c.turn > 1.75 ? 'Hairpin' : c.radius < 58 ? 'Tight' : c.radius < 80 ? 'Medium' : 'Wide'); txt('in', d > 0 ? Math.round(d / 10) * 10 + ' m' : 'now'); }
  }

  // Garage
  const STAT = ['Speed', 'Accel', 'Grip', 'Drift'];
  function garage() {
    mode = 'garage'; document.body.dataset.mode = mode; document.body.classList.remove('intro', 'wait'); launch = burn = fire = 0; for (const id of ['count', 'fx']) $(id).classList.remove('on'); setup(store.get('strecke', 5)); const c = CARS[sel]; txt('name', c.name); document.body.classList.toggle('long', c.name.length > 8); txt('kindc', c.kind); txt('info', c.note);
    $('stats').innerHTML = STAT.map((s, i) => `<div><span>${s}</span><b role="img" aria-label="${c.stats[i]} out of 10">${Array.from({ length: 10 }, (_, k) => `<i class="${k < c.stats[i] ? 'on' : ''}"></i>`).join('')}</b></div>`).join('');
    $('dry').setAttribute('aria-pressed', !wet); $('wet').setAttribute('aria-pressed', wet); const b = store.get('best', {})[key()]; txt('best', b ? 'Best ' + num(b.score) + ' points, ' + (b.m / 1000).toFixed(1) + ' km' : 'No best run with this setup yet');
    store.set('auto', sel); store.set('regen', wet);
  }
  const key = () => CARS[sel].id + (wet ? '-regen' : '');
  const pick = (d) => { popK = -.6; idle = 0; sel = (sel + d + CARS.length) % CARS.length; garage(); snd.blip([440], .08); };
  function go() {
    snd.start(); setup((Math.random() * 1e9) | 0); mode = 'count'; document.body.dataset.mode = 'drive'; count = 3; popK = -2; flared = false; launch = fire = blast = 0; document.body.classList.add('intro', 'wait'); beat(3); const runs = store.get('fahrten', 0); store.set('fahrten', runs + 1); $('hint').classList.toggle('on', runs < 3); input.steer = 0; input.drift = input.brake = false; release();
  }
  function finish() {
    mode = 'end'; document.body.dataset.mode = 'end'; release(); const all = store.get('best', {}), b = all[key()], rec = !b || run.score > b.score; if (rec) { all[key()] = { score: run.score, m: car.s }; store.set('best', all); }
    txt('endt', rec ? 'New best' : 'Out of time'); txt('ends', num(run.score));
    const rows = [['Distance', (car.s / 1000).toFixed(2) + ' km'], ['Best chain', num(run.bestChain)], ['Top speed', Math.round(run.top * 3.6) + ' km/h'], [rec ? 'Car' : 'Best', rec ? CARS[sel].name : num(b.score)]];
    $('endl').innerHTML = rows.map(([a, c]) => `<div><dt>${a}</dt><dd>${c}</dd></div>`).join(''); snd.blip(rec ? [660, 880, 1100, 1320] : [440, 330, 220]);
  }
  function pause(on) { if (on && (mode === 'drive' || mode === 'count')) { pause.was = mode; mode = 'pause'; document.body.dataset.mode = 'pause'; release(); } else if (!on && mode === 'pause') { mode = pause.was; document.body.dataset.mode = 'drive'; last = 0; } }
  $('prev').onclick = () => pick(-1); $('next').onclick = () => pick(1); $('dry').onclick = () => { wet = false; garage(); }; $('wet').onclick = () => { wet = true; snd.start(); garage(); };
  $('go').onclick = $('again').onclick = $('restart').onclick = go; $('home').onclick = $('quit').onclick = garage; $('pause').onclick = () => pause(true); $('resume').onclick = () => { snd.start(); pause(false); };
  const muted = () => { snd.mute(!store.get('stumm', false)); $('mute').setAttribute('aria-pressed', store.get('stumm', false)); $('mute').setAttribute('aria-label', store.get('stumm', false) ? 'Turn sound on' : 'Turn sound off'); };
  $('mute').onclick = () => { store.set('stumm', !store.get('stumm', false)); muted(); }; muted();
  const look = () => $('pixel').setAttribute('aria-pressed', px); look();
  $('pixel').onclick = () => { px = !px; store.set('pixel', px); look(); resize(); draw(); snd.blip(px ? [330, 660] : [660, 330], .08); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(true); snd.c?.suspend(); } else if (mode !== 'pause') snd.c?.resume(); });
  // Garage: Auto mit dem Finger drehen, hoch und runter ändert die Blickhöhe
  let ox = 0, oy = 0, ot = 0; const turned = () => $('turn').classList.toggle('on', !store.get('gedreht', false)); turned();
  $('gl').addEventListener('pointerdown', (e) => { if (mode !== 'garage') return; held = e.pointerId; ox = e.clientX; oy = e.clientY; ot = e.timeStamp; spin = 0; });
  addEventListener('pointermove', (e) => { if (e.pointerId !== held) return; const dx = (e.clientX - ox) * .0085, ms = Math.max(4, e.timeStamp - ot); orb += dx; tilt = clamp(tilt + (e.clientY - oy) * .004, .03, .62); spin = spin * .6 + clamp(dx / ms * 1000, -7, 7) * .4; ox = e.clientX; oy = e.clientY; ot = e.timeStamp; idle = 0; if (Math.abs(dx) > .02 && !store.get('gedreht', false)) { store.set('gedreht', true); turned(); } });
  for (const t of ['pointerup', 'pointercancel', 'blur']) addEventListener(t, (e) => { if (t !== 'blur' && e.pointerId !== held) return; if (e.timeStamp - ot > 90) spin = 0; held = null; idle = 0; });

  // Steuerung. Touch: Zustand wird bei jedem Ereignis neu aus ALLEN aufliegenden Fingern berechnet.
  // So kann nichts hängen bleiben, wenn iOS ein einzelnes Loslassen verschluckt (z. B. bei Systemgesten).
  const pad = $('pad'), knob = $('knob'), btn = { drift: $('drift'), brake: $('brake') };
  const steerTo = (x) => { let u = 0; if (x !== null) { const b = pad.getBoundingClientRect(); if (b.width) u = clamp((x - b.left - b.width / 2) / (b.width * .4), -1, 1); } input.steer = Math.sign(u) * Math.pow(Math.abs(u), 1.25); knob.style.transform = u ? `translateX(${u * pad.clientWidth * .36}px)` : ''; };
  const press = (k, on) => { input[k] = on; btn[k].classList.toggle('down', on); };
  const release = () => { steerTo(null); press('drift', false); press('brake', false); keys.clear(); };
  const touches = (e) => {
    let x = null, drift = false, brake = false;
    for (const t of e.touches) { if (pad.contains(t.target)) x = t.clientX; else if (btn.drift.contains(t.target)) drift = true; else if (btn.brake.contains(t.target)) brake = true; }
    steerTo(x); press('drift', drift); press('brake', brake);
    if (e.cancelable && e.type === 'touchstart' && e.target.closest?.('.ctl')) e.preventDefault(); // keine Zurück-Geste, keine Lupe
  };
  for (const t of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) addEventListener(t, touches, { passive: false, capture: true });
  addEventListener('pointercancel', release, true);
  // Maus
  let grab = null; const mouse = (e) => e.pointerType !== 'touch';
  addEventListener('pointerdown', (e) => { if (!mouse(e)) return; if (pad.contains(e.target)) { grab = 'pad'; steerTo(e.clientX); } else for (const k in btn) if (btn[k].contains(e.target)) { grab = k; press(k, true); } });
  addEventListener('pointermove', (e) => { if (mouse(e) && grab === 'pad') { if (e.buttons) steerTo(e.clientX); else { grab = null; steerTo(null); } } });
  addEventListener('pointerup', (e) => { if (!mouse(e) || !grab) return; if (grab === 'pad') steerTo(null); else press(grab, false); grab = null; });
  for (const t of ['blur', 'pagehide', 'resize']) addEventListener(t, release);
  for (const t of ['contextmenu', 'gesturestart', 'dblclick']) document.addEventListener(t, (e) => e.preventDefault()); document.addEventListener('touchmove', (e) => { if (!e.target.closest('.panel')) e.preventDefault(); }, { passive: false });
  addEventListener('keydown', (e) => {
    const drive = mode === 'drive' || mode === 'count';
    if (mode === 'garage' && e.key === 'ArrowLeft') pick(-1); else if (mode === 'garage' && e.key === 'ArrowRight') pick(1); else if ((e.key === 'Escape' || e.key === 'p') && !e.repeat) pause(mode !== 'pause');
    else if (drive && /^(Arrow|[ adsw]$)/i.test(e.key)) { keys.add(e.key.toLowerCase()); e.preventDefault(); }
  });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  const has = (...k) => k.some((x) => keys.has(x));

  function tick(dt) {
    const kb = (has('arrowright', 'd') ? 1 : 0) - (has('arrowleft', 'a') ? 1 : 0), inp = api.bot ? api.bot(car) : { steer: kb || input.steer, drift: input.drift || has(' '), brake: input.brake || has('arrowdown', 's') };
    acc = Math.min(acc + dt, .1); let ev = [], hit = 0; const H = 1 / 120;
    while (acc >= H && !run.over) { acc -= H; step(car, inp, H); hit = Math.max(hit, car.hit); ev.push(...score(run, car, H)); }
    car.hit = hit; world.update(car.s); pose(dt); effects(dt); events(ev);
    if (car.v > car.spec.top * .93 && (rumble -= dt) < 0) { rumble = 3.5; ink.shout(['DO', 'DO'], W() * .2, Hh() * .3, near(.17), .3, 1); }
    if (run.over) finish();
  }
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(.05, last ? (now - last) / 1000 : .016); last = now;
    if (mode !== 'pause') {
      U.uT.value += dt; rain.u.uT.value += dt;
      if (mode === 'count') { const a = Math.ceil(count); count -= dt; const b = Math.ceil(count); if (count < 1) document.body.classList.remove('intro'); if (b !== a) { beat(Math.max(0, b)); if (b <= 0) { mode = 'drive'; launch = 1; bang(1.6); if (!ink.calm) { shake = 1; cam.fov += 20; } setTimeout(() => mode === 'drive' && ink.shout(['BU', 'O', 'O'], W() * .5, Hh() * .27, near(.24), -.12, .9), 620); setTimeout(() => { if (mode !== 'count') { $('count').classList.remove('on'); $('fx').classList.remove('on'); document.body.classList.remove('wait'); } }, 900); setTimeout(() => $('hint').classList.remove('on'), 5000); } } }
      if (mode === 'drive') tick(dt); else if (mode === 'garage' || mode === 'count') pose(dt); else if (mode === 'end') { car.v *= Math.exp(-dt * 1.5); car.braking = true; car.drift = 0; car.beta *= Math.exp(-dt * 3); const p = track.at(car.s += car.v * dt); car.phi += (p.a - car.phi) * dt * 4; car.x = p.x + Math.cos(p.a) * car.d; car.z = p.z + Math.sin(p.a) * car.d; world.update(car.s); pose(dt); effects(dt); }
      burnout(dt); exhaust(dt); puffs.update(dt); camera(dt); rain.u.uC.value.copy(cam.position); rain.u.uV.value.set(-Math.sin(car.phi) * car.v, 0, Math.cos(car.phi) * car.v); hud();
      const live = mode === 'drive' || mode === 'count'; const ct = Math.ceil(count) - count, rv = mode === 'count' ? revving() : Math.max(revs(), launch * .95); snd.set(mode === 'count' ? rv * 1.35 : rv, mode === 'count' ? 1 + 5.5 * rv : car.braking ? .2 : 1 + launch, Math.max(burn * .45, launch * .7, car.drift ? clamp(Math.abs(car.beta) * 1.4, 0, 1) : 0), car.v, wet, live);
      ink.draw(dt, mode === 'drive' ? clamp((car.v - 18) / 28, 0, 1) * .85 + (car.boost > 0 ? .4 : 0) + launch * .9 : mode === 'count' ? Math.max(0, 1 - ct * 2.6) * .9 + (count < 1 ? ct * .5 : 0) : 0, W() / 2, Hh() * .36);
      draw();
      frames++; slow += dt > .024 ? 1 : 0; if (frames === 120) { if (!px && slow > 70 && ratio > 1) { ratio = Math.max(1, ratio - .4); resize(); } frames = slow = 0; }
    } else snd.set(.1, 0, 0, 0, false, false);
  }
  const api = { bot: null, get state() { return { mode, car, run, info: gl.info.render }; } }; window.nightpass = api;
  addEventListener('resize', resize); resize(); garage(); requestAnimationFrame(frame);
}
try { boot(); } catch (e) { console.error(e); document.body.dataset.mode = 'fail'; }
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && window.top === window) navigator.serviceWorker.register('sw.js').then((r) => r.update()).catch(() => {});
