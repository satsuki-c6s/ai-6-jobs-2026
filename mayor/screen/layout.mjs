// 記録だけを読んで、どの建物が、いつ、どの区画に立ち、いつ無くなるかを決める (計算はし直さない)。前からある建物は動かない
import { draw } from '../../kit/rng.mjs';
export const INTRO = 3, SPAN = 3, OUTRO = 5, GRID = [-1.61, -1.03, -0.45, 0.45, 1.03, 1.61];
export const startOf = (i) => INTRO + i * SPAN, secondsOf = (turns = 20) => INTRO + turns * SPAN + OUTRO;
const id = (ix, iz) => iz * 6 + ix, HALF = [[0, 1, 2], [3, 4, 5]], OUT = [0, 5, 1, 4, 2, 3];
const strips = OUT.flatMap((iz) => HALF.map((xs) => xs.map((ix) => id(ix, iz)))); // 横に 3 つ (工場)
const blocks = [[0, 1], [4, 5]].flatMap((zs) => HALF.map((xs) => zs.flatMap((iz) => xs.map((ix) => id(ix, iz))))); // 3×2 (大きな工場)
const pairs = [2, 3, 1, 4, 0, 5].flatMap((ix) => [[1, 2], [3, 4], [0, 1], [4, 5]].map((zs) => zs.map((iz) => id(ix, iz)))); // 縦に 2 つ (仕事場・病院)
const singles = (area) => Array.from({ length: 36 }, (_, k) => k).sort((a, b) => rank(area, a) - rank(area, b)).map((k) => [k]);
const rank = (area, k) => Math.hypot(GRID[k % 6], GRID[Math.floor(k / 6)]) + draw(11, 'slot', area, k) * 0.55;
const SHAPE = { plant: blocks, factory: strips, office: pairs, hospital: pairs }, ORDER = ['plant', 'factory', 'hospital', 'office', 'school', 'clinic', 'fire', 'park', 'pub', 'tower', 'shop', 'house'];
export function layout(game) {
  const items = [], used = Array.from({ length: 9 }, () => new Map()), alive = [], steps = [{ after: game.first, at: 0 }, ...game.turns.map((t, i) => ({ after: t.phases[0].after, flood: t.phases[0].happened.flood, at: startOf(i) }))];
  let squeezed = 0;
  steps.forEach(({ after, at, flood }, n) => {
    const add = [];
    for (const { id: area, b } of after.areas) {
      const mine = (kind) => alive.filter((x) => x.area === area && x.kind === kind);
      for (const kind of ORDER) for (const x of mine(kind).slice(b[kind] ?? 0)) { x.died = at + SPAN * (flood?.areas.some((f) => f.id === area && f.lost) ? 0.55 : 0.12); alive.splice(alive.indexOf(x), 1); for (const s of x.slots) used[area].delete(s); }
      for (const kind of ORDER) for (let k = mine(kind).length; k < (b[kind] ?? 0); k++) {
        const free = (ss) => ss.every((s) => !used[area].has(s)); let slots = (SHAPE[kind] ?? singles(area)).find(free), small = false;
        if (!slots) { small = Boolean(SHAPE[kind]); slots = singles(area).find(free) ?? [35]; squeezed++; } // つづきの空きが無い時は、小さくして 1 区画に置く
        const x = { area, kind, nth: k, slots, small, born: 0, died: Infinity, look: draw(12, area, kind, k) }; for (const s of slots) used[area].set(s, x); alive.push(x); items.push(x); add.push(x);
      }
    }
    if (n) for (const [list, from] of [[add.filter((x) => !['house', 'shop'].includes(x.kind)), 0.08], [add.filter((x) => ['house', 'shop'].includes(x.kind)), 0.42]]) list.forEach((x, i) => { x.born = at + SPAN * (from + (0.36 * i) / Math.max(1, list.length)); });
  });
  return { items, squeezed };
}
export const placeOf = (slots) => [slots.reduce((s, k) => s + GRID[k % 6], 0) / slots.length, slots.reduce((s, k) => s + GRID[Math.floor(k / 6)], 0) / slots.length];
