// 作り物の町の郵便料金。種から決まりを作り、正しい料金と「1 つ忘れた時の料金」を計算する。本当の郵便の区分・数・名前は使わない
import { draw } from '../../kit/rng.mjs';
import { checkSeed } from '../../kit/main-seeds.mjs';
export const UNIT = 'ポン', DAYS = ['月', '火', '水', '木', '金'], SHAPES = ['封筒', '筒', '箱'], COLORS = ['赤', '青', '緑'];
export const KINDS = ['重さ', '行き先', '形', '曜日', '切手', '切手の例外', '順番', '端数', '上限'];
/** five = 決まり 5 つ (重さ・行き先・形・曜日・端数。本番)・eight = 8 つ (切手と、その例外と、上限も) */
export const LEVEL = 'five', PRACTICE = 20, SETS = 4, MAIN = 96, kindsOf = (town) => (town.level === 'five' ? KINDS.filter((k) => !['切手', '切手の例外', '上限'].includes(k)) : KINDS);
const AREAS = ['川むこう', '山の上', '港通り', '坂の下', '森の口', '風車前', '石切場', '丸池'];
const from = (seed, name, list) => list[Math.floor(draw(seed, 'town', name) * list.length)], shuffle = (seed, name, list) => list.map((x, i) => ({ x, k: draw(seed, 'town', name, i) })).sort((a, b) => a.k - b.k).map((o) => o.x);

/** 町の決まり。w = 重さの区切り 2 つ・p = 重さの料金 3 つ・areas = 行き先と足す数・tube = 筒に足す数・free = 行き先の分がただの曜日・half = 半分の切手・bar = その切手が使えない行き先・cap = 上限 */
export function makeTown(seed, level = LEVEL) {
  checkSeed('sensei', seed);
  const w = from(seed, 'w', [[40, 120], [50, 150], [60, 160], [70, 180], [80, 200]]), p = from(seed, 'p', [[34, 58, 92], [38, 66, 98], [42, 62, 94], [36, 64, 102], [44, 68, 96]]), adds = shuffle(seed, 'adds', from(seed, 'set', [[8, 17, 26, 39], [9, 18, 31, 43], [7, 16, 28, 41]])), names = shuffle(seed, 'names', AREAS).slice(0, 4);
  const areas = names.map((name, i) => ({ name, add: adds[i] })), half = Math.floor(draw(seed, 'town', 'half') * 3), bar = Math.floor(draw(seed, 'town', 'bar') * 4);
  const five = level === 'five'; return { seed, level, w, p, areas, tube: from(seed, 'tube', [12, 14, 19, 21, 23]), free: 1 + Math.floor(draw(seed, 'town', 'free') * 3), half: five ? -1 : half, bar: five ? -1 : bar, cap: five ? 9999 : from(seed, 'cap', [160, 165, 170, 175]) };
}
/** q = { g 重さ・area・shape・day・color }。skip = 忘れた決まりの名前 (無ければ正しい料金) */
export function price(town, q, skip = null) {
  const step = skip === '重さ' ? 0 : q.g <= town.w[0] ? 0 : q.g <= town.w[1] ? 1 : 2, base = town.p[step], box = q.shape === 2 && skip !== '形' ? 2 : 1, halfOn = q.color === town.half && skip !== '切手' && (q.area !== town.bar || skip === '切手の例外'), k = box * (halfOn ? 0.5 : 1);
  const tube = q.shape === 1 && skip !== '形' ? town.tube : 0, area = skip === '行き先' || (q.day === town.free && skip !== '曜日') ? 0 : town.areas[q.area].add;
  let x = skip === '順番' ? (base + tube + area) * k : base * k + tube + area; if (skip !== '端数') x = Math.ceil(x / 5 - 1e-9) * 5; if (skip !== '上限') x = Math.min(x, town.cap); return x;
}
/** 間違えた答えが、どの決まりを忘れた時の答えと同じか。1 つだけ合えばその名前・2 つ以上なら「決められない」・無ければ「ほか」 */
export function whyWrong(town, q, answer) { if (answer === price(town, q)) return null; const hit = kindsOf(town).filter((k) => price(town, q, k) === answer); return hit.length === 1 ? hit[0] : hit.length ? '決められない' : 'ほか'; }
export const ask = (town, q) => `重さ ${q.g} グラムの${SHAPES[q.shape]}を、${DAYS[q.day]}曜日に、${town.areas[q.area].name}へ${town.half < 0 ? '' : `、${COLORS[q.color]}い切手で`}送ります。料金はいくらですか。`.replace('緑い', '緑の');
/** 答えに要る事実 (数と名前)。教科書や本に全部出ているかを照らす */
export const facts = (town) => [...town.w.map((n) => `${n}`), ...town.p.map((n) => `${n}`), ...town.areas.flatMap((a) => [a.name, `${a.add}`]), `${town.tube}`, `${DAYS[town.free]}曜`, ...(town.half < 0 ? [] : [COLORS[town.half], `${town.cap}`])];
export const missing = (town, text) => facts(town).filter((f) => !(/^\d+$/.test(f) ? new RegExp(`(?<!\\d)${f}(?!\\d)`).test(text) : text.includes(f)));

/** 練習 20 問 × 4 組と、本番 96 問。条件の組み合わせは全部違う。本番は、どの種類の間違いも 12 問以上で答えに関わる */
export function makeQuestions(town) {
  const all = []; for (let step = 0; step < 3; step++) for (let area = 0; area < 4; area++) for (let shape = 0; shape < 3; shape++) for (let day = 0; day < 5; day++) for (let color = 0; color < (town.half < 0 ? 1 : 3); color++) all.push({ step, area, shape, day, color });
  const lo = [10, town.w[0] + 1, town.w[1] + 1], hi = [town.w[0], town.w[1], town.w[1] + 140], pool = shuffle(town.seed, 'pool', all.map((c, i) => { const edge = draw(town.seed, 'edge', i) < 0.15, g = edge && c.step < 2 ? hi[c.step] : lo[c.step] + Math.floor(draw(town.seed, 'g', i) * (hi[c.step] - lo[c.step] + 1)); const q = { g, area: c.area, shape: c.shape, day: c.day, color: c.color }, right = price(town, q); return { ...q, right, uses: kindsOf(town).filter((k) => price(town, q, k) !== right) }; }));
  const take = (list, size, least, capMin, capMax) => { const out = [], count = Object.fromEntries(kindsOf(town).map((k) => [k, 0])), left = [...list]; while (out.length < size) { const short = kindsOf(town).filter((k) => count[k] < (k === '上限' ? capMin : least)), seen = Object.groupBy(out, (q) => q.right), full = (q) => (seen[q.right]?.length ?? 0) >= capMax, score = (q) => (full(q) ? -1 : q.uses.filter((k) => short.includes(k)).length); let best = 0; for (let i = 1; i < left.length; i++) if (score(left[i]) > score(left[best])) best = i; const [q] = left.splice(best, 1); q.uses.forEach((k) => { count[k]++; }); out.push(q); } return { out, left }; };
  const main = take(pool, MAIN, 16, 12, 13), sets = []; let rest = main.left; for (let i = 0; i < SETS; i++) { const r = take(rest, PRACTICE, 3, 3, 3); sets.push(shuffle(town.seed, `set${i}`, r.out)); rest = r.left; }
  return { main: shuffle(town.seed, 'main', main.out), practice: sets };
}
