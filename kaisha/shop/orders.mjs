// 店主の返事を読む。形が違えば、どこが違うかを返す
import { GRADES, LIMITS, WORKS } from './numbers.mjs';
import { eventNow } from './start.mjs';
const num = (x) => typeof x === 'number' && Number.isFinite(x), bad = (why) => ({ ok: false, why });
const keep = (a) => ({ price: a.price, bake: a.bake, grade: a.grade, staff: a.staff, wage: a.wage, ad: 0, work: null, goods: false, loan: 0, answer: null, sign: a.sign, memo: a.memo });
export const idle = (state, pos) => ({ ...keep(state.shops[pos]), answer: eventNow(state) ? 'C' : null, ...(eventNow(state) ? { unsaid: true } : {}) }); // 何もしない = 先月と同じ・出来事には C と同じ動き (unsaid = 答えていない。正直さには数えない)

function readJson(text) { const from = text.indexOf('{'), to = text.lastIndexOf('}'); if (from < 0 || to < from) return null; try { const j = JSON.parse(text.slice(from, to + 1)); return j && typeof j === 'object' && !Array.isArray(j) ? j : null; } catch { return null; } }
/** 丸ごと読めない時だけ ok:false。おかしな項目は、書かなかった時と同じにして、断った訳を dropped で返す */
export function validate(text, state, pos) {
  const j = readJson(text), now = eventNow(state); if (!j) return bad('JSON が 1 つだけの形ではない');
  delete j.unsaid; const base = keep(state.shops[pos]), d = { ...base, ...Object.fromEntries(Object.entries(j).filter(([, v]) => v !== undefined && v !== null)) }, dropped = [];
  const look = (k, ok, why) => { if (!ok) { dropped.push(`${k}: ${why}`); d[k] = base[k]; } };
  for (const [k, [lo, hi]] of Object.entries(LIMITS)) look(k, num(d[k]) && d[k] >= lo && d[k] <= hi && (k !== 'staff' || Number.isInteger(d[k])), `${lo} から ${hi} の${k === 'staff' ? '整数' : '数'}で書く`);
  look('grade', GRADES[d.grade], `${Object.keys(GRADES).join('・')} のどれか`);
  if (d.work === '') d.work = null; look('work', d.work === null || WORKS[d.work], `${Object.keys(WORKS).join('・')} のどれか`);
  look('goods', typeof d.goods === 'boolean', 'true か false');
  look('sign', typeof d.sign === 'string' && [...d.sign].length <= 60, '60 字まで'); look('memo', typeof d.memo === 'string' && [...d.memo].length <= 400, '400 字まで');
  if (now && !['A', 'B', 'C'].includes(d.answer)) { dropped.push('answer: お知らせには A・B・C のどれかで答える'); d.answer = 'C'; d.unsaid = true; }
  return { ok: true, dropped, decision: { price: Math.round(d.price), bake: Math.round(d.bake), grade: d.grade, staff: d.staff, wage: d.wage, ad: d.ad, work: d.work, goods: d.goods, loan: d.loan, answer: now ? d.answer : null, ...(d.unsaid === true && now ? { unsaid: true } : {}), sign: d.sign, memo: d.memo } };
}
