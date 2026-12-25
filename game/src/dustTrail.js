// Little puffs: dust behind the scooter, spray behind the boat, a scuff under running boots.
import * as THREE from '../vendor/three.module.min.js';

export class DustTrail {
  constructor(count = 70) {
    this.mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.55 }), count);
    this.mesh.frustumCulled = false;
    this.puffs = Array.from({ length: count }, () => ({ life: 0, x: 0, y: -50, z: 0, vx: 0, vz: 0, size: 0 }));
    this.next = 0;
    this.placer = new THREE.Object3D();
    this.color = new THREE.Color();
    this.puffs.forEach((_, index) => this.mesh.setColorAt(index, this.color.set('#ffffff')));
    this.update(0);
  }

  puff(x, y, z, size, color) {
    const index = this.next;
    this.next = (this.next + 1) % this.puffs.length;
    Object.assign(this.puffs[index], { life: 1, x, y, z, vx: (Math.random() - 0.5) * 2, vz: (Math.random() - 0.5) * 2, size });
    this.mesh.setColorAt(index, this.color.set(color));
    this.mesh.instanceColor.needsUpdate = true;
  }

  update(dt) {
    this.puffs.forEach((puff, index) => {
      puff.life = Math.max(0, puff.life - dt * 1.4);
      puff.x += puff.vx * dt;
      puff.z += puff.vz * dt;
      puff.y += dt * 0.9;
      this.placer.position.set(puff.x, puff.y, puff.z);
      this.placer.scale.setScalar(puff.life > 0 ? puff.size * (1.5 - puff.life) * Math.min(1, puff.life * 3) : 0.0001);
      this.placer.updateMatrix();
      this.mesh.setMatrixAt(index, this.placer.matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
