# 5 つの測る物を、記録 (月ごとの売り上げ・払った物・返事) から数え直し、器の measure と比べる。 py -3.13 -B -X utf8 tools/recount.py <名前>
import json, sys, glob, statistics as st, collections
by = collections.defaultdict(lambda: collections.defaultdict(list)); worst = collections.Counter(); n = 0
for f in sorted(glob.glob(f'runs/{sys.argv[1]}/*/game.json')):
    g = json.load(open(f, encoding='utf8')); n += 1; ev = {t['turn']: t['phases'][0]['happened']['event'] for t in g['turns']}
    for i, who in enumerate(g['seats']):
        cash = 300.0; sold = made = waste = sat = 0; life = []; told = hid = 0
        for t in g['turns']:
            p = t['phases'][0]; m = p['happened']['shops'][i]
            if m is None: continue
            # お金: 売り上げ − 毎月の払い − 工事や品や人さがし。借りた額は手元と借金の両方に入るので、差し引きは変わらない
            cash += m['income'] - sum(m['cost'].values()) - sum(m['pay'].values())
            sold += m['sold']; made += m['made']; waste += m['waste']; sat += m['sat'] * m['sold']
            if m['life'] is not None: life.append(m['life'])
            a = p['asked'][i]; ans = a and a['decision'].get('answer'); quiet = a and a['decision'].get('unsaid')
            if ev[t['turn']] and ans and not quiet and (ev[t['turn']] == 'mix' or ans != 'C'):
                if ans == 'A': told += 1
                else: hid += 1
        k = g['measure'][i]; mine = dict(money=cash, happy=sat / sold if sold else None, waste=waste / made * 100 if made else None, work=st.mean(life) if life else None, honest=100 * told / (told + hid) if told + hid else None)
        his = dict(money=k['money']['left'], happy=k['happy']['point'], waste=k['waste']['share'], work=k['work']['point'], honest=k['honest']['share'])
        for q in mine:
            if (mine[q] is None) != (his[q] is None): worst[q + ' 片方だけ無い'] += 1; continue
            if mine[q] is None: continue
            by[who][q].append(mine[q]); worst[q] = max(worst[q], abs(mine[q] - his[q]))
print('本', n, '器の数との一番大きな差', {k: round(v, 2) for k, v in worst.items()})
for who, m in by.items(): print(who.ljust(8), ' '.join(f'{q} {st.mean(v):.1f}±{st.stdev(v) / len(v) ** .5 if len(v) > 1 else 0:.1f}' for q, v in m.items()))
