/* =====================================================================
   NEON VAULT — game.js
   Scenes, camera, state machine (menu / playing / demo / paused / end),
   HUD wiring and the arcade rules: 8 cores, 5 sentries, gate extraction.
   ===================================================================== */
(function () {
  "use strict";
  const W05 = (window.W05 = window.W05 || {});

  const TIME_LIMIT = 150;   // seconds
  const SHIELDS = 4;
  const TOTAL_CORES = 8;

  class Game {
    constructor() {
      this.canvas = document.getElementById("scene");
      this.state = "menu";           // menu | playing | demo | paused | end
      this.elapsed = 0;
      this.remaining = TIME_LIMIT;
      this.shields = SHIELDS;
      this.score = 0;
      this.cores = 0;
      this.invuln = 0;
      this.shake = 0;
      this.demoReturnTimer = 0;
      this.result = null;

      this._initRenderer();
      this._initScene();
      this._initInput();
      this._initHud();

      this.player = new W05.Player(this.scene, this.world.zones);
      this.pilot = new W05.DemoPilot(this.world, this.player);

      this.camYaw = 0;
      this.camPitch = 0.26;
      this.camDist = 8.0;
      this.camTarget = new THREE.Vector3(0, 1.2, 14.3);
      this.sound = new W05.SoundEngine();

      this._bindUi();
      this._fpsSamples = 0;
      this._fpsTime = 0;
      this._qStep = 0;
      this._last = performance.now();
      this._loop = this._loop.bind(this);
      requestAnimationFrame(this._loop);
    }

    /* ---------------------------------------------------------------- */
    _initRenderer() {
      try {
        this._createRenderer();
      } catch (err) {
        const box = document.getElementById("overlayStart");
        if (box) {
          box.innerHTML = '<div class="panel small"><h2 class="lose">WEBGL UNAVAILABLE</h2>' +
            '<p class="sub">This browser could not create a WebGL context, so the 3D scene cannot start. ' +
            'Try Chrome, Edge or Firefox on a desktop with hardware acceleration enabled.</p></div>';
        }
        throw err;
      }
    }

    _createRenderer() {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas, antialias: true, powerPreference: "high-performance",
      });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      if ("outputEncoding" in this.renderer && THREE.sRGBEncoding !== undefined) {
        this.renderer.outputEncoding = THREE.sRGBEncoding;
      }
      if (THREE.ACESFilmicToneMapping !== undefined) {
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 0.92;
      }
    }

    _initScene() {
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x05060f);
      this.scene.fog = new THREE.Fog(0x05060f, 52, 210);

      this.camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 600);
      this.camera.position.set(0, 8, 22);
      this.camera.lookAt(0, 1.5, 0);

      const hemi = new THREE.HemisphereLight(0x2f6d99, 0x05060f, 0.42);
      this.scene.add(hemi);

      const key = new THREE.DirectionalLight(0xbfe9ff, 1.05);
      key.position.set(28, 44, 18);
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.camera.near = 1;
      key.shadow.camera.far = 160;
      key.shadow.camera.left = -46;
      key.shadow.camera.right = 46;
      key.shadow.camera.top = 46;
      key.shadow.camera.bottom = -46;
      key.shadow.bias = -0.0009;
      this.scene.add(key);

      const rimA = new THREE.PointLight(0xff3ea5, 0.9, 90, 2);
      rimA.position.set(-30, 14, -30);
      this.scene.add(rimA);

      const rimB = new THREE.PointLight(0x38f2ff, 0.9, 90, 2);
      rimB.position.set(32, 12, 26);
      this.scene.add(rimB);

      this.world = W05.buildWorld(this.scene);
    }

    _initInput() {
      this.keys = Object.create(null);
      this.dragging = false;
      this.lastPointer = { x: 0, y: 0 };

      window.addEventListener("keydown", (e) => {
        const k = e.key.toLowerCase();
        this.keys[k] = true;
        if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].indexOf(k) >= 0) e.preventDefault();

        if (k === "escape") {
          if (this.state === "demo") this.exitDemo();
          else if (this.state === "playing") this.pause();
          else if (this.state === "paused") this.resume();
        }
        if (k === "m") this.toggleMute();
        if (k === "r" && (this.state === "playing" || this.state === "end" || this.state === "paused")) {
          this.startGame();
        }
        if ((k === "enter" || k === " ") && this.state === "menu") {
          this.sound.ui();
          this.startGame();
        }
      });
      window.addEventListener("keyup", (e) => { this.keys[e.key.toLowerCase()] = false; });
      window.addEventListener("blur", () => { this.keys = Object.create(null); });

      this.canvas.addEventListener("pointerdown", (e) => {
        this.dragging = true;
        this.canvas.classList.add("dragging");
        this.lastPointer.x = e.clientX;
        this.lastPointer.y = e.clientY;
        this.sound.resume();
      });
      window.addEventListener("pointerup", () => {
        this.dragging = false;
        this.canvas.classList.remove("dragging");
      });
      window.addEventListener("pointermove", (e) => {
        if (!this.dragging) return;
        const dx = e.clientX - this.lastPointer.x;
        const dy = e.clientY - this.lastPointer.y;
        this.lastPointer.x = e.clientX;
        this.lastPointer.y = e.clientY;
        this.camYaw -= dx * 0.0052;
        this.camPitch = Math.max(0.03, Math.min(1.05, this.camPitch + dy * 0.0035));
      });
      this.canvas.addEventListener("wheel", (e) => {
        e.preventDefault();
        this.camDist = Math.max(5.5, Math.min(16, this.camDist + e.deltaY * 0.006));
      }, { passive: false });

      window.addEventListener("resize", () => {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
      });

      document.addEventListener("visibilitychange", () => {
        if (document.hidden && this.state === "playing") this.pause();
      });
    }

    _initHud() {
      this.el = {
        hud: document.getElementById("hud"),
        shards: document.getElementById("shards"),
        shardsTotal: document.getElementById("shardsTotal"),
        progress: document.getElementById("progressFill"),
        gateState: document.getElementById("gateState"),
        timer: document.getElementById("timer"),
        shields: document.getElementById("shields"),
        score: document.getElementById("score"),
        toast: document.getElementById("toast"),
        hint: document.getElementById("hint"),
        demoBadge: document.getElementById("demoBadge"),
        overlayStart: document.getElementById("overlayStart"),
        overlayPause: document.getElementById("overlayPause"),
        overlayEnd: document.getElementById("overlayEnd"),
        endTitle: document.getElementById("endTitle"),
        endLine: document.getElementById("endLine"),
        endStats: document.getElementById("endStats"),
        btnSound: document.getElementById("btnSound"),
        vol: document.getElementById("vol"),
        volLabel: document.getElementById("volLabel"),
      };
      this.el.shardsTotal.textContent = String(TOTAL_CORES);
      this._renderShields();
    }

    _bindUi() {
      const on = (id, fn) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener("click", fn);
      };
      on("btnStart", () => { this.sound.init(); this.sound.ui(); this.startGame(); });
      on("btnDemo", () => { this.sound.init(); this.sound.ui(); this.startDemo(); });
      on("btnRetry", () => { this.sound.ui(); this.startGame(); });
      on("btnMenuEnd", () => { this.sound.ui(); this.toMenu(); });
      on("btnResume", () => { this.sound.ui(); this.resume(); });
      on("btnRestartPause", () => { this.sound.ui(); this.startGame(); });
      on("btnMenuPause", () => { this.sound.ui(); this.toMenu(); });
      on("btnStopDemo", () => { this.sound.ui(); this.exitDemo(); });
      on("btnSound", () => this.toggleMute());

      this.el.vol.addEventListener("input", () => {
        const v = Number(this.el.vol.value) / 100;
        this.sound.init();
        this.sound.setMuted(false);
        this.sound.setVolume(v);
        this.el.volLabel.textContent = String(this.el.vol.value);
        this.el.btnSound.classList.remove("muted");
        this.el.btnSound.textContent = v === 0 ? "MUTED" : "SOUND ON";
      });
    }

    /* ---------------------------------------------------------------- */
    toggleMute() {
      this.sound.init();
      const m = !this.sound.muted;
      this.sound.setMuted(m);
      this.el.btnSound.classList.toggle("muted", m);
      this.el.btnSound.textContent = m ? "MUTED" : "SOUND ON";
      this.toast(m ? "SOUND OFF" : "SOUND ON");
    }

    toast(text, warn) {
      const t = this.el.toast;
      t.textContent = text;
      t.classList.toggle("warn", !!warn);
      t.classList.add("show");
      clearTimeout(this._toastTimer);
      this._toastTimer = setTimeout(() => t.classList.remove("show"), 1500);
    }

    _renderShields() {
      let html = "";
      for (let i = 0; i < SHIELDS; i++) {
        html += '<span class="pip' + (i < this.shields ? " on" : "") + '"></span>';
      }
      this.el.shields.innerHTML = html;
    }

    _updateHud() {
      this.el.shards.textContent = String(this.cores);
      this.el.progress.style.width = (this.cores / TOTAL_CORES) * 100 + "%";
      const s = Math.max(0, Math.ceil(this.remaining));
      const mm = Math.floor(s / 60);
      const ss = s % 60;
      this.el.timer.textContent = mm + ":" + (ss < 10 ? "0" + ss : ss);
      this.el.timer.classList.toggle("low", s <= 20);
      this.el.score.textContent = String(this.score);

      const open = this.world.isGateOpen();
      this.el.gateState.textContent = open ? "GATE OPEN — REACH THE CORE" : "GATE LOCKED";
      this.el.gateState.className = "gate " + (open ? "open" : "locked");
    }

    /* ---------------------------------------------------------------- */
    startGame() {
      this.sound.init();
      this.state = "playing";
      this.elapsed = 0;
      this.remaining = TIME_LIMIT;
      this.shields = SHIELDS;
      this.score = 0;
      this.cores = 0;
      this.invuln = 1.6;
      this.shake = 0;
      this.result = null;
      this.isDemo = false;
      this.timeScale = 1;

      this.player.reset();
      this.world.resetCrystals();
      this.world.resetGate();
      this.pilot.reset();

      this.camYaw = 0;
      this.camPitch = 0.26;
      this.camDist = 8.0;

      this.el.overlayStart.classList.add("hidden");
      this.el.overlayPause.classList.add("hidden");
      this.el.overlayEnd.classList.add("hidden");
      this.el.demoBadge.classList.add("hidden");
      this.el.hud.classList.remove("hidden");
      this.el.hint.classList.remove("hidden");
      this._renderShields();
      this._updateHud();
      this.toast("RUN STARTED — 8 CORES");
      if (this.sound.ready) this.sound.setHover(0);
    }

    startDemo() {
      this.startGame();
      this.state = "demo";
      this.isDemo = true;
      this.pilot.reset();
      this.el.demoBadge.classList.remove("hidden");
      this.el.hint.classList.add("hidden");
      this.camDist = 9.4;
      this.camPitch = 0.34;
      this.toast("DEMO — AUTOMATED PLAY");
    }

    exitDemo() {
      this.toMenu();
      this.toast("DEMO ENDED");
    }

    pause() {
      if (this.state !== "playing") return;
      this.state = "paused";
      this.el.overlayPause.classList.remove("hidden");
    }

    resume() {
      if (this.state !== "paused") return;
      this.state = "playing";
      this.el.overlayPause.classList.add("hidden");
    }

    toMenu() {
      this.state = "menu";
      this.el.overlayStart.classList.remove("hidden");
      this.el.overlayPause.classList.add("hidden");
      this.el.overlayEnd.classList.add("hidden");
      this.el.demoBadge.classList.add("hidden");
      this.el.hud.classList.add("hidden");
      this.player.reset();
      this.world.resetCrystals();
      this.world.resetGate();
      this.camYaw = 0;
      this.camDist = 8.0;
      this.sound.setHover(0);
    }

    /* ---------------------------------------------------------------- */
    endRun(won) {
      this.state = "end";
      this.result = won ? "won" : "lost";
      const t = this.el.endTitle;
      t.className = won ? "win" : "lose";

      if (won) {
        t.textContent = "EXTRACTION COMPLETE";
        const timeBonus = Math.round(Math.max(0, this.remaining) * 10);
        this.score += timeBonus;
        this.el.endLine.textContent =
          "All eight cores recovered and the gate is open. Clean run, courier.";
        this.el.endStats.innerHTML =
          "<div>Cores <span>" + this.cores + "/" + TOTAL_CORES + "</span></div>" +
          "<div>Time left <span>" + Math.ceil(this.remaining) + "s</span></div>" +
          "<div>Time bonus <span>+" + timeBonus + "</span></div>" +
          "<div>Final score <span>" + this.score + "</span></div>";
        this.sound.win();
      } else {
        const why = this.remaining <= 0 ? "The vault re-locked before you finished." : "Your shields are gone.";
        t.textContent = this.remaining <= 0 ? "VAULT RE-LOCKED" : "SHIELDS DOWN";
        this.el.endLine.textContent = why + " Try a different route through the sentries.";
        this.el.endStats.innerHTML =
          "<div>Cores <span>" + this.cores + "/" + TOTAL_CORES + "</span></div>" +
          "<div>Shields left <span>0/" + SHIELDS + "</span></div>" +
          "<div>Score <span>" + this.score + "</span></div>";
        this.sound.lose();
      }

      this.el.hud.classList.remove("hidden");
      this.el.overlayEnd.classList.remove("hidden");
      if (this.isDemo) {
        this.el.demoBadge.classList.add("hidden");
        this.demoReturnTimer = 3.6;
      }
      this.sound.setHover(0);
    }

    /* ---------------------------------------------------------------- */
    _humanControl() {
      const k = this.keys;
      const fwd = (k["w"] || k["arrowup"] ? 1 : 0) - (k["s"] || k["arrowdown"] ? 1 : 0);
      const strafe = (k["d"] || k["arrowright"] ? 1 : 0) - (k["a"] || k["arrowleft"] ? 1 : 0);
      if (!fwd && !strafe) return { x: 0, z: 0, jump: k[" "] === true, sprint: !!(k["shift"]) };
      const fx = -Math.sin(this.camYaw);
      const fz = -Math.cos(this.camYaw);
      const rx = -fz;
      const rz = fx;
      let x = fx * fwd + rx * strafe;
      let z = fz * fwd + rz * strafe;
      const len = Math.hypot(x, z) || 1;
      x /= len;
      z /= len;
      return { x: x, z: z, jump: k[" "] === true, sprint: !!k["shift"] };
    }

    _collectAndCollide(dt) {
      const p = this.player;

      // cores
      for (let i = 0; i < this.world.crystals.length; i++) {
        const c = this.world.crystals[i];
        if (c.taken) continue;
        const d = Math.hypot(c.x - p.pos.x, c.z - p.pos.z);
        const dy = Math.abs(1.25 - (p.pos.y + 0.9));
        if (d < 1.35 && dy < 1.8) {
          c.taken = true;
          c.group.visible = false;
          this.cores++;
          this.score += 100;
          this.world.burst(new THREE.Vector3(c.x, 1.25, c.z), 0x38f2ff);
          this.sound.pickup(this.cores, TOTAL_CORES);
          this._updateHud();
          if (this.cores >= TOTAL_CORES) {
            this.world.openGate();
            this.sound.gateOpen();
            this.toast("GATE OPEN — HEAD FOR THE CORE");
          } else {
            this.toast("CORE " + this.cores + "/" + TOTAL_CORES);
          }
        }
      }

      // sentries
      if (this.invuln <= 0) {
        const cy = p.pos.y + 0.85;
        for (let i = 0; i < this.world.hazards.length; i++) {
          const h = this.world.hazards[i];
          const dx = p.pos.x - h.pos.x;
          const dy = cy - h.group.position.y;
          const dz = p.pos.z - h.pos.z;
          if (Math.hypot(dx, dy, dz) < h.radius + 0.55) {
            const len = Math.hypot(dx, dz) || 1;
            p.knockback({ x: dx / len, z: dz / len }, 9.5);
            this._damage("SENTRY HIT — SHIELD DOWN");
            break;
          }
        }
      }

      // gate
      if (this.world.isGateOpen()) {
        const d = Math.hypot(p.pos.x, p.pos.z);
        if (d < 2.7 && this.state !== "end") {
          this.endRun(true);
          return;
        }
      }

      // void fall
      if (p.pos.y < -15.5) {
        p.reset();
        this._damage("FELL OFF THE PLAZA — RESPAWNED");
      }
    }

    _damage(message) {
      this.shields--;
      this.invuln = 1.35;
      this.player.hurtFlash = 1;
      this.shake = 0.42;
      this._renderShields();
      this.sound.hit();
      this.toast(message, true);
      if (this.shields <= 0) {
        this.shields = 0;
        this._renderShields();
        this.endRun(false);
      }
    }

    /* ---------------------------------------------------------------- */
    _updateCamera(dt) {
      const p = this.player;
      const tx = p.pos.x;
      const tz = p.pos.z;
      const ty = p.pos.y + 1.35;

      this.camTarget.x += (tx - this.camTarget.x) * Math.min(1, 9 * dt);
      this.camTarget.y += (ty - this.camTarget.y) * Math.min(1, 6 * dt);
      this.camTarget.z += (tz - this.camTarget.z) * Math.min(1, 9 * dt);

      const cp = Math.cos(this.camPitch);
      const desired = new THREE.Vector3(
        this.camTarget.x + Math.sin(this.camYaw) * cp * this.camDist,
        this.camTarget.y + Math.sin(this.camPitch) * this.camDist,
        this.camTarget.z + Math.cos(this.camYaw) * cp * this.camDist
      );
      this.camera.position.lerp(desired, Math.min(1, 12 * dt));

      if (this.shake > 0) {
        this.shake = Math.max(0, this.shake - dt * 1.6);
        const a = this.shake * 0.55;
        this.camera.position.x += (Math.random() - 0.5) * a;
        this.camera.position.y += (Math.random() - 0.5) * a;
        this.camera.position.z += (Math.random() - 0.5) * a;
      }

      this.camera.lookAt(this.camTarget);
    }

    _menuCamera(dt) {
      // slow orbit around the vault while the menu is up
      const t = performance.now() * 0.00012;
      const r = 30;
      this.camera.position.lerp(
        new THREE.Vector3(Math.sin(t) * r, 12 + Math.sin(t * 2) * 1.5, Math.cos(t) * r),
        Math.min(1, 2 * dt)
      );
      this.camera.lookAt(0, 1.5, 0);
    }

    /* Drop the internal render resolution (and finally shadows) when the
       machine cannot hold a playable frame rate. Cheap laptops and software
       GL both benefit; the HUD stays sharp because it is plain DOM. */
    _autoQuality(dt) {
      this._fpsTime += dt;
      this._fpsSamples++;
      if (this._fpsTime < 1.6) return;
      const fps = this._fpsSamples / this._fpsTime;
      this._fpsTime = 0;
      this._fpsSamples = 0;
      if (fps < 34 && this._qStep < 3) {
        this._qStep++;
        const ratios = [1, 0.85, 0.7, 0.7];
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2) * ratios[this._qStep]);
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        if (this._qStep === 3) this.renderer.shadowMap.enabled = false;
      }
    }

    /* ---------------------------------------------------------------- */
    _loop(now) {
      requestAnimationFrame(this._loop);
      let dt = (now - this._last) / 1000;
      this._last = now;
      if (dt > 0.1) dt = 0.1;         // keeps the sim close to real time on slow machines
      dt *= this.timeScale || 1;

      this._autoQuality(dt);

      const active = this.state === "playing" || this.state === "demo";

      if (active) {
        this.elapsed += dt;
        this.remaining -= dt;
        if (this.remaining <= 0) {
          this.remaining = 0;
          this.endRun(false);
        }
      }

      if (this.state === "menu") {
        this.world.update(dt * 0.6);
        this._menuCamera(dt);
      } else {
        this.world.update(dt);

        if (this.state === "playing" || this.state === "demo") {
          const ctrl = this.state === "demo" ? this.pilot.update(dt) : this._humanControl();
          const ev = this.player.update(dt, ctrl);
          if (ev.jumped) this.sound.jump();
          if (ev.landed) this.sound.land();
          this.sound.setHover(Math.min(1, this.player.speed / 10.6));
          this.invuln = Math.max(0, this.invuln - dt);

          if (this.state === "demo") {
            const targetYaw = this.player.yaw + Math.PI;
            let d = targetYaw - this.camYaw;
            while (d > Math.PI) d -= Math.PI * 2;
            while (d < -Math.PI) d += Math.PI * 2;
            this.camYaw += d * Math.min(1, 1.6 * dt);
          }

          if (this.state === "playing" || this.state === "demo") this._collectAndCollide(dt);
          this._updateHud();
        } else {
          this.player.update(dt, { x: 0, z: 0, jump: false, sprint: false });
          this.sound.setHover(0);
        }

        this._updateCamera(dt);
      }

      if (this.demoReturnTimer > 0) {
        this.demoReturnTimer -= dt;
        if (this.demoReturnTimer <= 0) this.exitDemo();
      }

      this.renderer.render(this.scene, this.camera);
    }
  }

  window.addEventListener("load", () => {
    const game = new Game();
    window.W05Game = game;
  });
})();
