// Player controller: WASD / joystick movement with collisions, third/first-person camera, auto-walk
import * as THREE from 'three';

const R = .27;                       // player radius
const BOUNDS = [-17, 17, -12.5, 20.5];
const STALL = { x0: -3.25, x1: 3.25, z0: -1.55, z1: 1.55 }; // floor of the stall (raised .18)
const DOOR_OUT = new THREE.Vector3(-3.95, 0, 0), DOOR_IN = new THREE.Vector3(-2.75, 0, 0);
const v = new THREE.Vector3(), tmp = new THREE.Vector3();

export const insideStall = p => p.x > STALL.x0 && p.x < STALL.x1 && p.z > STALL.z0 && p.z < STALL.z1;

export class Player {
  constructor(char, solids){
    this.char = char; this.solids = solids; this.pos = char.group.position;
    this.yaw = Math.PI;               // character facing (0 = +z)
    this.camYaw = 0; this.camPitch = .42; this.camDist = 2.5; this.mode = 'tp';
    this.keys = new Set(); this.joy = new THREE.Vector2(); this.path = null; this.locked = false; this.speed = 0;
    this.camPos = new THREE.Vector3(0, 2.4, 4); this.camLook = new THREE.Vector3();
    this.dyn = [];                    // dynamic circles (Dawid, customers)
  }
  reset(x, z, yaw = Math.PI){ this.pos.set(x, insideStall({ x, z }) ? .18 : 0, z); this.yaw = yaw; this.camYaw = yaw + Math.PI; this.path = null; this.snapCam = true; }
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
    const k = this.keys;
    if (k.has('ArrowLeft')) this.camYaw += dt * 2.2; if (k.has('ArrowRight')) this.camYaw -= dt * 2.2;
    let dir = this.locked ? null : this.inputDir();
    if (dir){ this.path = null; this.camFollow = 0; }
    if (!dir && this.path && !this.locked){
      const p = this.path, tgt = p.pts[0]; v.set(tgt.x - this.pos.x, 0, tgt.z - this.pos.z); p.t += dt;
      const d = v.length();
      if (d < (p.pts.length > 1 ? .25 : .06) || p.t > 12){ p.pts.shift(); p.t = 0; if (!p.pts.length){ this.path = null; if (p.faceYaw != null){ this.faceTo = p.faceYaw; this.camFollow = 1.2; } p.onArrive?.(); } }
      else dir = v.normalize().multiplyScalar(Math.min(1, d * 3 + .35));
    }
    const run = k.has('ShiftLeft') || k.has('ShiftRight') || this.joy.length() > .92;
    const maxV = run ? 3.6 : 2.3;
    if (dir){
      this.speed = Math.min(maxV * dir.length(), this.speed + dt * 12);
      const n = dir.clone().normalize();
      this.pos.x += n.x * this.speed * dt; this.pos.z += n.z * this.speed * dt;
      this.turnTo(Math.atan2(n.x, n.z), dt, 12); this.faceTo = null;
    } else {
      this.speed = Math.max(0, this.speed - dt * 14);
      if (this.faceTo != null){ if (this.turnTo(this.faceTo, dt, 9)) this.faceTo = null; }
    }
    // when walking automatically (or turning to a station) the camera swings behind Hoťák
    if (this.camFollow > 0) this.camFollow -= dt;
    if (this.path || this.camFollow > 0){ const want = (this.faceTo ?? this.yaw) + Math.PI; let d = want - this.camYaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.camYaw += d * Math.min(1, dt * 3.5); }
    this.collide();
    // floor height (stall floor is raised)
    const fy = insideStall(this.pos) ? .18 : 0; this.pos.y += (fy - this.pos.y) * Math.min(1, dt * 14);
    this.char.group.rotation.y = this.yaw;
    this.char.walk = THREE.MathUtils.clamp(this.speed / 2.3, 0, 1.25);
    this.moving = this.speed > .05;
  }
  turnTo(y, dt, rate){ let d = y - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.yaw += d * Math.min(1, dt * rate); return Math.abs(d) < .03; }
  collide(){
    const p = this.pos;
    for (let it = 0; it < 3; it++){
      for (const s of this.solids){
        if (s.box){
          const [x0, x1, z0, z1] = s.box;
          const cx = Math.max(x0, Math.min(p.x, x1)), cz = Math.max(z0, Math.min(p.z, z1));
          const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
          if (d2 < R * R){
            if (d2 > 1e-8){ const d = Math.sqrt(d2); p.x = cx + dx / d * R; p.z = cz + dz / d * R; }
            else { // centre inside the box: push out along the smallest axis
              const pen = [p.x - x0, x1 - p.x, p.z - z0, z1 - p.z], i = pen.indexOf(Math.min(...pen));
              if (i === 0) p.x = x0 - R; else if (i === 1) p.x = x1 + R; else if (i === 2) p.z = z0 - R; else p.z = z1 + R;
            }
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
  look(dx, dy){
    this.camYaw -= dx * .0055;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * .0045 * (this.mode === 'fp' ? -1 : 1), this.mode === 'fp' ? -1.2 : -.15, this.mode === 'fp' ? 1.2 : 1.25);
  }
  zoom(d){ this.camDist = THREE.MathUtils.clamp(this.camDist + d, 1.2, 6); }
  forward(){ return new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  updateCamera(camera, dt){
    const p = this.pos, inside = insideStall(p);
    this.char.group.visible = this.mode !== 'fp';
    let cp, cl;
    if (this.mode === 'fp'){
      const eye = new THREE.Vector3(p.x, p.y + 1.62, p.z);
      const dir = new THREE.Vector3(-Math.sin(this.camYaw) * Math.cos(this.camPitch), -Math.sin(this.camPitch), -Math.cos(this.camYaw) * Math.cos(this.camPitch));
      // in first person the body turns with the camera
      if (!this.moving) this.yaw += Math.atan2(Math.sin(this.camYaw + Math.PI - this.yaw), Math.cos(this.camYaw + Math.PI - this.yaw)) * Math.min(1, dt * 10);
      cp = eye; cl = eye.clone().add(dir);
      camera.position.copy(cp); camera.lookAt(cl); this.camPos.copy(cp); this.camLook.copy(cl); return;
    }
    const dist = inside ? Math.min(this.camDist, 2.2) : this.camDist;
    const pitch = inside ? Math.max(this.camPitch, .5) : this.camPitch, cpit = Math.cos(pitch);
    // inside the stall look over Hoťák's shoulder at the counter in front of him
    const fx = -Math.sin(this.camYaw), fz = -Math.cos(this.camYaw);
    cl = inside ? new THREE.Vector3(p.x + fx * .55, p.y + 1.0, p.z + fz * .55) : new THREE.Vector3(p.x, p.y + 1.4, p.z);
    cp = new THREE.Vector3(cl.x + Math.sin(this.camYaw) * cpit * dist, cl.y + Math.sin(pitch) * dist, cl.z + Math.cos(this.camYaw) * cpit * dist);
    if (inside){ // keep the camera under the roof and out of the walls
      cp.x = THREE.MathUtils.clamp(cp.x, -3.0, 3.0); cp.z = Math.max(cp.z, -1.3); cp.y = THREE.MathUtils.clamp(cp.y, .9, 2.25);
    } else {
      // don't clip into the stall from outside
      if (cp.x > STALL.x0 - .2 && cp.x < STALL.x1 + .2 && cp.z > STALL.z0 - .2 && cp.z < STALL.z1 + .5) cp.y = Math.max(cp.y, 3.6);
      cp.y = Math.max(cp.y, .5);
    }
    if (this.snapCam){ this.camPos.copy(cp); this.camLook.copy(cl); this.snapCam = false; }
    const kk = 1 - Math.pow(.0005, dt);
    this.camPos.lerp(cp, kk); this.camLook.lerp(cl, Math.min(1, kk * 1.5));
    camera.position.copy(this.camPos); camera.lookAt(this.camLook);
  }
}
