// 「成績 (右ほどよい) × 代金 (上ほど高い)」の図。成績は scores/ の点、代金は tokens.json (仕事ごとの字の数の合計) × 公開の値段から計算する。AI は呼ばない
// いちばん上のフォルダで: node home/chart/make.mjs out  → out/data.json・out/map.html・out/jobs.html (1920x1080)。out を書かない時は、この道具のフォルダに置く
import fs from 'node:fs';
const HERE = import.meta.dirname, OUT = process.argv[2] ?? HERE; fs.mkdirSync(OUT, { recursive: true });
// 100 万トークンあたりのドル [渡す字, 返ってくる字]
const PRICE = { claude: [4, 20], gpt: [8, 40], gemini: [4, 20], grok: [2, 6], qwen: [1.425, 4.275] };
const NAME = { claude: 'Claude Opus 5.6', gpt: 'GPT-6.3 Astra', gemini: 'Gemini 4 Carbon', grok: 'Grok 4.7', qwen: 'Qwen4 Max' };
// Claude と GPT は月ぎめの道具から動かした。道具が 1 回ごとに足す決まり文句の分 (同じ頼みの API の字の数との差から見積もり) を引く
const EXTRA = { claude: 3400, gpt: 8100 };
const JOBS = ['shirei', 'mayor', 'tantei', 'sensei', 'kaisha', 'torihiki'];
const SOLO = JOBS.slice(0, 4);

function costs() {
  const T = JSON.parse(fs.readFileSync(`${HERE}/tokens.json`, 'utf8'));
  return Object.fromEntries(Object.entries(T).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).map(([g, t]) => [g, ((t.in - t.calls * (EXTRA[k] ?? 0)) * PRICE[k][0] + t.out * PRICE[k][1]) / 1e6]))]));
}
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
// 4 つの仕事の数 (どれも % か 100 点満点。新しい物差しは作っていない)
const m = JSON.parse(fs.readFileSync(`${HERE}/../../scores/measure.json`, 'utf8'));
// 探偵は 3 つの事件の合計 (12 個のうち)、先生は 96 問のうち (Gemini は 3 冊目まで)、市長は 1 回ごとの暮らしの点。どれも scores/ の数
const TANTEI = { claude: 12, gpt: 12, gemini: 12, grok: 11, qwen: 12 }, SENSEI = { claude: 85, gpt: 44, gemini: 90, grok: 71, qwen: 49 };
const LIFE = { claude: [79.6, 79.5], gpt: [81.3, 76.5], gemini: [83.4, 80.7], grok: [75.6, 73.9], qwen: [80.3, 79.3] };
const C = costs();
const cloud = Object.keys(NAME).map((k) => {
  const s = { shirei: 100 * mean([511, 512, 513].map((n) => m[`shirei-s${n}-${k}`][k].rate)), mayor: mean(LIFE[k]), tantei: 100 * TANTEI[k] / 12, sensei: 100 * SENSEI[k] / 96 };
  return { key: k, name: NAME[k], group: 'cloud', score: s, x: mean(SOLO.map((g) => s[g])), cost: C[k], y: SOLO.reduce((t, g) => t + C[k][g], 0) };
});
const H = (name, a, b, c, d) => { const s = { shirei: a, mayor: b, tantei: 100 * c / 4, sensei: d }; return { name, group: 'home', score: s, x: mean(Object.values(s)), y: 0 }; };
// 家の PC の 5 つは、home/scores/README.md の表の平均 (先生は 96 問のうちの割合)
const home = [H('Qwen4 35B', 60.1, 71.2, 2.6667, 67.7), H('Gemma 4 26B', 49.4, 75.8, 1.6667, 0), H('gpt-oss 20B', 9.4, 78.5, 2.3333, 71.9), H('LLM-jp-4.2 8B', 25.3, 78.9, 1.6667, 61.5), H('Ministral 3 8B', 3.6, 70.7, 0.3333, 30.2)];
fs.writeFileSync(`${OUT}/data.json`, JSON.stringify({ cloud, home }, null, 1));

const BG = '#0f1518', INK = '#f2f4f5', SUB = '#aab4b9', GRID = '#263035', BLUE = '#3987e5', AQUA = '#199e70';
const F = "font-family=\"'BIZ UDPGothic','Yu Gothic UI','Meiryo',sans-serif\"";
const t = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-size="${o.size ?? 28}" fill="${o.fill ?? INK}" text-anchor="${o.a ?? 'start'}" font-weight="${o.w ?? 400}">${s}</text>`;
const page = (body) => `<!doctype html><meta charset="utf-8"><title>成績と代金</title><style>html,body{margin:0;background:${BG}}svg{display:block;width:100vw;height:auto;max-height:100vh}</style><svg viewBox="0 0 1920 1080" ${F}><rect width="1920" height="1080" fill="${BG}"/>${body}</svg>`;
const usd = (v) => v >= 10 ? `約${Math.round(v)}ドル` : `約${v.toFixed(1)}ドル`;

// 1 枚まとめ (動画用の並び: 字幕が y 876 から下に出るので、全部を y 868 より上に置く。説明は、点の無い左上へ)
function map() {
  const X0 = 250, X1 = 1820, xs = (v) => X0 + (v - 20) / 80 * (X1 - X0), YT = 150, YB = 600;
  const lo = Math.log(1), hi = Math.log(20), ys = (v) => YB - (Math.log(v) - lo) / (hi - lo) * (YB - YT);
  const g = (id, x) => `<g id="${id}">${x}</g>`;
  let b = t(60, 62, '成績と代金の地図', { size: 48, w: 700 }) + t(60, 108, '右へ行くほど成績がよい・上へ行くほど代金が高い', { size: 30, fill: SUB });
  for (const v of [1, 2, 5, 10, 20]) b += `<line x1="${X0}" x2="${X1}" y1="${ys(v)}" y2="${ys(v)}" stroke="${GRID}" stroke-width="2"/>` + t(X0 - 20, ys(v) + 10, `${v}ドル`, { a: 'end', fill: SUB });
  for (const v of [20, 40, 60, 80, 100]) b += `<line x1="${xs(v)}" x2="${xs(v)}" y1="${YT}" y2="770" stroke="${GRID}" stroke-width="2"/>` + t(xs(v), 808, v, { a: 'middle', fill: SUB });
  b += g('band', `<rect x="${X0}" y="640" width="${X1 - X0}" height="130" rx="8" fill="#152a24"/>` + t(X0 - 20, 700, '家のPC', { a: 'end' }) + t(X0 - 20, 738, '利用料 0', { a: 'end', fill: SUB }));
  b += g('axis', t((X0 + X1) / 2, 852, '成績 (4つの仕事の平均・100 が満点)', { a: 'middle', size: 30 }));
  const put = { claude: [0, 58, 'middle'], gpt: [24, -34, 'end'], gemini: [-34, 0, 'end'], grok: [-34, 10, 'end'], qwen: [-34, 34, 'end'] };
  for (const c of cloud) { const x = xs(c.x), y = ys(c.y), [dx, dy, a] = put[c.key]; b += g(`c-${c.key}`, `<circle class="halo" cx="${x}" cy="${y}" r="17" fill="none" stroke="${BLUE}" stroke-width="4" opacity="0"/><circle cx="${x}" cy="${y}" r="17" fill="${BLUE}" stroke="${BG}" stroke-width="3"/>` + t(x + dx, y + dy, `${c.name}　${usd(c.y)}`, { a, size: 30, w: 700 })); }
  const up = { 'Qwen4 35B': -1, 'Gemma 4 26B': -1, 'gpt-oss 20B': -1, 'LLM-jp-4.2 8B': 1, 'Ministral 3 8B': -1 };
  home.forEach((h, i) => { const x = xs(h.x), y = 705; b += g(`h-${i}`, `<circle class="halo" cx="${x}" cy="${y}" r="17" fill="none" stroke="${AQUA}" stroke-width="4" opacity="0"/><rect x="${x - 15}" y="${y - 15}" width="30" height="30" rx="4" fill="${AQUA}" stroke="${BG}" stroke-width="3"/>` + t(x, y + (up[h.name] < 0 ? -28 : 50), h.name, { a: 'middle', w: 700 })); });
  b += `<circle cx="1290" cy="50" r="13" fill="${BLUE}"/>` + t(1314, 60, '会社の最新AI') + `<rect x="1540" y="38" width="24" height="24" rx="4" fill="${AQUA}"/>` + t(1578, 60, '家のPCで動くAI');
  // 説明
  const N = [['n-matome', ['この図は、点を見た後に作ったまとめです。']], ['n-daikin', ['代金 = この4つの仕事を全部頼んだ時の、', '公開の値段での計算。家のPCは電気代が別。', 'Claude と GPT の代金は見積もり。']], ['n-shigoto', ['仕事 = 災害の司令官・市長 (暮らしの点)・', '探偵・先生。']], ['n-gemini', ['Gemini の先生は、3 冊目までの教科書の点 (94%)。'], 24], ['n-katachi', ['Gemma の先生の 0 点と、Ministral の市長は、', '返事の形や、模型の決まりが理由です。']], ['n-kai', ['1〜3回ずつの結果なので、近い点どうしは', '差があると言えません。']]];
  let y = 200; b += `<rect id="note" x="272" y="164" width="626" height="424" rx="10" fill="#141c20" stroke="${GRID}" stroke-width="2"/>`;
  for (const [id, L, size = 26] of N) { b += g(id, L.map((x, i) => t(292, y + i * 33, x, { size, fill: '#c9d1d5' })).join('')); y += L.length * 33 + 7; } if (y - 40 > 566) throw new Error('説明が枠に入らない');
  // 動く所だけの物 (止めた絵では見えない): 向きの矢印 2 本
  const Y = '#ffd766';
  b += `<g id="arrow-x" opacity="0"><line x1="${X0}" x2="${X1 - 14}" y1="620" y2="620" stroke="${Y}" stroke-width="6"/><path d="M${X1} 620 l-24 -13 v26 z" fill="${Y}"/></g><g id="arrow-y" opacity="0"><line x1="1862" x2="1862" y1="${YB}" y2="${YT + 14}" stroke="${Y}" stroke-width="6"/><path d="M1862 ${YT} l-13 24 h26 z" fill="${Y}"/></g>`;
  return page(b);
}
// 仕事ごと (同じ目盛り)
function jobs() {
  const T = { shirei: ['災害の司令官', '助けた人の割合'], mayor: ['市長', '暮らしの点'], tantei: ['探偵', '当てた割合'], sensei: ['先生', '生徒の正解'] };
  const S = { claude: 'Opus', gpt: 'GPT', gemini: 'Gemini', grok: 'Grok', qwen: 'Qwen' };
  let b = t(60, 70, '仕事ごとの成績と代金', { size: 48, w: 700 }) + t(60, 116, '右ほど成績がよい・上ほど代金が高い (目盛りは4つとも同じ)', { size: 30, fill: SUB });
  SOLO.forEach((g, i) => {
    const X = 150 + (i % 2) * 930, Y = 200 + (i > 1 ? 420 : 0), W = 760, Hh = 270, xs = (v) => X + v / 100 * W, lo = Math.log(0.1), hi = Math.log(10), ys = (v) => Y + Hh - (Math.log(v) - lo) / (hi - lo) * Hh;
    b += t(X, Y - 22, T[g][0], { size: 34, w: 700 }) + t(X + W, Y - 22, `${T[g][1]} (%)`.replace('点 (%)', '点'), { a: 'end', fill: SUB });
    for (const v of [0.1, 1, 10]) b += `<line x1="${X}" x2="${X + W}" y1="${ys(v)}" y2="${ys(v)}" stroke="${GRID}" stroke-width="2"/>` + t(X - 14, ys(v) + 10, `${v}ドル`, { a: 'end', fill: SUB, size: 24 });
    for (const v of [0, 50, 100]) b += t(xs(v), Y + Hh + 38, v, { a: 'middle', fill: SUB, size: 24 });
    const L = cloud.map((c) => ({ n: S[c.key], x: xs(c.score[g]), y: ys(c.cost[g]) })).sort((p, q) => p.y - q.y);
    let last = -99; for (const p of L) { p.ty = Math.max(p.y + 9, last + 30); last = p.ty; }
    const lx = Math.min(...L.map((p) => p.x)) - 120;
    for (const p of L) b += `<line x1="${lx + 8}" y1="${p.ty - 9}" x2="${p.x}" y2="${p.y}" stroke="#4a565c" stroke-width="2"/>`;
    for (const p of L) b += `<circle cx="${p.x}" cy="${p.y}" r="13" fill="${BLUE}" stroke="${BG}" stroke-width="3"/>` + t(lx, p.ty, p.n, { a: 'end', w: 700, size: 27 });
  });
  return page(b + t(60, 1050, '代金はその仕事を全部の回 (司令官3・市長2・探偵3・先生1) 頼んだ時。1〜3回ずつの結果です。', { fill: SUB, size: 26 }));
}
fs.writeFileSync(`${OUT}/map.html`, map()); fs.writeFileSync(`${OUT}/jobs.html`, jobs());
for (const c of cloud) console.log(c.name, 'x', c.x.toFixed(1), JSON.stringify(Object.fromEntries(Object.entries(c.score).map(([k, v]) => [k, +v.toFixed(1)]))), '4仕事$', c.y.toFixed(2), '6仕事$', JOBS.reduce((s, g) => s + c.cost[g], 0).toFixed(2));
for (const h of home) console.log(h.name, 'x', h.x.toFixed(1));
