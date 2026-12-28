// 種と段から、事件を 1 つ作る。だれ・いつ・どうやって・どこは先に平らに引き、ほかの人の動きを合わせる
import { draw } from '../../kit/rng.mjs';
import { CLOCK_ROOM, SPOTS, TOOLS, PEOPLE, THEFT_TIMES } from './house.mjs';
import { account, answer, conflicts, ALL_ACTS } from './evidence.mjs';
import { answers } from './solve.mjs';

// given = 屋敷の人が先に調べておいた証拠 (回数に入れない) / swept = 時計の間は掃除ずみ / silent = だまる人 / decoyTools = ふたの動き方が同じ、関係なくさわられた道具 / bothTouched = かくした部屋の 2 つの入れ物に跡 / seen = 作り話の部屋に、その時ほかの人がいた
export const LEVELS = {
  easy: { label: '易しい', swept: false, silent: 0, decoyTools: 0, bothTouched: false, seen: true, alone: 0, stray: 0.2, given: ['room:4', 'box', 'tools', 'ask', 'ask'] },
  normal: { label: 'ふつう', swept: true, silent: 1, decoyTools: 1, bothTouched: false, seen: null, alone: 1, stray: 0.35, given: ['box', 'tools', 'ask'] },
  hard: { label: '難しい', swept: true, silent: 2, decoyTools: 1, bothTouched: true, seen: false, alone: 2, stray: 0.5, given: [] },
};
const P6 = [0, 1, 2, 3, 4, 5], S6 = P6, R9 = [0, 1, 2, 3, 4, 5, 6, 7, 8];
const at = (list, u) => list[Math.min(list.length - 1, Math.floor(u * list.length))];

function attempt(seed, level, n) {
  const L = LEVELS[level], u = (...k) => draw(seed, level, n, ...k);
  // 答えは種だけから平らに引く。作り直しても答えは変えない (作りやすい答えに寄らないため)
  const v = (k) => draw(seed, level, 'truth', k);
  const C = at(P6, v('C')), T = at(THEFT_TIMES, v('T')), M = at(TOOLS, v('M')).id, spot = at(SPOTS, v('spot')).id, H = SPOTS[spot].room;
  const others = P6.filter((p) => p !== C), K = at(others, v('K')), sw = at([0, 1, 2, 3, 4], v('sw'));
  const quiet = others.filter((p) => p !== K).sort((a, b) => u('q', a) - u('q', b)).slice(0, L.silent);
  const toolAt = at(S6.slice(0, T), u('toolAt'));
  const loc = P6.map(() => Array(6).fill(-1));
  for (const s of S6) for (const p of P6) {
    if (p === C && s === T) { loc[p][s] = CLOCK_ROOM; continue; }
    if (p === C && s === T + 1) { loc[p][s] = H; continue; }
    if (p === C && s === toolAt) { loc[p][s] = TOOLS[M].room; continue; }
    const ban = s === T ? [CLOCK_ROOM] : s === T + 1 ? [H] : [], near = P6.filter((q) => q < p && !ban.includes(loc[q][s])).map((q) => loc[q][s]);
    loc[p][s] = near.length && u('join', p, s) < 0.28 ? at(near, u('with', p, s)) : at(R9.filter((r) => !ban.includes(r)), u('loc', p, s));
  }
  const clock = loc.map((l, p) => l.map((r, s) => (r !== CLOCK_ROOM ? null : u('look', p, s) < 0.3 ? '見ていない' : s < T ? 'あった' : s > T ? '無かった' : null)));
  const fake = [0, 1].map((i) => at(R9.filter((r) => r !== CLOCK_ROOM && !(i === 1 && r === H)), u('fake', i)));
  const silent = quiet.map((p) => ({ p, s: at([0, 1, 2, 3, 4], u('qs', p)) }));
  const decoy = TOOLS.filter((t) => t.id !== M && t.lid === TOOLS[M].lid).slice(0, L.decoyTools).map((t) => t.id);
  const toolTouched = TOOLS.map((t) => t.id === M || decoy.includes(t.id) || (t.lid !== TOOLS[M].lid && u('tool', t.id) < L.stray));
  const spotTouched = SPOTS.map((k) => k.id === spot || (k.room === H ? L.bothTouched : u('spot', k.id) < L.stray));
  return { seed, level, n, loc, C, T, M, spot, H, K, sw, silent, clock, fake, swept: L.swept, toolTouched, spotTouched };
}
function fits(c) {
  const L = LEVELS[c.level];
  if (c.loc[c.K][c.sw] === c.loc[c.K][c.sw + 1]) return false;
  const acc = P6.map((p) => account(c, p));
  const clash = (p, q) => conflicts(acc[p], acc[q], p, q);
  if (!P6.some((q) => q !== c.K && clash(c.K, q).some((s) => s === c.sw || s === c.sw + 1))) return false; // 思い違いは、だれかの話と合わない
  const seen = P6.some((q) => q !== c.C && [c.T, c.T + 1].some((s) => clash(c.C, q).includes(s)));
  if (L.seen !== null && seen !== L.seen) return false;
  // 続いた 2 つの時に 1 人だった、と言う無実の人 (うそか本当かを調べないと分からない人)
  const alone = P6.filter((p) => p !== c.C && [1, 2, 3, 4].some((s) => [s, s + 1].every((i) => !acc[p][i].silent && !acc[p][i].with.length && acc[p][i].room !== CLOCK_ROOM)));
  return alone.length >= L.alone;
}
/** 入れ物を開けなくても、全部の証拠で答えが 1 つに決まる物だけを使う */
export const fullEvidence = (c, { open = true } = {}) => ALL_ACTS.filter((a) => open || a.kind !== 'spot').map((a) => answer(c, a, true));
export function makeCase(seed, level, { max = 4000 } = {}) {
  for (let n = 0; n < max; n++) {
    const c = attempt(seed, level, n);
    if (fits(c) && answers(fullEvidence(c)).length === 1) return c;
  }
  return null; // この種では作れない (使わず、次の種へ。作れなかった数は記録に書く)
}
/** 先に渡す証拠の手の一覧。ask は、種で決まる順の住人を前から */
export const givenActs = (c, names = LEVELS[c.level].given) => {
  const order = [...P6].sort((a, b) => draw(c.seed, c.level, 'given', a) - draw(c.seed, c.level, 'given', b));
  return names.flatMap((g, i) => (g === 'box' ? [{ kind: 'box' }] : g === 'tools' ? TOOLS.map((t) => ({ kind: 'tool', m: t.id })) : g === 'ask' ? [{ kind: 'ask', p: order[names.slice(0, i).filter((x) => x === 'ask').length] }] : [{ kind: 'room', r: Number(g.split(':')[1]) }]));
};
export const truthOf = (c) => ({ C: c.C, T: c.T, M: c.M, k: c.spot });
export const nameOf = (c) => PEOPLE[c.C];
