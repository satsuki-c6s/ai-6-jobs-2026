import { createFilm } from '../kit/screen/film.mjs'; import { createStage } from '../kit/screen/stage.mjs'; import { makeModel } from '../shirei/screen/model.mjs'; import { drawOverlay } from '../shirei/screen/overlay.mjs'; import { start } from './common.mjs';
// 夜の色: shirei/screen/index.html と同じ
const base = createStage(), six = false;
const [key, sky] = base.scene.children.filter((o) => o.isDirectionalLight); key.color.set('#8fb0e6'); key.color.copy = function () { return this; }; Object.defineProperty(key, 'intensity', { get: () => 2.4, set() {} }); sky.intensity = 1.0; base.scene.environmentIntensity = 0.26; const lamp = base.scene.children.find((o) => o.isPointLight), hemi = base.scene.children.find((o) => o.isHemisphereLight); lamp.intensity = 34; hemi.color.set('#9db8ea'); hemi.intensity = 0.95;
const stage = { render: (root, bounds, view, w, h, scale, more) => base.render(root, bounds, { ...view, pitch: six ? 0.86 : view.pitch }, w, h, scale, { ...more, day: 0.3 }) };
start((d, canvas) => {
  const model = makeModel(d.rec, { big: true, shared: new Set(d.rec.calls.map((c) => c.ref)) }), core = createFilm({ stage, canvas, scale: 1, items: [{ name: d.title, model }] });
  return { seconds: core.seconds, seek(s) { core.seek(s); drawOverlay(canvas.getContext('2d'), model.story, core.modelTime(s), model.spot); } };
});
