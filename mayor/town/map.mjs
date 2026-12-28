// 9 つの区。col 0 が川の西、1 と 2 が東。low は水のつきやすさ
export const AREAS = [
  { id: 0, name: '北の台', col: 0, row: 0, low: 0.1 }, { id: 1, name: '川上', col: 1, row: 0, low: 0.5 }, { id: 2, name: '奥の谷', col: 2, row: 0, low: 0, far: true },
  { id: 3, name: '西原', col: 0, row: 1, low: 0.4 }, { id: 4, name: '宿場', col: 1, row: 1, low: 0.6 }, { id: 5, name: '東野', col: 2, row: 1, low: 0 },
  { id: 6, name: '葦原', col: 0, row: 2, low: 1 }, { id: 7, name: '川下', col: 1, row: 2, low: 1 }, { id: 8, name: '南の丘', col: 2, row: 2, low: 0 },
];
export const byName = (n) => AREAS.find((a) => a.name === n);
export const LINKS = AREAS.flatMap((a) => AREAS.filter((b) => b.id > a.id && Math.abs(a.col - b.col) + Math.abs(a.row - b.row) === 1).map((b) => ({ a: a.id, b: b.id, river: a.col === 0 && b.col === 1, row: a.row, far: Boolean(a.far || b.far) })));
export const near = (id) => LINKS.filter((l) => l.a === id || l.b === id).map((l) => (l.a === id ? l.b : l.a));
export const westOf = (id) => (AREAS[id].col > 0 ? id - 1 : null);
export const BANKS = ['川上', '宿場', '川下']; // 堤防と橋の場所 = 川の 3 つの所
