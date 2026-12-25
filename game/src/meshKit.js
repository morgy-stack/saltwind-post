// A tiny modelling kit: stack coloured primitives, then bake them into one flat-shaded mesh.
import * as THREE from '../vendor/three.module.min.js';

export const lowPolyMaterial = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
const placer = new THREE.Object3D(), tint = new THREE.Color();

export class MeshKit {
  constructor() { this.positions = []; this.colors = []; }

  /** Add any geometry in one colour at a position, turned (rx, ry, rz) and scaled. */
  add(geometry, color, x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = {}) {
    placer.position.set(x, y, z);
    placer.rotation.set(rx, ry, rz, 'YXZ');
    placer.scale.set(sx, sy, sz);
    placer.updateMatrix();
    const faces = geometry.index ? geometry.toNonIndexed() : geometry;
    faces.applyMatrix4(placer.matrix);
    tint.set(color);
    const source = faces.attributes.position.array;
    for (let index = 0; index < source.length; index += 3) {
      this.positions.push(source[index], source[index + 1], source[index + 2]);
      this.colors.push(tint.r, tint.g, tint.b);
    }
    return this;
  }

  box(width, height, depth, color, x, y, z, turn) { return this.add(new THREE.BoxGeometry(width, height, depth), color, x, y, z, turn); }
  tube(top, bottom, height, sides, color, x, y, z, turn) { return this.add(new THREE.CylinderGeometry(top, bottom, height, sides), color, x, y, z, turn); }
  ball(radius, color, x, y, z, turn, detail = 1) { return this.add(new THREE.IcosahedronGeometry(radius, detail), color, x, y, z, turn); }
  ring(radius, thickness, color, x, y, z, turn) { return this.add(new THREE.TorusGeometry(radius, thickness, 5, 14), color, x, y, z, turn); }

  /** A gabled roof: ridge along x, sitting on y. */
  gable(width, height, depth, color, x, y, z, turn) {
    const w = width / 2, d = depth / 2;
    const corners = [[-w, 0, -d], [w, 0, -d], [w, 0, d], [-w, 0, d], [-w, height, 0], [w, height, 0]];
    const faces = [[3, 2, 5], [3, 5, 4], [1, 0, 4], [1, 4, 5], [0, 3, 4], [2, 1, 5], [0, 1, 2], [0, 2, 3]];
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(faces.flat().flatMap((corner) => corners[corner]), 3));
    return this.add(geometry, color, x, y, z, turn);
  }

  geometry() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    return geometry;
  }

  mesh({ shadow = true, material = lowPolyMaterial } = {}) {
    const mesh = new THREE.Mesh(this.geometry(), material);
    mesh.castShadow = shadow;
    mesh.receiveShadow = shadow;
    return mesh;
  }
}

/** A soft round glow that always faces the camera. */
export function glowSprite(color, size, opacity = 0.8) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const pen = canvas.getContext('2d');
  const fade = pen.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, 'rgba(255,255,255,1)');
  fade.addColorStop(0.35, 'rgba(255,255,255,.45)');
  fade.addColorStop(1, 'rgba(255,255,255,0)');
  pen.fillStyle = fade;
  pen.fillRect(0, 0, 64, 64);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  sprite.scale.setScalar(size);
  return sprite;
}
