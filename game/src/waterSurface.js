// The sea: one shader plane, turquoise over the shallows, with drifting foam at every shore and sun glitter.
import * as THREE from '../vendor/three.module.min.js';
import { WORLD_HALF } from './gameSettings.js';

const vertexShader = `
varying vec3 seaPoint;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.);
  seaPoint = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

const fragmentShader = `
uniform sampler2D depthMap; uniform float time; uniform vec3 sunDirection, sunColor, fogTint, deepColor, shallowColor; uniform float fogNear, fogFar, brightness;
varying vec3 seaPoint;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
void main() {
  vec2 p = seaPoint.xz;
  vec2 uv = (p + ${WORLD_HALF.toFixed(1)}) / ${(WORLD_HALF * 2).toFixed(1)};
  float inside = step(0., uv.x) * step(uv.x, 1.) * step(0., uv.y) * step(uv.y, 1.);
  float depth = mix(13., 13. - texture2D(depthMap, uv).r * 16., inside);
  float swell = noise(p * .05 + time * .12), chop = noise(p * .19 - time * .22);
  float far = distance(cameraPosition, seaPoint);
  vec3 color = mix(shallowColor, deepColor, smoothstep(.2, 9.5, depth + (swell - .5) * 2.4));
  color += (step(.5, swell) * .022 + step(.62, chop) * .03) * (1. - smoothstep(150., 600., far));
  // Foam: a solid lip at the waterline, then rings that roll in toward the beach.
  float ragged = (noise(p * .33 + time * .15) - .5) * 1.1;
  float ring = sin((depth + ragged) * 3.1 + time * 1.15);
  float foam = smoothstep(.55, .2, depth + ragged * .5) + smoothstep(.72, .9, ring) * smoothstep(3.6, .6, depth) * .75;
  float caps = smoothstep(.8, .86, noise(vec2(p.x * .035 + time * .1, p.y * .16))) * smoothstep(.55, .7, chop) * .75 * (1. - smoothstep(250., 700., far));
  color = mix(color, vec3(1., .985, .93) * brightness, clamp(foam + caps, 0., 1.));
  vec3 view = normalize(cameraPosition - seaPoint);
  vec3 normal = normalize(vec3((noise(p * .32 + time * .5) - .5) * .5, 1., (noise(p * .32 - time * .4 + 40.) - .5) * .5));
  color = mix(color, fogTint, pow(1. - max(dot(view, normal), 0.), 4.) * .42);
  color += sunColor * pow(max(dot(normalize(view + sunDirection), normal), 0.), 240.) * 1.2;
  color = mix(color, fogTint, smoothstep(fogNear, fogFar, far));
  gl_FragColor = vec4(color, 1.);
  #include <colorspace_fragment>
}`;

export class WaterSurface {
  constructor(depthTexture) {
    this.uniforms = {
      depthMap: { value: depthTexture }, time: { value: 0 }, sunDirection: { value: new THREE.Vector3(0, 1, 0) }, sunColor: { value: new THREE.Color() }, fogTint: { value: new THREE.Color() },
      deepColor: { value: new THREE.Color('#1279b5') }, shallowColor: { value: new THREE.Color('#4fdccb') }, fogNear: { value: 300 }, fogFar: { value: 2400 }, brightness: { value: 1 },
    };
    this.mesh = new THREE.Mesh(new THREE.CircleGeometry(5200, 48), new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader, fragmentShader }));
    this.mesh.rotation.x = -Math.PI / 2;
  }

  /** Copy the sky's light so the sea belongs to the same hour. */
  update(time, sky) {
    const u = this.uniforms;
    u.time.value = time;
    u.sunDirection.value.copy(sky.sunDirection);
    u.sunColor.value.copy(sky.sun.color).multiplyScalar(sky.daylight);
    u.fogTint.value.copy(sky.horizon);
    u.brightness.value = 0.35 + sky.daylight * 0.65;
    u.deepColor.value.set('#1279b5').multiplyScalar(0.28 + sky.daylight * 0.72);
    u.shallowColor.value.set('#4fdccb').multiplyScalar(0.28 + sky.daylight * 0.72);
  }
}
