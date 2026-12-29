// Standing tables on the square (pure decoration). Table repair was removed in v9.0.
import * as THREE from 'three';
import { part } from './world.js';
import { contact } from './mats.js';

const SPOTS = [[6.2, 2.6], [-4.6, 6.4], [8.4, 7.6], [9.4, 10.8]];

export class Tables {
  constructor(scene, ctx){
    this.list = [];
    SPOTS.forEach(([x, z], i) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
      part('square', 'Table', {}, g);
      contact(g, 0, .003, 0, .7, .7);
      this.list.push({ i, x, z, g });
      ctx.solids.push({ x, z, r: .45 }); ctx.colliders.push({ x, z, r: .7 });
    });
  }
  interactables(){ return []; }
  update(){}
}
