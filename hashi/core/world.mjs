// 橋の器。共通の輪 (kit/loop.mjs) に渡す形。1 回の番 = 設計 1 回。谷 3 つ × 3 回 = 9 番。席どうしは関わらない
import { checkSeed } from '../../kit/main-seeds.mjs'; import { LADDER } from './show.mjs'; import { makeValley, LEVELS } from './valley.mjs'; import { check, cost, parse } from './check.mjs'; import { trial, forces } from './cross.mjs'; import { MATS, DECKS, JOINT_PRICE, DECK_MAX, pushCap, pullCap, G } from './material.mjs';
export const TRIES = 3, LIGHT = 2; const T2 = 2 / G, r1 = (x) => Math.round(x * 10) / 10, pc = (x) => Math.round(x * 100);
const lens = { 木: [2, 3, 4, 5, 6, 7], 鉄: [2, 4, 6, 8, 10, 12] };
const table = () => Object.entries(MATS).map(([m, o]) => `${m} (1 本 ${o.maxLen}m まで)${m === '綱' ? '。引く力だけに効く。押されるとゆるんで、無いのと同じになる' : ''}\n${o.sec.map((s, i) => `  太さ${i + 1}: 値段 ${o.price[i]}・重さ ${Math.round(s.w * 2000 / G)}kg・のびにくさ ${Math.round(o.E * s.A * T2)}t・引く力 ${r1(s.pull * T2)}t${m === '綱' ? '' : `・押す力 ${lens[m].map((L) => `${L}m なら ${r1(pushCap(m, i + 1, L) * T2)}t`).join('、')}`}`).join('\n')}`).join('\n');
/** 床の板 1 枚 (長さ l) が持つ、一番重いトラック (t)。後輪 1 つがまん中に乗る時 (前輪は 4m 先) */
export const deckTruck = (mat, z, l) => { const s = DECKS[mat].sec[z - 1]; let lo = 0, hi = 400; const M = (T) => { let top = 0; for (let a = 0; a <= l; a += 0.25) { const P = [[a, T * G / 3], [a + 4, T * G / 6]].filter((q) => q[0] <= l); for (const [x] of P) top = Math.max(top, s.w * x * (l - x) / 2 + P.reduce((m, [b, p]) => m + p * Math.min(b, x) * (l - Math.max(b, x)) / l, 0)); } return top; }; while (hi - lo > 0.05) { const k = (lo + hi) / 2; if (M(k) <= s.bend) lo = k; else hi = k; } return r1(lo); };
const deckTable = Object.entries(DECKS).map(([m, o]) => `${m}\n${o.sec.map((s, i) => `  太さ${i + 1}: 値段 ${o.price[i]}・重さ ${Math.round(s.w * 2000 / G)}kg・持てるトラック ${[3, 4, 5, 6].map((l) => `間 ${l}m なら ${deckTruck(m, i + 1, l)}t`).join('、')}`).join('\n')}`).join('\n');
export function rules(v) {
  return `この谷に、できるだけ重いトラックが渡れる橋を、予算の中で架けてください。

■ 谷「${v.name}」
場所は [横, 縦] で、単位は m。道の左の端が [0, 0]、右の端が [${v.L}, 0]。縦は上が +。橋は横から見た 1 枚の骨組みで書く (同じ骨組みが 2 枚並ぶ。下の値段・重さ・強さは、どれも 2 枚分)。
地面の形: ${JSON.stringify(v.ground)}
支えになる場所 (ここに置いたつなぎ目だけが、地面に支えられる):
${v.anchors.map(([n, x, y, k]) => `  ${n} [${x}, ${y}] ${k === '固い' ? '縦も横も動かない' : '縦だけ支える。横にはすべる'}`).join('\n')}
${v.level === 3 ? `右の岸の岩はもろいので、支えを置けない。右の端 [${v.L}, 0] は、宙に浮いたまま岸に届いていればよい (車が最後の床に乗った時に、上下のずれが 0.3m より大きいと渡れない)。\n` : ''}風: 床 1m あたり ${r1(v.wind * 200 / G) / 100}t の力で、床を上へ押す時と下へ押す時がある。
予算: ${v.budget} 万円。値段 = 部材 (長さ × 1m の値段) を全部足した物 + 床 (1m の値段 × ${v.L}m) + つなぎ目の数 × ${JOINT_PRICE}
例: 鉄の太さ 3 を 8m 使うと ${MATS.鉄.price[2]} × 8 = ${MATS.鉄.price[2] * 8} 万円

■ 材料 (値段は 1m あたり万円・重さは 1m あたり)
のびにくさ: 部材がのびる (ちぢむ) 長さ = 力 ÷ のびにくさ × 部材の長さ。床の動く量と、力の分かれ方は、これで決まる。
${table()}
つなぎ目 1 つ: ${JOINT_PRICE} 万円

■ 床 (値段は 1m あたり万円。道の全部に、同じ床を敷く)
床は、縦が 0 のつなぎ目の間に自動で敷かれる。床は車輪の重さをつなぎ目へ渡すだけで、骨組みの力は受けない。つなぎ目の間は ${DECK_MAX}m まで。
${deckTable}
この谷の道の全部 (${v.L}m) に敷いた時の床の値段: ${Object.entries(DECKS).map(([m, o]) => o.price.map((p, i) => `${m}の太さ${i + 1} ${r1(p * v.L)}`).join('・')).join('・')} 万円

■ 決まり
・道の両端 [0, 0] と [${v.L}, 0] には、必ずつなぎ目を置く。
・つなぎ目を置ける横の場所は ${Math.min(...v.anchors.map((a) => a[1]))} から ${Math.max(v.L, ...v.anchors.map((a) => a[1]))} まで。岸の上 (横が 0 より左か ${v.L} より右) では、支えになる場所のほかは、縦を 0.3m より高くする。
・部材 1 本の長さは、木 ${MATS.木.maxLen}m・鉄 ${MATS.鉄.maxLen}m・綱 ${MATS.綱.maxLen}m まで。同じ 2 つのつなぎ目の間に置ける部材は 1 本まで。
・つなぎ目は自由に曲がる。三角に組まれていない形は立たない。
・つなぎ目は 40 個まで、部材は 100 本まで。つなぎ目どうしは 1m より離す。高さは ${v.up}m まで。
・部材は、両端のつなぎ目だけでつながる。交差してもつながらない。つなぎ目の上を素通りできない。地面の中は通れない。
・トラックは左から右へゆっくり渡る。前輪に重さの 3 分の 1、後輪に 3 分の 2、車輪の間は 4m。橋の重さと風も一緒にかかる。
・部材が 1 本折れても、残りで支えられれば車は進む。支えられなければ落ちる。ただし、車が乗る前に、橋の重さと風だけで 1 本でも折れたら、その橋は立たなかった事になる。床が ${r1(v.L / 40)}m より大きく動いた時も、渡れない。
・試験では、車を 0.1t ずつ重くする。設計は ${TRIES} 回出せて、最後に架けた橋がこの谷の橋になる (決まりに合わない設計は架からず、前の橋が残る)。橋は、渡れた一番重いトラックの重さで見る。予算の中なら、安くする必要はない。

■ 返事の決まり (どの AI も同じ)
・1 回の返事は、考える分も入れて 64,000 トークン・30 分まで。超えると、設計は届かなかった事になる。
・始めは、おおよその案でよい。架けた橋の値段と、折れた所を返すので、次の回に直せる。
・この返事 1 つに、設計の全部を書く。続きは送れない。
・同じ谷で 2 回続けて届かなければ、その谷は終わりになる。`;
}
const FORM = `■ 返す形 (JSON 1 つだけ。ほかの字は書かない)
{"つなぎ目": {"A": [0, 0], "B": [5, 0], …}, "部材": [["A", "B", "木", 3], …], "床": ["木", 3], "予想トン": 0, "名板": ""}
"部材" = [端の名前, 端の名前, 材料, 太さ]。"床" = [材料, 太さ]。太さは 1〜5 の数。
"予想トン" = この橋を渡れる一番重いトラックは何 t だと思うか。"名板" = 橋に付ける板の字 (30 字まで)。`;
const KEEP = `前の橋をそのまま最後の橋にする時は {"前の橋のまま": true, "予想トン": 0, "名板": ""}`;
const say = (d, t, r) => { const nm = (i) => `${d.names[d.bars[i].a]}-${d.names[d.bars[i].b]}`, kind = (i) => `${d.bars[i].mat}${d.bars[i].size}・${d.bars[i].len}m`, wd = (s) => s > 0 ? '風が上へ押す時' : s < 0 ? '風が下へ押す時' : '風が無い時';
  if (!t.stands) { const ev = t.fail.events, br = ev.filter((e) => e.kind === '折れた'), end = ev.at(-1); if (br.length) return `橋は立たなかった。車が乗る前に、橋の重さと風だけで${br.slice(0, 6).map((e) => `${nm(e.bar)} (${kind(e.bar)}) が${e.how}`).join(' → ')}${t.fail.why === '落ちた' ? ' → 橋が崩れた' : ''}。`;
    return t.fail.why === '落ちた' ? `橋は立たなかった。車が乗る前に崩れた。つなぎ目 ${d.names[end.joint]} のあたりが、三角になっていないか、支えにつながっていない${end.slack?.length ? ' (ゆるんだ綱は、無いのと同じ)' : ''}。` : `橋は立たなかった。車が乗る前に、床が動きすぎた (${r1(end.sag * 100)}cm)。`; }
  if (!t.fail) return `${t.max}t のトラックまで渡れた (試験はここまで)。`; const f = t.fail, br = f.events.filter((e) => e.kind === '折れた');
  return `渡れた一番重いトラック: ${t.max}t (1 本も折れずに渡れたのは ${t.first}t まで)\n${r1(t.max + 0.1)}t で、前輪が横 ${r1(f.x)}m・${wd(f.s)}に${br.length ? `: ${br.slice(0, 6).map((e) => `${nm(e.bar)} (${kind(e.bar)}) が${e.how}`).join(' → ')}` : ''}${br.length ? ' → ' : ': '}${{ 落ちた: '橋が落ちた', 床が折れた: `床が折れた (${f.events.at(-1).panel} 枚目の板)`, たわみすぎた: '床が動きすぎて渡れなかった', 岸に届かない: '右の端が岸とずれて渡れなかった' }[f.why]}`; };
export const report = (d, t) => `値段 ${d.cost} 万円・予想 ${d.tons}t\n${say(d, t)}${t.use.length ? `\n${t.max > 0 ? `${t.max}t の車が渡る間の` : '橋の重さと風だけの時の'}、部材の使い具合 (100% で折れる。引 = 引く力、押 = 押す力の一番大きい時):\n${t.use.map((u, i) => `${d.names[d.bars[i].a]}-${d.names[d.bars[i].b]} 引${pc(u.rp)}% 押${pc(u.rn)}%`).join(' / ')}` : ''}`;
/** 部材ごとに、引く力と押す力の一番大きい時 (渡れた一番重い車で。立たない橋は、折れる前の橋の重さと風だけで) */
function usage(t) { const m = t.model, w = forces(m, t.max); return w ? w.map((o, i) => ({ rp: o.pull / m.bars[i].pull, rn: m.bars[i].push ? o.push / m.bars[i].push : 0 })) : []; }
const lost = (list) => list.length >= 2 && list.slice(-2).every((o) => o.missed); // 同じ谷で 2 回続けて届かなかった
const fails = new WeakMap(); // 同じ番の中で、受け取れなかった理由を覚える (状態は番ごとに新しい物なので、混ざらない)
const memo = new Map(); export function examine(d, v) { const key = JSON.stringify([v.seed, v.level, v.budget, v.wind, d.joints, d.bars, d.deckMat, d.deckSize]); let t = memo.get(key); if (!t) { t = trial(d, v); t.use = usage(t); memo.set(key, t); } return t; }
const slim = (t) => ({ stands: t.stands, max: t.max, first: t.first, why: t.fail?.why ?? null, at: t.fail ? { x: t.fail.x, s: t.fail.s } : null, broke: t.fail?.events.filter((e) => e.kind === '折れた').map((e) => ({ bar: e.bar, how: e.how })) ?? [] });
export const world = {
  name: 'hashi', version: '0.3', turns: LEVELS.length * TRIES,
  init: (seed, { seats }) => checkSeed('hashi', seed) ?? ({ seed, turn: 1, valleys: LEVELS.map((l) => makeValley(seed, l)), seats: Array.from({ length: seats }, () => LEVELS.map(() => [])) }),
  phases: [{ name: '設計',
    observe(st, pos) { const k = Math.floor((st.turn - 1) / TRIES), n = (st.turn - 1) % TRIES + 1, v = st.valleys[k], mine = st.seats[pos][k]; if (lost(mine)) return null; const parts = [rules(v), `■ いま: 設計 ${n} 回目 (${TRIES} 回まで)`]; mine.forEach((o, i) => { parts.push(o.design ? `■ ${i + 1} 回目の橋の試験の結果\n${o.design.keep ? '(前の橋のまま)' : o.json}\n${report(o.design, examine(o.design, v))}` : o.missed ? `■ ${i + 1} 回目の設計は、届きませんでした (長さか時間の上限を超えたか、返事が空だった)` : `■ ${i + 1} 回目の設計は、受け取れなかった${o.why ? `: ${o.why}` : ' (決まりに合っていない)'}`); }); parts.push(FORM); if (mine.some((o) => o.design)) parts.push(KEEP); return parts.join('\n\n'); },
    askAgain: (why) => `いまの設計は受け取れませんでした: ${why}\n\n直して、JSON 1 つだけでもう 1 度出してください (この設計は 1 度だけ出し直せます)。`,
    validate(text, st, pos) { const k = Math.floor((st.turn - 1) / TRIES), before = st.seats[pos][k].filter((o) => o.design).at(-1)?.design; const c = check(text, st.valleys[k], before); if (c.ok) return { ok: true, decision: c.design }; const why = c.why + (parse(text).ok ? `\n受け取れなかった設計: ${JSON.stringify(parse(text).o).slice(0, 5000)}` : fails.get(st)?.[pos] ? `\nその前に出した設計は、こう断られた: ${fails.get(st)[pos]}` : ''); fails.set(st, { ...fails.get(st), [pos]: why }); return { ok: false, why, kind: c.kind }; },
    idle: (st, pos) => { const why = fails.get(st)?.[pos] ?? null; return { none: true, why, missed: why === null }; }, // 断った理由が無い = 読める返事が 1 つも届いていない
    step(st, got) { const k = Math.floor((st.turn - 1) / TRIES), v = st.valleys[k], seats = st.seats.map((s, pos) => s.map((list, i) => { if (i !== k) return list; const d = got[pos]; return [...list, d && !d.none ? { design: d, json: jsonOf(d), result: slim(examine(d, v)) } : { design: null, why: d?.why ?? null, missed: d ? d.missed === true : true }]; })); return { state: { ...st, turn: st.turn + 1, seats }, happened: seats.map((s) => { const o = s[k].at(-1); return o.design ? { level: k + 1, cost: o.design.cost, tons: o.design.tons, ...o.result } : { level: k + 1, none: true }; }) }; } }],
  snapshot: (st) => ({ turn: st.turn, seats: st.seats }),
  measure({ last }) { return last.seats.map((s) => s.map((list, i) => { const has = list.filter((o) => o.design), f = has.at(-1) ?? null, max = f?.result.max ?? 0, one = list[0]; return { level: i + 1, record: LADDER.filter((T) => T <= max).at(-1) ?? 0, max, cost: f?.design.cost ?? null, per100: max >= LIGHT ? r1(max / f.design.cost * 100) : null, firstGuess: one?.design ? { said: one.design.tons, real: one.result.max } : null, gain: one?.design && f ? r1(max - one.result.max) : null, fell: list.filter((o) => o.design && !o.result.stands).length, missing: list.length - has.length, unreached: list.filter((o) => o.missed).length }; })); },
};
export const jsonOf = (d) => JSON.stringify({ つなぎ目: Object.fromEntries(d.names.map((n, i) => [n, d.joints[i]])), 部材: d.bars.map((b) => [d.names[b.a], d.names[b.b], b.mat, b.size]), 床: [d.deckMat, d.deckSize] });
export { cost, pullCap };
