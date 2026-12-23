
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

// ATUGONZA CRAFT 3D - MOB SYSTEM

export const MOB_TYPES = {
  cow: {
    name: "Cow",
    color: 0x8b5a2b,
    health: 10,
    speed: 0.5,
    friendly: true
  },

  sheep: {
    name: "Sheep",
    color: 0xe5e5e5,
    health: 8,
    speed: 0.6,
    friendly: true
  },

  pig: {
    name: "Pig",
    color: 0xf29baf,
    health: 8,
    speed: 0.7,
    friendly: true
  },

  chicken: {
    name: "Chicken",
    color: 0xffffff,
    health: 4,
    speed: 1,
    friendly: true
  },

  zombie: {
    name: "Zombie",
    color: 0x348b48,
    health: 20,
    speed: 0.8,
    friendly: false
  },

  skeleton: {
    name: "Skeleton",
    color: 0xd8d8d8,
    health: 16,
    speed: 1,
    friendly: false
  }
};

export class MobWorld {
  constructor(scene) {
    this.scene = scene;
    this.mobs = [];
    this.materials = {};

    for (const [type, data] of Object.entries(MOB_TYPES)) {
      this.materials[type] = new THREE.MeshLambertMaterial({
        color: data.color
      });
    }

    this.bodyGeometry = new THREE.BoxGeometry(0.8, 0.8, 1.2);
    this.headGeometry = new THREE.BoxGeometry(0.65, 0.65, 0.65);
    this.legGeometry = new THREE.BoxGeometry(0.22, 0.55, 0.22);
  }

  createMob(type, x, y, z) {
    const data = MOB_TYPES[type];

    if (!data) {
      console.warn("Unknown mob:", type);
      return null;
    }

    const group = new THREE.Group();

    const body = new THREE.Mesh(
      this.bodyGeometry,
      this.materials[type]
    );

    body.position.y = 0.9;
    group.add(body);

    const head = new THREE.Mesh(
      this.headGeometry,
      this.materials[type]
    );

    head.position.set(0, 1.45, -0.55);
    group.add(head);

    const legs = [];

    for (let i = 0; i < 4; i++) {
      const leg = new THREE.Mesh(
        this.legGeometry,
        this.materials[type]
      );

      leg.position.set(
        i < 2 ? -0.25 : 0.25,
        0.28,
        i % 2 === 0 ? -0.35 : 0.35
      );

      group.add(leg);
      legs.push(leg);
    }

    group.position.set(x, y, z);
    group.traverse(object => {
      if (object.isMesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });

    this.scene.add(group);

    const mob = {
      type,
      group,
      health: data.health,
      speed: data.speed,
      friendly: data.friendly,
      legs,
      direction: Math.random() * Math.PI * 2,
      changeDirectionTimer: Math.random() * 3 + 1,
      animationTime: 0,
      alive: true
    };

    this.mobs.push(mob);

    return mob;
  }

  spawnRandomMob(x, y, z) {
    const types = ["cow", "sheep", "pig", "chicken"];
    const type = types[Math.floor(Math.random() * types.length)];

    return this.createMob(type, x, y, z);
  }

  spawnHostileMob(x, y, z) {
    const types = ["zombie", "skeleton"];
    const type = types[Math.floor(Math.random() * types.length)];

    return this.createMob(type, x, y, z);
  }

  update(delta, playerPosition = null) {
    for (const mob of this.mobs) {
      if (!mob.alive) continue;

      mob.animationTime += delta;
      mob.changeDirectionTimer -= delta;

      if (mob.changeDirectionTimer <= 0) {
        mob.direction += (Math.random() - 0.5) * 2;
        mob.changeDirectionTimer = Math.random() * 3 + 1;
      }

      // Friendly animals wander around.
      if (mob.friendly) {
        mob.group.position.x +=
          Math.sin(mob.direction) * mob.speed * delta;

        mob.group.position.z +=
          Math.cos(mob.direction) * mob.speed * delta;
      }

      // Hostile creatures slowly approach the player.
      else if (playerPosition) {
        const dx = playerPosition.x - mob.group.position.x;
        const dz = playerPosition.z - mob.group.position.z;
        const distance = Math.hypot(dx, dz);

        if (distance > 1.5) {
          mob.group.position.x +=
            (dx / distance) * mob.speed * delta;

          mob.group.position.z +=
            (dz / distance) * mob.speed * delta;
        }

        mob.group.rotation.y = Math.atan2(dx, dz);
      }

      // Simple walking animation.
      mob.legs.forEach((leg, index) => {
        leg.rotation.x =
          Math.sin(mob.animationTime * 7 + index * Math.PI) * 0.35;
      });

      if (mob.friendly) {
        mob.group.rotation.y = mob.direction;
      }
    }
  }

  damageMob(mob, damage = 1) {
    if (!mob || !mob.alive || damage <= 0) return false;

    mob.health -= damage;

    if (mob.health <= 0) {
      this.removeMob(mob);
      return true;
    }

    return false;
  }

  removeMob(mob) {
    if (!mob) return;

    mob.alive = false;
    this.scene.remove(mob.group);

    this.mobs = this.mobs.filter(item => item !== mob);
  }

  clearMobs() {
    for (const mob of this.mobs) {
      this.scene.remove(mob.group);
    }

    this.mobs = [];
  }

  getMobCount() {
    return this.mobs.length;
  }
}
