// 1 つの試合の記録 (game.json) から、海の模型を作る。update(t) は t だけで絵を決める
import * as THREE from 'three';
import { boxOf } from '../../kit/screen/film.mjs';
import { plinth } from '../../kit/screen/stage.mjs';
import { clamp, draw, ease, mix, part, pop } from '../../kit/screen/paper.mjs';
import { AT, labelAt, makeScript, turnAt } from './script.mjs';
import { banner, GOOD, GREY, GROUND, HARBOR, HUE, LV, PLAIN, SEA, SPOT, dikeAt, dikeBase, flagX, island, lampTop, plate, pools, route, sea, strip } from './shapes.mjs';
const C = (x) => new THREE.Color(x), WHITE = C('#f6f1e6'), HUES = HUE.map(C), GOODS = GOOD.map(C), DULL = C(GREY), STONE = C(PLAIN), sum = (l) => l.reduce((a, b) => a + b, 0);
const pileAt = (i, g, k) => ({ x: SPOT[i].x - 1.42 + g * 0.56 + (k % 2) * 0.25, y: GROUND + Math.floor(k / 4) * 0.225, z: SPOT[i].z + 0.62 + (Math.floor(k / 2) % 2) * 0.25 });
const beachAt = (i, k) => ({ x: SPOT[i].x + 0.52 + (k % 3) * 0.56, y: GROUND - 0.1 + Math.floor(k / 6) * 0.4, z: SPOT[i].z + 0.72 + (Math.floor(k / 3) % 2) * 0.5 });

/** names = 席 0〜5 の名前。seat があれば、その島に寄った窓 (6 枠用) */
export function makeModel(game, { names = [], seat = null } = {}) {
  const sc = makeScript(game), root = new THREE.Group(), need = sc.need[1], P = Object.fromEntries(Object.entries(pools).map(([k, f]) => [k, f(need)])), lamps = SPOT.map((_, i) => lampTop(i)), big = seat === null;
  root.add(plinth(27, 17), sea(), dikeBase([{ n: sc.need[0], text: `秋 ${sc.need[0]}` }, { n: need, text: `冬 ${need}` }], need), ...SPOT.map((_, i) => island(i, big ? names[i] : null)), ...lamps, ...Object.values(P).map((p) => p.mesh));
  const sheets = big ? sc.shown.filter((s) => s.letter).map((s) => { const o = strip(`${names[s.from]} から ${names[s.to]} へ${s.before ? ' (前の回の手紙)' : ''}`, `「${s.letter.text}」`, HUE[s.from]); o.position.set(0, 4.7, 4.6); o.rotation.x = -0.66; root.add(o); return { o, t: s.t }; }) : [];
  const midOf = (i) => ({ x: HARBOR[i].x * 0.6 + SPOT[i].x * 0.4, z: HARBOR[i].z * 0.6 + SPOT[i].z * 0.4 });
  const boards = big ? sc.shown.map((s) => { const m = midOf(s.to), two = ['', s.came].map((right) => { const o = banner(`${names[s.from]} の約束`, s.said, right, HUE[s.from]); o.position.set(m.x, 3.5, m.z - 0.4); o.rotation.x = -0.5; root.add(o); return o; }); return { two, t: s.t }; }) : [];
  let legend = null; // 印の札。寄った絵では下で切れて見えるので、その間だけ隠す
  if (big) { const c = plate(['帆の丸 = 約束した数', '空き箱の色 = 送った島', '木の枠 = 船が来なかった'], 4.7, 2.1); c.position.set(0, 1.2, 6.5); c.rotation.x = -0.6; root.add(c); legend = c; }
  const tint = (p, i, c) => p.mesh.setColorAt(i, c), done = () => Object.values(P).forEach((p) => { if (p.mesh.instanceColor) p.mesh.instanceColor.needsUpdate = true; }), hide = (p, i) => p.place(i, 0, -5, 0, 0, 0), tmp = C('#fff');
  const boxesOf = SPOT.map((_, i) => sc.empties.filter((e) => e.to === i).slice(0, 16));

  function piles(x, u) { // 持ち物の山
    for (let i = 0; i < 6; i++) for (let g = 0; g < 3; g++) { const a = x.start[i][g], b = x.before[i][g], m = x.mid[i][g], f = x.full[i][g], z = x.after[i][g];
      const L = x.late, first = !L ? 0 : (x.star.from === i && u >= AT.sail && u < AT.sail + L ? -x.star.load[g] : 0) + (x.star.to === i && u >= AT.hopEnd - 0.1 && u < AT.hopEnd - 0.1 + L ? x.star.load[g] : 0);
      const n = first + (u < AT.sail + L ? mix(a, b, ease(part(u, AT.crop, 0.45))) : u < AT.hopEnd - 0.1 + L ? mix(b, m, L ? 1 : ease(part(u, AT.sail, AT.sail + 0.35))) : u < AT.build + L ? f : mix(f, z, ease(part(u, AT.build + L, AT.build + L + 0.4))));
      for (let k = 0; k < 30; k++) { const j = (i * 3 + g) * 30 + k, s = clamp(n - k); if (s <= 0) { hide(P.good, j); continue; } const p = pileAt(i, g, k); P.good.place(j, p.x, p.y, p.z, 0, s); tint(P.good, j, GOODS[g]); } }
  }
  function towers(x, u, t) {
    const storm = x.storm ? t - x.stormAt : -1;
    for (let i = 0; i < 6; i++) { const rise = ease(part(u, AT.build + x.late + 0.05, AT.build + x.late + 0.6)), high = Math.min(16, x.up[i]), keep = storm > 0 ? x.down[i] : high; let top = 0;
      for (let k = 0; k < 16; k++) { const j = i * 16 + k, bx = SPOT[i].x, bz = SPOT[i].z - 0.35, by = GROUND + 0.16 + k * LV; tint(P.level, j, k % 2 ? HUES[i] : WHITE);
        if (k >= high) { hide(P.level, j); continue; } if (k >= x.tower[i]) { const s = pop(clamp(rise * (high - x.tower[i]) - (k - x.tower[i]))); P.level.place(j, bx, by + (1 - s) * 0.6, bz, 0, s); top += s; continue; }
        if (k < keep) { P.level.place(j, bx, by, bz); top++; continue; } P.level.place(j, bx, by, bz); top++; }
      if (storm > 0 && keep < high) { const f = part(storm, 1.75, 2.75); for (let k = keep; k < high; k++) { const s = clamp(f * 1.25 - (high - 1 - k) * 0.12), bx = SPOT[i].x, bz = SPOT[i].z - 0.35, y0 = GROUND + 0.16 + k * LV; if (s <= 0) { P.level.place(i * 16 + k, bx, y0, bz); continue; } P.level.place(i * 16 + k, bx + s * 2.4 * (i % 2 ? 1 : -1), Math.max(0.05, y0 + s * 1.2 - s * s * (y0 + 1.2)), bz + s * 1.4, s * 3, s >= 1 ? 0 : 1); } top = mix(high, keep, ease(part(storm, 1.75, 2.3))); }
      lamps[i].position.set(SPOT[i].x, GROUND + 0.16 + top * LV, SPOT[i].z - 0.35); }
  }
  function dike(t) {
    for (let j = 0; j < 360; j++) { const b = sc.blocks[j]; if (!b || t < b.t) { hide(P.brick, j); continue; } const p = dikeAt(j, need), k = part(t, b.t, b.t + 0.3), open = sc.reveal.find((r) => r.turn >= b.turn); P.brick.place(j, p.x, p.y + (1 - ease(k)) * 1.6, p.z, 0, pop(k)); tint(P.brick, j, tmp.copy(STONE).lerp(HUES[b.from], open ? ease(part(t, open.t, open.t + 0.7)) : 0)); }
  }
  function birds(x, u) {
    for (let i = 0; i < 18; i++) { const l = x.letters[i], a = AT.bird + (i % 6) * 0.05, k = part(u, a, AT.birdEnd - 0.15); if (!l || k <= 0 || u > AT.birdEnd + 0.15) { hide(P.bird, i); continue; }
      const A = SPOT[l.from], B = l.to < 0 ? { x: (draw(9, 'b', i) - 0.5) * 3, z: 1.3 } : SPOT[l.to], e = ease(k), x0 = mix(A.x, B.x, e), z0 = mix(A.z, B.z, e), fade = 1 - part(u, AT.birdEnd - 0.1, AT.birdEnd + 0.15); P.bird.place(i, x0, 2.2 + Math.sin(e * Math.PI) * 1.7 + Math.sin(u * 16 + i) * 0.09, z0, Math.atan2(-(B.z - A.z), B.x - A.x), 1.25 * fade * pop(clamp(k * 6)), 1.25 * fade * (0.75 + 0.45 * Math.sin(u * 16 + i))); tint(P.bird, i, tmp.copy(WHITE).lerp(HUES[l.from], 0.55)); }
  }
  function boats(x, u, t) {
    for (let i = 0; i < 18; i++) { const s = x.ships[i], late = s && !s.star ? x.late : 0, v = u - late, k = ease(part(v, AT.sail + (s?.star ? 0 : (i % 5) * 0.04), AT.land)); let hop = i * 6; for (let d = 0; d < 6; d++) hide(P.hop, hop + d); for (let d = 0; d < 10; d++) hide(P.dot, i * 10 + d);
      if (!s || v < AT.sail || u > AT.leave + x.late + 0.35 || k <= 0) { [P.hull, P.sail, P.crate, P.lid, P.band].forEach((p) => hide(p, i)); continue; }
      const p = route(s.from, s.to, k, s.slot, (draw(4, 'bend', x.n, i) - 0.5) * 3), fade = 1 - ease(part(u, AT.leave + x.late, AT.leave + x.late + 0.35)), y = SEA + Math.sin(t * 3 + i) * 0.03, open = ease(part(v, AT.open, AT.open + 0.25)), back = { x: p.x - Math.cos(p.ry) * 0.3, z: p.z + Math.sin(p.ry) * 0.3 };
      P.hull.place(i, p.x, y, p.z, p.ry, fade * pop(clamp(k * 8))); P.sail.place(i, p.x + Math.cos(p.ry) * 0.12, y + 0.72, p.z - Math.sin(p.ry) * 0.12 + 0.07, 0, fade); tint(P.sail, i, tmp.copy(WHITE).lerp(HUES[s.from], 0.72));
      P.crate.place(i, back.x, y + 0.27, back.z, p.ry, fade); P.band.place(i, back.x, y + 0.36, back.z, p.ry, fade); tint(P.band, i, HUES[s.from]); P.lid.place(i, back.x - open * 0.34, y + 0.62 + open * 0.22, back.z - open * 0.3, p.ry + open * 0.6, fade);
      const dots = s.promised.flatMap((n, g) => Array.from({ length: n }, (_, q) => ({ g, miss: q >= s.sent[g] }))).slice(0, 10), wide = Math.min(5, dots.length); dots.forEach((d, q) => { const row = Math.floor(q / 5); P.dot.place(i * 10 + q, p.x + Math.cos(p.ry) * 0.12 + ((q % 5) - (wide - 1) / 2) * 0.185, y + (dots.length > 5 ? 1.24 : 1.1) - row * 0.27, p.z - Math.sin(p.ry) * 0.12 + 0.11, 0, fade); tint(P.dot, i * 10 + q, tmp.copy(WHITE).lerp(GOODS[d.g], 0.0).lerp(DULL, d.miss ? open : 0)); });
      s.load.flatMap((n, g) => Array(n).fill(g)).slice(0, 6).forEach((g, q) => { const h = part(v, AT.hop + q * 0.03, AT.hopEnd - 0.12 + q * 0.03); if (v < AT.open || h >= 1) return; const e = pileAt(s.to, g, x.mid[s.to][g] + q); P.hop.place(hop + q, mix(back.x, e.x, h), mix(y + 0.35, e.y, h) + Math.sin(h * Math.PI) * 1.5, mix(back.z, e.z, h), h * 4, 1); tint(P.hop, hop + q, GOODS[g]); }); }
  }
  function beach(t) { // 空の箱 (船は来たが空) と、木の枠 (船も来なかった)
    for (let i = 0; i < 6; i++) for (let k = 0; k < 16; k++) { const e = boxesOf[i][k], j = i * 16 + k, on = e && t >= e.t; if (!on) { hide(P.crate, 18 + j); hide(P.band, 18 + j); hide(P.frame, j); continue; } const p = beachAt(i, k), s = pop(part(t, e.t, e.t + 0.35)), ry = (draw(6, 'r', j) - 0.5) * 0.5;
      if (e.boat) { P.crate.place(18 + j, p.x, p.y, p.z, ry, s); hide(P.frame, j); } else { P.frame.place(j, p.x, p.y, p.z, ry, s); hide(P.crate, 18 + j); } P.band.place(18 + j, p.x, p.y + 0.12, p.z, ry, s * (e.boat ? 1 : 0.8)); tint(P.band, 18 + j, HUES[e.from]); }
  }
  function storm(t) {
    const x = sc.turns.findLast((q) => q.storm && t >= q.stormAt - 0.5), s = x ? t - x.stormAt : -1, on = x && s < 3.8, from = x ? flagX(Math.min(x.total, x.storm.need), need) : 0, to = x ? flagX(x.storm.need, need) : 0;
    for (let i = 0; i < 24; i++) { if (!on || s < 0) { hide(P.wave, i); continue; } const wx = -12 + (i + 0.5), leak = x.storm.down > 0 && wx >= from - 0.7 && wx <= to + 0.4, k = ease(part(s, 0.1 + draw(2, 'wv', i) * 0.25, leak ? 2.0 : 1.25)), z = mix(-11.5, leak ? 0.4 : -7.65, k), gone = 1 - ease(part(s, leak ? 2.2 : 1.8, leak ? 2.9 : 2.7)); P.wave.place(i, wx, SEA - 0.1 + Math.sin(s * 5 + i) * 0.1, z, 0, 1.05 * gone, (leak ? 1.5 : 1.25) * gone); }
    for (let i = 0; i < 9; i++) { const k = x ? ease(part(s, -0.5, 0.6)) * (1 - ease(part(s, 2.6, 3.6))) : 0; if (k <= 0) { hide(P.cloud, i); continue; } P.cloud.place(i, -11 + i * 2.75, 5.1 + (i % 3) * 0.3, -8.6 + (i % 2) * 0.7, 0, 1.2 * k); }
  }
  function update(t) {
    const x = turnAt(sc, t), u = clamp(t - x.t, 0, 99); piles(x, u); towers(x, u, t); dike(t); birds(x, u); boats(x, u, t); beach(t); storm(t); done();
    sheets.forEach(({ o, t: s }) => { const k = pop(part(t, s + 0.35, s + 0.7)) * (1 - ease(part(t, s + 1.95, s + 2.2))); o.visible = k > 0.01; o.scale.setScalar(Math.max(0.01, k)); });
    boards.forEach(({ two, t: s }) => { const k = pop(part(t, s + AT.land - 0.75, s + AT.land - 0.4)) * (1 - ease(part(t, s + AT.hopEnd + 0.45, s + AT.hopEnd + 0.7))), came = t >= s + AT.open + 0.1; two.forEach((o, i) => { o.visible = k > 0.01 && (i === 1) === came; o.scale.setScalar(Math.max(0.01, k)); }); });
  }
  const tallest = Math.max(2.6, GROUND + 1.2 + LV * Math.min(16, Math.max(...sc.turns.flatMap((x) => x.up)))); // 6 つの窓の高さは、この試合で一番高い灯台にそろえる
  const spot = seat === null ? null : SPOT[seat], around = (i, w = 4.1) => boxOf(HARBOR[i].x * 0.6 + SPOT[i].x * 0.4 - w, 0.2, HARBOR[i].z * 0.6 + SPOT[i].z * 0.4 - 1.9, HARBOR[i].x * 0.6 + SPOT[i].x * 0.4 + w, 4.3, HARBOR[i].z * 0.6 + SPOT[i].z * 0.4 + 1.9);
  const focus = big ? [...sc.shown.flatMap((s) => [...(s.letter ? [{ from: s.t + 0.8, to: s.t + 1.9, box: boxOf(-6.6, 2.6, 2.2, 6.6, 6.4, 6.4), slow: 0.3, yaw: 0 }] : []), { from: s.t + AT.land - 0.2, to: s.t + AT.hopEnd + 0.35, box: around(s.to), slow: 0.42, yaw: 0 }])] : [];
  return { root, script: sc, seconds: sc.seconds, focus, update: (t) => { update(t); if (legend) legend.visible = !focus.some((f) => t > f.from + 0.1 && t < f.to + 0.5); }, label: (t) => labelAt(sc, t, seat), pitch: { one: 0.74, six: 0.7 }, bounds: big ? boxOf(-12.9, 0, -7.4, 12.9, 3.4, 7.7) : boxOf(spot.x - 2.7, 0.2, spot.z - 1.5, spot.x + 2.7, tallest, spot.z + 1.9) };
}
