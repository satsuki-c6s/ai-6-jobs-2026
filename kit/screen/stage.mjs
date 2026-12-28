// 7 つの模型が乗る、同じ工房の同じ机。光・影・机の上の小物・描く道 (1 枠ずつ描いて、絵を返す)
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { INK, ball, box, cyl, cone, draw, join, materials, mesh, mix, noise, woodTexture } from './paper.mjs';

const TOP = 0.13; // 枠の上のこの割合は字の場所なので、模型を入れない
const FOV = 20;
export function createStage({ exposure = 1.0 } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = exposure;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 1, 300), slot = new THREE.Group();
  scene.background = new THREE.Color('#e8d8bd'); scene.add(slot);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.36;
  const key = new THREE.DirectionalLight('#fffaf2', 2.9), sky = new THREE.DirectionalLight('#a9c8ee', 0.75), fill = new THREE.HemisphereLight('#eef2f6', '#b59a78', 0.42), lamp = new THREE.PointLight('#ffdcae', 90, 60, 1.8);
  key.castShadow = true; key.shadow.mapSize.set(4096, 4096); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.025; key.shadow.radius = 3.5;
  const table = desk(); scene.add(key, key.target, sky, sky.target, fill, lamp, table);
  let composer = null, size = '', lens = null;
  const prepare = (w, h) => { if (size === `${w}x${h}`) return; size = `${w}x${h}`; composer?.dispose(); renderer.setPixelRatio(1); renderer.setSize(w, h, false);
    composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 8 }));
    const ao = steady(() => new GTAOPass(scene, camera, w, h)); ao.updateGtaoMaterial({ radius: 0.55, distanceExponent: 1.2, thickness: 1.2, scale: 1.1, samples: 16, distanceFallOff: 1, screenSpaceRadius: false }); ao.blendIntensity = 0.85;
    lens = lensPass(ao.depthTexture, w, h); composer.addPass(new RenderPass(scene, camera)); composer.addPass(ao); composer.addPass(lens); composer.addPass(new OutputPass()); };
  /** 左の窓からの日の光。day (0 = 朝 〜 1 = 夕方) で、向き・高さ・色がゆっくり変わる。右からは薄い青い光 */
  const light = ({ min, max }, day) => { const c = min.clone().add(max).multiplyScalar(0.5), r = max.clone().sub(min).length() / 2 + 0.6, s = key.shadow.camera, sun = sunAt(day);
    key.target.position.copy(c); key.position.copy(c).addScaledVector(sun.from, r + 24); key.color.copy(sun.color); key.intensity = sun.power; Object.assign(s, { left: -r, right: r, top: r, bottom: -r, near: 10, far: 2 * r + 40 }); s.updateProjectionMatrix();
    sky.target.position.copy(c); sky.position.copy(c).add(new THREE.Vector3(18, 13, 9)); lamp.position.set(max.x + 3, max.y + 9, min.z - 2); table.userData.sun(day, sun.color); };
  /** 模型を 1 枠に描く。view = { yaw, pitch, box:{min,max} } の box がちょうど入る距離を、枠の縦横比から決める */
  function render(root, bounds, view, w, h, scale = 1, { day = 0.35, blur = 1 } = {}) {
    prepare(Math.round(w * scale), Math.round(h * scale)); slot.clear(); slot.add(root); light(bounds, day);
    const zone = aim(camera, view, w / h), u = lens.uniforms; u.near.value = camera.near; u.far.value = camera.far; u.zone.value.set(zone.near, zone.far); u.power.value = blur * h * scale * 0.075; u.most.value = blur * h * scale * 0.011; composer.render(); return renderer.domElement;
  }
  return { render, scene, renderer };
}
/** three.js の中の乱数 (影の粒) も種から引き、同じ秒なら同じ絵にする */
function steady(make) { const was = Math.random; let n = 0; Math.random = () => draw(1, 'ao', n++); try { return make(); } finally { Math.random = was; } }
/** 窓の日の光。朝は少し奥から、昼は高く、夕方は手前から低く。机に当たる明るさは同じに保つ */
export function sunAt(day) {
  const d = Math.min(1, Math.max(0, day)), from = new THREE.Vector3(-0.95, 0.86 + 0.3 * Math.sin(Math.PI * d) - 0.2 * d, -0.12 + 0.72 * d).normalize();
  const color = new THREE.Color('#ffe9c4').lerp(new THREE.Color('#fff7ea'), Math.sin(Math.PI * Math.min(1, d * 1.25))).lerp(new THREE.Color('#ffd29a'), Math.max(0, d - 0.55) / 0.45 * 0.8);
  return { from, color, power: 2.25 / from.y };
}
/** レンズのぼけ。くっきり写る奥行きの外を、離れた分だけぼかす。くっきりした物の色は、ぼけた所へにじませない */
function lensPass(depth, w, h) {
  const pass = new ShaderPass(new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null }, tDepth: { value: depth }, near: { value: 1 }, far: { value: 100 }, zone: { value: new THREE.Vector2() }, power: { value: 0 }, most: { value: 0 }, px: { value: new THREE.Vector2(1 / w, 1 / h) } },
    vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 at; uniform sampler2D tDiffuse, tDepth; uniform float near, far, power, most; uniform vec2 zone, px;
      float deep(vec2 p) { float z = texture2D(tDepth, p).x * 2.0 - 1.0; return 2.0 * near * far / (far + near - z * (far - near)); }
      float soft(float z) { return min(most, power * max(max(zone.x - z, z - zone.y), 0.0) / z * 2.0); }
      void main() { float z = deep(at), own = soft(z); vec4 sum = texture2D(tDiffuse, at); float all = 1.0;
        for (int i = 1; i < 48; i++) { float r = sqrt(float(i) / 47.0) * most, a = float(i) * 2.39996; vec2 p = at + vec2(cos(a), sin(a)) * r * px; float zz = deep(p), s = soft(zz), k = smoothstep(r - 1.0, r + 1.0, zz > z ? min(s, own) : s); sum += texture2D(tDiffuse, p) * k; all += k; }
        gl_FragColor = sum / all; }` }));
  return pass;
}
/** box の 8 つの角が、上の字の場所を除いた枠に入る一番近い所へ、カメラを置く */
export function aim(camera, { yaw, pitch, box: { min, max }, pad = 0.96 }, aspect) {
  const f = new THREE.Vector3(-Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)), r = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize(), u = new THREE.Vector3().crossVectors(r, f);
  const c = min.clone().add(max).multiplyScalar(0.5), tv = Math.tan((FOV * Math.PI) / 360), limX = tv * aspect * pad, limY = tv * (1 - TOP) * pad, pts = [];
  for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) { const d = new THREE.Vector3(x, y, z).sub(c); pts.push([d.dot(r), d.dot(u), d.dot(f)]); }
  let ox = 0, oy = 0, dist = 0; // 見る所を少しずつずらして、左右と上下の余白をそろえる
  for (let i = 0; i < 24; i++) { dist = Math.max(...pts.map(([x, y, z]) => Math.max(Math.abs(x - ox) / limX, Math.abs(y - oy) / limY) - z));
    const xs = pts.map(([x, , z]) => (x - ox) / (dist + z)), ys = pts.map(([, y, z]) => (y - oy) / (dist + z)); ox += ((Math.max(...xs) + Math.min(...xs)) / 2) * dist * 0.7; oy += ((Math.max(...ys) + Math.min(...ys)) / 2) * dist * 0.7; }
  const at = c.addScaledVector(r, ox).addScaledVector(u, oy); camera.aspect = aspect; camera.near = Math.max(0.5, dist * 0.2); camera.far = dist * 6; camera.position.copy(at).addScaledVector(f, -dist); camera.up.set(0, 1, 0); camera.lookAt(at);
  camera.updateProjectionMatrix(); camera.projectionMatrix.elements[9] += TOP; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); camera.updateMatrixWorld();
  const z = pts.map(([, , d]) => dist + d), near = Math.min(...z), far = Math.max(...z); return { near: mix(near, far, 0.06), far: mix(near, far, 0.86) }; // ここにある物は、くっきり写る
}
/** 机 (濃い木)・窓からの光・ぼけた工房の奥と、模型のまわりの小物 (定規・鉛筆・紙・真ちゅうの重し)。模型は x ±13・z ±8 の中に置く */
const BACK = -10.5; // 机の奥の端。その向こうに工房が見える
function desk() {
  const g = new THREE.Group(), map = woodTexture('#85603f', '#523824', 7, 3); map.repeat.set(3, 1.2);
  const wood = new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.4, roughness: 0.46 }), top = new THREE.Mesh(new THREE.PlaneGeometry(150, 60).rotateX(-Math.PI / 2), wood), edge = mesh(box(150, 1.4, 0.5, '#6d4e36', { y: -2.01, z: BACK - 0.24 }));
  top.receiveShadow = true; top.position.set(0, -0.6, BACK + 30); const shine = sunlight(); g.add(top, edge, shine, workshop()); g.userData.sun = shine.userData.sun;
  const pencil = (c) => join(cyl(0.16, 5.4, c, { rz: Math.PI / 2, x: 2.7, y: 0.16 }, 0.16, 6), cone(0.16, 0.6, INK.woodPale, { rz: Math.PI / 2, x: 0, y: 0.16 }, 6), cyl(0.17, 0.4, INK.rose, { rz: Math.PI / 2, x: 3.1, y: 0.16 }, 0.17, 8));
  const sheet = join(box(7, 0.03, 5, INK.white), box(6.2, 0.01, 0.05, INK.navy, { y: 0.03, z: -1.6 }), box(6.2, 0.01, 0.05, INK.navy, { y: 0.03, z: -0.6 }), box(4.2, 0.01, 0.05, INK.navy, { y: 0.03, x: -1, z: 0.4 }));
  const ruler = join(box(9, 0.07, 0.9, INK.woodPale), Array.from({ length: 41 }, (_, i) => box(0.03, 0.01, i % 5 ? 0.2 : 0.4, INK.line, { x: -4 + i * 0.2, y: 0.07, z: -0.3 })));
  const weight = join(cyl(0.7, 0.8, INK.brass, {}, 0.6, 24), cyl(0.18, 0.3, INK.brass, { y: 0.8 }), ball(0.26, INK.brass, { y: 1.2 }, 2));
  const roll = (n, c, paper = INK.white) => join(cyl(0.42, n, paper, { rz: Math.PI / 2, x: n / 2, y: 0.42 }, 0.42, 20), cyl(0.3, 0.03, INK.stone ?? INK.line, { rz: Math.PI / 2, x: n / 2 + 0.01, y: 0.42 }, 0.3, 20), cyl(0.44, 0.36, c, { rz: Math.PI / 2, x: 0.18, y: 0.42 }, 0.44, 20));
  const pot = join(cyl(0.62, 1.5, '#7d5a44', {}, 0.7, 20), [[-0.2, 0.14, INK.rose, 2.5], [0.16, -0.12, INK.navy, 2.9], [0.02, 0.24, INK.ochre, 2.2], [0.26, 0.14, INK.woodPale, 2.7]].flatMap(([x, z, c, h]) => [cyl(0.07, h, INK.woodPale, { x, z, y: 0.2, rx: z * 0.5, rz: -x * 0.6 }, 0.07, 6), ball(0.13, c, { x: x * 1.9 + 0.02, z: z * 1.9, y: h + 0.2 }, 1)]));
  const jar = (c) => join(cyl(0.52, 0.72, c, {}, 0.52, 18), cyl(0.55, 0.2, INK.cream, { y: 0.72 }, 0.55, 18));
  for (const [geo, x, z, ry, mat] of [[roll(8, INK.navy), -9, -9.4, 0.05], [roll(6.6, INK.cream, '#6f93b8'), -8.2, -8.5, -0.06], [pot, 13.4, -8.4, 0], [jar(INK.rose), 10.9, -9.3, 0], [jar(INK.navy), 9.6, -9.0, 0], [jar(INK.ochre), 10.2, -8.0, 0], [pencil(INK.ochre), -15.5, 4, 1.2], [pencil(INK.navy), 14.6, 9.5, -0.5], [sheet, -16.5, -6, 0.25], [sheet, 17, -5, -0.2], [ruler, 2.6, -8.9, 0.04], [ruler, -4, 13.6, 3.2], [weight, -12.6, -8.6, 0, materials().brass], [weight, 14.4, 2.5, 0, materials().brass]]) { const m = mesh(geo, mat); m.position.set(x, -0.6, z); m.rotation.y = ry; g.add(m); }
  return g;
}
/** 窓の形の光。机の上だけに薄く落とす (模型の色は変えない) */
function sunlight() {
  const map = noise(512, (c) => { c.filter = 'blur(9px)'; c.fillStyle = 'rgba(255,236,200,.95)'; for (const x of [0, 1, 2]) for (const y of [0, 1]) c.fillRect(46 + x * 146, 60 + y * 204, 128, 186); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(17, 15).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending })), n = m.clone();
  const g = new THREE.Group(); g.add(m, n); g.userData.sun = (day, color) => { for (const [x, i, z] of [[-15.5, m, 4], [15.5, n, -2]]) { i.position.set(x + (day - 0.35) * 3, -0.585, z - (day - 0.35) * 5); i.rotation.y = 0.75 - 0.75 * day; } m.material.color.copy(color); m.material.opacity = 0.3; }; g.userData.sun(0.35, new THREE.Color('#ffffff')); return g;
}
/** 奥の棚と窓。はじめからぼかして描いた 1 枚の絵 (読める字は入れない) */
function workshop() {
  const map = noise(2048, (c, n) => { c.fillStyle = '#8a6a4c'; c.fillRect(0, 0, n, n); c.filter = 'blur(15px)'; const tone = ['#c9b48e', '#7f8f7a', '#b77f5e', '#6f7f94', '#d8c79f', '#9b7a5a', '#c8a45c', '#a5a49a'];
    for (let r = 0; r < 9; r++) { const y = 120 + r * 228; for (let i = 0; i < 26; i++) { const w = 34 + draw(41, r, i) * 44, h = 60 + draw(42, r, i) * 110; c.fillStyle = tone[Math.floor(draw(43, r, i) * 8)]; if (draw(44, r, i) > 0.16) c.fillRect(i * 80 + draw(45, r, i) * 20, y - h, w, h); } c.fillStyle = '#5a412c'; c.fillRect(0, y, n, 24); }
    for (const x of [330, 1320]) { const s = c.createLinearGradient(x, 0, x + 330, 0); s.addColorStop(0, '#fff1d2'); s.addColorStop(1, '#f6deb4'); c.fillStyle = s; c.fillRect(x, 0, 330, n); c.fillStyle = '#7a5b3e'; c.fillRect(x + 155, 0, 20, n); for (let y = 90; y < n; y += 300) c.fillRect(x, y, 330, 18); } });
  map.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(110, 66), new THREE.MeshBasicMaterial({ map })); m.position.set(0, -17, -36); return m;
}
/** 模型の台 (木の縁と真ちゅうの角)。上の面が y = 0 */
export function plinth(w, d) {
  const g = new THREE.Group(), e = 0.35, m = mesh(join(box(w + e * 2, 0.5, d + e * 2, INK.wood, { y: -0.6 }), box(w, 0.1, d, INK.cream, { y: -0.1 }), box(w + e * 2, 0.14, e, INK.woodPale, { y: -0.12, z: d / 2 + e / 2 }), box(w + e * 2, 0.14, e, INK.woodPale, { y: -0.12, z: -d / 2 - e / 2 }), box(e, 0.14, d, INK.woodPale, { y: -0.12, x: w / 2 + e / 2 }), box(e, 0.14, d, INK.woodPale, { y: -0.12, x: -w / 2 - e / 2 })));
  const pins = mesh(join([-1, 1].flatMap((x) => [-1, 1].map((z) => box(0.8, 0.2, 0.8, INK.brass, { x: x * (w / 2 + e - 0.38), y: -0.14, z: z * (d / 2 + e - 0.38) }))).concat([-1, 1].flatMap((x) => [-1, 1].map((z) => ball(0.09, INK.gold, { x: x * (w / 2 + e - 0.38), y: 0.08, z: z * (d / 2 + e - 0.38) }))))), materials().brass); g.add(m, pins); return g;
}
