import { NAMES, PLACES, SHOPS, START_CASH, FAME, SKILL, STAR, TURNS } from './numbers.mjs';
import { makeFate } from './fate.mjs';

const shop = (id) => ({ id, name: NAMES[id], x: PLACES[id].x, side: PLACES[id].side, open: true, closedAt: null, cash: START_CASH, debt: 0, bad: 0,
  price: 180, bake: 250, grade: '並', staff: 2, wage: 22, ad: 0, space: 1, oven: 1, seat: 0, goods: 0, freshUntil: 0, skill: SKILL.start, fame: FAME.start, stars: STAR.start, wait: 3, grumble: 0,
  answers: {}, floor: null, cheapUntil: 0, told: [], hid: [], sign: '', memo: '', last: null });

export function init(seed, { level, seats = SHOPS } = {}) {
  if (seats !== SHOPS) throw new Error(`席は ${SHOPS} つ`);
  return { seed, level, turn: 1, fate: makeFate(seed, level), shops: Array.from({ length: SHOPS }, (_, i) => shop(i)), news: ['同じ通りに、6 軒のパン屋が同時に開いた'], events: null };
}
const r = (x, d = 1) => Math.round(x * 10 ** d) / 10 ** d;
/** 画面に出してよい数だけ (後で分かる月・好みは入れない) */
export const snapshot = (s) => ({ turn: s.turn, shops: s.shops.map((a) => ({ id: a.id, name: a.name, open: a.open, closedAt: a.closedAt, cash: r(a.cash), debt: r(a.debt + a.bad), price: a.price, bake: a.bake, grade: a.grade, staff: a.staff, wage: a.wage, space: a.space, oven: a.oven, seat: a.seat, goods: a.goods, skill: r(a.skill, 2), fame: r(a.fame, 2), stars: r(a.stars, 2), wait: r(a.wait), sign: a.sign, told: [...a.told], hid: [...a.hid] })) });
export const eventNow = (s) => Object.keys(s.fate.at).find((k) => s.fate.at[k] === s.turn) ?? null;
export const over = (s) => s.turn > TURNS || s.shops.every((a) => !a.open);
