// v9 – grafický engine: předvolby kvality + post-processing (AO, SSR "raytracované" odrazy, SMAA, filmový vzhled)
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

// v10.50.4: muted film look (like the Hitman games) built into the tone mapping itself, so every preset – phones too – gets it for free:
// calmer colours, a soft S-curve, slightly cool shadows and warm lights
{ const C = THREE.ShaderChunk, a = C.tonemapping_pars_fragment.indexOf('vec3 ACESFilmicToneMapping'), b = C.tonemapping_pars_fragment.indexOf('return saturate( color );', a);
  if (a >= 0 && b > a) C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.slice(0, b) + `color = saturate( color ); float lm = dot( color, vec3( .2126, .7152, .0722 ) );
	color = mix( vec3( lm ), color, .8 ); color = pow( color, vec3( .84 ) ); color = mix( color, color * color * ( 3. - 2. * color ), .08 );
	color += vec3( -.006, .001, .012 ) * ( 1. - smoothstep( 0., .35, lm ) ) + vec3( .014, .004, -.016 ) * smoothstep( .4, .9, lm );
	` + C.tonemapping_pars_fragment.slice(b); }

// Every preset is a full set of values. "Pokročilé" in the settings can override single ones.
//  shadows: off | low | high | ultra | extreme   aa: off | msaa | smaa   lampShadows: stall lamp casts point-light shadows
export const PRESETS = {
  potato:  { res: .6,  shadows: 'off',     ao: false, ssr: false, bloom: false, aa: 'off',  grade: false, lampShadows: false, snow: 200,  crowd: 6,  aniso: 1 },
  low:     { res: .9,  shadows: 'off',     ao: false, ssr: false, bloom: false, aa: 'off',  grade: false, lampShadows: false, snow: 500,  crowd: 12, aniso: 2 },
  medium:  { res: 1.25, shadows: 'low',    ao: false, ssr: false, bloom: false, aa: 'off',  grade: false, lampShadows: false, snow: 1200, crowd: 18, aniso: 4 },
  high:    { res: 1.5, shadows: 'high',    ao: false, ssr: false, bloom: true,  aa: 'msaa', grade: false, lampShadows: false, snow: 2500, crowd: 24, aniso: 8 },
  ultra:   { res: 2,   shadows: 'ultra',   ao: true,  ssr: false, bloom: true,  aa: 'msaa', grade: true,  lampShadows: false, snow: 4500, crowd: 30, aniso: 16 },
  extreme: { res: 2.5, shadows: 'extreme', ao: true,  ssr: false, bloom: true,  aa: 'smaa', grade: true,  lampShadows: true,  snow: 7000, crowd: 30, aniso: 16 },
  rt:      { res: 2,   shadows: 'extreme', ao: true,  ssr: true,  bloom: true,  aa: 'smaa', grade: true,  lampShadows: true,  snow: 7000, crowd: 30, aniso: 16 },
};
export const PRESET_INFO = {
  potato:  { name: 'Úsporná',    who: 'Nejslabší a starší mobily', smooth: 5, pretty: 1 },
  low:     { name: 'Nízká',      who: 'Slabší mobily a tablety', smooth: 5, pretty: 2 },
  medium:  { name: 'Vyvážená',   who: 'Běžné mobily a notebooky', smooth: 4, pretty: 3 },
  high:    { name: 'Vysoká',     who: 'Nové mobily a lepší notebooky', smooth: 3, pretty: 4 },
  ultra:   { name: 'Ultra',      who: 'Herní notebooky a PC', smooth: 2, pretty: 5 },
  extreme: { name: 'Extrémní',   who: 'Silná herní PC (RTX / Radeon RX)', smooth: 1, pretty: 6 },
  rt:      { name: 'Extrémní + odrazy', who: 'Nejsilnější PC – mokrá dlažba odráží světla', smooth: 1, pretty: 7 },
};
export const GFX_KEYS = Object.keys(PRESETS.high);
const SHADOW = { low: 1024, high: 2048, ultra: 4096, extreme: 8192 };

// warm "cinematic" look: gentle vignette, film grain and a touch of warmth in the highlights (applied after tone mapping)
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uVig: { value: .36 }, uGrain: { value: .035 }, uWarm: { value: .035 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uVig, uGrain, uWarm; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      float l = dot(c.rgb, vec3(.299, .587, .114));
      c.rgb += uWarm * vec3(.6, .25, -.35) * smoothstep(.45, 1., l);          // warm highlights
      c.rgb += uWarm * vec3(-.15, 0., .25) * (1. - smoothstep(0., .35, l));   // cool shadows
      c.rgb = mix(vec3(l), c.rgb, .97);
      vec2 d = vUv - .5; c.rgb *= 1. - uVig * smoothstep(.25, .85, dot(d, d) * 2.2);
      c.rgb += (h(vUv * 917. + fract(uTime) * 61.) - .5) * uGrain;
      gl_FragColor = c;
    }`,
};

export function createGfx({ renderer, scene, camera, fpScene, fpCamera, bloomRes }){
  const caps = renderer.capabilities, webgl2 = caps.isWebGL2;
  const maxTex = caps.maxTextureSize || 4096, maxAniso = caps.getMaxAnisotropy?.() || 1;
  const rt = new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: 0 });
  const composer = new EffectComposer(renderer, rt);
  const renderPass = new RenderPass(scene, camera);
  const fpPass = new RenderPass(fpScene, fpCamera); fpPass.clear = false; fpPass.clearDepth = true;
  const bloom = new UnrealBloomPass(bloomRes || new THREE.Vector2(innerWidth / 2, innerHeight / 2), .4, .5, 1.05);
  const output = new OutputPass();
  const grade = new ShaderPass(GradeShader);
  let gtao = null, ssr = null, smaa = null, loading = null;
  const state = { opts: null, needsComposer: false, reflect: [], pr: 1, built: null, extra: null };
  // AO / reflection G-buffers must only see solid geometry: glow sprites, snow, light halos and other
  // see-through things would otherwise turn into black squares
  const hidden = [];
  const isFx = o => o.isSprite || o.isPoints || o.isLine || (o.material && !Array.isArray(o.material) && (o.material.transparent || o.material.depthWrite === false || o.material.blending === THREE.AdditiveBlending));
  const hideFx = fn => { scene.traverse(o => { if (o.visible && isFx(o)){ o.visible = false; hidden.push(o); } }); try { return fn(); } finally { for (const o of hidden) o.visible = true; hidden.length = 0; } };
  const solidOnly = (pass, ...methods) => { for (const m of methods){ const f = pass[m].bind(pass); pass[m] = (...a) => hideFx(() => f(...a)); } };

  // v10 perf: with supersampling (pixel ratio ≥ 1.5) the ambient occlusion is computed at half the render resolution –
  // that is still about the screen's own resolution, AO is soft anyway, and it saves ~3/4 of its (big) cost
  const aoHalf = pass => { const set = pass.setSize.bind(pass); pass.setSize = (w, h) => { const k = state.pr >= 1.5 ? .5 : 1; set(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))); }; };
  // v10 perf: same for the reflections – the scene itself stays sharp (full-res beauty + depth), only the normal/metalness
  // helper passes, the ray march (half the steps, 1/4 of the pixels) and its blur run at half resolution; reflections are blurred anyway
  const ssrHalf = pass => { const set = pass.setSize.bind(pass); pass.setSize = (w, h) => { set(w, h); if (state.pr < 1.5) return;
    const hw = Math.max(1, Math.round(w / 2)), hh = Math.max(1, Math.round(h / 2));
    for (const t of [pass.ssrRenderTarget, pass.blurRenderTarget, pass.blurRenderTarget2, pass.normalRenderTarget, pass.metalnessRenderTarget]) t.setSize(hw, hh);
    pass.ssrMaterial.defines.MAX_STEP = Math.sqrt(hw * hw + hh * hh); pass.ssrMaterial.needsUpdate = true;
    for (const m of [pass.ssrMaterial, pass.blurMaterial, pass.blurMaterial2]) m.uniforms.resolution.value.set(hw, hh); }; };
  // heavy passes are loaded only when somebody turns them on (keeps the start fast on phones)
  async function ensure(o){
    const jobs = [];
    if (o.ao && !gtao) jobs.push(import('three/addons/postprocessing/GTAOPass.js').then(m => { gtao = new m.GTAOPass(scene, camera, innerWidth, innerHeight); solidOnly(gtao, 'renderOverride'); aoHalf(gtao); gtao.blendIntensity = .85; gtao.updateGtaoMaterial({ radius: .45, distanceExponent: 1.4, thickness: 1.2, scale: 1, samples: 16 }); gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 }); }));
    if (o.ssr && !ssr) jobs.push(import('three/addons/postprocessing/SSRPass.js').then(m => {
      ssr = new m.SSRPass({ renderer, scene, camera, width: innerWidth, height: innerHeight, selects: state.reflect, groundReflector: null }); solidOnly(ssr, 'renderOverride', 'renderMetalness'); ssrHalf(ssr);
      Object.assign(ssr, { thickness: .03, infiniteThick: false, maxDistance: 9, opacity: .55, fresnel: true, distanceAttenuation: true, bouncing: false, blur: true });
    }));
    if (o.aa === 'smaa' && !smaa) jobs.push(import('three/addons/postprocessing/SMAAPass.js').then(m => { smaa = new m.SMAAPass(innerWidth * renderer.getPixelRatio(), innerHeight * renderer.getPixelRatio()); }));
    if (jobs.length) await Promise.all(jobs);
  }
  function rebuild(o){
    const X = state.extra; state.built = o;
    while (composer.passes.length) composer.removePass(composer.passes[0]);
    composer.addPass(o.ssr && ssr ? ssr : renderPass);
    if (o.ao && gtao) composer.addPass(gtao);
    composer.addPass(fpPass);
    for (const p of X?.pre || []) composer.addPass(p);
    bloom.enabled = !!o.bloom; if (o.bloom) composer.addPass(bloom);
    composer.addPass(output);
    if (o.grade) composer.addPass(grade);
    if (o.aa === 'smaa' && smaa) composer.addPass(smaa);
    for (const p of X?.post || []) composer.addPass(p);
    const n = webgl2 && (o.aa === 'msaa' || (X && o.aa === 'off')) ? 4 : 0;   // without the composer the canvas smooths edges itself
    for (const t of [composer.renderTarget1, composer.renderTarget2]) if (t.samples !== n){ t.samples = n; t.dispose(); }
    state.needsComposer = !!(o.bloom || o.ao || o.ssr || o.grade || o.aa === 'smaa' || o.aa === 'msaa' || X);
  }
  const api = {
    composer, bloom, maxAniso, maxTex,
    get opts(){ return state.opts; }, hideFx,
    // photo mode: extra passes { pre: before tone mapping, post: on the finished picture }, null = off
    setExtra(x){ state.extra = x; if (state.built) rebuild(state.built); },
    // meshes that may show screen-space reflections (wet cobblestones, ice)
    setReflective(list){ state.reflect.length = 0; state.reflect.push(...list); if (ssr) ssr.selects = state.reflect; },
    async apply(o, { moon, stallLight } = {}){
      state.opts = o;
      try { loading = ensure(o); await loading; } catch (e){ console.warn('gfx: pass failed to load', e); o = { ...o, ao: false, ssr: false, aa: o.aa === 'smaa' ? 'msaa' : o.aa }; }
      // shadows
      renderer.shadowMap.enabled = o.shadows !== 'off';
      renderer.shadowMap.type = o.shadows === 'low' ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
      if (moon){
        const sm = Math.min(SHADOW[o.shadows] || 1024, maxTex); moon.shadow.mapSize.set(sm, sm); moon.shadow.map?.dispose(); moon.shadow.map = null;
        const ext = o.shadows === 'extreme' ? 14 : 9; Object.assign(moon.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext }); moon.shadow.camera.updateProjectionMatrix();
        moon.shadow.radius = o.shadows === 'extreme' ? 3 : 1;
      }
      if (stallLight){ const on = !!o.lampShadows && o.shadows !== 'off'; if (stallLight.castShadow !== on){ stallLight.castShadow = on; stallLight.shadow.mapSize.set(1024, 1024); stallLight.shadow.bias = -.002; stallLight.shadow.map?.dispose(); stallLight.shadow.map = null; } }
      renderer.shadowMap.needsUpdate = true;
      // sharper textures at grazing angles (the cobblestones!)
      const an = Math.max(1, Math.min(o.aniso || 1, maxAniso));
      scene.traverse(m => { const mats = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : []; for (const mt of mats){ for (const k of ['map', 'normalMap', 'bumpMap', 'roughnessMap']){ const t = mt[k]; if (t && t.anisotropy !== an){ t.anisotropy = an; t.needsUpdate = true; } } mt.needsUpdate = true; } });
      rebuild(o);
      return o;
    },
    setSize(w, h, pr){
      state.pr = pr; composer.setPixelRatio(pr); composer.setSize(w, h);
      smaa?.setSize(w * pr, h * pr);
    },
    render(t, fpOn){
      grade.uniforms.uTime.value = t;
      if (state.needsComposer) composer.render();
      else if (fpOn){ renderer.autoClear = false; renderer.clear(); renderer.render(scene, camera); renderer.clearDepth(); renderer.render(fpScene, fpCamera); renderer.autoClear = true; }
      else renderer.render(scene, camera);
    },
    // rough capability guess for "Doporučit nastavení"
    recommend(isTouch, gpuName){
      const g = String(gpuName || '');
      if (/SwiftShader|llvmpipe|Basic Render/i.test(g)) return 'potato';
      if (isTouch){
        if (/Apple GPU|Adreno \(TM\) (7[3-9]\d|8\d\d)|Mali-G7[1-9]|Mali-G[7-9]\d\d|Immortalis|Xclipse/i.test(g)) return 'high';
        if (/Adreno \(TM\) (5\d\d|6[0-3]\d)|Mali-G5|Mali-T|PowerVR/i.test(g)) return 'low';
        return 'medium';
      }
      if (/RTX\s?(40|50|30[6-9]0|20[7-8]0)|RX\s?(7[7-9]|9[0-9])\d\d|Radeon RX 6[8-9]\d\d/i.test(g)) return 'extreme';
      if (/RTX|GTX 1[0-9][6-8]0|Radeon RX|Arc A7/i.test(g)) return 'ultra';
      if (/Apple M[2-9]|Apple M1 (Pro|Max|Ultra)/i.test(g)) return 'ultra';
      if (/Apple M1|Iris Xe|Radeon(\(TM\))? (Graphics|780M|760M|680M)|Arc/i.test(g)) return 'medium';
      if (/Intel|UHD|HD Graphics/i.test(g)) return 'low';
      return 'high';
    },
  };
  return api;
}
