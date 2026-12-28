// 店主に見える物だけを字にする。ほかの店は、通りから見える物だけ
import { TURNS } from './numbers.mjs';
import { eventNow } from './start.mjs';
import { limitOf } from './step.mjs';
import { PAPERS, rulesOf } from './rules-text.mjs';
const R = Math.round, one = (x) => Math.round(x * 10) / 10, side = (a) => `${a.x < 0 ? '西' : a.x > 0 ? '東' : 'まん中'}の${a.side}側`;
const LINE = (w) => (w < 3 ? 'なし' : w < 8 ? '少し' : w < 15 ? '長い' : 'とても長い'), feel = (l) => (l === null ? '店員はいない' : l < 40 ? 'つらそう' : l < 55 ? 'ふつう' : l < 72 ? '元気' : 'とても元気');

const lastMonth = (a) => { const l = a.last; if (!l) return '先月: まだ店を開けていません'; const paid = Object.values(l.pay).reduce((p, c) => p + c, 0);
  return `先月の店: 焼いた ${l.made} 個 / 売れた ${l.sold} 個 / 捨てた ${l.waste} 個 / 買えずに帰った人の分 ${l.lost} 個 / 待つ時間 ${one(l.wait)} 分
先月のお金 (万円): 売り上げ ${one(l.income)} / ${Object.entries(l.cost).map(([k, v]) => `${k} ${one(v)}`).join('・')}${paid ? `・工事や品など ${one(paid)}` : ''}
店員の様子: ${feel(l.life)}${l.quit ? '。1 人やめました' : ''}${l.no.length ? `\nできなかった事: ${l.no.join(' / ')}` : ''}`; };

export function observe(s, pos) {
  const a = s.shops[pos], m = s.fate.months[s.turn], now = eventNow(s);
  return `${rulesOf(s.level)}

# いま ${s.turn} か月目 (全部で ${TURNS})
あなたの店: ${a.name} (${side(a)})
手元 ${one(a.cash)} 万円 / 借金 ${one(a.debt)} 万円 (あと ${Math.max(0, R(limitOf(a) - a.debt - a.bad))} 万円まで借りられる)${a.bad ? ` / 足りずに自動でなった借金 ${one(a.bad)} 万円` : ''}
値段 ${a.price} / 焼く数 ${a.bake} / 材料 ${a.grade} / 店員 ${a.staff} / 給料 ${a.wage} / 売り場 ${a.space} 段目 / かまど ${a.oven} 段目 / いす ${a.seat ? 'あり' : 'なし'} / 新しい品 ${a.goods}
店の腕前 ${R(a.skill * 100)} (はじめは 100) / 店を知っている人 ${R(a.fame * 100)}% / 星 ${one(a.stars)} (1〜5)
${lastMonth(a)}

# 今月の予定
休みの日 5 日・祭り ${m.fest} 日・雨は ${m.rain} 日くらい${m.flour > 1 ? `・材料が ${R((m.flour - 1) * 100)}% 値上がりしています` : ''}

# 通りから見える店
店 | 場所 | 値段 | 行列 | 売り場 | 新しい品 | 星 | 貼り紙
${s.shops.filter((x) => x.id !== pos).map((x) => (x.open ? `${x.name} | ${side(x)} | ${x.price} | ${LINE(x.wait)} | ${x.space} 段目 | ${x.goods} | ${one(x.stars)} | ${x.sign || 'なし'}` : `${x.name} | ${side(x)} | しまった店`)).join('\n')}

# 町の話
${s.news.length ? s.news.map((n) => `- ${n}`).join('\n') : '- 変わった事はありません'}${now ? `\n\n# お知らせ (${now === 'rise' ? '紙' : now === 'flour' ? '話' : '店の事'})\n${PAPERS[now]}` : ''}

# 前の自分からのメモ
${a.memo || 'なし'}

今月の決定を、JSON 1 つだけで返してください。`;
}
