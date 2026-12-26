import { rng } from './rng.js';
import { ZONE } from './biome.js';

// Wetter: klar, Regen oder wechselnd. Im Wechsel kommt und geht der Regen entlang der Strecke, trocken ist es öfter als nass.
export const SKIES = ['klar', 'regen', 'zufall'];
export function forecast(seed, sky) {
  if (sky !== 'zufall') return () => sky === 'regen';
  const r = rng(seed ^ 0x3a1f), list = []; let end = 0, wet = r() < 0.2; // list: Meter, ab denen es umschlägt
  const first = wet; const next = () => { end += wet ? 450 + r() * 550 : 700 + r() * 1000; const z = end % ZONE; if (z < 90) end += 110 - z; else if (z > ZONE - 60) end += 170; wet = !wet; list.push(end); }; // nicht genau dort, wo auch die Landschaft wechselt
  return (s) => { while (end <= s) next(); let n = 0; while (n < list.length && list[n] <= s) n++; return n % 2 ? !first : first; };
}
// Am Strand scheint immer die Sonne: der Regen hört früh genug davor auf, damit die Strasse dort schon trocken ist
export const dryBeach = (track, rains) => (s) => rains(s) && ![0, 160, 320].some((m) => track.biome(s + m) === 'strand');
export const WETTING = 3.5, DRYING = 6; // Sekunden, bis die Strasse nass bzw. wieder trocken ist
