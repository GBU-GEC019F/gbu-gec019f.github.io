/* =====================================================================
   NEON VAULT — world.js
   Builds the 3D level: floating plaza, four platforms + bridges, eight
   energy cores, five sentries, the extraction gate and the sky dressing.
   Also exposes the walkable-zone query used by player.js.
   ===================================================================== */
(function () {
  "use strict";
  const W05 = (window.W05 = window.W05 || {});

  const C = {
    cyan: 0x38f2ff,
    magenta: 0xff3ea5,
    amber: 0xffc247,
    slab: 0x14203a,
    slabDark: 0x0b1222,
  };

  /* ---------------- procedural grid texture ---------------- */
  function gridTexture(size, cells, color) {
    const cv = document.createElement("canvas");
    cv.width = cv.height = size;
    const ctx = cv.getContext("2d");
    ctx.fillStyle = "#060b14";
    ctx.fillRect(0, 0, size, size);
    const step = size / cells;
    ctx.strokeStyle = "rgba(56,242,255,0.14)";
    ctx.lineWidth = Math.max(1, size / 512);
    for (let i = 0; i <= cells; i++) {
      const p = i * step;
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, size); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(size, p); ctx.stroke();
    }
    // brighter centre lines
    ctx.strokeStyle = "rgba(56,242,255,0.30)";
    ctx.lineWidth = Math.max(2, size / 200);
    ctx.beginPath(); ctx.moveTo(size / 2, 0); ctx.lineTo(size / 2, size); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, size / 2); ctx.lineTo(size, size / 2); ctx.stroke();
    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    return tex;
  }

  W05.buildWorld = function (scene) {
    const group = new THREE.Group();
    scene.add(group);

    const zones = [];
    const crystals = [];
    const hazards = [];
    const bursts = [];

    const slabMat = new THREE.MeshStandardMaterial({
      color: C.slab, roughness: 0.62, metalness: 0.45,
    });

    /* ---------------- platforms ---------------- */
    function addCircularPlaza(x, z, r) {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.88, 1.6, 56, 1), slabMat);
      body.position.set(x, -0.8, z);
      body.receiveShadow = true;
      group.add(body);

      const tex = gridTexture(512, 16, C.cyan);
      tex.repeat.set(1, 1);
      const top = new THREE.Mesh(
        new THREE.CircleGeometry(r * 0.995, 64),
        new THREE.MeshStandardMaterial({ map: tex, color: 0x466d8f, roughness: 0.72, metalness: 0.15 })
      );
      top.rotation.x = -Math.PI / 2;
      top.position.set(x, 0.012, z);
      top.receiveShadow = true;
      group.add(top);

      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.075, 6, 96),
        new THREE.MeshBasicMaterial({ color: 0x1a93b8 })
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.set(x, 0.02, z);
      group.add(rim);

      const under = new THREE.Mesh(
        new THREE.TorusGeometry(r * 0.9, 0.05, 6, 72),
        new THREE.MeshBasicMaterial({ color: 0x8e2360 })
      );
      under.rotation.x = Math.PI / 2;
      under.position.set(x, -0.9, z);
      group.add(under);

      zones.push({ kind: "circle", x: x, z: z, r: r });
    }

    function addRectPlatform(x, z, hw, hd, neonColor) {
      const body = new THREE.Mesh(new THREE.BoxGeometry(hw * 2, 1.6, hd * 2), slabMat);
      body.position.set(x, -0.8, z);
      body.receiveShadow = true;
      body.castShadow = false;
      group.add(body);

      const tex = gridTexture(256, Math.max(4, Math.round(hw)), neonColor);
      tex.repeat.set(Math.max(1, hw / 3), Math.max(1, hd / 3));
      const top = new THREE.Mesh(
        new THREE.PlaneGeometry(hw * 2 - 0.08, hd * 2 - 0.08),
        new THREE.MeshStandardMaterial({ map: tex, color: 0x44688a, roughness: 0.72, metalness: 0.15 })
      );
      top.rotation.x = -Math.PI / 2;
      top.position.set(x, 0.012, z);
      top.receiveShadow = true;
      group.add(top);

      const edgeMat = new THREE.MeshBasicMaterial({ color: neonColor === C.cyan ? 0x1a93b8 : 0x8e2360 });
      [[0, -hd], [0, hd]].forEach(function (o) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(hw * 2, 0.09, 0.09), edgeMat);
        bar.position.set(x + o[0], 0.03, z + o[1]);
        group.add(bar);
      });
      [[-hw, 0], [hw, 0]].forEach(function (o) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, hd * 2), edgeMat);
        bar.position.set(x + o[0], 0.03, z + o[1]);
        group.add(bar);
      });

      zones.push({ kind: "rect", x: x, z: z, hw: hw, hd: hd });
    }

    addCircularPlaza(0, 0, 16);
    addRectPlatform(0, -27, 6.5, 5.5, C.cyan);
    addRectPlatform(0, 27, 6.5, 5.5, C.cyan);
    addRectPlatform(-27, 0, 5.5, 6.5, C.magenta);
    addRectPlatform(27, 0, 5.5, 6.5, C.magenta);
    // bridges
    addRectPlatform(0, -18.6, 2.4, 3.8, C.cyan);
    addRectPlatform(0, 18.6, 2.4, 3.8, C.cyan);
    addRectPlatform(-18.6, 0, 3.8, 2.4, C.magenta);
    addRectPlatform(18.6, 0, 3.8, 2.4, C.magenta);

    /* ---------------- energy cores ---------------- */
    const CORE_SPOTS = [
      [7.5, -7.5], [-8.5, 5.5], [11, 8], [-6.5, -11],
      [0, -27], [0, 27], [-27, 0], [27, 0],
    ];

    function addCrystal(x, z, index) {
      const g = new THREE.Group();
      g.position.set(x, 1.25, z);

      const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.46, 0),
        new THREE.MeshStandardMaterial({
          color: 0x02222e, emissive: 0x0fc9e0, emissiveIntensity: 0.75,
          roughness: 0.25, metalness: 0.6,
        })
      );
      core.castShadow = false;
      g.add(core);

      const cage = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.86, 0),
        new THREE.MeshBasicMaterial({ color: 0x1fb4cc, wireframe: true, transparent: true, opacity: 0.5 })
      );
      g.add(cage);

      const halo = new THREE.Mesh(
        new THREE.SphereGeometry(1.15, 16, 12),
        new THREE.MeshBasicMaterial({
          color: C.cyan, transparent: true, opacity: 0.08,
          blending: THREE.AdditiveBlending, depthWrite: false,
        })
      );
      g.add(halo);

      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.02, 5.2, 12, 1, true),
        new THREE.MeshBasicMaterial({
          color: C.cyan, transparent: true, opacity: 0.07,
          blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
        })
      );
      beam.position.y = 2.6;
      g.add(beam);

      group.add(g);
      crystals.push({
        group: g, core: core, cage: cage, halo: halo, beam: beam, light: null,
        x: x, z: z, taken: false, phase: index * 0.8, index: index,
      });
    }
    CORE_SPOTS.forEach(function (p, i) { addCrystal(p[0], p[1], i); });

    /* ---------------- sentries ---------------- */
    function addSentry(spec) {
      const g = new THREE.Group();
      const color = spec.color || C.magenta;

      const shell = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.48, 0),
        new THREE.MeshStandardMaterial({ color: 0x14060f, emissive: color, emissiveIntensity: 0.7, roughness: 0.35, metalness: 0.75 })
      );
      shell.castShadow = true;
      g.add(shell);

      // spikes: silhouette so a sentry never reads as a soft blob
      const spikeMat = new THREE.MeshStandardMaterial({
        color: 0x1a0a14, emissive: color, emissiveIntensity: 0.45, roughness: 0.4, metalness: 0.8,
      });
      for (let k = 0; k < 6; k++) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 5), spikeMat);
        const a = (k / 6) * Math.PI * 2;
        spike.position.set(Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55);
        spike.rotation.z = Math.PI / 2;
        spike.rotation.y = -a;
        spike.lookAt(0, 0, 0);
        spike.rotateX(Math.PI / 2);
        g.add(spike);
      }

      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(0.17, 12, 10),
        new THREE.MeshBasicMaterial({ color: 0xffe6f2 })
      );
      eye.position.set(0, 0, 0.44);
      g.add(eye);

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.78, 0.035, 6, 40),
        new THREE.MeshBasicMaterial({ color: 0xcf2d84 })
      );
      ring.rotation.x = Math.PI / 2.4;
      g.add(ring);

      const halo = new THREE.Mesh(
        new THREE.SphereGeometry(0.82, 14, 10),
        new THREE.MeshBasicMaterial({
          color: color, transparent: true, opacity: 0.1,
          blending: THREE.AdditiveBlending, depthWrite: false,
        })
      );
      g.add(halo);

      group.add(g);
      const h = {
        group: g, shell: shell, ring: ring, light: null,
        type: spec.type, cx: spec.cx || 0, cz: spec.cz || 0,
        ax: spec.ax, az: spec.az, bx: spec.bx, bz: spec.bz,
        r: spec.r || 0, speed: spec.speed || 1, phase: spec.phase || 0,
        y: spec.y || 1.15, radius: 0.8,
        pos: new THREE.Vector3(), t: 0,
      };
      hazards.push(h);
      return h;
    }

    addSentry({ type: "orbit", cx: 0, cz: 0, r: 7.0, speed: 0.7, phase: 0, color: C.magenta });
    addSentry({ type: "orbit", cx: 0, cz: 0, r: 10.8, speed: -0.5, phase: 2.1, color: C.magenta });
    addSentry({ type: "line", ax: 5.2, az: -24.2, bx: -5.2, bz: -30, speed: 3.4, color: C.amber });
    addSentry({ type: "line", ax: -24.4, az: 4.6, bx: -30, bz: -4.6, speed: 3.0, phase: 1.2, color: C.amber });
    addSentry({ type: "orbit", cx: 27, cz: 0, r: 5.4, speed: 1.05, phase: 0.7, color: C.amber });

    /* ---------------- extraction gate ---------------- */
    const gate = new THREE.Group();
    gate.position.set(0, 0, 0);

    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(2.9, 3.3, 0.5, 40),
      new THREE.MeshStandardMaterial({ color: 0x0d1729, roughness: 0.55, metalness: 0.65 })
    );
    pedestal.position.y = 0.25;
    pedestal.receiveShadow = true;
    gate.add(pedestal);

    const gateRingMat = new THREE.MeshBasicMaterial({ color: C.magenta });
    const ringA = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.09, 8, 72), gateRingMat);
    ringA.position.y = 3.2;
    gate.add(ringA);

    const ringB = new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.05, 8, 60), gateRingMat);
    ringB.position.y = 3.2;
    gate.add(ringB);

    const discMat = new THREE.MeshBasicMaterial({
      color: C.magenta, transparent: true, opacity: 0.16,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(2.05, 48), discMat);
    disc.position.y = 3.2;
    gate.add(disc);

    const swirl = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 2.0, 48, 6),
      new THREE.MeshBasicMaterial({
        color: C.cyan, transparent: true, opacity: 0, wireframe: true,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
      })
    );
    swirl.position.y = 3.2;
    gate.add(swirl);

    const beamMat = new THREE.MeshBasicMaterial({
      color: C.magenta, transparent: true, opacity: 0.055,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.9, 9, 24, 1, true), beamMat);
    beam.position.y = 4.8;
    gate.add(beam);

    const gateLight = new THREE.PointLight(C.magenta, 1.3, 15, 2);
    gateLight.position.y = 3.2;
    gate.add(gateLight);

    // four pylons around the gate for silhouette
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const p = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, 2.2, 0.34),
        new THREE.MeshStandardMaterial({ color: 0x0a1220, emissive: 0x1c8fb0, emissiveIntensity: 0.45, roughness: 0.4, metalness: 0.8 })
      );
      p.position.set(Math.cos(a) * 3.05, 1.1, Math.sin(a) * 3.05);
      p.castShadow = true;
      gate.add(p);
    }
    group.add(gate);

    let gateOpen = false;

    /* ---------------- sky dressing ---------------- */
    // starfield
    (function stars() {
      const n = 1400;
      const pos = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const r = 90 + Math.random() * 220;
        const th = Math.random() * Math.PI * 2;
        const ph = Math.acos(2 * Math.random() - 1);
        pos[i * 3] = Math.sin(ph) * Math.cos(th) * r;
        pos[i * 3 + 1] = Math.cos(ph) * r * 0.6;
        pos[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * r;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      const mat = new THREE.PointsMaterial({ color: 0x9fd8ff, size: 1.0, sizeAttenuation: true, transparent: true, opacity: 0.72, depthWrite: false });
      scene.add(new THREE.Points(geo, mat));
    })();

    // distant monoliths
    (function monoliths() {
      const mat = new THREE.MeshStandardMaterial({ color: 0x070d18, roughness: 0.92, metalness: 0.2 });
      for (let i = 0; i < 16; i++) {
        const a = Math.random() * Math.PI * 2;
        const d = 55 + Math.random() * 55;
        const h = 8 + Math.random() * 34;
        const w = 3 + Math.random() * 6;
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), mat);
        m.position.set(Math.cos(a) * d, -h / 2 + Math.random() * 8 - 4, Math.sin(a) * d);
        m.rotation.y = Math.random() * Math.PI;
        scene.add(m);
      }
    })();

    // deep grid floor for depth perception
    (function floor() {
      const tex = gridTexture(512, 20, C.cyan);
      tex.repeat.set(30, 30);
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(420, 420),
        new THREE.MeshBasicMaterial({ map: tex, color: 0x2b6f96, transparent: true, opacity: 0.22, depthWrite: false })
      );
      m.rotation.x = -Math.PI / 2;
      m.position.y = -26;
      scene.add(m);
    })();

    /* ---------------- pickup burst ---------------- */
    function burst(pos, color) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.5, 0.07, 6, 28),
        new THREE.MeshBasicMaterial({ color: color || C.cyan, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      ring.position.copy(pos);
      ring.rotation.x = Math.random() * Math.PI;
      ring.rotation.y = Math.random() * Math.PI;
      group.add(ring);
      bursts.push({ mesh: ring, life: 0, max: 0.55 });
    }

    /* ---------------- per-frame ---------------- */
    let time = 0;
    function update(dt) {
      time += dt;

      // crystals
      for (let i = 0; i < crystals.length; i++) {
        const c = crystals[i];
        if (c.taken) continue;
        c.core.rotation.y += dt * 1.6;
        c.core.rotation.x += dt * 0.6;
        c.cage.rotation.y -= dt * 0.9;
        c.group.position.y = 1.25 + Math.sin(time * 2 + c.phase) * 0.18;
        const pulse = 0.14 + (Math.sin(time * 3 + c.phase) * 0.5 + 0.5) * 0.12;
        c.halo.material.opacity = pulse;
      }

      // hazards
      for (let i = 0; i < hazards.length; i++) {
        const h = hazards[i];
        h.t += dt;
        if (h.type === "orbit") {
          const a = h.phase + h.t * h.speed;
          h.pos.set(h.cx + Math.cos(a) * h.r, h.y, h.cz + Math.sin(a) * h.r);
        } else {
          const span = Math.hypot(h.bx - h.ax, h.bz - h.az) || 1;
          const k = (Math.sin(h.phase + h.t * (h.speed / span) * 2) + 1) / 2;
          h.pos.set(h.ax + (h.bx - h.ax) * k, h.y, h.az + (h.bz - h.az) * k);
        }
        h.group.position.copy(h.pos);
        h.group.position.y = h.y + Math.sin(time * 2.4 + i) * 0.12;
        h.shell.rotation.y += dt * 2.4;
        h.shell.rotation.x += dt * 1.1;
        h.ring.rotation.z += dt * 1.8;
      }

      // gate
      ringA.rotation.z = time * (gateOpen ? 0.9 : 0.15);
      ringB.rotation.z = -time * (gateOpen ? 1.3 : 0.22);
      disc.rotation.z = time * 0.4;
      if (gateOpen) {
        swirl.rotation.z = -time * 1.6;
        swirl.material.opacity = 0.22 + Math.sin(time * 5) * 0.08;
        const s = 1 + Math.sin(time * 2.4) * 0.04;
        ringA.scale.setScalar(s);
        discMat.opacity = 0.16 + Math.sin(time * 3) * 0.05;
        beamMat.opacity = 0.16 + Math.sin(time * 2) * 0.04;
        gateLight.intensity = 2.3 + Math.sin(time * 4) * 0.6;
      }

      // bursts
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.life += dt;
        const k = b.life / b.max;
        b.mesh.scale.setScalar(1 + k * 3.4);
        b.mesh.material.opacity = Math.max(0, 0.9 * (1 - k));
        if (b.life >= b.max) {
          group.remove(b.mesh);
          b.mesh.geometry.dispose();
          b.mesh.material.dispose();
          bursts.splice(i, 1);
        }
      }
    }

    function openGate() {
      if (gateOpen) return;
      gateOpen = true;
      gateRingMat.color.setHex(C.cyan);
      discMat.color.setHex(C.cyan);
      beamMat.color.setHex(C.cyan);
      gateLight.color.setHex(C.cyan);
      swirl.material.opacity = 0.24;
    }

    function resetGate() {
      gateOpen = false;
      gateRingMat.color.setHex(C.magenta);
      discMat.color.setHex(C.magenta);
      discMat.opacity = 0.12;
      beamMat.color.setHex(C.magenta);
      beamMat.opacity = 0.08;
      gateLight.color.setHex(C.magenta);
      gateLight.intensity = 1.3;
      swirl.material.opacity = 0;
    }

    function resetCrystals() {
      crystals.forEach(function (c) {
        c.taken = false;
        c.group.visible = true;
      });
    }

    // ---- navigation graph (used by the demo bot) ----
    // zone ids follow creation order: 0 plaza, 1 N, 2 S, 3 W, 4 E, 5 bN, 6 bS, 7 bW, 8 bE
    const navLinks = [
      [5, 6, 7, 8], [5], [6], [7], [8], [0, 1], [0, 2], [0, 3], [0, 4],
    ];
    zones.forEach(function (z, i) { z.id = i; });

    return {
      group: group,
      zones: zones,
      navLinks: navLinks,
      crystals: crystals,
      hazards: hazards,
      gate: gate,
      gatePosition: new THREE.Vector3(0, 0, 0),
      update: update,
      burst: burst,
      openGate: openGate,
      resetGate: resetGate,
      resetCrystals: resetCrystals,
      isGateOpen: function () { return gateOpen; },
      time: function () { return time; },
    };
  };

  /* Index of the zone containing (x,z), or -1. */
  W05.zoneIndexAt = function (zones, x, z) {
    for (let i = 0; i < zones.length; i++) {
      const zn = zones[i];
      if (zn.kind === "circle") {
        if ((x - zn.x) * (x - zn.x) + (z - zn.z) * (z - zn.z) <= zn.r * zn.r) return i;
      } else if (Math.abs(x - zn.x) <= zn.hw && Math.abs(z - zn.z) <= zn.hd) return i;
    }
    return -1;
  };

  /* Shortest chain of zone ids from a to b (BFS over the platform graph). */
  W05.zoneRoute = function (zones, links, a, b) {
    if (a === b) return [a];
    const prev = new Array(zones.length).fill(-1);
    const seen = new Array(zones.length).fill(false);
    const q = [a];
    seen[a] = true;
    while (q.length) {
      const cur = q.shift();
      for (let i = 0; i < links[cur].length; i++) {
        const nx = links[cur][i];
        if (seen[nx]) continue;
        seen[nx] = true;
        prev[nx] = cur;
        if (nx === b) {
          const path = [b];
          let p = b;
          while (prev[p] !== -1) { p = prev[p]; path.unshift(p); }
          return path;
        }
        q.push(nx);
      }
    }
    return [a, b];
  };

  /* Ground height under (x,z): 0 on a platform, null over the void. */
  W05.groundAt = function (zones, x, z) {
    for (let i = 0; i < zones.length; i++) {
      const zn = zones[i];
      if (zn.kind === "circle") {
        if ((x - zn.x) * (x - zn.x) + (z - zn.z) * (z - zn.z) <= zn.r * zn.r) return 0;
      } else {
        if (Math.abs(x - zn.x) <= zn.hw && Math.abs(z - zn.z) <= zn.hd) return 0;
      }
    }
    return null;
  };
})();
