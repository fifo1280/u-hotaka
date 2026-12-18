// Table maintenance: people leave a mess on the bistro tables (wipe it), sometimes a table breaks (stand it up and screw the leg back on)
import * as THREE from 'three';
import * as T from './textures.js';
import { Audio } from './audio.js';

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .7, ...o });
const SPOTS = [[6.2, 2.6], [-4.6, 6.4], [8.4, 7.6], [9.4, 10.8]];
const SCREWS = [[.16, .16], [-.16, .16], [-.16, -.16], [.16, -.16]];

export class Tables {
  constructor(scene, ctx){
    this.list = []; this.t = 35; this.penT = 0;
    const wood = new THREE.MeshStandardMaterial({ map: ctx.woodDark, color: '#b08060', roughness: .75 }), iron = M('#2a2420', { metalness: .5, roughness: .45 }), steel = M('#c8ccd2', { metalness: .9, roughness: .25 });
    SPOTS.forEach(([x, z], i) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.userData.dynamic = true; scene.add(g);
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(.3, .32, .04, 20), iron); foot.position.y = .02; foot.receiveShadow = true; g.add(foot);
      const plate = new THREE.Mesh(new THREE.BoxGeometry(.42, .02, .42), iron); plate.position.y = .05; g.add(plate);
      // the upper part (leg + top) can fall over; pivot at the foot
      const up = new THREE.Group(); up.position.y = .06; g.add(up);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(.045, .05, 1.04, 12), iron); leg.position.y = .52; leg.castShadow = true; up.add(leg);
      const flange = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, .02, 16), iron); flange.position.y = .01; up.add(flange);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .05, 24), wood); top.position.y = 1.06; top.castShadow = true; top.receiveShadow = true; up.add(top);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(.42, .012, 6, 32), iron); rim.rotation.x = Math.PI / 2; rim.position.y = 1.06; up.add(rim);
      const mess = new THREE.Group(); mess.position.y = 1.085; up.add(mess);
      const screws = SCREWS.map(([sx, sz]) => { const s = new THREE.Group(); s.position.set(sx, .07, sz);
        const head = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .008, 12), steel); s.add(head);
        const slot = new THREE.Mesh(new THREE.BoxGeometry(.03, .003, .005), M('#2a2a2a')); slot.position.y = .005; s.add(slot);
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .05, 6), steel); shaft.position.y = -.025; s.add(shaft);
        g.add(s); return s; });
      const tb = { i, x, z, g, up, mess, screws, state: 'ok', fixed: 4, step: 0, key: 'table' + i };
      screws.forEach(s => s.position.y = .052);
      this.list.push(tb);
      ctx.solids.push({ x, z, r: .45 }); ctx.colliders.push({ x, z, r: .7 });
    });
    // screwdriver + toolbox (shown while repairing)
    const sd = this.driver = new THREE.Group();
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(.022, .018, .12, 10), M('#e8a020', { roughness: .5 })); handle.position.y = .2; sd.add(handle);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(.023, .023, .04, 10), M('#1a1a1a')); grip.position.y = .16; sd.add(grip);
    const blade = new THREE.Mesh(new THREE.CylinderGeometry(.004, .004, .14, 6), steel); blade.position.y = .07; sd.add(blade);
    sd.visible = false; sd.userData.dynamic = true; scene.add(sd);
    const box = this.box = new THREE.Group(); box.userData.dynamic = true;
    const bb = new THREE.Mesh(new THREE.BoxGeometry(.42, .2, .22), M('#c8202f', { roughness: .45, metalness: .2 })); bb.position.y = .1; box.add(bb);
    const hd = new THREE.Mesh(new THREE.TorusGeometry(.08, .012, 6, 16, Math.PI), M('#1a1a1a')); hd.position.y = .2; box.add(hd);
    box.visible = false; scene.add(box);
  }
  fillMess(tb){
    const m = tb.mess; m.clear();
    const cupC = ['#f2eadc', '#c8202f', '#2a6fb3', '#f2eadc'];
    const n = 2 + (Math.random() * 3 | 0);
    for (let i = 0; i < n; i++){ const a = Math.random() * 6.28, r = Math.random() * .26;
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(.04, .03, .1, 12), M(cupC[i % 4], { roughness: .6 }));
      if (Math.random() < .35){ cup.rotation.z = Math.PI / 2; cup.position.set(Math.cos(a) * r, .04, Math.sin(a) * r); } else cup.position.set(Math.cos(a) * r, .05, Math.sin(a) * r);
      m.add(cup); }
    for (let i = 0; i < 3; i++){ const nap = new THREE.Mesh(new THREE.IcosahedronGeometry(.035 + Math.random() * .02, 0), M('#f6f6f2', { roughness: 1, flatShading: true })); nap.position.set((Math.random() - .5) * .5, .03, (Math.random() - .5) * .5); nap.scale.y = .6; m.add(nap); }
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(.09, .08, .01, 16), M('#f4efe0')); plate.position.set((Math.random() - .5) * .3, .006, (Math.random() - .5) * .3); m.add(plate);
    for (let i = 0; i < 10; i++){ const cr = new THREE.Mesh(new THREE.BoxGeometry(.012, .006, .01), M('#c08040')); cr.position.set((Math.random() - .5) * .6, .004, (Math.random() - .5) * .6); m.add(cr); }
    const spill = new THREE.Mesh(new THREE.CircleGeometry(.08 + Math.random() * .06, 14), M('#4a2410', { roughness: .15 })); spill.rotation.x = -Math.PI / 2; spill.position.set((Math.random() - .5) * .3, .002, (Math.random() - .5) * .3); m.add(spill);
  }
  breakTable(tb){
    tb.state = 'broken'; tb.step = 0; tb.fixed = 0; tb.fall = 0; tb.fallDir = Math.random() * 6.28;
    tb.screws.forEach(s => { s.position.y = .085; s.visible = false; });
  }
  event(game){
    const ok = this.list.filter(t => t.state === 'ok'); if (!ok.length || this.list.filter(t => t.state !== 'ok').length >= 2) return;
    const tb = ok[(Math.random() * ok.length) | 0];
    const now = performance.now() / 1000, canBreak = now - (this.lastBreak ?? -1e9) > 300 && Math.random() < .15;   // a table breaks rarely: max once per 5 min
    if (!canBreak){ tb.state = 'mess'; this.fillMess(tb); game.app.toast('🧽 Někdo nechal bordel na stole – jdi uklidit!', 'gold'); }
    else { this.lastBreak = now; this.breakTable(tb); game.app.toast('💥 Někdo rozbil stůl! Vezmi nářadí a oprav ho', 'bad', 6); Audio.play('bell'); game.dawidSay?.([['Hoťák! Stolik się przewrócił, napraw go!', 'Hoťáku! Stolek se převrátil, oprav ho!']][0]); }
  }
  interactables(){ return this.list.filter(t => t.state !== 'ok').map(t => ({ kind: 'table', tb: t, key: t.key, p: new THREE.Vector3(t.x, .9, t.z), reach: 2.8, rad: .7, x: t.x, z: t.z })); }
  options(t, game, add){
    const tb = t.tb; let info = '', meter = null;
    if (tb.state === 'mess'){ info = '🧽 <b>Stůl je špinavý</b> – kelímky, ubrousky, drobky, rozlitá čokoláda.'; add('🧽 Uklidit a utřít stůl', () => game.doBusy(2.6, () => { tb.state = 'ok'; tb.mess.clear(); game.rep = Math.min(100, game.rep + 1); game.app.toast('✨ Stůl uklizen (+1 reputace)', 'good'); game.updateHud(); }, 'Sbírám kelímky a utírám stůl…')); }
    else if (tb.state === 'broken'){
      if (tb.step === 0){ info = '💥 <b>Rozbitý stůl</b> – noha se utrhla od patky. Potřebuješ nářadí.'; add('🧰 Přinést kufřík s nářadím', () => game.doBusy(1.4, () => { tb.step = 1; this.box.visible = true; this.box.position.set(tb.x + .55, 0, tb.z + .2); }, 'Nesu nářadí…')); }
      else if (tb.step === 1){ info = '🪑 Stůl leží na zemi. Postav ho a nasaď nohu na patku.'; add('💪 Zvednout stůl a nasadit nohu', () => game.doBusy(1.8, () => { tb.step = 2; tb.lift = 0; tb.screws.forEach(s => { s.visible = true; s.position.y = .085; }); }, 'Zvedám stůl…')); }
      else {
        const left = 4 - tb.fixed;
        if (game.crankOn && game.crankMode === 'screw'){
          info = `🔩 <b>Šroubuj!</b> Krouž ${game.app.isTouch ? 'prstem v kruhu' : 'myší dokola'} – šroub ${tb.fixed + 1}/4`; meter = { q: game.crankProg, a: .9, b: 1.1, max: 1.1 };
          add('✋ Pustit šroubovák', () => game.endCrank());
        } else { info = `🔩 Noha drží jen volně – dotáhni šrouby (${tb.fixed}/4).`; add(`🪛 Šroubovat šroub ${tb.fixed + 1}/4`, () => game.startScrew(tb)); }
      }
    }
    return { info, meter };
  }
  update(dt, game, camera){
    if (game.running && game.mode !== 'tutorial'){ this.t -= dt; if (this.t <= 0){ this.t = 45 + Math.random() * 40; this.event(game); } }
    // neglect costs reputation
    const bad = this.list.filter(t => t.state !== 'ok').length;
    if (bad && game.running){ this.penT += dt * bad; if (this.penT > 30){ this.penT = 0; game.rep = Math.max(0, game.rep - 1); game.updateHud?.(); if (Math.random() < .5) game.app.toast('😒 Lidi si stěžují na stoly…', 'bad'); } }
    for (const tb of this.list){
      if (tb.state === 'broken'){
        const k = Math.min(1, dt * 4);
        const want = tb.step < 2 ? 1 : 0;
        tb.fall = (tb.fall ?? 0) + (want - (tb.fall ?? 0)) * k;
        const a = tb.fall * 1.42; tb.up.rotation.set(Math.cos(tb.fallDir) * a, 0, Math.sin(tb.fallDir) * a);
        tb.up.position.set(Math.sin(tb.fallDir) * tb.fall * -.1, .06 + tb.fall * .03, Math.cos(tb.fallDir) * tb.fall * .1);
      } else { tb.up.rotation.set(0, 0, 0); tb.up.position.set(0, .06, 0); }
    }
    // screwing
    const d = this.driver;
    if (game.crankOn && game.crankMode === 'screw' && game.screwT){
      const tb = game.screwT, s = tb.screws[tb.fixed]; if (!s){ game.endCrank(); return; }
      const p = Math.min(1, game.crankProg / 1.0); s.rotation.y = -game.crankAng * 1.5; s.position.y = .085 - p * .033;
      d.visible = true; d.position.set(tb.x + s.position.x, s.position.y + .004, tb.z + s.position.z); d.rotation.set(0, -game.crankAng * 1.5, 0);
      if (game.crankProg >= 1){ s.position.y = .052; tb.fixed++; game.endCrank(); game.app.toast(`🔩 Šroub dotažen (${tb.fixed}/4)`, 'good');
        if (tb.fixed >= 4){ tb.state = 'ok'; tb.step = 0; this.box.visible = false; game.rep = Math.min(100, game.rep + 3); game.app.toast('🛠 Stůl opraven! +3 reputace', 'gold'); game.dawidSay?.(['Złota rączka, synku!', 'Šikula, synku!']); game.updateHud?.(); } }
    } else d.visible = false;
  }
}
