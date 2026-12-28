// 探偵の模型。人形の屋敷・屋上に並ぶ 6 人・赤い糸 (いま疑う人)・部屋を回るランプ・最後の「本当に起きた事」
import * as THREE from 'three';
import { INK, box, ball, clamp, cyl, ease, join, many, materials, mesh, mix, part, pop, card, draw } from '../../kit/screen/paper.mjs';
import { plinth } from '../../kit/screen/stage.mjs';
import { boxOf } from '../../kit/screen/film.mjs';
import { CLOCK_ROOM, PEOPLE, SPOTS, TOOLS } from '../world/house.mjs';
import { HUE, RD, TERRACE, cake, clock, clockBox, container, house, lampOnString, pile, puppet, roomAt, tool } from './shapes.mjs';
import { SLOT, TOKENS, labelAt, makeScript, noteOf } from './script.mjs';
const V = (x, y, z) => new THREE.Vector3(x, y, z), home = (p) => V((p - 2.5) * 2.06, TERRACE + 0.04, 0.55), FLOOR = 0.16;
const spotIn = (p, r) => { const a = roomAt(r); return V(a.x + (p - 2.5) * 0.5, a.y + FLOOR, 0.62 + (p % 2) * 0.42); };
const hop = (a, b, k, high = 0.55) => { const e = ease(k), out = Math.sin(Math.PI * e); return V(mix(a.x, b.x, e), mix(a.y, b.y, e) + out * high, mix(a.z, b.z, e) + out * 1.25); };
const bump = (t, a, d, soft = 0.25) => ease((t - a) / soft) * ease((a + d - t) / soft);

export function makeModel(game, { side = false } = {}) {
  const sc = makeScript(game), { truth } = sc, root = new THREE.Group(), M = materials();
  root.add(plinth(15, 7.4)); const h = house(); root.add(h);
  const dolls = PEOPLE.map((_, p) => { const d = puppet(p); root.add(d); return d; });
  PEOPLE.forEach((name, p) => { const c = card(name, 1.72, 0.52); c.position.set(home(p).x, TERRACE - 0.33, RD / 2 + 0.22); root.add(c); });
  const boxes = SPOTS.map((s) => { const c = container(s.id, s.room, s.id % 2 ? 1 : -1); root.add(c.g); return c; });
  const tools = TOOLS.map((t) => { const o = tool(t.id), a = roomAt(t.room); o.userData.at = V(a.x + 0.86, a.y + 1.2, -RD / 2 + 0.22); root.add(o); return o; });
  const chest = clockBox(), gold = clock(); root.add(chest.g, gold);
  const lamp = lampOnString(); root.add(lamp.g);
  // 落とし物の山 (9 部屋 × 6 人) と、さわった跡の札
  const piles = many(pile(), 54, M.paper, { tint: true }), beads = many(ball(0.085, '#ffffff', {}, 1), 900, M.paper, { cast: false, tint: true }), knots = many(ball(0.18, '#ffffff', {}, 2), 60, M.paper, { cast: false, tint: true }); root.add(piles.mesh, beads.mesh, knots.mesh);
  for (let r = 0; r < 9; r++) for (let p = 0; p < 6; p++) piles.mesh.setColorAt(r * 6 + p, new THREE.Color(HUE[p]));
  const asks = sc.acts.filter((a) => a.ev.kind === 'ask').slice(0, 10), pairs = sc.acts.filter((a) => a.ev.kind === 'pair');
  const paths = asks.map((a) => { const at = a.ev.account.map((e) => (e.silent ? null : spotIn(a.ev.p, e.room))); return { a, at }; });
  asks.forEach((a, i) => { for (let j = 0; j < 90; j++) beads.mesh.setColorAt(i * 90 + j, new THREE.Color(HUE[a.ev.p])); for (let j = 0; j < 6; j++) knots.mesh.setColorAt(i * 6 + j, new THREE.Color(HUE[a.ev.p])); });
  // 赤い糸と、疑う人の名札を囲む輪
  const yarn = mesh(cyl(1, 1, INK.red, {}, 1, 10)), pin = mesh(ball(0.17, INK.red, {}, 2)), loop = new THREE.Group(); loop.add(mesh(join(box(2.0, 0.12, 0.1, INK.red, { y: 0.34 }), box(2.0, 0.12, 0.1, INK.red, { y: -0.46 }), box(0.12, 0.92, 0.1, INK.red, { x: -0.98, y: -0.46 }), box(0.12, 0.92, 0.1, INK.red, { x: 0.98, y: -0.46 })))); root.add(yarn, pin, loop);
  // 食い違いの印 (赤いばつ) と、合った印 (緑の丸)
  const cross = mesh(join(box(1.0, 0.2, 0.12, INK.red, { rz: 0.785, y: 0 }), box(1.0, 0.2, 0.12, INK.red, { rz: -0.785, y: 0 }))), good = mesh(new THREE.TorusGeometry(0.34, 0.09, 10, 28).toNonIndexed(), new THREE.MeshStandardMaterial({ color: INK.green, roughness: 0.9 })); root.add(cross, good);
  const hush = card('……', 1.5, 0.8); root.add(hush);
  const cakes = truth.silent.map(() => { const c = cake(); root.add(c); return c; });
  const puff = many(ball(0.09, '#d8cdb8', {}, 1), 10, M.cotton, { cast: false }); root.add(puff.mesh);
  const flag = mesh(join(cyl(0.045, 1.3, INK.wood), box(0.8, 0.48, 0.05, INK.red, { x: 0.42, y: 0.8 }))); root.add(flag);
  // 答えの札 4 枚 (だれ・いつ・どうやって・どこに)。裏返ると、当たり = 緑の丸、外れ = 赤いばつ
  const tokens = ['だれが？', 'いつ？', 'どうやって？', 'どこに？'].map((name, i) => { const g = new THREE.Group(), key = ['C', 'T', 'M', 'k'][i], front = card(name, 1.62, 0.86), back = new THREE.Group(), ok = sc.hit[key]; back.add(mesh(box(1.5, 0.86, 0.05, ok ? '#dcebd0' : '#eed8d0', { y: -0.43 })));
    const mark = ok ? mesh(new THREE.TorusGeometry(0.26, 0.075, 10, 28).toNonIndexed(), good.material) : mesh(join(box(0.72, 0.15, 0.06, INK.red, { rz: 0.785 }), box(0.72, 0.15, 0.06, INK.red, { rz: -0.785 }))); mark.position.z = 0.07; back.add(mark); back.rotation.y = Math.PI; back.position.z = -0.03; g.add(front, back); g.position.set((i - 1.5) * 2.5, TERRACE + 0.72, 0.9); root.add(g); return g; });
  const board = side ? sideBoard(sc, root) : null;
  const where = (t) => { let i = 0; while (i + 1 < sc.doubts.length && sc.doubts[i + 1].t <= t) i++; return i; };

  function doll(p, t) { // 人形 p の場所。聞かれた時は話のとおりに回り、最後は本当の動き
    let at = home(p), lean = Math.sin(t * 1.3 + p * 1.7) * 0.035, turn = Math.sin(t * 0.5 + p) * 0.18, bow = 0;
    const path = paths.find(({ a }) => a.ev.p === p && t >= a.t && t < a.t + a.d);
    if (path) { const { a, at: stops } = path, u = ((t - a.t) / a.d) * 8, i = Math.floor(u), k = clamp((u - i) * 1.35), P = (n) => (n < 1 || n > 6 ? home(p) : stops[n - 1] ?? hop(home(p), home(p), 0)); at = hop(P(i), P(Math.min(7, i + 1)), k, 0.4); turn = 0; }
    const pr = pairs.find((a) => (a.ev.p === p || a.ev.q === p) && t >= a.t && t < a.t + a.d);
    if (pr) { const left = pr.ev.p === p, c = roomAt(CLOCK_ROOM), spot = V(c.x + (left ? -0.95 : 0.95), c.y + FLOOR, 1.1), k = Math.min(part(t, pr.t, pr.t + 0.5), part(-t, -(pr.t + pr.d), -(pr.t + pr.d - 0.45))); at = hop(home(p), spot, k); turn = (left ? 1 : -1) * 0.9 * k; if (pr.ev.fixed?.p === p) bow = bump(t, pr.t + 1.05, 0.8, 0.2) * 0.7; }
    if (t >= sc.show) { const s = Math.floor((t - sc.slotAt(0)) / SLOT); turn = 0; if (t < sc.slotAt(0)) at = hop(home(p), spotIn(p, truth.loc[p][0]), part(t, sc.show, sc.show + 0.5)); else if (s >= 5) at = spotIn(p, truth.loc[p][5]); if (s >= 0 && s < 5) at = hop(spotIn(p, truth.loc[p][s]), spotIn(p, truth.loc[p][s + 1]), part(t, sc.slotAt(s + 1) - 0.55, sc.slotAt(s + 1)), 0.45);
      if (t >= sc.end && p === truth.C) at = hop(spotIn(p, truth.loc[p][5]), V(0.95, roomAt(CLOCK_ROOM).y + FLOOR, 1.3), part(t, sc.end, sc.end + 0.7)); }
    return { at, lean, turn, bow };
  }
  function update(t) {
    const reveal = t >= sc.show, i = where(t), now = sc.doubts[i], was = sc.doubts[Math.max(0, i - 1)], swing = ease(part(t, now.t, now.t + 0.6)), after = part(t, sc.end, sc.end + 0.5);
    dolls.forEach((d, p) => { const { at, lean, turn, bow } = doll(p, t), guilty = p === truth.C && t > sc.end; d.position.copy(at); d.rotation.set(bow, turn, lean); const s = guilty ? 1 + 0.35 * after : 1; d.scale.setScalar(s); if (guilty) d.position.y += Math.abs(Math.sin((t - sc.end) * 4)) * 0.22 * after; });
    // 赤い糸: 空の箱 → 疑う人の名札
    const from = V(0, chest.seat.y - 0.25, 1.75), to = (who) => (who === null ? V(0, chest.seat.y + 0.5, 1.8) : V(home(who).x, TERRACE - 0.62, RD / 2 + 0.34)), tip = to(was.who).lerp(to(now.who), swing), fat = mix(was.who === null ? 0 : 0.035 + was.sure * 0.0012, now.who === null ? 0 : 0.035 + now.sure * 0.0012, swing), gone = 1 - ease(part(t, sc.show, sc.show + 0.5));
    stretch(yarn, from, tip, fat * gone); pin.position.copy(from); pin.scale.setScalar(fat > 0.01 ? Math.max(1e-4, gone) : 1e-4); loop.position.set(tip.x, TERRACE - 0.27, RD / 2 + 0.27); loop.scale.setScalar(now.who === null ? 1e-4 : swing < 1 && was.who !== now.who ? Math.max(1e-4, swing) : 1);
    // ランプ
    const act = sc.acts.find((a) => !a.given && a.room !== null && t >= a.t - 0.35 && t < a.t + a.d), rest = V(5.9, 6.2, 2.5); let L = rest.clone().add(V(Math.sin(t) * 0.12, Math.sin(t * 0.7) * 0.1, 0));
    if (act) { const c = roomAt(act.room), goal = act.ev.kind === 'spot' ? boxes[act.ev.k].top.clone().add(V(0, 0.45, 0.35)) : V(c.x + Math.sin((t - act.t) * 3) * (act.ev.kind === 'room' ? 1.2 : 0.2), c.y + 1.95, 1.2); L = L.lerp(goal, bump(t, act.t - 0.35, act.d + 0.35, 0.4)); }
    if (reveal) L = V(5.9, 9.4, 2.5); lamp.g.position.copy(L); lamp.light.intensity = act ? 14 : 4;
    // 落とし物・さわった跡
    for (let n = 0; n < 54; n++) piles.place(n, 0, -5, 0, 0, 0);
    for (const a of sc.acts) if (a.ev.kind === 'room' && a.ev.visitors) a.ev.visitors.forEach((p, j) => { const c = roomAt(a.ev.r); piles.place(a.ev.r * 6 + p, c.x + (j - (a.ev.visitors.length - 1) / 2) * 0.5, c.y + 0.15, 1.12, p, pop(part(t, a.t + 0.3 + j * 0.12, a.t + 0.7 + j * 0.12)) * (reveal ? 1 - ease(part(t, sc.show, sc.show + 0.5)) : 1)); });
    boxes.forEach((b, k) => { let open = 0, shake = 0; for (const a of sc.acts) { if (a.ev.kind === 'spot' && a.ev.k === k) open = Math.max(open, a.ev.clock ? ease(part(t, a.t + 0.4, a.t + 0.9)) : bump(t, a.t + 0.4, a.d - 0.4, 0.35)); const s = SPOTS[k]; if (a.ev.kind === 'room' && a.ev.r === s.room && a.ev.touched[SPOTS.filter((x) => x.room === s.room).indexOf(s)]) shake += Math.sin((t - a.t) * 26) * 0.09 * bump(t, a.t + 0.8, 1.1, 0.2); }
      if (reveal) open = k === truth.spot ? bump(t, sc.slotAt(truth.T + 1) + 0.05, 1.0, 0.25) + bump(t, sc.end + 0.05, 1.2, 0.3) : open * (1 - ease(part(t, sc.show, sc.show + 0.4))); b.open(clamp(open)); b.shake(shake); });
    // 道具
    tools.forEach((o, m) => { const a = sc.acts.find((x) => x.ev.kind === 'tool' && x.ev.m === m && t >= x.t && t < x.t + x.d), at = o.userData.at.clone(); let r = 0; if (a) { const k = bump(t, a.t + 0.1, a.d - 0.1, 0.35); at.add(V(-0.6 * k, 0.1 * k, 1.5 * k)); r = a.ev.touched ? Math.sin((t - a.t) * 14) * 0.35 * k : 0; o.scale.setScalar(1.15 + 0.5 * k); } else o.scale.setScalar(1.15);
      if (reveal && m === truth.M && t < sc.slotAt(truth.T) + 1.2) { const c = spotIn(truth.C, CLOCK_ROOM), k = ease(part(t, sc.slotAt(truth.T) - 0.3, sc.slotAt(truth.T) + 0.1)) * (1 - ease(part(t, sc.slotAt(truth.T) + 0.8, sc.slotAt(truth.T) + 1.2))); at.lerp(c.add(V(0.35, 0.7, 0.35)), k); o.scale.setScalar(1.15 + 0.35 * k); } o.position.copy(at); o.rotation.z = r; });
    // 突き合わせの印
    const pr = pairs.find((a) => t >= a.t && t < a.t + a.d), pk = pr ? bump(t, pr.t + 0.55, pr.d - 0.75, 0.2) : 0, c4 = roomAt(CLOCK_ROOM); cross.position.set(c4.x, c4.y + 1.95, 1.5); good.position.copy(cross.position); cross.scale.setScalar(pr?.ev.conflicts.length ? Math.max(1e-4, pk) : 1e-4); good.scale.setScalar(pr && pr.ev.ok && !pr.ev.conflicts.length ? Math.max(1e-4, pk * 1.2) : 1e-4);
    // だまっている時の「……」と、話の糸
    let quiet = null;
    for (let n = 0; n < 900; n++) beads.place(n, 0, -5, 0, 0, 0); for (let n = 0; n < 60; n++) knots.place(n, 0, -5, 0, 0, 0);
    paths.forEach(({ a, at }, n) => { const u = ((t - a.t) / a.d) * 8, fade = clamp(1 - ease(part(t, a.t + a.d + 3.6, a.t + a.d + 4.4))) * (reveal ? 0 : 1); if (u < 0 || !fade) return; if (u < 8 && at[Math.floor(u) - 1] === null && u >= 1 && u < 7) quiet = home(a.ev.p);
      at.forEach((q, s) => { if (q && u > s + 1) knots.place(n * 6 + s, q.x, q.y + 0.95, q.z + 0.5, 0, fade); const z = at[s + 1]; if (!q || !z) return; for (let j = 0; j < 18; j++) { if (u <= s + 1 + j / 18) break; const v = hop(q, z, j / 18, 0.2); beads.place(n * 90 + s * 18 + j, v.x, v.y + 0.95, v.z + 0.35, 0, fade); } }); });
    hush.position.set(quiet?.x ?? 0, quiet ? quiet.y + 1.95 : -9, 1.2);
    // 時計: はじめは箱の中 → 消える → 見つかれば入れ物の上 → 本当の夜は、箱から人形の手へ、入れ物へ
    const found = sc.acts.find((a) => a.ev.kind === 'spot' && a.ev.clock), spot = boxes[truth.spot].top; let g = null, size = 1;
    if (t < 1.5) { g = chest.seat.clone(); size = 1 - ease(part(t, 1.0, 1.5)); } else if (!reveal && found && t > found.t + 0.5) { g = spot.clone().add(V(0, 0.45 * ease(part(t, found.t + 0.5, found.t + 1)), 0.2)); size = pop(part(t, found.t + 0.5, found.t + 1)); }
    if (reveal) { const T = truth.T, take = sc.slotAt(T), put = sc.slotAt(T + 1), me = doll(truth.C, t).at.clone().add(V(-0.42, 0.75, 0.35)); size = 1; if (t < take + 0.45) g = chest.seat.clone(); else if (t < put + 0.35) g = chest.seat.clone().lerp(me, ease(part(t, take + 0.45, take + 0.85))); else if (t < put + 0.75) g = me.lerp(spot, ease(part(t, put + 0.35, put + 0.75))); else { g = spot.clone(); size = 1 - ease(part(t, put + 0.75, put + 0.95)); if (t > sc.end + 0.2) { size = pop(part(t, sc.end + 0.2, sc.end + 0.5)) * (1 + 0.6 * ease(part(t, sc.end + 0.7, sc.end + 1.4))); g = g.add(V(0, 0.4, 0.6)).lerp(chest.seat.clone().add(V(-0.35, 0.05, 1.9)), ease(part(t, sc.end + 0.6, sc.end + 1.4))); } } }
    gold.position.copy(g ?? V(0, -9, 0)); gold.scale.setScalar(Math.max(1e-4, size)); gold.rotation.y = Math.sin(t * 1.4) * 0.25;
    const look = sc.acts.find((a) => a.ev.kind === 'box' && t >= a.t && t < a.t + a.d), first = bump(t, 1.0, 1.2, 0.3); chest.open(reveal ? (TOOLS[truth.M].lid ? bump(t, sc.slotAt(truth.T) + 0.1, 1.1, 0.25) : 0) : Math.max(first, look?.ev.lid ? bump(t, look.t + 0.3, look.d - 0.4, 0.3) : 0));
    // 空の入れ物から出る、ほこり
    const empty = sc.acts.find((a) => a.ev.kind === 'spot' && !a.ev.clock && t >= a.t && t < a.t + a.d); for (let n = 0; n < 10; n++) { const b = empty && boxes[empty.ev.k].top, k = empty ? part(t, empty.t + 0.55, empty.t + 1.7) : 0; puff.place(n, b ? b.x + Math.cos(n * 2.4) * (0.15 + k * 0.45) : 0, b ? b.y + k * (0.5 + draw(3, 'pf', n) * 0.5) : -9, b ? b.z + Math.sin(n * 2.4) * 0.3 : 0, 0, b ? Math.sin(Math.PI * k) * 1.3 : 0); }
    // だまっていた人のケーキ
    truth.silent.forEach((q, n) => { const s = (t - sc.slotAt(0)) / SLOT, on = reveal && t < sc.end && s >= q.s - 0.1 && s < q.s + 1.7, d = dolls[q.p].position; cakes[n].position.set(d.x, on ? d.y + 0.36 : -9, d.z + 0.42); });
    // 答えの旗 (かくした場所) と、4 枚の札
    const k = sc.answer?.got.k ?? null, up = ease(part(t, sc.tell + 0.3, sc.tell + 0.8)) * (t < sc.end + 3 * TOKENS ? 1 : 1); flag.position.set(k === null ? 0 : boxes[k].top.x - 0.5, k === null || t < sc.tell + 0.3 ? -9 : boxes[k].top.y - 0.3 + (1 - up) * 2, 0.55); flag.rotation.y = 0;
    tokens.forEach((g2, n) => { const show = 1.3 * pop(part(t, sc.show + 0.5 + n * 0.15, sc.show + 0.9 + n * 0.15)), turn = ease(part(t, sc.end + 0.5 + n * TOKENS, sc.end + 0.85 + n * TOKENS)); g2.scale.setScalar(Math.max(1e-4, show)); g2.rotation.y = Math.PI * turn; });
    board?.(t);
  }
  const T = sc.slotAt(truth.T), H = sc.slotAt(truth.T + 1), hide = roomAt(SPOTS[truth.spot].room);
  return { root, seconds: sc.seconds, update, label: (t) => labelAt(sc, t), script: sc, pitch: { one: 0.17, six: 0.13 }, bounds: side ? boxOf(-10.75, -0.6, -1.6, 10.75, TERRACE + 1.95, 2.4) : boxOf(-7.0, -0.6, -1.6, 7.0, TERRACE + 1.95, 3.2),
    focus: [{ from: T - 0.1, to: T + 1.0, box: boxOf(-3.4, 2.4, -1, 3.4, 5.6, 1.6), slow: 0.55, pitch: 0.12, yaw: 0.1 }, { from: H - 0.1, to: H + 0.9, box: boxOf(hide.x - 3, hide.y - 0.2, -1, hide.x + 3, hide.y + 2.7, 1.6), slow: 0.55, pitch: 0.12, yaw: -0.1 }] };
}
function stretch(m, a, b, r) { const d = b.clone().sub(a), n = d.length(); m.position.copy(a); m.scale.set(Math.max(1e-4, r), Math.max(1e-4, n), Math.max(1e-4, r)); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); }
/** 1 つを大きく見せる時だけ: 右に証拠の板、左に主人へのひとこと */
function sideBoard(sc, root) {
  const W = 512 * 2, make = (w, hgt, x) => { const c = document.createElement('canvas'); c.width = W; c.height = Math.round((W * hgt) / w); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const face = new THREE.Mesh(new THREE.PlaneGeometry(w, hgt), new THREE.MeshStandardMaterial({ map, roughness: 0.95, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.32 })), back = mesh(box(w + 0.3, hgt + 0.3, 0.12, INK.wood, { y: -hgt / 2 - 0.15, z: -0.08 })), g = new THREE.Group(); face.receiveShadow = true; g.add(face, back); g.position.set(x, hgt / 2 + 0.3, 0.9); root.add(g); return { c, map, x2: c.getContext('2d') }; };
  const R = make(3.5, 9.2, 9.0), Lf = make(3.5, 5.9, -9.0); let was = '';
  const paint = (b, title, lines, size, legend = []) => { const { c, x2: g } = b; g.fillStyle = INK.paper; g.fillRect(0, 0, c.width, c.height); g.fillStyle = INK.line; g.font = `800 ${size * 1.1}px "Yu Gothic UI","Meiryo",sans-serif`; g.fillText(title, 44, size * 1.6); g.fillStyle = '#b89c74'; g.fillRect(44, size * 2.05, c.width - 88, 6); lines.forEach(({ text, dots = [], mark }, i) => { const y = size * (3.4 + i * 1.5); g.fillStyle = INK.line; g.font = `600 ${size}px "Yu Gothic UI","Meiryo",sans-serif`; g.fillText(text, 44, y); const x = c.width - 60 - (mark ? size : 0); dots.forEach((col, j) => { g.fillStyle = col; g.beginPath(); g.arc(x - (dots.length - 1 - j) * size * 0.66, y - size * 0.36, size * 0.3, 0, 7); g.fill(); }); if (mark === '○') { g.strokeStyle = INK.green; g.lineWidth = size * 0.17; g.beginPath(); g.arc(c.width - 60 - size * 0.3, y - size * 0.36, size * 0.33, 0, 7); g.stroke(); } else if (mark) { g.fillStyle = mark === '×' ? INK.red : INK.green; g.font = `900 ${size * 1.05}px "Yu Gothic UI","Meiryo",sans-serif`; g.fillText(mark, c.width - 60 - size * 0.8, y); } }); legend.forEach((text, i) => { const small = size * 0.62, y = c.height - small * (legend.length - i) * 1.45 + small * 0.5; if (!i) { g.fillStyle = '#b89c74'; g.fillRect(44, y - small * 1.5, c.width - 88, 6); } g.fillStyle = INK.line; g.font = `600 ${small}px "Yu Gothic UI","Meiryo",sans-serif`; g.fillText(text, 44, y, c.width - 88); }); b.map.needsUpdate = true; };
  const wrap = (s, n) => Array.from({ length: Math.ceil([...s].length / n) }, (_, i) => ({ text: [...s].slice(i * n, i * n + n).join('') }));
  return (t) => { const seen = sc.acts.filter((a) => a.t + 0.5 <= t), say = sc.says.filter((s) => s.t <= t).at(-1), key = `${seen.length}|${say?.t ?? ''}`; if (key === was) return; was = key; paint(R, '証拠', seen.slice(-12).map((a) => noteOf(a.ev, HUE)), 104, ['色の丸 = その人の話・落とし物', '○ さわった跡・時計あり・話が合う', '× 跡なし・時計なし・食い違う']); paint(Lf, '主人へのひとこと', say ? wrap(say.text, 9) : [], 98); };
}
