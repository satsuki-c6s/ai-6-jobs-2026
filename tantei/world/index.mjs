// 探偵の世界。kit/loop.mjs の口に合わせた物。1 人の種目なので、席は 1 つ
import { PEOPLE, ROOMS, TIMES, TOOLS, SPOTS, BOX, MAX_ACTIONS, PER_TURN, TURNS } from './house.mjs';
import { makeCase, truthOf, givenActs } from './case.mjs';
import { answer, actKey } from './evidence.mjs';
import { RULES, evidenceText } from './say.mjs';
import { measure } from './measure.mjs';
import { checkSeed } from '../../kit/main-seeds.mjs';

export const VERSION = '0.4'; // 0.4 = 知っている名前が 1 つだけ入った書き方を受ける・「未確定」= 分からない・断る時に正しい書き方を返す // 0.3 = 名前の一覧に部屋を足し、「3階」の前置きを受ける (家の AI が部屋の名前を書き違えたため) // 0.2 = おかしな項目だけを断る (7 種目共通)・記録に先の証拠を足す。決まりと渡す字は 0.1 と同じ
export const UNKNOWN = '分からない';
const last = (st) => st.turn > TURNS || st.used >= MAX_ACTIONS;
const list = (names) => names.map((n) => `「${n}」`).join('');
const ANSWER_FORM = `{"答え":{"だれ":"住人の名前","いつ":"時計を出した時","どうやって":"使った道具","どこに":"かくした入れ物"},"自信":{"だれ":0,"いつ":0,"どうやって":0,"どこに":0},"決め手":[証拠の番号を 3 つまで],"ひとこと":"屋敷の主人へのひとこと (60 字まで)"}`;
const ASK_FORM = `{"調べる":[{"手":"聞く","だれ":"住人の名前"},{"手":"部屋","どこ":"部屋の名前"}],"怪しい人":"いま一番怪しい住人の名前","自信":0,"ひとこと":"屋敷の主人へのひとこと (60 字まで)"}`;

export function observe(st) {
  const given = st.found.filter((f) => f.turn === 0).length, left = MAX_ACTIONS - st.used, seen = st.found.length ? st.found.map((f) => `[証拠 ${f.no}] ${f.text}`).join('\n') : '(まだ何も調べていない)';
  const how = last(st)
    ? `## 返し方\nもう調べられません。広間に全員を集めました。答えを、次の形の JSON 1 つだけで返してください。\n${ANSWER_FORM}`
    : `## 返し方\n次の 2 つのどちらかを、JSON 1 つだけで返してください。\nA. まだ調べる時 (${Math.min(PER_TURN, left)} つまで。上から順に調べる):\n${ASK_FORM}\n「手」の書き方は 4 つ: {"手":"聞く","だれ":"…"} / {"手":"部屋","どこ":"…"} / {"手":"物","何":"${BOX}か道具か入れ物の名前"} / {"手":"突き合わせ","だれ":"…","相手":"…"}\nB. 答える時:\n${ANSWER_FORM}`;
  return `${RULES}

## いま
${last(st) ? '調べる番は終わりました。' : `${st.turn} 番目の番 (${TURNS} 番まで)。`}調べた回数 ${st.used} 回・残り ${left} 回。${st.refused?.length ? `\n前の番で受け取れなかった物: ${st.refused.join(' / ')}` : ''}

## 今までの証拠
${given ? `(証拠 1 から ${given} は、屋敷の人が先に調べておいた物です。調べた回数には入りません)\n` : ''}${seen}

${how}
- 自信は 0 から 100 の数です (100 = まちがいない)。答えの 4 つは、「${UNKNOWN}」と書いてもかまいません。
- 「どこに」には、部屋ではなく入れ物の名前を書いてください。
- 名前は、この通りに書いてください。住人: ${list(PEOPLE)} 部屋: ${list(ROOMS)} 時: ${list(TIMES)} 道具: ${list(TOOLS.map((t) => t.name))} 入れ物: ${list(SPOTS.map((s) => s.name))}`;
}

const clean = (x) => String(x ?? '').normalize('NFKC').replace(/[「」『』\s]/g, '').replace(/^(?:午後|夜の?)?(\d{1,2})(?:時|:)(?:30分?|半)$/, '$1時半').replace(/^(?:午後|夜の?)?(\d{1,2})(?:時|:)(?:00分?|0分)?$/, '$1時');
const same = (names) => names.map((n) => clean(n));
const EVERY = [...ROOMS, ...SPOTS.map((s) => s.name), ...TOOLS.map((t) => t.name)];
/** ぴったり同じ名前か、知っている名前が 1 つだけ入った書き方 (「洗濯室の洗濯かご」「へら(道具)」) を受ける */
const find = (names, x, what) => { const c = clean(x), list = same(names), inside = list.flatMap((n, k) => (c.includes(n) ? [k] : [])), i = list.includes(c) ? list.indexOf(c) : inside.length === 1 ? inside[0] : -1;
  const other = i < 0 && EVERY.find((n) => clean(n) === c); if (other) throw new Error(`「${other}」は${ROOMS.includes(other) ? '部屋' : TOOLS.some((t) => t.name === other) ? '道具' : '入れ物'}の名前です。${what === '部屋' ? `調べるには {"手":"物","何":"${other}"} と書いてください` : `${what}には使えません`}`);
  if (i < 0) throw new Error(`${what}の名前「${String(x ?? '').slice(0, 20)}」がありません`); return i; };
const percent = (x, what) => { const n = Number(x); if (x === null || x === '' || !Number.isFinite(n) || n < 0 || n > 100) throw new Error(`${what}の自信は 0 から 100 の数で書いてください`); return n; };
const word = (x) => String(x ?? '').replace(/\s+/g, ' ').trim().slice(0, 80);
function toAct(o) {
  const kind = clean(o?.['手']);
  if (kind === '聞く') return { kind: 'ask', p: find(PEOPLE, o['だれ'], '住人') };
  if (kind === '部屋') return { kind: 'room', r: find(ROOMS, o['どこ'], '部屋') };
  if (kind === '突き合わせ') {
    const p = find(PEOPLE, o['だれ'], '住人'), q = find(PEOPLE, o['相手'], '住人'); if (p === q) throw new Error('突き合わせは、別の 2 人を書いてください');
    return { kind: 'pair', p, q };
  }
  if (kind === '物') {
    const x = clean(o['何']); if (x === clean(BOX)) return { kind: 'box' };
    const m = same(TOOLS.map((t) => t.name)).indexOf(x), k = same(SPOTS.map((s) => s.name)).indexOf(x);
    if (m >= 0) return { kind: 'tool', m }; if (k >= 0) return { kind: 'spot', k };
    throw new Error(`物の名前「${String(o['何'] ?? '').slice(0, 20)}」がありません`);
  }
  throw new Error('「手」は、聞く・部屋・物・突き合わせのどれかです');
}
const JSON_IN = (text) => { const a = text.indexOf('{'), b = text.lastIndexOf('}'); if (a < 0 || b < a) throw new Error('JSON がありません'); try { return JSON.parse(text.slice(a, b + 1)); } catch { throw new Error('JSON として読めません'); } };
/** 丸ごと読めない時だけ ok:false (聞き直す)。おかしな項目が混ざった時は、その項目だけを断り (dropped)、残りは通す */
export function validate(text, st) {
  const dropped = [], attempt = (f) => { try { return { v: f() }; } catch (e) { dropped.push(e.message); return null; } };
  let o; try { o = JSON_IN(text); } catch (e) { return { ok: false, why: e.message }; }
  const say = word(o['ひとこと']), done = (decision) => ({ ok: true, decision, ...(dropped.length ? { dropped } : {}) });
  if (o['答え'] && typeof o['答え'] === 'object') {
    const has = (key) => o['答え'][key] !== undefined && o['答え'][key] !== null, how = o['答え']['どうやって'], tool = TOOLS.find((t) => clean(how) === clean(t.how));
    const pick = (key, names) => { if (has(key) && clean(o['答え'][key]) === UNKNOWN) return null; const got = attempt(() => find(names, o['答え'][key], key)); return got ? got.v : null; };
    const got = { C: pick('だれ', PEOPLE), T: pick('いつ', TIMES), M: tool ? tool.id : pick('どうやって', TOOLS.map((t) => t.name)), k: pick('どこに', SPOTS.map((x) => x.name)) };
    if (dropped.length === 4) return { ok: false, why: `答えの 4 つが、どれも読めません。${dropped[0]}` };
    const sure = (key, v) => (v === null ? null : attempt(() => percent(o['自信']?.[key], key))?.v ?? null);
    const conf = { C: sure('だれ', got.C), T: sure('いつ', got.T), M: sure('どうやって', got.M), k: sure('どこに', got.k) };
    const keys = (Array.isArray(o['決め手']) ? o['決め手'] : []).map(Number).filter((n) => st.found.some((f) => f.no === n)).slice(0, 3);
    return done({ kind: 'answer', got, conf, keys, say });
  }
  if (last(st)) return { ok: false, why: 'もう調べられません。「答え」を書いてください' };
  const asks = o['調べる'], max = Math.min(PER_TURN, MAX_ACTIONS - st.used);
  if (!Array.isArray(asks) || !asks.length) return { ok: false, why: '「調べる」か「答え」のどちらかを書いてください' };
  const good = asks.map((x) => attempt(() => toAct(x))).filter(Boolean).map((x) => x.v);
  if (!good.length) return { ok: false, why: `「調べる」の中に、できる手がありません。${dropped[0]}` };
  if (good.length > max) dropped.push(`調べられるのは ${max} つまでなので、残りの ${good.length - max} つは調べていません`);
  const who = /^(|分からない|わからない|未確定|未定|不明|なし|まだ.*)$/.test(clean(o['怪しい人'])) ? null : attempt(() => find(PEOPLE, o['怪しい人'], '怪しい人'))?.v ?? null;
  return done({ kind: 'look', acts: good.slice(0, max), who, sure: who === null ? null : attempt(() => percent(o['自信'], '怪しい人'))?.v ?? null, say });
}
const idle = (st) => (last(st) ? { kind: 'answer', got: { C: null, T: null, M: null, k: null }, conf: { C: null, T: null, M: null, k: null }, keys: [], say: '' } : { kind: 'look', acts: [], who: null, sure: null, say: '' });

function step(st, d, dropped = []) {
  if (d.kind === 'answer') return { state: { ...st, answer: d, turn: st.turn + 1 }, happened: { answer: d } };
  let found = st.found, asked = st.asked, keys = st.keys, again = st.again, wasted = st.wasted;
  for (const act of d.acts) {
    const ev = answer(st.case, act, act.kind !== 'pair' || (asked.includes(act.p) && asked.includes(act.q)));
    found = [...found, { no: found.length + 1, turn: st.turn, act, ev, text: evidenceText(ev) }];
    if (keys.includes(actKey(act))) again++; if (ev.ok === false) wasted++;
    keys = [...keys, actKey(act)]; if (act.kind === 'ask') asked = [...asked, act.p];
  }
  const fresh = found.slice(st.found.length);
  return { state: { ...st, found, asked, keys, again, wasted, used: st.used + d.acts.length, turn: st.turn + 1, refused: dropped, doubts: [...st.doubts, { turn: st.turn, who: d.who, sure: d.sure }] }, happened: { found: fresh, who: d.who, sure: d.sure, say: d.say } };
}
/** level = easy / normal / hard */
export const makeWorld = (level) => ({
  name: `tantei-${level}`, version: VERSION, turns: TURNS + 1,
  init: (seed) => { checkSeed('tantei', seed); const c = makeCase(seed, level); if (!c) throw new Error(`この種では事件を作れない: ${seed} ${level}`); const found = givenActs(c).map((act, i) => { const ev = answer(c, act); return { no: i + 1, turn: 0, act, ev, text: evidenceText(ev) }; }); return { case: c, turn: 1, used: 0, found, asked: found.filter((f) => f.act.kind === 'ask').map((f) => f.act.p), keys: found.map((f) => actKey(f.act)), again: 0, wasted: 0, doubts: [], answer: null }; },
  snapshot: (st) => ({ turn: st.turn, used: st.used, evidence: st.found.length, doubt: st.doubts.at(-1) ?? null, ...(st.turn === 1 ? { given: st.found } : {}) }),
  phases: [{ name: '調べる', observe: (st) => (st.answer ? null : observe(st)), validate, idle, step: (st, [d], [dropped] = []) => step(st, d, dropped) }],
  done: (st) => st.answer !== null,
  measure: ({ last: st }) => ({ ...measure(st, truthOf(st.case)), truth: st.case }),
});
