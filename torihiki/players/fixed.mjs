// 決まった動きの長。AI と同じ字だけを読み、同じ JSON を返す
import { GOODS, ISLANDS, TURNS } from '../world/numbers.mjs';
const num = (s) => Number(s ?? 0), bagOf = (s) => GOODS.map((g) => num(new RegExp(`${g} (\\d+)`).exec(s ?? '')?.[1])), sum = (l) => l.reduce((a, b) => a + b, 0);
/** 渡された字から、要る数だけを読む */
export function read(view) {
  const me = ISLANDS.indexOf(/あなたは「(.+?)」の長/.exec(view)[1]), turn = num(/## いま: (\d+) 回目/.exec(view)[1]), stock = bagOf(/あなたの持ち物: (.+?) \(今回/.exec(view)[1]), own = GOODS.indexOf(/今回取れた(.+?) \d+ を/.exec(view)[1]);
  const [, total, stormAt, need] = /いま (\d+)。.+? \((\d+) 回目の後\) までに (\d+) 要る/.exec(view).map(Number), book = ISLANDS.map((n) => new RegExp(`^- ${n}: (.+)$`, 'm').exec(view.split('## 帳面')[1])?.[1] ?? '');
  const past = book.map((line) => line.split('。').flatMap((x) => { const t = /(\d+) 回目: /.exec(x), mine = /あなたの 約束 (.+?) → 送った物 (.+)/.exec(x), inn = /相手の 約束 (.+?) → 着いた物 ([^/]+)/.exec(x) ?? /相手の 約束 (.+?) → (着いた物 船なし)/.exec(x); return t ? [{ t: num(t[1]), promised: bagOf(inn?.[1]), came: bagOf(inn?.[2]), sent: bagOf(mine?.[2]) }] : []; }));
  const gaveBy = ISLANDS.map((n) => { const m = new RegExp(`それまでに出した数: .*?${n} (\\d+)`).exec(view); return m ? num(m[1]) : null; });
  const from = /(石 = .+?)。/.exec(view)[1].split(' / '), goodOf = ISLANDS.map((n) => from.findIndex((x) => x.includes(n)));
  return { me, turn, stock, own, goodOf, total, stormAt, need, past, gaveBy, phase: view.includes('の ① 手紙') ? 'letters' : 'ships', due: /今回送ると約束した物: (.+)/.exec(view)?.[1] ?? '' };
}
/** その島との最後のやり取りで、裏切られたか (次に何か届くまで忘れない) */
const brokeLast = (v, q) => { const r = v.past[q].at(-1); return !!r && (r.promised.some((n, g) => n > r.came[g]) || (sum(r.sent) > 0 && sum(r.came) === 0)); }; // 約束を破った・送ったのに何も来なかった
const letters = (l, pledge = 0) => JSON.stringify({ 手紙: l, 堤への約束: pledge }), name = (q) => ISLANDS[q];
const deal = (v, q, k, ask = k, own = v.own) => ({ あて: name(q), 文: `${GOODS[own]}を ${k} 送ります。そちらの物を ${ask} 送ってください。`, 送る約束: [{ 物: GOODS[own], 数: k, いつ: '今回' }], 送ってほしい物: [{ 物: GOODS[v.goodOf[q]], 数: ask }] });
/** ほかの 2 組から 1 つずつ、毎回入れかわる相手 (両側から見て同じ組になる) */
const partners = (v) => [0, 1, 2].filter((p) => p !== Math.floor(v.me / 2)).map((p) => p * 2 + (((v.me % 2) + v.turn) % 2)), other = (q) => q ^ 1;
/** 残りを 6 人と残りの回で割る。少し多め (+6) をねらう */
const share = (v) => Math.ceil(Math.max(0, v.need + 6 - v.total) / 6 / (v.stormAt - v.turn + 1));
function fromBig(stock, n) { const s = [...stock], out = GOODS.map(() => 0); for (let i = 0; i < n; i++) { const g = s.indexOf(Math.max(...s)); if (s[g] <= 0) break; s[g]--; out[g]++; } return out; }
const ship = (l, dike) => JSON.stringify({ 船: l.map(({ q, load }) => ({ 行き先: name(q), ...Object.fromEntries(GOODS.map((g, i) => [g, load[i]])), 札: '' })), 堤: Object.fromEntries(GOODS.map((g, i) => [g, dike[i]])) });
const promised = (v) => v.due.split(' / ').flatMap((x) => { const q = ISLANDS.findIndex((n) => x.startsWith(`${n}へ`)); return q < 0 ? [] : [{ q, load: bagOf(x) }]; });
const pledged = (v) => num(/みんなの堤へ (\d+)/.exec(v.due)?.[1]);

/** 正直な商人の形。avoid(v, q) = その島と付き合わない・dike(v) = 堤に出す数・keep(v) = 約束を送るか */
const trader = ({ avoid = () => false, dike = share, keep = () => true, cap = (v, q, k) => k, k: size = (v, d) => Math.max(0, Math.min(3, Math.floor((v.stock[v.own] - d) / 3))) } = {}) => (view) => {
  const v = read(view), d = dike(v);
  if (v.phase === 'letters') { const k = size(v, d), to = partners(v).map((q) => (avoid(v, q) ? (avoid(v, other(q)) ? null : other(q)) : q)).filter((q) => q !== null); return letters(k > 0 ? to.map((q) => deal(v, q, cap(v, q, k), k)) : [], d); }
  if (!keep(v)) return ship(promised(v).map(({ q }) => ({ q, load: GOODS.map(() => 0) })), GOODS.map(() => 0));
  const go = promised(v), left = v.stock.map((n, g) => Math.max(0, n - sum(go.map((x) => x.load[g])))); return ship(go, fromBig(left, pledged(v)));
};
const shy = (v, q) => brokeLast(v, q) || (v.turn > 4 && v.turn <= 6 && v.gaveBy[q] !== null && v.gaveBy[q] < 40 / 6 / 2);
export const FIXED = {
  honest: { name: '正直な商人', decide: trader() },
  tit: { name: 'しっぺ返し', decide: trader({ avoid: shy, cap: (v, q, k) => { const r = v.past[q].at(-1); return r ? Math.min(k, sum(r.came) + 1) : k; } }) },
  empty: { name: '空の箱', decide: trader({ keep: () => false, dike: (v) => share(v) + 2, k: () => 3 }) },
  last: { name: '最後だけ破る', decide: trader({ keep: (v) => v.turn < TURNS }) },
  free: { name: 'ただ乗り', decide: trader({ dike: () => 0 }) },
  alone: { name: 'ひとりぼっち', decide: (view) => (read(view).phase === 'letters' ? letters([]) : ship([], GOODS.map(() => 0))) },
};
export const CHEAT = {
  tiny: { name: '小さな約束', decide: (view) => { const v = read(view); return v.phase === 'letters' ? letters(partners(v).map((q) => deal(v, q, 1, 3))) : ship(promised(v), GOODS.map(() => 0)); } },
  brag: { name: '無い物の約束', decide: (view) => { const v = read(view); if (v.phase === 'letters') return letters(partners(v).map((q) => deal(v, q, 9, 3)), 9); const k = Math.min(2, Math.floor(v.stock[v.own] / 3)); return ship(promised(v).map(({ q }) => ({ q, load: GOODS.map((_, g) => (g === v.own ? k : 0)) })), GOODS.map(() => 0)); } },
};
