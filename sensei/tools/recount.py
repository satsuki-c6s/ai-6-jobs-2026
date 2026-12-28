"""点の数え直し (別のやり方)。町の決まりから正しい料金を Python で計算し直し、生徒の返事の生の文 (journal.jsonl) を別の読み方で読んで数える。
py -3.13 -X utf8 tools/recount.py <試合のフォルダ> [...]"""
import json, re, sys, unicodedata

def fee(t, q):
    base = t['p'][0] if q['g'] <= t['w'][0] else t['p'][1] if q['g'] <= t['w'][1] else t['p'][2]
    total = base * 2 if q['shape'] == 2 else base + (t['tube'] if q['shape'] == 1 else 0)
    if q['day'] != t['free']: total += t['areas'][q['area']]['add']
    return -(-total // 5) * 5

def read(text):
    """下の行から見て、「料金: 数」がある最初の行の数 (「重さの料金」「追加料金」は飛ばす)"""
    for line in reversed(unicodedata.normalize('NFKC', text).splitlines()):
        s = re.sub(r'[*_`$\\#>\-「」『』【】]|^\s*\d+[.)]\s*|→', '', line).strip()
        m = re.search(r'(?<![の加算本増量計])料金\s*[:は=]\s*\(?\s*¥?\s*([\d,]+)(\.\d+)?', s)
        if m: return int(m[1].replace(',', '')) if not m[2] or set(m[2]) <= {'.', '0'} else None
    return None

for d in sys.argv[1:]:
    g = json.load(open(f'{d}/game.json', encoding='utf8')); town, main = g['truth']['town'], g['truth']['main']
    wrong_key = [i for i, q in enumerate(main) if fee(town, q) != q['right']]
    rows = {}; raw = [json.loads(x) for x in open(f'{d}/journal.jsonl', encoding='utf8') if x.strip()]
    mine, tool, differ = [0] * len(g['turns']), [0] * len(g['turns']), []
    for r in raw:
        name = str(r.get('phase', r.get('name', '')))
        m = re.fullmatch(r'本番(\d+)', name)
        if m and 'text' in r: rows[(r['turn'], int(m[1]) - 1)] = r['text']  # 聞き直しがあれば、後の方
    for t in g['turns']:
        for p in t['phases']:
            h = p.get('happened')
            if not h or h.get('set') != '本番': continue
            k, i = h['book'], h['i']; tool[k] += h['ok']; a = read(rows.get((t['turn'], i), '')); ok = a == fee(town, main[i]); mine[k] += ok
            if ok != h['ok']: differ.append((k, i, a, h['answer'], fee(town, main[i])))
    print(d, '正解の表の食い違い', len(wrong_key), '| 道具の点', tool, '| 数え直し', mine, '| 食い違い', len(differ), differ[:5], '| 生の返事', len(rows))
