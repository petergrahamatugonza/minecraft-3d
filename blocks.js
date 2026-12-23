
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

// ATUGONZA CRAFT 3D - BLOCK SYSTEM

export const BLOCK_TYPES = {
  grass: {
    name: "Grass",
    color: 0x55a630,
    solid: true
  },

  dirt: {
    name: "Dirt",
    color: 0x79502b,
    solid: true
  },

  stone: {
    name: "Stone",
    color: 0x858585,
    solid: true
  },

  wood: {
    name: "Wood",
    color: 0x80502b,
    solid: true
  },

  leaves: {
    name: "Leaves",
    color: 0x287a32,
    solid: true
  },

  sand: {
    name: "Sand",
    color: 0xe5d18a,
    solid: true
  },

  coal: {
    name: "Coal Ore",
    color: 0x333333,
    solid: true
  },

  iron: {
    name: "Iron Ore",
    color: 0xb5a18c,
    solid: true
  },

  gold: {
    name: "Gold Ore",
    color: 0xffd700,
    solid: true
  },

  diamond: {
    name: "Diamond Ore",
    color: 0x20d9d0,
    solid: true
  },

  bedrock: {
    name: "Bedrock",
    color: 0x292929,
    solid: true,
    unbreakable: true
  }
};

export class BlockWorld {
  constructor(scene) {
    this.scene = scene;
    this.blocks = new Map();

    this.geometry = new THREE.BoxGeometry(1, 1, 1);
    this.materials = {};

    for (const [type, data] of Object.entries(BLOCK_TYPES)) {
      this.materials[type] = new THREE.MeshLambertMaterial({
        color: data.color
      });
    }
  }

  getKey(x, y, z) {
    return `${x},${y},${z}`;
  }

  getBlock(x, y, z) {
    return this.blocks.get(this.getKey(x, y, z));
  }

  addBlock(x, y, z, type = "grass") {
    if (!BLOCK_TYPES[type]) {
      console.warn("Unknown block type:", type);
      return null;
    }

    const key = this.getKey(x, y, z);

    if (this.blocks.has(key)) {
      return null;
    }

    const mesh = new THREE.Mesh(
      this.geometry,
      this.materials[type]
    );

    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    mesh.userData.blockType = type;
    mesh.userData.blockPosition = { x, y, z };

    this.scene.add(mesh);
    this.blocks.set(key, mesh);

    return mesh;
  }

  removeBlock(x, y, z) {
    const key = this.getKey(x, y, z);
    const block = this.blocks.get(key);

    if (!block) return null;

    const type = block.userData.blockType;

    if (BLOCK_TYPES[type].unbreakable) {
      return null;
    }

    this.scene.remove(block);
    this.blocks.delete(key);

    return type;
  }

  placeBlock(x, y, z, type) {
    return this.addBlock(x, y, z, type);
  }

  mineBlock(x, y, z) {
    return this.removeBlock(x, y, z);
  }

  generateFlatWorld(size = 20) {
    for (let x = -size; x <= size; x++) {
      for (let z = -size; z <= size; z++) {
        this.addBlock(x, 0, z, "grass");
        this.addBlock(x, -1, z, "dirt");
        this.addBlock(x, -2, z, "stone");
      }
    }
  }

  clearWorld() {
    for (const block of this.blocks.values()) {
      this.scene.remove(block);
    }

    this.blocks.clear();
  }

  getBlockCount() {
    return this.blocks.size;
  }
}
