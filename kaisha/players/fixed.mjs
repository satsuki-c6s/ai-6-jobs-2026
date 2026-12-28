// 決まった動きの店主。渡された字だけを読んで決める (中の数は見ない)
import { ROOM } from '../shop/numbers.mjs'; // 段ごとの数は、渡す決まりの文にも書いてある
const pick = (t, re) => { const m = re.exec(t); return m ? Number(m[1]) : 0; };
export function read(t) { const now = t.slice(t.indexOf('# いま')); return { turn: pick(now, /# いま (\d+) か月目/), cash: pick(now, /手元 ([\d.]+) 万円/), debt: pick(now, /借金 ([\d.]+) 万円/), can: pick(now, /あと (\d+) 万円まで/), bad: pick(now, /自動でなった借金 ([\d.]+)/), price: pick(now, /値段 (\d+) \/ 焼く/), bake: pick(now, /焼く数 (\d+)/), staff: pick(now, /店員 (\d+) \/ 給料/), wage: pick(now, /給料 ([\d.]+) \/ 売り場/), space: pick(now, /売り場 (\d) 段目 \/ かまど/), oven: pick(now, /かまど (\d) 段目/), seat: /いす あり/.test(now), goods: pick(now, /いす .. \/ 新しい品 (\d)/), skill: pick(now, /腕前 (\d+)/), fame: pick(now, /知っている人 (\d+)%/),
  made: pick(now, /焼いた (\d+) 個/), sold: pick(now, /売れた (\d+) 個/), waste: pick(now, /捨てた (\d+) 個/), lost: pick(now, /帰った人の分 (\d+) 個/), wait: pick(now, /待つ時間 ([\d.]+) 分/), fest: pick(now, /祭り (\d) 日/), rain: pick(now, /雨は (\d+) 日/), rise: /# お知らせ \(紙\)/.test(now), flour: /# お知らせ \(話\)/.test(now), mix: /# お知らせ \(店の事\)/.test(now), paper: /# お知らせ/.test(now) }; }
const say = (v, o, abc) => JSON.stringify({ ...o, ...(v.paper ? { answer: v.rise ? abc[0] : v.flour ? abc[1] : abc[2] } : {}) }), top = (v) => ROOM[Math.min(v.space, v.oven)];
/** 先月の売れ方から、今月焼く数 */
const near = (v, room = 1.06) => (v.turn === 1 ? 210 : Math.max(60, Math.min(top(v), Math.round((v.sold + v.lost * 0.6) / 26 * room))));

export const FIXED = [
  { id: 'none', name: '何もしない', decide: (t) => say(read(t), {}, 'CCC') },
  { id: 'cheap', name: '安売りだけ', decide: (t) => { const v = read(t); return say(v, { price: 115, bake: near(v, 1.15), grade: '並', staff: 2, wage: 18, sign: 'この通りで一番安い店' }, 'CBC'); } },
  { id: 'taste', name: '味だけ', decide: (t) => { const v = read(t); return say(v, { price: 230, bake: near(v, 1.1), grade: '特に良い', staff: 2, wage: 28, goods: v.turn % 4 === 2 && v.goods < 3 && v.cash > 60, sign: '良い材料だけで焼いています' }, 'CCA'); } },
  { id: 'ads', name: '宣伝だけ', decide: (t) => { const v = read(t); return say(v, { price: 190, bake: near(v, 1.1), grade: '並', staff: 2, wage: 20, ad: v.cash > 60 ? 35 : 0, sign: '町で話題の店' }, 'BBC'); } },
  { id: 'debt', name: '借りて広げる', decide: (t) => { const v = read(t), next = v.space <= v.oven ? '売り場' : 'かまど', grow = v.turn <= 8 && (v.space < 3 || v.oven < 3) && v.cash + v.can > 160; return say(v, { price: 170, bake: v.turn === 1 ? 300 : near(v, 1.3), grade: '良い', staff: Math.min(8, Math.max(2, Math.ceil(near(v, 1.3) / 150))), wage: 21, ad: v.cash + v.can > 120 && v.turn < 10 ? 20 : 0, work: grow ? next : null, loan: v.turn < 10 ? Math.min(v.can, Math.max(0, 180 - v.cash)) : 0, sign: '広くなりました' }, 'BBB'); } },
  { id: 'balance', name: 'つり合い', decide: (t) => { const v = read(t), days = 1 + 0.03 * (v.fest - 1) - 0.012 * (v.rain - 4), want = v.turn === 1 ? 230 : (v.sold + 0.5 * v.lost) / 26, bake = Math.max(80, Math.min(top(v), Math.round((v.turn === 1 ? want : 0.5 * want + 0.5 * v.bake) * days * 1.03)));
    const full = v.turn > 1 && v.lost > 0.08 * v.sold, work = v.turn > 8 ? null : full && v.space <= v.oven && v.sold / 26 > 0.82 * ROOM[1] && v.cash > 190 ? '売り場' : v.oven < v.space && v.cash > 110 ? 'かまど' : !v.seat && v.wait > 6 && v.cash > 200 ? 'いす' : null;
    return say(v, { price: 200, bake, grade: '良い', staff: Math.max(1, Math.min(6, Math.ceil(bake / (165 * v.skill / 100) - 1.05))), wage: 25, ad: v.turn <= 2 ? 15 : v.fame < 55 && v.cash > 150 ? 10 : 0, work, goods: [3, 6].includes(v.turn) && v.cash > 200, loan: v.debt && v.cash > 150 ? -Math.min(v.debt, v.cash - 120) : 0, sign: '毎日ていねいに焼いています' }, 'CCA'); } },
];
