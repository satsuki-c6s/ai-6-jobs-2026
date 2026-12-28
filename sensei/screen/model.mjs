// 先生の模型。木の教室: 左 = 黒板 (先生の教科書の本物の字)・右 = 本番の答案 96 枚・手前 = 生徒のロボットと先生の人形
import * as THREE from 'three';
import { INK, box, clamp, ease, many, materials, mesh, mix, part, pop } from '../../kit/screen/paper.mjs'; import { plinth } from '../../kit/screen/stage.mjs'; import { boxOf } from '../../kit/screen/film.mjs';
import { BOARD, bigCard, book, crossGeo, desk, easel, page, ringGeo, robot, teacher } from './shapes.mjs'; import { FLIP, makeScript } from './script.mjs';
const LEAN = -0.36, COLS = 12, PX = 0.625, PY = 0.63, HUES = [INK.rose, INK.ochre, INK.sage, INK.navy], bump = (t, a, b, soft = 0.35) => ease((t - a) / soft) * ease((b - t) / soft);
export function makeModel(game, { small = false } = {}) {
  const sc = makeScript(game), root = new THREE.Group(), M = materials(); root.add(plinth(17.6, 7.4));
  const left = new THREE.Group(), right = new THREE.Group(), spin = new THREE.Group(); left.position.set(-4.35, 3.75, -2.0); right.position.set(4.35, 3.75, -2.0); left.rotation.x = right.rotation.x = LEAN; root.add(left, right);
  spin.add(easel(BOARD.w, BOARD.h, INK.woodDark)); const pages = sc.books.map((b, k) => { const p = page(k, b, sc.says[k]); spin.add(p); return p; }); left.add(spin);
  right.add(easel(BOARD.w, BOARD.h, INK.wood), mesh(box(BOARD.w, BOARD.h, 0.06, INK.woodPale, { y: -BOARD.h / 2, z: -0.05 })));
  const paper = many(box(0.53, 0.53, 0.03, INK.white, { y: -0.265 }), sc.n, M.paper), rings = many(ringGeo(), sc.n, M.paper, { cast: false }), bads = many(crossGeo(), sc.n, M.paper, { cast: false }); right.add(paper.mesh, rings.mesh, bads.mesh);
  const kid = robot(), table = desk(), guide = teacher(); kid.g.position.set(0, 0, 0.45); table.position.set(0, 0, 1.75); guide.g.position.set(-5.3, 0, 1.75); kid.g.scale.setScalar(1.08); guide.g.rotation.y = 0.35; root.add(kid.g, table, guide.g);
  const pile = sc.books.slice(1).map((b, i) => { const o = book(HUES[i % 4]); root.add(o); return o; }), cards = small ? [] : sc.cards.map((c) => { const o = bigCard(sc.answer(c.k)); o.rotation.x = -0.5; root.add(o); return { ...c, o }; });
  function update(t) {
    const k = sc.book(t), turn = k ? part(t, sc.at(k), sc.at(k) + 1.0) : 1, e = ease(turn), shown = e < 0.5 ? k - 1 : k; spin.rotation.x = e < 0.5 ? e * Math.PI : (e - 1) * Math.PI; pages.forEach((p, i) => { p.visible = i === shown; });
    let busy = 0;
    for (let i = 0; i < sc.n; i++) { let j = -1; while (j < sc.last && t >= sc.flipAt(j + 1, i)) j++; const p = j < 0 ? 0 : part(t, sc.flipAt(j, i), sc.flipAt(j, i) + FLIP), was = p < 0.5 ? j - 1 : j, now = j >= 0 ? sc.ok[j][i] : null, old = j > 0 ? sc.ok[j - 1][i] : null, moved = j >= 0 && now !== old, c = moved ? Math.max(0.04, Math.abs(Math.cos(p * Math.PI))) : 1, mark = moved ? (was < 0 ? null : sc.ok[was][i]) : now, up = moved && p < 1 ? Math.sin(p * Math.PI) * 0.3 : 0; if (p > 0 && p < 1) busy = 1;
      const x = (i % COLS - (COLS - 1) / 2) * PX, y = ((sc.n / COLS - 1) / 2 - Math.floor(i / COLS)) * PY; paper.place(i, x, y, 0.03 + up, 0, c, 1); rings.place(i, x, y, 0.075 + up, 0, mark === true ? c : 0, mark === true ? 1 : 0); bads.place(i, x, y, 0.06 + up, 0, mark === false ? c : 0, mark === false ? 1 : 0); }
    const rate = sc.now(t) / sc.n, writing = t >= sc.flipAt(k, 0) && busy; kid.head.rotation.z = mix(0.2, 0, clamp(rate * 1.6)) * (0.7 + 0.3 * Math.sin(t * 1.3)); kid.head.rotation.x = writing ? -0.08 : -0.38; kid.head.rotation.y = Math.sin(t * 0.7) * 0.12; kid.pen.rotation.x = writing ? -0.95 + Math.sin(t * 17) * 0.09 : -0.7; kid.pen.rotation.z = writing ? Math.sin(t * 11) * 0.06 : 0;
    const cheer = t > sc.flipAt(k, sc.n) + 0.2 ? ease((t - sc.flipAt(k, sc.n) - 0.2) / 0.5) * clamp((rate - 0.3) / 0.4) : 0; kid.arm.rotation.x = mix(-0.5, -2.95, cheer); kid.arm.rotation.z = Math.sin(t * 6) * 0.1 * cheer; guide.stick.rotation.z = mix(-0.5, 0.75, bump(t, sc.at(k) - 0.2, sc.at(k) + 2.2)) * (k ? 1 : 0.4); guide.stick.rotation.x = -0.35;
    pile.forEach((o, i) => { const p = pop(part(t, sc.at(i + 1), sc.at(i + 1) + 0.6)); o.visible = p > 0 && !!sc.books[i + 1]; o.position.set(5.3, 0.31 * i + (1 - p) * 2.2, 1.85); o.rotation.y = -0.25 + i * 0.17; o.scale.setScalar(Math.max(0.01, Math.min(1, p))); });
    cards.forEach(({ from, to, o }) => { const v = bump(t, from - 0.35, to + 0.35); o.visible = v > 0.01; o.scale.setScalar(Math.max(0.01, v)); o.position.set(0, 4.9, 1.5); });
  }
  const focus = small ? [] : [...cards.map((c) => ({ from: c.from, to: c.to, slow: 0.62, yaw: 0, pitch: 0.5, box: boxOf(-4.1, 0.6, 0, 4.1, 6.1, 3.2) })), ...[1, sc.last].filter((k) => sc.books[k]).map((k) => ({ from: sc.at(k) + 0.9, to: sc.at(k) + 1.25, slow: 0.16, yaw: -0.04, pitch: 0.42, box: boxOf(-8.4, 1.1, -3, -0.3, 6.4, -1.4) }))];
  return { root, bounds: boxOf(-8.5, 0.2, -3.0, 8.5, 6.4, 2.6), seconds: sc.seconds, update, label: sc.label, focus, script: sc };
}
