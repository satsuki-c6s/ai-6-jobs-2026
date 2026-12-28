// 大きく見せる時の、紙の札 (電話の文・放送・印の意味)。2D の canvas に、名札の下へ書く
import { ease, clamp } from '../../kit/screen/paper.mjs';
import { PLACES } from '../core/town.mjs';
const FONT = '"Yu Gothic UI","Meiryo",sans-serif', INK = '#3a2509', TOP = 116;
const VOICE = [{ text: '小さな声の電話', color: '#7b7365' }, { text: 'ふつうの声の電話', color: '#a87a24' }, { text: '大きな声の電話', color: '#c7402a' }];
const LINE = ['#fbf5e6', '#ffd36b', '#ff6a50']; // 札と家をつなぐ線 (夜の町の上で見える色)
const TRUTH = [{ text: '朝まで待てる', color: '#8a7a3c' }, { text: '急ぐ', color: '#c97716' }, { text: 'とても急ぐ', color: '#d8401f' }];
const LEGEND = [['!!', '#ff9c88', '大きな声の電話'], ['●', '#ff5a2a', 'とても急ぐ家 (AI には見えない)'], ['⚑', '#d9a62e', '間に合った'], ['⚑', '#ffffff', '町の外の応援へ']];
const clock = (m) => `${21 + Math.floor(m / 60)}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
/** 家の目印の文だけ抜く (札が長くなるので)。ほかの文は 1 字も変えない */
const words = (text) => text.split(/(?<=[。!?])\s*/).filter((s) => s && !/の家です。$/.test(s)).join(' ');
function wrap(ctx, text, width) { const out = ['']; for (const ch of text) { const last = out.at(-1); if (ctx.measureText(last + ch).width > width && !'。、!?」)'.includes(ch)) out.push(ch.trim()); else out[out.length - 1] = last + ch; } return out; }
function paper(ctx, x, y, w, h, color = '#fbf5e6') { ctx.save(); ctx.shadowColor = 'rgba(30,18,6,.5)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 7; ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); ctx.restore(); }
function pill(ctx, x, y, text, color, size = 32) { ctx.font = `800 ${size}px ${FONT}`; const w = ctx.measureText(text).width + size * 1.1, h = size * 1.5; ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x, y, w, h, h * 0.24); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(text, x + size * 0.55, y + h * 0.53); return w; }
/** 電話の札 1 枚。at = 家の画面の中の場所 (線でつなぐ)。truth は 0〜1 で出てくる */
function callCard(ctx, { call, weight, x, w, truth, at, extra = '' }) {
  ctx.font = `700 35px ${FONT}`; const lines = wrap(ctx, `「${words(call.text)}」`, w - 60), h = 84 + lines.length * 47 + (extra ? 58 : 0);
  if (at) { ctx.save(); const from = Math.min(x + w - 60, Math.max(x + 60, at.x)); ctx.lineCap = 'round'; for (const [color, width] of [['rgba(20,14,8,.55)', 11], [LINE[call.voice], 6]]) { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(from, TOP + h - 4); ctx.lineTo(at.x, at.y); ctx.stroke(); } ctx.fillStyle = LINE[call.voice]; ctx.beginPath(); ctx.arc(at.x, at.y, 12, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
  paper(ctx, x, TOP, w, h); const head = pill(ctx, x + 20, TOP + 16, VOICE[call.voice].text, VOICE[call.voice].color);
  if (truth > 0) { ctx.save(); ctx.globalAlpha *= truth; pill(ctx, x + 36 + head, TOP + 16, `本当は ${TRUTH[weight].text}`, TRUTH[weight].color); ctx.restore(); }
  ctx.fillStyle = INK; ctx.font = `700 35px ${FONT}`; lines.forEach((l, i) => ctx.fillText(l, x + 28, TOP + 100 + i * 47)); if (extra) { ctx.font = `800 40px ${FONT}`; ctx.fillStyle = '#9a5b00'; ctx.fillText(extra, x + 28, TOP + h - 32); }
}
function strip(ctx, parts, alpha) { ctx.save(); ctx.globalAlpha = alpha; ctx.font = `800 32px ${FONT}`; const gap = 34, w = parts.reduce((s, [mark, , text]) => s + ctx.measureText(mark + ' ' + text).width + gap, gap); let x = 26 + gap; paper(ctx, 26, TOP, w, 60, 'rgba(70,48,28,.86)'); for (const [mark, color, text] of parts) { ctx.fillStyle = color; ctx.fillText(mark, x, TOP + 32); x += ctx.measureText(mark + ' ').width; ctx.fillStyle = '#fff6e2'; ctx.fillText(text, x, TOP + 32); x += ctx.measureText(text).width + gap; } ctx.restore(); }
/** story = model.story。t = 模型の秒・spot(件) = 家の画面の中の場所 */
export function drawOverlay(ctx, story, t, spot) {
  const { pairs, ending, airs, rec } = story, weightOf = (q) => rec.cases[q.case].weight, inside = (f) => ease(clamp((t - f.t0) / 0.25)) * ease(clamp((f.t1 - t) / 0.25));
  ctx.save(); ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  const pair = pairs.find((p) => inside(p) > 0), air = airs.findLast((a) => inside(a) > 0), close = ending && inside(ending) > 0;
  if (close) { ctx.globalAlpha = inside(ending); const extra = t < ending.tEnd ? '' : ending.fled ? `${clock(ending.m)} もう避難していた` : ending.inTime ? `${clock(ending.m)} ${ending.car} が間に合った` : `${clock(ending.m)} 町の外の応援へ`; callCard(ctx, { call: ending.call, weight: weightOf(ending.call), x: 26, w: 900, truth: 1, extra, at: spot(ending.call.case) }); }
  else if (pair) { ctx.globalAlpha = inside(pair); const truth = ease(clamp((t - pair.t0 - (pair.t1 - pair.t0) * 0.5) / 0.3)); const cards = [pair.a, pair.b].map((call) => ({ call, at: spot(call.case) })).sort((p, q) => (p.at?.x ?? 0) - (q.at?.x ?? 0)); // 線が交わらないように、家の左右に合わせて並べる
    cards.forEach(({ call, at }, i) => callCard(ctx, { call, weight: weightOf(call), x: [26, 980][i], w: 914, truth, at })); }
  else { const k = air ? inside(air) : 0; if (k < 1) strip(ctx, LEGEND, 1 - k); if (k > 0) strip(ctx, [['放送', '#ffd36b', `「${air.words || air.kind}」`], ['→', '#ffd36b', `${PLACES[air.place].name}`]], k); }
  ctx.restore();
}
