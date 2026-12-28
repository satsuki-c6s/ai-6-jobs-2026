import { createFilm } from '../kit/screen/film.mjs'; import { makeModel } from '../sensei/screen/model.mjs'; import { start } from './common.mjs';
start((d, canvas) => createFilm({ canvas, scale: 1, items: [{ name: d.title, model: makeModel(d.game, { small: false }) }] }));
