// Character motion (v10.50.1): feet are planted by inverse kinematics and the step length follows the real speed, so nobody slides;
// hands reach for real points in space (counter, mouth, pocket, till…); every movement is blended in and out.
import * as THREE from 'three';
import { FX } from './fx.js';

const TAU = Math.PI * 2, { cos, sin, abs, min, max, hypot, acos, atan2, asin } = Math;
const cl = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const wrap = a => atan2(sin(a), cos(a)), frac = x => x - Math.floor(x), damp = (r, dt) => 1 - Math.exp(-r * dt);
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const HEEL = .05, TOE = .125;                    // where the shoe rolls, measured from the ankle
const v = new THREE.Vector3(), w = new THREE.Vector3(), D = new THREE.Vector3(), Pl = new THREE.Vector3(), X = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), hq = new THREE.Quaternion();
const E = new THREE.Euler(), M = new THREE.Matrix4(), M0 = new THREE.Matrix4(), F = { z: 0, y: 0, p: 0 };

// one foot through one step cycle: u = 0 heel strike → st toe-off → 1; reach = how far it goes (front, back)
function footPath(u, st, front, back, run, lift){
  let p, z, y = 0;
  if (u < st){ const s = u / st; z = lerp(front, -back, s); p = s < .16 ? lerp(-.28, 0, ss(0, .16, s)) : .78 * ss(.52, 1, s) ** 1.4; }
  else { const s = (u - st) / (1 - st), e = s * s * (3 - 2 * s); z = lerp(-back, front, e); p = s < .5 ? lerp(.78, .1 + .5 * run, ss(0, .5, s)) : lerp(.1 + .5 * run, -.28, ss(.5, 1, s)); y = sin(Math.PI * s) * (.045 + .2 * run); }
  p *= lift;
  F.p = p; F.y = y * lift + (p > 0 ? .085 * (cos(p) - 1) + TOE * sin(p) : .085 * (cos(p) - 1) - HEEL * sin(p)); F.z = z + (p > 0 ? .085 * sin(p) + TOE * (1 - cos(p)) : .085 * sin(p) - HEEL * (1 - cos(p)));
  return F;
}

// what the hands, head and back do in every gesture. Points are metres in the body's own frame (x = left, y = up from the ground, z = forward)
const swing = (t, f) => sin(t * f);
export const ACT = {
  wave: (o, t) => { o.R.set(-.4 + swing(t, 9.5) * .085, 1.72, .14); o.r = 1; o.poleR = -1.4; o.hz = .08; o.brow = .2; o.browY = .003; o.mw = 1.2; },
  happy: (o, t, m) => { o.brow = .3; o.browY = .004; o.mw = 1.35; o.mo = 1.2; o.dy = -.012 * abs(swing(t, 6)); o.hz = swing(t, 3) * .05; o.hx = -.05;
    if (m.bagL && !m.c.holding){ o.r = 1; o.R.set(-.24, 1.5 + abs(swing(t, 6)) * .05, .2); } else if (m.c.holding){ o.l = 1; o.L.set(.2, 1.36 + abs(swing(t, 6)) * .04, .27); } else { const k = abs(swing(t, 8)) * .075; o.r = o.l = 1; o.R.set(-.045 - k, 1.27, .29); o.L.set(.045 + k, 1.29, .29); } },
  think: (o, t) => { o.r = 1; o.R.set(-.035, 1.475, .17); if (!o.hold){ o.l = 1; o.L.set(-.09, 1.17, .2); } o.hz = .1; o.hx = -.07; o.hy = sin(t * .9) * .18; o.brow = .25; },
  angry: (o, t) => { o.brow = -.45; o.browY = -.004; o.mo = .9; o.mw = .8; o.r = 1; o.R.set(-.16, 1.34 + swing(t, 9) * .045, .43); o.l = 1; o.L.set(.27, 1.02, .05); o.poleL = 1.6; o.bx = .07; o.hy = swing(t, 6) * .07; },
  shock: (o, t) => { o.brow = .35; o.browY = .006; o.mo = 2.8; o.mw = .7; o.r = o.l = 1; o.R.set(-.1, 1.53, .13); o.L.set(.1, 1.53, .13); o.bx = -.07; o.hx = -.06; },
  eat: (o, t, m, d) => { const u = t / d, up = ss(0, .28, u) * (1 - ss(.5, .72, u)); o.r = 1; o.R.set(lerp(-.13, -.035, up), lerp(1.17, 1.43, up), lerp(.27, .19, up)); o.tilt = up * .55; o.hx = up * .12 + (u > .45 ? swing(t, 11) * .025 : 0); o.mo = up > .6 ? 2 : u > .45 ? .8 + abs(swing(t, 11)) * .6 : .3; },
  nod: (o, t) => { o.hx = .1 + swing(t, 8) * .11; o.brow = .15; o.mw = 1.15; },
  no: (o, t) => { o.hy = swing(t, 8) * .24; o.brow = -.15; },
  take: (o, t, m) => { m.reach(o, 'R', m.c.reachAt); o.bx = .12; o.hx = .1; },
  give: (o, t, m) => { m.reach(o, m.c.holding && !m.bagL ? 'L' : 'R', m.c.reachAt); o.bx = .08; o.mw = 1.2; },
  pay: (o, t, m) => { m.reach(o, m.c.holding && !m.bagL ? 'L' : 'R', m.c.reachAt); o.bx = .1; o.hx = .14; },
  // small things people do while they stand in the cold
  rub: (o, t) => { const k = swing(t, 10) * .035; o.r = o.l = 1; o.R.set(-.022, 1.2 + k, .27); o.L.set(.022, 1.2 - k, .27); o.hx = .06; o.by = 0; },
  blow: (o, t, m) => { o.r = o.l = 1; o.R.set(-.04, 1.475, .19); o.L.set(.04, 1.475, .19); o.hx = .1; if (t - (m.blown || 0) > .9 || t < (m.blown || 0)){ m.blown = t; m.breath(1.5); } },
  cross: (o, t) => { o.r = o.l = 1; o.R.set(.1, 1.215, .235); o.L.set(-.1, 1.165, .2); o.poleR = -.9; o.poleL = .9; o.hy = sin(t * .8) * .22; },
  watch: (o, t) => { o.l = 1; o.L.set(-.02, 1.28, .27); o.poleL = 1.2; o.hx = .26; o.hy = .06; o.brow = -.1; },
  around: (o, t) => { o.hy = sin(t * 1.15) * .75; o.hx = -.05 + sin(t * .7) * .05; o.by = sin(t * 1.15 - .3) * .12; },
  stamp: (o, t) => { o.stamp = 1; o.r = o.l = .7; o.R.set(-.11, 1.12, .25); o.L.set(.11, 1.12, .25); },
  stretch: (o, t) => { o.bx = -.1; o.hx = -.12; o.r = o.l = 1; o.R.set(-.25, 1.02, -.04); o.L.set(.25, 1.02, -.04); o.poleR = -1.4; o.poleL = 1.4; },
};
const IDLE = ['rub', 'blow', 'cross', 'around', 'around', 'stamp', 'watch', 'stretch'], IDLE_HELD = ['around', 'nod', 'eat'], IDLE_BAG = ['around', 'blow', 'stamp'];
const IDLE_D = { rub: 2.6, blow: 2.2, cross: 7, around: 5, stamp: 2.6, watch: 1.8, stretch: 1.6, nod: .8, eat: 2.4 };

export class Motion {
  constructor(c){
    this.c = c; const b = c.b, r = c.rest, L = c.look, age = L.age, kid = age === 'child';
    this.l1 = -r.shinL.y; this.l2 = -r.footL.y; this.a1 = -r.foreL.y; this.a2 = -r.handL.y;
    this.hipY = r.hips.y; this.hx = r.thighL.x; this.ph = Math.random(); this.t = Math.random() * 50;
    this.vz = this.vx = this.om = this.g = this.run = 0; this.px = null; this.ws = 0; this.wsT = 0; this.wsG = Math.random() < .5 ? .7 : -.7;
    this.stride = rnd(.94, 1.07) * (age === 'senior' ? .84 : 1); this.arm = rnd(.75, 1.15) * (age === 'senior' ? .7 : kid ? 1.25 : 1); this.stoop = age === 'senior' ? .07 : rnd(0, .03); this.sway = L.female ? 1.35 : .9;
    const ty = L.top.type; this.wide = (['puffer', 'ski', 'parka', 'longpuffer', 'snowsuit', 'quilted', 'cropped'].includes(ty) ? .1 : .03) + max(0, L.girth - 1) * .25;
    this.bagL = L.bag === 'paper' || L.bag === 'tote'; this.fat = this.wide > .08 ? .035 : 0;
    this.o = { R: new THREE.Vector3(), L: new THREE.Vector3() }; this.sR = new THREE.Vector3(-.15, 1.1, .2); this.sL = new THREE.Vector3(.15, 1.1, .2);
    this.wr = this.wl = 0; this.pr = -.3; this.pl = .3; this.s = { bx: 0, by: 0, hx: 0, hy: 0, hz: 0, dy: 0, tilt: 0 }; this.idle = null; this.idleT = rnd(2, 9); this.look = { y: 0, x: 0 }; this.br = rnd(1, 4); this.lx = this.lz = 0; this.stepL = this.stepR = 0;
  }
  // world point → body frame of the chest, kept within arm's length
  reach(o, side, p){ if (!p) return; const b = this.c.b.chest, t = o[side]; b.worldToLocal(t.copy(p)); t.y += 1.28; o[side === 'R' ? 'r' : 'l'] = 1; }
  breath(k = 1){ if (!this.near) return; const e = this.c.b.head.matrixWorld.elements; v.set(0, .03, .13).applyMatrix4(this.c.b.head.matrixWorld); FX.breath(v, e[8], e[10], k); }
  // the leg: hip, knee and ankle bend so that the ankle lands exactly on (x, y, z) of the body frame
  leg(th, sh, ft, side, x, y, z, pitch, hips){
    D.set(x, y, z).sub(hips.position); D.applyQuaternion(qa.copy(hips.quaternion).invert()); D.x -= side * this.hx; D.y += .03;
    const L = cl(D.length(), .3, (this.l1 + this.l2) * .9985), k = acos(cl((L * L - this.l1 ** 2 - this.l2 ** 2) / (2 * this.l1 * this.l2), -1, 1)), be = atan2(this.l2 * sin(k), this.l1 + this.l2 * cos(k)), a = atan2(D.z, -D.y), f = asin(cl(D.x / L / cos(be), -.6, .6));
    th.rotation.set(-a - be, 0, f); sh.rotation.x = k; ft.rotation.set(pitch + a + be - k - hips.rotation.x, side * .11 - hips.rotation.y, -f - hips.rotation.z);
  }
  // the arm: wrist to point p of the body frame; pole = how far the elbow sticks out to the side
  armTo(arm, p, pole, out){
    D.set(p.x - arm.position.x, p.y - 1.28 - arm.position.y, p.z - arm.position.z); const L = cl(D.length(), .14, (this.a1 + this.a2) * .995); D.normalize();
    const e = acos(cl((L * L - this.a1 ** 2 - this.a2 ** 2) / (2 * this.a1 * this.a2), -1, 1)), be = atan2(this.a2 * sin(e), this.a1 + this.a2 * cos(e));
    Pl.set(pole, -1, -.35); Pl.addScaledVector(D, -Pl.dot(D)).normalize(); X.crossVectors(D, Pl);
    M.makeBasis(X, D, Pl); const cb = cos(be), sb = sin(be); M0.set(1, 0, 0, 0, 0, -cb, sb, 0, 0, -sb, -cb, 0, 0, 0, 0, 1);   // inverse (= transpose) of the arm's own bend plane
    out.setFromRotationMatrix(M.multiply(M0)); return e;
  }
  pickIdle(){ const c = this.c; const list = c.holding ? IDLE_HELD : this.bagL ? IDLE_BAG : c.bored ? ['cross', 'watch', 'around', 'stamp'] : IDLE; let n; do n = pick(list); while (list.length > 2 && n === this.lastIdle); this.lastIdle = n; this.idle = { n, t: 0, d: IDLE_D[n] * rnd(.85, 1.25) }; }
  update(dt, near){
    const c = this.c, b = c.b, r = c.rest, o = this.o, s = this.s; this.near = near; this.t += dt; const t = this.t;
    // ----- real movement of the body since the last frame -----
    const g0 = c.group, H = c.look.height || 1, yaw = g0.rotation.y;
    if (this.px == null){ this.px = g0.position.x; this.pz = g0.position.z; this.yaw = yaw; }
    let vx = (g0.position.x - this.px) / dt / H, vz = (g0.position.z - this.pz) / dt / H, om = wrap(yaw - this.yaw) / dt; this.px = g0.position.x; this.pz = g0.position.z; this.yaw = yaw;
    if (hypot(vx, vz) > 9){ vx = vz = om = 0; }
    const sy = sin(yaw), cy = cos(yaw), k9 = damp(11, dt); this.vz += (vx * sy + vz * cy - this.vz) * k9; this.vx += (vx * cy - vz * sy - this.vx) * k9; this.om += (cl(om, -6, 6) - this.om) * k9;
    const sp = hypot(this.vx, this.vz), turn = ss(.5, 1.8, abs(this.om)) * (1 - ss(.1, .4, sp)), gT = max(ss(.06, .45, sp), turn * .8); this.g += (gT - this.g) * damp(gT > this.g ? 12 : 8, dt);
    const g = this.g < .004 ? 0 : this.g, still = 1 - g, run = ss(2.3, 3.3, sp), st = lerp(.61, .4, run), S = (.55 + .54 * min(sp, 2.6)) * this.stride;
    if (g) this.ph = frac(this.ph + dt * max(sp / S, turn * 1.35, .5 * g)); const u = this.ph, a = u * TAU;
    // ----- gesture -----
    o.r = o.l = 0; o.poleR = -.35; o.poleL = .35; o.bx = o.by = o.hx = o.hy = o.hz = o.dy = o.tilt = o.stamp = o.brow = o.browY = 0; o.mw = 1; o.mo = 0; o.hold = c.holding;
    const talking = c.speaking > 0; let act = null;
    if (c.holding && !c.working){ o.r = 1; o.R.set(-.135, 1.16 + g * sin(a * 2) * .012, .27 + this.fat); }
    if (c.emoteT > 0 && ACT[c.emote]){ act = c.emote; const T = c.emoteD - c.emoteT; if (c.emoteT > .22 || act === 'eat') ACT[act](o, T, this, c.emoteD); this.idle = null; c.emoteT -= dt; if (c.emoteT <= 0){ c.emote = null; if (c.next){ const [e, d] = c.next; c.next = null; c.setEmote(e, d); } } }
    else if (c.working) this.work(o, t);
    else if (talking && still > .5){   // hands join in while speaking
      const q = sin(t * 2.1) * .5 + sin(t * 3.7 + 1) * .5; o.l = .85; o.L.set(.17 + q * .05, 1.17 + max(0, sin(t * 2.6)) * .09, .29); if (!c.holding && sin(t * .8 + 2) > -.2){ o.r = .85; o.R.set(-.17 + q * .04, 1.16 + max(0, sin(t * 2.2 + 2)) * .1, .28); }
    } else if (this.idle){ const i = this.idle; i.t += dt; if (still < .6 || i.t > i.d) { this.idle = null; this.idleT = rnd(3, 11); } else if (i.t < i.d - .25) ACT[i.n](o, i.t, this, i.d); }
    else if (near && still > .95 && !c.noIdle && (this.idleT -= dt) < 0) this.pickIdle();
    if (this.bagL) o.l = 0;   // a shopping bag hangs from the left hand
    if (c.link === 1){ o.l = 1; o.L.set(.275, .93, .015 + cos(a) * .05 * g); o.poleL = .1; } else if (c.link === -1){ o.r = 1; o.R.set(-.275, .93, .015 + cos(a) * .05 * g); o.poleR = -.1; }
    const k = damp(9, dt), kf = damp(15, dt); for (const n in s) s[n] += (o[n] - s[n]) * k;
    // ----- head: talks, looks at people, keeps level while walking -----
    let mo = .25 + sin(t * 1.3) * .05, tx = 0, tz = 0;
    if (talking){ c.speaking -= dt; mo = .8 + abs(sin(t * 14)) * 2.2 * (.6 + .4 * sin(t * 3.1)); tx = sin(t * 4.5) * .045 + sin(t * 1.9) * .03; tz = sin(t * 2.3) * .035; }
    let ly = 0, lx = 0;
    if (c.lookTarget){ v.set(0, .06, 0).applyMatrix4(b.head.matrixWorld); const q = wrap(atan2(c.lookTarget.x - v.x, c.lookTarget.z - v.z) - yaw); if (abs(q) < 1.75){ ly = cl(q, -1.05, 1.05); lx = cl(-atan2(c.lookTarget.y - v.y, hypot(c.lookTarget.x - v.x, c.lookTarget.z - v.z)), -.45, .5); } }
    else if (!act && near) ly = (sin(t * .37) + sin(t * .83 + 2)) * .07;
    this.look.y += (ly - this.look.y) * damp(5.5, dt); this.look.x += (lx - this.look.x) * damp(5.5, dt);
    // ----- pelvis: weight goes from leg to leg, breathing -----
    if ((this.wsT -= dt) < 0){ this.wsT = rnd(3.5, 9); this.wsG = -Math.sign(this.wsG) * rnd(.45, 1); }
    this.ws += (this.wsG * (c.working ? .35 : 1) - this.ws) * damp(2.4, dt); const ws = this.ws * still, br = sin(t * 1.65), sL = cos(a - st * Math.PI), hips = b.hips;
    hips.position.set(ws * .034 + sL * .017 * g * this.sway, this.hipY - .007 - abs(ws) * .009 - g * (.02 + .018 * cos(2 * a - .75) + .035 * run) + s.dy + br * .0015 * still, r.hips.z + run * .03);
    const py = -cos(a) * (.09 + .05 * run) * g; hips.rotation.set(s.bx * .25 + run * .06, py, ws * .045 + sL * .03 * g * this.sway);
    b.spine.rotation.set(this.stoop + s.bx * .55 + g * (.02 + .012 * cos(2 * a)) + run * .1, s.by * .5 - py * .7 + this.look.y * .1 * still, -ws * .055 - sL * .03 * g);
    b.chest.rotation.set(s.bx * .35 - br * .011, s.by * .5 - py * 1.25, ws * .022 - sL * .012 * g);
    const tw = hips.rotation.y + b.spine.rotation.y + b.chest.rotation.y - s.by - this.look.y * .1 * still, lean = hips.rotation.x + b.spine.rotation.x + b.chest.rotation.x;
    b.neck.rotation.set(-lean * .45 + this.look.x * .4, this.look.y * .4 - tw * .5, 0);
    b.head.rotation.set(-lean * .4 + this.look.x * .5 + s.hx + tx - g * .012 * cos(2 * a - .5), this.look.y * .5 + s.hy - tw * .5, s.hz + tz + ws * .012);
    // ----- legs -----
    const T = sp > .02 ? S / sp : 0, cz = this.vz * T * st, cx = this.vx * T * st, lift = g * (sp > .06 ? cl(.35 + .65 * abs(this.vz) / max(.3, sp), 0, 1) * ss(.0, .7, sp + turn * .5) : .5), sg = this.vz < -.05 ? 0 : 1;
    for (let i = 0; i < 2; i++){
      const side = i ? -1 : 1, uu = i ? frac(u + .5) : u, fr = cz * lerp(.42, .3, run), f = footPath(uu, st, fr, cz - fr, run, lift);
      const free = max(0, -side * ws), z0 = free * .055, x0 = this.hx * lerp(1.06, .62, g) + free * .022; let ty = 0;
      if (o.stamp && still > .5) ty = max(0, sin(t * 9 + i * Math.PI)) ** .7 * .055; const key = i ? 'stepR' : 'stepL'; this[key] += (ty - this[key]) * min(1, dt * 22);
      const lat = uu < st ? lerp(.5, -.5, uu / st) : lerp(-.5, .5, ss(0, 1, (uu - st) / (1 - st)));
      this.leg(b[i ? 'thighR' : 'thighL'], b[i ? 'shinR' : 'shinL'], b[i ? 'footR' : 'footL'], side, side * x0 + cx * lat * g, .085 + f.y * (sg ? 1 : .6) + this[key], r.footL.z + z0 * still + f.z * g, f.p * sg, hips);
    }
    // ----- arms: natural swing underneath, the reaching hand on top -----
    const amp = (.2 + .16 * min(sp, 2)) * this.arm * g, wd = .11 + this.wide, e0 = .16 + g * .12 + run * 1.15; this.wr += (o.r - this.wr) * k; this.wl += (o.l - this.wl) * k;
    if (o.r) this.sR.lerp(o.R, this.wr < .06 ? 1 : kf); if (o.l) this.sL.lerp(o.L, this.wl < .06 ? 1 : kf); this.pr += (o.poleR - this.pr) * k; this.pl += (o.poleL - this.pl) * k;
    for (let i = 0; i < 2; i++){
      const R = i === 1, sd = R ? -1 : 1, q = cos(a - .25) * sd, arm = b[R ? 'armR' : 'armL'], fore = b[R ? 'foreR' : 'foreL'], hand = b[R ? 'handR' : 'handL'], wt = R ? this.wr : this.wl;
      E.set(q * amp + .03 - run * .2 - br * .006, 0, sd * (wd + br * .006) - ws * .02); arm.quaternion.setFromEuler(E); let el = e0 + max(0, -q) * amp * .75 + sin(t * .9 + i) * .012;
      if (wt > .01){ el = lerp(el, this.armTo(arm, R ? this.sR : this.sL, R ? this.pr : this.pl, qb), wt); arm.quaternion.slerp(qb, wt); }
      fore.rotation.x = -el; hand.rotation.x = -.08 - q * .1 * g; hand.rotation.z = 0;
    }
    if (c.hand.children.length){   // whatever is carried stays upright, however the arm moves
      hq.copy(b.chest.quaternion).premultiply(b.spine.quaternion).premultiply(hips.quaternion).multiply(b.armR.quaternion).multiply(b.foreR.quaternion).multiply(b.handR.quaternion).invert(); c.hand.quaternion.copy(hq.multiply(qa.setFromEuler(E.set(-s.tilt + sin(a * 2) * .03 * g, 0, 0)))); }
    // ----- face -----
    c.blink -= dt; if (c.blink < -.13) c.blink = rnd(1.8, 5.8); mo = max(mo, o.mo);
    this.mw = lerp(this.mw ?? 1, o.mw, k); this.bw = lerp(this.bw || 0, o.brow, k); this.bh = lerp(this.bh || 0, o.browY, k);
    b.mouth.scale.set(this.mw, 1 + (mo - .25) * 1.6, 1); b.lidL.rotation.x = b.lidR.rotation.x = c.blink < 0 ? 1.25 * sin(Math.PI * cl(-c.blink / .13, 0, 1)) : 0;
    b.browL.rotation.z = this.bw; b.browR.rotation.z = -this.bw; b.browL.position.y = r.browL.y + this.bh; b.browR.position.y = r.browR.y + this.bh;
    if (near && (this.br -= dt) < 0){ this.br = talking ? rnd(.7, 1.3) : rnd(2.6, 4.6) / (1 + g * .5); this.breath(talking ? .8 : 1); }
  }
  // working at a machine: c.task = { n: what, p: world point of the work }
  work(o, t){
    const T = this.c.task, p = T?.p; o.r = o.l = 1; o.hx = .16; o.bx = .1;
    const at = (side, x, y, z) => { if (!p){ o[side].set((side === 'R' ? -.13 : .13) + x, 1.1 + y, .36 + z); return; } w.set(x * -cos(this.yaw), y, 0).addScaledVector(v.set(sin(this.yaw), 0, cos(this.yaw)), z); w.x += x * 2 * cos(this.yaw); w.z -= x * sin(this.yaw); this.reach(o, side, w.add(p)); };
    switch (T?.n){
      case 'crank': { const a = t * 5; at('R', -.12, .12 + cos(a) * .1, -.05 + sin(a) * .1); at('L', .16, 0, -.08); o.bx = .13 + sin(a) * .03; o.by = cos(a) * .04; break; }
      case 'fry': at('R', -.05 + cos(t * 3) * .06, .13, -.06 + sin(t * 3) * .05); at('L', .17, .02, -.16); o.hx = .24; break;
      case 'pan': { const q = frac(t * .9), i = Math.floor(t * .9) % 5; at('R', -.12 + i * .055, .1 + sin(Math.PI * q) * .05, -.05 + (i % 2) * .06); at('L', .2, .03, -.17); o.hx = .26; break; }
      case 'sugar': { const k = sin(t * 6); at('R', -.1, .1 + max(0, k) * .05, -.04 + k * .04); at('L', .1, .1 + max(0, -k) * .05, -.04 - k * .04); o.by = k * .04; o.hx = .24; break; }
      case 'kakao': at('R', -.05, .28 - ss(0, .3, frac(t * .22)) * (1 - ss(.75, 1, frac(t * .22))) * .06, -.1); at('L', .04, .07, -.08); break;
      case 'krapfen': { const k = sin(t * 2.2); at('R', -.09, .13 + k * .04, -.08 + max(0, k) * .1); at('L', .13, .05, -.14); break; }
      case 'till': { const q = sin(t * 9); at('R', -.05 + sin(t * 2.7) * .05, .15 + max(0, q) * .025, -.08); at('L', .15, .05, -.16); o.hx = .2; break; }
      default: { const k = sin(t * 5); at('R', cos(t * 5) * .04, k * .02, k * .03); at('L', 0, -k * .015, -k * .03); }
    }
  }
}
