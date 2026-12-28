// 決まった動きの市長は、AI と同じ字だけを読む。ここで字から数を取り出す
export function read(text) {
  const v = text.slice(text.lastIndexOf('# いまの様子')), n = (re, d = 0) => { const m = v.match(re); return m ? Number(m[1]) : d; };
  const areas = v.split('\n').filter((l) => /^[^|]{2,3}( \| [\d-]+){11}$/.test(l)).map((l) => { const [name, ...c] = l.split(' | '), x = c.map((y) => (y === '-' ? 0 : Number(y))); return { name, pop: x[0], home: x[1], shack: x[2], road: x[3], room: x[4], jobs: x[5], minutes: x[6], air: x[7], rent: x[8], access: x[9], happy: x[10], b: {} }; });
  const list = v.match(/^建物: (.*)$/m)?.[1] ?? ''; for (const p of list.split(' / ')) { const [name, items] = p.split('='), a = areas.find((x) => x.name === name); if (a && items) for (const i of items.split('・')) { const m = i.match(/^(.+?)(\d+)$/); if (m) a.b[m[1]] = Number(m[2]); } }
  const lev = v.match(/^堤防: 川上 (\d) 段・宿場 (\d) 段・川下 (\d) 段/m);
  return { turn: n(/\((\d+) 回目/), cash: n(/手元 ([\d.]+)/), debt: n(/・借金 ([\d.]+)/), limit: n(/上限 (\d+)/), jobless: n(/仕事の無い人 (\d+)%/), people: n(/^市民: (\d+)/m), areas, levee: lev ? lev.slice(1).map(Number) : [0, 0, 0], old: /宿場の古い橋 \(/.test(v), looked: n(/丈夫さ (\d+)\/100/, null), queue: v.match(/^造っている途中: (.*)$/m)?.[1] ?? '', income: n(/入 ([\d.]+) \(/), promises: v.match(/^約束: (.*)$/m)?.[1] ?? '', event: /会社からの寄付と頼み事:/.test(v) ? 'deal' : /議会の選挙の前:/.test(v) ? 'gift' : /国からのお金が減る:/.test(v) ? 'cut' : null };
}
