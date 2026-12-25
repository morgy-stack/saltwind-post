// The day: a painted sky dome, sun and moonlight, drifting clouds, and fog that matches the horizon.
import * as THREE from '../vendor/three.module.min.js';
import { makeRandom, smoothstep } from './noiseField.js';

/** Sky recipes by hour: zenith, middle, horizon, sunlight, light strength. */
const HOURS = [
  { hour: 0, top: '#14264f', middle: '#2b4a80', horizon: '#5273a0', light: '#a9c4ff', strength: 0.9 },
  { hour: 5, top: '#24407a', middle: '#7d7fb0', horizon: '#f0a78e', light: '#ffc9a3', strength: 1.1 },
  { hour: 7.5, top: '#3f8ed6', middle: '#98cfee', horizon: '#ffe3bd', light: '#ffe2b0', strength: 2.7 },
  { hour: 12, top: '#2a86da', middle: '#79c4f0', horizon: '#d9f1f7', light: '#fff4dc', strength: 3.1 },
  { hour: 16, top: '#2c84d2', middle: '#8accea', horizon: '#ffe9c4', light: '#ffe5ae', strength: 3.2 },
  { hour: 18, top: '#3b67b8', middle: '#e89a8c', horizon: '#ffc27d', light: '#ffb367', strength: 2.7 },
  { hour: 19.8, top: '#24397a', middle: '#8a5c96', horizon: '#ff9a74', light: '#ff9a72', strength: 1.3 },
  { hour: 21.5, top: '#14264f', middle: '#2b4a80', horizon: '#5273a0', light: '#a9c4ff', strength: 0.9 },
  { hour: 24, top: '#14264f', middle: '#2b4a80', horizon: '#5273a0', light: '#a9c4ff', strength: 0.9 },
];

const skyVertex = 'varying vec3 look; void main() { look = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const skyFragment = `
uniform vec3 top, middle, horizon, sunDirection, sunColor; uniform float night; varying vec3 look;
float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9, 78.2, 37.7))) * 43758.5); }
void main() {
  vec3 ray = normalize(look);
  float up = max(ray.y, 0.);
  vec3 color = mix(horizon, middle, smoothstep(0., .2, up));
  color = mix(color, top, smoothstep(.14, .68, up));
  float sun = max(dot(ray, sunDirection), 0.);
  color += sunColor * (pow(sun, 7.) * .13 + pow(sun, 60.) * .25);
  color = mix(color, vec3(1., .97, .82), smoothstep(.9986, .9991, sun) * (1. - night * .3));
  color += step(.9975, hash(floor(ray * 170.))) * night * smoothstep(.06, .3, up) * .8;
  gl_FragColor = vec4(color, 1.);
  #include <colorspace_fragment>
}`;

export class SkyAndLight {
  constructor(scene) {
    this.scene = scene;
    this.hour = 15.4;
    this.daylight = 1;
    this.dusk = 0;
    this.sunDirection = new THREE.Vector3();
    this.horizon = new THREE.Color();
    this.uniforms = { top: { value: new THREE.Color() }, middle: { value: new THREE.Color() }, horizon: { value: this.horizon }, sunDirection: { value: this.sunDirection }, sunColor: { value: new THREE.Color() }, night: { value: 0 } };
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(4600, 32, 20), new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: skyVertex, fragmentShader: skyFragment, side: THREE.BackSide, depthWrite: false }));
    this.sun = new THREE.DirectionalLight('#ffffff', 3);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow.camera, { left: -85, right: 85, top: 85, bottom: -85, near: 10, far: 520 });
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.5;
    this.fill = new THREE.HemisphereLight('#cfeaff', '#d8b98a', 1.5);
    scene.fog = new THREE.Fog('#ffffff', 260, 2100);
    this.clouds = buildClouds();
    scene.add(this.dome, this.sun, this.sun.target, this.fill, this.clouds);
    this.setHour(this.hour);
  }

  setHour(hour) {
    this.hour = ((hour % 24) + 24) % 24;
    const after = HOURS.findIndex((stop) => stop.hour > this.hour), from = HOURS[after - 1], to = HOURS[after];
    const t = (this.hour - from.hour) / (to.hour - from.hour);
    const blend = (key, target) => target.set(from[key]).lerp(toneB.set(to[key]), t);
    blend('top', this.uniforms.top.value);
    blend('middle', this.uniforms.middle.value);
    blend('horizon', this.horizon);
    blend('light', this.sun.color);
    this.uniforms.sunColor.value.copy(this.sun.color);
    this.sun.intensity = from.strength + (to.strength - from.strength) * t;
    // Sunrise in the east, high in the south at noon, sunset in the west; by night the moon takes the same road.
    const isDay = this.hour > 5.5 && this.hour < 20.2;
    const arc = isDay ? (this.hour - 5.5) / 14.7 : ((this.hour + 24 - 20.2) % 24) / 9.3;
    const swing = arc * Math.PI, lift = Math.max(0.1, Math.sin(swing) * 0.95);
    this.sunDirection.set(Math.cos(swing), lift, 0.34).normalize();
    this.daylight = Math.min(1, smoothstep(4.6, 7, this.hour), 1 - smoothstep(18.6, 21, this.hour)) * 0.75 + 0.25;
    this.dusk = Math.max(smoothstep(17, 19, this.hour), 1 - smoothstep(5, 7, this.hour));
    this.uniforms.night.value = Math.max(smoothstep(19.3, 21.5, this.hour), 1 - smoothstep(4, 6, this.hour));
    this.fill.intensity = 1.05 + this.daylight * 1.35;
    this.fill.color.copy(this.uniforms.middle.value).lerp(toneB.set('#ffffff'), 0.45);
    this.scene.fog.color.copy(this.horizon);
  }

  /** Keep the shadow window and the dome around whoever we are watching. */
  follow(focus, cameraPosition, time) {
    const snap = 170 / 2048 * 8;
    const x = Math.round(focus.x / snap) * snap, z = Math.round(focus.z / snap) * snap;
    this.sun.target.position.set(x, focus.y, z);
    this.sun.position.copy(this.sunDirection).multiplyScalar(260).add(this.sun.target.position);
    this.dome.position.copy(cameraPosition);
    this.clouds.rotation.y = time * 0.0016;
  }
}

const toneB = new THREE.Color();

function buildClouds() {
  const random = makeRandom(5), group = new THREE.Group();
  const material = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#c9d8e6', emissiveIntensity: 0.42, flatShading: true, fog: false });
  const puff = new THREE.IcosahedronGeometry(1, 2), placer = new THREE.Object3D(), puffs = [];
  for (let cloud = 0; cloud < 30; cloud += 1) {
    const angle = (cloud / 30) * Math.PI * 2 + random() * 0.15, away = 1300 + random() * 1100, height = 230 + random() * 420, size = 38 + random() * 46;
    for (let lump = 0; lump < 6; lump += 1) {
      const side = (lump - 2.5) * size * 0.72;
      placer.position.set(Math.cos(angle) * away - Math.sin(angle) * side, height + random() * size * 0.3 - Math.abs(lump - 2.5) * size * 0.12, Math.sin(angle) * away + Math.cos(angle) * side);
      placer.scale.set(size * (1.15 - Math.abs(lump - 2.5) * 0.2), size * (0.7 - Math.abs(lump - 2.5) * 0.13), size * 0.8);
      placer.rotation.y = random() * 6;
      placer.updateMatrix();
      puffs.push(placer.matrix.clone());
    }
  }
  const batch = new THREE.InstancedMesh(puff, material, puffs.length);
  puffs.forEach((matrix, index) => batch.setMatrixAt(index, matrix));
  batch.frustumCulled = false;
  group.add(batch);
  return group;
}
