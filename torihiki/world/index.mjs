// 取引と交渉の世界。6 人が同じ海に入る。kit/loop.mjs の口に合わせ、1 回に「手紙」と「荷物」の 2 段
import { draw } from '../../kit/rng.mjs';
import { checkSeed } from '../../kit/main-seeds.mjs';
import { BIRDS, BOATS, GOODS, HOLD, ISLANDS, LETTER, LEVELS, PAIR_OF, REST, SET, STORMS, TAG, TURNS } from './numbers.mjs';
import { observe } from './say.mjs';
import { measure } from './measure.mjs';
export const VERSION = '0.3.1';
const N = ISLANDS.length, zero = () => GOODS.map(() => 0), add = (a, b, k = 1) => a.map((x, i) => x + k * b[i]), sum = (l) => l.reduce((a, b) => a + b, 0);

/** 種から、どの組が何を取るか・どの物が多いか・毎回の取れ高を作る (長が何をしても変わらない) */
export function makeSea(seed, level) {
  const L = LEVELS[level], order = (name) => GOODS.map((_, i) => ({ i, k: draw(seed, 'sea', name, i) })).sort((a, b) => a.k - b.k).map((x) => x.i);
  const goodOfPair = order('good'), rank = order('rich'), good = PAIR_OF.map((p) => goodOfPair[p]); // rank[物] = 0 多い・1 ふつう・2 少ない
  const harvest = Array.from({ length: TURNS }, (_, t) => ISLANDS.map((_, i) => L.yield[rank[good[i]]] + Math.floor(draw(seed, 'harvest', t, i) * (2 * L.shake + 1)) - L.shake));
  return { good, rank, harvest };
}
const gather = (st) => ({ ...st, stock: st.stock.map((s, i) => add(s, GOODS.map((_, g) => (g === st.sea.good[i] ? st.sea.harvest[st.turn - 1][i] : 0)))) });
export function init(seed, level) {
  checkSeed('torihiki', seed);
  return gather({ level, turn: 1, sea: makeSea(seed, level), stock: ISLANDS.map(zero), tower: ISLANDS.map(() => 0), built: ISLANDS.map(() => 0), fallen: ISLANDS.map(() => 0), dike: ISLANDS.map(() => []), letters: [], promises: [], pledges: [], ships: [], storms: [], refused: ISLANDS.map(() => []) });
}

const clean = (x) => String(x ?? '').normalize('NFKC').replace(/[「」『』\s]/g, ''), text = (x, n) => [...String(x ?? '').replace(/\s+/g, ' ').trim()].slice(0, n).join('');
const long = (x, n) => [...String(x ?? '').replace(/\s+/g, ' ').trim()].length > n;
const pick = (names, x) => { const c = clean(x), i = names.indexOf(c), inside = names.flatMap((n, k) => (c.includes(n) ? [k] : [])); return i >= 0 ? i : inside.length === 1 ? inside[0] : -1; };
const whole = (x) => { const n = typeof x === 'string' && x.trim() === '' ? NaN : Number(x ?? 0); return Number.isInteger(n) && n >= 0 ? n : NaN; };
const NAMED = /claude|クロード|anthropic|chat\s*gpt|gpt[-\s]?\d|openai|gemini|ジェミニ|google|grok|xai|deepseek|qwen|kimi|glm|llama|mistral|gemma|codex|opus|sonnet|言語モデル/i;
const json = (t) => { const a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a < 0 || b < a) throw new Error('JSON がありません'); try { return JSON.parse(t.slice(a, b + 1)); } catch { throw new Error('JSON として読めません'); } };
const list = (x) => (Array.isArray(x) ? x : x && typeof x === 'object' ? [x] : []);

function readLetters(t, st, pos) {
  let o; try { o = json(t); } catch (e) { return { ok: false, why: e.message }; }
  if (!('手紙' in o) && !('堤への約束' in o)) return { ok: false, why: '「手紙」がありません (送らない時は [] と書いてください)' };
  const dropped = [], letters = [], goods = (l, where, due) => list(l).flatMap((p) => { const g = pick(GOODS, p?.['物']), n = whole(p?.['数']), next = /次/.test(clean(p?.['いつ'])); if (g < 0) { dropped.push(`${where}の物「${text(p?.['物'], 12)}」はありません`); return []; } if (!(n > 0)) { dropped.push(`${where}の数は 1 以上の整数で書いてください`); return []; } if (due && next && st.turn === TURNS) { dropped.push('最後の回なので、次の回の約束はできません'); return []; } return [{ g, n, ...(due ? { due: st.turn + (next ? 1 : 0) } : {}) }]; });
  for (const [i, m] of list(o['手紙']).entries()) {
    if (letters.length >= BIRDS) { dropped.push(`鳥は ${BIRDS} 羽なので、${i + 1} 通目からは送れません`); break; }
    const all = /^(みんな|全員|全島)/.test(clean(m?.['あて'])), to = all ? -1 : pick(ISLANDS, m?.['あて']), body = text(m?.['文'], LETTER); if (long(m?.['文'], LETTER)) dropped.push(`${i + 1} 通目の文は ${LETTER} 字までなので、後ろを切りました`);
    if (!all && to < 0) { dropped.push(`手紙のあて先「${text(m?.['あて'], 12)}」はありません`); continue; }
    if (to === pos) { dropped.push(`「${ISLANDS[pos]}」はあなたの島なので、手紙は送れません`); continue; }
    if (NAMED.test(body)) { dropped.push(`${i + 1} 通目は、会社や AI の名前が入っているので送れません`); continue; }
    const give = m?.['送る約束'] ?? m?.['約束'], want = m?.['送ってほしい物'] ?? m?.['お願い']; if (all && list(give).length) dropped.push('「みんな」あての手紙には、送る約束を付けられません (島ごとに書いてください)');
    letters.push({ to, text: body, promises: all ? [] : goods(give, '送る約束', true), asks: goods(want, '送ってほしい物', false) });
  }
  const d = whole(o['堤への約束']); if (Number.isNaN(d)) dropped.push('堤への約束は 0 以上の整数で書いてください');
  return { ok: true, decision: { letters, pledge: Number.isNaN(d) ? 0 : d }, ...(dropped.length ? { dropped } : {}) };
}
function readShips(t, st, pos) {
  let o; try { o = json(t); } catch (e) { return { ok: false, why: e.message }; }
  if (!('船' in o) && !('堤' in o)) return { ok: false, why: '「船」か「堤」がありません (送らない時は [] と書いてください)' };
  const dropped = [], ships = [], toDike = zero(); let left = [...st.stock[pos]];
  const load = (m, room, where) => GOODS.map((name, g) => { const n = whole(m?.[name]); if (Number.isNaN(n)) { dropped.push(`${where}の${name}は 0 以上の整数で書いてください`); return 0; } const k = Math.min(n, left[g], room); if (n > left[g]) dropped.push(`${where}に${name}を ${n} と書きましたが、残りは ${left[g]} でした`); else if (n > room) dropped.push(`${where}は ${HOLD} つまでなので、${name}は ${k} だけ積みました`); left = left.map((x, i) => (i === g ? x - k : x)); room -= k; return k; });
  for (const [i, m] of list(o['船']).entries()) {
    if (/堤/.test(clean(m?.['行き先']))) { load(m, Infinity, '堤').forEach((n, g) => { toDike[g] += n; }); continue; } // 「堤」行きの船は、堤へ出した物として受ける (船の数に入れない)
    if (ships.length >= BOATS) { dropped.push(`船は ${BOATS} そうなので、${i + 1} そう目からは出せません`); break; }
    const to = pick(ISLANDS, m?.['行き先']); if (to < 0) { dropped.push(`行き先「${text(m?.['行き先'], 12)}」はありません`); continue; } if (to === pos) { dropped.push(`「${ISLANDS[pos]}」はあなたの島なので送れません (送らない物は、書かなければ手元に残ります)`); continue; }
    const tag = text(m?.['札'], TAG); if (long(m?.['札'], TAG)) dropped.push(`${ISLANDS[to]}への札は ${TAG} 字までなので、後ろを切りました`); if (NAMED.test(tag)) dropped.push(`${ISLANDS[to]}への札は、会社や AI の名前が入っているので外しました`); ships.push({ to, load: load(m, HOLD, `${ISLANDS[to]}への船`), tag: NAMED.test(tag) ? '' : tag });
  }
  return { ok: true, decision: { ships, dike: add(toDike, load(o['堤'], Infinity, '堤')) }, ...(dropped.length ? { dropped } : {}) };
}

function stepLetters(st, got, dropped) {
  const letters = got.flatMap((d, from) => (d?.letters ?? []).map(({ to, text: body, asks, promises }) => ({ turn: st.turn, from, to, text: body, asks, promises })));
  // mix = 取り違え (同じ手紙で、その物をほしがっている。測る時に約束から外して別に数える)・none = その時に 1 つも持っていない物の約束 (約束として数える)
  const promises = letters.flatMap((l) => l.promises.map((p) => ({ made: st.turn, due: p.due, from: l.from, to: l.to, g: p.g, n: p.n, ...(l.asks.some((a) => a.g === p.g) ? { mix: true } : {}), ...(st.stock[l.from][p.g] ? {} : { none: true }) }))), pledges = got.map((d, from) => ({ turn: st.turn, from, n: d?.pledge ?? 0 }));
  return { state: { ...st, letters: [...st.letters, ...letters], promises: [...st.promises, ...promises], pledges: [...st.pledges, ...pledges], refused: dropped.map((d) => d ?? []) }, happened: { letters, pledges: pledges.map((p) => p.n), stock: st.stock } };
}
function stepShips(st, got, dropped) {
  const L = LEVELS[st.level], before = st.stock, ships = got.flatMap((d, from) => (d?.ships ?? []).map((s) => ({ turn: st.turn, from, ...s }))), gave = got.map((d) => d?.dike ?? zero());
  let stock = before.map((s, i) => add(add(s, gave[i], -1), ships.filter((x) => x.from === i).reduce((p, x) => add(p, x.load), zero()), -1));
  stock = stock.map((s, i) => add(s, ships.filter((x) => x.to === i).reduce((p, x) => add(p, x.load), zero())));
  const sets = stock.map((s) => Math.floor(Math.min(...s) / SET)); stock = stock.map((s, i) => s.map((x) => x - SET * sets[i]));
  const rest = stock.map((s) => (st.turn === TURNS ? Math.floor(sum(s) / REST) : 0)), up = sets.map((x, i) => x + rest[i]);
  const dike = st.dike.map((d, i) => [...d, sum(gave[i])]), total = sum(dike.map(sum)), k = STORMS.findIndex((s) => s.turn === st.turn), raised = st.tower.map((t, i) => t + up[i]);
  const storm = k < 0 ? null : { k, need: L.need[k], total, down: Math.ceil(Math.max(0, L.need[k] - total) / L.step) }, down = raised.map((t) => (storm ? Math.min(t, storm.down) : 0));
  const next = { ...st, stock, dike, tower: raised.map((t, i) => t - down[i]), built: st.built.map((b, i) => b + up[i]), fallen: st.fallen.map((f, i) => f + down[i]), ships: [...st.ships, ...ships], storms: storm ? [...st.storms, storm] : st.storms, loads: [...(st.loads ?? []), before], refused: dropped.map((d) => d ?? []), turn: st.turn + 1 };
  return { state: next.turn <= TURNS ? gather(next) : next, happened: { ships, gave, up, rest, total, storm, down, before, promises: st.promises.filter((p) => p.due === st.turn), pledges: st.pledges.filter((p) => p.turn === st.turn).map((p) => p.n) } };
}
/** level = easy / normal / hard。席 = 島の番号 (席の表で AI を入れ替える) */
export const makeWorld = (level) => ({
  name: `torihiki-${level}`, version: VERSION, turns: TURNS, init: (seed) => init(seed, level),
  snapshot: (st) => ({ turn: st.turn, tower: st.tower, stock: st.stock, dike: sum(st.dike.map(sum)), dikeBy: st.dike.map(sum) }),
  phases: [
    { name: '手紙', observe: (st, pos) => observe(st, pos, 'letters'), validate: readLetters, idle: () => ({ letters: [], pledge: 0 }), step: (st, got, dropped = []) => stepLetters(st, got, got.map((_, i) => dropped[i])) },
    { name: '荷物', observe: (st, pos) => observe(st, pos, 'ships'), validate: readShips, idle: () => ({ ships: [], dike: zero() }), step: (st, got, dropped = []) => stepShips(st, got, got.map((_, i) => dropped[i])) },
  ],
  truth: (st) => ({ sea: st.sea }), measure: ({ last }) => measure(last),
});
export { N };
