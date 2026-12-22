// v10.25: 112 hairstyles = 28 shapes sculpted in Blender (tools/blender/hair2.py → assets/models/hair2.glb) × 4 cuts.
// A cut re-shapes the sculpt: length, volume, height, fringe, sweep, waves or a mirrored parting. 'fluffy' is the shape as sculpted,
// 'fluffy2' … 'fluffy4' are its other cuts. Colours, tips and highlights come on top of that.
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const pick = a => a[Math.floor(Math.random() * a.length)];
const CUTS = {
  fluff: [{}, { vol: 1.3, side: 1.2, tall: 1.12 }, { flip: 1, fringe: .009, sweep: .014, vol: 1.08 }, { len: 1.35, side: 1.22, vol: .85, wave: .004 }],
  short: [{}, { tall: 1.45, vol: 1.12 }, { flip: 1, sweep: .016, vol: 1.2, side: 1.1 }, { vol: .62, side: .72 }],
  long: [{}, { len: .66, side: 1.12 }, { len: 1.32, wave: .006, vol: .9 }, { flip: 1, vol: 1.3, side: 1.18, wave: .009 }],
  tied: [{}, { len: .68, vol: 1.12 }, { flip: 1, len: 1.25, sweep: .01 }, { vol: 1.3, side: 1.12, wave: .006 }],
};
// shape: [cuts, who wears it (m boys/men, f girls/women, b both), falls below the collar]
const SHAPES = {
  fluffy: ['fluff', 'm'], fluffycurtains: ['fluff', 'm'], wolfcut: ['fluff', 'b', 1], broccoli: ['fluff', 'm'], perm: ['fluff', 'm'], flow: ['fluff', 'm'], surfer: ['fluff', 'b', 1], emo: ['fluff', 'b'], bowl: ['fluff', 'm'],
  edgar: ['short', 'm'], crop: ['short', 'm'], spiky: ['short', 'm'], slick: ['short', 'm'], undercut: ['short', 'm'], fauxhawk: ['short', 'm'], pixie: ['short', 'f'], cornrows: ['short', 'b', 1], locs: ['short', 'b'],
  halfup: ['long', 'f', 1], hime: ['long', 'f', 1], bobbangs: ['long', 'f'], bigcurls: ['long', 'f', 1], layered: ['long', 'f', 1],
  spacebuns: ['tied', 'f'], lowbun: ['tied', 'f'], sidebraid: ['tied', 'f', 1], highpony: ['tied', 'f', 1], pigtails: ['tied', 'f', 1],
};
export const NEW_STYLES = Object.keys(SHAPES).flatMap(s => [s, s + 2, s + 3, s + 4]);
export const shapeOf = s => s.replace(/\d$/, '');
const cutOf = s => { const m = s.match(/^([a-z]+)(\d)$/), q = SHAPES[m ? m[1] : s]; return q ? CUTS[q[0]][m ? m[2] - 1 : 0] : null; };
const OLD_LONG = ['long', 'wavy', 'braids', 'ponytail', 'mullet', 'curlymullet'], BIG = ['afro', 'curly', 'messy', 'curlymullet', 'fluffy', 'fluffycurtains', 'wolfcut', 'broccoli', 'perm', 'surfer', 'bigcurls', 'layered', 'locs'];
export const isLong = s => OLD_LONG.includes(s) || !!SHAPES[shapeOf(s)]?.[2];
export const isBig = s => BIG.includes(shapeOf(s));
const FLUFFY = ['fluffy', 'fluffy', 'fluffy', 'fluffycurtains', 'fluffycurtains', 'wolfcut', 'broccoli', 'perm', 'perm', 'flow', 'surfer', 'emo', 'bowl'];
const any = l => pick(l) + pick(['', 2, 3, 4]);
export const fluffyStyle = () => any(FLUFFY);
export const newStyle = female => any(Object.keys(SHAPES).filter(s => SHAPES[s][1] === (female ? 'f' : 'm') || SHAPES[s][1] === 'b'));
export const seniorStyle = female => female ? any(['pixie', 'bobbangs', 'lowbun']) : any(['slick', 'crop']);

// the vertex mover of a style (null = as sculpted) and whether it is mirrored
export function cutWarp(style){
  const c = cutOf(style); if (!c || !Object.keys(c).length) return null;
  const { vol = 1, side = vol, tall = 1, fringe = 0, sweep = 0, len = 1, wave = 0, flip = 0 } = c, sx = flip ? -1 : 1;
  const f = v => {
    if (vol !== 1 || side !== 1){ const x = v.x / .0835, y = (v.y - 1.7) / .087, z = (v.z + .014) / .1, d = Math.hypot(x, y, z);
      if (d > 1){ const t = ss(1.7, 1.77, v.y), q = 1 + (d - 1) * ((side + (vol - side) * t) - 1) * ss(1.56, 1.64, v.y) * (1 - .75 * ss(.045, .085, v.z) * ss(1.76, 1.72, v.y)) / d; v.x *= q; v.y = 1.7 + (v.y - 1.7) * q; v.z = -.014 + (v.z + .014) * q; } }
    if (tall !== 1 && v.y > 1.765) v.y = 1.765 + (v.y - 1.765) * tall;
    const fr = ss(.045, .078, v.z) * ss(1.785, 1.725, v.y); v.y -= fringe * fr; v.x += sweep * fr;
    if (len !== 1 && v.y < 1.64) v.y = 1.64 + (v.y - 1.64) * len;
    if (wave) v.x += wave * Math.sin(v.y * 72 + v.z * 20) * ss(1.74, 1.62, v.y);
    v.x *= sx;
  };
  f.flip = !!flip; return f;
}
