
/* =================================
   ATUGONZA CRAFT 3D
   PLAYER CONTROLLER
================================= */

export class PlayerController {

  constructor(camera, options = {}) {

    this.camera = camera;

    this.mode = "survival";

    this.walkSpeed = 5;
    this.runSpeed = 8;
    this.flySpeed = 9;

    this.jumpPower = 7;
    this.gravity = 18;

    this.velocityY = 0;
    this.onGround = false;

    this.height = 2;

    this.getGroundHeight =
      options.getGroundHeight || (() => 2);

    this.keys = {};

    this.touch = {
      forward: false,
      backward: false,
      left: false,
      right: false,
      jump: false,
      down: false,
      run: false
    };

    this.yaw = 0;
    this.pitch = 0;

    this.camera.rotation.order = "YXZ";

    this.setupKeyboard();
  }

  /* KEYBOARD */

  setupKeyboard() {

    window.addEventListener("keydown", e => {

      this.keys[e.code] = true;

      if (
        ["Space", "ArrowUp", "ArrowDown"].includes(e.code)
      ) {
        e.preventDefault();
      }

      if (e.code === "Space") {
        this.jump();
      }

    });

    window.addEventListener("keyup", e => {
      this.keys[e.code] = false;
    });

  }

  /* TOUCH CONTROLS */

  setTouchControl(name, value) {

    if (name in this.touch) {
      this.touch[name] = value;
    }

  }

  /* GAME MODE */

  setMode(mode) {

    if (mode === "survival" || mode === "creative") {
      this.mode = mode;
    }

  }

  /* CAMERA LOOK */

  look(dx, dy) {

    this.yaw -= dx * 0.004;

    this.pitch -= dy * 0.004;

    this.pitch = Math.max(
      -Math.PI / 2 + 0.05,
      Math.min(Math.PI / 2 - 0.05, this.pitch)
    );

    this.updateRotation();

  }

  updateRotation() {

    this.camera.rotation.order = "YXZ";

    this.camera.rotation.y = this.yaw;

    this.camera.rotation.x = this.pitch;

  }

  /* JUMP */

  jump() {

    if (this.mode === "creative") {

      this.camera.position.y += 1.5;

      return;

    }

    if (this.onGround) {

      this.velocityY = this.jumpPower;

      this.onGround = false;

    }

  }

  /* MOVEMENT */

  update(delta) {

    delta = Math.min(delta, 0.05);

    let forward = 0;
    let sideways = 0;

    if (
      this.keys.KeyW ||
      this.keys.ArrowUp ||
      this.touch.forward
    ) forward++;

    if (
      this.keys.KeyS ||
      this.keys.ArrowDown ||
      this.touch.backward
    ) forward--;

    if (
      this.keys.KeyA ||
      this.keys.ArrowLeft ||
      this.touch.left
    ) sideways--;

    if (
      this.keys.KeyD ||
      this.keys.ArrowRight ||
      this.touch.right
    ) sideways++;

    const direction = new THREE.Vector3(
      -Math.sin(this.yaw),
      0,
      -Math.cos(this.yaw)
    );

    const right = new THREE.Vector3(
      Math.cos(this.yaw),
      0,
      -Math.sin(this.yaw)
    );

    const movement = new THREE.Vector3();

    movement.addScaledVector(direction, forward);

    movement.addScaledVector(right, sideways);

    if (movement.length() > 0) {

      movement.normalize();

      let speed = this.walkSpeed;

      if (this.touch.run || this.keys.ShiftLeft) {
        speed = this.runSpeed;
      }

      this.camera.position.x +=
        movement.x * speed * delta;

      this.camera.position.z +=
        movement.z * speed * delta;

    }

    /* CREATIVE FLYING */

    if (this.mode === "creative") {

      if (this.touch.jump || this.keys.Space) {
        this.camera.position.y +=
          this.flySpeed * delta;
      }

      if (this.touch.down || this.keys.ShiftLeft) {
        this.camera.position.y -=
          this.flySpeed * delta;
      }

      return;

    }

    /* SURVIVAL GRAVITY */

    this.velocityY -= this.gravity * delta;

    this.camera.position.y +=
      this.velocityY * delta;

    const ground =
      this.getGroundHeight(
        this.camera.position.x,
        this.camera.position.z
      ) + this.height;

    if (this.camera.position.y <= ground) {

      this.camera.position.y = ground;

      this.velocityY = 0;

      this.onGround = true;

    } else {

      this.onGround = false;

    }

  }

  /* TELEPORT */

  teleport(x, y, z) {

    this.camera.position.set(x, y, z);

    this.velocityY = 0;

  }

}
