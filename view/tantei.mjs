import { createFilm } from '../tantei/screen/film-try.mjs'; import { makeModel } from '../tantei/screen/model.mjs'; import { start } from './common.mjs';
start((d, canvas) => createFilm({ canvas, scale: 1, items: [{ name: d.title, model: makeModel(d.game, { side: true }) }] }));
