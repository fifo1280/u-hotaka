// Ice rink on the Obermarkt (game space; the real town is in js/town.js)
export const RINK = { x: 113, z: 165, w: 24, d: 13 };   // x-extent w, z-extent d
export const inRink = (x, z) => Math.abs(x - RINK.x) < RINK.w / 2 - .2 && Math.abs(z - RINK.z) < RINK.d / 2 - .2;
