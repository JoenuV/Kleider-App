import { buildHachi } from './hachi.js';
import { buildKaze } from './kaze.js';
import { buildOni } from './oni.js';
import { buildYuki } from './yuki.js';
import { buildKing } from './king.js';
import { buildMiata } from './miata.js';
const BUILD = { hachi: buildHachi, kaze: buildKaze, oni: buildOni, yuki: buildYuki, king: buildKing, miata: buildMiata };
export const buildCar = (id) => BUILD[id]();
