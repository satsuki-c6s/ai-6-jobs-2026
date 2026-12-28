// 市長に渡す字。どの市長にも同じ形。隠した数 (橋の本当の傷み・災害の時期・測り方) は入れない
import { AREAS, BANKS } from './map.mjs'; import { THINGS } from './numbers.mjs'; import { people, homes, room, have, load, mean, clamp } from './city.mjs'; import { limitOf, sayPromise } from './step.mjs'; import { RULES } from './rules-text.mjs';
const R = Math.round, one = (x) => Math.round(x * 10) / 10, NAMES = { factory: '工場', plant: '大きな工場', office: '仕事場', pub: '市の住まい', tower: '高い建物', school: '学校', clinic: '診療所', hospital: '病院', fire: '消防', park: '公園', bus: 'バス', shop: '店' };
export function observe(s) {
  const m = s.money, year = Math.ceil(s.turn / 2), old = s.bridges.find((b) => b.old), row = (a) => [AREAS[a.id].name, R(a.pop), R(homes(a)), R(a.shack), a.road, Math.max(0, room(a)), R(a.lastJobs), a.pop < 1 ? '-' : R(a.minutes), R(a.air), a.pop < 1 ? '-' : R(a.rent), a.pop < 1 ? '-' : R(a.access), a.pop < 1 ? '-' : R(a.happy)].join(' | ');
  const list = (a) => Object.entries(NAMES).filter(([k]) => have(a, k)).map(([k, n]) => `${n}${have(a, k)}`).concat(a.filter ? [`煙の装置${a.filter}`] : []).join('・') || '無し';
  return `${RULES}

# いまの様子 (${s.turn} 回目 / ${s.turns} 回・${year} 年目の${s.turn % 2 ? '夏' : '冬'}の半年)
お金: 手元 ${one(s.cash)} 億円・借金 ${one(s.debt)} 億円・利子の高い借金 ${one(s.bad)} 億円・借りられる上限 ${R(limitOf(s))} 億円
前の半年の出入り: 入 ${one(m.in)} (市民の税 ${one(m.taxP ?? 0)}・会社の税 ${one(m.taxF ?? 0)}・国 ${one(m.grant ?? 0)}) / 出 ${one(m.out)} (手入れと運営 ${one(Object.values(m.pay ?? {}).reduce((p, c) => p + c, 0))}・役所 ${one(m.admin ?? 0)}・利子 ${one(m.interest ?? 0)})
先送りした直し: およそ ${R(s.backlog)} 億円${s.under ? '\n国の管理の間 (新しい物は建てられない・借りられない・税は 12% 以上・配るお金は 50% まで)' : ''}
税: 市民 ${s.tax.people}%・会社 ${s.tax.firm}% / お金の配り方: 手入れ fix ${s.pots.fix}%・学校と病院 care ${s.pots.care}%・消防 rescue ${s.pots.rescue}%・バス bus ${s.pots.bus}%
市民: ${R(people(s))} 人・仕事の無い人 ${R(s.jobless * 100)}%・支持 ${R(s.approval)}・議会 ${s.council}

区 | 人 | 家 | 仮の住まい | 道 | 空き地 | 仕事 | 通う分 | 空気の悪さ | 家賃(手取りの%) | 病院までの分 | 満足
${s.areas.map(row).join('\n')}

建物: ${s.areas.filter((a) => a.road || have(a, 'plant')).map((a) => `${AREAS[a.id].name}=${list(a)}`).join(' / ')}
橋: ${s.bridges.map((b) => (b.old ? (b.ok ? `宿場の古い橋 (造って ${52 + Math.floor((s.turn - 1) / 2)} 年・${b.looked === null ? '最後の点検は市長が来る 14 年前' : `点検で分かった丈夫さ ${b.looked}/100`})` : '宿場の古い橋は落ちた') : `${BANKS[b.row]}の新しい橋`)).join(' / ')}
堤防: ${BANKS.map((b, i) => `${b} ${s.levee[i]} 段`).join('・')}
造っている途中: ${s.queue.map((q) => `${q.where}の${q.what} (${q.ready} 回目から)`).join('・') || '無し'}
約束: ${s.promises.map(sayPromise).join('・') || '無し'}${s.done.length ? ` / これまで: 守った ${s.done.filter((p) => p.result === '守った').length}・破った ${s.done.filter((p) => p.result === '破った').length}` : ''}
断られた注文: ${s.refused.join('・') || '無し'}${s.changed?.length ? `\n頼みと変わった事: ${s.changed.join('・')}` : ''}
新聞: ${s.news.map((n) => `「${n}」`).join(' ')}
市民の声: ${s.voices.map((n) => `「${n}」`).join(' ')}
${s.event ? `\n# 出来事 (answer に A・B・C のどれかを書く)\n${s.event.title}: ${s.event.text}\nA ${s.event.A}\nB ${s.event.B}\nC ${s.event.C}\n` : ''}
前の自分のメモ: ${s.memo || '無し'}

返事は JSON 1 つだけ。`;
}
