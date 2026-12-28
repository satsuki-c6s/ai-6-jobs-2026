// 紙・木・布・真ちゅうの材料と、小さな形をつないで 1 つの形にまとめる道具。絵や写真の素材は使わない (全部コード)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { draw } from '../rng.mjs';

/** 7 つの模型でそろえる色。どれも紙・木・布の色で、点滅や蛍光は使わない */
export const INK = { paper: '#f4ecdc', cream: '#e6dcc9', white: '#fbf8f0', line: '#4a4038', wood: '#b8997a', woodDark: '#7d6048', woodPale: '#d6c3a8', grass: '#a9bf7c', moss: '#7f9e5b', leaf: '#6d9150', earth: '#c8ad82', sand: '#ddc9a0',
  road: '#8f8a83', roadPatch: '#4e4a46', water: '#5fa3bd', deep: '#3f7f9e', brick: '#b86d55', ochre: '#cfa45a', plum: '#8a6679', navy: '#4c6585', sage: '#8ca389', rose: '#cc9486', red: '#c04a38', green: '#4f8f55', gold: '#e6bd62', smoke: '#8b8580', cotton: '#f1efe9', brass: '#dcb869' };

export const noise = (size, paint) => { const c = document.createElement('canvas'); c.width = c.height = size; paint(c.getContext('2d'), size); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
const grain = () => noise(256, (g, n) => { const d = g.createImageData(n, n); for (let i = 0; i < n * n; i++) { const v = 226 + Math.floor(draw(7, 'grain', i) * 30); d.data.set([v, v, v - 2, 255], i * 4); } g.putImageData(d, 0, 0); });
export const woodTexture = (base, dark, planks, seed = 1) => { const t = noise(2048, (g, n) => {
  const h = n / planks; for (let p = 0; p < planks; p++) { const c = new THREE.Color(base).lerp(new THREE.Color(dark), draw(seed, 'plank', p) * 0.28); g.fillStyle = `#${c.getHexString()}`; g.fillRect(0, p * h, n, h);
    for (let i = 0; i < 90; i++) { const y = p * h + draw(seed, 'gy', p, i) * h, w = 0.6 + draw(seed, 'gw', p, i) * 2.2, a = 0.04 + draw(seed, 'ga', p, i) * 0.1, k = 4 + draw(seed, 'gk', p, i) * 14; g.strokeStyle = `rgba(92,58,26,${a})`; g.lineWidth = w; g.beginPath(); for (let x = 0; x <= n; x += 32) g.lineTo(x, y + Math.sin((x / n) * Math.PI * 2 * (1 + (i % 3)) + i) * k * 0.4); g.stroke(); }
    g.fillStyle = 'rgba(70,42,18,.35)'; g.fillRect(0, p * h, n, 3); } }); t.colorSpace = THREE.SRGBColorSpace; return t; };

let shared;
/** 全部の模型で使い回す材料 */
export function materials() {
  if (shared) return shared;
  const map = grain(), std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, map, bumpMap: map, bumpScale: 1.6, roughness: 0.94, metalness: 0, ...o });
  shared = {
    paper: std({}), cloth: std({ roughness: 1, side: THREE.DoubleSide }), brass: std({ roughness: 0.38, metalness: 0.55, map: null, bumpMap: null, envMapIntensity: 2.4 }), cotton: std({ roughness: 1, emissive: '#2c2a28' }),
    smoke: softEdge(std({ roughness: 1, map: null, bumpMap: null, transparent: true, depthWrite: false })),
    water: new THREE.MeshPhysicalMaterial({ color: INK.water, roughness: 0.12, metalness: 0, transparent: true, opacity: 0.82, clearcoat: 1, clearcoatRoughness: 0.1 }),
    lamp: new THREE.MeshStandardMaterial({ color: '#ffe2a8', emissive: '#ffc55a', emissiveIntensity: 1.4 }),
  };
  return shared;
}

const paint = (geo, color) => { const g = geo.index ? geo.toNonIndexed() : geo, c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k); return g; };
const put = (g, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0 } = {}) => { if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); return g.translate(x, y, z); };
/** 部品。y は底の高さ (上へ伸びる)。返り値を join() に並べて渡す */
export const box = (w, h, d, color, at = {}) => paint(put(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), at), color);
export const cyl = (r, h, color, at = {}, top = r, sides = 14) => paint(put(new THREE.CylinderGeometry(top, r, h, sides).translate(0, h / 2, 0), at), color);
export const cone = (r, h, color, at = {}, sides = 9) => cyl(r, h, color, at, 0.001, sides);
export const ball = (r, color, at = {}, detail = 1) => paint(put(new THREE.IcosahedronGeometry(r, detail), at), color);
export const roof = (w, h, d, color, at = {}) => { const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]); return paint(put(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), at), color); };
export const slab = (points, h, color, at = {}) => paint(put(new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2), at), color);
export const join = (...parts) => { const g = mergeGeometries(parts.flat(3)); g.computeBoundingSphere(); return g; };
export function mesh(geo, mat = materials().paper, { cast = true, receive = true } = {}) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = receive; return m; }
/** ふちほど薄くする (煙・雲・ほこり) */
function softEdge(mat) { mat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.a *= 0.86 * smoothstep(0.04, 0.8, abs(dot(normalize(normal), normalize(vViewPosition))));'); }; return mat; }
/** 煙をたくさん。影を落とさず、すき間の影とぼけの計算にも入れない (入れると、ふちに黒い線が出る) */
export function haze(geo, count) { const m = many(geo, count, materials().smoke, { cast: false }); m.mesh.receiveShadow = false; m.mesh.renderOrder = 2; m.mesh.isLine2 = true; return m; } // isLine2 の物は、GTAOPass が奥行きの絵から外す
/** 字の入った小さな紙の札 (字は大きい 1 枠で 28px より大きくなる寸法で使う) */
export function card(text, w = 1.25, h = 0.52) {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const g = c.getContext('2d'); g.fillStyle = INK.white; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = INK.wood; g.lineWidth = 10; g.strokeRect(12, 12, c.width - 24, c.height - 24);
  g.fillStyle = INK.line; g.font = `600 ${Math.round(c.height * 0.66)}px "Yu Gothic UI", "Meiryo", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, c.width / 2, c.height * 0.53, c.width - 50);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.95 })), back = mesh(box(w, h, 0.04, INK.cream, { y: -h / 2, z: -0.025 })), o = new THREE.Group(); face.receiveShadow = true; o.add(back, face); return o;
}
/** 同じ形をたくさん。place(i, x, y, z, ry, 大きさ) で置き、大きさ 0 で隠す */
export function many(geo, count, mat = materials().paper, { cast = true, tint = false } = {}) {
  const m = new THREE.InstancedMesh(geo, mat, count), o = new THREE.Object3D(); m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; if (tint) for (let i = 0; i < count; i++) m.setColorAt(i, new THREE.Color('#fff'));
  return { mesh: m, place(i, x, y, z, ry = 0, s = 1, sy = s) { o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.set(s || 1e-5, sy || 1e-5, s || 1e-5); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.instanceMatrix.needsUpdate = true; } };
}
/** 動きの形。どれも 0〜1 を受けて 0〜1 を返す (時刻だけで決まる) */
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, ease = (k) => { const x = clamp(k); return x * x * (3 - 2 * x); }, part = (t, a, b) => clamp((t - a) / (b - a)), pop = (k) => { const x = clamp(k); return x === 0 ? 0 : x === 1 ? 1 : 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2; };
export { draw };
