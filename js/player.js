// Player controller v3: first-person by default (V = third person), WASD / joystick, collisions, auto-walk, viewmodel arms
import * as THREE from 'three';

const R = .27;                       // player radius
const BOUNDS = [-17, 17, -12.5, 20.5];
const STALL = { x0: -3.25, x1: 3.25, z0: -1.55, z1: 1.55 }; // floor of the stall (raised .18)
const DOOR_OUT = new THREE.Vector3(-4.1, 0, 0), DOOR_IN = new THREE.Vector3(-2.75, 0, 0);
const v = new THREE.Vector3(), tmp = new THREE.Vector3();
const EYE = 1.6;

export const insideStall = p => p.x > STALL.x0 && p.x < STALL.x1 && p.z > STALL.z0 && p.z < STALL.z1;

export class Player {
  constructor(char, solids){
    this.char = char; this.solids = solids; this.pos = char.group.position;
    this.yaw = Math.PI;               // body facing (0 = +z)
    this.camYaw = 0; this.camPitch = .12; this.camDist = 2.6; this.mode = 'fp';
    this.keys = new Set(); this.joy = new THREE.Vector2(); this.path = null; this.locked = false; this.speed = 0;
    this.camPos = new THREE.Vector3(0, 2.4, 4); this.camLook = new THREE.Vector3();
    this.dyn = []; this.bob = 0; this.fp = null; this.arm = { work: 0, crank: null, t: 0 }; this.focus = null; this.fb = 0;
  }
  reset(x, z, yaw = Math.PI){ this.focus = null; this.fb = 0; this.pos.set(x, insideStall({ x, z }) ? .18 : 0, z); this.yaw = yaw; this.camYaw = yaw + Math.PI; this.camPitch = .12; this.path = null; this.snapCam = true; this.speed = 0; }
  // walk automatically to a point (through the stall door if needed)
  goTo(target, faceYaw, onArrive){
    const pts = [], tIn = insideStall(target), pIn = insideStall(this.pos);
    if (tIn && !pIn) pts.push(DOOR_OUT.clone(), DOOR_IN.clone());
    else if (!tIn && pIn) pts.push(DOOR_IN.clone(), DOOR_OUT.clone());
    pts.push(new THREE.Vector3(target.x, 0, target.z));
    this.path = { pts, faceYaw, onArrive, t: 0 };
  }
  inputDir(){
    const k = this.keys; let f = 0, s = 0;
    if (k.has('KeyW') || k.has('ArrowUp')) f += 1; if (k.has('KeyS') || k.has('ArrowDown')) f -= 1;
    if (k.has('KeyD')) s += 1; if (k.has('KeyA')) s -= 1;
    f += -this.joy.y; s += this.joy.x;
    const len = Math.hypot(f, s); if (len < .08) return null;
    const m = Math.min(1, len); f /= len; s /= len;
    const fw = tmp.set(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw));
    const dir = new THREE.Vector3(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw)).multiplyScalar(s).addScaledVector(fw, f);
    return dir.normalize().multiplyScalar(m);
  }
  update(dt){
    const k = this.keys, fp = this.mode === 'fp';
    this.onIce = false;
    if (k.has('ArrowLeft')) this.camYaw += dt * 2.2; if (k.has('ArrowRight')) this.camYaw -= dt * 2.2;
    let dir = this.locked ? null : this.inputDir();
    if (dir){ this.path = null; this.camFollow = 0; }
    if (this.focus && (dir || this.path)) this.focus = null;     // walking away leaves the machine close-up
    let heading = null;
    if (!dir && this.path && !this.locked){
      const p = this.path, tgt = p.pts[0]; v.set(tgt.x - this.pos.x, 0, tgt.z - this.pos.z); p.t += dt;
      const d = v.length();
      if (d < (p.pts.length > 1 ? .25 : .06) || p.t > 14){ p.pts.shift(); p.t = 0; if (!p.pts.length){ this.path = null; if (p.faceYaw != null){ this.faceTo = p.faceYaw; this.camFollow = 1.4; } p.onArrive?.(); } }
      else { dir = v.normalize().multiplyScalar(Math.min(1, d * 3 + .35)); heading = Math.atan2(dir.x, dir.z); }
    }
    const run = k.has('ShiftLeft') || k.has('ShiftRight') || this.joy.length() > .92;
    const maxV = run ? 3.8 : 2.3;
    this.vel ??= new THREE.Vector2();
    if (this.onIce){                                  // skating: momentum, slow braking, a little extra speed
      const k = Math.min(1, dt * 2.2);
      if (dir){ const n = dir.clone().normalize(), sp = (run ? 5.4 : 3.6) * dir.length(); this.vel.x += (n.x * sp - this.vel.x) * k; this.vel.y += (n.z * sp - this.vel.y) * k; if (!fp){ this.turnTo(Math.atan2(n.x, n.z), dt, 6); this.faceTo = null; } }
      else { const f = Math.max(0, 1 - dt * .55); this.vel.multiplyScalar(f); }
      this.pos.x += this.vel.x * dt; this.pos.z += this.vel.y * dt; this.speed = this.vel.length() * .6;
    } else if (dir){
      this.vel.set(0, 0);
      this.speed = Math.min(maxV * dir.length(), this.speed + dt * 12);
      const n = dir.clone().normalize();
      this.pos.x += n.x * this.speed * dt; this.pos.z += n.z * this.speed * dt;
      if (!fp){ this.turnTo(Math.atan2(n.x, n.z), dt, 12); this.faceTo = null; }
    } else { this.vel.set(0, 0); this.speed = Math.max(0, this.speed - dt * 14); }
    // camera swings to the walking direction / facing target during auto-walk
    if (this.camFollow > 0) this.camFollow -= dt;
    let want = null;
    if (this.path && heading != null) want = heading + Math.PI; else if (this.camFollow > 0 && this.faceTo != null) want = this.faceTo + Math.PI;
    if (want != null){ let d = want - this.camYaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.camYaw += d * Math.min(1, dt * 4.5); this.camPitch += (.12 - this.camPitch) * Math.min(1, dt * 2); if (Math.abs(d) < .03 && !this.path) this.faceTo = null; }
    if (fp) this.yaw = this.camYaw + Math.PI;
    else if (!dir && this.faceTo != null){ if (this.turnTo(this.faceTo, dt, 9)) this.faceTo = null; }
    this.collide();
    const fy = insideStall(this.pos) ? .18 : 0; this.pos.y += (fy - this.pos.y) * Math.min(1, dt * 14);
    this.char.group.rotation.y = this.yaw;
    this.char.walk = THREE.MathUtils.clamp(this.speed / 2.3, 0, 1.25);
    this.moving = this.speed > .05;
    if (this.moving) this.bob += dt * (run ? 11 : 8) * Math.min(1.2, this.speed / 2.3);
  }
  turnTo(y, dt, rate){ let d = y - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.yaw += d * Math.min(1, dt * rate); return Math.abs(d) < .03; }
  collide(){
    const p = this.pos;
    for (let it = 0; it < 3; it++){
      for (const s of this.solids){
        if (s.off || s.npc) continue;
        if (s.box){
          const [x0, x1, z0, z1] = s.box;
          const cx = Math.max(x0, Math.min(p.x, x1)), cz = Math.max(z0, Math.min(p.z, z1));
          const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
          if (d2 < R * R){
            if (d2 > 1e-8){ const d = Math.sqrt(d2); p.x = cx + dx / d * R; p.z = cz + dz / d * R; }
            else { const pen = [p.x - x0, x1 - p.x, p.z - z0, z1 - p.z], i = pen.indexOf(Math.min(...pen)); if (i === 0) p.x = x0 - R; else if (i === 1) p.x = x1 + R; else if (i === 2) p.z = z0 - R; else p.z = z1 + R; }
          }
        } else this.pushCircle(s.x, s.z, s.r);
      }
      for (const d of this.dyn) this.pushCircle(d.x, d.z, d.r);
    }
    p.x = THREE.MathUtils.clamp(p.x, BOUNDS[0], BOUNDS[1]); p.z = THREE.MathUtils.clamp(p.z, BOUNDS[2], BOUNDS[3]);
  }
  pushCircle(x, z, r){
    const p = this.pos, dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz), m = r + R;
    if (d < m){ if (d > 1e-5){ p.x = x + dx / d * m; p.z = z + dz / d * m; } else p.x += m; }
  }
  look(dx, dy, sens = 1){
    if (this.locked || this.focus) return;
    this.camYaw -= dx * .0024 * sens; this.path = null;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * .0022 * sens, this.mode === 'fp' ? -1.35 : -.15, this.mode === 'fp' ? 1.35 : 1.25);
  }
  zoom(d){ this.camDist = THREE.MathUtils.clamp(this.camDist + d, 1.2, 6); }
  forward(){ return new THREE.Vector3(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw)); }
  eye(){ return new THREE.Vector3(this.pos.x, this.pos.y + EYE, this.pos.z); }
  lookDir(){ const c = Math.cos(this.camPitch); return new THREE.Vector3(-Math.sin(this.camYaw) * c, -Math.sin(this.camPitch), -Math.cos(this.camYaw) * c); }

  // viewmodel: arms hang in front of the camera, sway while walking, and mimic crank / work
  animateArms(dt, held){
    const f = this.fp; if (!f) return;
    f.group.visible = this.mode === 'fp' && this.fb < .5;
    const A = this.arm, t = (A.t += dt), sp = Math.min(1.2, this.speed / 2.3);
    A.work += ((this.working ? 1 : 0) - A.work) * Math.min(1, dt * 8);
    const bx = Math.sin(this.bob * .5) * .012 * sp, by = Math.abs(Math.sin(this.bob)) * .016 * sp, idle = Math.sin(t * 1.4) * .004;
    const hold = held ? 1 : 0;
    // the hand lags a little behind the head when you look around, and a new thing comes up from below
    const dY = Math.atan2(Math.sin(this.camYaw - (this._cy ?? this.camYaw)), Math.cos(this.camYaw - (this._cy ?? this.camYaw))), dP = this.camPitch - (this._cp ?? this.camPitch); this._cy = this.camYaw; this._cp = this.camPitch;
    const ks = 1 - Math.exp(-dt * 12), id = 1 / Math.max(dt, .004), cq = (x, m) => Math.max(-m, Math.min(m, x));
    A.sx = (A.sx || 0) + (cq(dY * id * .012, .05) - (A.sx || 0)) * ks; A.sy = (A.sy || 0) + (cq(dP * id * .01, .04) - (A.sy || 0)) * ks;
    if (A.pick){ A.pick = 0; f.R.pivot.position.y -= .2; f.R.pivot.rotation.x -= .35; }
    // right arm
    let rx = .9 + hold * .15 - A.sy * 1.5, ry = .22 + A.sx * 1.6, rz = A.sx * -1.8 + bx * 1.2, px = .2 + bx + A.sx, py = -.02 - by + idle + A.sy, pz = -.3;
    let lx = .85, ly = -.22, lz = 0, lpx = -.2 - bx, lpy = -.02 + by + idle, lpz = -.3;
    if (A.crank != null){ // right hand turns the crank: circle in the view plane
      const a = A.crank; rx = 1.25 + Math.sin(a) * .22; ry = .2 + Math.cos(a) * .28; px = .13 + Math.cos(a) * .05; py = -.2 + Math.sin(a) * .06; pz = -.28;
      lx = 1.2; ly = -.35; lpx = -.15; lpy = -.28; lpz = -.25;
    } else if (A.work > .01){ const w = A.work, k = Math.sin(t * 9) * .06; rx += w * (.35 + k); lx += w * (.3 - k); px -= w * .04; lpx += w * .04; }
    const R_ = f.R.pivot, L_ = f.L.pivot, kk = 1 - Math.exp(-dt * 13);
    const s = (o, x, y, z, ax, ay, az) => { o.position.x += (x - o.position.x) * kk; o.position.y += (y - o.position.y) * kk; o.position.z += (z - o.position.z) * kk; o.rotation.x += (ax - o.rotation.x) * kk; o.rotation.y += (ay - o.rotation.y) * kk; o.rotation.z += (az - o.rotation.z) * kk; };
    s(R_, px, py, pz, rx, ry, rz); s(L_, lpx, lpy, lpz, lx, ly, lz);
  }
  updateCamera(camera, dt){
    const p = this.pos, inside = insideStall(p);
    this.char.group.visible = this.mode !== 'fp';
    let cp, cl;
    if (this.mode === 'fp'){
      const sp = Math.min(1.2, this.speed / 2.3);
      const eye = new THREE.Vector3(p.x, p.y + EYE + Math.abs(Math.sin(this.bob)) * .018 * sp - .01, p.z);
      eye.x += Math.cos(this.camYaw) * Math.sin(this.bob * .5) * .012 * sp; eye.z += -Math.sin(this.camYaw) * Math.sin(this.bob * .5) * .012 * sp;
      cp = eye; cl = eye.clone().add(this.lookDir());
      this.camPos.copy(cp); this.camLook.copy(cl); return this.applyFocus(camera, cp, cl, dt);
    }
    const dist = inside ? Math.min(this.camDist, 2.2) : this.camDist;
    const pitch = inside ? Math.max(this.camPitch, .5) : Math.max(.1, this.camPitch), cpit = Math.cos(pitch);
    const fx = -Math.sin(this.camYaw), fz = -Math.cos(this.camYaw);
    cl = inside ? new THREE.Vector3(p.x + fx * .55, p.y + 1.0, p.z + fz * .55) : new THREE.Vector3(p.x, p.y + 1.4, p.z);
    cp = new THREE.Vector3(cl.x + Math.sin(this.camYaw) * cpit * dist, cl.y + Math.sin(pitch) * dist, cl.z + Math.cos(this.camYaw) * cpit * dist);
    if (inside){ cp.x = THREE.MathUtils.clamp(cp.x, -3.0, 3.0); cp.z = Math.max(cp.z, -1.3); cp.y = THREE.MathUtils.clamp(cp.y, .9, 2.25); }
    else { if (cp.x > STALL.x0 - .2 && cp.x < STALL.x1 + .2 && cp.z > STALL.z0 - .2 && cp.z < STALL.z1 + .5) cp.y = Math.max(cp.y, 3.6); cp.y = Math.max(cp.y, .5); }
    if (this.snapCam){ this.camPos.copy(cp); this.camLook.copy(cl); this.snapCam = false; }
    const kk = 1 - Math.pow(.0005, dt);
    this.camPos.lerp(cp, kk); this.camLook.lerp(cl, Math.min(1, kk * 1.5));
    this.applyFocus(camera, this.camPos.clone(), this.camLook.clone(), dt);
  }
  // machine close-up: blend the normal camera towards the station's camera spot
  applyFocus(camera, cp, cl, dt){
    if (this.focus) this.lastFocus = this.focus;
    this.fb += ((this.focus ? 1 : 0) - this.fb) * Math.min(1, dt * 4.5);
    const F = this.lastFocus;
    if (F && this.fb > .002){ const s = this.fb * this.fb * (3 - 2 * this.fb); cp.lerp(F.pos, s); cl.lerp(F.look, s); }
    if (this.mode !== 'fp') this.char.group.visible = this.fb < .4;
    camera.position.copy(cp); camera.lookAt(cl);
  }
}
