import * as THREE from 'three';
import { Track, HALF_W } from './track.js';
import { CARS, carAt, FLEET, MAD, LONG, START, newCar, hitch, step, head, newRun, score, harm, SMOKE, GATE, OVER } from './physics.js';
import { U, rustMat, landMat } from './shader.js';
import { buildCar } from './car.js';
import { BIOMES, WASTE, LAND, HEAT, DAY, GOLD, chosen, timeOf, code, nameOf } from './biome.js';
import { daySky, Bubbles, Ghosts, Shades } from './day.js';
import { SkyTrack, SkyShow, HIMMEL, TAKE } from './sky.js';
import { WasteTrack, Doom, STRIKE } from './waste.js';
import { World, sky, BACK } from './world.js';
import { Duel, rivalSpec, LANE, clock } from './race.js';
import { Parking, Halt, APPROACH, BAY, DEEP } from './shop.js';
import { Puffs, Ribbon, Skids, Rain, Air, Flame, Glow, Flare, Brands, fireball } from './fx.js';
import { SKIES, WETTING, DRYING, forecast, dryBeach } from './weather.js';
import { Times, ERAS, JUMP, HOLE, AFTER, zoneOf } from './time.js';
import { Traffic, LEVELS, MOST, outcome } from './traffic.js';
import { Mob, RUSH, smash, combo } from './rumble.js';
import { Crowd } from './crowd.js';
import { Overlay } from './overlay.js';
import { Sound } from './audio.js';
import { Motor, Tyres } from './engine.js';
import { Eye, keep, SPACE, NARROW } from './photo.js';
import { Cabin, seat, turnOf, VIEWS } from './cabin.js';
import { Pixel } from './pixel.js';

const $ = (id) => document.getElementById(id), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('nightpass.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('nightpass.' + k, JSON.stringify(v)); } catch { /* privat */ } } };
const num = (n) => Math.round(n).toLocaleString('en-US');

function boot() {
  THREE.ColorManagement.enabled = false;
  const gl = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' });
  gl.outputColorSpace = THREE.LinearSRGBColorSpace;
  gl.setClearColor(0x050a1a); const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .2, 900), dome = sky(); scene.add(dome);
  const world = new World(scene), puffs = new Puffs(scene), blaze = new Puffs(scene, 420), bursts = new Puffs(scene, 640), brands = new Brands(), flare = new Flare(scene), skids = new Skids(scene), rain = new Rain(scene), leaves = new Air(scene), flies = new Air(scene, true), flames = [0, 1].map(() => new Flame(scene)), trails = [0, 1, 2, 3].map(() => new Ribbon(scene)), ink = new Overlay($('ink')), snd = new Sound(); snd.t0 = 0;
  const show = new SkyShow(scene); show.u.uS = puffs.m.uniforms.uS; let skyway = false, flew = false, camAlt = 0; // Special des DeLorean: Himmel
  const doom = new Doom(scene), pyre = new Puffs(scene, 300); let nuke = false, art = 'fury', pyreT = 0; const ARTS = { fury: ['-nuke', 'After the blast, ram the raiders. Quick hits in a row count up to x10.'], race: ['-nuke-race', 'After the blast, race through the wasteland. The finish is in the city.'], solo: ['-nuke-drift', 'After the blast, drift for points and reach the time gates.'], free: ['-nuke-free', 'After the blast, drive as long as you like. Pause and tap Drive home to finish.'] }; // art = gewählte Spielart im Ödland, ARTS: Endung des Rekords und Hinweis
  const times = new Times(scene); let era = 0, leap = 0, cool = 0, nova = 0, ice = 0; // Zeitsprung: era = Nummer in ERAS, leap = Sekunden seit dem Verschwinden, cool = bis der nächste möglich ist, nova = Blitz, ice = vereist nach der Ankunft
  // Special der Endzeit-Autos: Atomeinschlag, dann Ödland; pyre = Feuer in den Ruinen
  const models = [...CARS, ...FLEET].map((c) => { const m = buildCar(c.id); m.root.visible = false; scene.add(m.root); return m; });

  // Was beim Rammen durch die Luft fliegt: alle Autos ausser dem Truck selbst, dazu der Kastenwagen
  const KINDS = [...CARS.keys()].filter((i) => i !== MAD).concat(CARS.length), crowd = new Crowd(scene, KINDS.map((i) => models[i])), kindOf = (i) => KINDS.findIndex((k) => (CARS[k] ?? FLEET[k - CARS.length]).id === (CARS[i] ?? FLEET[i - CARS.length]).id);
  let sel = carAt(store.get('auto', 0)), wet = false, mode = 'garage', track, car, run, model, acc = 0, last = 0, cama = 0, roll = 0, shake = 0, count = 0, orb = 5.6, tilt = .19, spin = 0, idle = 9, held = null, burn = 0, launch = 0, fire = 0, blast = 0, flared = false, slow = 0, frames = 0, ratio = Math.min(devicePixelRatio || 1, 2), smokeT = 0, rumble = 0, gear = 1, boosted = false;
  const pixel = new Pixel(); let px = store.get('bild', 'pixel') === 'pixel', popK = 0;
  // Rennen: vs = eingeschaltet, foeSel = gewählter Gegner (-1 zufällig), foe/foeM = sein Auto und Modell, duel = laufendes Rennen
  let vs = store.get('rennen', false), free = store.get('endlos', false), // free = ohne Uhr
     fury = store.get('rumble', false), long = store.get('rumbleendlos', false), mob = null, swap = false, boomT = 0, shoutT = 0, // FuryRumble: mob = Autos zum Rammen, long = ohne Uhr, swap = ab dem nächsten Start im MadTruck
     foeSel = carAt(store.get('gegner', -1), -1), foe = null, foeI = -1, foeM = null, duel = null, orbE = 0, foeSmoke = 0, pair = 0;
  // Heimweg nach Ablauf der Zeit: rec = neuer Rekord, best = alter; park = das Einparken neben dem Laden; stand = abgestellte Autos [Modell, Meter ab dem Laden, quer, Drehung]
  // Feuer nach einem Unfall mit rauchendem Motor: burning = Stärke des Brandes, blown = Explosion {t: Sekunden seither}
  if (fury) { vs = false; free = long; } let burning = 0, blown = null, blazeT = 0; blaze.m.uniforms.uS = pyre.m.uniforms.uS = bursts.m.uniforms.uS = crowd.lamps.u.uS = puffs.m.uniforms.uS;
  let puffT = 0, spit = 1, smoking = false, wreck = false; // Schaden: Motorrauch, Totalschaden; spit = bis zur nächsten Flamme im Drift
  let way = null, park = null, panE = 0, glim = 1, lit = 1, own = 1, stand = []; // lit: Licht am eigenen Auto, geht nach dem Einparken aus; own: dasselbe, am Tag aus. lamp: von Hand an oder aus, null = von selbst
  let lamp = null, photo = null; const shines = () => lamp ?? sun < .5;
  const SHOW = 33; // Garage: das gewählte Auto steht auf der Strasse vor dem Laden
  function abstellen(list) { stand = list; rosten(false, list.map(([i]) => models[i])); for (const [i, u, d, turn] of list) { const m = models[i], p = track.at(track.home + u), r = m.root; r.rotation.order = 'YXZ'; r.position.set(p.x + Math.cos(p.a) * d, p.y, p.z + Math.sin(p.a) * d); r.rotation.set(0, turn - p.a, 0); m.body.rotation.set(0, 0, 0); m.wheels.forEach((w) => { w.st.rotation.y = 0; }); m.pop?.(0); if (m.top) m.top(m.k = pour ? 1 : 0); m.seat?.(false); m.brake(false); m.lights(0); r.updateMatrixWorld(); } }
  // Landschaft: 'zufall' wechselt unterwegs, sonst eine einzelne; seen = zuletzt angesagte
  // places: gewählte Orte mit ihrer Tageszeit («strand:tag»), sie wechseln sich unterwegs ab. sun: Sonne 0..1, geht auf dem Heimweg unter
  let places = Array.isArray(store.get('orte')) ? chosen(store.get('orte')) : chosen(BIOMES[store.get('ort')] ? store.get('ort') : 'zufall', [], store.get('zeit') === 'tag') /* früher gab es nur einen Ort */, seen = '', sun = 0, heaven = null; const blue = () => { if (!heaven) { scene.add(heaven = daySky()); gl.initTexture(heaven.material.uniforms.t.value); } };
  const bubbles = new Bubbles(scene), ghosts = new Ghosts(scene), shades = new Shades(scene);
  // Wetter: weather = Einstellung, rains(s) = regnet es bei Meter s, pour = gerade Regen, rainK = wie nass alles ist (0..1), wet = rainK über der Hälfte
  let weather = SKIES.includes(store.get('wetter')) ? store.get('wetter') : 'zufall', rains = () => false, pour = false, rainK = 0;
  // Gegenverkehr: nur im Drift-Lauf, vier Stufen (früher nur an und aus). flow = Verkehr, jedes Auto darin kennt sein Modell
  let busy = store.get('verkehr', 'low'), flow = null; if (busy === false) busy = 'off'; if (!(busy in LEVELS)) busy = 'low';
  let fixed = store.get('drift', 'frei') === 'fest'; // Fahrart: frei = Daumen gibt den Winkel vor, fest = nur die Seite
  let mph = store.get('mph', false); const speed = (v) => Math.round(v * (mph ? 2.23694 : 3.6)), tempo = (v) => speed(v) + (mph ? ' mph' : ' km/h'), weit = (m, n) => (m / (mph ? 1609.344 : 1000)).toFixed(n), weg = (m, n = 2) => weit(m, n) + (mph ? ' mi' : ' km'); // Anzeige in km/h oder mph, lange Strecken dann in Meilen
  let words = store.get('texte', true); // eingeblendete Texte beim Fahren
  const want = { vs, free, fury, weather, places }; // gewählt in den Einstellungen, gilt ab dem nächsten Start
  const beams = Array.from({ length: MOST }, headlight), glows = beams.map(() => new Glow()), dark = () => { for (const g of glows) g.o.visible = false; $('warn').classList.remove('on'); }; for (const b of beams) scene.add(b); for (const g of glows) scene.add(g.o);
  const input = { steer: 0, drift: false, brake: false }, keys = new Set();

  // iOS meldet der App vom Home-Bildschirm die Höhe ohne Statusleiste, unten bleibt sonst ein schwarzer Streifen: das Bild füllt den ganzen Schirm
  let viewH = innerHeight;
  function resize() { const w = innerWidth, full = navigator.standalone ? (innerHeight > w ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height)) : 0, gap = full - innerHeight > 0 && full - innerHeight <= 100 ? full - innerHeight : 0, h = viewH = innerHeight + gap;
    document.documentElement.style.setProperty('--gap', gap + 'px'); document.documentElement.classList.toggle('tall', gap > 0); document.body.classList.toggle('app', !!navigator.standalone); cam.aspect = w / h; document.body.classList.toggle('px', px);
    if (px) { // rund 160 Bildpunkte auf der kurzen Seite, hochskaliert wird per CSS
      const dpr = devicePixelRatio || 1, cell = Math.max(1, Math.round((Math.min(w, h) * dpr) / 160)) / dpr, lw = Math.round(w / cell), lh = Math.round(h / cell);
      gl.setPixelRatio(1); gl.setSize(lw, lh, false); pixel.rt.setSize(lw, lh); puffs.m.uniforms.uS.value = leaves.u.uS.value = bubbles.u.uS.value = flies.u.uS.value = lh * .8; ink.size(w, h, 1 / cell); return;
    }
    gl.setPixelRatio(ratio); gl.setSize(w, h, false); puffs.m.uniforms.uS.value = leaves.u.uS.value = bubbles.u.uS.value = flies.u.uS.value = h * ratio * .8; ink.size(w, h, Math.min(ratio, 1.5)); }
  const draw = () => (dress(), stage(), px ? pixel.render(gl, scene, cam) : gl.render(scene, cam));
  const home = {}; // Strecke der Garage, bleibt beim Autowechsel stehen
  function setup(seed) {
    const extra = skyway || nuke; if (swap && !extra) { sel = MAD; swap = false; } vs = nuke ? art === 'race' : want.vs && !extra; fury = nuke ? art === 'fury' : want.fury && !skyway; free = nuke ? art === 'free' || (fury && long) : extra || (want.free && !vs); crowd.clear(); bursts.clear(); brands.clear(); if (fury || nuke) crowd.warm(); weather = want.weather; places = want.places; seen = '';  burning = 0; blown = null; blaze.clear(); U.uBlaze.value = U.uChar.value = 0;
    const inn = mode === 'garage', race = vs && !inn, same = inn && home.track && world.track === home.track; track = inn ? (home.track ??= Track.street()) : skyway ? new SkyTrack(seed) : nuke ? new WasteTrack(seed, race) : new Track(seed, race, places); if (track.day) blue(); rains = dryBeach(track, forecast(seed, inn && weather === 'zufall' ? 'klar' : weather)); if (skyway) { const r0 = rains; rains = (s) => s < TAKE + 150 && r0(s); } if (nuke) rains = () => false; pour = rains(6); rainK = +pour; wet = pour; track.free = free || fury; foeI = race ? rival() : -1; const at = CARS[sel].tow || CARS[foeI]?.tow ? LONG : START; car = newCar(track, { ...CARS[sel] }, wet, -LANE, at); car.fixed = fixed; car.valet = true; document.body.classList.toggle('rig', !!car.tow); puffT = 0; smoking = wreck = false; run = newRun(wet, free); if (fury && !free) { run.time = RUSH; run.gate = Infinity; } foe = duel = foeM = way = park = null; orbE = panE = 0; lit = 1; flow = race || inn || fury || skyway ? null : new Traffic(track, busy); jams(); mob = inn || race || !(fury || CARS[sel].ram) ? null : new Mob(track, KINDS.map((i) => CARS[i] ?? FLEET[i - CARS.length]), fury); rosten(false); if (nuke && mob) mob.full = 5; /* freie Sicht auf den Einschlag */ crowd.rust = false; doom.start(track); pyre.clear(); $('nova').style.background = nuke ? '' : '#e6f3ff'; zone0 = track.zone; day0 = track.day; rain0 = rains; epoch(0); leap = nova = ice = 0; cool = 8; document.body.classList.toggle('time', !!CARS[sel].fly); document.body.classList.toggle('wing', !!CARS[sel].fly && !track.fly); abstellen(inn ? [[sel ? 0 : 1, BAY, DEEP, Math.PI / 2]] : []); beams.forEach((b, i) => (b.visible = race && !i));
    mot = new Motor(CARS[sel].id, CARS[sel]); tyres = new Tyres(); foeEar = race ? new Motor(CARS[foeI].id, CARS[foeI]) : null;
    if (race) { foe = newCar(track, rivalSpec(CARS[foeI], CARS[sel], .925 + Math.random() * .03), wet, LANE, at); foeM = models[foeI]; foeM.k = rainK; duel = new Duel(car, foe); } rainy(0);
    flew = false; camAlt = 0; document.body.classList.toggle('sky', !!track.fly); { const o = CARS.map((_, i) => i).filter((i) => i !== sel && !CARS[i].ram && !CARS[i].fly && CARS[i].id !== 'king'), kd = track.fly ? o.map(kindOf) : []; for (const k of kd) crowd.parts(k); show.start(track, kd, track.fly ? o.map((i) => CARS[i]) : []); }
    if (!same) world.reset(track, inn ? track.home + SHOW : 0); if (mob && fury) { track.ensure(500); mob.start(car.s); } trails.forEach((t) => t.clear()); skids.clear(); ink.clear(); cama = 0; roll = 0; boosted = false; air(99); pose(0); hud();
  }
  // Nach der Druckwelle sind auch die entgegenkommenden Autos verrostet; das eigene und das des Gegners bleiben, wie sie sind
  let rostig = false; const ROST = rustMat();
  function rosten(on, only = models) { if (only === models) { if (on === rostig) return; rostig = on; } for (const m of only) if (!on || (m !== model && m !== foeM)) m.root.traverse((o) => { if (o.own && !on) { o.material = o.own; o.own = null; } else if (on && !o.own && o.geometry?.attributes.color && o.material.isShaderMaterial) { o.own = o.material; o.material = ROST; } }); }
  const rival = () => { const o = CARS.map((_, i) => i).filter((i) => i !== sel); return foeSel >= 0 && foeSel !== sel ? foeSel : o[(Math.random() * o.length) | 0]; };
  // Regen kommt und geht: die Tropfen, die nasse Strasse und der Grip ändern sich zusammen über ein paar Sekunden
  function rainy(dt) {
    if (dt) { const now = rains(car.s); if (now !== pour) { pour = now; if (mode === 'drive' && !way) toast(now ? 'Rain' : 'Rain stops'); } rainK = clamp(rainK + (pour ? dt / WETTING : -dt / DRYING), 0, 1); }
    wet = rainK > .5; car.wet = run.wet = U.uWet.value = rain.u.uK.value = rainK; if (foe) foe.wet = rainK; rain.o.visible = rainK > .02; for (const [i] of stand) if (dt) cover(models[i], dt);
  }
  // Entgegenkommende Autos: Scheinwerfer, Hupe, Warnung am Rand, Rauch nach dem Unfall
  function oncoming(dt) {
    let near = 1e3, slow = 1e3; glows.forEach((g, i) => { const c = flow?.cars[i]; g.o.visible = !!c && !c.crashed && sun < .5; if (!c) return; const m = models[c.model], left = c.s - car.s;
      if (c.crashed) { if (c.crashed < 6 && Math.random() < dt * 14) { v3.set((Math.random() - .5) * .8, .9, (m.eyes?.[2] ?? -1.9) + .3).applyMatrix4(m.body.matrixWorld); puffs.emit(v3.x, v3.y, v3.z, { size: .25, grow: 1, max: .8, spark: .2, vy: 1.1 }); } return; }
      g.set(m.body.matrixWorld, ...(m.eyes ?? [.54, .66, -2.1]), cam.position.distanceTo(m.root.position)); if (c.dir > 0) { g.o.visible = false; if (left > 0 && Math.abs(c.d - car.d) < 2.4) slow = Math.min(slow, left); return; } if (left > 0) near = Math.min(near, left); if (!c.honk && left < 75 && left > 0 && car.d > 0) { c.honk = true; snd.horn(); } });
    const on = near < (LEVELS[flow?.level]?.warn ?? 210), up = slow < Math.max(30, (car.v - 14) * 3.2), j = flow?.jam.find((c) => c.s > car.s - 4); if (j && !j.told) { for (const c of flow.jam) c.told = true; if (!car.spec.ram) snd.horn(); } if (on || up || j) txt('warn', j ? (j.dir < 0 ? 'Jam, keep left' : 'Jam, keep right') : up && slow < near ? 'Car ahead' : 'Oncoming car'); $('warn').classList.toggle('on', car.alt < OVER && (on || up || !!j) && mode === 'drive');
  }
  // Stimmung der Landschaft: Nebelfarbe, Himmel, Blütenblätter und Glühwürmchen
  const GREY = new THREE.Color(0x101a30), PINK = new THREE.Color(1, .74, .85), NOON = new THREE.Color(0x0b5fc4), DIM = new THREE.Color(.56, .64, .7), tone = new THREE.Color(), LEAF = new THREE.Color(.5, .72, .34), hue = new THREE.Color(), FLASH = new THREE.Color(1, .8, .5);
  // Eine andere Zeit einstellen: Himmel, Regen und Landschaft
  const early = () => !!ERAS[era].west; let zone0 = null, rain0 = null, day0 = false;
  function epoch(n) { era = n; const E = ERAS[n]; times.set(E);  rains = E.west ? () => false : rain0; }
  const spot = () => (photo?.free ? photo.s : car.s); // dort gelten Landschaft und Sonne: beim Auto oder bei der freien Kamera
  function air(dt, soft = dt) { // soft: Zeit für Licht und Farben, im Fotomodus läuft nur sie weiter
    const b = track.fly ? (track.lift(car.s) > 38 ? 'himmel' : 'stadt') : track.biome(spot() + (mode === 'garage' || photo?.free ? 0 : 25)), hot = nuke && doom.shocked && !way, E = ERAS[era], B = E.fog && !way ? E : hot && b === 'reis' ? HEAT : LAND[b] ?? HIMMEL, k = 1 - Math.exp(-soft * (photo ? 5 : 1.3)); hue.fromArray(B.fog);
    // Tag: helle Luft, weite Sicht; vor der Stadt wird es golden und dann Nacht. Im Ödland ist es Tag bis zur Druckwelle
    const D = E.day ?? DAY[b] ?? DAY.vorort, to = photo && photo.sun !== null ? photo.sun : mode === 'garage' || track.fly ? 0 : nuke ? +(b === 'reis' && !doom.shocked && !way) : track.sun(spot()); sun += (to - sun) * (1 - Math.exp(-soft * (nuke || photo ? 5 : 2))); if (soft > 9 || Math.abs(to - sun) < .002) sun = to; const gold = 4 * sun * (1 - sun);
    U.uDay.value = sun; crowd.day = sun > .5; pixel.mode(nuke || !!E.west, sun > .02); if (sun > 0) blue(); if (heaven) { heaven.visible = sun > .004; heaven.position.copy(dome.position); const h = heaven.material.uniforms; h.k.value = Math.min(1, sun * 1.8); h.gold.value = Math.min(1, gold * 1.25) * (sun < .5 ? 1 : gold); h.tint.value.lerp(tone.fromArray(D.sky).multiplyScalar(1 - .3 * rainK), soft > 9 ? 1 : k); gl.setClearColor(tone.set(0x050a1a).lerp(NOON, sun * sun)); }
    hue.lerp(tone.fromArray(D.fog).lerp(DIM, .5 * rainK), sun).lerp(tone.fromArray(GOLD), gold * .7); if (nuke) hue.lerp(FLASH, doom.glare * .7); U.uHaze.value += (1 - .42 * sun * (1 - .5 * rainK) + (nuke ? 2.5 * doom.storm - .15 * doom.heat : 0) - U.uHaze.value) * k; hue.lerp(GREY, .4 * rainK * (1 - sun)); U.uFog.value.lerp(hue, k); dome.material.color.lerp(hue.fromArray(B.sky), k); times.update(dt, cam, track, car.s, !!way);
    leaves.update(dt, b === 'sakura' ? 1 - .5 * rainK : b === 'bambus' ? .12 : 0, cam.position, b === 'sakura' ? PINK : b === 'bambus' ? LEAF : null); bubbles.update(dt, sun * (b === 'strand' ? 1 : b === 'vorort' ? .12 : 0) * (1 - rainK), cam.position); ghosts.update(cam, sun * (1 - rainK) * (nuke ? 0 : .8)); flies.update(dt, pour || hot ? 0 : b === 'reis' ? 1 - sun : b === 'bambus' ? .3 : 0, cam.position);
    if (mode === 'drive' && (nuke || track.mixed) && !skyway && !way && car.s > 40 && b !== seen) { seen = b; toast(B.name); }
  }
  function pose(dt) {
    if (mode === 'garage') { car.s = track.home + SHOW; car.d = -LANE; const p = track.at(car.s); car.x = p.x + Math.cos(p.a) * car.d; car.z = p.z + Math.sin(p.a) * car.d; hitch(car); }
    model = models[sel]; models.forEach((m, i) => (m.root.visible = i === sel || (!!foe && i === foeI) || !!flow?.cars.some((c) => c.model === i) || (stand.some((q) => q[0] === i) && car.s > track.home - 330)));
    glim = mode === 'count' ? glimmer(3 - count) : 1; own = lamp === null ? lit * (1 - clamp((sun - .35) / .2, 0, 1)) : lamp ? lit : 0; U.uOn.value = own * glim; bulbs(); popK += ((own < .5 || (track.fly && track.lift(car.s) < .12) ? 0 : 1) - popK) * (1 - Math.exp(-dt * 5)); stellen(car, model, dt); if (foe) { stellen(foe, foeM, dt); throwBeam(0, foeM); if (mode === 'count') beams[0].visible = glim > .5 && sun < .5; else beams[0].visible = sun < .5 && !leap; } dazzle(); shades.update([...(foe ? [foe] : []), ...(flow?.cars ?? []), ...(flow?.jam ?? []), ...(mob?.cars ?? [])], track, sun);
    if (flow) beams.forEach((b, i) => { const c = flow.cars[i]; b.visible = !!c && !c.crashed && sun < .5; if (c) { stellen(c, models[c.model], dt); throwBeam(i, models[c.model]); } });
    if (mob || flow?.jam.length || crowd.used.size) crowd.update([...(mob?.cars ?? []), ...(flow?.jam ?? [])], track, cam.position); if (track.fly) crowd.update(show.update(dt, car, way), track, cam.position); else show.o.visible = false;
    const p = track.at(car.s), g = (track.at(car.s + 2).y - p.y) / 2, h = head(car);
    U.uCar.value.set(car.x, p.y + car.alt, car.z); U.uF.value.set(Math.sin(h), g, -Math.cos(h)); U.uR.value.set(Math.cos(h), 0, Math.sin(h)); U.uBrake.value += ((car.braking && lit === 1 ? 1 : 0) - U.uBrake.value) * .3;
  }
  // Licht einschalten im Countdown: zuerst dunkel, die Klappen gehen auf, dann springt das Licht an, blendet kurz und beruhigt sich
  const ON = .5, glimmer = (t) => (t < ON ? 0 : Math.min(1, (t - ON) / .07) * (1 + .75 * Math.exp(-(t - ON) * 6.5)));
  function dazzle() { // Schein in der Linse, nur solange die Kamera von vorn ins Licht schaut
    const l = []; if ((mode === 'count' || (photo && own > .5)) && glim > .02 && sun < .5) for (const [c, m] of [[car, model], ...(foe ? [[foe, foeM]] : [])]) for (const { o, c: q } of m.lens) {
      const p = o.localToWorld(q.clone()), h = head(c), dx = cam.position.x - p.x, dz = cam.position.z - p.z, f = clamp(((Math.sin(h) * dx - Math.cos(h) * dz) / (Math.hypot(dx, dz) || 1) - .1) / .7, 0, 1); if (f > 0) l.push([p, f * glim * (ink.calm ? .6 : 1)]); } flare.set(l);
  }
  function throwBeam(i, m) { beams[i].matrix.copy(m.root.matrixWorld); beams[i].matrixWorldNeedsUpdate = true; }
  function stellen(c, m, dt) { // ein Auto auf die Strasse stellen
    const p = track.at(c.s), g = (track.at(c.s + 2).y - p.y) / 2, h = head(c), r = m.root;
    r.rotation.order = 'YXZ'; r.position.set(c.x, p.y + c.alt, c.z); r.rotation.set(Math.atan(g * Math.cos(h - p.a)) + (c.air ? c.climb / Math.max(15, c.v) * .8 : 0), -h, 0);
    m.body.rotation.z = clamp(c.beta * .09 + c.steer * c.v * .0012 + (c.spin ? c.whirl * .02 : 0), -.1, .1); m.body.rotation.x = (c.braking ? -.025 : .008) + launch * .035; if (c.air) { m.body.rotation.z -= c.air * (c.steer * .34 + clamp(c.k * c.v, -1, 1) * .16); m.body.rotation.z += Math.sin(U.uT.value * 1.7) * .018 * c.air; } if (burn) m.body.rotation.z += (Math.random() - .5) * .014 * burn;
    if (m.rig && c.tow) { m.rig.rotation.y = h - c.tow.psi; m.rig.rotation.z = clamp((c.tow.out ?? 0) * .16 + (c.tow.whip ?? 0) * .03, -.13, .13); } for (const w of m.wheels) { w.sp.rotation.x -= ((c.v / (m.R ?? .31)) * (w.front ? 1 : c.drift ? 1.5 : 1) + (w.front ? 0 : burn * 60)) * dt; if (w.front) w.st.rotation.y = -(c.drift ? -c.beta * .75 + c.steer * .1 : c.steer * .4); }
    m.pop?.(m.fly && !track.fly ? clamp((c.alt ?? 0) / .9, 0, 1) : Math.max(0, popK)); m.fly?.(track.fly ? track.lift(c.s) + c.alt : c.alt ?? 0); if (c === car && leap) r.visible = false; cover(m, dt); m.seat?.(c !== car || !blown); m.brake((c.braking || (mode === 'garage' && lamp !== false)) && (c !== car || lit === 1));
    if (c === car && blown) { const t = blown.t, u = clamp(t / .62, 0, 1); r.position.y += 3.4 * u * (1 - u); r.rotation.x += Math.sin(u * 3.14) * .2; m.body.rotation.z += Math.sin(u * 3.14) * blown.side * .3 + blown.side * .035 * u; } // hochgeschleudert
    m.lights((c === car ? own : sun > .5 ? 0 : 1) * (c === car || c === foe ? Math.min(1, glim) : 1), sun); r.updateMatrixWorld();
  }
  // Stoffverdeck: fährt bei Regen in gut anderthalb Sekunden zu, bei trockenem Wetter wieder auf
  function cover(m, dt) { if (!m.top) return; const to = pour ? 1 : 0, k0 = m.k ?? 0; m.k = k0 + clamp(to - k0, -dt / 1.6, dt / 1.6); if (m === model && m.k !== k0) { if (k0 === 1 - to) snd.hit(500, .5, .25); if (m.k === to) snd.hit(1500, .06, .4); } m.top(m.k); }
  // Licht von Hand: beim Fahren, in der Garage und im Fotomodus. Es bleibt so bis zum nächsten Start
  const LAMPS = [...document.querySelectorAll('.lamp')]; let shown = null;
  function bulbs() { const on = shines() && lit > 0; if (on === shown) return; shown = on; for (const b of LAMPS) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); } }
  function flick() { if (lit < 1 || mode === 'count') return; lamp = !shines(); snd.start(); snd.hit(lamp ? 3200 : 1800, .05, .4); bulbs(); }
  // Fotomodus: die Welt steht still, die Kamera kreist frei um das Auto. Aus der Pause und aus der Garage
  function shoot(on) {
    if (on === !!photo) return; const inn = mode === 'garage';
    if (on) { if (!inn && (mode !== 'pause' || pause.was !== 'drive')) return; close(); snd.start(); const big = model.cam ? 1.9 : 1, port = cam.aspect < 1; photo = new Eye(inn ? orb : car.d - car.beta > 0 ? -.72 : .72, inn ? Math.max(.08, tilt) : .13, port, big); photo.px = px; photo.sun = null; photo.old = [cam.position.clone(), cam.quaternion.clone(), cam.up.clone(), cam.fov]; held = null; fingers.clear(); keys.clear(); $('camt').classList.toggle('off', store.get('fotos', 0) > 2); }
    else { const { px: p, old: o, sun: s, free: f } = photo; if (inn) { orb = photo.turn; idle = 0; spin = 0; } photo = null; if (f && !inn) world.update(car.s, 99, BACK); if (p !== px) { px = p; resize(); } cam.position.copy(o[0]); cam.quaternion.copy(o[1]); cam.up.copy(o[2]); cam.fov = o[3]; settle(); if (s !== null || f) air(0, 99); trails.forEach((t) => (t.o.material.opacity = 1)); if (!inn) { pose(0); air(0); draw(); } }
    document.body.classList.toggle('photo', on); $('cd').classList.toggle('day', sun > .5); txt('cp', px ? 'Pixel' : 'Normal');
  }
  // Zwei Finger schieben die Kamera frei durch die Welt, die Strecke wird um sie herum weitergebaut. Am Computer auch WASD oder Pfeile, Q und E
  function wander(dt) {
    const k = (a, b) => (has(...a) ? 1 : 0) - (has(...b) ? 1 : 0), inn = mode === 'garage';
    photo.roam(dt, [k(['d', 'arrowright'], ['a', 'arrowleft']), k(['e'], ['q']), k(['w', 'arrowup'], ['s', 'arrowdown'])], fingers.size > 0, car, track, head(car), inn ? [car.s - 200, car.s + 150] : [0, track.finish || track.home ? track.length - 120 : 1e9]); $('cback').hidden = !photo.free; if (!inn) world.update(spot(), 2, BACK);
  }
  function still() { const v = photo.view(car, track, head(car)); cam.up.set(0, 1, 0); cam.position.set(v.x, v.y, v.z); cam.fov = v.fov; cam.lookAt(...v.at); settle(); }
  // Fotomodus: Bilder drehen sich zur Kamera. Am Tag liegt unter dem Rand der Welt weites Land bis zum Horizont, so ist das Tal am Berg grün
  let land = null, sandy = null, landY = 0;
  function stage() {
    U.uFace.value = photo ? 1 : 0; const dry = nuke || early(), on = !!track && !track.fly && (dry ? !!photo?.free : sun > .02); if (land) land.visible = on; if (!on) return;
    if (!land) { const g = new THREE.CircleGeometry(700, 48); g.rotateX(-Math.PI / 2); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); land = new THREE.Mesh(g, landMat()); land.frustumCulled = false; land.renderOrder = -8; sandy = [land.material, world.m.sand]; scene.add(land); landY = NaN; }
    land.material = sandy[+dry]; const s = spot(); let y = Infinity; for (const m of [-120, 0, 110, 220, 330]) { const q = Math.min(track.length, Math.max(0, s + m)), P = LAND[track.biome(q)] ?? LAND.stadt; y = Math.min(y, track.at(q).y + Math.min(-1.8, P.l2, P.r2) - 1.4); } landY = !(Math.abs(landY - y) < 60) || y < landY ? y : landY + (y - landY) * .01; land.position.set(cam.position.x, landY, cam.position.z);
  }
  function frozen(dt) { wander(dt); popK += ((own < .5 || (track.fly && track.lift(car.s) < .12) ? 0 : 1) - popK) * (1 - Math.exp(-dt * 5)); still(); pose(0); air(0, dt); if (photo.sun !== null) trails.forEach((t) => (t.o.material.opacity = 1 - .9 * sun)); glare(); if (nuke) bomb(0); rain.u.uC.value.copy(cam.position); draw(); }
  // Tag oder Nacht nur für das Foto, danach ist wieder die Zeit der Strecke
  function noon() { photo.sun = (photo.sun ?? sun) > .5 ? 0 : 1; $('cd').classList.toggle('day', !!photo.sun); snd.start(); snd.hit(photo.sun ? 2600 : 1500, .05, .4); }
  // Scheinwerfer der anderen folgen der Kamera und dem Licht
  const glare = () => glows.forEach((g, i) => { const c = flow?.cars[i]; g.o.visible = !!c && !c.crashed && c.dir < 0 && sun < .5; if (!g.o.visible) return; const m = models[c.model]; g.set(m.body.matrixWorld, ...(m.eyes ?? [.54, .66, -2.1]), cam.position.distanceTo(m.root.position)); });
  // Auslösen: einmal gross zeichnen und in ein eigenes Bild kopieren, Pixel Art wird scharf vergrössert
  let shotUrl = '', shotFile = null;
  function snap() {
    const c = document.createElement('canvas'), g = $('gl'), r0 = ratio, x = c.getContext('2d'); if (!px) { ratio = Math.min(3, 2560 / Math.max(W(), Hh())); resize(); } still(); draw();
    const k = px ? Math.max(1, Math.ceil(2000 / Math.max(g.width, g.height))) : 1; c.width = g.width * k; c.height = g.height * k; x.imageSmoothingEnabled = false; x.drawImage(g, 0, 0, c.width, c.height); if (!px) { ratio = r0; resize(); draw(); }
    snd.hit(5200, .03, .6); setTimeout(() => snd.hit(3000, .04, .4), 70); store.set('fotos', store.get('fotos', 0) + 1);
    c.toBlob((b) => { if (!b || !photo) return; if (shotUrl) URL.revokeObjectURL(shotUrl); shotUrl = URL.createObjectURL(b); shotFile = new File([b], 'nightpass-' + new Date().toISOString().slice(0, 19).replace(/\D/g, '') + '.png', { type: 'image/png' }); $('pic').src = shotUrl; $('shot').hidden = false; }, 'image/png');
  }
  $('cback').onclick = () => { if (!photo?.free) return; photo.home(); if (mode !== 'garage') world.update(car.s, 99, BACK); air(0, 99); snd.start(); snd.hit(1800, .04, .35); };
  // Ein Finger dreht, zwei zoomen und verschieben, am Computer zoomt das Mausrad und die rechte Taste schiebt
  const fingers = new Map();
  $('gl').addEventListener('pointerdown', (e) => { if (photo) { fingers.set(e.pointerId, [e.clientX, e.clientY]); $('camt').classList.add('off'); } });
  addEventListener('pointermove', (e) => {
    const f = photo && fingers.get(e.pointerId); if (!f) return; const dx = e.clientX - f[0], dy = e.clientY - f[1]; if (fingers.size === 1) photo[e.buttons === 2 || e.shiftKey ? 'shift' : 'drag'](dx, dy); else { const [o] = [...fingers].find(([id]) => id !== e.pointerId).slice(1), a = Math.hypot(f[0] - o[0], f[1] - o[1]), b = Math.hypot(e.clientX - o[0], e.clientY - o[1]); if (a > 20 && b > 20) photo.zoom(b / a); photo.shift(dx / 2, dy / 2); } f[0] = e.clientX; f[1] = e.clientY;
  });
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, (e) => fingers.delete(e.pointerId)); addEventListener('blur', () => fingers.clear());
  $('gl').addEventListener('wheel', (e) => { if (photo) photo.zoom(Math.exp(-clamp(e.deltaY, -80, 80) * .003)); }, { passive: true });
  // Perspektiven beim Fahren (src/cabin.js): Verfolger, fest hinten über dem Auto, Motorhaube, Fahrer. Nur beim Fahren selbst, davor und danach zeigt die Kamera das Auto von aussen
  let view = clamp(store.get('blick', 0) | 0, 0, 3), dressed = null; const riding = () => view > 0 && !photo && !blown && (mode === 'drive' || (mode === 'pause' && pause.was === 'drive') || (mode === 'count' && ink.calm));
  const cabin = () => (model.cabin ??= new Cabin(model, CARS[sel].id));
  function dress() { const on = view === 3 && !!track && riding(); rain.u.uN.value = on ? 2 : 0; if (dressed && (!on || dressed !== model)) { dressed.cabin.show(false); dressed = null; } if (on) { cabin().show(true); dressed = model; } }
  function nextView() { if (mode !== 'drive') return; view = (view + 1) % VIEWS.length; store.set('blick', view); snd.start(); snd.hit(2200, .04, .35); toast(VIEWS[view] + ' view'); fovCut = true; } let fovCut = false;
  function ride(dt, port, v, k) {
    const q = seat(view, CARS[sel].id, car.beta, port), M = (view === 1 ? model.root : model.body).matrixWorld, j = ink.calm ? 0 : shake * (view === 1 ? 1 : .22) + (car.boost > 0 ? .01 : 0), n = () => (Math.random() - .5) * j, cp = Math.cos(q.pitch);
    cam.position.set(q.at[0] + n(), q.at[1] - (view === 1 ? duck * Math.max(0, q.at[1] - 4.9) : 0) + n(), q.at[2]).applyMatrix4(M);
    if (view === 1 && !track.fly) { // hinten über dem Auto: vor Häusern und Bäumen näher heran
      const p = track.at(car.s), l = (cam.position.x - p.x) * Math.cos(p.a) + (cam.position.z - p.z) * Math.sin(p.a), [lo, hi] = SPACE[track.biome(car.s)] ?? NARROW, to = clamp(l, Math.min(track.bay(car.s) ? -11 : lo, car.d - .6), Math.max(hi, car.d + .6)); if (to !== l) { const f = (to - car.d) / (l - car.d); cam.position.x = car.x + (cam.position.x - car.x) * f; cam.position.z = car.z + (cam.position.z - car.z) * f; }
    }
    aim.set(Math.sin(q.yaw) * cp, -Math.sin(q.pitch), -Math.cos(q.yaw) * cp).transformDirection(M).multiplyScalar(9).add(cam.position); cam.up.set(0, 1, 0); if (!ink.calm) cam.up.transformDirection(M); cam.lookAt(aim);
    const f = q.fov + v * 9 + (car.boost > 0 ? 5 : 0); cam.fov = fovCut ? f : cam.fov + (f - cam.fov) * k; fovCut = false; if (view === 3) cabin().update(dt, turnOf(car), car.v, revs(), mph, model.top ? model.k ?? 0 : 1, ERAS[era].year);
  }
  function camera(dt) {
    if (photo) { wander(dt); return still(); }
    const port = cam.aspect < 1, p = car, B = model.cam ?? NEARBY;
    if (mode === 'garage') {
      // rundum drehbar: der Finger führt, danach Schwung, nach kurzer Pause dreht es von selbst weiter
      idle += dt; if (held === null) { orb += spin * dt; spin *= Math.exp(-dt * 3); orb += dt * .22 * clamp((idle - 1.5) / 1.5, 0, 1); }
      // Hochformat: Auto in die freie Fläche zwischen Titel und Menü setzen
      const hh = Hh(), top = port ? $(document.body.dataset.panel || 'garage').offsetTop : 0, free = Math.max(70, top - 122), R = (port ? clamp(.8 * hh / (.53 * free), 8.1, 10.4) : 7.4) * (model.cam ? 1.8 : 1), low = port ? .5 - (hh / 2 - (128 + top) / 2) / (hh / 2) * .53 * R : 0, x = Math.sin(orb), z = Math.cos(orb), sx = port ? 0 : 1.9;
      // Zwischen den Häusern ist seitlich wenig Platz: Kamera näher heran, dafür weiter aufgezogen, das Auto bleibt gleich gross
      const close = Math.min(R, (x > 0 ? 9.2 : 6.9) / Math.max(.01, Math.abs(x) * Math.cos(tilt))), f0 = port ? 56 : 42; cam.fov = Math.atan(Math.tan(f0 * Math.PI / 360) * R / close) * 360 / Math.PI; cam.up.set(0, 1, 0);
      cam.position.set(p.x + x * close * Math.cos(tilt), p.y + .3 + close * Math.sin(tilt), p.z - z * close * Math.cos(tilt)); cam.lookAt(p.x - z * sx, p.y + (port ? low : .85), p.z - x * sx - z * (port ? 0 : .2));
    } else {
      const k = 1 - Math.exp(-dt * 6.5), v = car.v / 45; cama += (car.phi + car.beta * .12 - cama) * k; roll += (car.beta * -.13 - roll) * (1 - Math.exp(-dt * 4)); shake *= Math.exp(-dt * 7);
      const beside = foe && mode !== 'end' ? clamp(1.6 - Math.abs(car.s - foe.s) / 7, 0, 1) : 0; pair += (beside - pair) * (1 - Math.exp(-dt * 2.5)); // Gegner daneben: Kamera etwas zurück und zu ihm hin
      const R = (port ? 5.9 : 5.6) + B.back + v * .7 + pair * (port ? 1.5 : .5), H = (port ? 3.05 : 2.5) + B.up, s = Math.sin(cama), c = Math.cos(cama); duck += ((model.cam && ([-16, 0, 12].some((m) => track.scene(Math.floor((car.s + m) / 60)) === 'galerie') || car.d < -8) ? 1 : 0) - duck) * (1 - Math.exp(-dt * 5)); const h0 = H - duck * Math.max(0, H - 5.7), j = ink.calm ? 0 : shake + (car.boost > 0 ? .03 : 0), n = () => (Math.random() - .5) * j;
      const side = clamp(-car.d * .12, -.6, .6) + (foe ? clamp(foe.d - car.d, -3, 3) * pair * (port ? .22 : .08) : 0) + (car.tow && !park ? clamp(-Math.sin(car.tow.psi - car.phi) * 2.6, -1.9, 1.9) : 0); cam.position.set(p.x - s * R + c * side + n(), p.y + h0 + n(), p.z + c * R + s * side + n()); if (car.alt || camAlt) if (!track.fly) { camAlt += (car.alt * .58 - camAlt) * (1 - Math.exp(-dt * 5)); cam.position.y += camAlt - car.alt; roll -= car.air * car.steer * .06 * Math.min(1, dt * 4); if (!car.alt && camAlt < .01) camAlt = 0; } if (track.fly) { camAlt += (car.alt - camAlt) * (1 - Math.exp(-dt * 4)); const g = clamp((track.at(car.s + 5).y - track.at(Math.max(0, car.s - 5)).y) / 10, -.45, .45); cam.position.y += camAlt - car.alt - g * R * .75; roll += (-car.air * (car.steer * .1 + car.k * car.v * .05)) * Math.min(1, dt * 4); } cam.up.set(c * Math.sin(roll), Math.cos(roll), s * Math.sin(roll));
      { const q = foe ? clamp(foe.d - car.d, -3, 3) * pair * (port ? .36 : .12) : 0; aim.set(p.x + s * (3.2 + B.far) + c * q, p.y + (port ? -.05 : .55), p.z - c * (3.2 + B.far) + s * q); if (track.fly) aim.y += clamp((track.at(car.s + 8).y - track.at(car.s).y) / 8, -.45, .45) * 3; } if (mode === 'count' && !ink.calm) return intro(port);
      if (park && !park.halt) { // Einparken: die Kamera bleibt auf der Strasse stehen und schaut auf Laden und Parkplatz
        if (park.phase > 0) orbE += dt; const t = Math.min(1, orbE / 2.8), e = t * t * (3 - 2 * t), q = track.at(track.home), X = Math.sin(q.a), Z = Math.cos(q.a), spot = (v, u, d, h) => v.set(q.x + X * u + Z * d, q.y + h, q.z - Z * u + X * d);
        if (document.body.dataset.mode === 'end') panE += dt; const g = Math.min(1, panE / .9), b = g * g * (3 - 2 * g), m = (x, y) => x + (y - x) * b;
        // erst dem Auto nachschauen, mit dem Ergebnis dann Platz für die Tafel lassen (hochkant unten, quer rechts)
        cam.position.lerp(spot(eye, m(19.5, port ? 21.2 : 20.4), port ? m(-4.6, -2) : m(-3.4, -.6), port ? 1.9 : 1.75), e); aim.lerp(port ? spot(at3, m((car.s - track.home + 27) / 2, 25.6), m((car.d + 8) / 2, 8.5), m(1, .6 - 6.5 * (1 - 1.44 * $('end').offsetTop / Hh()))) : spot(at3, m((car.s - track.home + 26) / 2, 21.7), m((car.d + 8) / 2, 8.5), 1.15), e); cam.up.lerp(at3.set(0, 1, 0), e);
      }
      if (mode === 'end' && (duel || blown || park?.phase > 0)) { // angekommen: um das Auto herum, dahinter die Stadt
        orbE += dt; const u = clamp((orbE - .9) / 4.2, 0, 1), e = u * u * (3 - 2 * u), sd = (Math.sign(car.d) || -1) * (park?.halt ? -1 : 1), w = cama + sd * -(e * (blown ? .72 : 2.55) + Math.max(0, orbE - 5) * (ink.calm || blown ? 0 : .012)), r2 = R + e * (port ? 1.5 : .6), h2 = H - e * (blown ? .9 : 1.75), // nach der Explosion nur bis zur Seite, vorne steht das andere Auto
          sx = port ? 0 : 1.9 * e;
        cam.position.set(p.x - Math.sin(w) * r2, p.y + h2, p.z + Math.cos(w) * r2); cam.up.set(0, 1, 0); aim.lerp(at3.set(p.x + Math.cos(w) * sx, p.y + (port ? -.7 : .75), p.z + Math.sin(w) * sx), e);
        if (blown || model.cam) { const q = track.at(p.s), X = Math.cos(q.a), Z = Math.sin(q.a), l = (cam.position.x - q.x) * X + (cam.position.z - q.z) * Z, o = clamp(l, -5, 5) - l; cam.position.x += X * o; cam.position.z += Z * o; } // auf der Strasse bleiben, daneben stehen Mauer und Bäume
      }
      if (riding()) ride(dt, port, v, k); else { const f = (port ? 64 : 50) + v * 11 + (car.boost > 0 ? 6 : 0); cam.lookAt(aim); cam.fov = fovCut ? f : cam.fov + (f - cam.fov) * k; fovCut = false; }
    }
    settle();
  }
  let duck = 0; // hohe Kamera des Sattelzugs: in der Galerie unter das Dach
  const NEARBY = { back: 0, up: 0, far: 0 }; // Kamera: normale Autos; der Sattelzug braucht mehr Abstand (model.cam)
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
    if (glim && !flared) { flared = true; snd.hit(3200, .05, .35); } // Klick vom Relais
  }
  // Ein Schlag des Countdowns: Zahl, Farbbalken, Blitz, Paukenschlag
  function beat(n) {
    document.body.dataset.beat = n; txt('count', n ? String(n) : 'Go!'); txt('cap', n === 3 ? CARS[sel].name : n === 2 ? (foe ? 'vs ' + CARS[foeI].name : CARS[sel].kind) : '');
    for (const id of ['count', 'fx']) { const l = $(id).classList; l.remove('on'); void $(id).offsetWidth; l.add('on'); }
    snd.boom(n ? .8 : 1); snd.blip(n ? [330 + (3 - n) * 55] : [660, 880, 1320], .1); navigator.vibrate?.(n ? 25 : 70);
  }
  // Gasstösse im Stand: Drehzahl 0..1.1 über den Countdown, wroom-wroom bei 3 und 2, Begrenzer bei 1
  const vroom = (t, a, up = .11, down = .15) => (t < a ? 0 : t < a + up ? (t - a) / up : Math.exp(-(t - a - up) / down));
  const revving = () => { const t = Math.ceil(count) - count; return count > 2 ? .14 + .66 * Math.max(vroom(t, .1), vroom(t, .5)) : count > 1 ? .16 + .92 * Math.max(vroom(t, .06), vroom(t, .48, .15)) : Math.min(1, .3 + t * 5) * .96 + (t > .14 && (t * 12) % 1 > .5 ? .1 : 0); };
  // Knall und Stichflamme genau dann, wenn das Gas weggeht
  const BLASTS = [[2.72, .5], [2.3, .6], [1.79, 1], [1.33, 1.25], [.82, .6], [.66, .7], [.5, .6], [.34, .8], [.18, .7]];
  function bang(k) { fire = k; snd.bang(Math.min(1, k * .75) * .55); if (!ink.calm) shake = Math.max(shake, k * .3); const s = Math.sin(car.phi), c = Math.cos(car.phi); for (const q of model.pipes) for (let i = 0; i < 5 * k; i++) { v3.set(q[0], q[1], q[2] + .1).applyMatrix4(model.body.matrixWorld); const b = 2 + Math.random() * 5, o = (Math.random() - .5) * 3; puffs.emit(v3.x, v3.y, v3.z, { size: .05 + Math.random() * .06, grow: 0, spark: 1, g: 8, vy: .5 + Math.random() * 2.2, max: .45, vx: -s * b + c * o, vz: c * b + s * o }); } }
  function pops(k) { fire = Math.max(fire, k); snd.bang(.16 + k * .12); const s = Math.sin(car.phi), c = Math.cos(car.phi), h = head(car); for (const q of model.pipes) for (let i = 0; i < 3; i++) { v3.set(q[0], q[1], q[2] + .1).applyMatrix4(model.body.matrixWorld); const b = 2 + Math.random() * 4; puffs.emit(v3.x, v3.y, v3.z, { size: .05 + Math.random() * .05, grow: 0, spark: 1, g: 8, vy: .5 + Math.random() * 1.6, max: .35, vx: s * car.v * .8 - Math.sin(h) * b, vz: -c * car.v * .8 + Math.cos(h) * b }); } }
  // Rauch aus der Motorhaube: erst hell und dünn, je kaputter desto dunkler und dichter
  const motor = (m) => m.motor ?? (m.eyes ? m.eyes.slice(1) : [.69, -1.88]); // Höhe und Lage des Motors: vorne, beim Mini-Truck unter der Pritsche
  function engine(dt) {
    const k = clamp((car.harm - SMOKE) / (1 - SMOKE), 0, 1); if (car.harm < SMOKE || (puffT -= dt) > 0) return; puffT = .14 - k * .07;
    const [ey, ez] = motor(model); v3.set((Math.random() - .5) * .8, ey + .1, ez + .45 + Math.random() * .3).applyMatrix4(model.body.matrixWorld);
    puffs.emit(v3.x, v3.y, v3.z, { size: .2 + k * .1 + Math.random() * .1, grow: .7 + k * .4, max: .5 + k * .2, spark: .06 + k * .26, vy: 1 + Math.random() * .7, vx: Math.sin(car.phi) * car.v * .8 + (Math.random() - .5) * .8, vz: -Math.cos(car.phi) * car.v * .8 + (Math.random() - .5) * .8 });
  }
  function exhaust(dt) {
    if (mode === 'count') while (blast < BLASTS.length && count <= BLASTS[blast][0]) { const [at, k] = BLASTS[blast++]; bang(k); if (at < 2 && at > 1) { ink.shout(['BU', 'O', 'N'], W() * (cam.aspect < 1 ? .25 : .86), Hh() * (cam.aspect < 1 ? .375 : .5), near(k > 1.1 ? .19 : .15), k > 1.1 ? -.1 : .06, .36); } }
    if (car.drift && mode === 'drive' && (spit -= dt) < 0) { spit = Math.random() < .35 ? .14 : .5 + Math.random() * 1.3; pops(.75 + Math.random() * .55); } // Fehlzündungen im Drift
    if (launch > .35) fire = Math.max(fire, launch * 1.45); fire *= Math.exp(-dt * 7.5); if (fire < .04) fire = 0; U.uFire.value = Math.min(1, fire); flames.forEach((f, i) => f.update(dt, fire, model.pipes[i], model.body));
  }
  // Reifen drehen im Stand durch (1..0) und beim Losfahren (launch 1..0)
  function burnout(dt) {
    burn = mode === 'count' && count < 1.2 ? 1 : 0; if (launch > 0) launch = Math.max(0, launch - dt * 1.1); const k = Math.max(burn, launch), far = count < 1 && !launch; if (!k || (smokeT -= dt) > 0) return; smokeT = .03;
    const s = Math.sin(car.phi), c = Math.cos(car.phi); for (const w of [2, 3]) { v3.setFromMatrixPosition(model.wheels[w].st.matrixWorld); const side = w === 2 ? -1 : 1, b = 2.5 + Math.random() * 3.5, o = side * (far && side === Math.sign(model.pipes[0][0]) ? .1 : .3 + Math.random() * 1.1); puffs.emit(v3.x - s * .3, v3.y - .12, v3.z + c * .3, { size: .3 + Math.random() * .25, grow: (wet ? 1.5 : 2.1) * (far ? .7 : 1), max: .5 + Math.random() * .3, vy: .5 + Math.random() * .9, vx: -s * b + c * o, vz: c * b + s * o }); }
  }
  const v3 = new THREE.Vector3();
  // Zeitmaschine: schwebt (keine Reifenspuren, kein Reifenrauch). Bei 88 Meilen pro Stunde zieht sie kurz zwei Feuerspuren
  const hovers = (m) => (m.root.userData.air ?? 0) > .3; let trail = 0, crackle = 0;
  function flux(dt) {
    cool = Math.max(0, cool - dt); if (ice > 0) { ice -= dt; if (Math.random() < dt * 24) { v3.set((Math.random() - .5) * 1.7, .5 + Math.random() * .7, (Math.random() - .5) * 3.6).applyMatrix4(model.body.matrixWorld); puffs.emit(v3.x, v3.y, v3.z, { size: .3 + Math.random() * .3, grow: 1.1, max: .7, vy: .9, vx: Math.sin(car.phi) * car.v * .7, vz: -Math.cos(car.phi) * car.v * .7 }); } }
    const k = mode === 'drive' && !way && !run.over && !cool && !(skyway && !car.air) ? clamp((car.v - JUMP + 5) / 5, 0, 1) : 0; // lädt auf: Blitze um die Schnauze
    if (k > 0 && Math.random() < dt * 60 * k) { v3.set((Math.random() - .5) * 2.4, .25 + Math.random() * 1.1, -2.2 + Math.random() * (1 + 3 * k)).applyMatrix4(model.body.matrixWorld); blaze.emit(v3.x, v3.y, v3.z, { size: .5 + Math.random() * .9 * k, grow: 0, max: .14 + Math.random() * .12, spark: 6, vx: Math.sin(car.phi) * car.v, vz: -Math.cos(car.phi) * car.v }); }
    if (k > 0 && (crackle -= dt) < 0) { crackle = .07 + Math.random() * .16; snd.hit(2600 + Math.random() * 2600, .05, .12 + .2 * k); } if (k >= 1) return vanish(); if (trail <= 0) return; trail -= dt;
    const s = Math.sin(head(car)), c = Math.cos(head(car)), n = Math.max(1, Math.round(car.v * dt / .45)); for (const x of [-.8, .8]) for (let i = 0; i < n; i++) { const b = 1.6 + (i + Math.random()) * .45; blaze.emit(car.x + c * x - s * b, track.at(Math.max(0, car.s - b)).y + car.alt + .15, car.z + s * x + c * b, { size: .34 + Math.random() * .22, grow: -.2, max: .5 + Math.random() * .45, spark: 2, vy: .5 + Math.random() * .7 }); }
  }
  // 88 Meilen pro Stunde: Blitz, das Auto ist weg, zwei Feuerspuren brennen die Strasse entlang
  function vanish() {
    leap = .001; nova = ink.calm ? .3 : .85; car.drift = car.boost = car.spin = car.whirl = 0; car.steer = 0; trail = fire = 0; acc = 0; for (let i = 0; i < 3; i++) setTimeout(() => leap && snd.hit(420 - i * 90, .22, .8), i * 90);
    snd.boom(.8); navigator.vibrate?.([30, 40, 30, 40, 60]); if (!ink.calm) { shake = 1; cam.fov += 14; } ink.shout(['GA', 'GA', 'GA'], W() * .5, Hh() * .27, near(.22), -.1, .7); trails.forEach((t) => t.clear());
    for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, q = Math.random() * 1.6; blaze.emit(car.x + Math.cos(a) * q, car.y + Math.random() * 1.6, car.z + Math.sin(a) * q, { size: .8 + Math.random() * 1.4, grow: 0, max: .2 + Math.random() * .3, spark: 6, vx: Math.cos(a) * 4, vz: Math.sin(a) * 4 }); }
  }
  function leaping(dt) {
    leap += dt; const reach = 58 * Math.min(1, leap / .3); for (let i = 0; i < 9; i++) for (const x of [-.8, .8]) { const b = 1 + Math.random() * reach, p = track.at(car.s + b), d = car.d + x; blaze.emit(p.x + Math.cos(p.a) * d, p.y + car.alt + .15, p.z + Math.sin(p.a) * d, { size: .34 + Math.random() * .3, grow: -.2, max: .3 + Math.random() * .3, spark: 2, vy: .5 + Math.random() * .8 }); }
    pose(dt); if (leap > HOLE) appear();
  }
  // Ankunft in der nächsten Zeit: gleiche Strasse, andere Landschaft
  function appear() {
    leap = 0; cool = track.fly ? 40 : 20; ice = 2.6; epoch((era + 1) % ERAS.length); const E = ERAS[era], c = car;
    if (!track.fly) { track.shift(zoneOf(E, Math.floor(c.s / 600), track.biome(c.s), zone0), Math.max(0, c.s - BACK - 120), E.west, E.zones ? !!E.day : day0); world.reset(track, c.s); c.y = track.at(c.s).y + c.alt; if (foe) foe.y = track.at(foe.s).y; }
    flow?.start(c.s); blaze.clear(); puffs.clear(); skids.clear(); trails.forEach((t) => t.clear()); seen = track.biome(c.s + 25); layK = Math.floor((c.s + 150) / 60);
    c.v = AFTER; c.beta = c.turn = c.aim = 0; c.phi = track.at(c.s).a; c.served = -1; cama = c.phi; trail = 1.5; run.leaps = (run.leaps ?? 0) + 1; if (!duel) run.score += 880;
    air(99); nova = ink.calm ? .35 : 1; snd.blast(); snd.boom(1); snd.blip([330, 494, 659, 988], .09); navigator.vibrate?.(120); if (!ink.calm) { shake = 1; cam.fov += 20; } toast(String(E.year)); ink.shout(['DO', 'O', 'N'], W() * .5, Hh() * .27, near(.26), -.1, .9);
  }
  // Abheben und landen auf Knopfdruck
  function wing() { if (mode !== 'drive' || way || leap || !car.spec.fly || track.fly || car.pit || car.rest) return; car.up = !car.up; snd.blip(car.up ? [330, 494, 740] : [740, 494, 330], .07); if (car.up) { trail = Math.max(trail, .5); bang(.9); } navigator.vibrate?.(25); }
  function effects(dt) {
    engine(dt); whip(dt);
    const h = head(car), rx = Math.cos(h), rz = Math.sin(h), slip = car.spin ? .8 : car.drift ? Math.abs(car.beta) : 0, lit = clamp((car.v - 14) / 22, 0, 1) * (.45 + slip) + (car.braking ? .3 : 0);
    model.lamps.forEach((l, i) => { v3.copy(l).applyMatrix4((model.rig ?? model.body).matrixWorld); trails[i].update(v3, rx, rz, Math.min(1, lit) * (lamp === false && !car.braking ? 0 : 1) * (1 - .9 * sun) * (track.fly ? 1 : 1 - car.air)); });
    const air = hovers(model), skid = !air && (launch > .25 || car.drift || car.spin || (car.braking && car.v > 6 && !park)); smokeT -= dt; if (model.flux) flux(dt);
    [2, 3].forEach((w, i) => {
      v3.setFromMatrixPosition(model.wheels[w].st.matrixWorld); v3.y = track.at(car.s - 1.2).y + .02; skids.add(i, skid ? v3 : null, rx, rz);
      if (skid && smokeT <= 0) puffs.emit(v3.x, v3.y + .2, v3.z, { size: .45 + Math.random() * .3, grow: wet ? 1.1 : 2.1, max: wet ? .45 : .85, vx: Math.sin(car.phi) * car.v * .25 + (Math.random() - .5) * 2, vz: -Math.cos(car.phi) * car.v * .25 + (Math.random() - .5) * 2 });
      else if ((wet || air) && car.v > 15 && smokeT <= 0) puffs.emit(v3.x, v3.y + .1, v3.z, { size: .25, grow: 1.3, max: .3, vy: 1, vx: Math.sin(car.phi) * car.v * .5, vz: -Math.cos(car.phi) * car.v * .5 });
    }); if (smokeT <= 0) smokeT = .035;
    if (car.touch && car.v > 8) { const p = track.at(car.s + car.touchAt), sd = car.touch, ed = HALF_W - .1 + (sd < 0 ? track.bay(car.s + car.touchAt) : 0); for (let i = 0; i < (car.hit ? 14 : 1); i++) puffs.emit(p.x + Math.cos(p.a) * sd * ed, p.y + .5, p.z + Math.sin(p.a) * sd * ed, { size: .07 + Math.random() * .07, grow: 0, spark: 1, g: 9, vy: 1 + Math.random() * 3, max: .5, vx: Math.sin(p.a) * car.v * .6 - Math.cos(p.a) * sd * Math.random() * 4, vz: -Math.cos(p.a) * car.v * .6 - Math.sin(p.a) * sd * Math.random() * 4 }); }
  }
  // Der Anhänger schleudert: Rauch und Spuren von seinen hinteren Reifen, Funken und Schlag an der Mauer
  let slam = 0;
  function whip(dt) {
    const t = car.tow; if (!t) return; const k = clamp((Math.abs(t.out) - .13) * 3.2, 0, 1) * clamp(car.v / 12, 0, 1), h = t.psi, rx = Math.cos(h), rz = Math.sin(h), w = model.wheels, puff = Math.random() < dt * 30 * k; slam -= dt;
    [w.length - 2, w.length - 1].forEach((i, n) => { v3.setFromMatrixPosition(w[i].st.matrixWorld); v3.y = track.at(t.b.s - 2).y + .02; if (!foe) skids.add(2 + n, k > .1 ? v3 : null, rx, rz); if (puff) puffs.emit(v3.x, v3.y + .2, v3.z, { size: .5 + Math.random() * .3, grow: wet ? 1.2 : 2.2, max: wet ? .45 : .8, vx: Math.sin(car.phi) * car.v * .25 + (Math.random() - .5) * 2, vz: -Math.cos(car.phi) * car.v * .25 + (Math.random() - .5) * 2 }); });
    if (!t.touch || car.v < 8) return; const tail = car.spec.tow.tail, p = track.at(Math.max(0, t.b.s - tail / 2)), hard = slam < 0; if (hard) { snd.hit(620, .22, .55); shake = Math.max(shake, .3); } slam = .5;
    for (let i = 0; i < (hard ? 14 : 2); i++) puffs.emit(p.x + Math.cos(p.a) * t.touch * (HALF_W - .1), p.y + .6 + Math.random() * .8, p.z + Math.sin(p.a) * t.touch * (HALF_W - .1), { size: .07 + Math.random() * .08, grow: 0, spark: 1, g: 9, vy: 1 + Math.random() * 3, max: .5, vx: Math.sin(p.a) * car.v * .6 - Math.cos(p.a) * t.touch * Math.random() * 4, vz: -Math.cos(p.a) * car.v * .6 - Math.sin(p.a) * t.touch * Math.random() * 4 });
  }
  // Der Gegner: Rauch, Reifenspuren, Rücklichtbahnen, Funken beim Rempeln
  function foeFx(dt) {
    const c = foe, h = head(c), rx = Math.cos(h), rz = Math.sin(h), slip = c.drift ? Math.abs(c.beta) : 0, lit = clamp((c.v - 14) / 22, 0, 1) * (.45 + slip) + (c.braking ? .3 : 0), skid = !hovers(foeM) && (c.drift || launch > .25 || (c.braking && c.v > 6));
    foeM.lamps.forEach((l, i) => { v3.copy(l).applyMatrix4((foeM.rig ?? foeM.body).matrixWorld); trails[2 + i].update(v3, rx, rz, Math.min(1, lit) * (1 - .9 * sun)); }); const puff = (foeSmoke -= dt) <= 0; if (puff) foeSmoke = .05;
    [2, 3].forEach((w) => { v3.setFromMatrixPosition(foeM.wheels[w].st.matrixWorld); v3.y = track.at(c.s - 1.2).y + .02; skids.add(w, skid ? v3 : null, rx, rz); if (skid && puff) puffs.emit(v3.x, v3.y + .2, v3.z, { size: .4 + Math.random() * .3, grow: wet ? 1.1 : 1.9, max: wet ? .4 : .7, vx: Math.sin(c.phi) * c.v * .3 + (Math.random() - .5) * 2, vz: -Math.cos(c.phi) * c.v * .3 + (Math.random() - .5) * 2 }); });
    const k = duel.bump; duel.bump = 0; if (k < .6) return; if (k > 3) harm(car, (k - 2) * .012); const y = track.at(car.s).y + .5, mx = (car.x + c.x) / 2, mz = (car.z + c.z) / 2;
    for (let i = 0; i < Math.min(16, 4 + k * 4); i++) puffs.emit(mx, y, mz, { size: .07 + Math.random() * .07, grow: 0, spark: 1, g: 9, vy: 1 + Math.random() * 3, max: .5, vx: Math.sin(car.phi) * car.v * .7 + (Math.random() - .5) * 7, vz: -Math.cos(car.phi) * car.v * .7 + (Math.random() - .5) * 7 });
    shake = Math.max(shake, Math.min(.8, k * .1)); if (snd.t0 > U.uT.value) return; snd.t0 = U.uT.value + .3; snd.hit(900, .25, Math.min(.9, .2 + k * .1)); if (k > 3) { ink.shout(['GA', 'N'], W() * .5, Hh() * .33, near(.24), -.12, .6); navigator.vibrate?.(30); }
  }
  const W = () => innerWidth, Hh = () => viewH, near = (f) => (Math.min(W(), Hh()) * f);
  let wasDrift = 0;
  let ahead = 0;
  function lead() { // Führungswechsel ansagen
    const g = duel.gap, now = g > 3 ? 1 : g < -3 ? -1 : ahead; if (now !== ahead && ahead && mode === 'drive' && !duel.tFoe) { toast(now > 0 ? 'You lead' : CARS[foeI].name + ' leads'); snd.blip(now > 0 ? [660, 990] : [440, 330], .1); } ahead = now;
  }
  // Umschwung beim Hin und Her: Rauchstoss von den Hinterreifen, Kreischen (jedes Mal höher), kurzer Ruck, Zähler
  function swing(n) {
    for (const w of [2, 3]) { v3.setFromMatrixPosition(model.wheels[w].st.matrixWorld); for (let i = 0; i < 6; i++) puffs.emit(v3.x, v3.y + .2, v3.z, { size: .5 + Math.random() * .4, grow: wet ? 1.4 : 2.6, max: wet ? .5 : .9, vx: Math.sin(car.phi) * car.v * .3 + (Math.random() - .5) * 5, vz: -Math.cos(car.phi) * car.v * .3 + (Math.random() - .5) * 5 }); }
    snd.hit(1500 + Math.min(8, n) * 180, .3, .28); if (n < 2) return; toast(n + ' swings'); snd.blip([440 + Math.min(10, n) * 70], .08);
  }
  function events(ev) {
    if (car.drift && car.drift !== wasDrift) { const L = car.drift > 0; ink.shout(['GI', 'YA', 'A'], W() * (L ? .33 : .67), Hh() * .33, near(.2), L ? -.22 : .16, .9); }
    wasDrift = car.drift;
    if (car.hit) { shake = Math.min(1, car.hit * .09); snd.hit(700, .35, Math.min(1, car.hit * .12)); if (car.hit > 4) ink.shout(['GA', 'N'], W() * .5, Hh() * .33, near(.3), -.12, .7); navigator.vibrate?.(40); }
    if (car.boost > 0 && !boosted) { ink.shout(['DO', 'DO', 'DO'], W() * .5, Hh() * .27, near(.18), -.14, .9); snd.hit(2400, .3, .25); } boosted = car.boost > 0;
    for (const e of ev) {
      if (e === 'ring') { const n = show.streak; snd.blip([523 * 2 ** (Math.min(12, n) / 12), 784 * 2 ** (Math.min(12, n) / 12)], .08); if (n > 1) toast(n + ' rings'); }
      if (e === 'gate') { toast('+' + Math.round(run.added) + ' s'); snd.blip([660, 880, 1320]); }
      if (e === 'bank') { toast('+' + num(run.banked)); snd.blip([880, 1175], .1); }
      if (e === 'swing') swing(run.swings);
      if (e === 'spin') { toast(run.spun + '\u00b0 spin'); snd.blip(run.spun === 360 ? [523, 784, 1047] : [523, 698], .08); }
      if (e === 'lost') toast('Chain lost');
      if (e === 'mult') { snd.blip([520 + run.mult * 90], .09); $('mult').classList.remove('pop'); void $('mult').offsetWidth; $('mult').classList.add('pop'); }
    }
  }
  let tt; function toast(s) { if (!words) return; const t = $('toast'); t.textContent = s; t.classList.remove('show'); void t.offsetWidth; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 1300); }

  const ticks = Array.from({ length: 16 }, () => $('rev').appendChild(document.createElement('i')));
  const txt = (id, s) => { const e = $(id); if (e.textContent !== s) e.textContent = s; };
  let mot, tyres, foeEar; // Motor und Reifen des eigenen Autos, Motor des Gegners (engine.js)
  function revs() { gear = car.v < 1 ? 'N' : mot.gear; return clamp(.12 + mot.rpm * .88, .1, 1); }
  // Ton: Motor und Reifen reagieren auf Gas, Gang, Steigung, Winkel, Nässe und Untergrund, der Hall auf die Umgebung
  const ROOM = { stadt: .34, vorort: .13, berg: .12, bambus: .1, sakura: .05, schlucht: .3, ruine: .3 };
  function engines(dt, live) {
    const b = track.biome(car.s), air = !!track.fly || car.alt > .3, scene = track.scene?.(Math.floor(car.s / 60)), dust = WASTE[b] || early() ? .85 : 0, i = { v: car.v, brake: car.braking, drift: car.drift, beta: car.beta, spin: car.spin, air, slope: air ? 0 : (track.at(car.s + 6).y - track.at(car.s).y) / 6, launch: mode === 'drive' ? launch : 0, rev: mode === 'count' ? Math.min(1.03, revving()) : null };
    const ev = live ? [...mot.step(dt, i), ...tyres.step(dt, { ...i, phi: car.phi, grip: car.spec.grip, wet: rainK, dust, burn: Math.max(burn * .8, launch * .75) })] : []; snd.drive(dt, mot, tyres, ev, { v: car.v, wet: live ? rainK : 0, air, room: air ? 0 : scene === 'galerie' ? .6 : ROOM[b] ?? 0, live });
    // Das nächste andere Auto hört man von der Seite, auf der es ist, im Vorbeifahren mit Doppler
    let o = foe && mode !== 'end' ? foe : null, far = 60, id = o && CARS[foeI].id, r = 0, l = 0; if (o) { if (dt) foeEar.step(dt, { v: o.v, brake: o.braking, drift: o.drift, beta: o.beta, rev: mode === 'count' ? Math.min(1, revving() * .9) : null }); r = foeEar.rpm; l = foeEar.load; }
    else if (!blown) { o = flow?.cars.filter((c) => !c.crashed).sort((a, b) => Math.abs(a.s - car.s) - Math.abs(b.s - car.s))[0]; far = 110; if (o) { id = o.spec.id; r = clamp(.22 + o.v / 60, 0, .8); l = .55; } }
    const near = o && live ? clamp(1 - Math.abs(o.s - car.s) / far, 0, 1) ** 2 * (foe ? .8 : 1) : 0, side = o ? ((o.x - car.x) * Math.cos(car.phi) + (o.z - car.z) * Math.sin(car.phi)) / 9 : 0; snd.foe(id, r, l, near, o ? (o.s > car.s ? 1 : -1) * (car.v - (o.dir ?? 1) * o.v) : 0, side);
  }
  function hud() {
    const r = mode === 'count' ? revving() : revs(), n = Math.round(r * 16); txt('kmh', String(speed(car.v))); txt('unit', mph ? 'mph' : 'km/h'); txt('gear', String(gear)); if (car.spec.fly) { txt('year', String(ERAS[way ? 0 : era].year)); $('year').style.setProperty('--k', cool && !leap ? 1 - cool / (track.fly ? 40 : 20) : 1); $('year').classList.toggle('ready', !cool); txt('fly', car.up ? 'Land' : 'Fly'); $('fly').classList.toggle('on', !!car.up); } ticks.forEach((t, i) => t.classList.toggle('on', i < n));
    document.body.classList.toggle('race', vs); txt('tl', duel ? 'Place' : way ? 'Garage' : free ? mph ? 'Miles' : 'Km driven' : 'Time'); txt('sl', duel ? 'Gap' : 'Score');
    if (duel) { const g = duel.gap, end = duel.end, first = duel.tFoe ? false : g >= 0; txt('time', first ? '1/2' : '2/2'); $('tb').classList.toggle('low', !first && mode === 'drive'); txt('score', (g < 0 ? '-' : '+') + num(Math.abs(g)) + ' m'); txt('dist', num(Math.max(0, end - car.s)) + ' m'); $('pm').style.left = clamp(car.s / end, 0, 1) * 100 + '%'; $('pf').style.left = clamp(foe.s / end, 0, 1) * 100 + '%'; }
    else { const left = way ? Math.max(0, track.home + APPROACH - car.s) : run.gate - car.s; txt('time', way ? num(left) : free ? weit(car.s, 1) : run.time.toFixed(1)); $('time').parentElement.classList.toggle('low', !way && run.time < 8 && mode === 'drive'); txt('score', num(run.score)); txt('dist', fury && !way ? num(run.wrecks ?? 0) + ' wrecked' : free && !way ? '' : num(Math.max(0, left)) + ' m'); }
    const hp = clamp(1 - car.harm, 0, 1), H = $('hp'), pc = Math.ceil(hp * 100); if (H.ariaValueNow !== String(pc)) { H.ariaValueNow = pc; H.firstElementChild.firstElementChild.style.width = pc + '%'; H.className = hp <= 1 - SMOKE ? (hp <= .3 ? 'low' : 'mid') : ''; }
    const cb = mob && !way && !run.over ? combo(run) : 0, on = run.chain > 0 || cb > 0; $('chain').classList.toggle('on', on); if (cb) { txt('mult', 'x' + Math.min(10, cb)); txt('pts', '+' + num(run.lastPts ?? 0)); txt('deg', cb > 1 ? cb + ' in a row' : ''); } else if (on) { txt('mult', 'x' + run.mult); txt('pts', num(run.chain)); txt('deg', Math.round(Math.abs(car.beta) * 57.3) + '°'); }
    const c = track.corners.find((c) => c.end - 10 > car.s), d = c ? c.s - car.s : 999, show = mode === 'drive' && d < 130; $('note').classList.toggle('on', show);
    if (show) { $('arrow').style.transform = `scaleX(${c.dir})`; txt('kind', c.turn > 1.75 ? 'Hairpin' : c.radius < 58 ? 'Tight' : c.radius < 80 ? 'Medium' : 'Wide'); txt('in', d > 0 ? Math.round(d / 10) * 10 + ' m' : 'now'); }
  }

  // Garage
  const STAT = ['Speed', 'Accel', 'Grip', 'Drift'];
  function garage() {
    if (photo) shoot(false); if (mode !== 'garage') lamp = null; skyway = nuke = false; mode = 'garage'; dark(); document.body.dataset.mode = mode; document.body.classList.remove('intro', 'wait', 'goal', 'lost'); launch = burn = fire = 0; for (const id of ['count', 'fx']) $(id).classList.remove('on'); setup(store.get('strecke', 5)); const c = CARS[sel]; txt('name', c.name); document.body.classList.toggle('long', c.name.length > 7); txt('kindc', c.kind); txt('info', c.note);
    $('stats').innerHTML = STAT.map((s, i) => `<div><span>${s}</span><b role="img" aria-label="${c.stats[i]} out of 10">${Array.from({ length: 10 }, (_, k) => `<i class="${k < c.stats[i] ? 'on' : ''}"></i>`).join('')}</b></div>`).join('');
    const b = store.get('best', {})[key()]; txt('go', vs ? 'Start race' : 'Start run'); $('sky').hidden = !(c.id === 'delo' || c.ram); options();
    const d = store.get('duelle', {})[key()]; if (vs) txt('best', d ? tally(d) + (d.t ? ', best time ' + clock(d.t) : '') : 'No race with this car yet'); else txt('best', b ? 'Best ' + num(b.score) + ' points, ' + weg(b.m, 1) : 'No best run with this setup yet');
    store.set('auto', CARS[sel].id);
  }
  const tally = (d) => d.w + (d.w === 1 ? ' win, ' : ' wins, ') + d.l + (d.l === 1 ? ' loss' : ' losses');
  const key = () => nuke ? CARS[sel].id + ARTS[art][0] + (fury && !free ? '-90' : '') : CARS[sel].id + (fury ? '-fury' : '') + (weather === 'regen' ? '-regen' : '') + (skyway ? '-sky' : free ? '-endlos' : '');
  const pick = (d) => { popK = -.6; idle = 0; sel = (sel + d + CARS.length) % CARS.length; models[sel].k = 0; garage(); snd.blip([440], .08); };
  function go() {
    lamp = null; snd.start(); mode = 'count'; ahead = 0; document.body.classList.remove('goal', 'lost'); dark(); setup((Math.random() * 1e9) | 0); snd.warm(foe ? [CARS[foeI].id] : flow ? [...CARS.filter((c) => !c.fly && (nuke || !c.ram)).map((c) => c.id), 'truck'] : []); close(); txt('again', vs ? 'Race again' : 'Run again'); document.body.dataset.mode = 'drive'; count = 3; popK = -2; flared = false; launch = fire = blast = 0; document.body.classList.add('intro', 'wait'); beat(3); const runs = store.get('fahrten', 0); store.set('fahrten', runs + 1); const first = fury && !nuke ? store.get('rammen', 0) : runs; if (fury && !nuke) store.set('rammen', first + 1); txt('hint', fury ? 'Steer on the left, the throttle is automatic. Ram everything. Quick hits in a row count up to x10.' : 'Steer on the left, the throttle is automatic. Turn into a corner and hold Drift. Too many crashes wreck the car.'); const news = first < 3 ? null : NEWS.find(([k]) => store.get(k, 0) < 3); if (news) { store.set(news[0], store.get(news[0], 0) + 1); txt('hint', news[1]); } let fresh = false; const sk = skyway || nuke ? store.get(nuke ? 'bombe' : 'himmel', 0) : 9; if (nuke) { store.set('bombe', sk + 1); txt('hint', 'Watch the sky ahead. ' + ARTS[art][1]); } if (CARS[sel].fly && !skyway) { const z = store.get('zeit', 0); store.set('zeit', z + 1); if (z < 3) txt('hint', 'Tap Fly to glide over traffic, tap Land to come back down. Hit 88 mph (142 km/h) to jump to another year.'); fresh = z < 3; } if (skyway) { store.set('himmel', sk + 1); txt('hint', 'After 500 m the car takes off. In the air: thumb left and right to steer, up and down to climb and dive. Fly through the rings.'); } $('hint').classList.toggle('on', skyway || nuke ? sk < 3 : first < 3 || !!news || fresh); input.steer = 0; input.drift = input.brake = false; release();
  }
  // Zeit abgelaufen: Punkte sind gezählt, weiterfahren in die Stadt bis zum Laden
  function book() { run.m = car.s; const all = store.get('best', {}), b = run.old === undefined ? (run.old = all[key()] ?? null) : run.old, rec = !b || run.score > b.score; if (rec) { all[key()] = { score: run.score, m: run.m }; store.set('best', all); } return { rec, best: b }; }
  function cash() { run.over = true; const pts = Math.round(run.chain * run.mult); run.score += pts; run.bestChain = Math.max(run.bestChain, pts); run.chain = 0; }
  // Endlos: beim Pausieren schon sichern (die App kann jederzeit geschlossen werden), beim Verlassen samt laufender Kette
  const stash = () => { if (free && !run.over && run.score > 0) book(); };
  // Aussteigen mitten in der Fahrt: die Punkte bis hierher zählen, nur ein Rennen verfällt
  const leave = () => { if (!duel && mode === 'pause' && !run.over) { cash(); if (run.score > 0) book(); } };
  function timeUp(broken = false) {
    way = book(); car.up = false; world.goHome(car.s); const o = CARS.map((_, i) => i).filter((i) => i !== sel && !CARS[i].ram && !flow?.cars.some((c) => c.model === i)), a = o.splice((Math.random() * o.length) | 0, 1)[0];
    abstellen([[a, 40.5, -4.7, 0], [o[(Math.random() * o.length) | 0], 47, -4.7, 0]]); // zwei andere stehen schon am Strassenrand
    toast(burning ? 'Car on fire' : broken ? 'Car wrecked' : free ? 'Score saved' : 'Time up'); snd.blip([660, 550, 440], .12); const my = way; setTimeout(() => { if (way === my && mode === 'drive') toast('To the garage'); }, 1500);
  }
  // Motor aus, eine halbe Sekunde später klackt der Schalter und das Licht erlischt
  function lights(dt) { park.off = (park.off ?? 0) + dt; if (park.off > .5) { if (lit === 1) snd.hit(1800, .04, .35); lit = Math.max(0, lit - dt * 7); } }
  // Am Ziel: niemand wird mehr gerammt
  function parkIn() { mode = 'end'; document.body.dataset.mode = 'arrive'; release(); acc = 0; flow = null; beams.forEach((b) => (b.visible = false)); dark(); park = car.tow ? new Halt(car) : new Parking(car); }
  function finish() {
    const { rec, best: b } = way; document.body.dataset.mode = 'end';
    txt('endt', blown ? 'Blown up' : rec ? 'New best' : burning ? 'Burnt out' : wreck ? 'Car wrecked' : 'Back in the garage'); txt('ends', num(run.score));
    const rows = fury ? [['Cars wrecked', num(run.wrecks ?? 0)], ['Best streak', num(run.bestCombo ?? 0)], ['Top speed', tempo(run.top)], [rec ? 'Distance' : 'Best', rec ? weg(run.m) : num(b.score)]] : [['Distance', weg(run.m)], skyway ? ['Rings', num(run.rings ?? 0)] : ['Best chain', num(run.bestChain)], ['Top speed', tempo(run.top)], [rec && !blown ? 'Car' : 'Best', rec ? (blown ? 'New best' : CARS[sel].name) : num(b.score)]];
    $('endl').innerHTML = rows.map(([a, c]) => `<div><dt>${a}</dt><dd>${c}</dd></div>`).join(''); snd.blip(rec ? [660, 880, 1100, 1320] : [440, 330, 220]);
  }
  // Rennen vorbei: erst in die Stadt rollen, dann das Ergebnis zeigen
  function arrived() {
    mode = 'end'; document.body.dataset.mode = 'arrive'; release(); const won = duel.won, my = duel, all = store.get('duelle', {}), d = all[key()] ?? { w: 0, l: 0, t: 0 }, rec = !d.t || my.tMe < d.t; d[won ? 'w' : 'l']++; if (rec) d.t = my.tMe; all[key()] = d; store.set('duelle', all);
    document.body.classList.add('goal'); document.body.classList.toggle('lost', !won); txt('count', won ? 'Win!' : 'Lost'); $('count').classList.remove('on'); void $('count').offsetWidth; $('count').classList.add('on'); snd.boom(1); snd.blip(won ? [660, 880, 1100, 1320] : [440, 330, 220]); navigator.vibrate?.(60);
    txt('endt', won ? 'You beat ' + CARS[foeI].name : CARS[foeI].name + ' wins'); txt('ends', clock(my.tMe));
    const rows = [[won ? 'Ahead by' : 'Behind by', my.margin.toFixed(1) + ' s'], ['Top speed', tempo(my.top)], [rec ? 'New best' : 'Best', clock(d.t)], ['Races won', d.w + ' of ' + (d.w + d.l)]];
    $('endl').innerHTML = rows.map(([a, c]) => `<div><dt>${a}</dt><dd>${c}</dd></div>`).join(''); setTimeout(() => { if (duel === my && mode === 'end') { $('count').classList.remove('on'); document.body.dataset.mode = 'end'; } }, 2600);
  }
  function pause(on) { if (on && (mode === 'drive' || mode === 'count')) { pause.was = mode; mode = 'pause'; document.body.dataset.mode = 'pause'; release(); if (!duel && !way) stash(); $('heim').hidden = !!duel || !!way || pause.was !== 'drive'; $('foto').hidden = pause.was !== 'drive'; } else if (!on && mode === 'pause') { mode = pause.was; document.body.dataset.mode = 'drive'; last = 0; } }
  $('prev').onclick = () => pick(-1); $('next').onclick = () => pick(1);  $('go').onclick = $('again').onclick = go; $('sky').onclick = () => { if (!CARS[sel].ram) { skyway = true; return go(); } snd.start(); txt('artr', 'vs ' + (foeSel >= 0 && foeSel !== sel ? CARS[foeSel].name : 'Random')); txt('artf', long ? 'No timer' : RUSH + ' seconds'); document.body.dataset.panel = 'special'; }; $('back').onclick = close; for (const b of document.querySelectorAll('[data-art]')) b.onclick = () => { nuke = true; art = b.dataset.art; go(); }; $('restart').onclick = () => { leave(); go(); }; $('home').onclick = $('out').onclick = garage; $('quit').onclick = () => { leave(); garage(); }; $('heim').onclick = () => { snd.start(); cash(); pause(false); }; $('pause').onclick = () => pause(true); $('resume').onclick = () => { snd.start(); pause(false); };
  for (const b of LAMPS) b.onclick = flick; $('view').onclick = nextView; $('foto').onclick = $('gcam').onclick = () => shoot(true); $('cx').onclick = () => shoot(false); $('cd').onclick = noon; $('cp').onclick = () => { px = !px; resize(); txt('cp', px ? 'Pixel' : 'Normal'); }; $('snap').onclick = snap; $('more').onclick = () => { $('shot').hidden = true; }; $('keep').onclick = () => { if (shotFile) keep(shotFile, shotUrl); };
  // Einstellungen: alles an einem Ort, erreichbar aus Garage, Pause und Ergebnis
  let tip = '';
  function options() {
    const on = (id, v) => $(id).setAttribute('aria-pressed', v), off = store.get('stumm', false), r = foeSel >= 0 && foeSel !== sel ? CARS[foeSel].name : 'Random';
    on('solo', !want.vs && !want.free && !want.fury); on('free', want.free && !want.fury); on('race', want.vs); on('fury', want.fury); on('timed', !long); on('endless', long); $('len').hidden = !want.fury; $('rival').hidden = !want.vs; $('rl').hidden = !want.vs && !want.fury; txt('rl', want.fury ? 'Length' : 'Rival'); on('dry', want.weather === 'klar'); on('wet', want.weather === 'regen'); on('mix', want.weather === 'zufall'); for (const l in LEVELS) on('t-' + l, busy === l); $('tr').hidden = $('trs').hidden = want.vs || want.fury; /* jede Art zeigt nur, was für sie gilt */ on('smooth', !px); on('pixel', px); on('dfree', !fixed); on('dfixed', fixed); car.fixed = fixed; on('kph', !mph); on('mph', mph); on('words', words); on('nowords', !words); document.body.classList.toggle('still', !words); ink.mute = !words; on('loud', !off); on('mute', off); txt('rival', r); txt('place', ortName()); snd.mute(!off);
    store.set('rennen', want.vs); store.set('endlos', want.free && !want.fury); store.set('rumble', want.fury); store.set('rumbleendlos', long); store.set('gegner', CARS[foeSel]?.id ?? -1); store.set('wetter', want.weather); store.set('verkehr', busy); store.set('bild', px ? 'pixel' : 'normal'); store.set('drift', fixed ? 'fest' : 'frei'); store.set('texte', words); store.set('mph', mph); store.set('orte', want.places); const T = timeOf(want.places); on('sun', !!T); on('moon', T !== true); for (const b of TILES) b.setAttribute('aria-pressed', want.places.includes(b.dataset.ort));
    for (const [id, v] of [['tags', true], ['nachts', false]]) on(id, allOf(v).every((c) => want.places.includes(c))); txt('ortt', 'Tap the sun or the moon to choose when you drive where.' + (T === 'beide' ? ' The sun rises and sets on the way.' : want.places.length > 1 ? ' The places take turns.' : ''));
    txt('sum', [want.fury ? 'FuryRumble, ' + (long ? 'infinite' : RUSH + ' s') : want.vs ? 'Race vs ' + r : want.free ? 'Infinite' : 'Drift run', { klar: 'Clear', regen: 'Rain', zufall: 'Changing weather' }[beachy() ? 'klar' : want.weather], T === 'beide' ? 'Day and night' : T ? 'Day' : 'Night', ortName(), ...(px ? [] : ['Normal look'])].map((s) => s.replaceAll(' ', '\u00a0')).join('\u00a0/ '));
    txt('tip', tip || (mode !== 'garage' && later() ? 'Your changes start with the next run.' : ''));
  }
  const later = () => !skyway && !nuke && (want.vs !== vs || want.fury !== fury || (want.fury && want.free !== free) || (!want.vs && want.free !== free) || want.weather !== weather || want.places.join() !== places.join()), names = () => [...new Set(want.places.map(nameOf))], ortName = () => { const n = names(); return n.length === 1 ? BIOMES[n[0]].name : n.length === 7 ? 'All places' : n.length + ' places'; }, beachy = () => names().join() === 'strand', TILES = [...document.querySelectorAll('[data-ort]')];
  // Hinweise zu neuen Kniffen, je drei Fahrten lang
  const NEWS = [['ruck', 'New: spins. Without Drift, rip the stick from one side all the way to the other. Let go for a 360, keep holding for a 180.'], ['tank', 'New: gas stations in the suburbs repair your car. Watch for the red sign, pull over to the left and the car stops by itself.'], ['rast', 'New: you can drive into the rest area on the mountain. Watch for the blue sign, pull over to the left and brake to park.'], ['wahl', 'New: two ways to drift. New: your thumb sets the angle. Classic: you pick the side, the car takes its full angle. Choose under Settings / Drift.']];
  const TIPS = { sun: 'Sunshine at all your places. Tap the button next to it to choose day or night for each one.', moon: 'Night at all your places. Tap the button next to it to choose day or night for each one.', fury: 'The road is packed. Ram the cars with a Mad car, they blow up. Quick hits in a row count up to x10. Only walls hurt you.', timed: RUSH + ' seconds on the clock. Wreck as many cars as you can.', endless: 'No timer. Pause and tap Drive home to finish.', solo: 'Drift for points and reach the time gates. When time is up, drive on to the garage.', free: 'No timer, no gates. Drive as long as you like. Pause and tap Drive home to finish.', race: 'One against one down the pass. The finish is in the city.', dfree: 'New drift. While you hold Drift, your thumb sets the angle. Swing left and right as you like, or let go of the stick to stay sideways.', dfixed: 'The old drift. The stick picks the side and the car takes its full angle. Pull across to swing, or steer a little against the slide to drift straight.', words: 'Points, warnings and manga words pop up while you drive.', kph: 'Speed in km/h, distance in km.', mph: 'Speed in mph, distance in miles.', nowords: 'Nothing pops up while you drive. Oncoming cars still honk.', dry: 'Dry road, full grip.', wet: 'Slippery road, longer slides. Drift points x1.25, and 2 s more per gate in drift runs.', mix: 'Rain comes and goes while you drive.', 't-off': 'No oncoming cars.', 't-low': 'A car comes towards you now and then. Stay left.', 't-medium': 'Regular oncoming traffic. A smoking car that crashes head-on blows up.', 't-high': 'Busy road, hardly a break. A smoking car that crashes head-on blows up.' };
  const change = (id, f) => { $(id).onclick = () => { snd.start(); f(); tip = beachy() && (id === 'wet' || id === 'mix') ? 'It never rains at the beach. This counts for all other places.' : TIPS[id] || ''; if (mode === 'garage') garage(); else { if (tip && later() && !id.startsWith('t-')) tip += ' From your next start.'; options(); } snd.blip([520], .08); }; };
  const as = (m) => { want.vs = m === 'race'; want.fury = m === 'fury'; want.free = m === 'free' || (want.fury && long); swap = want.fury && !CARS[sel].ram && !fury; }; for (const m of ['solo', 'free', 'race', 'fury']) change(m, () => as(m)); for (const [id, v] of [['timed', false], ['endless', true]]) change(id, () => { long = want.free = v; }); change('dry', () => { want.weather = 'klar'; }); change('wet', () => { want.weather = 'regen'; }); change('mix', () => { want.weather = 'zufall'; });
  for (const l in LEVELS) change('t-' + l, () => { busy = l; if (!way) flow?.set(l, car.s); jams(); });
  // Sonne und Mond: alle gewählten Orte nur am Tag oder nur in der Nacht
  const only = (v) => { want.places = chosen(want.places.map((c) => code(nameOf(c), v))); }; change('sun', () => only(true)); change('moon', () => only(false));
  // Orte wählen: jeder am Tag, in der Nacht oder beides, zuoberst alle auf einmal. Einer bleibt immer
  const pickOrte = (l) => { if (!l.length) { snd.hit(300, .08, .4); return; } want.places = chosen(l); snd.start(); snd.blip([520], .08); if (mode === 'garage') garage(); else options(); };
  for (const b of TILES) b.onclick = () => { const o = b.dataset.ort; pickOrte(want.places.includes(o) ? want.places.filter((p) => p !== o) : [...want.places, o]); };
  const allOf = (v) => Object.keys(BIOMES).map((b) => code(b, v)); for (const [id, v] of [['tags', true], ['nachts', false]]) $(id).onclick = () => { const l = allOf(v), rest = want.places.filter((p) => !l.includes(p)); pickOrte(l.every((p) => want.places.includes(p)) ? rest : [...rest, ...l]); };
  $('place').onclick = () => { snd.start(); snd.blip([520], .08); options(); document.body.dataset.panel = 'orte'; }; const back = () => { tip = mode !== 'garage' && later() ? 'Your places change with the next run.' : ''; options(); document.body.dataset.panel = 'settings'; }; $('ortok').onclick = back;
  change('rival', () => { do foeSel = foeSel >= CARS.length - 1 ? -1 : foeSel + 1; while (foeSel === sel); });
  const look = (v) => { px = v; resize(); draw(); }; change('smooth', () => look(false)); change('pixel', () => look(true));
  change('dfree', () => { fixed = false; }); change('dfixed', () => { fixed = true; });
  change('kph', () => { mph = false; }); change('mph', () => { mph = true; });
  change('words', () => { words = true; }); change('nowords', () => { words = false; $('toast').classList.remove('show'); ink.clear(); });
  change('loud', () => store.set('stumm', false)); change('mute', () => store.set('stumm', true));
  function close() { delete document.body.dataset.panel; tip = ''; }
  for (const b of document.querySelectorAll('.set')) b.onclick = () => { tip = ''; options(); document.body.dataset.panel = 'settings'; };
  $('done').onclick = close;
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(true); snd.c?.suspend(); } else if (mode !== 'pause') snd.c?.resume(); });
  // Garage: Auto mit dem Finger drehen, hoch und runter ändert die Blickhöhe
  let ox = 0, oy = 0, ot = 0; const turned = () => $('turn').classList.toggle('on', !store.get('gedreht', false)); turned();
  $('gl').addEventListener('pointerdown', (e) => { if (mode !== 'garage' || photo) return; held = e.pointerId; ox = e.clientX; oy = e.clientY; ot = e.timeStamp; spin = 0; });
  addEventListener('pointermove', (e) => { if (e.pointerId !== held) return; const dx = (e.clientX - ox) * .0085, ms = Math.max(4, e.timeStamp - ot); orb += dx; tilt = clamp(tilt + (e.clientY - oy) * .004, .03, .62); spin = spin * .6 + clamp(dx / ms * 1000, -7, 7) * .4; ox = e.clientX; oy = e.clientY; ot = e.timeStamp; idle = 0; if (Math.abs(dx) > .02 && !store.get('gedreht', false)) { store.set('gedreht', true); turned(); } });
  for (const t of ['pointerup', 'pointercancel', 'blur']) addEventListener(t, (e) => { if (t !== 'blur' && e.pointerId !== held) return; if (e.timeStamp - ot > 90) spin = 0; held = null; idle = 0; });

  // Steuerung. Touch: Zustand wird bei jedem Ereignis neu aus ALLEN aufliegenden Fingern berechnet.
  // So kann nichts hängen bleiben, wenn iOS ein einzelnes Loslassen verschluckt (z. B. bei Systemgesten).
  const pad = $('pad'), knob = $('knob'), btn = { drift: $('drift'), brake: $('brake') };
  const steerTo = (x, y) => { let u = 0, l = 0; if (x !== null) { const b = pad.getBoundingClientRect(); if (b.width) { u = clamp((x - b.left - b.width / 2) / (b.width * .4), -1, 1); if (track?.fly) l = clamp((b.top + b.height / 2 - y) / (b.height * .5), -1, 1); } } input.lift = Math.sign(l) * Math.max(0, Math.abs(l) - .22) / .78; input.steer = Math.sign(u) * Math.pow(Math.abs(u), 1.25); knob.style.transform = l ? `translate(${u * pad.clientWidth * .36}px,${-l * pad.clientHeight * .24}px)` : u ? `translateX(${u * pad.clientWidth * .36}px)` : ''; };
  const press = (k, on) => { input[k] = on; btn[k].classList.toggle('down', on); };
  const release = () => { steerTo(null); press('drift', false); press('brake', false); keys.clear(); };
  // iOS löst keinen Klick aus, solange ein zweiter Finger aufliegt oder wenn der Finger beim Tippen rutscht. Beim Fahren liegt fast
  // immer ein Daumen auf. Pause und Ausstieg gelten darum schon beim Berühren, alle anderen Knöpfe klicken bei zwei Fingern selbst
  const AT_ONCE = [$('pause'), $('out'), $('lamp'), $('view')], taps = new Map();
  const tap = (e) => {
    if (e.type === 'touchcancel') return taps.clear();
    if (e.type === 'touchstart') for (const t of e.changedTouches) {
      const b = t.target.closest?.('button'); if (!b || b.closest('.ctl')) continue;
      if (AT_ONCE.includes(b)) { if (e.cancelable) e.preventDefault(); b.click(); } else taps.set(t.identifier, { b, x: t.clientX, y: t.clientY, two: false });
    }
    if (e.touches.length > 1) for (const q of taps.values()) q.two = true;
    if (e.type === 'touchend') for (const t of e.changedTouches) { const q = taps.get(t.identifier); taps.delete(t.identifier); if (q?.two && Math.hypot(t.clientX - q.x, t.clientY - q.y) < 24 && q.b.offsetParent) { if (e.cancelable) e.preventDefault(); q.b.click(); } }
  };
  const touches = (e) => {
    let x = null, y = 0, drift = false, brake = false;
    for (const t of e.touches) { if (pad.contains(t.target)) { x = t.clientX; y = t.clientY; } else if (btn.drift.contains(t.target)) drift = true; else if (btn.brake.contains(t.target)) brake = true; }
    if (e.type === 'touchstart') for (const t of e.changedTouches) if ($('fly').contains(t.target)) wing();
    steerTo(x, y); press('drift', drift); press('brake', brake);
    if (e.cancelable && e.type === 'touchstart' && e.target.closest?.('.ctl')) e.preventDefault(); // keine Zurück-Geste, keine Lupe
    tap(e);
  };
  for (const t of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) addEventListener(t, touches, { passive: false, capture: true });
  addEventListener('pointercancel', release, true);
  // Maus
  let grab = null; const mouse = (e) => e.pointerType !== 'touch';
  addEventListener('pointerdown', (e) => { if (!mouse(e)) return; if ($('fly').contains(e.target)) return wing(); if (pad.contains(e.target)) { grab = 'pad'; steerTo(e.clientX, e.clientY); } else for (const k in btn) if (btn[k].contains(e.target)) { grab = k; press(k, true); } });
  addEventListener('pointermove', (e) => { if (mouse(e) && grab === 'pad') { if (e.buttons) steerTo(e.clientX, e.clientY); else { grab = null; steerTo(null); } } });
  addEventListener('pointerup', (e) => { if (!mouse(e) || !grab) return; if (grab === 'pad') steerTo(null); else press(grab, false); grab = null; });
  for (const t of ['blur', 'pagehide', 'resize']) addEventListener(t, release);
  for (const t of ['contextmenu', 'gesturestart', 'dblclick']) document.addEventListener(t, (e) => e.target.id !== 'pic' && e.preventDefault()); document.addEventListener('touchmove', (e) => { if (!e.target.closest('.panel')) e.preventDefault(); }, { passive: false });
  addEventListener('keydown', (e) => {
    const drive = mode === 'drive' || mode === 'count';
    if (/^l$/i.test(e.key) && !e.repeat) return flick(); if (/^c$/i.test(e.key) && !e.repeat) return nextView(); if (photo) { if (e.key === 'Escape') { if ($('shot').hidden) shoot(false); else $('shot').hidden = true; } else if (/^(Arrow.*|[wasdqe])$/i.test(e.key)) { keys.add(e.key.toLowerCase()); e.preventDefault(); } return; }
    if (mode === 'garage' && e.key === 'ArrowLeft') pick(-1); else if (mode === 'garage' && e.key === 'ArrowRight') pick(1); else if (e.key === 'Escape' && document.body.dataset.panel) document.body.dataset.panel === 'orte' ? back() : close(); else if ((e.key === 'Escape' || e.key === 'p') && !e.repeat && !document.body.dataset.panel) pause(mode !== 'pause');
    else if (drive && !e.repeat && /^f$/i.test(e.key)) wing();
    else if (drive && /^(Arrow|[ adswe]$)/i.test(e.key)) { keys.add(e.key.toLowerCase()); e.preventDefault(); }
  });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  addEventListener('pointerdown', (e) => { if (!e.target.closest?.('.top') && (park?.phase > 0 || blown?.t > 1.2) && document.body.dataset.mode === 'arrive') finish(); }); // Tippen zeigt das Ergebnis sofort
  const has = (...k) => k.some((x) => keys.has(x));

  // Arten für den Stau (Nummern wie in KINDS), der Kastenwagen etwas öfter. Die Modelle werden vor dem Start geladen, sonst ruckelt es
  const QUEUE = KINDS.map((i, k) => [CARS[i] ?? FLEET[i - CARS.length], k]).filter(([c]) => !c.ram && !c.fly); QUEUE.push(...Array(3).fill(QUEUE.at(-1)));
  function jams() { if (!flow || nuke) return; flow.kinds = QUEUE; if (busy === 'high') crowd.warm(QUEUE.map((q) => q[1])); }
  // Zwei von fünf sind Kastenwagen, eines von sieben ein Mini-Truck (hat eigene Modelle), sonst Autos aus der Garage. Endzeit-Autos nur im Ödland
  function nextCar() {
    const r = Math.random(), want = r < .4 ? 'truck' : r < .54 ? 'kei' : '', all = models.map((_, i) => i).filter((i) => i !== sel && i !== MAD && CARS[i]?.id !== 'kei' && (nuke || !CARS[i]?.ram) && !CARS[i]?.fly && !flow.cars.some((c) => c.model === i)), l = all.filter((i) => (FLEET[i - CARS.length]?.id ?? '') === want), o = l.length ? l : all, i = o[(Math.random() * o.length) | 0];
    models[i].k = rainK; return [CARS[i] ?? FLEET[i - CARS.length], i];
  }
  function clash({ car: c, b }) { // Zusammenstoss mit dem Gegenverkehr: Funken zwischen den Autos
    const y = car.y + .5, x = (car.x + c.x) / 2, z = (car.z + c.z) / 2; for (let i = 0; i < Math.min(26, 6 + b); i++) puffs.emit(x, y, z, { size: .07 + Math.random() * .08, grow: 0, spark: 1, g: 9, vy: 1 + Math.random() * 4, max: .6, vx: (Math.random() - .5) * 13, vz: (Math.random() - .5) * 13 });
    snd.boom(Math.min(1, .3 + b * .03));
  }
  // Motor fängt Feuer: das Auto ist kaputt und fährt brennend zur Garage
  function ignite() { if (burning) return; burning = 1; car.harm = 1; snd.hit(500, .9, .9); if (way) toast('Car on fire'); for (let i = 0; i < 10; i++) flameAt((Math.random() - .5) * 1.1, 1, motor(model)[1] + Math.random() * .6, .7 + Math.random() * .5); }
  // Rauchendes Auto frontal in den Gegenverkehr: Feuerball, der Lauf ist an Ort und Stelle vorbei
  function explode() {
    if (!way) { cash(); way = book(); } mode = 'end'; document.body.dataset.mode = 'arrive'; release(); car.up = false; acc = 0; dark(); ink.clear(); toast(''); blown = { t: 0, side: Math.random() < .5 ? -1 : 1 }; burning = 1; car.harm = 1; wreck = true; lit = 0; car.v = Math.min(car.v, 5); orbE = -.5;
    const y = car.y + .7, sx = Math.sin(car.phi), sz = -Math.cos(car.phi), ex = car.x + sx, ez = car.z + sz;
    fireball(blaze, ex, y, ez, { k: 1.25, calm: ink.calm }); brands.add(floor(car.s), ex, y, ez, 10, 0, 0, 1.2); U.uBlaze.value = ink.calm ? 1 : 2.4;
    snd.blast(); shake = 1; navigator.vibrate?.([90, 40, 160]); ink.shout(['DO', 'O', 'N'], W() * .5, Hh() * .24, near(.3), -.1, 1.5);
  }
  // FuryRumble: Einschläge, Explosionen und brennende Trümmer der gerammten Autos
  function havoc(dt, ev) {
    const r = () => Math.random() - .5, fx = Math.sin(car.phi), fz = -Math.cos(car.phi); boomT -= dt; shoutT -= dt; let n = 0;
    for (const { type, car: c, power } of ev) {
      const x = c.x, y = c.y + c.h + .6, z = c.z, far = Math.hypot(x - cam.position.x, z - cam.position.z);
      if (type === 'hit') {
        if (!way && !run.over) { run.lastPts = smash(run); n++; } for (let i = 0; i < 9; i++) bursts.emit(x, y, z, { size: .07 + Math.random() * .1, grow: 0, spark: i % 3 ? 1 : 3, g: 9, vy: 2 + Math.random() * 5, max: .6, vx: fx * car.v * .6 + r() * 14, vz: fz * car.v * .6 + r() * 14 });
        shake = Math.max(shake, Math.min(.55, .15 + power * .012)); snd.hit(800, .22, .7); snd.boom(.5);
      } else if (type === 'boom') {
        fireball(bursts, x, y, z, { k: .82, vx: c.vx, vz: c.vz, calm: ink.calm || far < 9 }); if (far < 70) brands.add(floor(c.s), x, y, z, 2, c.vx, c.vz);
        if (far < 45) { U.uBlaze.value = Math.max(U.uBlaze.value, 1.5 - far / 40); shake = Math.max(shake, .5 - far * .008); } if (far < 110) { if (boomT < 0) { boomT = .4; snd.blast(); navigator.vibrate?.(35); } else snd.boom(.6); }
        if (shoutT < 0 && far < 60) { shoutT = 1.1; const k = Math.random() < .5; ink.shout(k ? ['DO', 'O', 'N'] : ['GA', 'N'], W() * (k ? .3 : .7), Hh() * .3, near(.2), k ? -.14 : .12, .8); }
      } else if (far < 70) { snd.hit(420, .18, .4); for (let i = 0; i < 6; i++) bursts.emit(x, c.y + .2, z, { size: .08, grow: 0, spark: 1, g: 9, vy: 1 + Math.random() * 3, max: .4, vx: c.vx * .6 + r() * 6, vz: c.vz * .6 + r() * 6 }); }
    }
    if (n) { $('mult').classList.remove('pop'); void $('mult').offsetWidth; $('mult').classList.add('pop'); if (run.combo >= 5 && Math.floor(run.combo / 5) > Math.floor((run.combo - n) / 5)) { toast(run.combo + ' in a row'); snd.blip([660, 880, 1100], .08); } }
    for (const c of mob.cars) if (c.boom && c.fly < 4 && Math.random() < dt * 22 && (c.x - car.x) ** 2 + (c.z - car.z) ** 2 < 6400) { const smoke = Math.random() < .35; bursts.emit(c.x + r() * 1.2, c.y + c.h + .8, c.z + r() * 1.2, smoke ? { size: .5, grow: 1.1, max: .8, spark: .47, vy: 1.8, vx: c.vx * .4, vz: c.vz * .4 } : { size: .5 + Math.random() * .5, grow: -.3, max: .35 + Math.random() * .25, spark: 2, vy: 1.6, vx: c.vx * .8, vz: c.vz * .8 }); }
  }
  // Nach der Explosion: ausrollen, brennen, dann das Ergebnis
  function burnt(dt) {
    blown.t += dt; acc = Math.min(acc + dt, .1); while (acc >= 1 / 120) { acc -= 1 / 120; if (car.v > 0) { step(car, { steer: 0, brake: true }, 1 / 120); car.v = Math.max(0, car.v - 5 / 120); } else car.braking = false; flow.step(car, 1 / 120, null); }
    car.hit = 0; U.uChar.value = Math.min(1, blown.t * 6); if (blown.t > .62 && !blown.down) { blown.down = true; shake = .5; snd.boom(.8); } world.update(car.s); pose(dt); effects(dt); for (const g of glows) g.o.visible = false; if (blown.t > 3.4 && document.body.dataset.mode === 'arrive') finish();
  }
  const floor = (s) => { const p = track.at(Math.max(0, s)), m = (track.at(Math.max(0, s) + 2).y - p.y) / 2, X = Math.sin(p.a), Z = -Math.cos(p.a); return (x, z) => p.y + m * ((x - p.x) * X + (z - p.z) * Z); }; // Strasse als schiefe Ebene um Meter s
  const POOL = [[-1.35, -1.9, .9], [1.4, -1.2, .8], [-1.45, -.9, .7], [1.45, -.3, .8], [-1.4, .1, .6], [-.8, -2.6, 1], [.7, -2.7, .9], [-1.3, 1, .55], [1.7, -2.2, .6], [1.5, .8, .5]]; // Pfützen neben dem Auto: x, z, Grösse
  function flameAt(x, y, z, size) { v3.set(x, y, z).applyMatrix4(model.body.matrixWorld); blaze.emit(v3.x, v3.y, v3.z, { size, grow: -size * .35, max: .4 + Math.random() * .3, spark: 2, vy: 1.3 + Math.random() * 1.6, vx: Math.sin(car.phi) * car.v * .93 + (Math.random() - .5) * .8, vz: -Math.cos(car.phi) * car.v * .93 + (Math.random() - .5) * .8 }); }
  // Flammen, Russ und Feuerschein, solange das Auto brennt; in der Garage geht das Feuer aus
  function fires(dt) {
    if (park?.phase > 0) burning = Math.max(.001, burning - (burning > .001 ? dt / 2.4 : 0)); const on = burning > .01; U.uBlaze.value += ((on ? burning * (blown ? .85 : .5) * (.8 + Math.random() * .35) + (blown ? Math.max(0, (ink.calm ? .6 : 1.9) - blown.t * 1.6) : 0) : 0) - U.uBlaze.value) * Math.min(1, dt * 14); if (!on) return;
    if ((blazeT -= dt) > 0) return; blazeT = blown ? .03 : .034; const l = model.motor ? model.motor[1] : model.eyes?.[2] ?? -1.9, z = blown ? (model.motor ? -1.1 + Math.random() * 2.4 : l * .9 + Math.random() * -l * 1.5) : l + .35 + Math.random() * .7, y = blown && z > -.7 ? 1.15 : .82;
    flameAt((Math.random() - .5) * 1.15, y, z, (blown ? 1.15 : .5) * (.7 + Math.random() * .7) * (.4 + burning * .6)); if (Math.random() < (blown ? .5 : .28)) { v3.set((Math.random() - .5) * .8, y + .7, z).applyMatrix4(model.body.matrixWorld); blaze.emit(v3.x, v3.y, v3.z, { size: blown ? .8 : .45, grow: blown ? 1.3 : .9, max: blown ? 1.9 : 1.1, spark: .46, vy: 2, vx: Math.sin(car.phi) * car.v * .7, vz: -Math.cos(car.phi) * car.v * .7 }); }
    if (blown) for (let i = 0; i < 2; i++) { const a = POOL[(Math.random() * POOL.length) | 0]; v3.set(a[0], .15, a[1]).applyMatrix4(model.root.matrixWorld); v3.y = track.at(car.s).y + .2; blaze.emit(v3.x, v3.y, v3.z, { size: a[2] * (.6 + Math.random() * .6), grow: -.3, max: .35 + Math.random() * .35, spark: 2, vy: 1 + Math.random() * 1.3 }); } // brennendes Benzin auf der Strasse
    if (Math.random() < .12) snd.hit(1500 + Math.random() * 2200, .04, .1);
  }
  // Abheben nach 500 m: Knall, Feuerspur, Räder klappen ein
  function takeoff() { flew = true; trail = 1.7; bang(1.6); snd.boom(1); snd.blip([330, 494, 659, 988], .1); if (!ink.calm) { shake = 1; cam.fov += 22; } navigator.vibrate?.(80); toast('Take-off'); ink.shout(['BU', 'O', 'O'], W() * .5, Hh() * .27, near(.24), -.12, .9); }
  // Atomschlag: Blitz am Horizont, Sekunden später die Druckwelle; danach brennt der Himmel und die Autos sind verrostet
  function bomb(dt) {
    if (doom.t < 0 && car.s > STRIKE && !way && mode === 'drive') { doom.strike(ink.calm); snd.hit(240, 2.6, .8); navigator.vibrate?.(60); }
    const hit = doom.update(dt, cam, car, U.uFog.value, !!way || car.s > track.city - 90, ink.calm); nova = Math.max(0, nova - dt * 1.9); $('nova').style.opacity = doom.on && doom.glare > .02 ? Math.min(1, doom.glare ** 1.5 * 1.1).toFixed(2) : nova > .02 ? Math.min(1, nova * 1.2).toFixed(2) : 0; if (doom.crack) { doom.crack = false; snd.hit(300, 1.1, .7); }
    pyre.update(dt); if (!doom.on) return; if (hit) {
      snd.blast(); snd.boom(1.2); navigator.vibrate?.([140, 50, 260]); shake = ink.calm ? .5 : 2; if (!ink.calm) cam.fov += 16; crowd.rust = true; rosten(true); if (mob) { if (flow) { for (const c of flow.cars) { const o = mob.add(c.s, c.dir < 0 ? 2 : 1, kindOf(c.model)); o.d = c.d; o.v = c.v; mob.place(o); } flow.cars = []; } mob.blast(car, doom.G.x, doom.G.z, 150); mob.full = 14; } if (foe) foe.v *= .82; if (mode === 'drive') { car.v *= .82; if (!car.tow) car.turn += (car.d > 0 ? -1 : 1) * 2.2; } ink.shout(['DO', 'O', 'O', 'N'], W() * .5, Hh() * .25, near(.27), -.1, 1.7);
      const dx = car.x - doom.G.x, dz = car.z - doom.G.z, l = Math.hypot(dx, dz) || 1; for (let i = 0; i < 26; i++) { const a = 14 + Math.random() * 60, w = (Math.random() - .5) * 46, y = track.at(car.s).y; pyre.emit(car.x - dx / l * a - dz / l * w, y + Math.random() * 4, car.z - dz / l * a + dx / l * w, { size: 1.6 + Math.random() * 1.8, grow: 3, max: 1.3 + Math.random() * .8, spark: i % 5 ? .2 : .46, vx: dx / l * 38, vz: dz / l * 38, vy: 1 + Math.random() * 2, wait: a / 60 }); }
    }
    if ((pyreT -= dt) < 0) { pyreT = .05; for (const g of world.chunks.values()) for (const [x, y, z, k] of g.userData.fires ?? []) { const d = (x - car.x) ** 2 + (z - car.z) ** 2; if (d > 19000 || Math.random() > .42) continue; const smoke = Math.random() < .22; pyre.emit(x + (Math.random() - .5) * k * .5, y + .2, z + (Math.random() - .5) * k * .5, smoke ? { size: k * .7, grow: k * .8, max: 1.9, spark: .46, vy: 3.4, vx: 1.6 } : { size: k * (.5 + Math.random() * .5), grow: -k * .4, max: .45 + Math.random() * .35, spark: 2, vy: 2 + k, vx: .8 }); } }
  }
  let layK = 0, rested = false, mend = false, rattle = 0; // Rastplatz: schon angekündigt, schon geparkt
  function tick(dt) {
    if (leap) return leaping(dt);
    const kb = (has('arrowright', 'd') ? 1 : 0) - (has('arrowleft', 'a') ? 1 : 0), inp = api.bot ? api.bot(car) : { steer: kb || input.steer, drift: input.drift || has(' '), brake: input.brake || (!track.fly && has('arrowdown', 's')), spin: has('e'), thumb: !kb, lift: input.lift || (track.fly ? (has('arrowup', 'w') ? 1 : 0) - (has('arrowdown', 's') ? 1 : 0) : 0) };
    acc = Math.min(acc + dt, .1); let ev = [], hit = 0, boom = false; const crash = [], H = 1 / 120;
    if (duel) while (acc >= H && mode === 'drive') { acc -= H; step(car, inp, H); hit = Math.max(hit, car.hit); if (duel.step(H)) arrived(); }
    else while (acc >= H && !boom && (way || !run.over)) { acc -= H; step(car, inp, H); if (mob) { const l = []; if (flow) mob.adopt(car, flow, kindOf, l); l.push(...mob.step(car, H, fury && !way)); for (const e of l) if (e.type === 'hit' && !e.chain) { if (car.spec.ram) car.v *= .988; else { car.v *= .92; harm(car, .03); } } crash.push(...l); } if (flow) { const b = flow.step(car, H, way || early() ? null : nextCar); if (b) { clash(b); const o = outcome(b, SMOKE); if (o === 'blast') boom = true; else if (o === 'fire') ignite(); } } hit = Math.max(hit, car.hit); if (!way) { ev.push(...score(run, car, H)); if (skyway) { const e = show.step(car, run); if (e) ev.push(e); } } }
    if (skyway && !flew && car.air > .02 && !way) takeoff(); if (track.fly && Math.abs(track.lift(car.s) - 72) < 12 && Math.random() < dt * 40) puffs.emit(car.x + (Math.random() - .5) * 9, car.y + (Math.random() - .5) * 3, car.z + (Math.random() - .5) * 9, { size: 1.4 + Math.random(), grow: 3, max: .5, vy: 0, vx: Math.sin(car.phi) * car.v * .5, vz: -Math.cos(car.phi) * car.v * .5 });
    if (!duel && !fury && !way) { const k = Math.floor((car.s + 150) / 60); if (k !== layK) { layK = k; const e = track.scene(k); if (e === 'rast') toast('Rest area on the left'); if (e === 'tank') toast('Gas station on the left'); } } const fix = car.rest && track.scene(Math.floor(car.s / 60)) === 'tank'; if (car.rest && !rested) toast(fix && car.harm > 0 ? 'Repairing' : 'Parked'); rested = !!car.rest;
    if (fix && car.harm > 0) { mend = true; if ((rattle -= dt) < 0) { rattle = .09 + Math.random() * .3; snd.hit(1800 + Math.random() * 1600, .035, .22); } } else if (mend) { mend = false; if (!car.harm) { snd.blip([523, 659, 784, 1047], .1); toast('Repaired'); } } if (smoking && car.harm < SMOKE * .6) smoking = false;
    car.hit = hit; rainy(dt); world.update(car.s); pose(dt); oncoming(dt); effects(dt); if (duel) { foeFx(dt); lead(); } if (mob) havoc(dt, crash); events(ev); if (boom) return explode();
    if (car.v > car.spec.top * .93 && (rumble -= dt) < 0) { rumble = 3.5; ink.shout(['DO', 'DO'], W() * .2, Hh() * .3, near(.17), .3, 1); }
    if (!smoking && car.harm >= SMOKE) { smoking = true; toast('Engine smoking'); }
    if (car.harm >= 1) { // kaputt: Notlauf. Im Drift-Lauf geht es direkt zur Garage, im Rennen mit letzter Kraft ins Ziel in der Stadt
      if (!wreck) { wreck = true; bang(1.1); if (duel) toast('Car wrecked'); else if (!way && !run.over) { cash(); timeUp(true); } }
      car.spec.top = Math.max(CARS[sel].top * .68, car.spec.top - dt * 8);
    }
    if (way) { if (car.s > track.home + APPROACH - clamp((car.v * car.v) / 20, 45, 215)) parkIn(); } else if (run.over) timeUp();
  }
  function frame(now) {
    requestAnimationFrame(frame); let dt = Math.min(.05, last ? (now - last) / 1000 : .016); last = now; if (blown && blown.t < .4 && !ink.calm) dt *= .45; // Explosion in Zeitlupe
    if (mode !== 'pause') {
      U.uT.value += dt; rain.u.uT.value += dt;
      if (mode === 'count') { const a = Math.ceil(count); count -= dt; const b = Math.ceil(count); if (count < 1) document.body.classList.remove('intro'); if (b !== a) { beat(Math.max(0, b)); if (b <= 0) { mode = 'drive'; launch = 1; bang(1.6); if (!ink.calm) { shake = 1; cam.fov += 20; } setTimeout(() => mode === 'drive' && ink.shout(['BU', 'O', 'O'], W() * .5, Hh() * .27, near(.24), -.12, .9), 620); setTimeout(() => { if (mode !== 'count') { $('count').classList.remove('on'); $('fx').classList.remove('on'); document.body.classList.remove('wait'); } }, 900); setTimeout(() => $('hint').classList.remove('on'), nuke ? 2800 : 5000); } } }
      if (mode === 'drive') tick(dt); else if (mode === 'garage' || mode === 'count') { rainy(dt); pose(dt); } else if (mode === 'end' && blown) burnt(dt); else if (mode === 'end' && duel) { acc = Math.min(acc + dt, .1); while (acc >= 1 / 120) { acc -= 1 / 120; duel.step(1 / 120); } world.update(car.s, 1, BACK); pose(dt); effects(dt); foeFx(dt); } else if (mode === 'end') { park.step(dt); if (mob) havoc(dt, mob.step(car, dt, false, false)); world.update(car.s, 1, BACK); pose(dt); effects(dt); if (park.done) { if (document.body.dataset.mode === 'arrive') finish(); lights(dt); } }
      burnout(dt); exhaust(dt); fires(dt); brands.update(dt, blown ? blaze : bursts); puffs.update(dt); blaze.update(dt); bursts.update(dt); camera(dt); air(dt); bomb(dt); rain.u.uC.value.copy(cam.position); rain.u.uV.value.set(-Math.sin(car.phi) * car.v, 0, Math.cos(car.phi) * car.v); hud();
      const live = mode === 'drive' || mode === 'count' || (mode === 'end' && !blown && (car.v > 2 || (!!park && !park.done))); const ct = Math.ceil(count) - count; engines(dt, live);
      ink.draw(dt, mode === 'drive' ? clamp((car.v - 18) / 28, 0, 1) * .85 + (car.boost > 0 ? .4 : 0) + launch * .9 : mode === 'count' ? Math.max(0, 1 - ct * 2.6) * .9 + (count < 1 ? ct * .5 : 0) : 0, W() / 2, Hh() * .36);
      draw();
      frames++; slow += dt > .024 ? 1 : 0; if (frames === 120) { if (!px && slow > 70 && ratio > 1) { ratio = Math.max(1, ratio - .4); resize(); } frames = slow = 0; }
    } else { engines(0, false); if (photo) frozen(dt); }
  }
  const api = { bot: null, feuer: () => fire, get state() { return { photo, view, inside: !!dressed, era: ERAS[era].year, leap, cool, mode, car, run, foe, duel, track, world, flow, rains, info: gl.info.render }; } }; window.nightpass = api;
  addEventListener('resize', resize); resize(); garage(); requestAnimationFrame(frame);
}
// Lichtkegel des Gegners auf der Strasse
function headlight() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 118, 6, 64, 118, 118); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#999'); g.addColorStop(1, '#000'); x.fillStyle = g; x.beginPath(); x.moveTo(46, 128); x.lineTo(0, 0); x.lineTo(128, 0); x.lineTo(82, 128); x.fill();
  const q = new THREE.PlaneGeometry(7, 16); q.rotateX(-Math.PI / 2); q.translate(0, .06, -10); const m = new THREE.Mesh(q, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: 0x5c5636, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }));
  m.matrixAutoUpdate = false; m.visible = false; m.renderOrder = 2; return m;
}
try { boot(); } catch (e) { console.error(e); document.body.dataset.mode = 'fail'; }
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && window.top === window) navigator.serviceWorker.register('sw.js').then((r) => r.update()).catch(() => {});
