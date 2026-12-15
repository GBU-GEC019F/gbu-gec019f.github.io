/* =====================================================================
   NEON VAULT — player.js
   The sky courier: low-poly hover rig + arcade physics (acceleration,
   gravity, jump, platform support test, void fall detection).
   ===================================================================== */
(function () {
  "use strict";
  const W05 = (window.W05 = window.W05 || {});

  const CYAN = 0x38f2ff;
  const START = new THREE.Vector3(0, 0, 14.3);

  class Player {
    constructor(scene, zones) {
      this.zones = zones;
      this.pos = START.clone();
      this.vel = new THREE.Vector3();
      this.vy = 0;
      this.yaw = Math.PI;            // facing the gate (-z)
      this.grounded = true;
      this.coyote = 0;
      this.speed = 0;
      this.radius = 0.5;
      this.height = 1.5;
      this.spawnPoint = START.clone();
      this.hurtFlash = 0;
      this.tilt = 0;

      this.root = new THREE.Group();
      this.root.scale.setScalar(1.18);
      this.root.position.copy(this.pos);
      scene.add(this.root);

      // ---- mesh: hover courier ----
      const inner = new THREE.Group();
      this.inner = inner;
      this.root.add(inner);

      const bodyMat = new THREE.MeshStandardMaterial({
        color: 0x162c46, roughness: 0.42, metalness: 0.72,
        emissive: 0x0a3242, emissiveIntensity: 0.8,
      });
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 0.62, 6, 14), bodyMat);
      body.position.y = 0.92;
      body.castShadow = true;
      inner.add(body);

      const visor = new THREE.Mesh(
        new THREE.SphereGeometry(0.3, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
        new THREE.MeshStandardMaterial({ color: 0x061018, emissive: CYAN, emissiveIntensity: 2.6, roughness: 0.15, metalness: 0.3 })
      );
      visor.position.set(0, 1.13, 0.2);
      visor.rotation.x = -0.5;
      inner.add(visor);

      const visorGlow = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 14, 10),
        new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      visorGlow.position.set(0, 1.1, 0.18);
      inner.add(visorGlow);

      // shoulder fins
      [-1, 1].forEach(function (s) {
        const fin = new THREE.Mesh(
          new THREE.BoxGeometry(0.09, 0.4, 0.7),
          new THREE.MeshStandardMaterial({ color: 0x1d3550, roughness: 0.5, metalness: 0.6, emissive: 0x11304a, emissiveIntensity: 0.6 })
        );
        fin.position.set(s * 0.42, 0.98, -0.05);
        fin.rotation.z = s * 0.28;
        fin.castShadow = true;
        inner.add(fin);

        const stripe = new THREE.Mesh(
          new THREE.BoxGeometry(0.04, 0.06, 0.72),
          new THREE.MeshBasicMaterial({ color: CYAN })
        );
        stripe.position.set(s * 0.47, 1.12, -0.05);
        stripe.rotation.z = s * 0.28;
        inner.add(stripe);
      });

      // backpack / core
      const pack = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.5, 0.22),
        new THREE.MeshStandardMaterial({ color: 0x101f33, roughness: 0.55, metalness: 0.7 })
      );
      pack.position.set(0, 0.96, -0.34);
      pack.castShadow = true;
      inner.add(pack);

      const packCore = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.14, 0.05),
        new THREE.MeshBasicMaterial({ color: 0x38f2ff })
      );
      packCore.position.set(0, 0.96, -0.47);
      inner.add(packCore);

      // thruster glow
      this.thruster = new THREE.Mesh(
        new THREE.ConeGeometry(0.2, 0.85, 12, 1, true),
        new THREE.MeshBasicMaterial({
          color: CYAN, transparent: true, opacity: 0.55,
          blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
        })
      );
      this.thruster.position.y = 0.18;
      this.thruster.rotation.x = Math.PI;
      inner.add(this.thruster);

      this.playerLight = new THREE.PointLight(CYAN, 1.2, 9, 2);
      this.playerLight.position.y = 1.0;
      this.root.add(this.playerLight);

      // ---- shield bubble shown while invulnerable ----
      this.shield = new THREE.Mesh(
        new THREE.SphereGeometry(1.05, 20, 14),
        new THREE.MeshBasicMaterial({
          color: CYAN, transparent: true, opacity: 0.0,
          blending: THREE.AdditiveBlending, depthWrite: false, wireframe: true,
        })
      );
      this.shield.position.y = 0.85;
      this.root.add(this.shield);
    }

    reset() {
      this.pos.copy(this.spawnPoint);
      this.vel.set(0, 0, 0);
      this.vy = 0;
      this.yaw = Math.PI;
      this.grounded = true;
      this.speed = 0;
      this.hurtFlash = 0;
      this.root.position.copy(this.pos);
      this.root.rotation.set(0, this.yaw, 0);
    }

    /* ctrl: { x, z (world-space desired direction, length<=1), jump, sprint } */
    update(dt, ctrl) {
      const events = { jumped: false, landed: false, fell: false };

      const baseSpeed = ctrl.sprint ? 10.6 : 7.2;
      const desired = new THREE.Vector3(ctrl.x, 0, ctrl.z);
      const mag = Math.min(1, desired.length());
      if (mag > 0.001) desired.normalize().multiplyScalar(baseSpeed * mag);
      else desired.set(0, 0, 0);

      // ground friction vs air control
      const accel = this.grounded ? 42 : 16;
      this.vel.x += (desired.x - this.vel.x) * Math.min(1, accel * dt);
      this.vel.z += (desired.z - this.vel.z) * Math.min(1, accel * dt);

      // drag when no input
      if (mag < 0.001 && this.grounded) {
        const damp = Math.pow(0.0015, dt);
        this.vel.x *= damp;
        this.vel.z *= damp;
      }

      this.pos.x += this.vel.x * dt;
      this.pos.z += this.vel.z * dt;

      // jump
      if (ctrl.jump && (this.grounded || this.coyote > 0)) {
        this.vy = 7.6;
        this.grounded = false;
        this.coyote = 0;
        events.jumped = true;
      }

      this.vy -= 24 * dt;
      this.pos.y += this.vy * dt;

      const g = W05.groundAt(this.zones, this.pos.x, this.pos.z);
      if (g === null) {
        // over the void
        this.grounded = false;
        this.coyote = Math.max(0, this.coyote - dt);
        if (this.pos.y < -16) events.fell = true;
      } else {
        if (this.pos.y <= g + 0.001 && this.vy <= 0) {
          if (!this.grounded && this.vy < -3) events.landed = true;
          this.pos.y = g;
          this.vy = 0;
          this.grounded = true;
          this.coyote = 0.12;
        } else {
          this.grounded = false;
          this.coyote = Math.max(0, this.coyote - dt);
        }
      }

      // face travel direction
      const planar = Math.hypot(this.vel.x, this.vel.z);
      this.speed = planar;
      if (planar > 0.4) {
        const target = Math.atan2(this.vel.x, this.vel.z);
        let d = target - this.yaw;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        this.yaw += d * Math.min(1, 12 * dt);
      }

      this.root.position.copy(this.pos);
      this.root.rotation.y = this.yaw;

      // lean + bob
      this.tilt += ((planar / 11) * 0.2 - this.tilt) * Math.min(1, 8 * dt);
      this.inner.rotation.x = this.tilt * 0.6 * (this.grounded ? 1 : 0.4);
      this.inner.position.y = this.grounded ? Math.sin(performance.now() * 0.006) * 0.02 : 0;

      // thruster reacts to speed & air time
      const t = this.grounded ? 0.4 + Math.min(1, planar / 10) * 0.6 : 1;
      this.thruster.scale.set(0.8 + t * 0.35, 0.7 + t * 0.9, 0.8 + t * 0.35);
      this.thruster.material.opacity = 0.32 + t * 0.4;
      this.playerLight.intensity = 0.9 + t * 0.8;

      if (this.hurtFlash > 0) {
        this.hurtFlash = Math.max(0, this.hurtFlash - dt * 2.2);
        this.shield.material.opacity = this.hurtFlash * 0.55;
        this.root.visible = true;
      } else {
        this.shield.material.opacity = 0;
      }

      return events;
    }

    /* push back along a normalized direction */
    knockback(dir, force) {
      this.vel.x += dir.x * force;
      this.vel.z += dir.z * force;
      this.vy = Math.max(this.vy, 4.2);
      this.grounded = false;
    }
  }

  W05.Player = Player;
})();
