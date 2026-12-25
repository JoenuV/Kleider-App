import * as THREE from 'three';
import { buildHachi } from './hachi.js';
import { buildKaze } from './kaze.js';
import { buildOni } from './oni.js';
import { buildYuki } from './yuki.js';
import { buildKing } from './king.js';
import { buildMiata } from './miata.js';
import { buildKei, buildTruck } from './truck.js';
import { buildMad } from './mad.js';
const BUILD = { hachi: buildHachi, kaze: buildKaze, oni: buildOni, yuki: buildYuki, king: buildKing, miata: buildMiata, kei: buildKei, truck: buildTruck, mad: buildMad };
// Farben von Scheinwerfern und Nebellampen; Lampen als Bild tragen userData.head
const HEAD = new Set([0xfff3b0, 0xfff0a8, 0xfffbe4, 0xffe98a, 0xf0cf4a, 0xd9b23a, 0xffffff]);
// lights(k): 1 = Licht an, 0 = aus (Scheinwerfer dunkles Glas, Rückleuchten dunkelrot)
export function buildCar(id) {
  const m = BUILD[id](), own = new Map(), raw = m.brake; let on = false, k = 1;
  m.root.traverse((o) => { const a = o.material; if (!a?.isMeshBasicMaterial || a.vertexColors || !(a.userData.head || (!a.map && HEAD.has(a.color.getHex())))) return; if (!own.has(a)) own.set(a, Object.assign(a.clone(), { userData: { base: a.color.clone(), glass: new THREE.Color(a.map ? 0x8e98b4 : 0x4a5570) } })); o.material = own.get(a); });
  const apply = () => { raw(on); for (const t of m.tails) if (t.map) t.color.setScalar(.3 + .7 * k); else t.color.multiplyScalar(.3 + .7 * k); for (const h of own.values()) h.color.copy(h.userData.glass).lerp(h.userData.base, k); };
  m.heads = own.size; m.brake = (v) => { on = v; apply(); }; m.lights = (v) => { if (v !== k) { k = v; apply(); } }; return m;
}
