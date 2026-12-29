// v10.9: equipment modelled in Blender (assets/models/*.glb), preloaded before the stall is built
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
export const MODELS = {};
const LIST = ['kitchen', 'shop', 'stall', 'hut', 'lamp', 'neptune', 'nature', 'square', 'facade', 'body', 'people', 'hair', 'hair2'];
// phones and tablets get the same models with roughly half the triangles (tools/blender/lite.mjs)
const LITE = ['kitchen', 'shop', 'nature', 'square'];
export async function loadModels(lite = false){
  const L = new GLTFLoader();
  const get = n => L.loadAsync(`./assets/models/${n}${lite && LITE.includes(n) ? '.lite' : ''}.glb?v=10.50.4`);
  await Promise.all(LIST.map(n => get(n).catch(() => new Promise(r => setTimeout(r, 1200)).then(() => get(n))).then(g => {
    g.scene.traverse(o => { if (o.isMesh){ o.castShadow = o.receiveShadow = true; } }); MODELS[n] = g.scene;
  }).catch(e => console.warn('model', n, e))));
}
// clone a model and pick named parts
export function model(name){ const m = MODELS[name]; if (!m) return null; const c = m.clone(true); return { root: c, get: n => c.getObjectByName(n) }; }
// one named root out of a multi-object file (props.glb: Bench, Table, Barrel)
export function modelPart(name, part){ const o = MODELS[name]?.getObjectByName(part); if (!o) return null; const c = o.clone(true); c.position.set(0, 0, 0); return c; }
export function swapMats(root, map){ root.traverse(o => { if (!o.isMesh) return; const ms = Array.isArray(o.material) ? o.material : [o.material]; const nm = ms.map(x => map[x.name] || x); o.material = Array.isArray(o.material) ? nm : nm[0]; }); return root; }
