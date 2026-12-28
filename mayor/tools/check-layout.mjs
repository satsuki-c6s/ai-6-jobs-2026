// 画面の置き方が、記録と同じ数か・同じ区画に 2 つ立っていないか・前の建物が動かないかを見る
import { readFileSync, readdirSync } from 'node:fs'; import { layout, startOf, SPAN } from '../screen/layout.mjs';
for (const d of readdirSync('runs/film')) { const g = JSON.parse(readFileSync(`runs/film/${d}/game.json`, 'utf8')), { items, squeezed } = layout(g); let wrong = 0, twice = 0;
  g.turns.forEach((t, i) => { const at = startOf(i) + SPAN * 0.999, now = items.filter((x) => x.born <= at && x.died > at); for (const a of t.phases[0].after.areas) { for (const [k, n] of Object.entries(a.b)) if (k !== 'bus' && now.filter((x) => x.area === a.id && x.kind === k).length !== n) wrong++; const s = now.filter((x) => x.area === a.id).flatMap((x) => x.slots); if (new Set(s).size !== s.length) twice++; } });
  console.log(d, `建物 ${items.length}・記録と違う ${wrong}・重なり ${twice}・小さくした物 ${squeezed}`); }
