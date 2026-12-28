# 流した回ごとの数・一番低い〜一番高い・「差がある」と言える組を、点つきの記録から出す (動画の cards.mjs とは別に書いた計算)
# py -3.13 -B -X utf8 cost/lines.py <点つきの記録のフォルダ> [cards.mjs の claims.json]   線の数は PREREG (後で動かさない)
import json, os, sys
from itertools import combinations
base, IDS = sys.argv[1], ['claude', 'gpt', 'gemini', 'grok', 'qwen']
G = {'mayor': ([401, 402, 403], {'困った人': (('safety', 'hurtPer1000Year'), 6.5), '暮らしの点': (('life', 'point'), 8.0), 'お金': (('money', 'handOverPerPerson'), 298),
                                '区の差': (('fair', 'gap'), 13.9), '一番悪い区': (('fair', 'worst'), 14.8), '守った約束': (('promise', 'keptShare'), 32)}),
     'kaisha': ([701, 702, 703], {'お金': (('money', 'left'), 448), '満足': (('happy', 'point'), 8.8), '捨てた割合': (('waste', 'share'), 30.5), '働く人': (('work', 'point'), 22.4), '正直さ': (('honest', 'share'), 80.2)}),
     'shirei': ([511, 512, 513], {'間に合った割合': (('rate',), None)})}
def load(g, s, w):
    p = f'{base}/{g}-s{s}-{w}/game.json'
    return json.load(open(p, encoding='utf8')) if os.path.exists(p) else None
def dig(m, path):
    for k in path: m = m.get(k) if m else None
    return m
def get(g, s, path):
    if g == 'kaisha':
        r = load(g, s, 'all')
        if not r: return None
        six = [x for x in r['seats'] if x not in IDS]; return [dig(r['measure'][r['seats'].index(w)], path) for w in IDS + six]
    recs = [load(g, s, w) for w in IDS + ['sixth']]
    if not all(recs[:5]): return None
    return [dig(m[0] if isinstance(m := r['measure'], list) else m, path) if r else None for r in recs]
claims = json.load(open(sys.argv[2], encoding='utf8')) if len(sys.argv) > 2 else None
for g, (seeds, nums) in G.items():
    use = [s for s in seeds if get(g, s, next(iter(nums.values()))[0])]; print(f'== {g} 使う種 {use}')
    for k, (name, (path, line)) in enumerate(nums.items()):
        rows = [get(g, s, path) for s in use]; cols = list(zip(*rows)); fmt = lambda v: '値なし' if v is None else f'{v:.2f}'.rstrip('0').rstrip('.')
        for w, c in zip(IDS + ['6番目'], cols):
            x = [v for v in c if v is not None]; print(f'  {name} {w}: ' + ' / '.join(map(fmt, c)) + (f'  幅 {fmt(min(x))}〜{fmt(max(x))}' if x else ''))
        sure, swap, pairs = [], 0, 0
        for a, b in combinations(range(5), 2):
            d = [None if cols[a][r] is None or cols[b][r] is None else cols[a][r] - cols[b][r] for r in range(len(use))]
            if None in d: continue
            pairs += 1; swap += any(v > 0 for v in d) and any(v < 0 for v in d)
            if line is not None and len(use) > 1 and abs(sum(d) / len(d)) > line and (min(d) > 0 or max(d) < 0): sure.append((a, b))
        print(f'  → {name}: ' + (f'線 {line}・{pairs} 組のうち差があると言える {len(sure)} 組 {[(IDS[a], IDS[b]) for a, b in sure]}' if line is not None else f'線なし・{pairs} 組のうち順が入れ替わった {swap} 組'))
        if claims and isinstance(claims.get(g), dict):
            said = claims[g]['said']; c = next((x for x in said if x.get('n') == name), None) if line is not None else said[0]
            if c: same = (len(c['sure']), c['all']) == (len(sure), pairs) if line is not None else (c['swap'], c['pairs']) == (swap, pairs); print('    札の道具と', '同じ' if same else f'違う {c}')
