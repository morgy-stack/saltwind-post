// Assembles the Saltwind Isles: land, roads, sea, sky, landmarks, towns, plants, people and vehicles in one scene.
import * as THREE from '../vendor/three.module.min.js';
import { GroundPhysics } from './groundPhysics.js';
import { buildSettlements } from './harbourTown.js';
import { buildAllLandmarks } from './landmarks.js';
import { IslandTraffic } from './islandTraffic.js';
import { LetterKite } from './letterKite.js';
import { NpcVillagers } from './npcVillagers.js';
import { PlayerCharacter } from './playerCharacter.js';
import { RoadNetwork } from './roadNetwork.js';
import { RopeBridges } from './ropeBridges.js';
import { SailBoat } from './sailBoat.js';
import { ScooterVehicle } from './scooterVehicle.js';
import { SkyAndLight } from './skyAndLight.js';
import { StampStones } from './stampStones.js';
import { DustTrail } from './dustTrail.js';
import { Updrafts } from './updrafts.js';
import { plantVegetation, windTime } from './vegetation.js';
import { WaterSurface } from './waterSurface.js';
import { Wildlife } from './wildlife.js';
import { WorldTerrain } from './worldTerrain.js';

export class OpenWorld {
  constructor() {
    this.scene = new THREE.Scene();
    this.roads = new RoadNetwork();
    this.terrain = new WorldTerrain(this.roads);
    this.physics = new GroundPhysics(this.terrain, this.roads);
    const ground = (x, z) => this.physics.landHeight(x, z);
    this.ground = ground;
    this.physics.bridges = this.bridges = new RopeBridges(ground);
    this.sky = new SkyAndLight(this.scene);
    this.water = new WaterSurface(this.terrain.buildDepthTexture());
    this.landmarks = buildAllLandmarks(ground);
    const towns = this.towns = buildSettlements(ground), plants = plantVegetation(this.terrain, this.roads);
    this.villagers = new NpcVillagers(ground);
    this.wildlife = new Wildlife(ground);
    this.stones = new StampStones(ground);
    this.dust = new DustTrail();
    this.player = new PlayerCharacter(this.physics);
    this.scooter = new ScooterVehicle(this.physics);
    this.boat = new SailBoat(this.physics);
    this.updrafts = new Updrafts(ground);
    this.kite = new LetterKite(this.physics, this.updrafts);
    this.traffic = new IslandTraffic(this.roads);
    for (const built of [...this.landmarks, towns, plants]) this.physics.addObstacles(built.obstacles);
    this.scene.add(this.terrain.buildMesh(), this.roads.buildRibbons(ground), this.water.mesh, this.bridges.buildMeshes(), ...this.landmarks.map((landmark) => landmark.group),
      towns.group, plants.group, this.villagers.group, this.wildlife.group, this.stones.group, this.dust.mesh, this.player.mesh, this.scooter.mesh, this.boat.mesh, this.kite.mesh, this.updrafts.mesh, this.traffic.group);
  }

  /** Everything that moves by itself: wind, waves, sails, gulls, islanders and the light. */
  updateAmbience(dt, time, focus, cameraPosition, discovery) {
    windTime.value = time;
    this.sky.follow(focus, cameraPosition, time);
    this.water.update(time, this.sky);
    for (const landmark of this.landmarks) landmark.animate?.(time, this.sky.dusk);
    this.villagers.update(dt, time, focus);
    this.wildlife.update(time);
    this.traffic.update(time);
    this.updrafts.update(time);
    this.towns.lightLamps(this.sky.dusk);
    this.stones.update(time, discovery);
    this.dust.update(dt);
  }
}
