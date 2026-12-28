// 記録から映像を作る共通の口。1 枚の 2D の canvas に、枠ごとに描いて貼り、字もここで書く。seek(秒) だけで絵が決まる
import * as THREE from 'three';
import { createStage } from '../../kit/screen/stage.mjs';
import { clamp, ease, mix } from '../../kit/screen/paper.mjs';
const FONT = '"Yu Gothic UI","Meiryo",sans-serif';
/** items = [{ name:'席の名前', model }]。mode = 'one' (1 つを大きく) | 'six' (3 列 2 段・1 枠 640x540)
 *  model = { root, bounds:{min,max}, seconds, update(t), label(t) → { when, what }, focus:[{ from, to, box:{min,max}, slow, yaw?, pitch? }] } */
export function createFilm({ canvas, items, mode = 'one', which = 0, scale = 1.5, stage = createStage() }) {
  canvas.width = 1920; canvas.height = 1080; const ctx = canvas.getContext('2d'); ctx.imageSmoothingQuality = 'high';
  const six = mode === 'six', shown = six ? items.slice(0, 6) : [items[which]], time = six ? straight(Math.max(...shown.map((i) => i.model.seconds))) : slowed(shown[0].model);
  function seek(s) {
    const t = time.at(clamp(s, 0, time.seconds));
    shown.forEach(({ name, model }, i) => { const w = six ? 640 : 1920, h = six ? 540 : 1080, x = (i % 3) * 640 * six, y = Math.floor(i / 3) * 540 * six, m = Math.min(t, model.seconds);
      model.update(m); ctx.drawImage(stage.render(model.root, model.bounds, viewOf(model, m, six), w, h, scale, { day: m / model.seconds, blur: six ? 0.45 : 1 }), x, y, w, h); label(ctx, x, y, w, name, model.label(m), six); });
    if (six) { ctx.fillStyle = '#5d4126'; for (const x of [640, 1280]) ctx.fillRect(x - 2, 0, 4, 1080); ctx.fillRect(0, 538, 1920, 4); }
  }
  /** 模型の時間 t 秒が、映像の何秒目か */
  const realTime = (t) => { let a = 0, b = time.seconds; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (time.at(m) < t) a = m; else b = m; } return b; };
  return { seconds: time.seconds, seek, modelTime: (s) => time.at(s), realTime };
}
const straight = (seconds) => ({ seconds, at: (s) => s });
/** 決め手の場面 (focus) では、模型の時間をゆっくり進める。表を先に作り、どの秒からでも同じ絵になるようにする */
function slowed(model, step = 1 / 60) {
  const rate = (t) => model.focus.reduce((r, f) => { const k = near(t, f, 0.5); return Math.min(r, mix(1, f.slow ?? 0.4, k)); }, 1), table = [0]; let t = 0;
  while (t < model.seconds) { t = Math.min(model.seconds, t + step * rate(t)); table.push(t); }
  return { seconds: (table.length - 1) * step, at: (s) => { const i = clamp(s / step, 0, table.length - 1), a = Math.floor(i); return mix(table[a], table[Math.min(a + 1, table.length - 1)], i - a); } };
}
const near = (t, f, soft) => ease((t - f.from + soft) / soft) * ease((f.to + soft - t) / soft);
function viewOf(model, t, six) {
  const base = { yaw: Math.sin(t * 0.11) * (six ? 0.05 : 0.16) + (model.yaw ?? 0), pitch: six ? (model.pitch?.six ?? 0.94) : (model.pitch?.one ?? 0.68) }; let { min, max } = model.bounds; min = min.clone(); max = max.clone();
  if (!six) for (const f of model.focus) { const k = near(t, f, 0.8); if (!k) continue; min.lerp(f.box.min, k); max.lerp(f.box.max, k); base.yaw = mix(base.yaw, f.yaw ?? base.yaw, k); base.pitch = mix(base.pitch, f.pitch ?? 0.55, k); }
  return { ...base, box: { min, max } };
}
/** 枠の上に、真ちゅうの名札と、いつ・何の数 */
function label(ctx, x, y, w, name, { when = '', what = '' }, six) {
  const f = six ? 30 : 46, pad = six ? 14 : 26, h = f * 1.55; ctx.save(); ctx.textBaseline = 'middle'; ctx.font = `800 ${f}px ${FONT}`; const nw = ctx.measureText(name).width + f * 1.3, g = ctx.createLinearGradient(0, y + pad, 0, y + pad + h);
  g.addColorStop(0, '#f3dc9c'); g.addColorStop(0.5, '#d9b35c'); g.addColorStop(1, '#b98d3a'); ctx.shadowColor = 'rgba(60,36,12,.45)'; ctx.shadowBlur = f * 0.3; ctx.shadowOffsetY = f * 0.1; ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x + pad, y + pad, nw, h, f * 0.22); ctx.fill();
  ctx.shadowColor = 'transparent'; ctx.fillStyle = '#3a2509'; ctx.fillText(name, x + pad + f * 0.65, y + pad + h * 0.53);
  const text = [when, what].filter(Boolean).join('  '); if (text) { ctx.font = `800 ${six ? 28 : 42}px ${FONT}`; ctx.textAlign = 'right'; const tw = ctx.measureText(text).width; ctx.fillStyle = 'rgba(255,250,238,.88)'; ctx.beginPath(); ctx.roundRect(x + w - pad - tw - f * 0.9, y + pad, tw + f * 0.9, h, f * 0.22); ctx.fill(); ctx.fillStyle = '#3a2509'; ctx.fillText(text, x + w - pad - f * 0.45, y + pad + h * 0.53); }
  ctx.restore();
}
export const boxOf = (x0, y0, z0, x1, y1, z1) => ({ min: new THREE.Vector3(x0, y0, z0), max: new THREE.Vector3(x1, y1, z1) });
