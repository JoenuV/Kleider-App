import * as THREE from 'three';
import { buildHachi } from './hachi.js';
import { buildKaze } from './kaze.js';
import { buildOni } from './oni.js';
import { buildYuki } from './yuki.js';
import { buildR32 } from './r32.js';
import { buildKing } from './king.js';
import { buildMiata } from './miata.js';
import { buildKei, buildTruck } from './truck.js';
import { buildMad } from './mad.js';
import { buildDelo } from './delo.js';
import { buildDemon } from './demon.js';
const BUILD = { hachi: buildHachi, kaze: buildKaze, oni: buildOni, yuki: buildYuki, r32: buildR32, king: buildKing, miata: buildMiata, kei: buildKei, truck: buildTruck, mad: buildMad, delo: buildDelo, demon: buildDemon };
// Farben von Scheinwerfern und Nebellampen; Lampen als Bild tragen userData.head
const HEAD = new Set([0xfff3b0, 0xfff0a8, 0xfffbe4, 0xffe98a, 0xf0cf4a, 0xd9b23a, 0xffffff]);
// lights(k): 1 = Licht an, 0 = aus (Scheinwerfer dunkles Glas, Rückleuchten dunkelrot). day: am Tag beleuchtet die Sonne das rote Glas
export function buildCar(id) {
  const m = BUILD[id](), own = new Map(), raw = m.brake; let on = false, k = 1, sun = 0;
  m.root.traverse((o) => { const a = o.material; if (!a?.isMeshBasicMaterial || a.vertexColors || !(a.userData.head || (!a.map && HEAD.has(a.color.getHex())))) return; if (!own.has(a)) own.set(a, Object.assign(a.clone(), { userData: { base: a.color.clone(), glass: new THREE.Color(a.map ? 0x8e98b4 : 0x4a5570) } })); o.material = own.get(a); });
  const apply = () => { raw(on); const g = on && sun > .1 ? 1 : Math.max(.3 + .7 * k, sun); for (const t of m.tails) if (t.map) t.color.setScalar(g); else t.color.multiplyScalar(g); for (const h of own.values()) h.color.copy(h.userData.glass).lerp(h.userData.base, k); };
  // Mitte der beiden Hauptscheinwerfer (Klappen offen): Anker je Seite in der Lampe selbst, Nebellampen darunter zählen nicht
  m.pop?.(1); m.root.updateMatrixWorld(true); const pts = [], P = new THREE.Vector3(); m.root.traverse((o) => { if (![...own.values()].includes(o.material)) return; const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) { P.fromBufferAttribute(a, i); const l = P.clone(); P.applyMatrix4(o.matrixWorld); if (P.z < -1) pts.push({ o, l, x: P.x, y: P.y }); } });
  const top = Math.max(...pts.map((p) => p.y)), mid = (s) => { const l = pts.filter((p) => p.x * s > .15 && p.y > top - .24); if (!l.length) return null; const o = l[0].o, q = l.filter((p) => p.o === o), b = new THREE.Box3().setFromPoints(q.map((p) => p.l)); return { o, c: b.getCenter(new THREE.Vector3()) }; }; m.lens = [mid(-1), mid(1)].filter(Boolean);
  m.heads = own.size; m.brake = (v) => { on = v; apply(); }; m.lights = (v, day = 0) => { if (v !== k || day !== sun) { k = v; sun = day; apply(); } }; return m;
}
