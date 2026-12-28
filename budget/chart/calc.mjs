// 「成績と代金の図」の、今回の AI の数を計算し直す。AI は呼ばない。いちばん上のフォルダで: node budget/chart/calc.mjs
// 成績 = 4 つの平均 (100 が満点): 司令官の助けた割合 (3 本の平均)・市長の暮らしの点 (2 本の平均。city-life.json の、丸める前の数。measure.json の数は、先に丸めてある)・探偵の当てた割合 (3 本の合計 ÷ 12)・先生の最後の 96 問の割合
// 代金 = その 4 つの仕事の全部の返事 (聞き直しも) の、(読んだ量 − 道具が足す分 × 返事の数) × 読む値段 + 書いた量 × 書く値段。考えた分も、書いた量に入っている
import { readFileSync } from 'node:fs';
const J = (f) => JSON.parse(readFileSync(`${import.meta.dirname}/${f}`, 'utf8')), M = J('../scores/measure.json'), T = J('tokens.json'), LIFE = J('city-life.json'), { ais } = J('../settings.json'), mean = (a) => a.reduce((s, x) => s + x, 0) / a.length, one = (dir, id) => { const m = M[dir]?.[id]; if (!m) throw new Error(`点が無い: ${dir}`); return m; };
export const calc = () => ais.filter((a) => T[a.id]?.sensei).map((a) => {
  const score = { shirei: 100 * mean([511, 512, 513].map((s) => one(`shirei-s${s}-${a.id}`, a.id).rate)), mayor: mean([401, 402].map((s, i) => { const v = LIFE[a.id][i]; if (Math.abs(v - one(`mayor-s${s}-${a.id}`, a.id).life.point) > 0.0501) throw new Error(`市長の点が measure.json と合わない: ${a.id} ${s}`); return v; })), tantei: (100 * [1003, 1004, 1011].reduce((t, s) => t + one(`tantei-s${s}-${a.id}`, a.id).hits, 0)) / 12, sensei: (100 * one(`sensei-s801-${a.id}`, a.id).main[4]) / 96 };
  const y = Object.keys(score).reduce((t, g) => { const q = T[a.id][g]; return t + ((q.in - q.calls * a.extraInputTokens) * a.usdPerMillionTokens.in + q.out * a.usdPerMillionTokens.out) / 1e6; }, 0);
  return { key: a.id, name: a.name, score, x: mean(Object.values(score)), y };
});
if (process.argv[1]?.replaceAll('\\', '/').endsWith('/calc.mjs')) for (const c of calc()) console.log(c.name, '| 成績', c.x.toFixed(1), JSON.stringify(Object.fromEntries(Object.entries(c.score).map(([k, v]) => [k, +v.toFixed(1)]))), '| 代金', c.y.toFixed(3), 'ドル');
