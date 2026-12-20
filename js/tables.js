// Standing tables on the square (pure decoration). Table repair was removed in v9.0.
import * as THREE from 'three';
import { modelPart, swapMats } from './models.js';

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .7, ...o });
const SPOTS = [[6.2, 2.6], [-4.6, 6.4], [8.4, 7.6], [9.4, 10.19]];

export class Tables {
  constructor(scene, ctx){
    this.list = [];
    const wood = new THREE.MeshStandardMaterial({ map: ctx.woodDark, color: '#b08060', roughness: .75 }), iron = M('#2a2420', { metalness: .5, roughness: .45 });
    SPOTS.forEach(([x, z], i) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
      const TP = modelPart('props', 'Table');   // v10.15: Blender table – cross foot, ringed column, moulded top
      if (TP) g.add(swapMats(TP, { TableWood: wood, Iron: iron }));
      else {
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(.3, .32, .04, 20), iron); foot.position.y = .02; foot.receiveShadow = true; g.add(foot);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(.045, .05, 1.04, 12), iron); leg.position.y = .58; leg.castShadow = true; g.add(leg);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .05, 24), wood); top.position.y = 1.12; top.castShadow = true; top.receiveShadow = true; g.add(top);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(.42, .012, 6, 32), iron); rim.rotation.x = Math.PI / 2; rim.position.y = 1.12; g.add(rim);
      }
      this.list.push({ i, x, z, g });
      ctx.solids.push({ x, z, r: .45 }); ctx.colliders.push({ x, z, r: .7 });
    });
  }
  interactables(){ return []; }
  update(){}
}
