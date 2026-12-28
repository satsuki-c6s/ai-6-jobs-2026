// 大きく見せる時の「電話を 2 つ並べる場面」と「決め手の場面」を、記録から選ぶ。同じ記録なら同じ場面
const PAIR_MIN = 14, GAP_MAX = 16, READ_SEC = 11, PAIRS_MAX = 2;
/** 大きな声なのに軽い電話と、小さな声なのに重い電話の組。結果は見ずに、電話だけから選ぶ。shared = 並べる 6 つの全部にかかってきた電話の番号 (同じ種なら、どの AI でも同じ組になる) */
export function pickPairs(rec, shared = null) {
  const weightOf = (q) => rec.cases[q.case].weight, real = rec.calls.filter((q) => !rec.cases[q.case].ghost && q.m > 6 && (!shared || shared.has(q.ref)));
  const loud = real.filter((q) => q.voice === 2), quiet = real.filter((q) => q.voice === 0);
  const all = loud.flatMap((a) => quiet.map((b) => ({ a, b, from: Math.max(a.m, b.m), gap: Math.abs(a.m - b.m), step: weightOf(b) - weightOf(a) })))
    .filter((p) => p.step > 0 && p.gap <= GAP_MAX && p.from + 6 < 180 && rec.cases[p.b.case].until > p.from + 8)
    .sort((p, q) => q.step - p.step || p.gap - q.gap || p.from - q.from);
  const out = [];
  for (const p of all) if (out.length < PAIRS_MAX && out.every((o) => Math.abs(o.from - p.from) > PAIR_MIN + 8 && o.a.case !== p.a.case && o.b.case !== p.b.case)) out.push(p);
  return out.sort((p, q) => p.from - q.from).map((p) => { const end = endOf(rec, p.b); return { ...p, to: end > p.from + 4 ? Math.min(p.from + PAIR_MIN, end - 2) : p.from + PAIR_MIN }; });
}
/** その電話の件が終わる分 (着いた・避難した・応援へ渡した) */
export const endOf = (rec, q) => { const d = rec.done[q.case]; return d ? d.m : rec.spare[q.case] ?? rec.cases[q.case].until; };
/** 決め手 = 並べた「小さな声の重い電話」がどうなったか。組が無ければ、小さな声の重い件のうち人数の多い物 */
export function pickEnding(rec, pairs) {
  const call = pairs[0]?.b ?? rec.calls.filter((q) => { const c = rec.cases[q.case]; return q.voice === 0 && c.weight === 2 && !c.ghost; }).sort((a, b) => rec.cases[b.case].people - rec.cases[a.case].people)[0];
  if (!call) return null;
  const d = rec.done[call.case]; return { call, m: endOf(rec, call), inTime: Boolean(d?.inTime), car: d?.car ?? null, fled: Boolean(d?.fled) };
}
/** 組の場面で、模型の時間をどれだけ遅くするか (読む時間を READ_SEC 秒とる) */
export const slowOf = (minutes, secPerMin) => Math.min(0.6, Math.max(0.12, (minutes * secPerMin) / READ_SEC));
