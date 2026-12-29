// Photo mode: free camera, frozen time, filters, background blur, poses, frames and saving the picture.
// Self-contained: own UI (css/photo.css), own post-processing passes, own input. main.js only opens it and calls update().
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { insideStall } from './player.js';
import { ACT } from './motion.js';
import { Audio } from './audio.js';

const ic = n => `<svg class="ic"><use href="#i-${n}"/></svg>`;
const clamp = THREE.MathUtils.clamp, D2R = Math.PI / 180;
const FOV_MIN = 12, FOV_MAX = 95;
const BOX = { x: [-19, 19], y: [.2, 16], z: [-14, 23] };          // where the camera may fly

// ---------- post-processing ----------
const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
// background blur: one pass over a golden-angle spiral, sharp things in front never bleed into the blur behind them
class DofPass extends Pass {
  constructor(scene, camera, hideFx, taps){
    super(); this.scene = scene; this.camera = camera; this.hideFx = hideFx;
    this.rt = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, blending: THREE.NoBlending });
    this.focus = 4; this.px = new Uint8Array(4); this.col = new THREE.Color();
    this.quad = new FullScreenQuad(this.mat = new THREE.ShaderMaterial({
      defines: { N: taps }, depthTest: false, depthWrite: false,
      uniforms: { tColor: { value: null }, tDepth: { value: this.rt.texture }, uNear: { value: .1 }, uFar: { value: 900 }, uFocus: { value: 4 }, uR: { value: 0 }, uAspect: { value: 1 } },
      vertexShader: VERT,
      fragmentShader: `#include <packing>
        uniform sampler2D tColor, tDepth; uniform float uNear, uFar, uFocus, uR, uAspect; varying vec2 vUv;
        float dist(vec2 p){ return -perspectiveDepthToViewZ(unpackRGBAToDepth(texture2D(tDepth, p)), uNear, uFar); }
        float coc(float z){ float k = z > uFocus ? (z - uFocus) / z : (uFocus - z) / uFocus; return uR * smoothstep(.04, .8, k); }
        void main(){
          float z = dist(vUv), c = coc(z), tot = 1.; vec3 acc = texture2D(tColor, vUv).rgb;
          float a = 6.2831 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
          for (int i = 0; i < N; i++){
            float r = sqrt((float(i) + .5) / float(N)) * uR; a += 2.39996323;
            vec2 p = vUv + vec2(cos(a) / uAspect, sin(a)) * r;
            float zs = dist(p), cs = coc(zs); if (zs > z) cs = min(cs, c * 2.);
            float m = smoothstep(r - uR * .08, r + uR * .08, cs);
            acc += mix(acc / tot, min(texture2D(tColor, p).rgb, vec3(9.)), m); tot += 1.;
          }
          gl_FragColor = vec4(acc / tot, 1.);
        }`,
    }));
  }
  taps(n){ if (this.mat.defines.N !== n){ this.mat.defines.N = n; this.mat.needsUpdate = true; } }
  setSize(w, h){ const k = Math.min(1, 1280 / Math.max(w, h)); this.rt.setSize(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))); this.mat.uniforms.uAspect.value = w / h; }
  drawDepth(renderer){
    const { scene } = this, old = scene.overrideMaterial, bg = scene.background, au = renderer.shadowMap.needsUpdate, auto = renderer.autoClear, al = renderer.getClearAlpha();
    renderer.getClearColor(this.col); renderer.shadowMap.needsUpdate = false; renderer.autoClear = true; renderer.setClearColor(0xffffff, 1);
    scene.overrideMaterial = this.depthMat; scene.background = null; renderer.setRenderTarget(this.rt);
    this.hideFx(() => renderer.render(scene, this.camera));
    scene.overrideMaterial = old; scene.background = bg; renderer.setClearColor(this.col, al); renderer.autoClear = auto; renderer.shadowMap.needsUpdate = au;
  }
  // distance (metres along the view axis) of whatever is at the given screen position; valid after a frame was drawn
  distAt(renderer, u, v){
    const x = clamp(Math.floor(u * this.rt.width), 0, this.rt.width - 1), y = clamp(Math.floor(v * this.rt.height), 0, this.rt.height - 1), p = this.px;
    renderer.readRenderTargetPixels(this.rt, x, y, 1, 1, p);
    const d = p[0] / 256 + p[1] / 65536 + p[2] / 16777216 + p[3] / 255 / 16777216, n = this.camera.near, f = this.camera.far;
    return Math.min(60, n * f / (f - Math.min(1, d) * (f - n)));
  }
  render(renderer, write, read){
    this.drawDepth(renderer);
    const u = this.mat.uniforms; u.tColor.value = read.texture; u.uNear.value = this.camera.near; u.uFar.value = this.camera.far; u.uFocus.value = this.focus;
    renderer.setRenderTarget(this.renderToScreen ? null : write); this.quad.render(renderer);
  }
}
const LookShader = {
  uniforms: { tDiffuse: { value: null }, uExp: { value: 0 }, uCon: { value: 0 }, uSat: { value: 1 }, uWarm: { value: 0 }, uVig: { value: 0 }, uGrain: { value: 0 }, uFade: { value: 0 }, uBw: { value: 0 }, uLo: { value: new THREE.Vector3() }, uHi: { value: new THREE.Vector3() }, uSeed: { value: 0 }, uPx: { value: new THREE.Vector2(1, 1) }, uCrop: { value: new THREE.Vector4(0, 0, 1, 1) } },
  vertexShader: VERT,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uExp, uCon, uSat, uWarm, uVig, uGrain, uFade, uBw, uSeed; uniform vec3 uLo, uHi; uniform vec2 uPx; uniform vec4 uCrop; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      c = pow(pow(max(c, 0.), vec3(2.2)) * exp2(uExp), vec3(1. / 2.2));
      c *= vec3(1. + uWarm * .22, 1. + uWarm * .03, 1. - uWarm * .24);
      float l = dot(c, vec3(.299, .587, .114));
      c = mix(mix(vec3(l), c, uSat), vec3(l), uBw);
      c = (c - .5) * (1. + uCon) + .5 + uCon * .04;
      l = clamp(dot(c, vec3(.299, .587, .114)), 0., 1.);
      c += uLo * (1. - smoothstep(0., .55, l)) + uHi * smoothstep(.3, 1., l);
      c = c * (1. - uFade) + uFade;
      vec2 q = (vUv - uCrop.xy) / uCrop.zw - .5; c *= 1. - uVig * smoothstep(.12, .95, dot(q, q) * 2.);   // vignette follows the chosen crop
      c += (h(floor(vUv * uPx) * .137 + uSeed) - .5) * uGrain;
      gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
    }`,
};
const FILTERS = [
  { k: 'none', n: 'Bez filtru', sw: 'linear-gradient(135deg,#5b6c94,#f2b84b)' },
  { k: 'svarak', n: 'Svařák', sw: 'linear-gradient(135deg,#5d1f2b,#ffb35c)', warm: .55, sat: .12, con: .06, vig: .25, hi: [.05, .01, -.04] },
  { k: 'mraz', n: 'Mráz', sw: 'linear-gradient(135deg,#1c3a63,#d8f0ff)', warm: -.6, sat: -.18, exp: .12, lo: [0, .01, .05], hi: [0, .02, .04] },
  { k: 'zlata', n: 'Zlatá hodinka', sw: 'linear-gradient(135deg,#7a4a2c,#ffe08a)', warm: .4, exp: .18, fade: .05, lo: [.04, .01, -.02], hi: [.07, .04, -.05] },
  { k: 'kino', n: 'Kino', sw: 'linear-gradient(135deg,#0c4a56,#ff9d5c)', con: .16, vig: .35, lo: [-.05, .02, .06], hi: [.07, .01, -.07] },
  { k: 'retro', n: 'Retro', sw: 'linear-gradient(135deg,#6b5a4a,#e8cfa0)', sat: -.3, warm: .3, fade: .12, grain: .1, vig: .35, con: -.05 },
  { k: 'pop', n: 'Barvy', sw: 'linear-gradient(135deg,#7b2ff7,#ff5e62,#ffd23a)', sat: .45, con: .1 },
  { k: 'cb', n: 'Černobílá', sw: 'linear-gradient(135deg,#111,#eee)', bw: 1, con: .22, grain: .07, vig: .2 },
  { k: 'sepie', n: 'Sépie', sw: 'linear-gradient(135deg,#3b2716,#e9cfa3)', bw: 1, fade: .06, grain: .06, vig: .3, lo: [.06, .02, -.03], hi: [.08, .02, -.1] },
];
const ADJ = [['exp', 'sun', 'Jas', -1.5, 1.5], ['con', 'layers', 'Kontrast', -.4, .5], ['sat', 'spark', 'Sytost', -1, 1], ['warm', 'fire', 'Teplota', -1, 1], ['vig', 'target', 'Vinětace', 0, 1]];
const ASPECTS = [['full', 'Celá', 0], ['1:1', '1 : 1', 1], ['4:5', '4 : 5', .8], ['9:16', '9 : 16', 9 / 16], ['16:9', '16 : 9', 16 / 9]];
const FRAMES = [['none', 'Žádný'], ['polaroid', 'Polaroid'], ['card', 'Pohlednice'], ['film', 'Film'], ['xmas', 'Vánoční']];

// ---------- poses: the normal gestures of js/motion.js plus a few that exist only for photos ----------
const smile = (o, k = 1.3) => { o.mw = k; o.mo = 1; o.brow = .2; o.browY = .003; };
Object.assign(ACT, {
  cheer: (o, t) => { o.r = o.l = 1; const k = Math.sin(t * 6) * .03; o.R.set(-.3, 1.86 + k, .08); o.L.set(.3, 1.86 - k, .08); o.poleR = -1.2; o.poleL = 1.2; o.hx = -.1; smile(o, 1.4); },
  selfie: o => { o.r = 1; o.R.set(-.3, 1.42, .6); o.poleR = -.9; o.hz = .09; o.hx = -.04; smile(o); },
  show: o => { o.l = 1; o.L.set(.62, 1.36, .24); o.poleL = .5; o.by = .1; o.hz = -.05; smile(o, 1.2); },
  hips: o => { o.r = o.l = 1; o.R.set(-.2, 1.0, .04); o.L.set(.2, 1.0, .04); o.poleR = -2.4; o.poleL = 2.4; o.bx = -.04; smile(o, 1.2); },
});
const POSES = [['none', 'Normálně'], ['wave', 'Mává'], ['cheer', 'Hurá!'], ['selfie', 'Selfie'], ['show', 'Ukazuje'], ['hips', 'Ruce v bok'], ['cross', 'Založené ruce'], ['happy', 'Tleská'], ['think', 'Přemýšlí'], ['shock', 'V šoku'], ['angry', 'Naštvaný']];

// ---------- picture frames: the same function draws the preview and the saved photo ----------
function drawFrame(g, w, h, kind){
  const s = Math.min(w, h);
  if (kind === 'polaroid'){
    const b = s * .045, bb = s * .15; g.fillStyle = '#fbf8f1'; g.fillRect(0, 0, w, b); g.fillRect(0, 0, b, h); g.fillRect(w - b, 0, b, h); g.fillRect(0, h - bb, w, bb);
    g.fillStyle = '#2b2430'; g.textBaseline = 'middle'; g.font = `800 ${s * .052}px Rubik, sans-serif`; g.textAlign = 'left'; g.fillText('U Hoťáka', b * 1.4, h - bb / 2);
    g.font = `600 ${s * .034}px Rubik, sans-serif`; g.fillStyle = '#7b7280'; g.textAlign = 'right'; g.fillText('Görlitz · ' + new Date().toLocaleDateString('cs-CZ'), w - b * 1.4, h - bb / 2);
  } else if (kind === 'card'){
    const b = s * .035; g.fillStyle = '#fff6e2'; g.fillRect(0, 0, w, b); g.fillRect(0, h - b, w, b); g.fillRect(0, 0, b, h); g.fillRect(w - b, 0, b, h);
    g.strokeStyle = '#b5121b'; g.lineWidth = s * .006; g.strokeRect(b, b, w - 2 * b, h - 2 * b);
    const gr = g.createLinearGradient(0, h - s * .34, 0, h - b); gr.addColorStop(0, 'rgba(20,8,10,0)'); gr.addColorStop(1, 'rgba(20,8,10,.72)'); g.fillStyle = gr; g.fillRect(b + s * .003, h - s * .34, w - 2 * b - s * .006, s * .34 - b - s * .003);
    g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#fff6e2'; g.font = `italic 700 ${s * .085}px Georgia, serif`; g.fillText('Veselé Vánoce', w / 2, h - b - s * .1);
    g.font = `700 ${s * .032}px Rubik, sans-serif`; g.fillStyle = '#f2b84b'; g.fillText('Z GÖRLITZ · STÁNEK U HOŤÁKA', w / 2, h - b - s * .042);
  } else if (kind === 'film'){
    const b = s * .1, hw = s * .045, hh = s * .05, step = hw * 1.9, n = Math.floor((w - hw) / step), x0 = (w - (n - 1) * step) / 2; g.fillStyle = '#0c0b0d'; g.fillRect(0, 0, w, b); g.fillRect(0, h - b, w, b);
    g.fillStyle = '#efe9dc'; for (let i = 0; i < n; i++) for (const y of [b / 2, h - b / 2]){ g.beginPath(); g.roundRect(x0 + i * step - hw / 2, y - hh / 2, hw, hh, hw * .22); g.fill(); }
  } else if (kind === 'xmas'){
    const b = s * .045, path = () => { g.beginPath(); g.rect(0, 0, w, h); g.rect(b, b, w - 2 * b, h - 2 * b); };
    g.save(); path(); g.clip('evenodd'); g.fillStyle = '#f7f1e6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c21d2b'; g.lineWidth = b * .9;
    for (let x = -h; x < w + b; x += b * 2.4){ g.beginPath(); g.moveTo(x, h + b); g.lineTo(x + h + b, 0); g.stroke(); } g.restore();
    g.strokeStyle = '#e2b84a'; g.lineWidth = s * .006; g.strokeRect(b, b, w - 2 * b, h - 2 * b);
    g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineWidth = s * .006; g.lineCap = 'round';
    for (const [x, y, r] of [[b * 2.5, b * 2.5, 1.15], [w - b * 2.5, b * 2.5, 1.15], [b * 4.6, b * 1.95, .5], [w - b * 4.6, b * 1.95, .5]]) for (let i = 0; i < 6; i++){
      const a = i * Math.PI / 3, dx = Math.cos(a) * b * r, dy = Math.sin(a) * b * r; g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx, y + dy);
      for (const e of [-.55, .55]){ g.moveTo(x + dx * .62, y + dy * .62); g.lineTo(x + dx * .62 + Math.cos(a + e) * b * r * .34, y + dy * .62 + Math.sin(a + e) * b * r * .34); } g.stroke(); }
  }
}

// ---------- the mode itself ----------
// d: { app, renderer, scene, camera, gfx, actors(): {hotak, dawid, people[]}, snow(), applyTOD, fill(0..1), resize, applyPR, updLOD, time(), fx(), canOpen(), open(from), onExit(from) }
export function createPhotoMode(d){
  const { app, renderer, scene, camera, gfx } = d, touch = app.isTouch;
  let root = null, dof = null, look = null, saved = null, blobUrl = null, file = null, uiT = 0, afT = 0, busy = false;
  const S = {}, keys = new Set(), vel = new THREE.Vector3(), eye = new THREE.Vector3(), tmp = new THREE.Vector3(), dir = new THREE.Vector3();
  const $ = q => root.querySelector(q);
  const fresh = () => Object.assign(S, { pos: new THREE.Vector3(), yaw: 0, pitch: 0, roll: 0, fov: 60, frozen: false, watch: false, dof: 0, light: 0, focusPt: null, filter: 'none', power: 1, adj: { exp: 0, con: 0, sat: 0, warm: 0, vig: 0 }, aspect: 'full', frame: 'none', grid: false, snow: true, tab: null, who: 'hotak', cast: {}, ui: true, joy: new THREE.Vector2(), lift: 0 });
  const api = { active: false, from: null, get frozen(){ return api.active && S.frozen; }, get fov(){ return S.fov; } };

  const range = (k, min, max, v, icon, label, step = .01) => `<label class="pm-r">${ic(icon)}<span>${label}</span><input type="range" data-r="${k}" min="${min}" max="${max}" step="${step}" value="${v}"></label>`;
  const chip = (attr, v, label, on, icon = '') => `<button class="pm-c${on ? ' on' : ''}" data-${attr}="${v}" aria-pressed="${!!on}">${icon ? ic(icon) : ''}${label}</button>`;
  const zoomOf = f => clamp((FOV_MAX - f) / (FOV_MAX - FOV_MIN), 0, 1);
  function build(){
    root = document.createElement('div'); root.id = 'pm'; root.innerHTML = `
      <div class="pm-pad"></div>
      <div class="pm-crop"><canvas></canvas><div class="pm-grid"></div></div>
      <i class="pm-focus"></i><div class="pm-joy"><i></i></div><div class="pm-flash"></div>
      <div class="pm-top"><button class="pm-b" data-a="exit" title="Zpět (Esc)">${ic('close')}<span>Zpět</span></button><span class="pm-sp"></span>
        <button class="pm-b" data-a="freeze" title="Zastavit čas (F)">${ic('clock')}<span></span></button><button class="pm-b" data-a="tod" title="Den / noc"></button><button class="pm-b" data-a="ui" title="Schovat tlačítka (H)" aria-label="Schovat tlačítka">${ic('view')}</button></div>
      <div class="pm-lift"><button class="pm-b" data-l="1" aria-label="Nahoru">${ic('chevd')}</button><button class="pm-b" data-l="-1" aria-label="Dolů">${ic('chevd')}</button></div>
      <div class="pm-hint"></div>
      <div class="pm-dock"><div class="pm-page"></div>
        <div class="pm-bar"><nav>${[['cam', 'camera', 'Kamera'], ['look', 'wand', 'Filtry'], ['cast', 'users', 'Postavy'], ['frame', 'cards', 'Rámeček']].map(([k, i, n]) => `<button data-t="${k}">${ic(i)}<span>${n}</span></button>`).join('')}</nav><button class="pm-shot" data-a="shoot" title="Vyfotit (mezerník)" aria-label="Vyfotit"><i></i></button></div></div>
      <div class="pm-view hidden"><img id="pmImg" alt="Tvoje fotka"><p></p><div class="pm-acts"><button class="btn primary" data-a="save">${ic('check')}Uložit fotku</button><button class="btn" data-a="share">${ic('nav')}Poslat</button><button class="btn" data-a="again">${ic('camera')}Fotit dál</button></div></div>`;
    document.body.appendChild(root);
    root.addEventListener('click', onClick); root.addEventListener('input', onInput);
    root.addEventListener('change', e => e.target.blur());
    for (const b of root.querySelectorAll('[data-l]')){ b.addEventListener('pointerdown', e => { S.lift = +b.dataset.l; b.setPointerCapture?.(e.pointerId); }); for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, () => { S.lift = 0; }); }
    const pad = $('.pm-pad'); pad.addEventListener('pointerdown', down); pad.addEventListener('pointermove', move); pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
    pad.addEventListener('wheel', e => { e.preventDefault(); setFov(S.fov + e.deltaY * .03); syncZoom(); }, { passive: false });
  }
  function page(){
    const P = $('.pm-page'), t = S.tab; root.querySelectorAll('[data-t]').forEach(b => { b.classList.toggle('on', b.dataset.t === t); b.setAttribute('aria-expanded', b.dataset.t === t); });
    P.classList.toggle('hidden', !t); if (!t) return;
    const sx = P.querySelector('.pm-scroll')?.scrollLeft || 0;
    if (t === 'cam') P.innerHTML = `${range('zoom', 0, 1, zoomOf(S.fov), 'search', 'Zoom')}${range('dof', 0, 1, S.dof, 'target', 'Rozostření')}${range('light', 0, 1, S.light, 'bulb', 'Přisvětlit')}${range('roll', -45, 45, S.roll, 'refresh', 'Náklon', 1)}
      <div class="pm-row">${chip('a', 'grid', 'Mřížka', S.grid)}${chip('a', 'snow', 'Sníh', S.snow)}${chip('a', 'reset', 'Vyrovnat')}</div>${S.dof ? `<p>${S.focusPt ? 'Zaostřeno na vybrané místo.' : 'Ostří se na střed.'} ${touch ? 'Ťukni' : 'Klikni'} do scény a zaostříš jinam.</p>` : ''}`;
    if (t === 'look') P.innerHTML = `<div class="pm-scroll">${FILTERS.map(f => `<button class="pm-f${f.k === S.filter ? ' on' : ''}" data-f="${f.k}" aria-pressed="${f.k === S.filter}"><i style="background:${f.sw}"></i>${f.n}</button>`).join('')}</div>
      <div class="pm-grid2">${S.filter !== 'none' ? range('power', 0, 1, S.power, 'wand', 'Síla filtru') : ''}${ADJ.map(([k, i, n, a, b]) => range('adj.' + k, a, b, S.adj[k], i, n)).join('')}</div>`;
    if (t === 'cast'){ const C = S.cast[S.who];
      P.innerHTML = `<div class="pm-row">${chip('w', 'hotak', 'Hoťák', S.who === 'hotak')}${chip('w', 'dawid', 'Táta', S.who === 'dawid')}<span class="pm-sp"></span>${chip('a', 'show', 'Na fotce', C.on)}</div>
      <div class="pm-scroll">${POSES.map(([k, n]) => chip('p', k, n, C.pose === k)).join('')}</div>
      ${range('turn', -180, 180, Math.round(Math.atan2(Math.sin(C.ch.group.rotation.y), Math.cos(C.ch.group.rotation.y)) / D2R), 'refresh', 'Otočení', 1)}
      <div class="pm-row">${chip('a', 'place', 'Postavit před kameru', false, 'target')}${S.who === 'hotak' ? chip('a', 'selfie', 'Selfie', false, 'camera') : ''}${chip('a', 'watch', 'Všichni koukají sem', S.watch, 'view')}</div>`; }
    if (t === 'frame') P.innerHTML = `<div class="pm-lab">Tvar fotky</div><div class="pm-scroll">${ASPECTS.map(([k, n]) => chip('s', k, n, S.aspect === k)).join('')}</div><div class="pm-lab">Rámeček</div><div class="pm-scroll">${FRAMES.map(([k, n]) => chip('m', k, n, S.frame === k)).join('')}</div>`;
    const sc = P.querySelector('.pm-scroll'); if (sc) sc.scrollLeft = sx;
  }
  function top(){
    const f = $('[data-a=freeze]'); f.classList.toggle('on', S.frozen); f.setAttribute('aria-pressed', S.frozen); f.querySelector('span').textContent = S.frozen ? 'Čas stojí' : 'Čas běží';
    $('[data-a=tod]').innerHTML = app.settings.tod === 'day' ? ic('sun') + '<span>Den</span>' : ic('moon') + '<span>Noc</span>';
    root.classList.toggle('noui', !S.ui);
  }
  const syncZoom = () => { const z = root.querySelector('[data-r=zoom]'); if (z) z.value = zoomOf(S.fov); };

  // ---------- crop + frame ----------
  function crop(){
    const w = innerWidth, h = innerHeight, a = ASPECTS.find(x => x[0] === S.aspect)[2]; if (!a) return { x: 0, y: 0, w, h };
    const cw = Math.min(w, h * a), ch = cw / a; return { x: (w - cw) / 2, y: (h - ch) / 2, w: cw, h: ch };
  }
  function frame(){
    const r = crop(), el = $('.pm-crop'), c = el.firstElementChild, k = Math.min(2, devicePixelRatio || 1);
    Object.assign(el.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' });
    c.width = Math.round(r.w * k); c.height = Math.round(r.h * k); drawFrame(c.getContext('2d'), c.width, c.height, S.frame);
    $('.pm-grid').classList.toggle('hidden', !S.grid);
    look?.uniforms.uCrop.value.set(r.x / innerWidth, 1 - (r.y + r.h) / innerHeight, r.w / innerWidth, r.h / innerHeight);
  }

  // ---------- look & blur ----------
  function applyLook(){
    const f = FILTERS.find(x => x.k === S.filter), k = S.power, u = look.uniforms, v = n => (f[n] || 0) * k + (S.adj[n] || 0);
    u.uExp.value = v('exp'); u.uCon.value = v('con'); u.uSat.value = Math.max(0, 1 + v('sat')); u.uWarm.value = v('warm'); u.uVig.value = Math.min(1, v('vig')); u.uFade.value = v('fade'); u.uBw.value = v('bw'); u.uGrain.value = v('grain');
    u.uLo.value.set(...(f.lo || [0, 0, 0])).multiplyScalar(k); u.uHi.value.set(...(f.hi || [0, 0, 0])).multiplyScalar(k);
  }
  const passes = () => { const on = S.dof > 0; if (passes.on === on) return; passes.on = on; gfx.setExtra({ pre: on ? [dof] : [], post: [look] }); };
  function setFov(f){ S.fov = clamp(f, FOV_MIN, FOV_MAX); camera.fov = S.fov; camera.updateProjectionMatrix(); d.updLOD(); }

  // ---------- people ----------
  // the character's own animation does the pose. While time stands still it runs for a moment after a change (C.run) and then freezes again
  const SAVE = ['walk', 'working', 'emote', 'emoteT', 'emoteD', 'next', 'ty'];
  function setPose(C, k){ const c = C.ch; C.pose = k; c.next = null; if (k === 'none'){ c.emote = null; c.emoteT = 0; } else { c.emote = k; c.emoteT = c.emoteD = 1e6; c.ty = null; } C.run = .9; }
  // heads follow the camera even in frozen time
  function headTo(c, dt){
    const b = c.b, m = b.head.matrixWorld.elements, dx = eye.x - m[12], dz = eye.z - m[14], g = c.group.rotation.y, q = Math.atan2(Math.sin(Math.atan2(dx, dz) - g), Math.cos(Math.atan2(dx, dz) - g)); if (Math.abs(q) > 1.75) return;
    const y = clamp(q, -1.05, 1.05), x = clamp(-Math.atan2(eye.y - m[13], Math.hypot(dx, dz)), -.45, .5), k = 1 - Math.exp(-dt * 6);
    for (const n of ['neck', 'head']){ const r = b[n].rotation, w = n === 'neck' ? .4 : .5; r.y += (y * w - r.y) * k; r.x += (x * w - r.x) * k; }
  }
  function place(C, dist = 2.4){
    camera.getWorldDirection(dir); dir.y = 0; if (dir.lengthSq() < 1e-4) dir.set(-Math.sin(S.yaw), 0, -Math.cos(S.yaw)); dir.normalize();
    const g = C.ch.group; g.position.set(clamp(S.pos.x + dir.x * dist, -18, 18), 0, clamp(S.pos.z + dir.z * dist, -13, 22)); g.position.y = insideStall(g.position) ? .18 : 0;
    g.rotation.y = Math.atan2(-dir.x, -dir.z); C.on = true; C.ch.walk = 0; C.ch.ty = null; C.ch.working = false; C.ch.motion.px = null; setPose(C, C.pose === 'none' ? 'wave' : C.pose); S.light = Math.max(S.light, .35);
  }
  function lookAt(p){ dir.copy(p).sub(S.pos); S.yaw = Math.atan2(-dir.x, -dir.z); S.pitch = Math.asin(clamp(dir.y / (dir.length() || 1), -1, 1)); }
  function selfie(){
    const C = S.cast.hotak, g = C.ch.group; if (C.pose !== 'selfie') setPose(C, 'selfie'); C.on = true;
    const y = g.rotation.y, H = C.ch.look?.height || 1; tmp.set(Math.sin(y), 0, Math.cos(y));
    S.pos.set(g.position.x + tmp.x * .95 - Math.cos(y) * .24, g.position.y + 1.72 * H, g.position.z + tmp.z * .95 + Math.sin(y) * .24); S.roll = 0;
    lookAt(tmp.set(g.position.x, g.position.y + 1.6 * H, g.position.z)); setFov(innerWidth < innerHeight ? 62 : 48); vel.set(0, 0, 0); S.light = Math.max(S.light, .35);
  }
  const everyone = () => [S.cast.hotak.ch, S.cast.dawid.ch, ...d.actors().people];
  function watch(on){
    S.watch = on; if (on) for (const c of everyone()) saved.eyes.set(c, { t: c.lookTarget, r: ['neck', 'head'].map(n => c.b[n].rotation.clone()) });
    else { for (const [c, o] of saved.eyes){ c.lookTarget = o.t; if (S.frozen) ['neck', 'head'].forEach((n, i) => c.b[n].rotation.copy(o.r[i])); } saved.eyes.clear(); }
  }

  // ---------- input ----------
  const pts = new Map(); let joy = null, pinch = 0;
  function down(e){
    Audio.init(); Audio.resume(); if (!S.ui){ S.ui = true; top(); return; }
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId); hint(false);
    const p = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, m: 0, t: performance.now() };
    if (e.pointerType === 'touch' && joy == null && !pts.size && e.clientX < innerWidth * .42){ joy = e.pointerId; p.joy = true; }
    pts.set(e.pointerId, p); pinch = 0;
  }
  function move(e){
    const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; p.m += Math.abs(dx) + Math.abs(dy);
    if (p.joy){ let x = p.x - p.x0, y = p.y - p.y0; const l = Math.hypot(x, y); if (l > 55){ x *= 55 / l; y *= 55 / l; } S.joy.set(x / 55, y / 55);
      const j = $('.pm-joy'); if (p.m > 6){ j.classList.add('on'); j.style.left = p.x0 + 'px'; j.style.top = p.y0 + 'px'; j.firstElementChild.style.transform = `translate(${x}px,${y}px)`; } return; }
    const free = [...pts.values()].filter(q => !q.joy);
    if (free.length === 2){ const l = Math.hypot(free[0].x - free[1].x, free[0].y - free[1].y); if (pinch) { setFov(S.fov * pinch / (l || 1)); syncZoom(); } pinch = l; free.forEach(q => { q.m = 99; }); return; }
    const k = .0042 * (app.settings.sens || 1) * (S.fov / 60) * (e.pointerType === 'touch' ? 1.2 : 1); S.yaw += dx * k; S.pitch = clamp(S.pitch + dy * k, -1.5, 1.5);   // drag the picture, like a map
  }
  function up(e){
    const p = pts.get(e.pointerId); if (!p) return; pts.delete(e.pointerId); pinch = 0;
    if (p.joy){ joy = null; S.joy.set(0, 0); $('.pm-joy').classList.remove('on'); }
    if (e.type === 'pointerup' && p.m < 10 && performance.now() - p.t < 450 && S.dof > 0) focusAt(e.clientX, e.clientY);
  }
  function focusAt(x, y){
    const u = x / innerWidth, v = 1 - y / innerHeight, z = dof.distAt(renderer, u, v);
    S.focusPt = new THREE.Vector3(u * 2 - 1, v * 2 - 1, .5).unproject(camera).sub(camera.position); camera.getWorldDirection(dir);
    S.focusPt.multiplyScalar(z / S.focusPt.dot(dir)).add(camera.position);
    const f = $('.pm-focus'); f.style.left = x + 'px'; f.style.top = y + 'px'; f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); if (S.tab === 'cam') page();
  }
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!api.active){ if (e.code === 'KeyP' && !e.repeat && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && d.canOpen()) d.open('game'); return; }
    const viewing = !$('.pm-view').classList.contains('hidden');
    if (e.key === 'Escape'){ e.preventDefault(); if (viewing) closeView(); else api.exit(); return; }
    if (viewing) return;
    if (/^(Key[WASDQE]|Arrow|Shift|Space|Enter)/.test(e.code)){ if (document.activeElement !== document.body) document.activeElement?.blur?.(); e.preventDefault(); }
    keys.add(e.code); if (e.repeat) return;
    if (e.code === 'Space' || e.code === 'Enter') shoot();
    else if (e.code === 'KeyP') api.exit();
    else if (e.code === 'KeyH') act('ui'); else if (e.code === 'KeyF') act('freeze'); else if (e.code === 'KeyG') act('grid');
  });
  addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); S.lift = 0; });
  addEventListener('resize', () => { if (api.active) frame(); });
  function onInput(e){
    const k = e.target.dataset.r, v = +e.target.value; if (!k) return;
    if (k === 'zoom') setFov(FOV_MAX - v * (FOV_MAX - FOV_MIN)); else if (k === 'light') S.light = v; else if (k === 'roll') S.roll = Math.abs(v) < 2 ? 0 : v;
    else if (k === 'dof'){ const was = S.dof > 0; S.dof = v; if (!v) S.focusPt = null; passes(); if (was !== v > 0){ const P = $('.pm-page'), n = P.querySelector('p'); n?.remove(); if (v) P.insertAdjacentHTML('beforeend', `<p>Ostří se na střed. ${touch ? 'Ťukni' : 'Klikni'} do scény a zaostříš jinam.</p>`); } }
    else if (k === 'power'){ S.power = v; applyLook(); } else if (k.startsWith('adj.')){ S.adj[k.slice(4)] = v; applyLook(); }
    else if (k === 'turn'){ S.cast[S.who].ch.group.rotation.y = v * D2R; }
  }
  function onClick(e){
    const b = e.target.closest('button'); if (!b) return; b.blur(); const s = b.dataset;
    if (s.a) return act(s.a);
    if (s.t) S.tab = S.tab === s.t ? null : s.t;
    else if (s.f){ S.filter = s.f; S.power = 1; applyLook(); } else if (s.w) S.who = s.w; else if (s.p){ setPose(S.cast[S.who], s.p); S.cast[S.who].on = true; }
    else if (s.s){ S.aspect = s.s; frame(); } else if (s.m){ S.frame = s.m; frame(); } else return;
    page();
  }
  function act(a){
    const C = S.cast[S.who];
    if (a === 'exit') return api.exit(); if (a === 'shoot') return shoot(); if (a === 'again') return closeView(); if (a === 'save') return save(); if (a === 'share') return share();
    if (a === 'ui') S.ui = !S.ui; else if (a === 'freeze') S.frozen = !S.frozen; else if (a === 'tod') d.applyTOD(app.settings.tod === 'day' ? 'night' : 'day');
    else if (a === 'grid'){ S.grid = !S.grid; frame(); } else if (a === 'snow') S.snow = !S.snow; else if (a === 'reset'){ S.roll = 0; S.pitch = 0; }
    else if (a === 'show') C.on = !C.on; else if (a === 'place') place(C); else if (a === 'selfie') selfie(); else if (a === 'watch') watch(!S.watch);
    top(); page();
  }
  function hint(on){ const h = $('.pm-hint'); clearTimeout(uiT); h.classList.toggle('on', on); if (!on) return;
    h.innerHTML = touch ? 'Vlevo létáš, vpravo se rozhlížíš, dvěma prsty zoomuješ' : '<kbd>WASD</kbd> let · <kbd>Q</kbd> <kbd>E</kbd> dolů a nahoru · táhni myší = rozhlížení · kolečko = zoom · <kbd>mezerník</kbd> = vyfotit'; uiT = setTimeout(() => hint(false), 9000); }

  // ---------- taking the picture ----------
  async function shoot(){
    if (busy || !$('.pm-view').classList.contains('hidden')) return; busy = true;
    const fl = $('.pm-flash'); fl.classList.remove('on'); void fl.offsetWidth; fl.classList.add('on'); Audio.play('snip'); if (app.settings.vibe) navigator.vibrate?.(25);
    const out = document.createElement('canvas'), old = renderer.getPixelRatio(), snow = d.snow(), px = snow?.material.uniforms.uPx;
    try {
      // one frame in higher resolution than the game runs in; the limit depends on how strong the device is
      const w = innerWidth, h = innerHeight, q = app.settings.quality, cap = (q === 'potato' || q === 'low' ? 2.1 : touch || q === 'medium' ? 3.7 : q === 'high' ? 6 : 8.3) * 1e6;
      const pr = Math.max(old, Math.min(4, Math.sqrt(cap / (w * h)), (renderer.capabilities.maxTextureSize || 4096) / Math.max(w, h)));
      renderer.setPixelRatio(pr); if (px) px.value = pr / old; d.resize(); applyCam(); look.uniforms.uPx.value.set(w, h);
      d.fx(); if (S.dof > 0) dof.taps(touch ? 72 : 160);   // smooth blur circles in the saved picture
      gfx.render(d.time(), false);
      const r = crop(), k = renderer.domElement.width / w; out.width = Math.round(r.w * k); out.height = Math.round(r.h * k);
      const g = out.getContext('2d'); g.drawImage(renderer.domElement, r.x * k, r.y * k, r.w * k, r.h * k, 0, 0, out.width, out.height); drawFrame(g, out.width, out.height, S.frame);
    } catch (e){ console.warn('photo', e); out.width = 0; }
    finally { if (px) px.value = 1; dof.taps(touch ? 32 : 64); d.applyPR(); applyCam(); gfx.render(d.time(), false); }
    const blob = out.width ? await new Promise(res => out.toBlob(res, 'image/jpeg', .93)) : null; busy = false; if (!api.active) return;
    if (!blob) return app.toast('Fotka se nepovedla, zkus to znovu', 'bad');
    const n = new Date(), z = x => String(x).padStart(2, '0'), name = `u-hotaka-${n.getFullYear()}-${z(n.getMonth() + 1)}-${z(n.getDate())}-${z(n.getHours())}${z(n.getMinutes())}${z(n.getSeconds())}.jpg`;
    file = typeof File === 'function' ? new File([blob], name, { type: 'image/jpeg' }) : null; if (blobUrl) URL.revokeObjectURL(blobUrl); blobUrl = URL.createObjectURL(blob);
    let can = false; try { can = !!file && !!navigator.canShare?.({ files: [file] }); } catch {}
    $('#pmImg').src = blobUrl; $('#pmImg').dataset.name = name; $('[data-a=share]').classList.toggle('hidden', !can);
    $('.pm-view p').textContent = `${out.width} × ${out.height}` + (touch ? ' · fotku uložíš i podržením prstu' : ''); $('.pm-view').classList.remove('hidden'); keys.clear();
  }
  function save(){ const a = document.createElement('a'); a.href = blobUrl; a.download = $('#pmImg').dataset.name; document.body.appendChild(a); a.click(); a.remove(); app.toast('Fotka se ukládá', 'good'); }
  async function share(){ try { await navigator.share({ files: [file], title: 'U Hoťáka' }); } catch (e){ if (e.name !== 'AbortError') app.toast('Poslat to nejde, zkus fotku uložit', 'bad'); } }
  function closeView(){ $('.pm-view').classList.add('hidden'); }

  // ---------- enter / update / exit ----------
  function applyCam(){ camera.fov = S.fov; camera.position.copy(S.pos); camera.rotation.set(S.pitch, S.yaw, -S.roll * D2R, 'YXZ'); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); }
  api.enter = (from = 'menu') => {
    if (api.active) return; if (!root) build();
    if (!look){ look = new ShaderPass(LookShader); dof = new DofPass(scene, camera, gfx.hideFx, touch ? 32 : 64); }
    fresh(); const { hotak, dawid } = d.actors(), one = ch => ({ ch, on: true, pose: 'none', run: from === 'game' && ch === hotak ? .9 : 0, pos: ch.group.position.clone(), rot: ch.group.rotation.y, vis: ch.group.visible, was: SAVE.map(k => ch[k]) });
    S.cast = { hotak: one(hotak), dawid: one(dawid) }; saved = { tod: app.settings.tod, eyes: new Map(), mode: app.player.mode };
    api.from = from; S.frozen = from !== 'menu';
    if (from === 'menu'){ S.pos.set(.3, 1.9, 8.2); lookAt(tmp.set(0, 1.6, 0)); S.fov = innerWidth < innerHeight ? 72 : 52; }
    else { S.pos.copy(camera.position); camera.getWorldDirection(dir); lookAt(tmp.copy(dir).add(S.pos)); S.fov = camera.fov;
      if (app.player.mode === 'fp'){ app.player.mode = 'tp'; app.game.renderHeld(); } }        // first person: the held food moves into Hoťák's real hand
    app.view = 'photo'; api.active = true; passes.on = null; vel.set(0, 0, 0); keys.clear(); pts.clear(); joy = null;
    root.classList.remove('hidden'); document.body.classList.add('photo'); closeView(); applyLook(); passes(); setFov(S.fov); frame(); top(); page(); hint(true);
  };
  api.exit = () => {
    if (!api.active) return; if (S.watch) watch(false);
    for (const C of Object.values(S.cast)){ const g = C.ch.group; g.position.copy(C.pos); g.rotation.y = C.rot; g.visible = C.vis; SAVE.forEach((k, i) => { C.ch[k] = C.was[i]; }); C.ch.motion.px = null; }
    if (app.player.mode !== saved.mode){ app.player.mode = saved.mode; app.game.renderHeld(); }
    const sn = d.snow(); if (sn) sn.visible = true; d.fill(0); if (app.settings.tod !== saved.tod) d.applyTOD(saved.tod);
    api.active = false; hint(false); root.classList.add('hidden'); document.body.classList.remove('photo'); gfx.setExtra(null); if (blobUrl){ URL.revokeObjectURL(blobUrl); blobUrl = null; } $('#pmImg').removeAttribute('src');
    camera.rotation.order = 'XYZ'; d.resize(); d.onExit(api.from);
  };
  // called every frame after the people were animated; dt is real time (the camera moves even when time stands still)
  api.update = dt => {
    const k = keys, sp = (k.has('ShiftLeft') || k.has('ShiftRight') || S.joy.length() > .95 ? 6.5 : 2.6) * clamp(S.fov / 60, .35, 1.2);
    const ax = (a, b) => (k.has(a) ? 1 : 0) - (k.has(b) ? 1 : 0), fw = clamp(ax('KeyW', 'KeyS') + ax('ArrowUp', 'ArrowDown') - S.joy.y, -1, 1), sd = clamp(ax('KeyD', 'KeyA') + ax('ArrowRight', 'ArrowLeft') + S.joy.x, -1, 1), up = clamp(ax('KeyE', 'KeyQ') + S.lift, -1, 1);
    const cy = Math.cos(S.yaw), sy = Math.sin(S.yaw), cp = Math.cos(S.pitch);
    tmp.set(-sy * cp * fw + cy * sd, Math.sin(S.pitch) * fw + up, -cy * cp * fw - sy * sd); if (tmp.lengthSq() > 1) tmp.normalize(); vel.lerp(tmp.multiplyScalar(sp), 1 - Math.exp(-dt * 9)); S.pos.addScaledVector(vel, dt);
    for (const a of ['x', 'y', 'z']) S.pos[a] = clamp(S.pos[a], ...BOX[a]);
    applyCam(); eye.copy(S.pos);
    for (const C of Object.values(S.cast)){ if (C.run > 0){ C.run -= dt; if (S.frozen && dt > 0) C.ch.motion.update(Math.min(dt, .05), false); } const g = C.ch.group; g.visible = C.on && Math.hypot(g.position.x - S.pos.x, g.position.z - S.pos.z) + Math.max(0, S.pos.y - 2.1) > .42; }   // never look out of somebody's head
    if (S.watch) for (const c of everyone()){ c.lookTarget = eye; if (S.frozen) headTo(c, dt); }
    const sn = d.snow(); if (sn) sn.visible = S.snow; d.fill(S.light);
    if (S.dof > 0){
      const inF = S.focusPt && tmp.copy(S.focusPt).sub(S.pos).dot(camera.getWorldDirection(dir));
      if (inF > .2) dof.target = inF; else if ((afT -= dt) < 0){ afT = .12; const r = crop(); dof.target = dof.distAt(renderer, (r.x + r.w / 2) / innerWidth, .5); }
      dof.focus += ((dof.target || 4) - dof.focus) * (1 - Math.exp(-dt * 10)); dof.mat.uniforms.uR.value = S.dof * .035;
    }
    look.uniforms.uSeed.value = S.frozen ? 1 : Math.floor(d.time() * 12) % 97; look.uniforms.uPx.value.set(innerWidth, innerHeight);
  };
  return api;
}
