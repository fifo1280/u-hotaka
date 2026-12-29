// v11: the pouring show – the food goes from the hand to its holder, the jug lifts, tilts, a glossy stream zigzags over the food,
// the sauce front creeps down, the last drops fall, the jug goes home and the food back to the hand.
import * as THREE from 'three';
import { itemMesh, setFlow, SAUCE, coneTips } from './food.js';
import { CONE_SPOT, BOAT_SPOT, KR_SPOT } from './equipment.js';
import { Audio } from './audio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), seg = (k, a, b) => Math.min(1, Math.max(0, (k - a) / (b - a))), ease = k => k * k * (3 - 2 * k), out = k => 1 - (1 - k) ** 3;
const HAND = V(.1, .06, .5), a_ = V(), b_ = V(), t_ = V();
const spoutAt = (jug, tilt, to, y) => { const s = jug.userData.spout, c = Math.cos(tilt), n = Math.sin(tilt); jug.rotation.set(0, 0, tilt); return a_.set(to.x - (s.x * c - s.y * n), y - (s.x * n + s.y * c), to.z); };
// path through points, constant share of time for each leg, rounded
const along = (pts, u, o) => { const x = Math.min(.9999, Math.max(0, u)) * (pts.length - 1), i = x | 0; return o.lerpVectors(pts[i], pts[i + 1], ease(x - i)); };

export class Pour {
  constructor(game, key, item, v){
    this.g = game; this.key = key; this.v = v; this.st = game.stall.stations[key].obj; this.A = this.st.userData.anim; this.last = 0; this.t = 0; this.fired = {};
    this.mesh = itemMesh({ ...item, v }); this.mesh.userData.dynamic = true; this.st.add(this.mesh); setFlow(this.mesh, 0);
    this.ex = this.mesh.userData.extras.map(e => ({ e, y: e.position.y, s: e.scale.x }));
    const cone = key === 'cone', kr = key === 'sugar'; this.spot = cone ? CONE_SPOT : kr ? KR_SPOT : BOAT_SPOT;
    if (cone){ const T = coneTips(), O = [0, 4, 1, 3, 2, 5]; this.top = .275; this.path = [...O.map(i => T[i]), V(-.014, 0, -.01), V(.012, 0, .012), V(-.012, 0, .012), T[0], V(.004, 0, -.004)]; }
    else if (kr){ this.top = .1; this.path = [V(-.06, 0, .01), V(-.02, 0, -.012), V(.03, 0, .012), V(.065, 0, -.008), V(.02, 0, .01), V(-.045, 0, -.008), V(0, 0, 0)]; }
    else { this.top = .042; this.path = [V(-.04, 0, .018), V(-.032, 0, -.02), V(-.018, 0, .02), V(-.006, 0, -.02), V(.008, 0, .02), V(.02, 0, -.02), V(.032, 0, .018), V(.041, 0, -.012), V(.012, 0, .003)]; }
    this.jug = kr ? this.A.shaker : v === 'none' ? null : this.A.jugs.find((j, i) => i === (cone ? ['cokolada', 'bila', 'nutella', 'oreo', 'karamel'] : ['nutella', 'jahody', 'cukr']).indexOf(v));
    if (this.jug) this.rest = (this.jug.userData.rest ??= this.jug.position.clone());
    this.dry = kr || v === 'cukr'; this.stream = this.st.userData.stream; this.spr = this.st.userData.sprinkle; if (this.stream && !this.dry && this.jug) this.stream.color(SAUCE[v]);
    game.heldMesh && (game.heldMesh.visible = false);
    const s = game.stall.stations[key], F = game.player.focus; this.F = F;                                                              // the camera leans in
    if (F){ const top = s.obj.position.y + this.spot.y + this.top * .72, x = s.x + this.spot.x, z = s.z + this.spot.z;
      game.player.focus = { key: F.key, pos: V(x - .13, top + (cone ? .13 : .19), z + (cone ? .33 : .24)), look: V(x + .02, top + (cone ? .015 : .04), z - .01) }; }
  }
  once(n, f){ if (!this.fired[n]){ this.fired[n] = 1; f(); } }
  step(k){
    const S = this.spot, m = this.mesh; if (!m.parent) return;
    const t = this.t = k * this.dur, inn = out(seg(k, 0, .13)), back = ease(seg(k, .9, 1));
    m.position.lerpVectors(HAND, S, inn).lerp(HAND, back); m.position.y += Math.sin(inn * Math.PI) * .05 + Math.sin(back * Math.PI) * .04; m.rotation.y = (1 - inn) * .7 + back * .5; m.rotation.x = (1 - inn) * -.35 - back * .3;
    if (inn >= 1) this.once('set', () => Audio.play('click'));
    if (this.jug) (this.dry ? this.sift : this.liquid).call(this, k, t);
    for (const { e, y, s } of this.ex){ const i = this.ex.findIndex(o => o.e === e), f = seg(k, .7 + i * .035, .8 + i * .035), b = f < .7 ? (f / .7) ** 2 : 1 - Math.sin((f - .7) / .3 * Math.PI) * .07; e.visible = f > 0; if (e.isInstancedMesh){ e.position.y = y; e.scale.setScalar(f > .3 ? s : 1e-4); } else e.position.y = y + (1 - b) * .075; }
    if (k >= .9 && this.F && this.g.player.focus) this.g.player.focus = this.F;
    if (k >= 1) this.end();
  }
  liquid(k, t){
    const S = this.spot, j = this.jug, up = ease(seg(k, .1, .25)), home = ease(seg(k, .8, .92)), w = up * (1 - home), pour = seg(k, .28, .7);
    along(this.path, pour, t_).multiplyScalar(1); const x = S.x + t_.x, z = S.z + t_.z, landY = S.y + this.top - .006 - (this.key === 'cone' ? Math.hypot(t_.x, t_.z) * .28 : Math.abs(t_.x) * .16);
    const over = ease(seg(k, .17, .28)) * (1 - ease(seg(k, .74, .84))), full = 1.14 + .2 * pour, tilt = full * over * (k > .7 ? 1 - .3 * seg(k, .7, .76) : 1), hover = S.y + this.top + .085 + .015 * Math.sin(pour * 9);
    const p = spoutAt(j, tilt, b_.set(x + .014, 0, z), hover); j.position.lerpVectors(this.rest, p, w); j.position.y += Math.sin(Math.min(1, w) * Math.PI) * .03;
    a_.copy(j.userData.spout).applyEuler(j.rotation).add(j.position); b_.set(x, landY, z);
    const head = seg(k, .255, .3), tail = seg(k, .715, .77); if (head > 0) this.once('snd', () => { Audio.play('pour'); }); if (k > .48) this.once('snd2', () => Audio.play('pour'));
    if (tail < 1 && head > 0) this.stream.set(a_, b_, t, head, tail, .55 + .45 * seg(k, .28, .36) - .35 * seg(k, .64, .73)); else this.stream.hide();
    setFlow(this.mesh, ease(seg(k, .3, .84)) * .35 + seg(k, .295, .86) * .65);
    if (this.v === 'oreo' && this.spr){ const q = seg(k, .64, .7) * (1 - seg(k, .82, .86)); this.spr.mesh.material.color.set('#211815'); q > .01 ? this.spr.set(b_.set(S.x, S.y + this.top + .12, S.z), S.y + this.top - .02, .028, t, q, 1, 2.4) : this.spr.hide(); }
  }
  // powdered sugar sieve / cinnamon-sugar shaker: tips over and is tapped
  sift(k, t){
    const S = this.spot, j = this.jug, w = ease(seg(k, .1, .26)) * (1 - ease(seg(k, .8, .92))), pour = seg(k, .27, .76), on = seg(k, .25, .3) * (1 - seg(k, .74, .8)); along(this.path, pour, t_);
    const tap = Math.abs(Math.sin(t * 15)) * on, h = this.top + .13 + tap * .014, x = S.x + t_.x * .7, z = S.z + t_.z * .7, tilt = 2.75 * ease(seg(k, .16, .28)) * (1 - ease(seg(k, .78, .88)));
    const H = .085, px = x + Math.sin(tilt) * H, py = S.y + h - Math.cos(tilt) * H; j.rotation.set(0, 0, tilt); j.position.lerpVectors(this.rest, a_.set(px, py, z), w); j.position.y += Math.sin(w * Math.PI) * .02;
    if (on > .5){ const n = (t * 2.4) | 0; if (n !== this.last){ this.last = n; Audio.play('shake'); } }
    this.spr.mesh.material.color.set(this.key === 'sugar' ? '#f0c898' : '#ffffff'); on > .01 ? this.spr.set(b_.set(x, S.y + h - .005, z), S.y + this.top * .8, .03, t, on, 1, 2.6) : this.spr.hide();
    if (this.key !== 'sugar') setFlow(this.mesh, seg(k, .3, .8)); else this.mesh.userData.dust?.(seg(k, .3, .78));
  }
  end(){ this.mesh.removeFromParent(); this.stream?.hide(); this.spr?.hide(); if (this.jug){ this.jug.position.copy(this.rest); this.jug.rotation.set(0, 0, 0); } if (this.F && this.g.player.focus) this.g.player.focus = this.F; if (this.g._pour === this) this.g._pour = null; if (this.g.heldMesh) this.g.heldMesh.visible = true; }
}
// start a pour as a busy job; `done` runs at the end
export function startPour(game, key, item, v, label, done){
  if (game.k.busy > 0) return; const dur = v === 'none' ? 1 : key === 'cone' ? 3.6 : key === 'sugar' ? 2.6 : 3.4, P = new Pour(game, key, item, v); P.dur = dur; game._pour = P;
  game.doBusy(dur, done, label, k => P.step(k));
}
