// 3D card terminal shown in the till when the customer pays by card or phone.
// Own small renderer + scene; runs only while visible. Phases: '' → amt → tap → read → proc → ok
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
const canvasTex = (w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const fmt = v => v.toFixed(2).replace('.', ',') + ' €';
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
    this.cam = new THREE.PerspectiveCamera(30, 1, .1, 20); this.cam.position.set(0, .55, 3.7); this.cam.lookAt(.1, .2, 0);
    S.add(new THREE.HemisphereLight(0xdfe8ff, 0x2a2018, 1.3));
    const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(1.5, 2.5, 2.5); S.add(key);
    const rim = new THREE.DirectionalLight(0x7fc8ff, 1.4); rim.position.set(-2, 1, -1.5); S.add(rim);
    this.flash = new THREE.PointLight(0x3cff8a, 0, 3); this.flash.position.set(0, .3, .8); S.add(this.flash);
    // --- terminal ---
    const T = this.term = new THREE.Group(); T.rotation.set(-.32, .22, 0); S.add(T);
    const body = new THREE.Mesh(new RoundedBoxGeometry(.84, 1.52, .2, 4, .07), new THREE.MeshStandardMaterial({ color: 0x2b2e35, roughness: .45, metalness: .25 }));
    T.add(body);
    const bez = new THREE.Mesh(new RoundedBoxGeometry(.74, .6, .02, 3, .04), new THREE.MeshStandardMaterial({ color: 0x0b0d10, roughness: .25 })); bez.position.set(0, .26, .1); T.add(bez);
    this.scrTex = canvasTex(352, 270);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(.68, .52), new THREE.MeshBasicMaterial({ map: this.scrTex, toneMapped: false })); scr.position.set(0, .26, .112); T.add(scr);
    const slot = new THREE.Mesh(new THREE.BoxGeometry(.6, .03, .06), new THREE.MeshStandardMaterial({ color: 0x111215 })); slot.position.set(0, .755, -.01); T.add(slot);
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(.52, .3), new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: .9, side: THREE.DoubleSide })); paper.position.set(0, .76, -.01); paper.rotation.x = -.15; paper.scale.y = .01; paper.visible = false; T.add(paper); this.paper = paper;
    // brand + LEDs
    const bt = canvasTex(256, 48), bc = bt.image.getContext('2d'); bc.font = '800 30px Arial'; bc.fillStyle = '#9aa3b2'; bc.fillText('HOŤÁK', 4, 36); bc.fillStyle = '#5fb8ff'; bc.fillText('PAY', 4 + bc.measureText('HOŤÁK ').width, 36); bt.needsUpdate = true;
    const brand = new THREE.Mesh(new THREE.PlaneGeometry(.36, .0675), new THREE.MeshBasicMaterial({ map: bt, transparent: true, toneMapped: false })); brand.position.set(-.17, .64, .101); T.add(brand);
    this.leds = [0, 1, 2, 3].map(i => { const m = new THREE.Mesh(new THREE.SphereGeometry(.022, 12, 8), new THREE.MeshStandardMaterial({ color: 0x2c2f36, emissive: 0x3cff8a, emissiveIntensity: 0 })); m.position.set(.09 + i * .075, .64, .1); m.scale.z = .5; T.add(m); return m; });
    // keypad
    const kt = canvasTex(256, 256), kc = kt.image.getContext('2d'); kc.font = '700 34px Arial'; kc.textAlign = 'center'; kc.textBaseline = 'middle';
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '✕', '0', '✓']; this.keys = [];
    keys.forEach((k, i) => { const col = i % 3, row = i / 3 | 0, x = .23 * (col - 1), y = -.14 - row * .145;
      const m = new THREE.Mesh(new RoundedBoxGeometry(.2, .11, .04, 2, .025), new THREE.MeshStandardMaterial({ color: k === '✕' ? 0xc03a3a : k === '✓' ? 0x2f9d55 : 0x484c55, roughness: .5 }));
      m.position.set(x, y, .105); m.userData = { i, z: .105, p: 0 }; T.add(m); this.keys.push(m);
      kc.fillStyle = '#e8ebf0'; kc.fillText(k, 128 + (col - 1) * 85, 32 + row * 64); });
    kt.needsUpdate = true;
    const kl = new THREE.Mesh(new THREE.PlaneGeometry(.69, .58), new THREE.MeshBasicMaterial({ map: kt, transparent: true, toneMapped: false })); kl.position.set(0, -.358, .127); kl.scale.set(1, 1, 1); T.add(kl);
    // contactless mark on the top bezel area above the screen is drawn on screen; add a small reader logo under the keypad
    // --- card ---
    const C = this.card = new THREE.Group(); this.cardTex = canvasTex(344, 216); this.cardBack = canvasTex(64, 40);
    const cf = new THREE.Mesh(new THREE.PlaneGeometry(.86, .54), new THREE.MeshStandardMaterial({ map: this.cardTex, roughness: .35, metalness: .15, transparent: true, alphaTest: .5 }));
    const cb = new THREE.Mesh(new THREE.PlaneGeometry(.86, .54), new THREE.MeshStandardMaterial({ map: this.cardBack, roughness: .5, transparent: true, alphaTest: .5 })); cb.rotation.y = Math.PI; cb.position.z = -.006;
    C.add(cf, cb); T.add(C);
    // --- phone ---
    const P = this.phone = new THREE.Group(); this.phTex = canvasTex(220, 460);
    this.phBody = new THREE.Mesh(new RoundedBoxGeometry(.5, 1.02, .055, 4, .075), new THREE.MeshStandardMaterial({ color: 0x1b1c20, roughness: .3, metalness: .7 }));
    const ps = new THREE.Mesh(new THREE.PlaneGeometry(.46, .96), new THREE.MeshBasicMaterial({ map: this.phTex, transparent: true, alphaTest: .5, toneMapped: false })); ps.position.z = .029;
    P.add(this.phBody, ps); T.add(P);
    this.off = { p: new THREE.Vector3(1.9, 1.3, 1.2), r: new THREE.Euler(.3, -.6, .7) };
    this.away = { p: new THREE.Vector3(-2.2, 1.2, 1.1), r: new THREE.Euler(.2, .5, -.8) };
    this.hover = { p: new THREE.Vector3(.36, .56, .36), r: new THREE.Euler(.1, -.25, -.42) };
    this.rest = { p: new THREE.Vector3(1.05, .15, .45), r: new THREE.Euler(.1, -.5, -.6) };
    this.hoverPh = { p: new THREE.Vector3(.4, .36, .4), r: new THREE.Euler(.15, -.3, -.3) };
    this.redFlash = new THREE.PointLight(0xff3030, 0, 3); this.redFlash.position.set(0, .3, .8); S.add(this.redFlash);
    // tapping the 3D keypad (the green ✓ confirms the amount)
    const ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
    cv.addEventListener('pointerdown', e => { const r = cv.getBoundingClientRect(); v2.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(v2, this.cam);
      const h = ray.intersectObjects(this.keys, false)[0]; if (!h) return; const i = h.object.userData.i; this.press(i); this.onKey?.(i); });
    this.reset();
  }
  press(i){ const k = this.keys[i]; if (k) k.userData.p = .16; }
  reset(){ for (const o of [this.card, this.phone]){ o.position.copy(this.off.p); o.rotation.copy(this.off.r); o.visible = false; } this.paper.visible = false; }
  set(ph, price, pay, ex = {}){
    const fresh = pay !== this.pay;
    if (fresh){ this.pay = pay; this.drawCard(); this.reset(); this.phKey = ''; }
    this.ex = ex;
    if (ph !== this.ph){ this.ph = ph; this.phT = 0; if (ph === 'ok'){ this.flash.intensity = 3; this.paper.visible = true; this.paper.scale.y = .01; } if (ph === 'dec' || ph === 'err') this.redFlash.intensity = ph === 'dec' ? 5 : 2.5; }
    this.price = price; this.isPh = pay?.kind === 'phone';
    this.card.visible = !this.isPh; this.phone.visible = this.isPh;
  }
  start(){ if (this.on) return; this.on = true; this.last = performance.now(); const loop = now => { if (!this.on) return; this.raf = requestAnimationFrame(loop); this.frame(Math.min(.05, (now - this.last) / 1000)); this.last = now; }; this.raf = requestAnimationFrame(loop); }
  stop(){ this.on = false; cancelAnimationFrame(this.raf); }
  resize(){ const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h) return false;
    if (w !== this._w || h !== this._h){ this._w = w; this._h = h; this.r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); this.r.setSize(w, h, false); this.cam.aspect = w / h;
      this.cam.fov = w / h < .9 ? 38 : 30; this.cam.updateProjectionMatrix(); } return true; }
  frame(dt){
    if (!this.resize()) return;
    this.t += dt; this.phT += dt; const ph = this.ph, t = this.t;
    // terminal idle sway, little hop when approved
    const hop = ph === 'ok' ? Math.max(0, Math.sin(Math.min(1, this.phT * 3) * Math.PI)) * .06 : 0;
    const shake = (ph === 'dec' ? 1 : ph === 'err' ? .5 : 0) * Math.max(0, .5 - this.phT) * 2;
    this.term.rotation.y = .22 + Math.sin(t * .6) * .06; this.term.position.y = hop; this.term.position.x = shake * Math.sin(t * 70) * .03;
    this.flash.intensity *= Math.exp(-dt * 2.5); this.redFlash.intensity *= Math.exp(-dt * 2);
    // camera creeps in while the bank thinks about it
    const cz = ph === 'proc' || ph === 'pin' ? 3.15 : 3.7; this.cam.position.z += (cz - this.cam.position.z) * damp(1.5, dt); this.cam.lookAt(.1, .2, 0);
    // keypad: pressed keys dip; the ✓ pulses while the amount waits for confirmation
    for (const k of this.keys){ const u = k.userData; u.p = Math.max(0, u.p - dt); k.position.z = u.z - (u.p > 0 ? .018 : 0);
      if (u.i === 11){ k.material.emissive = k.material.emissive || new THREE.Color(); k.material.emissive.setHex(0x3cff8a); k.material.emissiveIntensity = ph === 'amt' ? .35 + .35 * Math.sin(t * 6) : u.p > 0 ? .6 : 0; }
      else if (u.p > 0){ k.material.emissive.setHex(0x7fd8f5); k.material.emissiveIntensity = .5; } else k.material.emissiveIntensity = 0; }
    // LEDs
    const lit = ph === 'ok' ? 4 : ph === 'proc' || ph === 'pin' ? 4 : ph === 'read' ? Math.min(4, 1 + (this.phT / .16 | 0)) : ph === 'dec' || ph === 'err' ? 4 : 0;
    const red = ph === 'dec' || ph === 'err', blink = ph === 'proc' ? ((t * 4 | 0) % 4) : -1;
    this.leds.forEach((l, i) => { const on = i < lit && (blink < 0 || i <= blink); l.material.emissive.setHex(red ? 0xff3030 : 0x3cff8a); l.material.emissiveIntensity = on ? 2.2 : 0; l.material.color.setHex(on ? (red ? 0xff3030 : 0x3cff8a) : 0x2c2f36); });
    // payment object pose
    const o = this.isPh ? this.phone : this.card, hv = this.isPh ? this.hoverPh : this.hover;
    const tgt = ph === 'tap' || ph === 'read' ? hv : ph === 'pin' || ph === 'err' ? this.rest : ph === 'proc' || ph === 'ok' || ph === 'dec' ? this.away : this.off;
    const k = damp(tgt === this.away ? 3.2 : 6, dt);
    o.position.lerp(tgt.p, k);
    if (ph === 'read'){ o.position.x += Math.sin(t * 9) * .004; o.position.z += Math.sin(t * 7) * .006; }
    o.rotation.x += (tgt.r.x - o.rotation.x) * k; o.rotation.y += (tgt.r.y - o.rotation.y) * k; o.rotation.z += (tgt.r.z - o.rotation.z) * k;
    // receipt slides out after approval
    if (this.paper.visible){ const s = Math.min(1, Math.max(0, (this.phT - .5) / 1.2)); this.paper.scale.y = .01 + s; this.paper.position.y = .76 + s * .15; this.paper.position.z = -.01 - s * .03; }
    this.drawScreen(); if (this.isPh) this.drawPhone();
    this.r.render(this.scene, this.cam);
  }
  drawScreen(){
    const c = this.scrTex.image.getContext('2d'), W = 352, H = 270, ph = this.ph, p = this.phT;
    const g = c.createLinearGradient(0, 0, 0, H); if (ph === 'ok'){ g.addColorStop(0, '#13602f'); g.addColorStop(1, '#0a3018'); } else { g.addColorStop(0, '#103044'); g.addColorStop(1, '#071620'); }
    c.fillStyle = g; c.fillRect(0, 0, W, H); c.textAlign = 'center'; c.textBaseline = 'middle';
    const amt = (y, s = 46) => { c.fillStyle = '#fff'; c.font = `800 ${s}px ui-monospace,Menlo,monospace`; c.fillText(fmt(this.price), W / 2, y); };
    const txt = (s, y, col = '#7fd8f5', f = 22) => { c.fillStyle = col; c.font = `700 ${f}px Arial`; c.fillText(s, W / 2, y); };
    const wal = this.pay?.kind === 'phone' ? (this.pay.os === 'ios' ? 'Apple Pay' : 'Google Pay') : null;
    if (!ph){ c.fillStyle = '#5fb8ff'; c.font = '800 40px Arial'; c.fillText('HOŤÁK PAY', W / 2, 110); txt('Terminál připraven', 165, '#7fd8f5', 20); txt('Visa · Mastercard · Apple Pay · Google Pay', 200, '#5d8aa3', 14); }
    else if (ph === 'amt'){ amt(80); txt('Potvrďte částku', 150, '#7fd8f5', 24);
      c.fillStyle = `rgba(60,220,116,${.55 + .45 * Math.sin(p * 6)})`; rr(c, W / 2 - 60, 180, 120, 44, 10); c.fill(); c.fillStyle = '#06210f'; c.font = '900 28px Arial'; c.fillText('✓ OK', W / 2, 203); }
    else if (ph === 'err'){ c.fillStyle = 'rgba(160,20,20,.55)'; c.fillRect(0, 0, W, H); c.fillStyle = '#ff6b6b'; c.font = '900 64px Arial'; c.fillText('!', W / 2, 80); txt('CHYBA ČTENÍ', 150, '#ffb0b0', 28); txt('Přiložte znovu', 195, '#ffd0d0', 20); }
    else if (ph === 'dec'){ c.fillStyle = '#5a0b0b'; c.fillRect(0, 0, W, H); c.save(); c.translate(W / 2, 82); c.strokeStyle = '#ff4a4a'; c.lineWidth = 10; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, 40, 0, 7); c.stroke(); c.beginPath(); c.moveTo(-16, -16); c.lineTo(16, 16); c.moveTo(16, -16); c.lineTo(-16, 16); c.stroke(); c.restore();
      txt('ZAMÍTNUTO', 160, '#ff7070', 34); txt(this.ex?.sub || 'Transakce zamítnuta', 205, '#ffc0c0', 17); }
    else if (ph === 'pin'){ amt(60, 36); txt('Zadejte PIN', 118, '#7fd8f5', 24); const n = this.ex?.pin || 0;
      for (let i = 0; i < 4; i++){ const x = W / 2 - 75 + i * 50; c.strokeStyle = '#7fd8f5'; c.lineWidth = 3; rr(c, x - 18, 150, 36, 44, 8); c.stroke(); if (i < n){ c.fillStyle = '#fff'; c.beginPath(); c.arc(x, 172, 9, 0, 7); c.fill(); } }
      txt('Zákazník zadává PIN…', 230, '#5d8aa3', 15); }
    else if (ph === 'tap'){
      amt(70); c.strokeStyle = '#7fd8f5'; c.lineWidth = 6; c.lineCap = 'round';
      for (let i = 0; i < 3; i++){ const a = (Math.sin(p * 5 - i * .9) + 1) / 2; c.globalAlpha = .25 + a * .75; c.beginPath(); c.arc(W / 2 - 30, 145, 16 + i * 16, -.75, .75); c.stroke(); }
      c.globalAlpha = 1; txt('Přiložte kartu', 210); txt('nebo mobil', 240, '#5d8aa3', 16); }
    else if (ph === 'read'){ amt(70); txt(this.isPh ? 'Čtení telefonu…' : 'Čtení karty…', 140);
      c.fillStyle = 'rgba(127,216,245,.2)'; rr(c, 66, 180, 220, 12, 6); c.fill(); c.fillStyle = '#7fd8f5'; rr(c, 66, 180, Math.max(12, 220 * Math.min(1, p / .6)), 12, 6); c.fill(); }
    else if (ph === 'proc'){ c.lineWidth = 9; c.strokeStyle = 'rgba(127,216,245,.2)'; c.beginPath(); c.arc(W / 2, 100, 40, 0, 7); c.stroke();
      c.strokeStyle = '#7fd8f5'; c.lineCap = 'round'; c.beginPath(); c.arc(W / 2, 100, 40, p * 7, p * 7 + 1.8); c.stroke();
      txt(this.ex?.sub || 'Zpracování…', 180); txt(wal ? wal + ' · ' + this.pay.net : 'Nevyjímejte kartu', 215, '#5d8aa3', 16); }
    else if (ph === 'ok'){ const s = Math.min(1, p / .3), pop = s < 1 ? s * 1.15 : 1 + Math.max(0, .15 - (p - .3)) ;
      c.save(); c.translate(W / 2, 90); c.scale(pop, pop); c.fillStyle = '#3cdc74'; c.beginPath(); c.arc(0, 0, 46, 0, 7); c.fill();
      c.strokeStyle = '#06210f'; c.lineWidth = 10; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-20, 2); c.lineTo(-5, 18); c.lineTo(22, -14); c.stroke(); c.restore();
      if (p < 1){ c.strokeStyle = `rgba(92,240,138,${1 - p})`; c.lineWidth = 4; c.beginPath(); c.arc(W / 2, 90, 46 + p * 80, 0, 7); c.stroke(); }
      txt('SCHVÁLENO', 175, '#5cf08a', 32); txt(fmt(this.price), 218, '#bff5cf', 22); }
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
    this.phBody.material.color.setHex(p.os === 'android' ? 0x2a3138 : 0x1b1c20);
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
