// Procedural canvas textures – everything is generated, no external images needed.
import * as THREE from 'three';

export let maxAniso = 4;
export function setAniso(a){ maxAniso = a; }
// texture resolution scale (phones/tablets: .5 – iOS runs out of GPU memory with full-size facades → black walls)
export let texScale = 1;
export function setTexScale(s){ texScale = s; }
// iOS: 2D canvases can be wiped when the app goes to the background (and total canvas memory is capped).
// If WebGL then re-uploads, canvas-made textures come back blank → black facades. So on phones/tablets big static
// canvas textures are turned into a JPEG/PNG image, which the browser can always decode again, and the canvas is released.
export let persistCanvases = false;
export function setPersistCanvases(v){ persistCanvases = v; }
export function fr(t, alpha = false){
  if (!t || !persistCanvases) return t;
  const c = t.image; if (!c || !c.toBlob) return t;
  c.toBlob(b => { if (!b) return; const im = new Image(); im.onload = () => { t.image = im; t.needsUpdate = true; c.width = c.height = 1; }; im.src = URL.createObjectURL(b); }, alpha && c.width * c.height <= 600000 ? 'image/png' : 'image/jpeg', .9);
  return t;
}

function cv(w, h){ const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, srgb = true, rep){
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = maxAniso;
  if (rep){ t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return fr(t, true);
}
// ---------- real photo textures (assets/tex) ----------
export const PH = {};
export function loadPhotos(){
  return Promise.all(['wood', 'cobble', 'spruce', 'snow', 'plaster', 'stone', 'fire', 'oil', 'churros', 'hairg', 'linenG', 'leatherG', 'knitG', 'slate', 'steel', 'canvas', 'wetcobble', 'poff', 'krapfen', 'choco', 'sugar', 'tiles', 'paintwood', 'roof', 'cardboard', 'window', 'denimG', 'nylonG', 'furG', 'dip_schoko', 'dip_weiss', 'dip_nutella', 'dip_oreo', 'dip_karamell', 'potsteel', 'tread', 'food_churros', 'food_poffertjes', 'food_krapfen', 'food_kakao', 'awning', 'chalk', 'woolG', 'cottonG', 'board', 'plastic', 'sky', 'snowpatch', 'skyday', 'clock', 'bronze', 'ice', 'granite', 'giftwrap', 'bark', 'castiron', 'barrel', 'door', 'hut_gluehwein', 'hut_bratwurst', 'hut_lebkuchen', 'hut_langos', 'hut_crepes', 'hut_kunst', 'hut_pulsnitzer', 'hut_bowle', 'hut_kaese', 'hut_pyramide', 'poster', 'ceramic', 'fleeceG', 'corduroyG', 'rubberG', 'shopwindow', 'grain', 'brushed', 'dough'].map(n => new Promise(res => { const i = new Image(); i.onload = () => { PH[n] = i; res(); }; i.onerror = () => res(); i.src = `assets/tex/${n}.jpg`; })));
}
function photoTex(name, rep, { srgb = true, mirror = false, gray = false } = {}){
  const im = PH[name]; if (!im) return null;
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d');
  if (gray) g.filter = 'grayscale(1) contrast(1.5)';
  g.drawImage(im, 0, 0);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
  t.wrapS = t.wrapT = mirror ? THREE.MirroredRepeatWrapping : THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); return fr(t);
}
export const sprucePhoto = rep => photoTex('spruce', rep);
export const snowPhoto = rep => photoTex('snow', rep);
export const stonePhoto = rep => photoTex('stone', rep);
export const firePhoto = rep => photoTex('fire', rep);
export const oilPhoto = rep => photoTex('oil', rep, { mirror: true });
export const slatePhoto = rep => photoTex('slate', rep);
export const steelPhoto = rep => photoTex('steel', rep, { mirror: true });
export const canvasPhoto = rep => photoTex('canvas', rep);
export const wetCobblePhoto = rep => photoTex('wetcobble', rep);
export const foodPhoto = (n, rep) => photoTex(n, rep, { mirror: true });
export const churrosPhoto = rep => photoTex('churros', rep);
export const tilePhoto = rep => photoTex('tiles', rep);
export const dipPhoto = (n, rep = [1, 1]) => photoTex('dip_' + n, rep);
export const potPhoto = rep => photoTex('potsteel', rep);
export const roofPhoto = rep => photoTex('roof', rep);
export const photo = (n, rep = [1, 1], o) => photoTex(n, rep, o);   // generic access to any loaded photo
export const awningPhoto = rep => photoTex('awning', rep);
export const boardPhoto = rep => photoTex('board', rep);
export const plasticPhoto = rep => photoTex('plastic', rep, { mirror: true });
// v8.1 – real food photos for posters / menus / banners (cover-cropped into a rounded frame)
const FOODPH = { churros: 'food_churros', poffertjes: 'food_poffertjes', apfelkrapfen: 'food_krapfen', kakao: 'food_kakao' };
export function drawFoodPhoto(g, type, x, y, w, h, r = 14){
  const im = PH[FOODPH[type]]; if (!im) return false;
  const s = Math.max(w / im.width, h / im.height), sw = w / s, sh = h / s;
  g.save(); g.beginPath(); g.roundRect(x, y, w, h, r); g.clip();
  g.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, x, y, w, h); g.restore(); return true;
}
// kraft-paper label (paper cones / bags) — falls back to a plain label
export function kraftLabel(text, fg = '#b0182a'){
  if (!PH.cardboard) return null;
  const [c, g] = cv(256, 64); g.drawImage(PH.cardboard, 0, 0, 256, 256);
  g.fillStyle = fg; g.font = '700 30px Nunito, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 34);
  return tex(c, true);
}
const rnd = (a, b) => a + Math.random() * (b - a);
// seeded rand
export function rng(seed){ let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909), (s ^= s >>> 16) >>> 0) / 4294967296); }

// ---------- COBBLESTONE (wet granite setts) ----------
export function cobbleTextures(rep = 14){
  if (PH.cobble) return { map: photoTex('cobble', [rep * 1.4, rep * 1.4], {}), bump: photoTex('cobble', [rep * 1.4, rep * 1.4], { srgb: false, gray: true }), rough: null, photo: true };
  const S = 1024, [c, g] = cv(S, S), [hc, h] = cv(S, S), [rc, r] = cv(S, S);
  g.fillStyle = '#2a2622'; g.fillRect(0, 0, S, S);
  h.fillStyle = '#000'; h.fillRect(0, 0, S, S);
  r.fillStyle = '#d0d0d0'; r.fillRect(0, 0, S, S);
  const rows = 16, rh = S / rows;
  for (let y = 0; y < rows; y++){
    let x = (y % 2) * rh * 0.5 - rh;
    while (x < S){
      const w = rh * rnd(0.85, 1.35);
      const cx = x + w / 2, cy = y * rh + rh / 2;
      const tone = rnd(70, 125), warm = rnd(-6, 10);
      const col = `rgb(${tone + warm},${tone + warm * .5},${tone - 4})`;
      const rr = rh * 0.28;
      const draw = (ctx, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(x + 3, y * rh + 3, w - 6, rh - 6, rr); ctx.fill(); };
      draw(g, col);
      // stone speckle + highlight
      const grd = g.createRadialGradient(cx - w * .15, cy - rh * .2, 2, cx, cy, w * .7);
      grd.addColorStop(0, 'rgba(255,240,220,.18)'); grd.addColorStop(1, 'rgba(0,0,0,.25)');
      g.fillStyle = grd; g.beginPath(); g.roundRect(x + 3, y * rh + 3, w - 6, rh - 6, rr); g.fill();
      for (let i = 0; i < 25; i++){ g.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},${rnd(.03, .12)})`; g.fillRect(rnd(x + 5, x + w - 5), rnd(y * rh + 5, y * rh + rh - 5), 2, 2); }
      const hg = h.createRadialGradient(cx, cy, 2, cx, cy, w * .6);
      hg.addColorStop(0, '#fff'); hg.addColorStop(.7, '#aaa'); hg.addColorStop(1, '#333');
      h.fillStyle = hg; h.beginPath(); h.roundRect(x + 3, y * rh + 3, w - 6, rh - 6, rr); h.fill();
      // wet stones are glossier
      draw(r, `rgb(${rnd(60, 140)|0},0,0)`.replace(/rgb\((\d+),0,0\)/, (m, v) => `rgb(${v},${v},${v})`));
      x += w;
    }
  }
  // puddles / snow dust
  for (let i = 0; i < 18; i++){
    const px = rnd(0, S), py = rnd(0, S), pr = rnd(30, 110);
    const pg = r.createRadialGradient(px, py, 0, px, py, pr);
    pg.addColorStop(0, 'rgba(10,10,10,.9)'); pg.addColorStop(1, 'rgba(10,10,10,0)');
    r.fillStyle = pg; r.fillRect(px - pr, py - pr, pr * 2, pr * 2);
  }
  for (let i = 0; i < 400; i++){ g.fillStyle = `rgba(235,240,255,${rnd(.05, .25)})`; g.beginPath(); g.arc(rnd(0, S), rnd(0, S), rnd(1, 4), 0, 7); g.fill(); }
  return { map: tex(c, true, [rep, rep]), bump: tex(hc, false, [rep, rep]), rough: tex(rc, false, [rep, rep]) };
}

// ---------- FACADE ----------
// opts: {w (m), h (m), floors, cols, color, trim, windowStyle, lit(0..1), seed, shop, ground}
export function facadeTexture(o){
  const ppm = 48 * texScale, cap = Math.round(2048 * texScale), W = Math.min(cap, Math.round(o.w * ppm)), H = Math.min(cap, Math.round(o.h * ppm));
  const [c, g] = cv(W, H), [ec, e] = cv(W, H);
  const R = rng(o.seed || 1);
  g.fillStyle = o.color; g.fillRect(0, 0, W, H);
  if (PH.plaster){ const pc = document.createElement('canvas'); pc.width = pc.height = 512; const pg = pc.getContext('2d'); pg.drawImage(PH.plaster, 0, 0, 256, 256); pg.save(); pg.scale(-1, 1); pg.drawImage(PH.plaster, -512, 0, 256, 256); pg.restore(); pg.save(); pg.scale(1, -1); pg.drawImage(PH.plaster, 0, -512, 256, 256); pg.scale(-1, 1); pg.drawImage(PH.plaster, -512, -512, 256, 256); pg.restore();
    g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = g.createPattern(pc, 'repeat'); g.fillRect(0, 0, W, H); g.restore(); }
  e.fillStyle = '#000'; e.fillRect(0, 0, W, H);
  // plaster noise + dirt gradient
  for (let i = 0; i < W * H / 60; i++){ g.fillStyle = `rgba(${R() < .5 ? '255,255,255' : '0,0,0'},${R() * .05})`; g.fillRect(R() * W, R() * H, 2, 2); }
  const dg = g.createLinearGradient(0, H, 0, 0); dg.addColorStop(0, 'rgba(40,30,20,.35)'); dg.addColorStop(.25, 'rgba(0,0,0,0)'); g.fillStyle = dg; g.fillRect(0, 0, W, H);
  const floors = o.floors, gh = (o.ground || 1.25) / (floors + .25), fh = H / (floors + .25);
  const cols = o.cols, cw = W / cols;
  const sxm = o.w / W, sym = o.h / H, lay = { wins: [], doors: [], bands: [] };   // v10.18: layout in metres for the 3D facade kit
  const rect = (x, y, w, h) => ({ x: (x + w / 2) * sxm - o.w / 2, y: (H - (y + h / 2)) * sym, w: w * sxm, h: h * sym });
  // corner pilasters / quoins
  g.fillStyle = o.trim;
  if (o.quoins){ for (let y = 0; y < H; y += 26){ const ww = (y / 26) % 2 ? 22 : 34; g.fillRect(0, y, ww, 22); g.fillRect(W - ww, y, ww, 22); } }
  else { g.fillRect(0, 0, 16, H); g.fillRect(W - 16, 0, 16, H); }
  // cornices
  for (let f = 1; f <= floors; f++){
    const y = H - f * fh;
    if (f < floors) lay.bands.push((H - y) * sym);
    g.fillStyle = o.trim; g.fillRect(0, y - 4, W, f === floors ? 18 : 8);
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, y + (f === floors ? 14 : 4), W, 4);
  }
  // rusticated ground floor
  if (o.rustic){ g.fillStyle = 'rgba(0,0,0,.12)'; for (let y = H - fh; y < H; y += 18) g.fillRect(0, y, W, 2); }
  for (let f = 0; f < floors; f++){
    const yBase = H - f * fh;
    for (let i = 0; i < cols; i++){
      const cx = i * cw + cw / 2;
      if (f === 0 && o.shop && (i % 3 !== 1)){
        // shop window / arch
        const ww = cw * .7, wh = fh * .72, x = cx - ww / 2, y = yBase - wh - 4;
        g.fillStyle = o.trim; g.fillRect(x - 6, y - 6, ww + 12, wh + 6);
        g.fillStyle = '#1a1410'; g.beginPath(); g.moveTo(x, yBase - 4); g.lineTo(x, y + ww / 2); g.arc(cx, y + ww / 2, ww / 2, Math.PI, 0); g.lineTo(x + ww, yBase - 4); g.fill();
        const lit = R() < .85;
        if (lit){ const wg = e.createLinearGradient(0, y, 0, yBase); wg.addColorStop(0, '#ffcf80'); wg.addColorStop(1, '#c86a20'); e.fillStyle = wg; e.beginPath(); e.moveTo(x + 3, yBase - 6); e.lineTo(x + 3, y + ww / 2); e.arc(cx, y + ww / 2, ww / 2 - 3, Math.PI, 0); e.lineTo(x + ww - 3, yBase - 6); e.fill();
          g.fillStyle = '#ffd9a0'; g.beginPath(); g.moveTo(x + 3, yBase - 6); g.lineTo(x + 3, y + ww / 2); g.arc(cx, y + ww / 2, ww / 2 - 3, Math.PI, 0); g.lineTo(x + ww - 3, yBase - 6); g.fill();
          if (PH.shopwindow){   // v8.3: photo of a lit Christmas shop window inside the arch
            for (const [k, f] of [[g, 'none'], [e, 'brightness(1.15)']]){ k.save(); k.beginPath(); k.moveTo(x + 3, yBase - 6); k.lineTo(x + 3, y + ww / 2); k.arc(cx, y + ww / 2, ww / 2 - 3, Math.PI, 0); k.lineTo(x + ww - 3, yBase - 6); k.clip(); k.filter = f; k.drawImage(PH.shopwindow, x + 3, y, ww - 6, yBase - 6 - y); k.restore(); }
          } }
        continue;
      }
      if (f === 0 && i % 3 === 1 && o.shop){
        // door
        const dw = cw * .45, dh = fh * .78, x = cx - dw / 2, y = yBase - dh;
        lay.doors.push(rect(x, y, dw, dh));
        g.fillStyle = o.trim; g.fillRect(x - 8, y - 10, dw + 16, dh + 10);
        if (PH.door) g.drawImage(PH.door, 18, 0, 220, 500, x, y, dw, dh);
        else { g.fillStyle = '#3b2418'; g.fillRect(x, y, dw, dh);
        g.strokeStyle = '#24140c'; g.lineWidth = 3; g.strokeRect(x + 6, y + 6, dw / 2 - 9, dh - 12); g.strokeRect(x + dw / 2 + 3, y + 6, dw / 2 - 9, dh - 12); }
        continue;
      }
      const ww = Math.min(cw * .46, 60), wh = Math.min(fh * .58, 92), x = cx - ww / 2, y = yBase - fh * .5 - wh / 2 + 6;
      lay.wins.push(rect(x, y, ww, wh));
      // frame + sill + header
      g.fillStyle = o.trim; g.fillRect(x - 7, y - 7, ww + 14, wh + 14);
      g.fillRect(x - 11, y + wh + 6, ww + 22, 7);
      if (o.windowStyle === 'pediment'){ g.beginPath(); g.moveTo(x - 12, y - 8); g.lineTo(cx, y - 26); g.lineTo(x + ww + 12, y - 8); g.fill(); }
      else if (o.windowStyle === 'arch'){ g.beginPath(); g.arc(cx, y - 2, ww / 2 + 8, Math.PI, 0); g.fill(); }
      else { g.fillRect(x - 12, y - 16, ww + 24, 9); }
      const lit = R() < (o.lit ?? .5);
      const glassTop = lit ? '#ffd890' : '#1d2638', glassBot = lit ? '#e08a38' : '#0d1220';
      const wg = g.createLinearGradient(0, y, 0, y + wh); wg.addColorStop(0, glassTop); wg.addColorStop(1, glassBot);
      g.fillStyle = wg; g.fillRect(x, y, ww, wh);
      const phw = lit && PH.window;
      if (phw){   // real lit window photo (frame, muntins, curtains)
        g.drawImage(PH.window, x - 7, y - 7, ww + 14, wh + 14);
        e.save(); e.beginPath(); e.rect(x + 3, y + 3, ww - 6, wh - 6); e.clip(); e.filter = 'brightness(1.25) saturate(1.2)'; e.drawImage(PH.window, x - 7, y - 7, ww + 14, wh + 14); e.restore();   // glow shows the curtains
        e.fillStyle = '#000'; e.fillRect(cx - 3, y, 6, wh); e.fillRect(x, y - 7 + (wh + 14) * .53 - 2, ww, 5);
        if (R() < .2){ e.fillStyle = '#fff2b0'; g.fillStyle = '#ffeaa0'; const sx = cx, sy = y + wh * .3; for (const ctx of [e, g]){ ctx.beginPath(); for (let k = 0; k < 10; k++){ const a = k * Math.PI / 5 - Math.PI / 2, rr = k % 2 ? 6 : 14; ctx.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr); } ctx.fill(); } } // Herrnhut star!
        continue;
      }
      if (lit){
        const eg = e.createLinearGradient(0, y, 0, y + wh); eg.addColorStop(0, '#ffcc80'); eg.addColorStop(1, '#b85d18');
        e.fillStyle = eg; e.fillRect(x, y, ww, wh);
        // curtain silhouettes
        g.fillStyle = 'rgba(120,40,20,.35)'; g.fillRect(x, y, ww * .2, wh); g.fillRect(x + ww * .8, y, ww * .2, wh);
        e.fillStyle = 'rgba(0,0,0,.5)'; e.fillRect(x, y, ww * .2, wh); e.fillRect(x + ww * .8, y, ww * .2, wh);
        if (R() < .25){ e.fillStyle = '#ffe9a8'; for (let k = 0; k < 6; k++){ e.beginPath(); e.arc(x + ww * (k + .5) / 6, y + 8 + Math.sin(k) * 3, 2.5, 0, 7); e.fill(); } } // fairy lights in window
        if (R() < .2){ e.fillStyle = '#fff2b0'; g.fillStyle = '#ffeaa0'; const sx = cx, sy = y + wh * .45; for (const ctx of [e, g]){ ctx.beginPath(); for (let k = 0; k < 10; k++){ const a = k * Math.PI / 5 - Math.PI / 2, rr = k % 2 ? 6 : 14; ctx.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr); } ctx.fill(); } } // Herrnhut star!
      } else {
        g.fillStyle = 'rgba(120,150,200,.18)'; g.fillRect(x + 3, y + 3, ww * .35, wh * .4);
      }
      // mullions
      g.fillStyle = '#f3efe6'; g.fillRect(cx - 2, y, 4, wh); g.fillRect(x, y + wh * .38, ww, 4);
      e.fillStyle = '#000'; e.fillRect(cx - 2, y, 4, wh); e.fillRect(x, y + wh * .38, ww, 4);
    }
  }
  if (o.sign){
    g.font = `bold ${Math.round(fh * .16)}px Georgia, serif`; g.textAlign = 'center';
    g.fillStyle = '#e8c070'; g.fillText(o.sign, W / 2, H - fh + fh * .14);
    e.font = g.font; e.textAlign = 'center'; e.fillStyle = '#806020'; e.fillText(o.sign, W / 2, H - fh + fh * .14);
  }
  return { map: tex(c), emissive: tex(ec), lay };
}

export function slateTexture(){
  const S = 512, [c, g] = cv(S, S);
  g.fillStyle = '#2b2d33'; g.fillRect(0, 0, S, S);
  const rh = 22;
  for (let y = 0; y < S; y += rh){
    let x = ((y / rh) % 2) * 14 - 14;
    while (x < S){ const w = rnd(22, 34), t = rnd(36, 62); g.fillStyle = `rgb(${t},${t + 2},${t + 8})`; g.beginPath(); g.roundRect(x + 1, y + 1, w - 2, rh + 4, [0, 0, 8, 8]); g.fill(); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x, y + rh + 2, w, 2); x += w; }
  }
  for (let i = 0; i < 600; i++){ g.fillStyle = `rgba(240,245,255,${rnd(0, .2)})`; g.fillRect(rnd(0, S), rnd(0, S), 2, 1); }
  return tex(c, true, [1, 1]);
}

export function woodTexture(base = '#5a3220', vertical = false, plank = 64, tint = null){
  if (tint && PH.wood){
    const S = 512, [c, g] = cv(S, S); g.save(); if (vertical){ g.translate(S, 0); g.rotate(Math.PI / 2); } g.drawImage(PH.wood, 0, 0, S, S); g.restore();
    g.globalCompositeOperation = 'multiply'; g.fillStyle = tint; g.fillRect(0, 0, S, S);
    const t = tex(c, true, [1, 1]); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  }
  const S = 512, [c, g] = cv(S, S);
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  for (let p = 0; p < S; p += plank){
    const shade = rnd(-18, 18);
    g.fillStyle = `rgba(${shade > 0 ? '255,220,180' : '0,0,0'},${Math.abs(shade) / 160})`;
    vertical ? g.fillRect(p, 0, plank, S) : g.fillRect(0, p, S, plank);
    for (let i = 0; i < 40; i++){
      g.strokeStyle = `rgba(0,0,0,${rnd(.04, .16)})`; g.lineWidth = rnd(.5, 2); g.beginPath();
      const o = p + rnd(2, plank - 2);
      if (vertical){ g.moveTo(o, 0); g.bezierCurveTo(o + rnd(-6, 6), S * .3, o + rnd(-6, 6), S * .7, o, S); }
      else { g.moveTo(0, o); g.bezierCurveTo(S * .3, o + rnd(-6, 6), S * .7, o + rnd(-6, 6), S, o); }
      g.stroke();
    }
    g.fillStyle = 'rgba(0,0,0,.55)'; vertical ? g.fillRect(p, 0, 3, S) : g.fillRect(0, p, S, 3);
  }
  return tex(c, true, [1, 1]);
}

// ---------- STALL GRAPHICS ----------
export function churrosSignTexture(){
  const W = 1024, H = 512, [c, g] = cv(W, H), [ec, e] = cv(W, H);
  // fan of churros behind the text
  const drawChurro = (ctx, x, y, len, ang, glow) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    const gr = ctx.createLinearGradient(-26, 0, 26, 0);
    gr.addColorStop(0, glow ? '#b05a00' : '#a85a12'); gr.addColorStop(.5, glow ? '#ffd070' : '#f2b24a'); gr.addColorStop(1, glow ? '#b05a00' : '#a0520e');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.roundRect(-24, -len, 48, len, 22); ctx.fill();
    ctx.strokeStyle = 'rgba(110,50,0,.7)'; ctx.lineWidth = 4;
    for (const dx of [-12, 0, 12]){ ctx.beginPath(); ctx.moveTo(dx, -len + 14); ctx.lineTo(dx, -10); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 22; i++) ctx.fillRect(rnd(-18, 18), -rnd(10, len - 10), 3, 3);
    ctx.restore();
  };
  for (const ctx of [g, e]){
    const glow = ctx === e;
    const n = 9;
    for (let i = 0; i < n; i++){ const a = (i - (n - 1) / 2) * .17; drawChurro(ctx, W / 2 + a * 120, 300, 230 + (i % 2) * 30 - Math.abs(i - 4) * 12, a, glow); }
    // red holly/sparkles
    ctx.fillStyle = glow ? '#600' : '#c81e1e';
    for (const [x, y] of [[300, 130], [720, 120], [350, 200], [680, 210]]){ ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill(); }
    // text plate
    const txt = 'CHURROS';
    ctx.font = '900 168px Nunito, "Arial Black", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = glow ? '#5a2000' : '#7a2a00'; ctx.lineWidth = 34; ctx.strokeText(txt, W / 2, 360);
    ctx.strokeStyle = glow ? '#ffb030' : '#ffffff'; ctx.lineWidth = 12; ctx.strokeText(txt, W / 2, 360);
    const tg = ctx.createLinearGradient(0, 290, 0, 430); tg.addColorStop(0, '#fff7c0'); tg.addColorStop(.5, '#ffd23a'); tg.addColorStop(1, '#ff9a00');
    ctx.fillStyle = tg; ctx.fillText(txt, W / 2, 360);
  }
  return { map: tex(c), emissive: tex(ec) };
}

export function nameBoardTexture(text = 'U HOŤÁKA'){
  const W = 1024, H = 160, [c, g] = cv(W, H), [ec, e] = cv(W, H);
  const wg = g.createLinearGradient(0, 0, 0, H); wg.addColorStop(0, '#4a2412'); wg.addColorStop(1, '#2c140a');
  g.fillStyle = wg; g.fillRect(0, 0, W, H); e.fillStyle = '#000'; e.fillRect(0, 0, W, H);
  g.strokeStyle = '#c89a4a'; g.lineWidth = 6; g.strokeRect(10, 10, W - 20, H - 20);
  for (const ctx of [g, e]){
    ctx.font = '700 92px Nunito, Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = ctx === g ? '#ffe3a0' : '#c89030'; ctx.fillText('★ ' + text + ' ★', W / 2, H / 2 + 4);
  }
  return { map: tex(c), emissive: tex(ec) };
}

export function drawFood(g, type, x, y, s){
  g.save(); g.translate(x, y); g.scale(s, s);
  if (type === 'churros'){
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, 30, 90, 26, 0, 0, 7); g.fill();
    for (let i = 0; i < 4; i++){ g.save(); g.rotate(-.5 + i * .12); g.translate(-10 + i * 10, 0);
      const gr = g.createLinearGradient(0, -12, 0, 12); gr.addColorStop(0, '#a95a14'); gr.addColorStop(.5, '#f0b050'); gr.addColorStop(1, '#8f4a0c');
      g.fillStyle = gr; g.beginPath(); g.roundRect(-70, -11, 140, 22, 11); g.fill();
      g.strokeStyle = '#7a3a06'; g.lineWidth = 2; g.beginPath(); g.moveTo(-60, -3); g.lineTo(60, -3); g.moveTo(-60, 4); g.lineTo(60, 4); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.7)'; for (let k = 0; k < 14; k++) g.fillRect(rnd(-60, 60), rnd(-9, 9), 2, 2); g.restore(); }
    g.fillStyle = '#5a2a10'; g.beginPath(); g.ellipse(58, 20, 24, 14, 0, 0, 7); g.fill(); g.fillStyle = '#3a1806'; g.beginPath(); g.ellipse(58, 17, 18, 8, 0, 0, 7); g.fill();
  } else if (type === 'poffertjes'){
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, 10, 90, 40, 0, 0, 7); g.fill();
    for (let i = 0; i < 14; i++){ const a = i * 2.4, r = 14 + (i % 4) * 12; const px = Math.cos(a) * r * 1.6, py = Math.sin(a) * r * .55;
      const gr = g.createRadialGradient(px - 4, py - 4, 2, px, py, 15); gr.addColorStop(0, '#f6cf7a'); gr.addColorStop(1, '#b8691e'); g.fillStyle = gr; g.beginPath(); g.ellipse(px, py, 15, 11, 0, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,.85)'; for (let k = 0; k < 120; k++) g.fillRect(rnd(-70, 70), rnd(-28, 28), 2, 2);
    g.fillStyle = '#d02030'; for (const [px, py] of [[40, -10], [55, 5], [-50, 10]]){ g.beginPath(); g.arc(px, py, 9, 0, 7); g.fill(); }
  } else if (type === 'apfelkrapfen'){
    for (let i = 0; i < 3; i++){ const px = -45 + i * 45, py = (i % 2) * 10;
      const gr = g.createRadialGradient(px - 10, py - 10, 4, px, py, 40); gr.addColorStop(0, '#f4c770'); gr.addColorStop(1, '#a45a16');
      g.fillStyle = gr; g.beginPath(); g.ellipse(px, py, 38, 28, 0, 0, 7); g.fill();
      g.fillStyle = '#ead0a0'; g.beginPath(); g.ellipse(px, py - 2, 14, 7, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.8)'; for (let k = 0; k < 30; k++) g.fillRect(px + rnd(-30, 30), py + rnd(-22, 10), 2, 2); }
    g.fillStyle = '#c81e1e'; g.beginPath(); g.arc(70, -20, 16, 0, 7); g.fill(); g.fillStyle = '#4a7a20'; g.fillRect(68, -42, 4, 12);
  } else if (type === 'kakao'){
    g.fillStyle = '#7a4a2a'; g.beginPath(); g.roundRect(-40, -40, 70, 80, 10); g.fill();
    g.strokeStyle = '#7a4a2a'; g.lineWidth = 10; g.beginPath(); g.arc(34, 0, 18, -1.2, 1.2); g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-5, -40, 38, 12, 0, 0, 7); g.fill();
    g.fillStyle = '#5a2a10'; g.beginPath(); g.ellipse(-5, -40, 30, 8, 0, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 3; for (const dx of [-15, 0, 15]){ g.beginPath(); g.moveTo(dx - 5, -55); g.bezierCurveTo(dx + 8, -70, dx - 8, -80, dx + 4, -95); g.stroke(); }
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(60, 40, 30, 8, 0, 0, 7); g.fill();
  }
  g.restore();
}

export function panelTexture(type, label){
  const W = 256, H = 300, [c, g] = cv(W, H);
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#f6e4de'); bg.addColorStop(1, '#e8c8c0');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  if (!drawFoodPhoto(g, type, 14, 14, W - 28, 226)) drawFood(g, type, W / 2, 130, 1.1);
  g.fillStyle = '#7a2010'; g.font = '700 22px Nunito, Arial, sans-serif'; g.textAlign = 'center'; g.fillText(label, W / 2, H - 26);
  return tex(c);
}

export function menuBoardTexture(title, items){
  const W = 512, H = 720, [c, g] = cv(W, H), [ec, e] = cv(W, H);
  const chalk = !!PH.chalk;
  if (chalk){ g.drawImage(PH.chalk, 0, 0, W, H); g.strokeStyle = '#6a4424'; g.lineWidth = 16; g.strokeRect(0, 0, W, H); }
  else { g.fillStyle = '#fbf6ec'; g.fillRect(0, 0, W, H); g.fillStyle = '#2a2a2a'; g.fillRect(0, 0, W, 8); }
  e.fillStyle = chalk ? '#262626' : '#3a342a'; e.fillRect(0, 0, W, H); // backlit board
  g.font = '800 46px Nunito, Arial'; g.fillStyle = chalk ? '#ffd8d0' : '#c8202f'; g.textAlign = 'center'; g.fillText(title, W / 2, 70);
  if (!drawFoodPhoto(g, items[0].img, 40, 90, W - 80, 170, 12)){ g.fillStyle = '#ffd23a'; g.beginPath(); g.roundRect(40, 90, W - 80, 160, 18); g.fill(); drawFood(g, items[0].img, W / 2, 175, .95); }
  g.textAlign = 'left'; let y = 300;
  for (const it of items){
    g.fillStyle = chalk ? '#ffd23a' : '#c8202f'; g.font = '800 30px Nunito, Arial'; g.fillText(it.name, 34, y);
    g.fillStyle = chalk ? '#f4f2ec' : '#222'; g.font = '600 22px Inter, Arial';
    for (const [n, p] of it.rows){ y += 34; g.fillText(n, 46, y); g.textAlign = 'right'; g.fillText(p, W - 34, y); g.textAlign = 'left'; }
    y += 52;
  }
  return { map: tex(c), emissive: tex(ec) };
}

export function bannerTexture(text, color = '#e04a1a', img = 'poffertjes'){
  const W = 256, H = 512, [c, g] = cv(W, H);
  g.fillStyle = color; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(0,0,0,.12)'; for (let y = 0; y < H; y += 8) g.fillRect(0, y, W, 2);
  g.save(); g.translate(W / 2, 60); g.font = '800 42px Nunito, Arial'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(text, 0, 0); g.restore();
  if (PH[FOODPH[img]]){ g.fillStyle = '#fff'; g.beginPath(); g.roundRect(18, 120, W - 36, 236, 16); g.fill(); drawFoodPhoto(g, img, 26, 128, W - 52, 220, 12); }
  else { g.fillStyle = '#fff3'; g.beginPath(); g.arc(W / 2, 230, 95, 0, 7); g.fill(); drawFood(g, img, W / 2, 235, 1.05); }
  return tex(c);
}

export function posterTexture(){ // the churros pattern poster on the back wall
  const W = 256, H = 640, [c, g] = cv(W, H);
  if (PH.poster){ g.drawImage(PH.poster, 0, 0, W, H); return tex(c); }
  g.fillStyle = '#f3a23a'; g.fillRect(0, 0, W, H);
  const types = ['churros', 'poffertjes', 'apfelkrapfen', 'kakao'];
  for (let i = 0; i < 26; i++) drawFood(g, types[i % 4], rnd(20, W - 20), rnd(20, H - 20), rnd(.35, .6));
  return tex(c);
}

export function glowSprite(color = '255,200,120'){
  const S = 128, [c, g] = cv(S, S);
  const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  gr.addColorStop(0, `rgba(${color},1)`); gr.addColorStop(.2, `rgba(${color},.55)`); gr.addColorStop(1, `rgba(${color},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, S, S); return tex(c);
}
export function snowSprite(){
  const S = 64, [c, g] = cv(S, S);
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.4, 'rgba(255,255,255,.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, S, S); return tex(c);
}
export function labelTexture(text, bg = '#fff', fg = '#c8202f', w = 256, h = 64, font = '700 34px Nunito, Arial'){
  const [c, g] = cv(w, h); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 2); return tex(c);
}
export function clockTexture(){
  const S = 256, [c, g] = cv(S, S);
  if (PH.clock){
    g.save(); g.beginPath(); g.arc(128, 128, 127, 0, 7); g.clip(); g.drawImage(PH.clock, 0, 0, S, S); g.restore();
    g.strokeStyle = '#e8c060'; g.lineCap = 'round'; g.lineWidth = 7; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 46, 128 + 9); g.stroke();
    g.lineWidth = 4; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 - 8, 128 - 74); g.stroke();
    return tex(c);
  }
  g.fillStyle = '#1b2a4a'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill();
  g.strokeStyle = '#d8b050'; g.lineWidth = 10; g.stroke();
  g.fillStyle = '#d8b050'; g.font = 'bold 26px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const rom = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  rom.forEach((r, i) => { const a = i / 12 * Math.PI * 2 - Math.PI / 2; g.fillText(r, 128 + Math.cos(a) * 96, 128 + Math.sin(a) * 96); });
  g.strokeStyle = '#d8b050'; g.lineWidth = 7; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 50, 128 + 10); g.stroke();
  g.lineWidth = 4; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 - 8, 128 - 80); g.stroke();
  return tex(c);
}
export function skyTexture(day = false){
  const W = 1024, H = 512, [c, g] = cv(W, H);
  const gr = g.createLinearGradient(0, 0, 0, H);
  if (day){ gr.addColorStop(0, '#4f8fe0'); gr.addColorStop(.45, '#8fbcf0'); gr.addColorStop(.7, '#cfe4f8'); gr.addColorStop(1, '#f4f1e6'); }
  else { gr.addColorStop(0, '#070d22'); gr.addColorStop(.45, '#1c2c55'); gr.addColorStop(.7, '#4c5f8c'); gr.addColorStop(.85, '#a8808a'); gr.addColorStop(1, '#d8a07c'); }
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const R = rng(day ? 5 : 9);
  if (!day){ for (let i = 0; i < 260; i++){ const y = R() * H * .55; g.fillStyle = `rgba(255,255,240,${.25 + R() * .7})`; const r = R() < .1 ? 2 : 1; g.fillRect(R() * W, y, r, r); } }
  else { for (let i = 0; i < 26; i++){ const x = R() * W, y = 60 + R() * 200, w = 90 + R() * 160; g.fillStyle = 'rgba(255,255,255,.55)'; for (let k = 0; k < 7; k++){ g.beginPath(); g.ellipse(x + (k - 3) * w / 8, y + Math.sin(k * 1.7) * 8, w / 6, 14 + R() * 10, 0, 0, 7); g.fill(); } } }
  return tex(c);
}
export function stripeTexture(c1 = '#c8202f', c2 = '#f6f0e4', n = 8){
  const [c, g] = cv(256, 64);
  for (let i = 0; i < n; i++){ g.fillStyle = i % 2 ? c2 : c1; g.fillRect(i * 256 / n, 0, 256 / n + 1, 64); }
  const sh = g.createLinearGradient(0, 0, 0, 64); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.28)'); g.fillStyle = sh; g.fillRect(0, 0, 256, 64);
  return tex(c);
}
export function skylineTexture(){
  const W = 2048, H = 256, [c, g] = cv(W, H); g.clearRect(0, 0, W, H); const R = rng(77);
  g.fillStyle = '#fff';
  let x = 0; while (x < W){ const w = 40 + R() * 90, h = 50 + R() * 90; g.fillRect(x, H - h, w, h);
    if (R() < .5){ g.beginPath(); g.moveTo(x - 4, H - h); g.lineTo(x + w / 2, H - h - 30 - R() * 30); g.lineTo(x + w + 4, H - h); g.fill(); }
    if (R() < .12){ g.fillRect(x + w / 2 - 5, H - h - 110, 10, 110); g.beginPath(); g.moveTo(x + w / 2 - 10, H - h - 110); g.lineTo(x + w / 2, H - h - 160); g.lineTo(x + w / 2 + 10, H - h - 110); g.fill(); }
    x += w + R() * 6; }
  return tex(c);
}
export function faceTexture(o){
  // o: skin, eyes, brows, beard, lips, blush, freckles, glasses(drawn in mesh)
  const W = 256, H = 256, [c, g] = cv(W, H);
  g.fillStyle = o.skin; g.fillRect(0, 0, W, H);
  // cheeks
  const bl = g.createRadialGradient(70, 150, 2, 70, 150, 34); bl.addColorStop(0, 'rgba(230,90,90,.35)'); bl.addColorStop(1, 'rgba(230,90,90,0)'); g.fillStyle = bl; g.fillRect(30, 110, 80, 80);
  const br2 = g.createRadialGradient(186, 150, 2, 186, 150, 34); br2.addColorStop(0, 'rgba(230,90,90,.35)'); br2.addColorStop(1, 'rgba(230,90,90,0)'); g.fillStyle = br2; g.fillRect(146, 110, 80, 80);
  if (o.freckles){ g.fillStyle = 'rgba(120,60,30,.45)'; for (let i = 0; i < 30; i++) g.fillRect(rnd(60, 196), rnd(125, 160), 3, 3); }
  if (o.beard){
    g.fillStyle = o.beard; g.globalAlpha = o.stubble ? .35 : .95;
    g.beginPath(); g.moveTo(40, 130); g.quadraticCurveTo(50, 250, 128, 256); g.quadraticCurveTo(206, 250, 216, 130); g.lineTo(196, 140); g.quadraticCurveTo(128, 230, 60, 140); g.fill();
    g.globalAlpha = 1;
  }
  return tex(c);
}

// ---- v5 textures ----
export function snowPatchTexture(){
  const S = 256, [c, g] = cv(S, S), R = rng(31);
  g.clearRect(0, 0, S, S);
  for (let k = 0; k < 26; k++){ const a = R() * 6.28, d = R() * 70, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d * .8, r = 22 + R() * 38;
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(244,248,255,.95)'); gr.addColorStop(.6, 'rgba(236,242,252,.7)'); gr.addColorStop(1, 'rgba(236,242,252,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  for (let i = 0; i < 160; i++){ g.fillStyle = `rgba(255,255,255,${.3 + R() * .5})`; g.fillRect(R() * S, R() * S, 2, 2); }
  const sp = PH.snowpatch || PH.snow; if (sp){ g.globalCompositeOperation = 'source-atop'; g.drawImage(sp, 0, 0, S, S); }
  const m = g.createRadialGradient(128, 128, 60, 128, 128, 128); m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'destination-in'; g.fillStyle = m; g.fillRect(0, 0, S, S);
  return tex(c);
}
export function puddleTexture(){
  const S = 256, [c, g] = cv(S, S); const gr = g.createRadialGradient(128, 128, 10, 128, 128, 120);
  gr.addColorStop(0, 'rgba(20,28,48,.85)'); gr.addColorStop(.7, 'rgba(24,34,60,.6)'); gr.addColorStop(1, 'rgba(24,34,60,0)'); g.fillStyle = gr; g.save(); g.translate(128, 128); g.scale(1, .65); g.translate(-128, -128); g.fillRect(0, 0, S, S); g.restore();
  g.strokeStyle = 'rgba(200,220,255,.18)'; g.lineWidth = 2; for (let i = 1; i < 4; i++){ g.beginPath(); g.ellipse(128, 128, 20 + i * 24, (20 + i * 24) * .65, 0, 0, 7); g.stroke(); }
  return tex(c);
}

// ---------- extra stall surfaces (v6) ----------
// aluminium diamond tread plate for the stall floor
export function treadTexture(rep = [6, 3]){
  if (PH.tread) return photoTex('tread', [rep[0] * 2.2, rep[1] * 2.2]);
  const S = 256, [c, g] = cv(S, S);
  const gr = g.createLinearGradient(0, 0, S, S); gr.addColorStop(0, '#9aa0a8'); gr.addColorStop(.5, '#b8bec6'); gr.addColorStop(1, '#8e949c');
  g.fillStyle = gr; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 2500; i++){ g.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},${rnd(.02, .07)})`; g.fillRect(rnd(0, S), rnd(0, S), rnd(1, 3), 1); }
  const st = 32;
  for (let y = 0; y < S + st; y += st) for (let x = 0; x < S + st; x += st){
    const ox = (y / st) % 2 ? st / 2 : 0, cx = x + ox, cy = y, a = ((y / st) % 2 ? 1 : -1) * .7;
    g.save(); g.translate(cx, cy); g.rotate(a);
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(1.5, 1.5, 11, 2.6, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(235,240,245,.85)'; g.beginPath(); g.ellipse(0, 0, 11, 2.4, 0, 0, 7); g.fill();
    g.restore();
  }
  // grime towards the edges
  const v = g.createRadialGradient(S / 2, S / 2, S * .2, S / 2, S / 2, S * .75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(40,30,20,.18)'); g.fillStyle = v; g.fillRect(0, 0, S, S);
  return tex(c, true, rep);
}
// painted tongue-and-groove planks (interior walls), photo wood multiplied with the paint colour
export function paintedPlanks(paint = '#f39a40', rep = [4, 1], photoRep = null){
  const S = 512, [c, g] = cv(S, S);
  if (PH.paintwood){   // photo of weathered orange-painted planks, nudged towards the requested paint
    g.filter = 'brightness(1.12) saturate(1.05)'; g.drawImage(PH.paintwood, 0, 0, S, S); g.filter = 'none';
    g.globalAlpha = .62; g.globalCompositeOperation = 'color'; g.fillStyle = paint; g.fillRect(0, 0, S, S); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    return tex(c, true, photoRep || rep);
  }
  g.fillStyle = paint; g.fillRect(0, 0, S, S);
  if (PH.wood){ g.globalAlpha = .45; g.globalCompositeOperation = 'multiply'; g.save(); g.translate(S, 0); g.rotate(Math.PI / 2); g.drawImage(PH.wood, 0, 0, S, S); g.restore(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  const pw = S / 5;
  for (let i = 0; i < 5; i++){
    const x = i * pw;
    g.fillStyle = `rgba(${Math.random() < .5 ? '255,240,210' : '0,0,0'},${rnd(.02, .08)})`; g.fillRect(x, 0, pw, S);
    g.fillStyle = 'rgba(60,25,5,.45)'; g.fillRect(x, 0, 3, S);
    g.fillStyle = 'rgba(255,230,190,.25)'; g.fillRect(x + 3, 0, 2, S);
    for (const y of [rnd(40, 120), rnd(300, 470)]){ g.fillStyle = 'rgba(70,60,50,.7)'; g.beginPath(); g.arc(x + pw / 2, y, 3.2, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(x + pw / 2 - .8, y - .8, 1.2, 0, 7); g.fill(); }   // nail heads
  }
  for (let i = 0; i < 18; i++){ g.fillStyle = `rgba(80,40,10,${rnd(.03, .08)})`; g.beginPath(); g.ellipse(rnd(0, S), rnd(S * .5, S), rnd(10, 40), rnd(6, 26), 0, 0, 7); g.fill(); }   // grease / wear spots
  return tex(c, true, rep);
}
// white glazed wall tiles with grout (backsplash behind the work counter)
export function tileTexture(rep = [12, 2], col = '#f2f0ea'){
  const S = 256, [c, g] = cv(S, S), n = 4, t = S / n;
  g.fillStyle = '#b8b2a6'; g.fillRect(0, 0, S, S);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++){
    const gr = g.createLinearGradient(x * t, y * t, x * t + t, y * t + t); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.5, col); gr.addColorStop(1, '#dcd8ce');
    g.fillStyle = gr; g.fillRect(x * t + 3, y * t + 3, t - 6, t - 6);
    g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x * t + 6, y * t + 6, t * .5, 3);
    if (Math.random() < .35){ g.fillStyle = `rgba(150,110,60,${rnd(.04, .1)})`; g.beginPath(); g.ellipse(x * t + rnd(15, t - 15), y * t + rnd(15, t - 15), rnd(4, 14), rnd(3, 9), 0, 0, 7); g.fill(); }   // grease specks
  }
  return tex(c, true, rep);
}
