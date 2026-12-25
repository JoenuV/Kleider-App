import { lock } from '../src/physics.js';
// Testfahrer: hält die Mitte, driftet wenn der Griff nicht reicht. lag = Reaktionszeit
export function makeBot(skill = 1) {
  return (c) => {
    const look = c.track.at(c.s + 4 + c.v * 0.42), here = c.track.at(c.s);
    let rel = c.phi - here.a;
    const need = c.v * look.k + (-c.d * 0.12 - rel) * 1.8 * skill - c.k * c.v * 0.36; // rad/s
    const w = c.wet ? c.spec.wet : 1, lat = (need * c.v) / w;
    const drift = c.drift ? Math.abs(look.k) > 0.006 : Math.abs(lat) > c.spec.grip * 0.8 && Math.abs(look.k) > 0.008;
    const steer = c.drift ? lock(lat / c.spec.slide) : lat / c.spec.grip;
    const brake = Math.abs(look.k) * c.v * c.v * 0.64 > c.spec.slide * w * 1.05;
    return { steer, drift, brake };
  };
}
