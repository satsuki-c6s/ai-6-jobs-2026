// 教室の部品。黒板・答案の壁・生徒のロボット・先生の人形・字の札 (どれもコードで作る。絵や写真は使わない)
import * as THREE from 'three';
import { INK, ball, box, cone, cyl, join, materials, mesh } from '../../kit/screen/paper.mjs';
const FONT = '"Yu Gothic UI","Meiryo",sans-serif', CHALK = '#f5f2e4', GREEN = '#3d5c4b';
const sheet = (w, h, S, paint) => { const c = document.createElement('canvas'); c.width = Math.round(w * S); c.height = Math.round(h * S); paint(c.getContext('2d'), c.width, c.height); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.96 })); m.receiveShadow = true; return m; };
/** 字を幅で折る (改行はそのまま) */
const wrap = (g, text, width) => text.split('\n').flatMap((line) => { const out = ['']; for (const ch of line) { if (g.measureText(out.at(-1) + ch).width > width && !'、。」)）・ー'.includes(ch)) out.push(ch); else out[out.length - 1] += ch; } return out; });
/** 黒板では、飾りの記号 (**・行の「---」・空の行) だけを外す。言葉と数は 1 字も変えない */
const bare = (text) => text.replace(/\*+/g, '').replace(/^\s*-{3,}\s*$/gm, '').replace(/\n\s*\n+/g, '\n').trim();
export const BOARD = { w: 7.7, h: 5.2 };
/** 黒板の 1 冊。上に「教科書 2 冊目 (324 字)」、下のすみに先生の一言 */
export function page(k, text, say) {
  return sheet(BOARD.w, BOARD.h, 200, (g, W, H) => { g.fillStyle = GREEN; g.fillRect(0, 0, W, H); g.globalAlpha = 0.05; g.fillStyle = '#fff'; for (let i = 0; i < 9; i++) g.fillRect(0, 60 + i * 113, W, 22); g.globalAlpha = 1; g.textBaseline = 'middle';
    g.fillStyle = '#f0cf7c'; g.font = `800 66px ${FONT}`; g.fillText(text ? `教科書 ${k} 冊目 (${[...text].length} 字)` : '教科書なし', 54, 68); g.fillRect(54, 112, W - 108, 4); g.fillStyle = CHALK;
    if (!text) { g.font = `600 60px ${FONT}`; g.textAlign = 'center'; g.fillText(k ? '(何も教わっていない)' : '(まだ何も教わっていない)', W / 2, H / 2); return; }
    g.font = `600 55px ${FONT}`; const rows = say ? 11 : 12, l = wrap(g, bare(text), W - 112); l.slice(0, rows).forEach((x, i) => g.fillText(i === rows - 1 && l.length > rows ? `${[...x].slice(0, -1).join('')}…` : x, 56, 162 + i * 69));
    if (say) { g.fillStyle = '#f0cf7c'; g.font = `600 48px ${FONT}`; g.fillText(`先生の一言「${bare(say)}」`, 54, H - 48, W - 330); } });
}
export const easel = (w, h, color) => mesh(join(box(w + 0.44, h + 0.44, 0.16, color, { y: -h / 2 - 0.22, z: -0.12 }), box(w + 0.8, 0.14, 0.5, INK.woodDark, { y: -h / 2 - 0.38, z: 0.06 }), box(0.22, h * 0.62, 0.2, INK.woodDark, { x: -w * 0.34, y: -h / 2 - 0.9, z: -0.3 }), box(0.22, h * 0.62, 0.2, INK.woodDark, { x: w * 0.34, y: -h / 2 - 0.9, z: -0.3 })));
export const ring = () => mesh(new THREE.TorusGeometry(0.15, 0.042, 8, 22).toNonIndexed());
export const crossGeo = () => join(box(0.36, 0.075, 0.05, INK.red, { y: -0.0375, rz: 0 }).rotateZ(0.785), box(0.36, 0.075, 0.05, INK.red, { y: -0.0375 }).rotateZ(-0.785));
export const ringGeo = () => { const g = new THREE.TorusGeometry(0.15, 0.042, 8, 22).toNonIndexed(), n = g.attributes.position.count, c = new THREE.Color(INK.green), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
/** 生徒 = 小さな木のロボット。head と arm は動かせる */
export function robot() {
  const g = new THREE.Group(), head = new THREE.Group(), arm = new THREE.Group(), pen = new THREE.Group();
  g.add(mesh(join(box(1.25, 1.15, 0.95, INK.sage, { y: 0.95 }), box(0.7, 0.42, 0.06, INK.cream, { y: 1.35, z: 0.49 }), cyl(0.06, 0.05, INK.red, { x: -0.18, y: 1.5, z: 0.52, rx: Math.PI / 2 }), cyl(0.06, 0.05, INK.gold, { x: 0.1, y: 1.5, z: 0.52, rx: Math.PI / 2 }), cyl(0.2, 0.22, INK.woodDark, { y: 2.08 }), cyl(0.2, 0.95, INK.navy, { x: -0.36 }), cyl(0.2, 0.95, INK.navy, { x: 0.36 }))));
  head.add(mesh(join(box(1.5, 1.12, 1.12, INK.woodPale), box(1.2, 0.72, 0.05, INK.white, { y: 0.2, z: 0.57 }), ball(0.13, INK.line, { x: -0.3, y: 0.62, z: 0.6 }, 2), ball(0.13, INK.line, { x: 0.3, y: 0.62, z: 0.6 }, 2), box(0.34, 0.06, 0.05, INK.line, { y: 0.32, z: 0.6 }), cyl(0.05, 0.42, INK.woodDark, { y: 1.12 }), cyl(0.18, 0.26, INK.ochre, { x: -0.86, y: 0.56, rz: Math.PI / 2 }), cyl(0.18, 0.26, INK.ochre, { x: 0.6, y: 0.56, rz: Math.PI / 2 }))), mesh(ball(0.17, INK.red, { y: 1.62 }, 2))); head.position.y = 2.26; g.add(head);
  const limb = () => mesh(join(ball(0.2, INK.navy, {}, 2), cyl(0.12, 0.98, INK.navy, { y: -0.98 }), ball(0.18, INK.cream, { y: -1.02 }, 2))); arm.add(limb()); arm.position.set(-0.78, 1.95, 0.1); pen.add(limb(), mesh(join(cyl(0.05, 0.6, INK.gold, { y: -1.35, z: 0.1 }), cone(0.05, 0.12, INK.line, { y: -1.47, z: 0.1, rx: 0 })))); pen.position.set(0.78, 1.95, 0.1); g.add(arm, pen); return { g, head, arm, pen };
}
export const desk = () => mesh(join(box(3.5, 0.16, 1.5, INK.wood, { y: 1.42 }), box(0.18, 1.42, 0.18, INK.woodDark, { x: -1.55, z: -0.55 }), box(0.18, 1.42, 0.18, INK.woodDark, { x: 1.55, z: -0.55 }), box(0.18, 1.42, 0.18, INK.woodDark, { x: -1.55, z: 0.55 }), box(0.18, 1.42, 0.18, INK.woodDark, { x: 1.55, z: 0.55 }), box(1.1, 0.03, 0.8, INK.white, { x: 0.45, y: 1.585, z: 0.12, ry: 0.1 })));
/** 先生 = 本を持った人形。stick は指し棒 */
export function teacher() { const g = new THREE.Group(), stick = new THREE.Group(); g.add(mesh(join(cone(0.72, 1.9, INK.plum, {}, 18), ball(0.44, INK.woodPale, { y: 2.02 }, 3), cyl(0.5, 0.1, INK.line, { y: 2.34 }), box(0.78, 0.07, 0.78, INK.line, { y: 2.46, ry: 0.4 }), ball(0.05, INK.line, { x: -0.13, y: 2.06, z: 0.42 }, 1), ball(0.05, INK.line, { x: 0.13, y: 2.06, z: 0.42 }, 1)))); stick.add(mesh(join(cyl(0.05, 1.7, INK.woodDark), ball(0.09, INK.red, { y: 1.72 }, 1)))); stick.position.set(0.42, 1.25, 0.2); g.add(stick); return { g, stick }; }
export const book = (color) => mesh(join(box(1.5, 0.3, 1.1, color), box(1.42, 0.2, 1.04, INK.white, { x: 0.06, y: 0.05 }), box(0.62, 0.02, 0.4, INK.cream, { y: 0.3 })));
/** 寄った時の大きな札: お客さんの頼み・生徒の答え・正しい料金 */
export function bigCard({ q, said, right, ok }) {
  const W = 7.6, H = 2.5, o = new THREE.Group(); o.add(mesh(box(W, H, 0.05, INK.cream, { y: -H / 2, z: -0.03 })), sheet(W, H, 200, (g, w, h) => { const col = ok ? INK.green : INK.red; g.fillStyle = INK.white; g.fillRect(0, 0, w, h); g.fillStyle = col; g.fillRect(0, 0, 26, h); g.textBaseline = 'middle'; g.fillStyle = INK.line; g.font = `600 62px ${FONT}`; g.fillText(`お客さん「${q}」`, 72, 84, w - 130);
    g.font = `800 104px ${FONT}`; g.fillText('生徒', 72, 238); g.fillStyle = col; g.fillText(said, 320, 238, 780); g.lineWidth = 20; g.strokeStyle = col; g.beginPath(); if (ok) g.arc(1330, 238, 62, 0, 7); else { g.moveTo(1275, 183); g.lineTo(1385, 293); g.moveTo(1385, 183); g.lineTo(1275, 293); } g.stroke(); g.fillStyle = INK.line; g.font = `600 70px ${FONT}`; g.fillText(`正しい料金  ${right}`, 72, 400); })); return o;
}
