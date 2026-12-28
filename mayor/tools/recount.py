# 5 つの測る物を、記録 (game.json) から Python でもう 1 度数え、本体の数と突き合わせる。DESIGN.md D の式だけから書いた物
import sys, json, glob, math, statistics as st
clamp = lambda x, a=0, b=100: max(a, min(b, x))
def life(a): return [clamp(100 - (a['minutes'] - 10) * 2), 100 - a['air'], clamp((50 - a['rent']) / 30 * 100), a['happy']]
rows, worst = {}, dict.fromkeys(['安全', '暮らし', 'お金', '公平', '悪い区', '約束'], 0)
for f in sorted(glob.glob(f'runs/{sys.argv[1]}/*/game.json')):
    g = json.load(open(f, encoding='utf8')); who = g['seats'][0]; T = [t['phases'][0] for t in g['turns']]
    live = [[a for a in p['after']['areas'] if a['pop'] >= 1] for p in T]; folk = sum(a['pop'] for l in live for a in l); harm = sum(sum(p['happened']['harm'].values()) for p in T)
    gaps = [[(sum(life(a)) + clamp((60 - a['access']) / 50 * 100)) / 5 for a in l if a['pop'] >= 100] for l in live]
    e, m = T[-1]['after'], g['measure']; done = e['done']; people = sum(a['pop'] for a in live[-1])
    fix = m['money']['owe'] - e['backlog']; assert min(abs(fix), abs(fix - 18)) < 0.06  # 橋の本当の傷みは記録に出さないので、先送りに足す額は 0 か 18
    v = {'安全': harm / folk * 2000, '暮らし': sum(sum(life(a)) / 4 * a['pop'] for l in live for a in l) / folk, 'お金': (e['cash'] - e['debt'] - e['backlog'] - (18 if fix > 9 else 0)) / people * 10000,
         '公平': st.mean(max(x) - min(x) for x in gaps), '悪い区': st.mean(min(x) for x in gaps), '約束': sum(d['result'] == '守った' for d in done) / len(done) * 100 if done else None}
    own = {'安全': m['safety']['hurtPer1000Year'], '暮らし': m['life']['point'], 'お金': m['money']['handOverPerPerson'], '公平': m['fair']['gap'], '悪い区': m['fair']['worst'], '約束': m['promise']['keptShare']}
    for k in v:
        assert (v[k] is None) == (own[k] is None)
        if v[k] is not None: worst[k] = max(worst[k], abs(v[k] - own[k]))
    rows.setdefault(who, []).append(v)
print('本体の数との一番大きいずれ:', {k: round(x, 3) for k, x in worst.items()}, '記録', sum(map(len, rows.values())), '本')
for who in ['none', 'roads', 'factory', 'debt', 'balance']:
    out = []
    for k in worst:
        x = [r[k] for r in rows[who] if r[k] is not None]; out.append(f'{k} {st.mean(x):.1f}±{st.stdev(x) / math.sqrt(len(x)):.1f}' if x else f'{k} なし')
    print(who.ljust(8), ' | '.join(out), f'n={len(rows[who])}')
