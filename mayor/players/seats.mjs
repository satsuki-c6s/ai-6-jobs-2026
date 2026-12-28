// 決まった動きの市長 5 人を、共通の席の形にする
import { fixed } from '../../kit/seats/index.mjs';
import { FIXED } from './fixed.mjs';
export const SEATS = FIXED.map((p) => fixed(p.id, p.decide));
