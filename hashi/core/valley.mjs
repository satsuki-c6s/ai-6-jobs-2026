// 谷 3 つを種から作る。長さは m、風は骨組み 1 枚・床 1m あたりの kN、予算は万円
import { draw, pick } from './rng.mjs';
export const LEVELS = [1, 2, 3], NAMES = { 1: '短い谷', 2: '長い谷', 3: '風の谷' };
export const TUNE = { budget: { 1: 300, 2: 900, 3: 700 }, wind: { 1: 0.4, 2: 0.8, 3: 4.0 } };
export function makeValley(seed, level) {
  const u = (k, list) => pick(list, draw(seed, 'hashi', level, k)), h = (k, a, b) => u(k, Array.from({ length: Math.round((b - a) * 2) + 1 }, (_, i) => a + i / 2)), wind = Math.round(TUNE.wind[level] * u('wind', [0.9, 1, 1.1]) * 100) / 100, up = 14;
  const base = { seed, level, name: NAMES[level], wind, up, budget: TUNE.budget[level] };
  if (level === 1) { const L = u('L', [24, 25, 26, 27, 28]), a = -h('wa', 3.5, 5), b = -h('wb', 3.5, 5), f = -h('floor', 8, 10); // 両岸の崖に支えを置ける
    return { ...base, L, ground: [[-14, 0], [0, 0], [1, a], [2.5, f], [L - 2.5, f], [L - 1, b], [L, 0], [L + 14, 0]], water: f + 2, anchors: [['左の道の端', 0, 0, '固い'], ['右の道の端', L, 0, 'すべる'], ['左の崖', 1, a, '固い'], ['右の崖', L - 1, b, '固い'], ['左の岸の留め場所', -8, 0, '固い'], ['右の岸の留め場所', L + 8, 0, '固い']] }; }
  if (level === 2) { const L = u('L', [58, 60, 62, 64, 66]), a = -h('wa', 4, 6), b = -h('wb', 4, 6), f = -h('floor', 19, 21), r = Math.round(L * u('rock', [0.4, 0.43, 0.57, 0.6])), t = -h('top', 11, 13);
    return { ...base, L, ground: [[-14, 0], [0, 0], [1, a], [4, f], [r - 3, f], [r - 1, t], [r + 1, t], [r + 3, f], [L - 4, f], [L - 1, b], [L, 0], [L + 14, 0]], water: f + 4, rock: [r, t], anchors: [['左の道の端', 0, 0, '固い'], ['右の道の端', L, 0, 'すべる'], ['左の崖', 1, a, '固い'], ['右の崖', L - 1, b, '固い'], ['岩の上', r, t, '固い'], ['左の岸の留め場所', -10, 0, '固い'], ['右の岸の留め場所', L + 10, 0, '固い']] }; }
  const L = u('L', [42, 43, 44, 45, 46, 47, 48]), a = -h('wa', 4, 6), f = -h('floor', 14, 16), r = L - u('rock', [12, 13, 14]), t = -h('top', 8, 9.5); // 右の岸はもろい。岩から右へ張り出す
  return { ...base, L, ground: [[-14, 0], [0, 0], [1, a], [4, f], [r - 3, f], [r - 1, t], [r + 1, t], [r + 3, f], [L - 3, f], [L - 1, -5], [L, 0], [L + 14, 0]], water: f + 3, rock: [r, t], anchors: [['左の道の端', 0, 0, '固い'], ['左の崖', 1, a, '固い'], ['岩の上', r, t, '固い'], ['左の岸の留め場所', -10, 0, '固い']] };
}
export const groundAt = (v, x) => { const g = v.ground; for (let i = 1; i < g.length; i++) if (x <= g[i][0]) { const [a, b] = [g[i - 1], g[i]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return g.at(-1)[1]; };
