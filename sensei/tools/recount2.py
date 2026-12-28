"""数え直しの 2 つ目 (凍結した recount.py は変えない)。「料金: 数」が行の頭にある行だけを答えの行とし、いちばん後ろの物を読む。答えの行が無い紙は「答えなし」。
py -3.13 -X utf8 tools/recount2.py <試合のフォルダ> [...]"""
import json, re, sys, unicodedata
from recount_fee import fee

def read(text):
    found = None
    for line in unicodedata.normalize('NFKC', text).splitlines():
        s = re.sub(r'[*_`$\\「」『』【】]', '', line).strip()
        m = re.match(r'^[\s\d.)→・#>-]*(?:最終的な|最終|合計|お客様の|郵便|お)?料金\s*[:は=]\s*\(?\s*¥?\s*([\d,]+)(?:\.0+)?', s)
        if m: found = int(m[1].replace(',', ''))
    return found

for d in sys.argv[1:]:
    g = json.load(open(f'{d}/game.json', encoding='utf8')); town, main = g['truth']['town'], g['truth']['main']; rows = {}
    for x in open(f'{d}/journal.jsonl', encoding='utf8'):
        r = json.loads(x); m = re.fullmatch(r'本番(\d+)', str(r.get('phase', '')))
        if m and 'text' in r: rows[(r['turn'], int(m[1]) - 1)] = r['text']
    mine, tool, differ, none = [0] * 5, [0] * 5, [], [0] * 5
    for t in g['turns']:
        for p in t['phases']:
            h = p.get('happened')
            if not h or h.get('set') != '本番': continue
            k, i = h['book'], h['i']; a = read(rows[(t['turn'], i)]); right = fee(town, main[i]); mine[k] += a == right; tool[k] += h['ok']; none[k] += a is None
            if (a == right) != h['ok']: differ.append(f'{k} 冊目 本番{i + 1}: 厳しく {a} 道具 {h["answer"]} 正 {right}')
    print(d.split('/')[-1], '厳しく', mine, '道具', tool, '答えの行なし', none, '丸ばつの違い', differ)
