// Warm rising air: columns of drifting rings that lift the letter kite, one or two on every island.
import * as THREE from '../vendor/three.module.min.js';
import { UPDRAFTS } from './islandLayout.js';
import { smoothstep } from './noiseField.js';

const RINGS = 6, RISE = 74;

export class Updrafts {
  constructor(ground) {
    this.columns = UPDRAFTS.map((entry) => ({ ...entry, floor: Math.max(0, ground(entry.x, entry.z)) }));
    this.material = new THREE.MeshBasicMaterial({ color: '#f4ffff', transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide });
    this.mesh = new THREE.InstancedMesh(new THREE.TorusGeometry(1, 0.022, 4, 26, 4.6), this.material, this.columns.length * RINGS);
    this.mesh.frustumCulled = false;
    this.placer = new THREE.Object3D();
  }

  /** Upward push in metres a second, strongest in the middle of a column. */
  liftAt(x, z) {
    let lift = 0;
    for (const column of this.columns) lift = Math.max(lift, column.strength * smoothstep(column.radius * 1.5, column.radius * 0.35, Math.hypot(x - column.x, z - column.z)));
    return lift;
  }

  update(time) {
    this.columns.forEach((column, index) => {
      for (let ring = 0; ring < RINGS; ring += 1) {
        const life = (time * 0.09 + ring / RINGS + index * 0.13) % 1, fade = Math.min(1, life * 6, (1 - life) * 4);
        this.placer.position.set(column.x, column.floor + 2 + life * RISE, column.z);
        this.placer.rotation.set(Math.PI / 2 + Math.sin(ring * 2) * 0.1, 0, time * 0.9 + ring * 1.7);
        this.placer.scale.setScalar(Math.max(0.001, column.radius * (0.34 + life * 0.4) * fade));
        this.placer.updateMatrix();
        this.mesh.setMatrixAt(index * RINGS + ring, this.placer.matrix);
      }
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
