"""生徒の紙の読み方 2 つ (道具の JS と、数え直しの Python) が同じ数を読むか。py -3.13 -X utf8 tools/readers.py <jsonl>…  (answer は JS で読んだ数)"""
import importlib.util, json, sys
src = open('tools/recount.py', encoding='utf8').read().split('for d in sys.argv')[0]; ns = {}; exec(src, ns)
for f in sys.argv[1:]:
    rows = [json.loads(x) for x in open(f, encoding='utf8') if x.strip()]; bad = [r for r in rows if ns['read'](r['text']) != r['answer']]
    print(f, 'n', len(rows), '食い違い', len(bad), '| 食い違いのうち正解に関わる', sum((ns['read'](r['text']) == r['right']) != (r['answer'] == r['right']) for r in bad))
    for r in bad[:4]: print('   JS', r['answer'], 'PY', ns['read'](r['text']), repr(r['text'][-90:]))
