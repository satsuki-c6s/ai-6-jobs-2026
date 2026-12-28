// 紙と木の海の形: 島・灯台・堤・船・鳥・波。全部コードで作る
import * as THREE from 'three';
import { INK, ball, box, cone, cyl, draw, haze, join, many, materials, mesh, slab } from '../../kit/screen/paper.mjs';
export const HUE = ['#e0813f', '#5f9a4e', '#8f5f96', '#3f6fa3', '#d06a86', '#d9ab3a'], GOOD = ['#99948b', '#b07a45', '#6dbab2'], GREY = '#8b8680', PLAIN = '#d8ccb4', SEA = 0.34, LV = 0.46, GROUND = 0.78;
/** 島の真ん中。0 から時計回りに輪に並ぶ (奥の左から) */
export const SPOT = [{ x: -4.5, z: -2.5 }, { x: 4.5, z: -2.5 }, { x: 9.4, z: 1.3 }, { x: 4.5, z: 5.0 }, { x: -4.5, z: 5.0 }, { x: -9.4, z: 1.3 }];
const MID = { x: 0, z: 1.3 };
export const HARBOR = SPOT.map(({ x, z }) => { const dx = MID.x - x, dz = MID.z - z, d = Math.hypot(dx, dz), r = Math.abs(dx) / d > 0.95 ? 2.75 : 2.55; return { x: x + (dx / d) * r, z: z + (dz / d) * r * 0.86, ux: dx / d, uz: dz / d }; });
/** 船の道: 港から真ん中の近くを通って、相手の港へ。slot で横にずらす */
export function route(a, b, k, slot = 0, bend = 0) {
  const A = HARBOR[a], B = HARBOR[b], ex = B.x - B.uz * (slot - 1) * 0.95, ez = B.z + B.ux * (slot - 1) * 0.95, cx = MID.x * 0.7 + ((A.x + ex) / 2) * 0.3 + bend, cz = MID.z * 0.7 + ((A.z + ez) / 2) * 0.3 + bend * 0.4, q = 1 - k;
  const x = q * q * A.x + 2 * q * k * cx + k * k * ex, z = q * q * A.z + 2 * q * k * cz + k * k * ez, vx = 2 * q * (cx - A.x) + 2 * k * (ex - cx), vz = 2 * q * (cz - A.z) + 2 * k * (ez - cz);
  return { x, z, ry: Math.atan2(-vz, vx) };
}
/** 字の札。lines = 1〜2 行。font は板の高さに合わせて決まる */
export function plate(lines, w, h) {
  const S = 150, c = document.createElement('canvas'); c.width = Math.round(w * S); c.height = Math.round(h * S); const g = c.getContext('2d'); g.fillStyle = INK.white; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = INK.wood; g.lineWidth = 7; g.strokeRect(6, 6, c.width - 12, c.height - 12);
  const row = (c.height - 16) / lines.length; g.fillStyle = INK.line; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `600 ${Math.round(row * 0.66)}px "Yu Gothic UI","Meiryo",sans-serif`; lines.forEach((l, i) => g.fillText(l, c.width / 2, 8 + row * (i + 0.53), c.width - 34));
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const o = new THREE.Group(), face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.95 })); face.receiveShadow = true; o.add(mesh(box(w, h, 0.04, INK.cream, { y: -h / 2, z: -0.025 })), face); return o;
}
const ring = (rx, rz, seed, n = 22) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, k = 0.92 + draw(seed, 'shore', i) * 0.16; return [Math.cos(a) * rx * k, Math.sin(a) * rz * k]; });
export function sea() {
  const g = new THREE.Group(), waves = []; g.add(mesh(box(26, 0.16, 16, '#3f7f9e')));
  for (let i = 0; i < 150; i++) waves.push(box(0.5 + draw(3, 'w', i) * 0.7, 0.03, 0.05, i % 3 ? '#8fc4d4' : '#d9eef0', { x: (draw(3, 'x', i) - 0.5) * 25, y: SEA - 0.02, z: (draw(3, 'z', i) - 0.5) * 15.2 }));
  const top = mesh(box(25.8, SEA - 0.16, 15.8, '#ffffff', { y: 0.16 }), materials().water, { cast: false }); g.add(top, mesh(join(waves), undefined, { cast: false }));
  g.add(mesh(join(box(26.4, 0.62, 0.24, INK.wood, { z: 8.05 }), box(26.4, 0.62, 0.24, INK.wood, { z: -8.05 }), box(0.24, 0.62, 16.2, INK.wood, { x: 13.1 }), box(0.24, 0.62, 16.2, INK.wood, { x: -13.1 })))); return g;
}
export function island(i, name) {
  const g = new THREE.Group(), { x, z } = SPOT[i], h = HARBOR[i], parts = [slab(ring(2.35, 1.95, i), 0.42, INK.sand, { y: 0.14 }), slab(ring(1.95, 1.55, i + 20), 0.22, INK.grass, { y: GROUND - 0.22 })];
  const len = 1.5, ang = Math.atan2(-h.uz, h.ux); for (let k = 0; k < 6; k++) parts.push(box(0.2, 0.08, 0.72, k % 2 ? INK.wood : INK.woodPale, { x: h.ux * (1.45 + k * 0.23), y: 0.6, z: h.uz * (1.3 + k * 0.2), ry: ang }));
  parts.push(cyl(0.06, 0.75, INK.woodDark, { x: h.ux * (1.4 + len * 0.8) - h.uz * 0.36, y: 0.1, z: h.uz * (1.25 + len * 0.7) + h.ux * 0.36 }), cyl(0.06, 0.75, INK.woodDark, { x: h.ux * (1.4 + len * 0.8) + h.uz * 0.36, y: 0.1, z: h.uz * (1.25 + len * 0.7) - h.ux * 0.36 }));
  for (let k = 0; k < 5; k++) { const a = Math.PI * (1.12 + k * 0.19), s = 0.7 + draw(i, 'tree', k) * 0.5; parts.push(cyl(0.05, 0.26 * s, INK.woodDark, { x: Math.cos(a) * 1.6, y: GROUND, z: Math.sin(a) * 1.2 }), cone(0.26 * s, 0.62 * s, k % 2 ? INK.leaf : INK.moss, { x: Math.cos(a) * 1.6, y: GROUND + 0.18 * s, z: Math.sin(a) * 1.2 })); }
  parts.push(cyl(0.72, 0.16, '#a8a196', { y: GROUND, z: -0.35 }, 0.68, 18), cyl(0.04, 1.15, INK.woodDark, { x: -1.55, y: GROUND, z: 0.1 }), box(0.62, 0.4, 0.03, HUE[i], { x: -1.23, y: GROUND + 0.7, z: 0.1 }));
  g.add(mesh(join(parts))); g.position.set(x, 0, z);
  if (name) { const c = plate([name], Math.min(4.4, 0.6 * [...name].length + 0.6), 0.74); c.position.set(0, 0.86, 2.02); c.rotation.x = -0.5; g.add(c); }
  return g;
}
export const level = () => join(cyl(0.5, LV - 0.05, '#ffffff', {}, 0.48, 18), cyl(0.55, 0.05, '#ffffff', { y: LV - 0.05 }, 0.55, 18));
export function lampTop(i) { const g = new THREE.Group(); g.add(mesh(join(cyl(0.6, 0.07, INK.woodDark, {}, 0.6, 18), cone(0.5, 0.38, HUE[i], { y: 0.5 }, 14), ball(0.07, INK.brass, { y: 0.9 })))); g.add(mesh(cyl(0.27, 0.42, '#ffffff', { y: 0.07 }, 0.27, 12), materials().lamp, { cast: false })); return g; }
/** 堤: 左から右へ 4 段ずつ積む。1 本目の旗 = 秋までに要る数・右はしの旗 = 冬までに要る数。余りは上に積む */
export const PER = 4; const LEFT = -11.6, WIDE = 23.2, ZD = -6.55;
export const dikeStep = (need) => WIDE / Math.ceil(need / PER);
export function dikeAt(j, need) { const w = dikeStep(need), over = j >= need, k = over ? j - need : j, col = over ? k % Math.ceil(need / PER) : Math.floor(k / PER), row = over ? PER + Math.floor(k / Math.ceil(need / PER)) : k % PER; return { x: LEFT + (col + 0.5) * w, y: 0.62 + row * 0.34, z: ZD }; }
export const flagX = (n, need) => LEFT + Math.ceil(n / PER) * dikeStep(need);
export function dikeBase(marks, need) {
  const g = new THREE.Group(), parts = [box(WIDE + 0.5, 0.5, 1.1, '#b5ab98', { y: 0.12, z: ZD })]; for (let i = 0; i < 40; i++) parts.push(ball(0.2 + draw(5, 's', i) * 0.16, '#a39a8a', { x: LEFT + (i + 0.5) * (WIDE / 40), y: 0.3, z: ZD - 0.72 + draw(5, 'q', i) * 0.2 }));
  g.add(mesh(join(parts))); marks.forEach(({ n, text }) => { const x = flagX(n, need); g.add(mesh(join(cyl(0.06, 3.1, INK.woodDark, { x, y: 0.4, z: ZD + 0.1 })))); const c = plate([text], 2.5, 0.74); c.position.set(x + (x > 9 ? -1.3 : 1.3), 3.15, ZD + 0.16); c.rotation.x = -0.35; g.add(c); }); return g;
}
export const pools = {
  brick: (need) => many(box(dikeStep(need) * 0.92, 0.31, 0.72, '#ffffff'), 360, undefined, { tint: true }), level: () => many(level(), 6 * 16, undefined, { tint: true }), good: () => many(box(0.23, 0.22, 0.23, '#ffffff'), 6 * 3 * 30, undefined, { tint: true }), hop: () => many(box(0.25, 0.24, 0.25, '#ffffff'), 18 * 6, undefined, { tint: true }),
  hull: () => many(join(box(1.05, 0.22, 0.52, INK.woodPale), slab([[0.52, -0.26], [0.95, 0], [0.52, 0.26]], 0.22, INK.woodPale), box(1.1, 0.06, 0.6, INK.wood, { y: 0.2 }), cyl(0.035, 1.25, INK.woodDark, { x: 0.12, y: 0.2 })), 18), sail: () => many(box(0.98, 0.74, 0.04, '#ffffff'), 18, undefined, { tint: true }), dot: () => many(cyl(0.085, 0.04, '#ffffff', { rx: Math.PI / 2 }, 0.085, 14), 18 * 10, undefined, { tint: true }),
  crate: () => many(join(box(0.5, 0.05, 0.44, '#8d6b47'), box(0.5, 0.34, 0.05, '#c79f6c', { z: 0.2 }), box(0.5, 0.34, 0.05, '#c79f6c', { z: -0.2 }), box(0.05, 0.34, 0.44, '#b98f5c', { x: 0.23 }), box(0.05, 0.34, 0.44, '#b98f5c', { x: -0.23 })), 18 + 6 * 16), lid: () => many(box(0.54, 0.06, 0.48, '#d8b484'), 18), band: () => many(box(0.54, 0.1, 0.48, '#ffffff'), 18 + 6 * 16 * 2, undefined, { tint: true }),
  frame: () => many(join(...[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => cyl(0.022, 0.36, '#7b756d', { x: a * 0.22, z: b * 0.19 })), ...[0, 0.34].flatMap((y) => [box(0.46, 0.03, 0.03, '#7b756d', { y, z: 0.19 }), box(0.46, 0.03, 0.03, '#7b756d', { y, z: -0.19 }), box(0.03, 0.03, 0.4, '#7b756d', { y, x: 0.22 }), box(0.03, 0.03, 0.4, '#7b756d', { y, x: -0.22 })])), 6 * 16),
  bird: () => many(join(slab([[0.42, 0], [-0.1, 0.1], [-0.4, 0], [-0.1, -0.1]], 0.06, '#ffffff'), slab([[0.12, 0.04], [-0.18, 0.56], [-0.2, 0.04]], 0.03, '#ffffff', { y: 0.04, rx: -0.45 }), slab([[0.12, -0.04], [-0.2, -0.04], [-0.18, -0.56]], 0.03, '#ffffff', { y: 0.04, rx: 0.45 })), 18, undefined, { tint: true }),
  wave: () => many(join(...['#3f7f9e', '#6fb0c6', '#eef6f4'].map((c, k) => slab([[-0.62, 0], [0.62, 0], [0.56, -0.55], [0.26, -0.98], [-0.12, -1.1], [-0.42, -0.88], [-0.16, -0.8], [-0.18, -0.55], [-0.5, -0.32]].map(([a, b]) => [a * (1 - k * 0.12), b * (1 - k * 0.16)]), 0.16, c, { rx: Math.PI / 2, z: k * 0.15 }))), 24), cloud: () => haze(join(ball(0.9, '#7d8590', {}, 2), ball(0.65, '#7d8590', { x: 0.8, y: -0.1 }, 2), ball(0.6, '#8b929c', { x: -0.8, y: -0.1 }, 2)), 9),
};
/** 手紙の文を大きく見せる紙。1 行 20 字・4 行まで。紙の高さは行の数で決まる */
export function strip(title, text, hue) {
  const W = 11.4, probe = document.createElement('canvas').getContext('2d'); probe.font = '600 74px "Yu Gothic UI","Meiryo",sans-serif'; const rows = Math.min(4, Math.ceil(probe.measureText(text).width / 1500)), hp = 135 + rows * 96, H = hp / 150, c = document.createElement('canvas'); c.width = 1710; c.height = hp; const g = c.getContext('2d'); g.fillStyle = INK.white; g.fillRect(0, 0, 1710, hp); g.fillStyle = hue; g.fillRect(0, 0, 26, hp);
  g.fillStyle = INK.line; g.textBaseline = 'middle'; g.font = '700 58px "Yu Gothic UI","Meiryo",sans-serif'; g.fillText(title, 70, 62, 1590); g.font = '600 74px "Yu Gothic UI","Meiryo",sans-serif'; const all = [...text], lines = []; let row = ''; for (const ch of all) { if (g.measureText(row + ch).width > 1580) { lines.push(row); row = ''; } row += ch; } if (row) lines.push(row);
  lines.slice(0, 4).forEach((l, i) => g.fillText(i === 3 && lines.length > 4 ? `${[...l].slice(0, -1).join('')}…` : l, 70, 165 + i * 96)); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const o = new THREE.Group(), face = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ map, roughness: 0.95 })); o.add(mesh(box(W, H, 0.05, INK.cream, { y: -H / 2, z: -0.03 })), face); return o;
}
/** 箱が開く所の大きな字。right が無い時は左だけ */
export function banner(head, left, right, hue) {
  const W = 7.9, H = 1.72, c = document.createElement('canvas'); c.width = 1580; c.height = 344; const g = c.getContext('2d'), F = '"Yu Gothic UI","Meiryo",sans-serif'; g.fillStyle = INK.white; g.fillRect(0, 0, 1580, 344); g.fillStyle = hue; g.fillRect(0, 0, 24, 344); g.textBaseline = 'middle';
  g.fillStyle = INK.line; g.font = `700 60px ${F}`; g.fillText(head, 64, 70, 1450); let size = 104; const all = `${left}  →  ${right || '届いた 0 こ'}`; do { size -= 4; g.font = `800 ${size}px ${F}`; } while (g.measureText(all).width > 1450 && size > 48);
  g.fillText(left, 64, 222); if (right) { g.fillStyle = '#b23a2c'; g.fillText(`→  ${right}`, 64 + g.measureText(`${left}  `).width, 222); }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const o = new THREE.Group(); o.add(mesh(box(W, H, 0.05, INK.cream, { y: -H / 2, z: -0.03 })), new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ map, roughness: 0.95 }))); return o;
}
