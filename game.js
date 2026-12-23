
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

/* =================================
   ATUGONZA CRAFT 3D
   Main 3D Game Engine
================================= */

const container = document.getElementById("gameContainer");

let scene, camera, renderer, clock;
let started = false;
let gameMode = "survival";
let paused = false;

let yaw = 0;
let pitch = 0;
let velocityY = 0;
let onGround = false;

let worldBlocks = [];
let blockMap = new Map();
let selectedBlock = "grass";

let dayTime = 0;
let dayNumber = 1;
let hunger = 100;
let health = 100;

const worldSize = 32;
const raycaster = new THREE.Raycaster();
const center = new THREE.Vector2(0, 0);

const keys = {};
const touchMove = {
  forward: false,
  backward: false,
  left: false,
  right: false
};

const blockTypes = {
  grass: 0x63a83c,
  dirt: 0x79502e,
  stone: 0x858585,
  wood: 0x946033,
  leaves: 0x277d35,
  gold: 0xd9ad27,
  diamond: 0x36d9db,
  brick: 0x994b36,
  flower: 0xff73a8
};

const blockNames = Object.keys(blockTypes);

const material = {};
for (const name in blockTypes) {
  material[name] = new THREE.MeshLambertMaterial({
    color: blockTypes[name]
  });
}

const cubeGeometry = new THREE.BoxGeometry(1, 1, 1);

const blockEmojis = {
  grass: "🟩",
  dirt: "🟫",
  stone: "🪨",
  wood: "🪵",
  leaves: "🍃",
  gold: "🪙",
  diamond: "💎",
  brick: "🧱",
  flower: "🌸"
};

let inventory = {
  grass: 20,
  dirt: 20,
  stone: 10,
  wood: 10,
  leaves: 10,
  gold: 0,
  diamond: 0,
  brick: 0,
  flower: 0
};

/* =================================
   WORLD INITIALIZATION
================================= */

function createWorld() {

  scene = new THREE.Scene();

  scene.background = new THREE.Color(0x83c9ed);

  scene.fog = new THREE.Fog(
    0x83c9ed,
    18,
    65
  );

  camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    150
  );

  renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance"
  });

  renderer.setSize(
    window.innerWidth,
    window.innerHeight
  );

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 1.5)
  );

  renderer.shadowMap.enabled = false;

  container.innerHTML = "";
  container.appendChild(renderer.domElement);

  clock = new THREE.Clock();

  const ambient = new THREE.AmbientLight(
    0xffffff,
    1.1
  );

  scene.add(ambient);

  const sunlight = new THREE.DirectionalLight(
    0xffffff,
    1.5
  );

  sunlight.position.set(30, 50, 20);
  scene.add(sunlight);

  createTerrain();
  createTrees();
  createMountains();
  createClouds();

  camera.position.set(0, getHeight(0, 0) + 2, 8);

  yaw = Math.PI;
  pitch = 0;

  updateCameraRotation();

  window.addEventListener("resize", resizeGame);

  animate();
}

/* =================================
   BLOCK SYSTEM
================================= */

function blockKey(x, y, z) {
  return `${x},${y},${z}`;
}

function addBlock(x, y, z, type) {

  x = Math.round(x);
  y = Math.round(y);
  z = Math.round(z);

  const key = blockKey(x, y, z);

  if (blockMap.has(key)) return null;

  const mesh = new THREE.Mesh(
    cubeGeometry,
    material[type] || material.grass
  );

  mesh.position.set(x, y, z);

  mesh.userData = {
    x, y, z, type
  };

  scene.add(mesh);

  worldBlocks.push(mesh);
  blockMap.set(key, mesh);

  return mesh;
}

function removeBlock(mesh) {

  if (!mesh) return;

  const { x, y, z } = mesh.userData;

  scene.remove(mesh);

  blockMap.delete(blockKey(x, y, z));

  const index = worldBlocks.indexOf(mesh);

  if (index !== -1) {
    worldBlocks.splice(index, 1);
  }
}

function getBlock(x, y, z) {
  return blockMap.get(
    blockKey(
      Math.round(x),
      Math.round(y),
      Math.round(z)
    )
  );
}

/* =================================
   TERRAIN GENERATION
================================= */

function getHeight(x, z) {

  const hills =
    Math.sin(x * 0.19) * 1.2 +
    Math.cos(z * 0.17) * 1.1 +
    Math.sin((x + z) * 0.12) * 0.8;

  return Math.max(1, Math.floor(2 + hills));
}

function createTerrain() {

  for (let x = -worldSize / 2; x < worldSize / 2; x++) {

    for (let z = -worldSize / 2; z < worldSize / 2; z++) {

      const height = getHeight(x, z);

      for (let y = 0; y <= height; y++) {

        let type = "stone";

        if (y === height) {
          type = "grass";
        } else if (y >= height - 2) {
          type = "dirt";
        }

        addBlock(x, y, z, type);
      }
    }
  }
}

/* =================================
   TREE GENERATION
================================= */

function createTree(x, z) {

  const ground = getHeight(x, z);

  const trunkHeight = 3 + Math.floor(Math.random() * 3);

  for (let y = 1; y <= trunkHeight; y++) {
    addBlock(x, ground + y, z, "wood");
  }

  const top = ground + trunkHeight;

  for (let lx = -2; lx <= 2; lx++) {

    for (let lz = -2; lz <= 2; lz++) {

      for (let ly = -1; ly <= 2; ly++) {

        const distance =
          Math.abs(lx) +
          Math.abs(lz) +
          Math.abs(ly);

        if (distance <= 4 && Math.random() > 0.08) {
          addBlock(
            x + lx,
            top + ly,
            z + lz,
            "leaves"
          );
        }
      }
    }
  }
}

function createTrees() {

  for (let i = 0; i < 45; i++) {

    const x = Math.floor(Math.random() * 27) - 13;
    const z = Math.floor(Math.random() * 27) - 13;

    if (Math.abs(x) < 3 && Math.abs(z) < 3) continue;

    createTree(x, z);
  }
}

/* =================================
   MOUNTAINS
================================= */

function createMountains() {

  for (let i = 0; i < 12; i++) {

    const x = Math.floor(Math.random() * 50) - 25;
    const z = -20 - Math.random() * 20;

    const height = 5 + Math.random() * 8;
    const radius = 3 + Math.random() * 3;

    const mountain = new THREE.Mesh(
      new THREE.ConeGeometry(radius, height, 5),
      new THREE.MeshLambertMaterial({
        color: 0x777e78
      })
    );

    mountain.position.set(
      x,
      height / 2,
      z
    );

    scene.add(mountain);
  }
}

/* =================================
   CLOUDS
================================= */

function createClouds() {

  const cloudMaterial = new THREE.MeshLambertMaterial({
    color: 0xffffff
  });

  for (let i = 0; i < 12; i++) {

    const cloud = new THREE.Group();

    for (let j = 0; j < 4; j++) {

      const part = new THREE.Mesh(
        new THREE.BoxGeometry(3, 1, 2),
        cloudMaterial
      );

      part.position.set(
        j * 1.5,
        Math.random(),
        0
      );

      cloud.add(part);
    }

    cloud.position.set(
      Math.random() * 80 - 40,
      14 + Math.random() * 8,
      -Math.random() * 60
    );

    scene.add(cloud);
  }
}

/* =================================
   PLAYER CAMERA
================================= */

function updateCameraRotation() {

  camera.rotation.order = "YXZ";

  camera.rotation.y = yaw;
  camera.rotation.x = pitch;
}

function rotateCamera(dx, dy) {

  yaw -= dx * 0.004;
  pitch -= dy * 0.004;

  pitch = Math.max(
    -Math.PI / 2 + 0.05,
    Math.min(Math.PI / 2 - 0.05, pitch)
  );

  updateCameraRotation();
}

/* =================================
   PLAYER MOVEMENT
================================= */

function movePlayer(delta) {

  if (!started || paused) return;

  const speed = gameMode === "creative" ? 9 : 5;

  let forward = 0;
  let sideways = 0;

  if (keys.KeyW || keys.ArrowUp || touchMove.forward) forward++;
  if (keys.KeyS || keys.ArrowDown || touchMove.backward) forward--;

  if (keys.KeyA || keys.ArrowLeft || touchMove.left) sideways--;
  if (keys.KeyD || keys.ArrowRight || touchMove.right) sideways++;

  const direction = new THREE.Vector3();

  camera.getWorldDirection(direction);
  direction.y = 0;
  direction.normalize();

  const right = new THREE.Vector3(
    -direction.z,
    0,
    direction.x
  );

  const movement = new THREE.Vector3();

  movement.addScaledVector(direction, forward);
  movement.addScaledVector(right, sideways);

  if (movement.length() > 0) {
    movement.normalize();

    camera.position.x += movement.x * speed * delta;
    camera.position.z += movement.z * speed * delta;
  }

  if (gameMode === "creative") {

    if (keys.Space) {
      camera.position.y += speed * delta;
    }

    if (keys.ShiftLeft) {
      camera.position.y -= speed * delta;
    }

    return;
  }

  velocityY -= 18 * delta;

  camera.position.y += velocityY * delta;

  const groundY =
    getHeight(
      Math.round(camera.position.x),
      Math.round(camera.position.z)
    ) + 2;

  if (camera.position.y <= groundY) {
    camera.position.y = groundY;
    velocityY = 0;
    onGround = true;
  } else {
    onGround = false;
  }
}

function jump() {

  if (!started || paused) return;

  if (gameMode === "creative") {
    camera.position.y += 1.5;
    return;
  }

  if (onGround) {
    velocityY = 7;
    onGround = false;
  }
}

/* =================================
   BLOCK BREAKING
================================= */

function getTargetBlock() {

  raycaster.setFromCamera(center, camera);

  const hits = raycaster.intersectObjects(
    worldBlocks,
    false
  );

  if (hits.length === 0) return null;

  if (hits[0].distance > 6) return null;

  return hits[0];
}

function breakBlock() {

  if (!started || paused) return;

  const hit = getTargetBlock();

  if (!hit) return;

  const mesh = hit.object;

  if (mesh.userData.y <= 0) return;

  const type = mesh.userData.type;

  removeBlock(mesh);

  if (gameMode === "survival") {
    inventory[type] = (inventory[type] || 0) + 1;
  }

  updateInventory();
}

/* =================================
   BLOCK PLACEMENT
================================= */

function placeBlock() {

  if (!started || paused) return;

  const hit = getTargetBlock();

  if (!hit) return;

  const normal = hit.face.normal.clone();

  const position = hit.object.position.clone();

  const target = position.add(normal);

  const x = Math.round(target.x);
  const y = Math.round(target.y);
  const z = Math.round(target.z);

  const type = selectedBlock;

  if (
    Math.abs(x - camera.position.x) < 0.8 &&
    Math.abs(z - camera.position.z) < 0.8 &&
    Math.abs(y - camera.position.y) < 1.5
  ) return;

  if (gameMode === "survival") {

    if ((inventory[type] || 0) <= 0) return;

    inventory[type]--;
  }

  addBlock(x, y, z, type);

  updateInventory();
}

/* =================================
   HOTBAR
================================= */

document.querySelectorAll(".slot").forEach(slot => {

  slot.addEventListener("click", () => {

    document.querySelectorAll(".slot").forEach(s => {
      s.classList.remove("selected");
    });

    slot.classList.add("selected");

    const index = Number(slot.dataset.slot);

    selectedBlock = blockNames[index];

  });

});

/* =================================
   MOBILE MOVEMENT BUTTONS
================================= */

function bindMovement(id, direction) {

  const button = document.getElementById(id);

  if (!button) return;

  button.addEventListener("pointerdown", e => {
    e.preventDefault();
    touchMove[direction] = true;
  });

  ["pointerup", "pointercancel", "pointerleave"].forEach(event => {
    button.addEventListener(event, () => {
      touchMove[direction] = false;
    });
  });
}

bindMovement("forward", "forward");
bindMovement("backward", "backward");
bindMovement("left", "left");
bindMovement("right", "right");

document.getElementById("jumpBtn").addEventListener("click", jump);
document.getElementById("breakBtn").addEventListener("click", breakBlock);
document.getElementById("placeBtn").addEventListener("click", placeBlock);

/* =================================
   TOUCH LOOK CONTROLS
================================= */

let lookPointer = null;
let lastX = 0;
let lastY = 0;

renderer.domElement.addEventListener("pointerdown", e => {

  if (!started || paused) return;

  if (e.pointerType === "mouse") return;

  lookPointer = e.pointerId;

  lastX = e.clientX;
  lastY = e.clientY;

});

renderer.domElement.addEventListener("pointermove", e => {

  if (e.pointerId !== lookPointer) return;

  const dx = e.clientX - lastX;
  const dy = e.clientY - lastY;

  rotateCamera(dx, dy);

  lastX = e.clientX;
  lastY = e.clientY;

});

renderer.domElement.addEventListener("pointerup", () => {
  lookPointer = null;
});

renderer.domElement.addEventListener("pointercancel", () => {
  lookPointer = null;
});

/* =================================
   DESKTOP MOUSE LOOK
================================= */

renderer.domElement.addEventListener("click", () => {

  if (!started || paused) return;

  if (window.innerWidth > 700) {
    renderer.domElement.requestPointerLock?.();
  }

});

document.addEventListener("mousemove", e => {

  if (document.pointerLockElement !== renderer.domElement) return;

  rotateCamera(e.movementX, e.movementY);

});

/* =================================
   KEYBOARD
================================= */

document.addEventListener("keydown", e => {

  keys[e.code] = true;

  if (e.code === "Space") {
    e.preventDefault();
    jump();
  }

  if (e.code === "KeyE") {
    togglePanel("inventoryPanel");
  }

  if (e.code === "KeyQ") {
    breakBlock();
  }

});

document.addEventListener("keyup", e => {
  keys[e.code] = false;
});

/* =================================
   INVENTORY
================================= */

function updateInventory() {

  const panel = document.getElementById("inventoryItems");

  if (!panel) return;

  panel.innerHTML = "";

  for (const type of blockNames) {

    const item = document.createElement("div");

    item.className = "inventory-item";

    item.textContent =
      `${blockEmojis[type]} ${type}: ${inventory[type] || 0}`;

    panel.appendChild(item);
  }
}

function togglePanel(id) {
  document.getElementById(id).classList.toggle("hidden");
}

document.getElementById("inventoryBtn").onclick = () => {
  updateInventory();
  togglePanel("inventoryPanel");
};

document.getElementById("closeInventory").onclick = () => {
  togglePanel("inventoryPanel");
};

document.getElementById("craftBtn").onclick = () => {
  togglePanel("craftPanel");
};

document.getElementById("closeCraft").onclick = () => {
  togglePanel("craftPanel");
};

/* =================================
   CRAFTING
================================= */

const recipes = [
  { name: "Wooden planks", input: "wood", cost: 1, output: "brick", amount: 4 },
  { name: "Stone blocks", input: "stone", cost: 2, output: "stone", amount: 1 }
];

function showCrafting() {

  const panel = document.getElementById("craftingItems");

  panel.innerHTML = "";

  recipes.forEach(recipe => {

    const button = document.createElement("button");

    button.textContent =
      `${recipe.name} (Cost: ${recipe.cost} ${recipe.input})`;

    button.onclick = () => {

      if ((inventory[recipe.input] || 0) < recipe.cost) {
        return;
      }

      inventory[recipe.input] -= recipe.cost;

      inventory[recipe.output] =
        (inventory[recipe.output] || 0) + recipe.amount;

      updateInventory();
    };

    panel.appendChild(button);

  });
}

showCrafting();

/* =================================
   SURVIVAL SYSTEM
================================= */

function survivalUpdate(delta) {

  if (gameMode !== "survival" || paused) return;

  hunger -= delta * 0.15;

  hunger = Math.max(0, hunger);

  if (hunger <= 0) {
    health -= delta * 0.5;
    health = Math.max(0, health);
  }

  document.getElementById("health").textContent =
    Math.floor(health);

  document.getElementById("hunger").textContent =
    Math.floor(hunger);
}

/* =================================
   DAY AND NIGHT
================================= */

function updateDayNight(delta) {

  dayTime += delta * 0.025;

  const light = (Math.sin(dayTime) + 1) / 2;

  const brightness = 0.25 + light * 0.75;

  scene.background.setRGB(
    0.12 + brightness * 0.4,
    0.17 + brightness * 0.55,
    0.25 + brightness * 0.7
  );

  scene.fog.color.copy(scene.background);

  if (Math.floor(dayTime / (Math.PI * 2)) + 1 > dayNumber) {
    dayNumber++;
  }

  document.getElementById("dayDisplay").textContent =
    `DAY ${dayNumber}`;
}

/* =================================
   SAVE WORLD
================================= */

function saveWorld() {

  const data = {
    mode: gameMode,
    player: {
      x: camera.position.x,
      y: camera.position.y,
      z: camera.position.z
    },
    inventory,
    health,
    hunger,
    dayNumber,
    blocks: worldBlocks.map(mesh => ({
      x: mesh.userData.x,
      y: mesh.userData.y,
      z: mesh.userData.z,
      type: mesh.userData.type
    }))
  };

  try {
    localStorage.setItem(
      "atugonzaCraftWorld",
      JSON.stringify(data)
    );

    alert("World saved successfully!");

  } catch (error) {
    alert("Could not save world. Storage may be full.");
  }
}

function loadWorld() {

  const saved = localStorage.getItem("atugonzaCraftWorld");

  if (!saved) return false;

  try {

    const data = JSON.parse(saved);

    worldBlocks.slice().forEach(removeBlock);

    data.blocks.forEach(block => {
      addBlock(block.x, block.y, block.z, block.type);
    });

    inventory = data.inventory || inventory;
    health = data.health ?? 100;
    hunger = data.hunger ?? 100;
    dayNumber = data.dayNumber || 1;

    if (data.player) {
      camera.position.set(
        data.player.x,
        data.player.y,
        data.player.z
      );
    }

    updateInventory();

    return true;

  } catch (error) {
    console.error("Save file could not be loaded", error);
    return false;
  }
}

/* =================================
   PAUSE MENU
================================= */

function pauseGame() {

  paused = true;

  document.getElementById("pausePanel").classList.remove("hidden");

}

function resumeGame() {

  paused = false;

  document.getElementById("pausePanel").classList.add("hidden");

}

document.getElementById("pauseBtn").onclick = pauseGame;
document.getElementById("resumeBtn").onclick = resumeGame;
document.getElementById("saveBtn").onclick = saveWorld;

document.getElementById("menuBtn").onclick = () => {

  paused = false;
  started = false;

  document.getElementById("gameUI").classList.add("hidden");
  document.getElementById("pausePanel").classList.add("hidden");
  document.getElementById("mainMenu").classList.remove("hidden");

};

/* =================================
   START GAME
================================= */

function startGame(mode) {

  gameMode = mode;
  started = true;
  paused = false;

  document.getElementById("mainMenu").classList.add("hidden");
  document.getElementById("gameUI").classList.remove("hidden");

  document.getElementById("hungerStat").style.display =
    mode === "creative" ? "none" : "block";

  createWorld();

  document.getElementById("loadingScreen").classList.add("hidden");

  updateInventory();

}

document.getElementById("survivalBtn").onclick = () => {
  startGame("survival");
};

document.getElementById("creativeBtn").onclick = () => {
  startGame("creative");
};

document.getElementById("worldBtn").onclick = () => {

  localStorage.removeItem("atugonzaCraftWorld");

  startGame("survival");

};

/* =================================
   GAME LOOP
================================= */

function animate() {

  requestAnimationFrame(animate);

  if (!started || paused) return;

  const delta = Math.min(clock.getDelta(), 0.05);

  movePlayer(delta);

  survivalUpdate(delta);

  updateDayNight(delta);

  renderer.render(scene, camera);

}

/* =================================
   RESIZE
================================= */

function resizeGame() {

  if (!camera || !renderer) return;

  camera.aspect =
    window.innerWidth / window.innerHeight;

  camera.updateProjectionMatrix();

  renderer.setSize(
    window.innerWidth,
    window.innerHeight
  );

}

document.getElementById("loadingProgress").style.width = "100%";
document.getElementById("loadingScreen").classList.add("hidden");
