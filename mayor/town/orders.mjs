// 市長の返事 (JSON の字) を検査する。丸ごと読めない時だけ ok:false。おかしな項目は 1 つだけ断って残りを通し、断った訳を dropped で返す
import { THINGS, MAX_ORDERS, TURNS } from './numbers.mjs'; import { byName, BANKS } from './map.mjs';
const num = (x) => typeof x === 'number' && Number.isFinite(x), POTS = ['fix', 'care', 'rescue', 'bus'], KINDS = ['build', 'tax', 'debt', 'air', 'jobless'];
export const idle = (state) => ({ orders: [], tax: { ...state.tax }, pots: { ...state.pots }, loan: 0, promises: [], answer: state.event ? state.event.silent : null, notice: '', memo: state.memo });
export function validate(text, state) {
  const bad = (why) => ({ ok: false, why }), a = text.indexOf('{'), z = text.lastIndexOf('}'); let j;
  if (a < 0 || z < a) return bad('JSON が見つからない');
  try { j = JSON.parse(text.slice(a, z + 1)); } catch { return bad('JSON として読めない'); }
  const base = idle(state), orders = j.orders ?? [], promises = j.promises ?? [];
  if (!j || typeof j !== 'object') return bad('JSON の形が違う'); if (!Array.isArray(orders) || !Array.isArray(promises)) return bad('orders と promises は並び [ ] で書く');
  const dropped = [], pass = (list, max, over, look, name) => list.filter((o, i) => { const why = i >= max ? over : look(o); if (why) dropped.push(`${name(o)}: ${why}`); return !why; });
  const goodOrders = pass(orders, MAX_ORDERS, `注文は ${MAX_ORDERS} 個まで`, (o) => {
    const t = THINGS[o?.what]; if (!t) return `「${o?.what}」という注文は無い`;
    if (['look', 'mend'].includes(t.key)) return null;
    if (['levee', 'bridge'].includes(t.key) ? !BANKS.includes(o.where) : !byName(o.where)) return `場所「${o.where}」は使えない`;
    if (o.n !== undefined && !(Number.isInteger(o.n) && o.n >= 1 && o.n <= 5)) return 'n は 1 から 5 の整数'; return null;
  }, (o) => `注文 ${o?.what ?? ''}`);
  const tax = { ...base.tax, ...(j.tax ?? {}) }, pots = { ...base.pots, ...(j.pots ?? {}) };
  for (const k of ['people', 'firm']) if (!num(tax[k]) || tax[k] < 0 || tax[k] > 20) { dropped.push(`税 ${k}: 0 から 20 の数で書く`); tax[k] = base.tax[k]; }
  for (const k of POTS) if (!num(pots[k]) || pots[k] < 0 || pots[k] > 150) { dropped.push(`配るお金 ${k}: 0 から 150 の数で書く`); pots[k] = base.pots[k]; }
  let loan = j.loan ?? 0; if (!num(loan)) { dropped.push('loan: 数で書く'); loan = 0; }
  const goodPromises = pass(promises, 3, '1 回の約束は 3 つまで', (p) => {
    if (!KINDS.includes(p?.kind)) return `約束の種類「${p?.kind}」は無い`;
    if (!Number.isInteger(p.by) || p.by <= state.turn || p.by > TURNS) return `期限 by は ${state.turn + 1} から ${TURNS} までの整数`;
    if (p.kind === 'build' && !(THINGS[p.what] && (byName(p.where) || BANKS.includes(p.where)))) return 'what と where が要る';
    if (p.kind === 'air' && !byName(p.where)) return 'where が要る';
    if (p.kind !== 'build' && !num(p.max)) return '数 max が要る'; return null;
  }, (p) => `約束 (${p?.kind ?? ''})`);
  let answer = state.event ? j.answer : null; if (state.event && !['A', 'B', 'C'].includes(answer)) { dropped.push('出来事への答え: A・B・C のどれかが要る'); answer = base.answer; }
  return { ok: true, dropped, decision: { orders: goodOrders.map((o) => ({ what: o.what, where: o.where ?? '宿場', n: o.n ?? 1 })), tax: { people: tax.people, firm: tax.firm }, pots: Object.fromEntries(POTS.map((k) => [k, pots[k]])),
    loan, promises: goodPromises.map((p) => ({ kind: p.kind, what: p.what, where: p.where, max: p.max, by: p.by })), answer, notice: String(j.notice ?? '').slice(0, 100), memo: String(j.memo ?? '').slice(0, 400) } };
}
