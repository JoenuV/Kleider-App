import { rng } from './rng.js';

// Landschaften entlang der Strecke. Alle ZONE Meter kommt im Zufallsmodus eine andere, die Kurven bleiben davon unberührt.
export const ZONE = 600;
// Querschnitt in Metern über der Fahrbahn: w Mauer rechts, r1/r2 Gelände rechts bei +8/+28, l1/l2 links bei -9/-28; g Gefälle; day: nur am Tag, sonst nur in der Nacht; hard: ab der Grenze voll flach, der Übergang liegt beim Nachbarn
export const BIOMES = {
  berg: { name: 'Mountain', w: 2.6, r1: 7, r2: 24, l1: -7, l2: -20, g: 1, fog: [.047, .094, .196], sky: [1, 1, 1] },
  sakura: { name: 'Cherry blossoms', w: 1.1, r1: 2.8, r2: 9, l1: -1.6, l2: -6, g: .8, fog: [.13, .09, .22], sky: [1.18, .93, 1.12] },
  bambus: { name: 'Bamboo', w: 0, r1: .6, r2: 3.5, l1: -.3, l2: -1.5, g: .6, fog: [.035, .13, .13], sky: [.85, 1.12, 1] },
  reis: { name: 'Rice fields', w: 0, r1: -.7, r2: -.7, l1: -.7, l2: -.7, g: .12, hard: true, day: true, fog: [.06, .125, .27], sky: [1.05, 1.08, 1.15] },
  vorort: { name: 'Suburbs', w: 0, r1: .05, r2: .05, l1: -.05, l2: -.05, g: .3, hard: true, day: true, fog: [.055, .09, .2], sky: [1, 1, 1.04] },
  strand: { name: 'Beach', w: 0, r1: .2, r2: 2.4, l1: -.5, l2: -2.2, g: 0, hard: true, day: true, fog: [.05, .13, .24], sky: [1, 1.05, 1.1] },
  stadt: { name: 'City', w: 0, r1: .1, r2: .1, l1: -.1, l2: -.1, g: .3, hard: true, fog: [.05, .085, .19], sky: [1, 1, 1] },
};
// Ödland, nur im Special der Endzeit-Autos (src/waste.js), darum nicht in BIOMES und nicht wählbar
export const WASTE = {
  ruine: { name: 'Dead city', w: 0, r1: 0, r2: 0, l1: 0, l2: 0, g: .2, hard: true, fog: [.5, .24, .13], sky: [1, .92, .9] },
  wueste: { name: 'Dune sea', w: 0, r1: .9, r2: 4.5, l1: .6, l2: 3.6, g: .3, fog: [.78, .43, .2], sky: [1.05, 1.02, 1] },
  sturm: { name: 'Sandstorm', w: 0, r1: .1, r2: .3, l1: .1, l2: .3, g: .2, hard: true, fog: [.6, .35, .17], sky: [.9, .85, .8] },
  schlucht: { name: 'Red canyon', w: 0, r1: .1, r2: .2, l1: .1, l2: .2, g: .4, hard: true, fog: [.62, .28, .15], sky: [1, .9, .86] },
  oel: { name: 'Oil fields', w: 0, r1: 0, r2: 0, l1: 0, l2: 0, g: .2, hard: true, fog: [.4, .19, .12], sky: [.82, .7, .7] },
};
export const LAND = { ...BIOMES, ...WASTE }, HEAT = { fog: [.52, .26, .14], sky: [1, .95, .92] }; // HEAT: Reisfelder nach der Druckwelle
// Luft am Tag: Nebel und Farbe des Himmels, GOLD: Abendrot auf dem Heimweg
export const DAY = { strand: { fog: [.7, .91, .97], sky: [1, 1, 1] }, reis: { fog: [.74, .9, .92], sky: [1, 1, .99] }, vorort: { fog: [.76, .89, .96], sky: [1, 1, 1] } }, GOLD = [.98, .56, .34];
// Jeder Ort geht am Tag und in der Nacht. Eine Wahl heisst «strand:tag» oder «strand:nacht», ein Name allein nimmt die übliche Zeit (day)
export const code = (b, day = !!BIOMES[b].day) => b + (day ? ':tag' : ':nacht'), nameOf = (c) => c.split(':')[0], isDay = (c) => c.endsWith(':tag');
export const placesOf = (day) => ['zufall', ...Object.keys(BIOMES).filter((b) => !!BIOMES[b].day === day)], PLACES = ['zufall', ...Object.keys(BIOMES)];
// Welche Orte zu welcher Zeit gelten: place ist ein Name, «zufall» (die üblichen einer Tageszeit) oder eine eigene Auswahl. ohne: im Rennen kommt die Stadt erst am Schluss
export function chosen(place = 'berg', ohne = [], day = false) {
  const own = (Array.isArray(place) ? place : BIOMES[nameOf(place)] ? [place] : placesOf(day).slice(1)).map((p) => (BIOMES[p] ? code(p) : p)), all = Object.keys(BIOMES).flatMap((b) => [code(b, true), code(b, false)]).filter((c) => own.includes(c)), l = all.filter((c) => !ohne.includes(nameOf(c)));
  return l.length ? l : all.length ? all : [code('berg')];
}
// Tageszeit einer Auswahl: true Tag, false Nacht, 'beide' wechselt unterwegs
export const timeOf = (list) => { const n = list.filter(isDay).length; return n === 0 ? false : n === list.length ? true : 'beide'; };
// Reihenfolge der Zonen: immer alle einmal gemischt, nie zweimal dieselbe hintereinander. Bei Tag und Nacht gemischt kommen die Orte
// einer Zeit zusammen: mindestens BLOCK Zonen am Stück, und beide Zeiten dauern ähnlich lange, auch wenn eine nur einen Ort hat
export const BLOCK = 3;
export function zones(seed, all) {
  if (all.length < 2) return () => all[0];
  const r = rng(seed ^ 0x5eed), list = [], mix = (l) => { const bag = [...l]; for (let i = bag.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [bag[i], bag[j]] = [bag[j], bag[i]]; } return bag; };
  const deck = (l) => { let bag = [], last = null; return () => { if (!bag.length) { bag = mix(l); if (bag.length > 1 && nameOf(bag[0]) === last) bag.push(bag.shift()); } const c = bag.shift(); last = nameOf(c); return c; }; }; // zieht Karten, neu gemischt wird erst, wenn alle dran waren
  const T = timeOf(all) === 'beide' ? [all.filter(isDay), all.filter((c) => !isDay(c))] : [all], D = T.map(deck), most = Math.max(...T.map((l) => l.length)), N = T.map((l) => Math.max(BLOCK, l.length, Math.ceil(most * .7))); let k = T.length > 1 && r() < .5 ? 1 : 0;
  return (n) => { n = Math.max(0, n); while (list.length <= n) { for (let i = 0; i < N[k]; i++) list.push(D[k]()); k = (k + 1) % T.length; } return list[n]; };
}
const KEYS = ['w', 'r1', 'r2', 'l1', 'l2', 'g'];
// Abwechslung am Berg: jeder 60-m-Abschnitt kann eine Szene haben (src/hill.js), dafür wird das Gelände ebener
export const SCENE = 60, HILL = { dorf: { w: .1, r1: .1, r2: 14 }, hof: { l1: -.1, l2: -13 }, rast: { l1: -.1, l2: -8 }, galerie: {}, schrein: { w: .1, r1: 3.4, r2: 20 } };
const BAG = [['dorf', .17], ['hof', .15], ['rast', .3], ['galerie', .09], ['schrein', .07]]; // Anteile, der Rest bleibt Wald
// Rastplatz: so viele Meter reicht der Platz bei Meter u des Abschnitts über den linken Strassenrand hinaus (Einfahrt, Platz, Ausfahrt)
export const BAY = 9.4, bay = (u) => BAY * Math.max(0, Math.min(1, (u - 4) / 14, (58 - u) / 20));
export function hill(seed, k) { const pick = (n) => { let v = rng((seed ^ 0x4111) + n * 7919)(); for (const [s, p] of BAG) if ((v -= p) < 0) return s; return null; }, me = pick(k); return k < 2 || me === pick(k - 1) ? null : me; }
// Querschnitt bei Meter s; at(s) liefert die Landschaft, city den Beginn der Stadt am Schluss
export function profile(at, s, city = Infinity, scene) {
  const me = at(s), P = LAND[me], lo = Math.floor(s / ZONE) * ZONE, hi = lo + ZONE, o = { ...P };
  if (P.hard) return o;
  const S = HILL[scene]; if (S) { const d = s - Math.floor(s / SCENE) * SCENE; for (const e in S) { const u = Math.min(1, Math.min(d, SCENE - d) / (e[1] === '2' ? 24 : 14)); o[e] += (S[e] - o[e]) * u * u * (3 - 2 * u); } }
  for (const [n, d] of [[at(lo - 1), s - lo], ...(hi < city ? [[at(hi), hi - s]] : []), ['stadt', city - s]]) { if (n === me || s < 0) continue; const Q = LAND[n], len = Q.hard ? 90 : 45, u = Math.max(0, 1 - d / len), k = u * u * (3 - 2 * u) * (Q.hard ? 1 : .5); if (k) for (const e of KEYS) o[e] += (Q[e] - o[e]) * k; }
  return o;
}
