// Steam, smoke, breath, sparks and flying crumbs of the whole market in ONE draw call (v10.50.1).
// The GPU moves every particle; the CPU only writes a particle once, when it is born.
import * as THREE from 'three';

const MAX = 384;
let head = 0, now = 0, pts = null, A = null, lo = MAX, hi = -1, rate = 1;
const v = new THREE.Vector3(), rnd = (a, b) => a + Math.random() * (b - a);
function emit(x, y, z, vx, vy, vz, life, s0, s1, r, g, b, alpha, kind){
  if (!pts || rate <= 0) return; const i = head; head = (head + 1) % MAX; lo = Math.min(lo, i); hi = Math.max(hi, i);
  A.position.setXYZ(i, x, y, z); A.aV.setXYZW(i, vx, vy, vz, kind); A.aL.setXYZW(i, now, life, s0, s1); A.aC.setXYZW(i, r, g, b, alpha);
}
export const FX = {
  init(scene){
    const geo = new THREE.BufferGeometry(); A = {}; for (const [n, k] of [['position', 3], ['aV', 4], ['aL', 4], ['aC', 4]]){ const a = A[n] = new THREE.BufferAttribute(new Float32Array(MAX * k), k); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(n, a); }
    for (let i = 0; i < MAX; i++) A.aL.setXYZW(i, -99, 1, 0, 0);
    A.aC.onUpload(() => { lo = MAX; hi = -1; });   // written range is forgotten only once it really is on the graphics card
    const mat = new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uS: { value: 500 }, uLight: { value: 1 } },
      // aV.w = kind: 0 soft puff (rises, slows down, drifts), 1 spark (glows, wobbles), 2 crumb (falls)
      vertexShader: `uniform float uT, uS; attribute vec4 aV, aL, aC; varying vec4 vC; varying float vK;
        void main(){ float a = uT - aL.x, k = a / aL.y; vK = aV.w;
          if (k < 0. || k >= 1.){ gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; return; }
          float drag = aV.w > 1.5 ? a : (1. - exp(-a * 1.6)) / 1.6; vec3 q = position + aV.xyz * drag;
          if (aV.w < .5){ q.x += sin(a * 1.7 + position.z * 9.) * .035 * a; q.y += a * a * .015; }
          else if (aV.w < 1.5) q.xz += vec2(sin(a * 5. + position.x * 40.), cos(a * 4. + position.x * 70.)) * .05 * a;
          else q.y -= 2.6 * a * a;
          vec4 mv = modelViewMatrix * vec4(q, 1.); gl_Position = projectionMatrix * mv;
          gl_PointSize = min(mix(aL.z, aL.w, sqrt(k)) * uS / max(.1, -mv.z), uS * .5);
          vC = aC; vC.a *= aV.w < .5 ? smoothstep(0., .18, k) * (1. - k) * (1. - k) * 1.6 * smoothstep(.18, .6, -mv.z) : 1. - k * k; }`,
      fragmentShader: `uniform float uLight; varying vec4 vC; varying float vK;
        void main(){ float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard;
          float f = vK < .5 ? (1. - d) * (1. - d) * (1. + d) : 1. - smoothstep(.45, 1., d); float a = vC.a * f; if (a < .004) discard;
          gl_FragColor = vec4(vC.rgb * (vK < .5 ? uLight : 1.), a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      transparent: true, depthWrite: false,
    });
    pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 6; pts.userData.dynamic = true; scene.add(pts); this.points = pts;
  },
  // q: 'potato' → off, phones and Nízká → fewer particles
  quality(q, touch){ rate = q === 'potato' ? 0 : q === 'low' || touch ? .55 : 1; if (pts) pts.visible = rate > 0; },
  day(on){ if (pts) pts.material.uniforms.uLight.value = on ? 1 : .62; },
  update(t, scale){ now = t; if (!pts) return; const u = pts.material.uniforms; u.uT.value = t; u.uS.value = scale;
    if (hi >= lo){ for (const n in A){ const a = A[n]; a.clearUpdateRanges(); a.addUpdateRange(lo * a.itemSize, (hi - lo + 1) * a.itemSize); a.needsUpdate = true; } } },
  breath(p, dx, dz, k = 1){ if (Math.random() > rate) return; const l = Math.hypot(dx, dz) || 1; for (let i = 0; i < 2; i++) emit(p.x, p.y, p.z, dx / l * rnd(.22, .34) * k, rnd(.02, .07), dz / l * rnd(.22, .34) * k, rnd(1.1, 1.7), .035, .2 * k, .9, .94, 1, .42, 0); },
  // steady column: call every frame, n = puffs per second
  steam(dt, x, y, z, o = {}){ const n = (o.n ?? 6) * rate * dt; if (Math.random() > n) return; const r = o.r ?? .06, c = o.c ?? .92; emit(x + rnd(-r, r), y, z + rnd(-r, r) * .7, rnd(-.02, .02), rnd(.1, .2) * (o.v ?? 1), rnd(-.02, .02), rnd(1.2, 2.2), o.s0 ?? .05, o.s1 ?? .26, c, c, c * 1.02, (o.a ?? .13) * 2.6, 0); },
  smoke(dt, x, y, z, o = {}){ this.steam(dt, x, y, z, { n: 16, c: .1, a: .3, s0: .08, s1: .42, v: 1.7, ...o }); },
  puff(x, y, z, n = 8, o = {}){ const c = o.c || [.97, .95, .9]; for (let i = 0; i < n * Math.max(.5, rate); i++){ const a = Math.random() * 6.28, s = rnd(.05, .22) * (o.s ?? 1); emit(x, y, z, Math.cos(a) * s, rnd(.02, .16), Math.sin(a) * s, rnd(.5, 1), .03, o.s1 ?? .13, ...c, o.a ?? .45, 0); } },
  sparks(dt, x, y, z, n = 4){ if (Math.random() > n * rate * dt) return; emit(x + rnd(-.13, .13), y, z + rnd(-.13, .13), rnd(-.12, .12), rnd(.5, 1.1), rnd(-.12, .12), rnd(1, 2.2), .034, .012, 3, 1.3, .35, 1, 1); },
  crumbs(x, y, z, n, c){ for (let i = 0; i < n * Math.max(.5, rate); i++) emit(x + rnd(-.05, .05), y, z + rnd(-.04, .04), rnd(-.25, .25), rnd(.25, .7), rnd(-.2, .2), rnd(.3, .5), .011, .007, ...c, 1, 2); },
};
