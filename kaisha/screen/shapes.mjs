// 通りの模型の形。大きさは机の上の単位。店の形は、正面が +z・まん中が原点
import * as THREE from 'three'; import { INK as C, ball, box, cone, cyl, join, mesh } from '../../kit/screen/paper.mjs';
export const WALL = ['#e9d3b0', '#d9e0d2', '#f0dcc0', '#ecd0bd', '#dcd6cb', '#d3dfe6'], CLOTH = ['#c4553f', '#4f8a5b', '#dd9a33', '#c983a8', '#8a7fae', '#3f7fa8'];
export const FULL = 2.6, DEEP = 2;
/** 店の体。h = 高さ。手前の列は低くして、道の行列を見せる */
export const body = (i, h) => join(box(FULL, h, DEEP, WALL[i]), box(FULL + 0.12, 0.08, DEEP + 0.12, C.woodDark, { y: h }), box(FULL - 0.1, 0.03, DEEP - 0.1, CLOTH[i], { y: h + 0.07 }), Array.from({ length: 6 }, (_, k) => box(FULL - 0.1, 0.045, 0.03, C.cream, { y: h + 0.07, z: -0.83 + k * 0.332 })),
  box(FULL + 0.06, 0.12, DEEP + 0.06, C.wood), box(0.5, 0.72, 0.05, C.woodDark, { x: 0.85, y: 0.1, z: DEEP / 2 }), box(0.4, 0.3, 0.02, '#bcdce6', { x: 0.85, y: 0.46, z: DEEP / 2 + 0.03 }),
  box(1.45, 0.46, 0.05, C.wood, { x: -0.4, y: 0.24, z: DEEP / 2 }), box(1.33, 0.36, 0.02, '#ffe2a6', { x: -0.4, y: 0.29, z: DEEP / 2 + 0.03 }), box(1.45, 0.05, 0.28, C.woodPale, { x: -0.4, y: 0.2, z: DEEP / 2 + 0.14 }),
  box(0.4, 0.56, 0.04, C.woodDark, { x: 0.7, y: 0.1, z: -DEEP / 2 }), box(0.55, 0.32, 0.03, '#bcdce6', { x: -0.5, y: 0.36, z: -DEEP / 2 }), box(0.65, 0.05, 0.06, C.woodPale, { x: -0.5, y: 0.31, z: -DEEP / 2 }));
export const awning = (i, h) => join(Array.from({ length: 10 }, (_, k) => box(FULL / 10, 0.035, 0.58, k % 2 ? C.white : CLOTH[i], { x: (k - 4.5) * FULL / 10, y: h - 0.2, z: DEEP / 2 + 0.24, rx: 0.42 })));
export const boards = (h) => join(Array.from({ length: 5 }, (_, k) => box(FULL * 0.96, 0.13, 0.05, k % 2 ? '#a58460' : '#94744f', { y: 0.1 + k * (h - 0.35) / 5, z: DEEP / 2 + 0.07, rz: (k % 2 ? 1 : -1) * 0.03 })), [-1, 1].map((s) => box(0.12, h - 0.2, 0.05, '#7f6345', { x: s * 0.9, y: 0.05, z: DEEP / 2 + 0.11 })));
export const chimney = () => join(box(0.26, 0.52, 0.26, C.brick), box(0.34, 0.07, 0.34, C.woodDark, { y: 0.5 }));
export const bread = () => join(ball(0.075, '#c98842', { y: 0.05 }), ball(0.066, '#d99c55', { x: 0.075, y: 0.05 }), ball(0.05, '#e6b26c', { x: 0.03, y: 0.09 }));
export const cake = () => join(cyl(0.1, 0.02, C.white), cyl(0.075, 0.09, '#f3c6c6', { y: 0.02 }), ball(0.03, C.red, { y: 0.13 }));
export const flag = () => join(cyl(0.012, 0.42, C.woodDark), box(0.2, 0.13, 0.012, C.gold, { x: 0.11, y: 0.27 }));
export const folk = (coat) => join(cyl(0.085, 0.27, coat, {}, 0.05, 9), ball(0.072, '#e8bf98', { y: 0.325 }), ball(0.05, '#5a4335', { y: 0.37, z: -0.012 }));
export const baker = () => join(cyl(0.085, 0.27, C.white, {}, 0.055, 9), ball(0.072, '#e8bf98', { y: 0.325 }), cyl(0.06, 0.09, C.white, { y: 0.37 }, 0.075, 10));
export const bag = () => join(box(0.12, 0.15, 0.08, '#c79a63'), ball(0.035, '#d99c55', { y: 0.17 }));
export const crate = (i) => join(box(0.86, 0.05, 0.8, C.wood), [-1, 1].map((s) => [box(0.05, 0.3, 0.8, CLOTH[i], { x: s * 0.41 }), box(0.86, 0.3, 0.05, CLOTH[i], { z: s * 0.38 })]));
export const tray = (i) => join(box(0.86, 0.05, 1.7, C.wood), [-1, 1].map((s) => [box(0.05, 0.13, 1.7, CLOTH[i], { x: s * 0.41 }), box(0.86, 0.13, 0.05, CLOTH[i], { z: s * 0.83 })]), box(0.86, 0.13, 0.05, CLOTH[i], { z: 0.3 }));
/** 店の土地。屋根の色をうすくした地面で、隣の店の箱と分ける */
export const lot = (i) => box(5.86, 0.014, 3.3, '#' + new THREE.Color(CLOTH[i]).lerp(new THREE.Color('#e3dfc0'), 0.62).getHexString());
/** 字の札。同じ板で字だけ替わる物は、字ごとに 1 枚作って見せ分ける。put(o) で置き、show(字, 大きさ, 地の色) */
export function signs(parent, h, put) { const made = new Map(); return (text, k = 1, bg = C.white, flip = 1) => { for (const o of made.values()) o.visible = false; if (!text || k < 0.02) return; let o = made.get(text); if (!o) { o = sign(text, h, bg); put(o); parent.add(o); made.set(text, o); } o.visible = true; o.scale.set(k, k * Math.max(0.02, flip), k); }; }
function sign(text, h, bg) { const wide = [...text].reduce((n, c) => n + (c.charCodeAt(0) < 256 ? 0.56 : 1), 0), w = Math.min(3, wide * h * 0.7 + 0.24), c = document.createElement('canvas'); c.height = 160; c.width = Math.round(160 * w / h); const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = C.wood; g.lineWidth = 7; g.strokeRect(7, 7, c.width - 14, c.height - 14);
  g.fillStyle = C.line; g.font = '700 112px "Yu Gothic UI", "Meiryo", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, c.width / 2, 86, c.width - 30); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const o = new THREE.Group(), face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.95 })); face.receiveShadow = true; o.add(mesh(box(w, h, 0.04, C.cream, { y: -h / 2, z: -0.025 })), face); return o; }
export const coin = () => join(cyl(0.17, 0.055, C.brass, {}, 0.17, 20), cyl(0.11, 0.008, C.gold, { y: 0.055 }, 0.11, 16));
export const bill = () => join(box(0.72, 0.03, 0.42, C.white), box(0.5, 0.004, 0.03, C.line, { y: 0.03, z: -0.09 }), box(0.12, 0.006, 0.12, C.red, { x: 0.22, y: 0.03, z: 0.08 }));
export const lamp = () => join(cyl(0.035, 1.05, C.line), ball(0.1, '#ffe9b0', { y: 1.12 }), cone(0.13, 0.09, C.line, { y: 1.18 }));
export const planter = () => join(box(0.62, 0.17, 0.26, C.wood), [-0.18, 0, 0.18].map((x, k) => [ball(0.1, k % 2 ? C.leaf : C.moss, { x, y: 0.22 }), ball(0.035, k % 2 ? C.red : C.gold, { x: x + 0.03, y: 0.31, z: 0.05 })]));
export const roadGeo = (w) => join(box(w, 0.04, 2.7, '#cdb99a'), Array.from({ length: Math.round(w / 0.62) }, (_, i) => Array.from({ length: 4 }, (_, j) => box(0.55, 0.012, 0.58, (i * 3 + j) % 5 ? '#d8c6a8' : '#c4ae8c', { x: -w / 2 + 0.31 + i * 0.62, y: 0.04, z: (j - 1.5) * 0.65 }))), [-1, 1].map((s) => box(w, 0.075, 0.55, C.cream, { z: s * 1.62 })));
export const tree = (x, z, s = 1) => join(cyl(0.035 * s, 0.22 * s, C.woodDark, { x, z }), ball(0.2 * s, C.leaf, { x, z, y: 0.36 * s }), ball(0.14 * s, C.moss, { x: x + 0.09 * s, z: z + 0.05 * s, y: 0.5 * s }));
