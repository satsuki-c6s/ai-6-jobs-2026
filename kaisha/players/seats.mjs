import { fixed } from '../../kit/seats/index.mjs';
import { FIXED } from './fixed.mjs';
export const seatOf = (p) => fixed(p.id, p.decide), SEATS = FIXED.map(seatOf);
