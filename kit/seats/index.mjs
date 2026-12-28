// 決まった動きの席。AI を呼ぶ席は、公開の物には入れていない
export const fixed = (id, decide) => ({ id, kind: 'fixed', decide: async (view, ctx) => decide(view, ctx) });
export const home = () => { throw new Error('AI を呼ぶ席は、公開の物には入れていない'); };
