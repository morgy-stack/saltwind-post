// Finds the way: a graph of roads, paths, bridges and the shoal, and the quickest line through it.
// "road" is the scooter's route; "shortcut" is Wren's own two feet, over bridges, cliffs and sandbars.
import { PLACES, ROPE_BRIDGES } from './islandLayout.js';

const SPEED = {
  road: { road: 14, path: 6, bridge: 0, shoal: 0 },
  shortcut: { road: 8, path: 8, bridge: 8, shoal: 5 },
};
const NAMES = { road: 'Road route', shortcut: 'Foot shortcut' };

export class RoutePlanner {
  constructor(roads) {
    this.nodes = [];
    for (const way of roads.ways) this.addLine(way.samples.filter((_, index) => index % 2 === 0 || index === way.samples.length - 1), way.kind, way.id, way.closed);
    for (const bridge of ROPE_BRIDGES) this.addLine(spacedPoints([bridge.from, bridge.to].map(([x, z]) => ({ x, z })), 6), 'bridge', bridge.id);
    this.joinEnds();
    this.stops = new Map(PLACES.map((place) => [place.id, this.addStop(place.stop)]));
  }

  addNode(point, way, isEnd) {
    this.nodes.push({ x: point.x, z: point.z, y: point.y ?? 0, way, isEnd, links: [] });
    return this.nodes.length - 1;
  }

  link(a, b, kind, way) {
    const from = this.nodes[a], to = this.nodes[b], length = Math.hypot(from.x - to.x, from.z - to.z);
    const climb = kind === 'path' ? Math.abs(from.y - to.y) / Math.max(1, length) : 0;
    from.links.push({ to: b, length, kind, way, climb });
    to.links.push({ to: a, length, kind, way, climb });
  }

  addLine(points, kind, way, closed) {
    const first = this.nodes.length;
    points.forEach((point, index) => {
      const node = this.addNode(point, way, index === 0 || index === points.length - 1);
      if (index) this.link(node - 1, node, kind, way);
    });
    if (closed) this.link(first, this.nodes.length - 1, kind, way);
  }

  joinEnds() {
    this.nodes.forEach((node, index) => {
      if (!node.isEnd) return;
      const nearest = new Map();
      this.nodes.forEach((other, otherIndex) => {
        const away = Math.hypot(node.x - other.x, node.z - other.z);
        if (other.way !== node.way && away < 19 && away < (nearest.get(other.way)?.away ?? Infinity)) nearest.set(other.way, { otherIndex, away });
      });
      for (const { otherIndex } of nearest.values()) this.link(index, otherIndex, 'road', node.way);
    });
  }

  addStop(stop) {
    let best = 0, bestAway = Infinity;
    this.nodes.forEach((node, index) => {
      const away = Math.hypot(node.x - stop.x, node.z - stop.z);
      if (away < bestAway) { bestAway = away; best = index; }
    });
    const index = this.addNode(stop, 'stop', false);
    this.link(best, index, 'path', this.nodes[best].way);
    return index;
  }

  /** Quickest route to a place: { points, length, seconds, via, name } or null when that mode cannot get there. */
  plan(from, placeId, mode) {
    const goal = this.stops.get(placeId), speeds = SPEED[mode], count = this.nodes.length;
    const cost = new Float64Array(count).fill(Infinity), cameFrom = new Int32Array(count).fill(-1), done = new Uint8Array(count);
    const away = this.nodes.map((node) => Math.hypot(node.x - from.x, node.z - from.z));
    const nearest = Math.min(...away);
    away.forEach((distance, index) => { if (distance < nearest + 14) cost[index] = distance / 5; });
    const waiting = new CheapestFirst();
    cost.forEach((start, index) => { if (start < Infinity) waiting.push(index, start); });
    for (;;) {
      const current = waiting.pop();
      if (current < 0) return null;
      if (current === goal) break;
      if (done[current]) continue;
      done[current] = 1;
      for (const link of this.nodes[current].links) {
        const speed = speeds[link.kind];
        if (!speed) continue;
        const total = cost[current] + (link.length / speed) * (1 + link.climb * 2.2);
        if (total < cost[link.to]) { cost[link.to] = total; cameFrom[link.to] = current; waiting.push(link.to, total); }
      }
    }
    return this.describe(from, goal, cameFrom, cost[goal], mode);
  }

  describe(from, goal, cameFrom, seconds, mode) {
    const chain = [];
    for (let index = goal; index >= 0; index = cameFrom[index]) chain.unshift(this.nodes[index]);
    const points = [{ x: from.x, z: from.z }, ...chain], along = new Map();
    let length = 0;
    for (let index = 1; index < points.length; index += 1) {
      const step = Math.hypot(points[index].x - points[index - 1].x, points[index].z - points[index - 1].z);
      length += step;
      if (points[index].way && points[index].way !== 'stop') along.set(points[index].way, (along.get(points[index].way) ?? 0) + step);
    }
    const via = [...along].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([way]) => way).join(' + ');
    return { points, length, seconds, via, mode, name: NAMES[mode] };
  }
}

/** A binary heap of nodes, cheapest on top. */
class CheapestFirst {
  constructor() { this.items = []; }

  push(node, cost) {
    const { items } = this;
    let at = items.push({ node, cost }) - 1;
    for (let above = (at - 1) >> 1; at > 0 && items[above].cost > items[at].cost; above = (at - 1) >> 1) { [items[above], items[at]] = [items[at], items[above]]; at = above; }
  }

  pop() {
    const { items } = this;
    if (!items.length) return -1;
    const { node } = items[0], last = items.pop();
    if (items.length) {
      items[0] = last;
      for (let at = 0; ;) {
        let least = at;
        for (const below of [at * 2 + 1, at * 2 + 2]) if (below < items.length && items[below].cost < items[least].cost) least = below;
        if (least === at) break;
        [items[least], items[at]] = [items[at], items[least]];
        at = least;
      }
    }
    return node;
  }
}

/** Points every few metres along a route, for drawing. */
export function spacedPoints(points, spacing = 3) {
  const spaced = [];
  for (let index = 1; index < points.length; index += 1) {
    const from = points[index - 1], to = points[index], steps = Math.max(1, Math.round(Math.hypot(to.x - from.x, to.z - from.z) / spacing));
    for (let step = 0; step < steps; step += 1) spaced.push({ x: from.x + ((to.x - from.x) * step) / steps, z: from.z + ((to.z - from.z) * step) / steps });
  }
  spaced.push(points[points.length - 1]);
  return spaced;
}
