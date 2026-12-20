// v10.9: equipment modelled in Blender (assets/models/*.glb), preloaded before the stall is built
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
export const MODELS = {};
const LIST = ['pan', 'stall', 'fryer', 'kakao', 'krapfen', 'counter', 'hut', 'lamp'];
export async function loadModels(){
  const L = new GLTFLoader();
  await Promise.all(LIST.map(n => L.loadAsync(`./assets/models/${n}.glb?v=10.14`).then(g => {
    g.scene.traverse(o => { if (o.isMesh){ o.castShadow = o.receiveShadow = true; } }); MODELS[n] = g.scene;
  }).catch(e => console.warn('model', n, e))));
}
// clone a model and pick named parts
export function model(name){ const m = MODELS[name]; if (!m) return null; const c = m.clone(true); return { root: c, get: n => c.getObjectByName(n) }; }
