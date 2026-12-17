// walkable regions: Untermarkt, the lane (Brüderstraße, starts at the Rathaus stairs and runs west) and the Obermarkt with the ice rink
// The extension is authored in "local" coordinates (lane along +z) and rotated into the world by TH around OFF.
export const TH = -Math.PI / 2, OFF = { x: 4, z: -3.5 };
export const lw = (x, z) => ({ x: -z + OFF.x, z: x + OFF.z });          // local -> world
const rect = r => { const a = lw(r[0], r[2]), b = lw(r[1], r[3]); return [Math.min(a.x, b.x), Math.max(a.x, b.x), Math.min(a.z, b.z), Math.max(a.z, b.z)]; };
export const REGIONS = [
  [-17, 17, -12.5, 20.5],                     // Untermarkt
  rect([-6.2, 1.2, 18, 39]),                  // lane
  rect([-25.5, 18.5, 38, 83.5]),              // Obermarkt
  rect([18.5, 26, 74.5, 83.5]),               // Obermarkt – behind the church
];
const rc = lw(-10, 62);
export const RINK = { x: rc.x, z: rc.z, w: 13, d: 24 };   // world extents (the local rink is 24 x 13)
export const inRegion = (x, z, m = 0) => REGIONS.some(r => x > r[0] + m && x < r[1] - m && z > r[2] + m && z < r[3] - m);
export const inRink = (x, z) => Math.abs(x - RINK.x) < RINK.w / 2 - .2 && Math.abs(z - RINK.z) < RINK.d / 2 - .2;
export function clampRegion(p){
  if (inRegion(p.x, p.z)) return;
  let best = null, bd = 1e9;
  for (const r of REGIONS){ const x = Math.min(Math.max(p.x, r[0]), r[1]), z = Math.min(Math.max(p.z, r[2]), r[3]), d = (x - p.x) ** 2 + (z - p.z) ** 2; if (d < bd){ bd = d; best = [x, z]; } }
  p.x = best[0]; p.z = best[1];
}
