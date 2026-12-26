// The chart of the Saltwind Isles: where every island, landmark, address, road, bridge and stamp stone lies.
// x runs east and z runs south, in metres. Everything else in the game is built from this one page.
export const ISLANDS = [
  { id: 'harbour', name: 'Harbour Isle', x: -40, z: 290, rx: 175, rz: 112, base: 7, hills: 7, shore: 26, wobble: 0.13 },
  { id: 'ember', name: 'Ember Isle', x: 20, z: -40, rx: 168, rz: 166, base: 7, hills: 5, shore: 22, wobble: 0.09 },
  { id: 'gull', name: 'Gull Head', x: -170, z: -350, rx: 132, rz: 92, base: 30, hills: 7, shore: 9, wobble: 0.14 },
  { id: 'barley', name: 'Barley Isle', x: 330, z: -150, rx: 126, rz: 136, base: 11, hills: 9, shore: 34, wobble: 0.12 },
  { id: 'hollow', name: 'Hollow Wood', x: -330, z: 0, rx: 126, rz: 136, base: 10, hills: 9, shore: 26, wobble: 0.14 },
  { id: 'kiln', name: 'Kiln Key', x: 240, z: 170, rx: 86, rz: 70, base: 8, hills: 6, shore: 12, wobble: 0.16 },
];

export const VOLCANO = { x: 25, z: -40, radius: 108, height: 122, craterRadius: 17 };

export const LANDMARKS = [
  { id: 'post', name: 'Saltwind Post Office', short: 'Post Office', x: -62, z: 318, facing: 0.5, color: '#f0482e', crown: 27, stop: { x: -52, z: 326 } },
  { id: 'lighthouse', name: 'Gullwatch Lighthouse', short: 'Gullwatch', x: -170, z: -396, facing: 0, color: '#e23b3b', crown: 98, stop: { x: -158, z: -380 }, lookUp: 9 },
  { id: 'windmill', name: 'The Brass Windmill', short: 'Brass Windmill', x: 290, z: -178, facing: -0.68, color: '#d79a24', crown: 62, stop: { x: 285, z: -146 }, lookUp: 9.5 },
  { id: 'arch', name: 'Old Kiln Arch', short: 'Kiln Arch', x: 236, z: 174, facing: 0, color: '#c8603a', crown: 53, stop: { x: 222, z: 170 } },
  { id: 'oak', name: 'The Hollow Oak', short: 'Hollow Oak', x: -350, z: -22, facing: 0, color: '#3f8f3a', crown: 60, stop: { x: -334, z: -14 }, sight: 155, lookUp: 9 },
  { id: 'ember', name: 'Ember Peak', short: 'Ember Peak', x: 25, z: -40, facing: 0, color: '#8d3f58', crown: 16, stop: { x: 46, z: -26 } },
];

/** Smaller addresses that also send and receive post. */
export const HAMLETS = [
  { id: 'farm', name: 'Thistle Farm', short: 'Thistle Farm', x: 384, z: -126, stop: { x: 376, z: -118 } },
  { id: 'baths', name: 'Cinder Baths', short: 'Cinder Baths', x: -84, z: 58, stop: { x: -76, z: 47 } },
  { id: 'heather', name: 'Heather Cottage', short: 'Heather Cottage', x: -216, z: -352, stop: { x: -206, z: -342 } },
  { id: 'shoal', name: 'Shoal House', short: 'Shoal House', x: -150, z: 292, stop: { x: -146, z: 282 } },
  { id: 'camp', name: 'Driftwood Camp', short: 'Driftwood Camp', x: -346, z: 84, stop: { x: -332, z: 80 } },
];

/** Levelled ground under buildings: centre, radius and height. */
export const LEVEL_PADS = [
  { x: -40, z: 335, radius: 52, height: 4.6 }, { x: -168, z: -390, radius: 20, height: 36 },
  { x: 289, z: -166, radius: 27, height: 22 }, { x: -346, z: -20, radius: 22, height: 15 },
  { x: 380, z: -122, radius: 18, height: 13 }, { x: -82, z: 54, radius: 12, height: 6.5 },
  { x: -213, z: -350, radius: 12, height: 31 }, { x: -149, z: 289, radius: 10, height: 6 },
  { x: -340, z: 82, radius: 12, height: 5 }, { x: 236, z: 172, radius: 18, height: 9 },
];

const ringAroundEmber = Array.from({ length: 28 }, (_, index) => {
  const angle = (index / 28) * Math.PI * 2;
  const radius = 121 + Math.sin(angle * 3 + 1) * 5 + Math.sin(angle * 5) * 3.5;
  return [25 + Math.cos(angle) * radius, -40 + Math.sin(angle) * radius];
});

/** kind: road (scooter and foot), path (best on foot), shoal (wade). closed joins the last point to the first. */
export const WAYS = [
  { id: 'Harbour Road', kind: 'road', points: [[-40, 335], [-38, 300], [-32, 262], [-18, 225], [-12, 185], [-6, 148], [8, 112], [25, 82]] },
  { id: 'Ember Ring', kind: 'road', closed: true, points: ringAroundEmber },
  { id: 'Gull Causeway', kind: 'road', points: [[-41, -143], [-62, -190], [-88, -235], [-118, -285], [-152, -325], [-148, -360], [-160, -378]] },
  { id: 'Barley Causeway', kind: 'road', points: [[146, -56], [180, -75], [215, -95], [255, -115], [285, -138], [286, -148]] },
  { id: 'Coast Road', kind: 'road', points: [[-40, 335], [15, 330], [70, 305], [115, 270], [150, 235], [190, 200], [236, 174], [285, 150], [305, 105], [318, 50], [322, 0], [312, -60], [285, -138]] },
  { id: 'Farm Lane', kind: 'road', points: [[312, -60], [352, -84], [374, -114]] },
  { id: 'Hollow Causeway', kind: 'road', points: [[-97, -44], [-140, -60], [-190, -70], [-240, -55], [-290, -30], [-330, -12]] },
  { id: 'Rim Trail', kind: 'path', points: [[60, 77], [92, 24], [98, -36], [78, -92], [28, -110], [-22, -82], [-36, -38], [-16, 2], [22, 10], [46, -22]] },
  { id: 'Cliff Path', kind: 'path', points: [[-148, -360], [-200, -338], [-238, -306]] },
  { id: 'Oak Path', kind: 'path', points: [[-326, -122], [-338, -70], [-334, -14]] },
  { id: 'Goat Path', kind: 'path', points: [[111, 46], [131, 66]] },
  { id: 'Potters Path', kind: 'path', points: [[184, 126], [204, 150], [222, 180]] },
  { id: 'Shoal Walk', kind: 'path', points: [[-40, 335], [-98, 312], [-150, 282], [-190, 256]] },
  { id: 'The Shoal', kind: 'shoal', points: [[-190, 256], [-228, 214], [-262, 170], [-300, 122]] },
  { id: 'Camp Path', kind: 'path', points: [[-300, 122], [-326, 82], [-344, 34], [-330, -12]] },
];

export const SHOAL_LINE = WAYS.find((way) => way.kind === 'shoal').points;
/** Lone rock towers that hold up the long rope bridge. */
export const SEA_STACKS = [{ x: -288, z: -214, radius: 13, height: 24 }];
export const ROPE_BRIDGES = [
  { id: 'Gull Bridge', from: [-238, -306], to: [-283, -222] },
  { id: 'Wood Bridge', from: [-292, -206], to: [-326, -122] },
  { id: 'Goat Bridge', from: [131, 66], to: [184, 126] },
];

export const STAMP_STONES = [
  { id: 'stack', name: 'Stack Top', x: -286, z: -211 }, { id: 'crater', name: 'Crater Heart', x: 27, z: -42 },
  { id: 'eastbeach', name: 'Sunrise Beach', x: 432, z: -178 }, { id: 'kilntip', name: 'Kiln Point', x: 300, z: 192 },
  { id: 'southcliff', name: 'Whale Lookout', x: -138, z: 352 }, { id: 'westwood', name: 'Fern Hollow', x: -424, z: 22 },
  { id: 'galehead', name: 'Gale Edge', x: -92, z: -388 }, { id: 'ashcove', name: 'Ash Cove', x: 98, z: -176 },
  { id: 'sandbar', name: 'Middle Shoal', x: -258, z: 166 }, { id: 'barleytop', name: 'Barley Top', x: 330, z: -240 },
];

/** Columns of rising air for the letter kite. */
export const UPDRAFTS = [
  { x: 25, z: -40, radius: 30, strength: 13 }, { x: -92, z: 262, radius: 22, strength: 10 }, { x: 78, z: 268, radius: 20, strength: 10 }, { x: -112, z: -360, radius: 22, strength: 10 },
  { x: 366, z: -190, radius: 24, strength: 10 }, { x: -392, z: 40, radius: 22, strength: 10 }, { x: 268, z: 190, radius: 18, strength: 10 },
];

export const PLACES = [...LANDMARKS, ...HAMLETS];
export const findPlace = (id) => PLACES.find((place) => place.id === id);
