// The glowing route: a chevron ribbon laid on the ground ahead, and a beacon of light over the address.
import * as THREE from '../vendor/three.module.min.js';
import { INK } from './gameSettings.js';
import { spacedPoints } from './routePlanner.js';

const HALF_WIDTH = 1.65, MAX_POINTS = 420;

const vertexShader = 'attribute vec2 lane; varying vec2 at; varying float far; void main() { at = lane; vec4 view = modelViewMatrix * vec4(position, 1.); far = -view.z; gl_Position = projectionMatrix * view; }';
const fragmentShader = `
uniform float time; uniform vec3 color; varying vec2 at; varying float far;
void main() {
  float edge = abs(at.x);
  float chevron = step(.52, fract((at.y - (1. - edge) * -1.4) * .2 - time * 1.1));
  vec3 glow = mix(color, vec3(1.), chevron * step(edge, .74) * .92);
  glow = mix(glow, vec3(1.), step(.84, edge) * .65);
  float fade = smoothstep(1., 4., at.y) * (1. - smoothstep(380., 900., far) * .5);
  gl_FragColor = vec4(glow * 1.08, .95 * fade);
  #include <colorspace_fragment>
}`;

export class RouteRibbon {
  constructor(physics) {
    this.physics = physics;
    this.group = new THREE.Group();
    this.material = new THREE.ShaderMaterial({ uniforms: { time: { value: 0 }, color: { value: new THREE.Color(INK.route) } }, vertexShader, fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -8 });
    this.ribbon = new THREE.Mesh(new THREE.BufferGeometry(), this.material);
    this.ribbon.frustumCulled = false;
    this.beacon = buildBeacon();
    this.group.add(this.ribbon, this.beacon);
    this.group.visible = false;
  }

  show(route, place) {
    this.group.visible = Boolean(route);
    if (!route) return;
    this.ribbon.geometry.dispose();
    this.ribbon.geometry = this.layRibbon(spacedPoints(smoothCorners(route.points), 2.4).slice(0, MAX_POINTS));
    this.beacon.position.set(place.stop.x, this.physics.surfaceAt(place.stop.x, place.stop.z), place.stop.z);
  }

  layRibbon(points) {
    const positions = [], lanes = [], indices = [];
    let along = 0;
    points.forEach((point, index) => {
      const before = points[Math.max(0, index - 1)], after = points[Math.min(points.length - 1, index + 1)];
      const dx = after.x - before.x, dz = after.z - before.z, reach = Math.hypot(dx, dz) || 1;
      if (index) along += Math.hypot(point.x - before.x, point.z - before.z);
      for (const side of [-1, 1]) {
        const x = point.x - (dz / reach) * HALF_WIDTH * side, z = point.z + (dx / reach) * HALF_WIDTH * side;
        positions.push(x, Math.max(0.12, this.physics.surfaceAt(x, z)) + 0.2, z);
        lanes.push(side, along);
      }
      if (index) indices.push(index * 2 - 2, index * 2 - 1, index * 2, index * 2 - 1, index * 2 + 1, index * 2);
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('lane', new THREE.Float32BufferAttribute(lanes, 2));
    geometry.setIndex(indices);
    return geometry;
  }

  update(time) {
    this.material.uniforms.time.value = time;
    this.beacon.scale.x = this.beacon.scale.z = 1 + Math.sin(time * 3) * 0.08;
  }
}

function smoothCorners(points) {
  return points.map((point, index) => {
    if (index < 1 || index > points.length - 2) return point;
    const before = points[index - 1], after = points[index + 1];
    return { x: (before.x + point.x * 2 + after.x) / 4, z: (before.z + point.z * 2 + after.z) / 4 };
  });
}

function buildBeacon() {
  const beacon = new THREE.Group();
  const glow = (opacity) => new THREE.MeshBasicMaterial({ color: INK.route, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 150, 12, 1, true), glow(0.3));
  shaft.position.y = 75;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.22, 6, 28), glow(0.9));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.4;
  beacon.add(shaft, ring);
  return beacon;
}
