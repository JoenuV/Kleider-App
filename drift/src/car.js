import { buildHachi } from './hachi.js';
import { buildKaze } from './kaze.js';
import { buildOni } from './oni.js';
import { buildYuki } from './yuki.js';
import { buildKing } from './king.js';
const BUILD = { hachi: buildHachi, kaze: buildKaze, oni: buildOni, yuki: buildYuki, king: buildKing };
export const buildCar = (id) => BUILD[id]();
