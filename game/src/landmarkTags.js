// Name tags that float over distant landmarks, so the horizon itself tells you where you could go.
import * as THREE from '../vendor/three.module.min.js';
import { LANDMARKS } from './islandLayout.js';
import { formatDistance } from './hud.js';

const NEAR = 75;

export class LandmarkTags {
  constructor(root, ground) {
    this.tags = LANDMARKS.map((place) => {
      const tag = document.createElement('div');
      tag.innerHTML = `<b>${place.short}</b><span></span>`;
      root.append(tag);
      return { place, tag, distance: tag.querySelector('span'), crown: new THREE.Vector3(place.x, Math.max(0, ground(place.x, place.z)) + place.crown, place.z) };
    });
    this.point = new THREE.Vector3();
  }

  /** Pin every tag above its landmark; unfound ones keep their name to themselves. */
  update(camera, position, discovery, goalId, zoom) {
    camera.updateMatrixWorld(); // The camera has moved since the last frame was drawn.
    for (const { place, tag, distance, crown } of this.tags) {
      const away = Math.hypot(place.x - position.x, place.z - position.z);
      this.point.copy(crown).project(camera);
      const isAhead = this.point.z < 1 && Math.abs(this.point.x) < 0.97 && Math.abs(this.point.y) < 0.98;
      tag.hidden = !isAhead || away < NEAR;
      if (tag.hidden) continue;
      tag.style.left = `${((this.point.x + 1) / 2) * (innerWidth / zoom)}px`;
      tag.style.top = `${((1 - this.point.y) / 2) * (innerHeight / zoom)}px`;
      tag.className = place.id === goalId ? 'goal' : '';
      tag.firstChild.textContent = discovery.isFound(place.id) || place.id === goalId ? place.short : 'Unknown';
      distance.textContent = formatDistance(away);
    }
  }
}
