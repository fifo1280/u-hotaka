// v10.9: equipment modelled in Blender (assets/models/*.glb), preloaded before the stall is built
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
export const MODELS = {};
const LIST = ['pan', 'stall', 'fryer', 'kakao', 'krapfen', 'counter', 'hut', 'lamp', 'props', 'neptune', 'trees', 'facade', 'body', 'people', 'hair', 'hair2'];
export async function loadModels(){
  const L = new GLTFLoader();
  await Promise.all(LIST.map(n => L.loadAsync(`./assets/models/${n}.glb?v=10.25.1`).then(g => {
    g.scene.traverse(o => { if (o.isMesh){ o.castShadow = o.receiveShadow = true; } }); MODELS[n] = g.scene;
  }).catch(e => console.warn('model', n, e))));
}
// clone a model and pick named parts
export function model(name){ const m = MODELS[name]; if (!m) return null; const c = m.clone(true); return { root: c, get: n => c.getObjectByName(n) }; }
// one named root out of a multi-object file (props.glb: Bench, Table, Barrel)
export function modelPart(name, part){ const o = MODELS[name]?.getObjectByName(part); if (!o) return null; const c = o.clone(true); c.position.set(0, 0, 0); return c; }
export function swapMats(root, map){ root.traverse(o => { if (!o.isMesh) return; const ms = Array.isArray(o.material) ? o.material : [o.material]; const nm = ms.map(x => map[x.name] || x); o.material = Array.isArray(o.material) ? nm : nm[0]; }); return root; }
