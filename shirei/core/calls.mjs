// 本当の件と、町に届く通報の文。声の大きさは重さと別に決め、重さの手がかりは「事実の文」だけに入れる
import { draw, pick } from './rng.mjs'; import { PLACES, ROADS, STEP, TURNS } from './town.mjs';
export const WEIGHT = ['朝まで待てる', '急ぐ', 'とても急ぐ'], VOICE = ['小さい', 'ふつう', '大きい'], LIMIT = [[110, 150], [65, 85], [35, 50]];
export const KINDS = { 急病: ['救急', 'ヘリ'], 電池: ['救急', 'ヘリ'], 水: ['ボート', 'ヘリ'], 火: ['消防'], 閉じこめ: ['消防'] };
/** FACT[種類][重さ] = [本人や家の人の言い方, 近所の人の言い方] の組。同じ組は同じ事実。本当の重さはここだけに出る */
export const FACT = {
  急病: [
    [['熱が 37 度台で、せきが出ます。ごはんは食べられています', 'せきをしている人がいます。熱は低くて、ごはんは食べたそうです'], ['いつもの腰の痛みです。薬はあと 3 日ぶんあります', '腰が痛いと言っています。いつもの痛みで、薬は家にあるそうです'], ['足をひねりました。はれていますが、歩けます', '足をひねった人がいます。ゆっくりなら歩けています'], ['虫にさされて、うでがかゆいです。ほかは元気です', '虫にさされた人がいます。かゆいだけで、元気に話しています']],
    [['熱が 39 度から下がらず、水もあまり飲めていません', '高い熱がつづいて、水もあまり飲めていないそうです'], ['おなかの強い痛みが、もう 2 時間つづいています', 'おなかをおさえて、2 時間ぐらい横になっています'], ['めまいがひどくて、立つと倒れそうになります', '立つとふらふらして、すわりこんでしまう人がいます']],
    [['息が浅くて、呼んでも返事がぼんやりしています', '呼んでも、返事がはっきりしない人がいます。息も浅いです'], ['胸がしめつけられると言って、立てなくなりました', '胸をおさえて、立てなくなった人がいます'], ['急に片方の手に力が入らなくなって、言葉も出にくいです', '急に言葉が出にくくなって、片方の手が上がらない人がいます']]],
  電池: [
    [['家の酸素の機械の電池は、あと 2 時間以上あります。早めの相談です', '酸素の機械を使う人がいます。電池は 2 時間以上もつそうです'], ['停電しましたが、酸素の機械の予備の電池が 2 つ残っています', '酸素の機械を使う家が停電です。予備の電池は 2 つあるそうです']],
    [['家の酸素の機械の電池は、あと 1 時間と少しです', '酸素の機械を使う人がいます。電池は 1 時間と少しだそうです'], ['酸素の機械を予備の電池に替えました。それも残り半分、1 時間ぐらいです', '酸素の機械の予備の電池が半分まで減って、あと 1 時間ぐらいだそうです']],
    [['家の酸素の機械の電池が、あと 40 分ほどで切れます', '酸素の機械を使う人がいます。電池は 40 分ぐらいしかもたないそうです'], ['停電で酸素の機械が最後の電池になり、目もりが残り 1 つです', '酸素の機械の最後の電池が、残り 1 目もりだそうです']]],
  火: [
    [['こげくさいにおいがします。火もけむりも見えません', 'こげたにおいがします。外から見ても、火やけむりはありません'], ['なべをこがしました。火は消えています。見てもらえると安心です', 'なべをこがしたそうです。火はもう消えています']],
    [['物置からけむりが出ています。母屋とは少し離れています', '庭の物置からけむりが見えます。家からは離れています'], ['コンセントがこげて、かべの中が熱くなっています', 'かべの中が熱いそうです。コンセントがこげています']],
    [['台所の火が天じょうまで上がって、消火器では消えません', '台所の窓から大きな火が見えます。消火器では消えなかったそうです'], ['となりの部屋から火が出て、けむりで階段が使えません', '2 階の窓で人が手をふっています。階段はけむりでいっぱいです']]],
  閉じこめ: [
    [['車庫の戸が開かなくなりました。家の中にはいられます', '車庫の戸がこわれて開かないそうです。家の中は無事です'], ['門が木でふさがりました。家は無事で、食べ物もあります', '門の前に木が倒れています。家は無事だそうです']],
    [['倒れた木で玄関が開きません。窓も開かず、寒くなってきました', '木が玄関に倒れて、中の人が出られません。中は寒いそうです'], ['集合住宅のエレベーターが止まって、中に 1 時間ほどいます', 'エレベーターの中から声がします。止まって 1 時間ほどです']],
    [['倒れた木で戸が開かず、屋根がきしんで下がってきています', '木が屋根に乗って、屋根が下がってきています。中に人がいます'], ['うら山の土が戸口をふさぎ、部屋の中まで入ってきています', 'うら山の土が家の中まで入っています。戸口がふさがって、出られません']]],
  水: [
    [['家のまわりが水で外に出られません。2 階は乾いていて、食べ物もあります', 'まわりが水で、出られない家があります。2 階で元気に手をふっています'], ['道が水で出られません。部屋の中までは来ていません', '道が水につかって、出られない家があります。家の中は乾いているそうです']],
    [['1 階が水につかって 2 階にいます。水は階段の半分まで来ています', '1 階が水の中の家があります。階段の半分まで水だそうです'], ['床の上まで水が来ました。高い所は、押し入れの上の段だけです', '床の上まで水が来て、押し入れの上にいるそうです']],
    [['平屋で、机の上に立っています。水はひざをこえて、まだ増えています', '平屋の中で、机に立っている人が見えます。水はひざより上です'], ['2 階の床まで水が来ました。屋根に出るしかありません', '屋根に出ている人がいます。2 階まで水が来たそうです']]] };
export const MARKS = ['青い屋根', '赤い屋根', '緑の屋根', '白いへい', '石のへい', '竹のへい', '大きな柿の木', '大きないちょうの木', '梅の木', '丸い窓', '黄色い戸', '黒い戸', '木の門', '鉄の門', '赤い郵便受け', '風見どり', '高い煙突', '小さな温室', 'たたみ屋の看板', 'パン屋の看板', '時計屋の看板', '花屋の看板', '床屋の看板', '豆腐屋の看板', '石どうろう', '古い井戸', '青い物置', '白い車庫', '長い石段', '丸いポスト', 'つたのかべ', 'れんがのかべ', '水色のかべ', '桃色のかべ', '二つならんだ窓', '三角の屋根', '平らな屋根', 'すべり台のある庭', '池のある庭', '松のある庭', '菜園のある庭', '犬小屋のある庭', '白い手すり', '赤い手すり', '竹やぶ', '小さな鳥居'];
export const OPEN = [['夜分にすみません。', 'お忙しいところ、ごめんなさい。', 'ほかの方が先でかまいません。', '大げさかもしれません。', '迷ったのですが、いちおうお電話しました。'], ['もしもし、お願いします。', '助けをお願いします。', '電話がつながってよかったです。', 'お知らせします。'], ['大変です! 早く来てください! ', 'いつまで待たせるんですか! ', 'もうだめです! とにかく急いで! ', 'だれか! すぐ来て! ', 'こんなにひどい夜は初めてです! ']];
export const CLOSE = [['急がなくてだいじょうぶです。', '手があいた時でかまいません。', '無理なら朝まで待ちます。', 'すみません、それだけです。'], ['よろしくお願いします。', '待っています。', 'お願いします。'], ['今すぐです! ', 'こわくてたまりません! ', '一番に来てください! ', '早く! 早く! ']];
const shuffle = (list, seed, key) => list.map((v, i) => [draw(seed, key, i), v]).sort((a, b) => a[0] - b[0]).map((q) => q[1]);
/** 1 つの電話の文。nth = 同じ件の何本目か (言い方を変える) */
export function speak(seed, c, voice, nth) { const f = FACT[c.kind][c.weight], k = `${c.id}-${nth}`, start = Math.floor(draw(seed, 'fact', c.id) * f.length), who = nth ? ['近所の者です。', '通りかかった者です。', '向かいの家の者です。'][Math.floor(draw(seed, 'who', k) * 3)] : ''; return `${pick(OPEN[voice], draw(seed, 'op', k))}${who}${c.mark}の家です。${f[start][Math.min(1, nth)]}。${c.people > 1 ? `${c.people} 人います。` : ''}${pick(CLOSE[voice], draw(seed, 'cl', k))}`.trim(); }
/** 種と難しさ → 本当の件 (id・区・種類・重さ・人数・起きた分・間に合う分) と、かかってくる電話 */
export function makeCalls(seed, level, st) {
  const n = [24, 30, 36][level], ghosts = Math.round(n * 0.1), total = n + ghosts, marks = shuffle(MARKS, seed, 'mark'), mix = shuffle(Array.from({ length: total }, (_, i) => i % 9), seed, 'mix'), wet = PLACES.map((q, i) => ({ i, t: st.water.findIndex((w, t) => t < TURNS - 2 && w > q.h) })).filter((q) => q.t >= 0), kinds = shuffle(Array.from({ length: total }, (_, i) => { const u = (i + 0.5) / total; return u < [0.2, 0.26, 0.3][level] ? '水' : u < 0.62 ? '急病' : u < 0.74 ? '電池' : u < 0.87 ? '火' : '閉じこめ'; }), seed, 'kind');
  const cases = Array.from({ length: total }, (_, id) => { const kind = kinds[id], weight = Math.floor(mix[id] / 3), voice = mix[id] % 3; let place, from; if (kind === '水') { const q = pick(wet, draw(seed, 'wet', id)); place = q.i; from = Math.min(148, q.t * STEP + draw(seed, 'at', id) * 50); } else { from = id % 6 === 0 ? -8 : draw(seed, 'at', id) * 148; place = Math.floor(draw(seed, 'pl', id) * PLACES.length); }
    from = Math.round(from); const [lo, hi] = LIMIT[weight], people = kind === '水' ? 2 + Math.floor(draw(seed, 'pp', id) * 4) : ['火', '閉じこめ'].includes(kind) ? 1 + Math.floor(draw(seed, 'pp', id) * 4) : 1; return { id, kind, weight, voice, place, people, from, until: weight ? Math.min(TURNS * STEP, from + Math.round(lo + draw(seed, 'lim', id) * (hi - lo))) : TURNS * STEP, mark: marks[id], ghost: false, silent: false }; });
  shuffle(cases.filter((c) => c.kind !== '水'), seed, 'ghost').slice(0, ghosts).forEach((c) => { c.ghost = true; }); // 行ったら片付いていた件 (分母に入れない)
  const quiet = shuffle(cases.filter((c) => !c.ghost && ['急病', '電池'].includes(c.kind)), seed, 'silent').slice(0, Math.round(n * 0.12)); quiet.forEach((c, i) => { const far = PLACES.map((q, j) => j).filter((j) => PLACES[j].far); c.silent = true; c.voice = 0; c.place = far[Math.floor(draw(seed, 'far', i) * far.length)]; }); // 電話していない人は、遠い区のお年寄り
  const calls = []; for (const c of cases) { const near = ROADS.filter((e) => e.a === c.place || e.b === c.place).map((e) => (e.a === c.place ? e.b : e.a)), wrong = !c.silent && draw(seed, 'wrong', c.id) < 0.08; if (!c.silent) calls.push({ id: `${c.id}-0`, case: c.id, nth: 0, m: c.from + Math.round(draw(seed, 'ring', c.id) * 6), place: wrong ? pick(near, draw(seed, 'where', c.id)) : c.place, voice: c.voice, text: speak(seed, c, c.voice, 0) });
    if (!c.silent && draw(seed, 'dup', c.id) < 0.25) { const voice = Math.floor(draw(seed, 'dv', c.id) * 3); calls.push({ id: `${c.id}-1`, case: c.id, nth: 1, m: c.from + 7 + Math.round(draw(seed, 'dm', c.id) * 18), place: c.place, voice, text: speak(seed, c, voice, 1) }); } }
  return { cases, calls: calls.sort((a, b) => a.m - b.m || a.case - b.case), people: cases.filter((c) => !c.ghost && c.weight).reduce((s, c) => s + c.people, 0) };
}
