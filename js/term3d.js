// 3D card terminal shown in the till when the customer pays by card or phone (v10.26: cream shell, tall display).
// Own small renderer + scene; runs only while visible. Phases: amt → tap → read → (pin) → proc → ok / dec / err
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
const canvasTex = (w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const fmt = v => v.toFixed(2).replace('.', ',') + ' €';
const SW = 420, SH = 760;   // the terminal's display
const damp = (k, dt) => 1 - Math.exp(-k * dt);

function drawNet(c, net, x, y, s){   // network mark, right-aligned at x
  c.save(); c.textAlign = 'right'; c.textBaseline = 'alphabetic';
  if (net === 'Mastercard'){ c.globalAlpha = .95; c.fillStyle = '#eb001b'; c.beginPath(); c.arc(x - s * 1.5, y - s * .55, s * .62, 0, 7); c.fill(); c.fillStyle = '#f79e1b'; c.globalAlpha = .85; c.beginPath(); c.arc(x - s * .62, y - s * .55, s * .62, 0, 7); c.fill(); }
  else if (net === 'AMEX'){ c.fillStyle = '#2e77bc'; c.fillRect(x - s * 2.6, y - s * 1.05, s * 2.6, s * 1.1); c.fillStyle = '#fff'; c.font = `900 ${s * .62}px Arial`; c.fillText('AMEX', x - s * .2, y - s * .3); }
  else { c.font = (net === 'VISA' ? 'italic 900 ' : '700 ') + (net === 'VISA' ? s * 1.15 : s * .8) + 'px Arial'; c.fillText(net, x, y); }
  c.restore();
}

export class Term3D {
  constructor(host){
    this.host = host; this.on = false; this.ph = ''; this.price = 0; this.pay = null; this.t = 0; this.phT = 0;
    const cv = document.createElement('canvas'); cv.className = 't3d'; host.appendChild(cv); this.cv = cv;
    const r = this.r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'low-power' });
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.1; r.setClearColor(0, 0);
    const S = this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(30, 1, .1, 20); this.cam.position.set(0, .35, 4.1); this.look = new THREE.Vector3(.08, 0, 0);
    S.add(new THREE.HemisphereLight(0xfff1dc, 0x24423a, 1.5));
    const key = new THREE.DirectionalLight(0xffe6c4, 2.3); key.position.set(1.8, 2.6, 2.6); S.add(key);
    const rim = new THREE.DirectionalLight(0x8fe8c4, 1.5); rim.position.set(-2.4, 1, -1.2); S.add(rim);
    this.flash = new THREE.PointLight(0x76e2a6, 0, 4); this.flash.position.set(0, .3, 1); S.add(this.flash);
    // --- terminal: a cream shell with one tall glass display ---
    const T = this.term = new THREE.Group(); T.rotation.set(-.24, .2, 0); S.add(T); this.ent = 0; this.vel = 0;
    const M = (color, roughness, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
    const add = (geo, m, x, y, z, rx = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.x = rx; T.add(o); return o; };
    const shell = M(0xf0e4cf, .5), dark = M(0x18211e, .45);
    add(new RoundedBoxGeometry(.98, 1.86, .17, 6, .085), shell, 0, 0, 0); add(new RoundedBoxGeometry(.95, .62, .3, 6, .1), shell, 0, .56, -.12); add(new RoundedBoxGeometry(1.0, 1.8, .05, 4, .025), M(0xe08a3c, .45), 0, 0, -.015);
    add(new RoundedBoxGeometry(.86, 1.66, .03, 5, .014), M(0x070b0a, .12, .2), 0, -.015, .082);
    add(new RoundedBoxGeometry(.7, .035, .1, 3, .015), dark, 0, .87, -.13);
    this.scrTex = canvasTex(SW, SH); this.scr = add(new THREE.PlaneGeometry(.8, .8 * SH / SW), new THREE.MeshBasicMaterial({ map: this.scrTex, toneMapped: false }), 0, -.045, .0985);
    this.leds = [0, 1, 2, 3].map(i => add(new RoundedBoxGeometry(.12, .018, .01, 2, .005), new THREE.MeshStandardMaterial({ color: 0x24302c, emissive: 0x76e2a6, emissiveIntensity: 0 }), -.24 + i * .16, .775, .098));
    { const pt = canvasTex(256, 200), c = pt.image.getContext('2d'); c.fillStyle = '#fffdf6'; c.fillRect(0, 0, 256, 200); c.fillStyle = '#26211b'; c.font = '800 26px Inter,Arial'; c.textAlign = 'center'; c.fillText('U HOŤÁKA', 128, 52); c.fillStyle = '#b9b0a0'; for (let i = 0; i < 4; i++){ c.fillRect(28, 80 + i * 26, 110 + i * 14, 7); c.fillRect(196, 80 + i * 26, 34, 7); } pt.needsUpdate = true;
      const g = new THREE.PlaneGeometry(.6, .47); g.translate(0, .235, 0); this.paper = add(g, new THREE.MeshStandardMaterial({ map: pt, roughness: .9, side: THREE.DoubleSide }), 0, .86, -.13, -.18); this.paper.visible = false; }
    { const sh = canvasTex(128, 128), c = sh.image.getContext('2d'), g = c.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(4,10,8,.6)'); g.addColorStop(1, 'rgba(4,10,8,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); sh.needsUpdate = true; this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 3.1), new THREE.MeshBasicMaterial({ map: sh, transparent: true, depthWrite: false })); this.shadow.position.set(.12, -.16, -.7); S.add(this.shadow); }
    this.kp = Array(12).fill(0);
    // --- card ---
    const C = this.card = new THREE.Group(); this.cardTex = canvasTex(688, 432); this.cardBack = canvasTex(64, 40);
    const cf = new THREE.Mesh(new THREE.PlaneGeometry(.86, .54), new THREE.MeshStandardMaterial({ map: this.cardTex, roughness: .35, metalness: .15, transparent: true, alphaTest: .5 }));
    const cb = new THREE.Mesh(new THREE.PlaneGeometry(.86, .54), new THREE.MeshStandardMaterial({ map: this.cardBack, roughness: .5, transparent: true, alphaTest: .5 })); cb.rotation.y = Math.PI; cb.position.z = -.006;
    C.add(cf, cb); T.add(C);
    // --- phone ---
    const P = this.phone = new THREE.Group(); this.phTex = canvasTex(440, 920);
    this.phBody = new THREE.Mesh(new RoundedBoxGeometry(.5, 1.02, .055, 4, .075), new THREE.MeshStandardMaterial({ color: 0x1b1c20, roughness: .3, metalness: .7 }));
    const ps = new THREE.Mesh(new THREE.PlaneGeometry(.46, .96), new THREE.MeshBasicMaterial({ map: this.phTex, transparent: true, alphaTest: .5, toneMapped: false })); ps.position.z = .029;
    P.add(this.phBody, ps); T.add(P);
    this.off = { p: new THREE.Vector3(3.4, 1.9, 1.2), r: new THREE.Euler(.3, -.6, .7) };
    this.away = { p: new THREE.Vector3(3.6, -.9, 1.1), r: new THREE.Euler(.2, .5, -.8) };
    this.hover = { p: new THREE.Vector3(.5, -.02, .42), r: new THREE.Euler(.1, -.25, -.42) };
    this.rest = { p: new THREE.Vector3(1.05, .15, .45), r: new THREE.Euler(.1, -.5, -.6) };
    this.hoverPh = { p: new THREE.Vector3(.44, -.06, .42), r: new THREE.Euler(.15, -.3, -.3) };
    this.redFlash = new THREE.PointLight(0xff3030, 0, 3); this.redFlash.position.set(0, .3, .8); S.add(this.redFlash);
    this.cardTex.image.getContext('2d').scale(2, 2); this.phTex.image.getContext('2d').scale(2, 2);
    // tapping the confirm button on the terminal's own display
    const ray = new THREE.Raycaster(), v2 = new THREE.Vector2(), at = e => { const r = cv.getBoundingClientRect(); v2.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(v2, this.cam); const h = ray.intersectObject(this.scr, false)[0]; return this.ph === 'amt' && !!h && h.uv.y < .3; };
    cv.addEventListener('pointerdown', e => { if (at(e)) this.onKey?.(11); }); cv.addEventListener('pointermove', e => { cv.style.cursor = at(e) ? 'pointer' : ''; });
    this.reset();
  }
  press(i){ if (i < 12) this.kp[i] = .22; }
  reset(){ for (const o of [this.card, this.phone]){ o.position.copy(this.off.p); o.rotation.copy(this.off.r); o.visible = false; } this.paper.visible = false; }
  set(ph, price, pay, ex = {}){
    if (pay !== this.pay){ this.pay = pay; this.drawCard(); this.reset(); this.phKey = ''; }
    this.ex = ex;
    if (ph !== this.ph){ this.prev = this.ph; this.ph = ph; this.phT = 0; if (ph === 'ok'){ this.flash.intensity = 4; this.paper.visible = true; this.paper.scale.y = .01; } if (ph === 'dec' || ph === 'err') this.redFlash.intensity = ph === 'dec' ? 6 : 3; }
    this.price = price; this.isPh = pay?.kind === 'phone';
    this.card.visible = !this.isPh; this.phone.visible = this.isPh;
  }
  start(){ if (this.on) return; this.on = true; this.ent = -2.6; this.vel = 0; this.last = performance.now(); const loop = now => { if (!this.on) return; this.raf = requestAnimationFrame(loop); this.frame(Math.min(.05, (now - this.last) / 1000)); this.last = now; }; this.raf = requestAnimationFrame(loop); }
  stop(){ this.on = false; cancelAnimationFrame(this.raf); }
  resize(){ const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h) return false;
    if (w !== this._w || h !== this._h){ this._w = w; this._h = h; this.r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); this.r.setSize(w, h, false); this.cam.aspect = w / h;
      this.cam.fov = w / h < .8 ? 36 : 30; this.cam.updateProjectionMatrix(); } return true; }
  frame(dt){
    if (!this.resize()) return;
    this.t += dt; this.phT += dt; const ph = this.ph, t = this.t;
    // it springs up from below, sways a little, hops when approved and shakes its head when declined
    this.vel += (-this.ent * 95 - this.vel * 13) * dt; this.ent += this.vel * dt;
    const hop = ph === 'ok' ? Math.max(0, Math.sin(Math.min(1, this.phT * 2.6) * Math.PI)) * .09 : 0, no = (ph === 'dec' ? 1 : ph === 'err' ? .5 : 0) * Math.max(0, 1 - this.phT / .7);
    this.term.rotation.y = .2 + Math.sin(t * .7) * .05 + no * Math.sin(this.phT * 26) * .22; this.term.rotation.x = -.24 - this.ent * .25 - hop; this.term.rotation.z = Math.sin(t * .5) * .012; this.term.position.y = this.ent + hop;
    this.shadow.material.opacity = Math.max(0, 1 + this.ent * .5);
    this.flash.intensity *= Math.exp(-dt * 2); this.redFlash.intensity *= Math.exp(-dt * 2);
    // camera creeps in while the bank thinks about it
    const cz = ph === 'proc' || ph === 'pin' ? 3.6 : 4.1; this.cam.position.z += (cz - this.cam.position.z) * damp(1.6, dt); this.cam.lookAt(this.look);
    for (let i = 0; i < 12; i++) this.kp[i] = Math.max(0, this.kp[i] - dt);
    // LEDs
    const lit = ph === 'ok' ? 4 : ph === 'proc' || ph === 'pin' ? 4 : ph === 'read' ? Math.min(4, 1 + (this.phT / .16 | 0)) : ph === 'dec' || ph === 'err' ? 4 : 0;
    const red = ph === 'dec' || ph === 'err', blink = ph === 'proc' ? ((t * 4 | 0) % 4) : -1;
    this.leds.forEach((l, i) => { const on = i < lit && (blink < 0 || i <= blink); l.material.emissive.setHex(red ? 0xff5a44 : 0x76e2a6); l.material.emissiveIntensity = on ? 2.2 : 0; l.material.color.setHex(on ? (red ? 0xff5a44 : 0x76e2a6) : 0x24302c); });
    // payment object pose
    const o = this.isPh ? this.phone : this.card, hv = this.isPh ? this.hoverPh : this.hover;
    const tgt = ph === 'tap' || ph === 'read' ? hv : ph === 'pin' || ph === 'err' ? this.rest : ph === 'proc' || ph === 'ok' || ph === 'dec' ? this.away : this.off;
    const k = damp(tgt === this.away ? 3.2 : 6, dt);
    o.position.lerp(tgt.p, k);
    if (ph === 'read'){ o.position.x += Math.sin(t * 9) * .004; o.position.z += Math.sin(t * 7) * .006; }
    o.rotation.x += (tgt.r.x - o.rotation.x) * k; o.rotation.y += (tgt.r.y - o.rotation.y) * k; o.rotation.z += (tgt.r.z - o.rotation.z) * k;
    // receipt slides out after approval
    if (this.paper.visible){ const s = Math.min(1, Math.max(0, (this.phT - .5) / 1.2)); this.paper.scale.y = .01 + Math.floor(s * 14) / 14; }
    this.drawScreen(); if (this.isPh) this.drawPhone();
    this.r.render(this.scene, this.cam);
  }
  drawScreen(){
    const c = this.scrTex.image.getContext('2d'), W = SW, H = SH, ph = this.ph, p = this.phT, X = W / 2, AC = '#ffb067', OK = '#76e2a6', NO = '#ff7a62', TX = '#f6efe0', SO = '#a9bdb2', F = 'Inter,system-ui,Arial';
    const out = k => 1 - (1 - Math.min(1, Math.max(0, k))) ** 3, back = k => { k = Math.min(1, Math.max(0, k)) - 1; return 1 + 2.4 * k ** 3 + 1.4 * k ** 2; };
    c.globalAlpha = 1; c.fillStyle = '#10211c'; c.fillRect(0, 0, W, H); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineCap = c.lineJoin = 'round';
    const T = (s, y, f, col = TX, w = 700) => { c.fillStyle = col; let z = f; c.font = `${w} ${z}px ${F}`; while (c.measureText(s).width > W - 50 && z > 14){ z -= 2; c.font = `${w} ${z}px ${F}`; } c.fillText(s, X, y); };
    const line = pts => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); }, wal = this.isPh ? (this.pay?.os === 'ios' ? 'Apple Pay' : 'Google Pay') : null;
    // a full-screen wash grows from the middle for the two results
    const wash = (bg, ink, draw, title, sub) => { const k = out(p / .45); c.fillStyle = bg; c.beginPath(); c.arc(X, 300, 20 + k * 720, 0, 7); c.fill(); const s = Math.max(.01, back((p - .12) / .42)); c.save(); c.translate(X, 300); c.scale(s, s); c.fillStyle = ink; c.beginPath(); c.arc(0, 0, 92, 0, 7); c.fill(); c.strokeStyle = bg; c.lineWidth = 18; draw(out((p - .32) / .3)); c.restore(); c.globalAlpha = out((p - .25) / .3); T(title, 470, 50, ink, 800); T(sub, 530, 30, ink, 600); c.globalAlpha = 1; };
    if (ph === 'ok') wash(OK, '#0d2a1f', k => { if (k <= 0) return; const a = Math.min(1, k * 2.6), b = Math.max(0, (k - .38) / .62); c.beginPath(); c.moveTo(-40, 4); c.lineTo(-40 + 28 * a, 4 + 30 * a); if (b) c.lineTo(-12 + 54 * b, 34 - 64 * b); c.stroke(); }, 'Schváleno', fmt(this.price));
    else if (ph === 'dec') wash('#d8472f', '#fff3ea', () => { line([[-30, -30], [30, 30]]); line([[30, -30], [-30, 30]]); }, 'Zamítnuto', this.ex?.sub || 'Transakce zamítnuta');
    else {
      T('Celkem', 84, 28, SO, 600); T(fmt(this.price), 146, 74, TX, 800); c.fillStyle = '#29443c'; c.fillRect(44, 206, W - 88, 3);
      if (!ph) T('Připraveno', 400, 34, SO);
      else if (ph === 'amt'){ T('Souhlasí částka?', 330, 36); const a = (Math.sin(p * 5) + 1) / 2; c.strokeStyle = AC; c.lineWidth = 7; const y = 408 + a * 14; line([[X, y], [X, y + 60]]); line([[X - 24, y + 38], [X, y + 62], [X + 24, y + 38]]);
        c.fillStyle = AC; rr(c, 36 - a * 4, 574 - a * 3, W - 72 + a * 8, 124 + a * 6, 34); c.fill(); T('Potvrdit', 638, 44, '#2b1604', 800); }
      else if (ph === 'tap' || ph === 'read'){ const on = ph === 'read', k = Math.min(1, p / .6); c.lineWidth = 16;
        for (let i = 0; i < 4; i++){ const a = on ? 1 : .22 + .78 * Math.max(0, Math.sin(p * 4.4 - i * .8)); c.globalAlpha = a; c.strokeStyle = on ? OK : AC; c.beginPath(); c.arc(X - 76, 400, 34 + i * 42, -.72, .72); c.stroke(); } c.globalAlpha = 1;
        T(on ? 'Čtu…' : wal ? 'Přilož mobil' : 'Přilož kartu', 610, 42, TX, 750); if (on){ c.fillStyle = '#29443c'; rr(c, 70, 660, W - 140, 14, 7); c.fill(); c.fillStyle = OK; rr(c, 70, 660, 14 + (W - 154) * k, 14, 7); c.fill(); } else T(wal || 'nebo mobil', 662, 28, SO, 600); }
      else if (ph === 'err'){ const s = back(p / .35); c.save(); c.translate(X, 380); c.scale(s, s); c.fillStyle = NO; c.beginPath(); c.arc(0, 0, 80, 0, 7); c.fill(); c.strokeStyle = '#10211c'; c.lineWidth = 18; line([[0, -36], [0, 10]]); line([[0, 40], [0, 40.1]]); c.restore(); T('Nepřečteno', 530, 42, TX, 750); T('Přilož kartu znovu', 584, 28, SO, 600); }
      else if (ph === 'pin'){ const n = this.ex?.pin || 0; T('Zadej PIN', 250, 30, SO, 600);
        for (let i = 0; i < 4; i++){ c.beginPath(); c.arc(X - 72 + i * 48, 304, i < n ? 14 : 11, 0, 7); if (i < n){ c.fillStyle = AC; c.fill(); } else { c.strokeStyle = '#4a6b61'; c.lineWidth = 4; c.stroke(); } }
        for (let i = 0; i < 12; i++){ const x = 78 + (i % 3) * 132, y = 398 + (i / 3 | 0) * 92, d = this.kp[i] / .22; c.fillStyle = d > 0 ? AC : i === 11 ? '#2f7d5a' : i === 9 ? '#6b352c' : '#1f3831'; const g = d * 6; rr(c, x - 56 + g, y - 38 + g, 112 - g * 2, 76 - g * 2, 22); c.fill(); const col = d > 0 ? '#2b1604' : TX;
          if (i === 9 || i === 11){ c.strokeStyle = col; c.lineWidth = 6; if (i === 9){ line([[x - 11, y - 11], [x + 11, y + 11]]); line([[x + 11, y - 11], [x - 11, y + 11]]); } else line([[x - 16, y], [x - 5, y + 12], [x + 17, y - 12]]); } else { c.fillStyle = col; c.font = `700 38px ${F}`; c.fillText(i === 10 ? '0' : i + 1, x, y + 2); } } }
      else if (ph === 'proc'){ for (let i = 0; i < 12; i++){ const a = i / 12 * Math.PI * 2, k = ((i / 12 - p * 1.1) % 1 + 1) % 1; c.globalAlpha = .15 + .85 * k * k; c.fillStyle = AC; c.beginPath(); c.arc(X + Math.cos(a) * 82, 400 + Math.sin(a) * 82, 8 + k * 7, 0, 7); c.fill(); } c.globalAlpha = 1; T(this.ex?.sub || 'Zpracování…', 580, 38, TX, 750); T(wal ? wal + ' · ' + this.pay.net : this.pay?.net || '', 634, 28, SO, 600); }
    }
    this.scrTex.needsUpdate = true;
  }
  drawCard(){
    const p = this.pay || { bank: 'Banka', a: '#1b4fd6', b: '#c2399c', ink: '#fff', net: 'VISA', num: '4821' };
    const c = this.cardTex.image.getContext('2d'), W = 344, H = 216; c.clearRect(0, 0, W, H);
    rr(c, 0, 0, W, H, 18); c.save(); c.clip(); const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, p.a); g.addColorStop(1, p.b); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.globalAlpha = .12; c.fillStyle = '#fff'; c.beginPath(); c.arc(W * .85, -20, 170, 0, 7); c.fill(); c.globalAlpha = 1;
    c.fillStyle = p.ink; c.font = '800 24px Arial'; c.textBaseline = 'top'; c.fillText(p.bank, 22, 18);
    const cg = c.createLinearGradient(24, 78, 70, 112); cg.addColorStop(0, '#f2d27a'); cg.addColorStop(1, '#b8903a'); c.fillStyle = cg; rr(c, 24, 76, 48, 36, 6); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(24, 94); c.lineTo(72, 94); c.moveTo(48, 76); c.lineTo(48, 112); c.stroke();
    c.strokeStyle = p.ink; c.lineWidth = 3; for (let i = 0; i < 3; i++){ c.beginPath(); c.arc(84, 94, 6 + i * 6, -.8, .8); c.stroke(); }
    c.fillStyle = p.ink; c.font = '700 20px ui-monospace,Menlo,monospace'; c.textBaseline = 'alphabetic'; c.fillText('•••• •••• •••• ' + p.num, 22, 160);
    c.font = '600 12px Arial'; c.globalAlpha = .8; c.fillText('12/29', 22, 192); c.globalAlpha = 1;
    drawNet(c, p.net, W - 18, H - 18, 26); c.restore(); this.cardTex.needsUpdate = true;
    const b = this.cardBack.image.getContext('2d'); b.clearRect(0, 0, 64, 40); rr(b, 0, 0, 64, 40, 4); b.fillStyle = p.b; b.fill(); b.fillStyle = '#111'; b.fillRect(0, 7, 64, 7); this.cardBack.needsUpdate = true;
    this.phBody.material.color.setHex(p.os === 'android' ? 0x8fa39a : 0xc9cdd0);
  }
  drawPhone(){
    const key = this.ph + (this.ph === 'read' || this.ph === 'tap' || this.ph === 'amt' ? '|' + (this.phT * 12 | 0) : '');
    if (key === this.phKey) return; this.phKey = key;
    const p = this.pay, ios = p.os !== 'android', c = this.phTex.image.getContext('2d'), W = 220, H = 460, ph = this.ph, t = this.phT;
    c.clearRect(0, 0, W, H); rr(c, 0, 0, W, H, ios ? 30 : 20); c.fillStyle = ios ? '#000' : '#0f1418'; c.fill();
    c.fillStyle = '#000'; if (ios){ rr(c, W / 2 - 34, 12, 68, 18, 9); c.fill(); } else { c.beginPath(); c.arc(W / 2, 20, 7, 0, 7); c.fill(); c.strokeStyle = '#222'; c.stroke(); }
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.font = '700 22px Arial';
    if (ios) c.fillText('Apple Pay', W / 2, 62); else { c.fillStyle = '#4285f4'; c.font = '900 24px Arial'; c.fillText('G', W / 2 - 30, 62); c.fillStyle = '#fff'; c.font = '700 22px Arial'; c.fillText('Pay', W / 2 + 10, 62); }
    // wallet card
    c.save(); rr(c, 22, 92, 176, 110, 12); c.clip(); const g = c.createLinearGradient(22, 92, 198, 202); g.addColorStop(0, p.a); g.addColorStop(1, p.b); c.fillStyle = g; c.fillRect(22, 92, 176, 110);
    c.fillStyle = p.ink; c.textAlign = 'left'; c.font = '800 15px Arial'; c.fillText(p.bank, 34, 110); c.font = '600 12px ui-monospace,monospace'; c.fillText('•••• ' + p.num, 34, 186); drawNet(c, p.net, 188, 194, 15); c.restore();
    c.textAlign = 'center'; const cx = W / 2, cy = 290;
    if (ph === 'read'){ c.strokeStyle = '#4a9eff'; c.lineWidth = 5;
      if (ios){ c.save(); c.translate(cx, cy); c.rotate(t * 5); c.beginPath(); for (let i = 0; i < 4; i++){ c.moveTo(-26, -10); c.lineTo(-26, -26); c.lineTo(-10, -26); c.rotate(Math.PI / 2); } c.stroke(); c.restore(); c.fillStyle = '#aaa'; c.font = '600 16px Arial'; c.fillText('Face ID', cx, 350); }
      else { for (let i = 0; i < 4; i++){ c.globalAlpha = .4 + .6 * ((Math.sin(t * 8 - i) + 1) / 2); c.beginPath(); c.ellipse(cx, cy, 8 + i * 7, 12 + i * 8, 0, 3.4, 6.0); c.stroke(); } c.globalAlpha = 1; c.fillStyle = '#aaa'; c.font = '600 16px Arial'; c.fillText('Otisk prstu', cx, 350); } }
    else if (ph === 'proc' || ph === 'ok'){ c.fillStyle = '#3cdc74'; c.beginPath(); c.arc(cx, cy, 32, 0, 7); c.fill(); c.strokeStyle = '#06210f'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx - 14, cy + 1); c.lineTo(cx - 4, cy + 12); c.lineTo(cx + 15, cy - 10); c.stroke(); c.fillStyle = '#fff'; c.font = '700 18px Arial'; c.fillText('Hotovo', cx, 350); }
    else { const a = (Math.sin(t * 5) + 1) / 2; c.strokeStyle = '#4a9eff'; c.lineWidth = 4; c.globalAlpha = .5 + a * .5; c.beginPath(); c.arc(cx, cy, 20 + a * 8, 0, 7); c.stroke(); c.globalAlpha = 1; c.fillStyle = '#aaa'; c.font = '600 15px Arial'; c.fillText('Podržte u čtečky', cx, 350); }
    if (ios){ c.fillStyle = '#fff'; c.globalAlpha = .6; rr(c, W / 2 - 50, H - 16, 100, 5, 3); c.fill(); c.globalAlpha = 1; }
    this.phTex.needsUpdate = true;
  }
}
