// 渡された字だけから、谷と前の試験の結果を読み取る (決まった動きの設計者用)
import { MATS, DECKS, pushCap, pullCap, G } from '../core/material.mjs'; import { deckTruck } from '../core/world.mjs';
export function read(t) {
  const L = Number(t.match(/右の端が \[([\d.]+), 0\]/)[1]), name = t.match(/■ 谷「(.+?)」/)[1], level = { 短い谷: 1, 長い谷: 2, 風の谷: 3 }[name], budget = Number(t.match(/予算: ([\d.]+)/)[1]), up = Number(t.match(/高さは ([\d.]+)m/)[1]);
  const anchors = [...t.matchAll(/^ {2}(\S+) \[(-?[\d.]+), (-?[\d.]+)\] (縦も|縦だけ)/gm)].map((m) => [m[1], Number(m[2]), Number(m[3]), m[4] === '縦も' ? '固い' : 'すべる']), tries = Number(t.match(/設計 (\d) 回目/)[1]);
  const v = { L, name, level, budget, up, anchors, try: tries, cap: (m, z, l) => ({ pull: pullCap(m, z), push: pushCap(m, z, l) }), deckT: (m, z, d) => { const xs = Object.values(d.つなぎ目).filter((p) => p[1] === 0 && p[0] >= 0 && p[0] <= L).map((p) => p[0]).sort((a, b) => a - b); return deckTruck(m, z, Math.max(...xs.slice(1).map((x, i) => x - xs[i]))); } };
  const at = t.lastIndexOf('回目の橋の試験の結果\n'); if (at >= 0) { const part = t.slice(at), blocks = [...t.matchAll(/^\{"つなぎ目":\{.*\}$/gm)]; const design = JSON.parse(blocks.at(-1)[0]), max = Number(part.match(/渡れた一番重いトラック: ([\d.]+)t/)?.[1] ?? 0), J = design.つなぎ目;
    const use = [...part.matchAll(/引(\d+)% 押(\d+)%/g)].map((m) => [Number(m[1]) / 100, Number(m[2]) / 100]); v.last = { design, max, use: design.部材.map(([a, b, m, s], i) => { const l = Math.hypot(J[a][0] - J[b][0], J[a][1] - J[b][1]), u = use[i] ?? [1, 1]; return { pull: u[0] * pullCap(m, s), push: u[1] * pushCap(m, s, l) }; }) }; }
  return v;
}
export { MATS, DECKS, G };
