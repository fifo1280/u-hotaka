// walkable regions: Untermarkt, the lane (Brüderstraße) and the Obermarkt with the ice rink
export const REGIONS = [
  [-17, 17, -12.5, 20.5],     // Untermarkt
  [-6.2, 1.2, 19, 39],        // lane
  [-25.5, 18.5, 38, 83.5],    // Obermarkt
  [18.5, 26, 74.5, 83.5],     // Obermarkt – behind the church
];
export const RINK = { x: -10, z: 62, w: 24, d: 13 };
export const inRegion = (x, z, m = 0) => REGIONS.some(r => x > r[0] + m && x < r[1] - m && z > r[2] + m && z < r[3] - m);
export const inRink = (x, z) => Math.abs(x - RINK.x) < RINK.w / 2 - .2 && Math.abs(z - RINK.z) < RINK.d / 2 - .2;
export function clampRegion(p){   // pull a point into the nearest region
  if (inRegion(p.x, p.z)) return;
  let best = null, bd = 1e9;
  for (const r of REGIONS){ const x = Math.min(Math.max(p.x, r[0]), r[1]), z = Math.min(Math.max(p.z, r[2]), r[3]), d = (x - p.x) ** 2 + (z - p.z) ** 2; if (d < bd){ bd = d; best = [x, z]; } }
  p.x = best[0]; p.z = best[1];
}
