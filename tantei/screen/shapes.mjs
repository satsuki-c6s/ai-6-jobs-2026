// 人形の屋敷の形: 部屋・入れ物・道具・人形・時計。全部コードで描く (有名な遊びの絵は写さない)
import * as THREE from 'three';
import { INK, ball, box, cone, cyl, join, materials, mesh, card } from '../../kit/screen/paper.mjs';
export const RW = 4.2, RH = 2.6, RD = 3.0, ROOF = RH * 3, TERRACE = ROOF + 0.6;
export const roomAt = (r) => ({ x: ((r % 3) - 1) * RW, y: (2 - Math.floor(r / 3)) * RH, z: 0 });
/** 住人の色 (服・話の糸・落とし物の山で同じ色を使う) */
export const HUE = ['#e0813f', '#5f9a4e', '#8f5f96', '#3f6fa3', '#d06a86', '#d9ab3a'];
const WALL = ['#cdb694', '#8396b4', '#e3cdbd', '#c5afc0', '#efdca8', '#b3c3a5', '#dfe4e2', '#dcc79f', '#b9d0d8'];
const RUG = ['#a98a63', '#5b6f92', '#c79383', '#94728c', '#c79a45', '#7f9a72', '#9fb4bd', '#b08e5c', '#86aab8'];

export function house() {
  const g = new THREE.Group(), w = RW * 3, parts = [], z = -RD / 2;
  for (let r = 0; r < 9; r++) {
    const { x, y } = roomAt(r); parts.push(box(RW, RH, 0.12, WALL[r], { x, y, z: z - 0.06 }), box(RW, 0.14, RD, INK.woodPale, { x, y: y - 0.02 }), box(RW - 0.9, 0.03, RD - 1.1, RUG[r], { x, y: y + 0.12, z: 0.25 }), box(RW, 0.1, 0.05, INK.white, { x, y: y + 0.14, z: z + 0.03 }));
    if (r !== 4) parts.push(box(0.92, 0.92, 0.05, INK.white, { x: x - 0.02, y: y + 1.25, z: z + 0.02 }), box(0.76, 0.76, 0.05, r < 3 ? '#8fb0cc' : '#a8c4d4', { x: x - 0.02, y: y + 1.33, z: z + 0.04 }), box(0.05, 0.76, 0.06, INK.white, { x: x - 0.02, y: y + 1.33, z: z + 0.05 }), box(0.76, 0.05, 0.06, INK.white, { x: x - 0.02, y: y + 1.69, z: z + 0.05 }));
  }
  for (const x of [-1.5, -0.5, 0.5, 1.5]) parts.push(box(0.16, ROOF, RD, Math.abs(x) > 1 ? INK.wood : INK.woodPale, { x: x * RW }));
  for (const y of [RH, RH * 2]) parts.push(box(w, 0.16, 0.08, INK.wood, { y: y - 0.05, z: RD / 2 }));
  // 屋上のテラス (6 人が並ぶ棚)
  parts.push(box(w + 0.5, 0.6, RD + 0.3, INK.brick, { y: ROOF }), box(w + 0.7, 0.1, RD + 0.5, INK.cream, { y: TERRACE - 0.06 }), box(w + 0.5, 0.5, 0.12, '#a55f49', { y: TERRACE, z: z + 0.1 }));
  for (const x of [-1, 1]) parts.push(box(0.7, 1.9, 0.7, '#a55f49', { x: x * (w / 2 - 0.1), y: TERRACE, z: z + 0.4 }), box(0.86, 0.16, 0.86, INK.cream, { x: x * (w / 2 - 0.1), y: TERRACE + 1.9, z: z + 0.4 }));
  g.add(mesh(join(parts))); return g;
}
/** 入れ物 16。base は動かない所、lid は開く所 (tilt = 奥を軸に開く / lift = 上へ持ち上がる / slide = 手前へ出る) */
const S = (base, lid, how = 'lift', h = 0.7) => ({ base, lid, how, h });
const SPOT = [
  () => S([box(1.1, 0.5, 0.65, '#7a5638'), box(0.08, 0.52, 0.67, INK.brass, { x: -0.35 }), box(0.08, 0.52, 0.67, INK.brass, { x: 0.35 })], [box(1.12, 0.2, 0.67, '#8d6644')], 'tilt', 0.5),
  () => S([cyl(0.42, 0.5, '#d9b7b0', {}, 0.42, 22)], [cyl(0.46, 0.16, '#b5766e', {}, 0.46, 22), box(0.94, 0.03, 0.1, INK.white, { y: 0.16 })], 'lift', 0.5),
  () => S([cyl(0.05, 0.9, INK.wood, { x: -0.25, rz: -0.25 }), cyl(0.05, 0.9, INK.wood, { x: 0.25, rz: 0.25 }), cyl(0.2, 0.9, '#4c6585', { y: 0.8, rx: 0.5, z: -0.1 }, 0.24, 18)], [cyl(0.29, 0.14, INK.brass, { y: 0, rx: 0.5, z: 0.36 }, 0.29, 18)], 'lift', 1.55),
  () => S([box(0.95, 1.0, 0.6, '#8d6644'), box(0.75, 0.26, 0.03, '#a98156', { y: 0.1, z: 0.31 }), box(0.75, 0.2, 0.03, '#a98156', { y: 0.74, z: 0.31 })], [box(0.75, 0.24, 0.5, '#c29a6a', { z: 0.06 }), ball(0.05, INK.brass, { y: 0.12, z: 0.34 })], 'slide', 0.42),
  () => S([cyl(0.3, 0.6, '#5f93a8', {}, 0.36, 18)], [cyl(0.03, 0.7, INK.woodPale, { x: -0.1, rz: 0.15 }), cyl(0.03, 0.8, INK.woodPale, { x: 0.1, rz: -0.15 }), ball(0.08, INK.red, { x: -0.2, y: 0.72 }), ball(0.08, INK.gold, { x: 0.22, y: 0.82 })], 'lift', 0.35),
  () => S([box(0.08, 1.2, 0.08, INK.wood, { x: -0.4 }), box(0.08, 1.2, 0.08, INK.wood, { x: 0.4 })], [box(1.0, 0.8, 0.08, INK.gold), box(0.8, 0.6, 0.1, '#8fb38a', { y: 0.1 }), box(0.8, 0.22, 0.11, '#7ba7c4', { y: 0.48 })], 'tilt', 0.42),
  () => S([box(1.3, 0.75, 0.6, '#4a3a33'), box(1.1, 0.08, 0.3, INK.white, { y: 0.5, z: 0.36 }), box(1.1, 0.03, 0.12, '#2f2723', { y: 0.58, z: 0.3 })], [box(1.32, 0.09, 0.62, '#5d483d')], 'tilt', 0.76),
  () => S([cyl(0.45, 0.55, '#b5483a', {}, 0.45, 22), cyl(0.47, 0.07, INK.gold, {}, 0.47, 22)], [cyl(0.47, 0.09, INK.cream, {}, 0.47, 22)], 'lift', 0.55),
  () => S([box(0.5, 0.7, 0.5, INK.wood), box(0.78, 0.18, 0.58, INK.white, { y: 0.72 }), box(0.8, 0.03, 0.6, '#7a3f3a', { y: 0.7 })], [box(0.8, 0.05, 0.6, '#9a4d46')], 'tilt', 0.9),
  () => S([cyl(0.3, 0.1, INK.wood, {}, 0.3, 18), cyl(0.05, 0.4, INK.brass), cyl(0.12, 0.06, INK.brass, { y: 0.4 }), cyl(0.12, 0.34, '#5fa3bd', { y: 0.44 }, 0.42, 20)], [ball(0.42, '#6fae9a', {}, 3), box(0.3, 0.2, 0.2, '#a9bf7c', { x: 0.15, y: 0.1, z: 0.26 })], 'lift', 0.8),
  () => S([cyl(0.42, 0.62, INK.white, {}, 0.36, 20), cyl(0.43, 0.08, '#6f93b8', { y: 0.2 }, 0.42, 20)], [cyl(0.38, 0.1, '#6f93b8', {}, 0.38, 20), ball(0.08, INK.white, { y: 0.16 }, 2)], 'lift', 0.62),
  () => S([cyl(0.42, 0.36, '#c99a5c', {}, 0.54, 20)], [ball(0.24, '#d79a52', { x: -0.18, y: 0.06 }, 2), ball(0.26, '#e0aa62', { x: 0.16, y: 0.06 }, 2), box(0.8, 0.04, 0.5, '#d06a5a', { y: -0.06 })], 'lift', 0.36),
  () => S([cyl(0.26, 0.7, '#6b7f5a', {}, 0.32, 18)], [cyl(0.04, 1.0, INK.wood, { x: -0.08, rz: 0.1 }), cone(0.16, 0.8, INK.red, { x: 0.1, rz: -0.1 }, 10)], 'lift', 0.3),
  () => S([box(0.3, 0.24, 0.6, '#4c6585', { x: -0.22, z: 0.1 }), cyl(0.19, 0.7, '#4c6585', { x: -0.22, z: -0.1 }), box(0.3, 0.24, 0.6, '#4c6585', { x: 0.24, z: 0.1 }), cyl(0.19, 0.7, '#4c6585', { x: 0.24, z: -0.1 })], [cyl(0.21, 0.1, INK.gold, { x: -0.22, z: -0.1 }), cyl(0.21, 0.1, INK.gold, { x: 0.24, z: -0.1 })], 'lift', 0.7),
  () => S([cyl(0.42, 0.62, '#d2b98c', {}, 0.52, 20)], [ball(0.36, INK.white, { x: -0.1, y: 0.02 }, 2), ball(0.28, '#b9d0d8', { x: 0.2, y: 0.05 }, 2)], 'lift', 0.6),
  () => S([box(0.9, 0.46, 0.6, '#8fb8a8'), box(0.6, 0.2, 0.02, INK.white, { y: 0.14, z: 0.31 })], [box(0.94, 0.12, 0.64, '#6f9c8b')], 'tilt', 0.46),
];
export function container(k, room, side) {
  const s = SPOT[k](), at = roomAt(room), g = new THREE.Group(), base = mesh(join(s.base)), hinge = new THREE.Group(), lid = mesh(join(s.lid)), back = s.how === 'tilt' ? -0.32 : 0;
  g.position.set(at.x + side * 1.36, at.y + 0.13, -0.72); g.scale.setScalar(1.02); hinge.position.set(0, s.h, back); lid.position.z = -back; hinge.add(lid); g.add(base, hinge);
  return { g, top: new THREE.Vector3(g.position.x, g.position.y + s.h + 0.35, g.position.z + 0.45), open(k2) { if (s.how === 'tilt') hinge.rotation.x = -1.35 * k2; else if (s.how === 'slide') hinge.position.z = 0.42 * k2; else { hinge.position.y = s.h + 0.62 * k2; hinge.rotation.z = 0.35 * k2; } }, shake(a) { g.rotation.z = a; } };
}
/** 道具 4 つ。奥の壁に掛けておく: つり糸・へら・ねじ回し・合いかぎ */
export function tool(m) {
  const b = INK.brass, geo = [() => [cyl(0.05, 1.0, '#8a5a34', { rz: 0.35, x: 0.1 }, 0.02, 8), cyl(0.2, 0.14, INK.red, { rx: Math.PI / 2, y: 0.3, x: -0.02 }, 0.2, 18), cyl(0.012, 0.8, INK.white, { x: -0.26, y: 0.12 }, 0.012, 5), ball(0.05, b, { x: -0.26, y: 0.1 }, 1)], () => [cyl(0.07, 0.42, '#8a5a34'), box(0.05, 0.12, 0.05, b, { y: 0.42 }), box(0.24, 0.44, 0.04, '#cfd3d2', { y: 0.5 })], () => [cyl(0.1, 0.4, '#c04a38', { y: 0.45 }, 0.12, 10), cyl(0.035, 0.45, '#c9cccb', {}, 0.035, 8), box(0.1, 0.08, 0.03, '#c9cccb', { y: -0.04 })], () => [cyl(0.2, 0.07, b, { rx: Math.PI / 2, y: 0.72 }, 0.2, 18), cyl(0.09, 0.09, '#6d5a35', { rx: Math.PI / 2, y: 0.72, z: 0.0 }, 0.09, 12), box(0.07, 0.6, 0.06, b, { y: 0 }), box(0.22, 0.07, 0.06, b, { x: 0.12, y: 0.02 }), box(0.16, 0.07, 0.06, b, { x: 0.1, y: 0.16 })]][m]();
  const o = mesh(join(geo), m === 1 || m === 2 ? materials().paper : materials().brass); o.scale.setScalar(1.15); return o;
}
export function clock() {
  const g = new THREE.Group(), face = mesh(join(cyl(0.26, 0.06, INK.white, { rx: Math.PI / 2, y: 0, z: 0.05 }, 0.26, 26), box(0.03, 0.17, 0.02, INK.line, { z: 0.12 }), box(0.13, 0.03, 0.02, INK.line, { x: 0.05, z: 0.12 }))), ring = mesh(join(cyl(0.33, 0.12, INK.gold, { rx: Math.PI / 2, z: -0.02 }, 0.33, 26), cyl(0.05, 0.12, INK.gold, { y: 0.33 }), ball(0.09, INK.gold, { y: 0.5 }, 2)), materials().brass);
  g.add(ring, face); return g;
}
/** 時計の箱と台。lid は開くふた */
export function clockBox() {
  const g = new THREE.Group(), { x, y } = roomAt(4), lid = new THREE.Group();
  g.add(mesh(join(cyl(0.55, 0.12, INK.wood, {}, 0.5, 20), cyl(0.2, 0.62, INK.woodDark, { y: 0.12 }, 0.24, 14), box(1.25, 0.1, 0.8, INK.wood, { y: 0.74 }), box(1.1, 0.07, 0.66, '#8a3540', { y: 0.84 }), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => box(0.06, 0.8, 0.06, INK.brass, { x: a * 0.56, y: 0.84, z: b * 0.34 }))))));
  lid.add(mesh(box(1.24, 0.1, 0.8, INK.brass, { z: 0.4 }), materials().brass)); lid.position.set(0, 1.64, -0.4); g.add(lid); g.position.set(x, y + 0.13, -0.55);
  return { g, open: (k) => { lid.rotation.x = -1.25 * k; }, seat: new THREE.Vector3(x, y + 1.42, -0.5) };
}
const HATS = [
  () => [cyl(0.26, 0.2, INK.white, { y: 1.02 }, 0.27, 18), ball(0.2, INK.white, { x: -0.14, y: 1.3 }, 2), ball(0.2, INK.white, { x: 0.14, y: 1.3 }, 2), ball(0.22, INK.white, { y: 1.36 }, 2)],
  () => [cyl(0.52, 0.05, '#e2c274', { y: 1.03 }, 0.5, 22), cyl(0.27, 0.2, '#e2c274', { y: 1.07 }, 0.22, 18), cyl(0.28, 0.06, '#5f9a4e', { y: 1.08 }, 0.27, 18)],
  () => [cyl(0.24, 0.08, '#6f4377', { y: 1.02 }, 0.3, 18), cyl(0.36, 0.12, '#8f5f96', { y: 1.08, x: 0.08, rz: -0.2 }, 0.26, 18), ball(0.05, '#6f4377', { x: 0.1, y: 1.24 }, 1)],
  () => [cyl(0.25, 0.14, '#28486d', { y: 1.02 }, 0.26, 18), cyl(0.28, 0.1, INK.white, { y: 1.15 }, 0.36, 18), box(0.36, 0.04, 0.2, '#22364f', { y: 1.03, z: 0.3 }), ball(0.06, INK.gold, { y: 1.12, z: 0.28 }, 1)],
  () => [ball(0.24, '#7a4a35', { y: 1.02 }, 2), ball(0.16, '#7a4a35', { y: 1.28 }, 2), cyl(0.025, 0.5, INK.brass, { y: 1.1, x: -0.22, rz: 1.1 }), box(0.07, 0.6, 0.03, INK.gold, { x: -0.16, y: 0.32, z: 0.26 }), box(0.07, 0.6, 0.03, INK.gold, { x: 0.16, y: 0.32, z: 0.26 })],
  () => [cyl(0.32, 0.06, '#7d5a2c', { y: 1.03 }, 0.3, 18), cone(0.24, 0.42, '#b98a30', { y: 1.06 }, 16), box(0.05, 0.5, 0.12, INK.red, { x: 0.22, y: 1.12, rz: -0.35 })],
];
/** 木の人形。高さ約 1.5。帽子の形と服の色で見分ける */
export function puppet(p) {
  const g = new THREE.Group(), c = HUE[p], body = mesh(join(cyl(0.36, 0.66, c, { y: 0.06 }, 0.2, 18), cyl(0.38, 0.07, INK.woodDark, {}, 0.38, 18), box(0.42, 0.06, 0.3, INK.cream, { y: 0.62 }), ball(0.27, '#f0cda6', { y: 0.88 }, 3), ball(0.035, INK.line, { x: -0.09, y: 0.9, z: 0.255 }, 1), ball(0.035, INK.line, { x: 0.09, y: 0.9, z: 0.255 }, 1), box(0.1, 0.02, 0.02, '#a8604c', { y: 0.78, z: 0.26 }), ball(0.09, '#f0cda6', { x: -0.36, y: 0.36, z: 0.06 }, 2), ball(0.09, '#f0cda6', { x: 0.36, y: 0.36, z: 0.06 }, 2), cyl(0.06, 0.3, c, { x: -0.32, y: 0.36, rz: -0.35 }), cyl(0.06, 0.3, c, { x: 0.32, y: 0.36, rz: 0.35 }), HATS[p]()));
  g.add(body); return g;
}
export function lampOnString() {
  const g = new THREE.Group(), glow = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 12), materials().lamp), light = new THREE.PointLight('#ffd48a', 9, 6.5, 1.6);
  g.add(mesh(join(cone(0.34, 0.3, INK.brass, { y: 0.1 }, 18), cyl(0.05, 0.14, INK.brass, { y: 0.38 })), materials().brass), mesh(cyl(0.012, 14, INK.woodPale, { y: 0.5 }, 0.012, 5), materials().paper, { cast: false }), glow, light); glow.position.y = 0.06; return { g, light };
}
export const cake = () => mesh(join(cyl(0.2, 0.03, INK.white, {}, 0.2, 16), box(0.22, 0.12, 0.16, '#f3dfb5', { y: 0.03 }), box(0.22, 0.05, 0.16, INK.white, { y: 0.15 }), ball(0.05, INK.red, { y: 0.23 }, 1)));
export const pile = () => join(ball(0.17, '#ffffff', { y: 0.05 }, 1), ball(0.11, '#ffffff', { x: 0.17, y: 0.03, z: 0.05 }, 1), ball(0.1, '#ffffff', { x: -0.14, y: 0.03, z: 0.09 }, 1), ball(0.06, '#ffffff', { x: 0.04, y: 0.02, z: 0.2 }, 1));
export { card };
