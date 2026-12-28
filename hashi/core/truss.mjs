// つなぎ目が自由に曲がる骨組みの計算 (kN・m)。joints [[x,y]]・bars [{a,b,EA}]・fix [[横を止める, 縦を止める]]
export function factor(joints, bars, fix) {
  const id = [], n0 = joints.length; let n = 0; for (let i = 0; i < n0; i++) id.push(fix[i]?.[0] ? -1 : n++, fix[i]?.[1] ? -1 : n++);
  const K = new Float64Array(n * n), geo = bars.map((m) => { const dx = joints[m.b][0] - joints[m.a][0], dy = joints[m.b][1] - joints[m.a][1], L = Math.hypot(dx, dy); return { c: dx / L, s: dy / L, L, k: m.EA / L }; });
  bars.forEach((m, e) => { const { c, s, k } = geo[e], d = [id[2 * m.a], id[2 * m.a + 1], id[2 * m.b], id[2 * m.b + 1]], v = [-c, -s, c, s]; for (let i = 0; i < 4; i++) if (d[i] >= 0) for (let j = 0; j < 4; j++) if (d[j] >= 0) K[d[i] * n + d[j]] += k * v[i] * v[j]; });
  // LDL^T。支点の大きさが、もとの対角の 1 億分の 1 より小さければ「立たない形」
  const diag = Array.from({ length: n }, (_, i) => K[i * n + i]);
  for (let j = 0; j < n; j++) { let d = K[j * n + j]; for (let k = 0; k < j; k++) d -= K[j * n + k] ** 2 * K[k * n + k]; if (!(diag[j] > 0) || !(d > diag[j] * 1e-8)) return { ok: false, joint: id.indexOf(j) >> 1 }; K[j * n + j] = d;
    for (let i = j + 1; i < n; i++) { let v = K[i * n + j]; for (let k = 0; k < j; k++) v -= K[i * n + k] * K[j * n + k] * K[k * n + k]; K[i * n + j] = v / d; } }
  /** load = つなぎ目ごとの [横, 縦] の力を並べた物。返す物: u (動いた量)・N (引く力が +) */
  const solve = (load) => { const y = new Float64Array(n); for (let q = 0; q < id.length; q++) if (id[q] >= 0) y[id[q]] = load[q];
    for (let i = 0; i < n; i++) for (let k = 0; k < i; k++) y[i] -= K[i * n + k] * y[k]; for (let i = 0; i < n; i++) y[i] /= K[i * n + i]; for (let i = n - 1; i >= 0; i--) for (let k = i + 1; k < n; k++) y[i] -= K[k * n + i] * y[k];
    const u = new Float64Array(id.length); for (let q = 0; q < id.length; q++) u[q] = id[q] >= 0 ? y[id[q]] : 0;
    return { u, N: Float64Array.from(bars, (m, e) => { const { c, s, k } = geo[e]; return k * (c * (u[2 * m.b] - u[2 * m.a]) + s * (u[2 * m.b + 1] - u[2 * m.a + 1])); }) }; };
  return { ok: true, solve, geo };
}
/** 支えが受ける力 (つり合いの確かめ用) */
export function reactions(joints, bars, fix, geo, N, load) { const r = new Float64Array(joints.length * 2); for (let q = 0; q < r.length; q++) r[q] = -load[q]; bars.forEach((m, e) => { const { c, s } = geo[e]; r[2 * m.a] -= N[e] * c; r[2 * m.a + 1] -= N[e] * s; r[2 * m.b] += N[e] * c; r[2 * m.b + 1] += N[e] * s; }); return r; }
