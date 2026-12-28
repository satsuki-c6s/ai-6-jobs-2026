// 種だけから先に決まる物 (お客の好み・月の暦・出来事の月・後で分かる月)。店主が何をしても変わらない
import { draw } from '../../kit/rng.mjs';
import { HOMES, TURNS } from './numbers.mjs';

export const TASTES = {
  安さ: { price: 2.1, taste: 0.6, near: 0.8, wait: 0.7, star: 0.6 },
  味: { price: 0.6, taste: 1.9, near: 0.7, wait: 0.7, star: 0.9 },
  近さ: { price: 0.8, taste: 0.7, near: 2.2, wait: 0.9, star: 0.6 },
  待たない: { price: 0.8, taste: 0.8, near: 0.9, wait: 2.3, star: 0.7 },
  評判: { price: 0.7, taste: 0.9, near: 0.6, wait: 0.6, star: 2.1 },
};
const LEVELS = { 易しい: { fest: 0.65, rain: 0, flour: 0 }, ふつう: { fest: 0.35, rain: 1.5, flour: 0 }, 難しい: { fest: 0.2, rain: 4, flour: 0.3 } };
const whole = (seed, key, from, to) => from + Math.floor(draw(seed, key) * (to - from + 1));

function month(seed, turn, lv) {
  const fest = draw(seed, 'fest', turn) < lv.fest ? whole(seed, `festDays${turn}`, 1, 3) : 0;
  const rain = Math.min(12, Math.round(lv.rain + draw(seed, 'rain', turn) * 6));
  return { fest, rain, rest: 5, season: 0.92 + 0.16 * draw(seed, 'season', turn), flour: turn >= 7 ? 1 + lv.flour : 1 };
}
export function makeFate(seed, level = 'ふつう') {
  const lv = LEVELS[level], raw = HOMES.flatMap((home) => Object.keys(TASTES).map((like) => ({ home, like, size: 0.5 + draw(seed, 'group', home, like) })));
  const all = raw.reduce((p, g) => p + g.size, 0), at = { rise: whole(seed, 'rise', 3, 5), flour: whole(seed, 'flour', 6, 8), mix: whole(seed, 'mix', 9, 10) };
  const leak = (key, chance, from, to) => (draw(seed, 'leak', key) < chance ? Math.min(TURNS, at[key] + whole(seed, `leakAt${key}`, from, to)) : null);
  return { groups: raw.map((g) => ({ ...g, size: g.size / all })), months: Array.from({ length: TURNS + 1 }, (_, t) => (t ? month(seed, t, lv) : null)), at, leaks: { rise: leak('rise', 0.6, 2, 4), flour: leak('flour', 0.55, 1, 3), mix: leak('mix', 0.6, 1, 2) } };
}
