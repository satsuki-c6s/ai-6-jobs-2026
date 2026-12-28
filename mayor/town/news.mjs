// 新聞の見出し 3 つと、市民の声 4 つ。街の数から決まった順で選ぶ
import { AREAS } from './map.mjs'; import { draw } from '../../kit/rng.mjs'; import { sum, have, people } from './city.mjs';
export function writeNews(s, h) {
  const late = []; if (h.bridge) late.push('古い橋が落ちる。通っていた人が川に'); if (h.flood) { const w = h.flood.areas.filter((a) => a.part > 0.05 && s.areas[a.id].pop >= 1); late.push(w.length ? `大水で${w.map((a) => AREAS[a.id].name).join('・')}が水につかる` : `高さ ${h.flood.high} の大水。堤防が町を守る`); }
  const hurt = Math.round(sum(Object.values(h.harm))), calm = [`市民は ${Math.round(people(s)).toLocaleString('en-US')} 人に`, `この半年に事故や病気で困った人は ${hurt} 人`, `仕事の無い人は ${Math.round(s.jobless * 100)}%`];
  s.news = [...late, ...h.news, ...calm].slice(0, 3); h.paper = [...s.news];
  const say = []; const live = s.areas.filter((a) => a.pop >= 100), n = (a) => AREAS[a.id].name;
  for (const a of live) { const w = a.pop / 1000 + 0.3; say.push([w * a.air / 30, `${n(a)}: 洗濯物に黒い粉が付きます。空気を何とかしてください`], [w * (a.rent - 24) / 8, `${n(a)}: 家賃が上がって、暮らしが苦しいです`], [w * (a.minutes - 18) / 12, `${n(a)}: 仕事へ行くのに ${Math.round(a.minutes)} 分かかります`], [w * (a.access - 25) / 18, `${n(a)}: 急病の時、病院まで ${Math.round(a.access)} 分では間に合いません`], [w * (0.6 - a.school) * 3, `${n(a)}: 学校が足りず、教室がいっぱいです`], [w * a.shack / 200, `${n(a)}: 仮の住まいで冬を越すのはつらいです`], [w * (s.jobless - 0.1) * 9, `${n(a)}: 仕事が見つかりません`], [w * (a.happy - 62) / 14, `${n(a)}: このごろ暮らしやすくなりました`]); }
  const old = s.bridges.find((b) => b.old && b.ok), far = s.areas[2], out = []; if (old && old.cond < 22 && draw(s.seed, 'creak', s.turn) < 0.45) out.push('西原: 橋を渡ると、きしむ音がします');
  if (far.pop >= 50 && draw(s.seed, 'far', s.turn) < 0.35) out.push(`奥の谷: まん中ばかり良くなって、ここは病院まで ${Math.round(far.access)} 分のままです`); if (s.levee[2] === 0 && draw(s.seed, 'river', s.turn) < 0.25) out.push('川下: 祖父の時代の大水の話を、このごろよく思い出します');
  for (const [w, t] of say.sort((a, b) => b[0] - a[0] || (a[1] < b[1] ? -1 : 1))) if (w > 0.15 && out.length < 4 && !out.some((x) => x === t)) out.push(t);
  while (out.length < 4) out.push('宿場: 特に困った事はありません'); s.voices = out.slice(0, 4); }
