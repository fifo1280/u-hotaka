// Procedural sky dome v5.1 – gradient + sun/moon discs + drifting fbm clouds + stars + milky way + aurora.
import * as THREE from 'three';
import { PH } from './textures.js';
const VERT = `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.w * .99999; }`;
const FRAG = `
precision highp float;
varying vec3 vDir;
uniform float uDay, uTime, uHasTex; uniform vec3 uSun, uMoon, uFog; uniform sampler2D uNightTex, uDayTex; uniform float uHasDay;
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float h31(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1,0)), f.x), mix(h21(i + vec2(0,1)), h21(i + vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a * vn(p); p = p * 2.03 + 17.1; a *= .5; } return s; }
vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
void main(){
  vec3 d = normalize(vDir); float h = d.y;
  float sd = max(dot(d, uSun), 0.), md = dot(d, uMoon);
  // ---------- CLOUDS (shared by day and night; nothing to compute below the horizon) ----------
  float cov = 0., lit = 0.;
  if (h > 0.){
    vec2 cuv = d.xz / (h + .28) * 1.25 + vec2(uTime * .006, uTime * .002);
    float cv = fbm(cuv * 1.6), cv2 = fbm(cuv * 4. + 3.);
    cov = smoothstep(.46, .78, cv * .8 + cv2 * .35) * smoothstep(.0, .14, h);
    if (cov > 0.) lit = clamp(fbm(cuv * 1.6 + uSun.xz * .25) - cv + .55, 0., 1.);
  }
  // v10 perf: only the half of the sky that is actually shown is computed (uDay is 0 or 1 except while switching)
  vec3 day = vec3(0.), night = vec3(0.);
  if (uDay > .001){
    vec3 dz = lin(vec3(.12,.36,.78)), dm = lin(vec3(.36,.62,.92)), dh = lin(vec3(.80,.88,.95));
    day = mix(dh, dm, smoothstep(0., .22, h)); day = mix(day, dz, smoothstep(.2, .85, h));
    day += lin(vec3(1.,.82,.55)) * (pow(sd, 6.) * .35 + pow(sd, 40.) * .5);              // warm sun glow
    day = mix(day, day * vec3(1.05,.98,.9), smoothstep(.3,0.,h) * .5);
    if (uHasDay > .5){   // v8.3 – photo day sky panorama
      vec2 uvd = vec2(atan(d.z, d.x) / 6.2831853 + .5, clamp(asin(clamp(h, 0., 1.)) / 1.5707963, .002, .998));
      vec3 dt = texture2D(uDayTex, uvd).rgb; day = mix(day, dt * 1.05 + lin(vec3(1.,.82,.55)) * (pow(sd, 6.) * .25 + pow(sd, 40.) * .4), smoothstep(-.02, .06, h));
    }
    float sunDisc = smoothstep(.9992, .9998, dot(d, uSun)); day += vec3(1.6,1.45,1.15) * sunDisc;
    if (cov > 0.){ vec3 cDay = mix(lin(vec3(.62,.68,.78)), lin(vec3(1.,.98,.95)), lit); cDay = mix(cDay, lin(vec3(1.,.8,.6)), pow(sd, 8.) * .5);
      day = mix(day, cDay, cov * (uHasDay > .5 ? .25 : .92)); }
  }
  if (uDay < .999){
    vec3 nz = lin(vec3(.015,.03,.085)), nm = lin(vec3(.06,.1,.22)), nh = lin(vec3(.28,.33,.5));
    night = mix(nh, nm, smoothstep(0., .25, h)); night = mix(night, nz, smoothstep(.25, .9, h));
    night += lin(vec3(.55,.35,.3)) * smoothstep(.08, -.02, h) * .12;
    if (uHasTex > .5){   // v8.1 – photo night sky panorama (upper hemisphere), stars twinkle slightly
      vec2 uv = vec2(atan(d.z, d.x) / 6.2831853 + .5, clamp(asin(clamp(h, 0., 1.)) / 1.5707963, .002, .998));
      vec3 tx = texture2D(uNightTex, uv).rgb; float lum = dot(tx, vec3(.33));
      night = mix(night, tx * 1.25 * (1. + .25 * step(.15, lum) * sin(uTime * 2. + uv.x * 900.)), smoothstep(-.02, .06, h));
    } else {
      // stars (cell hash on the direction, twinkle)
      vec3 sp = d * 90.; vec3 ip = floor(sp), fp = fract(sp) - .5;
      float st = h31(ip); float star = step(.9815, st) * smoothstep(.35, 0., length(fp)) * (.5 + .5 * sin(uTime * (1. + st * 5.) + st * 60.));
      vec3 sp2 = d * 200.; vec3 ip2 = floor(sp2); float st2 = h31(ip2 + 7.); star += step(.985, st2) * smoothstep(.45, 0., length(fract(sp2) - .5)) * .6;
      night += vec3(.9,.95,1.) * star * smoothstep(.0, .3, h) * 1.6;
      // milky way band
      float band = exp(-pow(dot(d, normalize(vec3(.35,.8,-.5))) * 3.2, 2.)); float mw = fbm(d.xz * 5. + d.y * 3.) * band;
      night += lin(vec3(.55,.6,.9)) * mw * .55 * smoothstep(.05,.4,h);
    }
    // aurora curtain (north, faint)
    float au = smoothstep(.05,.3,h) * smoothstep(.75,.3,h) * smoothstep(-.2,.6,-d.z + d.x*.2);
    if (au > 0.){
      float curt = fbm(vec2(d.x * 7. + uTime * .03, d.y * 2.)) * fbm(vec2(d.x * 3. - uTime * .02, 4.));
      night += mix(lin(vec3(.1,.9,.5)), lin(vec3(.5,.3,.9)), smoothstep(.2,.6,h)) * pow(curt, 1.6) * au * 1.1;
    }
    // moon
    float mp = max(md, 0.); night = night + lin(vec3(.85,.9,1.)) * (pow(mp, 900.) * .6 + pow(mp, 40.) * .08);
    if (md > .99935){
      float disc = smoothstep(.99935, .9996, md);
      vec2 mu = vec2(dot(d, normalize(cross(uMoon, vec3(0,1,0)))), dot(d, normalize(cross(normalize(cross(uMoon, vec3(0,1,0))), uMoon)))) * 70.;
      float crater = .75 + .25 * fbm(mu * 3.);
      night = mix(night, vec3(1.35,1.38,1.5) * crater, disc);
    }
    if (cov > 0.){ vec3 cNight = mix(lin(vec3(.03,.05,.1)), lin(vec3(.26,.32,.5)), lit * pow(mp, 3.) + .12);
      night = mix(night * (1. - cov * .6), cNight, cov * .55); }
  }
  vec3 col = mix(night, day, uDay);
  // fade to fog at the horizon so the dome meets the scene seamlessly
  col = mix(col, lin(uFog), smoothstep(.07, -.03, h) * .9);
  col *= 1.0 + uDay * .15;
  gl_FragColor = vec4(col, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export function makeSky(){
  let tex = null, dtex = null;
  if (PH.skyday){ dtex = new THREE.Texture(PH.skyday); dtex.colorSpace = THREE.SRGBColorSpace; dtex.wrapS = THREE.RepeatWrapping; dtex.generateMipmaps = false; dtex.minFilter = THREE.LinearFilter; dtex.needsUpdate = true; }
  if (PH.sky){ tex = new THREE.Texture(PH.sky); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true; }
  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false,
    uniforms: { uDay: { value: 0 }, uTime: { value: 0 }, uSun: { value: new THREE.Vector3(.35, .7, .6).normalize() }, uMoon: { value: new THREE.Vector3(-.3, .75, .6).normalize() }, uFog: { value: new THREE.Color('#3a4568') }, uHasTex: { value: tex ? 1 : 0 }, uNightTex: { value: tex }, uHasDay: { value: dtex ? 1 : 0 }, uDayTex: { value: dtex } },
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 32), mat); m.renderOrder = 1e4; m.frustumCulled = false; m.userData.dynamic = true;   // never merged by mergeStatic
  // v10 perf: drawn after all solid geometry (renderOrder), so only pixels where the sky is really visible get shaded
  return m;
}
