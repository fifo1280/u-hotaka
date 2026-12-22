// v10.24: the people are sculpted in Blender (tools/blender/people.py, hair.py → assets/models/people.glb, hair.glb).
// Every body part / garment is one smooth connected surface. This module turns those meshes into plain shapes that can be
// re-fitted (hem, girth), cut along clean lines (sleeves, ribbing, two-tone panels) and measured, so that logos, zips, pockets
// and straps can lie exactly on the cloth.
import * as THREE from 'three';
import { MODELS } from './models.js';

// shape: { p: positions, n: normals|null, w: sleeve weight 0–1, u: fabric chart (3 per vertex), s: welded vertex id, ns: number of ids, t: triangles }
const find = n => MODELS.people?.getObjectByName(n) || MODELS.hair?.getObjectByName(n) || MODELS.hair2?.getObjectByName(n);
export const hasPart = n => !!find(n);
const EMPTY = { p: new Float32Array(9), n: null, w: new Float32Array(3), u: new Float32Array(9), s: new Uint32Array([0, 1, 2]), ns: 3, t: new Uint32Array([0, 1, 2]) };
const rawC = new Map();
function raw(name){
  if (rawC.has(name)) return rawC.get(name);
  const o = find(name); if (!o){ console.warn('part', name); return EMPTY; }
  o.updateWorldMatrix(true, false);
  const g = o.geometry, a = g.attributes.position, n = a.count, p = new Float32Array(n * 3), w = new Float32Array(n), v = new THREE.Vector3(), aw = g.attributes._armw, s = new Uint32Array(n);
  for (let i = 0; i < n; i++){ v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld); p[i * 3] = v.x; p[i * 3 + 1] = v.y; p[i * 3 + 2] = v.z; if (aw) w[i] = aw.getX(i); s[i] = i; }
  const S = { p, n: null, w, u: null, s, ns: n, t: Uint32Array.from(g.index.array) }; rawC.set(name, S); return S;
}

const COMP = { p: 3, n: 3, w: 1, u: 3 };
// cut a shape along f(i) = iso → [the part below, the part above] with a clean edge
export function clip(S, f, iso){
  const n = S.p.length / 3, val = new Float32Array(n); let any = 0; for (let i = 0; i < n; i++){ val[i] = f(i) - iso; if (val[i] > 0) any |= 2; else any |= 1; }
  if (any === 1) return [S, null]; if (any === 2) return [null, S];
  const keys = Object.keys(COMP).filter(k => S[k]), edge = new Map(); let ns = S.ns;
  const side = () => ({ map: new Map(), src: [], t: [] }), A = side(), B = side(), cut = [];
  const id = (X, key) => { let i = X.map.get(key); if (i === undefined){ i = X.src.length; X.map.set(key, i); X.src.push(key); } return i; };
  const mid = (a, b) => { const lo = Math.min(a, b), hi = Math.max(a, b), k = lo * n + hi; let e = edge.get(k); if (e === undefined){ e = cut.length; const t = val[lo] / (val[lo] - val[hi]); cut.push([lo, hi, t, 0]); edge.set(k, e); } return -1 - e; };
  const weld = new Map(); // cut points on the same welded edge share one id
  for (let q = 0; q < S.t.length; q += 3){
    const T = [S.t[q], S.t[q + 1], S.t[q + 2]], up = T.map(i => val[i] > 0), c = up[0] + up[1] + up[2];
    if (c === 0 || c === 3){ const X = c ? B : A; X.t.push(id(X, T[0]), id(X, T[1]), id(X, T[2])); continue; }
    const lone = c === 1 ? up.indexOf(true) : up.indexOf(false), a = T[lone], b = T[(lone + 1) % 3], d = T[(lone + 2) % 3], ab = mid(a, b), ad = mid(a, d), X = c === 1 ? B : A, Y = c === 1 ? A : B;
    X.t.push(id(X, a), id(X, ab), id(X, ad)); Y.t.push(id(Y, ab), id(Y, b), id(Y, d), id(Y, ab), id(Y, d), id(Y, ad));
  }
  for (const e of cut){ const a = S.s[e[0]], b = S.s[e[1]], k = Math.min(a, b) + '_' + Math.max(a, b); let i = weld.get(k); if (i === undefined){ i = ns++; weld.set(k, i); } e[3] = i; }
  return [A, B].map(X => {
    const m = X.src.length, R = { n: null, u: null, s: new Uint32Array(m), ns, t: Uint32Array.from(X.t) };
    for (const k of keys){ const c = COMP[k], src = S[k], out = R[k] = new Float32Array(m * c);
      for (let i = 0; i < m; i++){ const v = X.src[i]; if (v >= 0) for (let j = 0; j < c; j++) out[i * c + j] = src[v * c + j]; else { const [a, b, t] = cut[-1 - v]; for (let j = 0; j < c; j++) out[i * c + j] = src[a * c + j] + (src[b * c + j] - src[a * c + j]) * t; } } }
    for (let i = 0; i < m; i++){ const v = X.src[i]; R.s[i] = v >= 0 ? S.s[v] : cut[-1 - v][3]; }
    return R; });
}
export const clipY = (S, y) => clip(S, i => S.p[i * 3 + 1], y);

// ---------- fabric charts: the cloth is wrapped around the body / sleeve / leg, with real metres and no smeared seams ----------
const arcC = new Map();
function arc(k){   // angle → share of the way around an ellipse with width : depth = k
  let T = arcC.get(k); if (!T){ const N = 128; T = new Float32Array(N + 1); for (let i = 0; i < N; i++){ const a = (i + .5) / N * Math.PI * 2 - Math.PI; T[i + 1] = T[i] + Math.hypot(Math.cos(a) * k, Math.sin(a)); } const L = T[N]; for (let i = 0; i <= N; i++) T[i] = T[i] / L - .5; arcC.set(k, T); }
  return th => { const r = Math.floor((th + Math.PI) / (Math.PI * 2)), x = ((th + Math.PI) / (Math.PI * 2) - r) * 128, i = Math.min(127, x | 0); return r + T[i] + (T[i + 1] - T[i]) * (x - i); };
}
const cyl = (id, cx, cz, a, b, cap = 9) => ({ id, cx, cz, a, b, f: arc(Math.round(a / b * 20) / 20), circ: Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b))), cap });
function chart(S, of){
  const map = new Map(), src = [], uv = [], t = new Uint32Array(S.t.length), P = S.p, th = [0, 0, 0];
  for (let q = 0; q < S.t.length; q += 3){
    const T = [S.t[q], S.t[q + 1], S.t[q + 2]]; let x = 0, y = 0, z = 0, w = 0; for (const i of T){ x += P[i * 3] / 3; y += P[i * 3 + 1] / 3; z += P[i * 3 + 2] / 3; w += S.w[i] / 3; }
    const c = of(x, y, z, w), t0 = Math.atan2((x - c.cx) / c.a, (z - c.cz) / c.b);
    for (let j = 0; j < 3; j++){ const i = T[j]; let a = Math.atan2((P[i * 3] - c.cx) / c.a, (P[i * 3 + 2] - c.cz) / c.b); let r = 0; if (a - t0 > Math.PI){ a -= Math.PI * 2; r = 1; } else if (a - t0 < -Math.PI){ a += Math.PI * 2; r = 2; }
      const key = (i * 8 + c.id) * 3 + r; let o = map.get(key); if (o === undefined){ o = src.length; map.set(key, o); src.push(i); uv.push(c.f(a), c.circ, Math.max(0, P[i * 3 + 1] - c.cap) * .6); } t[q + j] = o; }
  }
  const n = src.length, R = { p: new Float32Array(n * 3), n: null, w: new Float32Array(n), u: Float32Array.from(uv), s: new Uint32Array(n), ns: S.ns, t };
  for (let k = 0; k < n; k++){ const i = src[k]; R.p.set(P.subarray(i * 3, i * 3 + 3), k * 3); R.w[k] = S.w[i]; R.s[k] = S.s[i]; }
  return R;
}
const HEADC = cyl(0, 0, -.015, .1, .11);
const CHARTS = {
  Top: name => { const sh = name.includes('_M') ? .178 : .158, b = cyl(0, 0, 0, .17, .122, 1.38), l = cyl(1, sh, 0, .05, .05, 1.4), r = cyl(2, -sh, 0, .05, .05, 1.4); return (x, y, z, w) => w > .5 ? (x > 0 ? l : r) : b; },
  Cuff: name => { const sh = name.includes('_M') ? .178 : .158, l = cyl(1, sh, 0, .05, .05), r = cyl(2, -sh, 0, .05, .05); return x => x > 0 ? l : r; },
  Pants: () => { const b = cyl(0, 0, 0, .16, .115), l = cyl(1, .09, 0, .068, .068), r = cyl(2, -.09, 0, .068, .068); return (x, y) => y > .88 ? b : x > 0 ? l : r; },
  Skirt: () => { const b = cyl(0, 0, 0, .2, .16); return () => b; },
  Hand: () => { const b = cyl(0, 0, 0, .03, .035); return () => b; },
  Scarf: () => { const b = cyl(0, 0, -.012, .09, .088); return () => b; },
  Bag: () => { const b = cyl(0, 0, -.065, .14, .1); return () => b; },
};
CHARTS.Mitten = CHARTS.Hand; CHARTS.Backpack = CHARTS.Bag;
const baseC = new Map();
export function part(name){   // the sculpted part, ready to dress: cut at the armhole and with its fabric chart
  let S = baseC.get(name); if (S) return S;
  S = raw(name); if (S === EMPTY) return S;
  const kind = name.match(/^[A-Z][a-z]+/)[0];
  if (kind === 'Top') S = joinShapes(clip(S, i => S.w[i], .5));
  S = chart(S, (CHARTS[kind] || (() => () => HEADC))(name)); baseC.set(name, S); return S;
}
export function joinShapes(list){
  list = list.filter(Boolean); if (list.length === 1) return list[0];
  const R = { n: null, u: null, ns: Math.max(...list.map(S => S.ns)) }, off = []; let n = 0, m = 0; for (const S of list){ off.push(n); n += S.p.length / 3; m += S.t.length; }
  for (const k of ['p', 'n', 'w', 'u']) if (list[0][k]){ const c = COMP[k], o = R[k] = new Float32Array(n * c); list.forEach((S, i) => o.set(S[k], off[i] * c)); }
  R.s = new Uint32Array(n); R.t = new Uint32Array(m); let q = 0; list.forEach((S, i) => { R.s.set(S.s, off[i]); for (const v of S.t) R.t[q++] = v + off[i]; }); return R;
}

// move the vertices: f(v = {x, y, z}, w, i); then the normals are computed on the welded surface
const _v = { x: 0, y: 0, z: 0 };
export function warp(S, f){
  const p = new Float32Array(S.p.length), n = p.length / 3;
  for (let i = 0; i < n; i++){ _v.x = S.p[i * 3]; _v.y = S.p[i * 3 + 1]; _v.z = S.p[i * 3 + 2]; if (f) f(_v, S.w[i], i); p[i * 3] = _v.x; p[i * 3 + 1] = _v.y; p[i * 3 + 2] = _v.z; }
  return normals({ ...S, p });
}
export function normals(S){
  const N = new Float32Array(S.ns * 3), { p, t, s } = S, n = p.length / 3;
  for (let q = 0; q < t.length; q += 3){ const a = t[q] * 3, b = t[q + 1] * 3, c = t[q + 2] * 3;
    const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const i of [s[t[q]], s[t[q + 1]], s[t[q + 2]]]){ N[i * 3] += x; N[i * 3 + 1] += y; N[i * 3 + 2] += z; } }
  const o = S.n = new Float32Array(p.length); for (let i = 0; i < n; i++){ const k = s[i] * 3, l = Math.hypot(N[k], N[k + 1], N[k + 2]) || 1; o[i * 3] = N[k] / l; o[i * 3 + 1] = N[k + 1] / l; o[i * 3 + 2] = N[k + 2] / l; }
  return S;
}
export function inflate(S, d){ const p = S.p.slice(), f = typeof d === 'function' ? d : null; for (let i = 0; i < p.length / 3; i++){ const k = f ? f(p[i * 3], p[i * 3 + 1], p[i * 3 + 2], i) : d; for (let j = 0; j < 3; j++) p[i * 3 + j] += S.n[i * 3 + j] * k; } return { ...S, p }; }
export function keep(S, f){ const t = []; for (let q = 0; q < S.t.length; q += 3) if (f(S.t[q], S.t[q + 1], S.t[q + 2])) t.push(S.t[q], S.t[q + 1], S.t[q + 2]); return compact({ ...S, t: Uint32Array.from(t) }); }
function compact(S){ const map = new Map(), src = []; const t = S.t.map(i => { let o = map.get(i); if (o === undefined){ o = src.length; map.set(i, o); src.push(i); } return o; }), R = { ...S, t, s: new Uint32Array(src.length) };
  for (const k of ['p', 'n', 'w', 'u']) if (S[k]){ const c = COMP[k]; R[k] = new Float32Array(src.length * c); src.forEach((i, q) => { for (let j = 0; j < c; j++) R[k][q * c + j] = S[k][i * c + j]; }); }
  src.forEach((i, q) => R.s[q] = S.s[i]); return R; }
export function toGeo(S){
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(S.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(S.n || normals(S).n, 3)); if (S.u) g.setAttribute('cuv', new THREE.BufferAttribute(S.u, 3)); g.setIndex(new THREE.BufferAttribute(S.t, 1)); return g;
}

// ---------- measuring: where is the surface? ----------
const H = .01;
export class Relief {   // front and back depth of a shape over (x, y)
  constructor(shapes, x1 = .3, y0 = .4, y1 = 1.6, use = null){
    this.x1 = x1; this.y0 = y0; const nx = this.nx = Math.round(x1 * 2 / H) + 1, ny = this.ny = Math.round((y1 - y0) / H) + 1, F = this.F = new Float32Array(nx * ny).fill(-9), B = this.B = new Float32Array(nx * ny).fill(9);
    for (const S of shapes){ const { p, t } = S; for (let q = 0; q < t.length; q += 3){ const A = t[q], b = t[q + 1], c = t[q + 2]; if (use && !use(S, A)) continue;
      const ax = (p[A * 3] + x1) / H, ay = (p[A * 3 + 1] - y0) / H, az = p[A * 3 + 2], bx = (p[b * 3] + x1) / H, by = (p[b * 3 + 1] - y0) / H, bz = p[b * 3 + 2], cx = (p[c * 3] + x1) / H, cy = (p[c * 3 + 1] - y0) / H, cz = p[c * 3 + 2];
      const D = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(D) < 1e-9) continue;
      for (let j = Math.max(0, Math.ceil(Math.min(ay, by, cy))); j <= Math.min(ny - 1, Math.max(ay, by, cy)); j++) for (let i = Math.max(0, Math.ceil(Math.min(ax, bx, cx))); i <= Math.min(nx - 1, Math.max(ax, bx, cx)); i++){
        const u = ((i - ax) * (cy - ay) - (cx - ax) * (j - ay)) / D, v = ((bx - ax) * (j - ay) - (i - ax) * (by - ay)) / D; if (u < -1e-6 || v < -1e-6 || u + v > 1.000001) continue;
        const z = az + (bz - az) * u + (cz - az) * v, k = j * nx + i; if (z > F[k]) F[k] = z; if (z < B[k]) B[k] = z; } } }
    this.half = new Float32Array(ny); const m = (nx - 1) / 2;
    for (const [M, e] of [[F, -9], [B, 9]]){ let first = -1;
      for (let j = 0; j < ny; j++){ const r = j * nx; if (M[r + m] === e){ if (first >= 0) for (let i = 0; i < nx; i++) M[r + i] = M[r - nx + i]; continue; }
        for (let i = m + 1; i < nx; i++){ if (M[r + i] === e) M[r + i] = M[r + i - 1]; else if (e < 0) this.half[j] = Math.max(this.half[j], (i - m) * H); } for (let i = m - 1; i >= 0; i--) if (M[r + i] === e) M[r + i] = M[r + i + 1];
        if (first < 0){ first = j; for (let q = 0; q < j; q++) M.copyWithin(q * nx, r, r + nx); } } }
  }
  top(x){ let j = this.ny - 1; while (j > 0 && this.half[j] < x) j--; return this.y0 + j * H; }   // height of the shoulder line
  _at(M, x, y){ const { nx, ny } = this, a = Math.min(nx - 1.001, Math.max(0, (x + this.x1) / H)), b = Math.min(ny - 1.001, Math.max(0, (y - this.y0) / H)), i = a | 0, j = b | 0, u = a - i, v = b - j, k = j * nx + i; return (M[k] * (1 - u) + M[k + 1] * u) * (1 - v) + (M[k + nx] * (1 - u) + M[k + nx + 1] * u) * v; }
  front(x, y){ return this._at(this.F, x, y); } back(x, y){ return this._at(this.B, x, y); }
  width(y){ return this.half[Math.min(this.ny - 1, Math.max(0, Math.round((y - this.y0) / H)))] || .1; }
  smooth(x, y, d = .04, side = 1){ let z = -9; for (let k = -d; k <= d + 1e-6; k += d / 4) z = Math.max(z, side * (side > 0 ? this.front(x, y + k) : this.back(x, y + k))); return z * side; }
}
export class Tube {   // radius of a sleeve / leg around its axis, by height and angle (0 = outwards, + = to the front)
  constructor(shapes, cx, cz, sx, y0, y1, use){
    Object.assign(this, { cx, cz, sx, y0 }); const ny = this.ny = Math.ceil((y1 - y0) / H) + 1, na = this.na = 24, R = this.R = new Float32Array(ny * na);
    for (const S of shapes){ const { p, t } = S; for (let q = 0; q < t.length; q += 3){ const a = t[q] * 3, b = t[q + 1] * 3, c = t[q + 2] * 3; if (use && !use(S, t[q])) continue;
      for (const [u, v] of [[1, 0], [0, 1], [0, 0], [.33, .33], [.5, .5], [.5, 0], [0, .5]]){ const k = 1 - u - v, x = p[a] * u + p[b] * v + p[c] * k, y = p[a + 1] * u + p[b + 1] * v + p[c + 1] * k, z = p[a + 2] * u + p[b + 2] * v + p[c + 2] * k;
        const j = Math.round((y - y0) / H); if (j < 0 || j >= ny) continue; const dx = (x - cx) * sx, dz = z - cz, i = Math.round((Math.atan2(dz, dx) / (Math.PI * 2) + 1) * na) % na; R[j * na + i] = Math.max(R[j * na + i], Math.hypot(dx, dz)); } } }
    for (let pass = 0; pass < 6; pass++) for (let j = 0; j < ny; j++) for (let i = 0; i < na; i++) if (!R[j * na + i]){ const c = [R[j * na + (i + 1) % na], R[j * na + (i + na - 1) % na], j ? R[(j - 1) * na + i] : 0, j < ny - 1 ? R[(j + 1) * na + i] : 0].filter(Boolean); if (c.length) R[j * na + i] = c.reduce((s, v) => s + v) / c.length; }
  }
  r(a, y){ const { na, ny, R } = this, f = (a / (Math.PI * 2) + 4) % 1 * na, i = f | 0, u = f - i, b = Math.min(ny - 1.001, Math.max(0, (y - this.y0) / H)), j = b | 0, v = b - j, g = (q, k) => R[q * na + k % na]; return (g(j, i) * (1 - u) + g(j, i + 1) * u) * (1 - v) + (g(j + 1, i) * (1 - u) + g(j + 1, i + 1) * u) * v; }
  at(a, y){ const r = this.r(a, y), c = Math.cos(a), s = Math.sin(a); return [this.cx + this.sx * c * r, y, this.cz + s * r, this.sx * c, 0, s]; }
}
// a point on the front (side 1) or back (side −1) of a relief, with its outward normal: [x, y, z, nx, ny, nz]
export function onBody(R, x, y, side = 1, smooth = 0){
  const f = (a, b) => smooth ? R.smooth(a, b, smooth, side) : side > 0 ? R.front(a, b) : R.back(a, b), z = f(x, y), e = .012;
  let gx = (f(x + e, y) - f(x - e, y)) / (2 * e), gy = (f(x, y + e) - f(x, y - e)) / (2 * e); gx = Math.max(-1.6, Math.min(1.6, gx)); gy = Math.max(-1.2, Math.min(1.2, gy)); const l = 1 / Math.hypot(gx, gy, 1); return [x, y, z, -gx * l * side, -gy * l * side, l * side];
}

// ---------- pieces that lie on the surface ----------
// at(u, v) → [x, y, z, nx, ny, nz]; u, v run 0–1. Raised by `th` with soft edges sunk into the cloth.
export function sheet(nu, nv, at, th = .003, off = 0){
  const W = nu + 3, p = [], t = [], uv = [];
  for (let j = -1; j <= nv + 1; j++) for (let i = -1; i <= nu + 1; i++){ const e = i < 0 || j < 0 || i > nu || j > nv, a = at(Math.min(1, Math.max(0, i / nu)), Math.min(1, Math.max(0, j / nv))), h = e ? off - .003 : off + th; p.push(a[0] + a[3] * h, a[1] + a[4] * h, a[2] + a[5] * h); uv.push(Math.min(1, Math.max(0, i / nu)), Math.min(1, Math.max(0, j / nv))); }
  for (let j = 0; j < nv + 2; j++) for (let i = 0; i < W - 1; i++){ const a = j * W + i, b = a + 1, c = a + W, d = c + 1; t.push(a, b, c, b, d, c); }
  return orient(p, t, uv, at(.5, .5));
}
// flat print (logo): follows the surface at a small distance; image upright when v goes up
export function decal(at, off = .004, n = 5){
  const p = [], t = [], uv = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++){ const a = at(i / n, j / n); p.push(a[0] + a[3] * off, a[1] + a[4] * off, a[2] + a[5] * off); uv.push(.015 + .97 * i / n, .015 + .97 * j / n); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++){ const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; t.push(a, b, c, b, d, c); }
  return orient(p, t, uv, at(.5, .5));
}
function orient(p, t, uv, m){   // the outside has to face along the surface normal
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(t); g.computeVertexNormals();
  const n = g.attributes.normal; let d = 0; for (let k = 0; k < n.count; k++) d += n.getX(k) * m[3] + n.getY(k) * m[4] + n.getZ(k) * m[5];
  if (d < 0){ for (let i = 0; i < t.length; i += 3){ const a = t[i]; t[i] = t[i + 1]; t[i + 1] = a; } g.setIndex(t); g.computeVertexNormals(); }
  return g;
}
// a band of width w along a path of [x, y] or [x, y, side] points on the body
export function strap(R, path, w, th = .004, off = 0, step = .025, smooth = 0){
  const pts = []; for (let i = 0; i < path.length - 1; i++){ const a = path[i], b = path[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let k = 0; k < n; k++) pts.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, k ? (a[2] ?? 1) : (a[2] ?? 1)]); } pts.push([path.at(-1)[0], path.at(-1)[1], path.at(-1)[2] ?? 1]);
  const N = pts.length - 1, nu = Math.max(1, Math.ceil(w / .02)), dir = pts.map((_, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return l < 1e-5 ? null : [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
  for (let i = 1; i <= N; i++) if (dir[i] && dir[i - 1] && dir[i][0] * dir[i - 1][0] + dir[i][1] * dir[i - 1][1] < -.5) dir[i] = dir[i].map(v => -v); for (let i = 0; i <= N; i++) dir[i] ||= dir[i - 1] || dir[i + 1] || [0, 1];
  const g = sheet(nu, N, (u, v) => { const i = Math.round(v * N), q = pts[i], d = dir[i], o = (u - .5) * w; return onBody(R, q[0] + d[1] * o, q[1] - d[0] * o, q[2], smooth); }, th, off); return g;
}
