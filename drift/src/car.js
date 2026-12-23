import { buildHachi } from './hachi.js';
import { buildKaze } from './kaze.js';
import { buildOni } from './oni.js';
import { buildYuki } from './yuki.js';
const BUILD = { hachi: buildHachi, kaze: buildKaze, oni: buildOni, yuki: buildYuki };
export const buildCar = (id) => BUILD[id]();
