/* =====================================================================
   NEON VAULT — demo.js
   Automated demo pilot used by the "WATCH DEMO" button.
   It is a small bot, not a recording: it reads the live game state
   (core positions, sentries, ground) and feeds the SAME control input
   the player uses, so the demo runs on real physics, real hazards,
   real sound and real win/lose checks.

   Navigation: a core list is ordered nearest-first, and every leg is
   routed through the platform / bridge centres (W05.zoneRoute) so the
   bot never cuts a corner over the void.
   ===================================================================== */
(function () {
  "use strict";
  const W05 = (window.W05 = window.W05 || {});

  class DemoPilot {
    constructor(world, player) {
      this.world = world;
      this.player = player;
      this.path = [];          // remaining {x,z} points
      this.stuck = 0;
      this.lastPos = new THREE.Vector3().copy(player.pos);
      this.sideBias = 1;
      this.dirSmooth = new THREE.Vector3(0, 0, -1);
      this.reset();
    }

    reset() {
      this.stuck = 0;
      this.sideBias = 1;
      this.lastPos.copy(this.player.pos);
      this.dirSmooth.set(0, 0, -1);
      this.path = this._plan();
    }

    _zoneOf(x, z) {
      const i = W05.zoneIndexAt(this.world.zones, x, z);
      if (i >= 0) return i;
      // off the edge: snap to the closest zone centre
      let best = 0;
      let bestD = Infinity;
      this.world.zones.forEach(function (zn, idx) {
        const d = Math.hypot(zn.x - x, zn.z - z);
        if (d < bestD) { bestD = d; best = idx; }
      });
      return best;
    }

    /* Build a route: nearest core, then next, ... then the gate. */
    _plan() {
      const zones = this.world.zones;
      const links = this.world.navLinks;
      const open = this.world.crystals
        .filter(function (c) { return !c.taken; })
        .map(function (c) { return { x: c.x, z: c.z }; });

      const route = [];
      let cur = { x: this.player.pos.x, z: this.player.pos.z };
      let curZone = this._zoneOf(cur.x, cur.z);

      while (open.length) {
        let best = 0;
        let bestD = Infinity;
        for (let i = 0; i < open.length; i++) {
          const d = Math.hypot(open[i].x - cur.x, open[i].z - cur.z);
          if (d < bestD) { bestD = d; best = i; }
        }
        const target = open.splice(best, 1)[0];
        const tz = this._zoneOf(target.x, target.z);

        if (tz !== curZone) {
          const chain = W05.zoneRoute(zones, links, curZone, tz);
          // drop the current zone, walk through the centres of the rest
          for (let i = 1; i < chain.length; i++) {
            const zn = zones[chain[i]];
            route.push({ x: zn.x, z: zn.z });
          }
          curZone = tz;
        }
        route.push({ x: target.x, z: target.z });
        cur = { x: target.x, z: target.z };
      }

      // finally: the extraction gate at the plaza centre
      if (curZone !== 0) {
        const chain = W05.zoneRoute(zones, links, curZone, 0);
        for (let i = 1; i < chain.length; i++) {
          route.push({ x: zones[chain[i]].x, z: zones[chain[i]].z });
        }
      }
      route.push({ x: 0, z: 0 });
      return route;
    }

    update(dt) {
      const p = this.player;

      // consume reached waypoints
      while (this.path.length > 1) {
        const wp = this.path[0];
        if (Math.hypot(wp.x - p.pos.x, wp.z - p.pos.z) < 1.05) this.path.shift();
        else break;
      }
      const target = this.path[0] || { x: 0, z: 0 };

      let dx = target.x - p.pos.x;
      let dz = target.z - p.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.001) { dx = 0; dz = -1; }
      else { dx /= dist; dz /= dist; }

      // ---- sentry avoidance ----
      let px = 0;
      let pz = 0;
      this.world.hazards.forEach(function (h) {
        const ox = p.pos.x - h.pos.x;
        const oz = p.pos.z - h.pos.z;
        const d = Math.hypot(ox, oz);
        if (d < 3.6 && d > 0.001) {
          const w = (3.6 - d) / 3.6;
          px += (ox / d) * w * 1.6;
          pz += (oz / d) * w * 1.6;
        }
      });

      // ---- corridor rule: inside a narrow bridge, drive along its axis ----
      // Bridges are 2.4 units half-width; without this the bot drifts to the
      // side edge and its edge-avoidance fights the target direction.
      const zi = this._zoneOf(p.pos.x, p.pos.z);
      const zn = this.world.zones[zi];
      const narrow = zn.kind === "rect" && Math.min(zn.hw, zn.hd) < 3.2;
      if (narrow) {
        let ax = 0, az = 0;
        if (zn.hw > zn.hd) { ax = 1; az = 0; } else { ax = 0; az = 1; }
        const sign = (dx * ax + dz * az) >= 0 ? 1 : -1;
        // lateral offset from the bridge centre line
        const ox = p.pos.x - zn.x;
        const oz = p.pos.z - zn.z;
        const lat = ox * -az + oz * ax;      // signed distance across the bridge
        const latFix = Math.max(-1, Math.min(1, -lat * 0.9));
        dx = ax * sign + (-az) * latFix;
        dz = az * sign + (ax) * latFix;
        const l = Math.hypot(dx, dz) || 1;
        dx /= l; dz /= l;
        px = 0; pz = 0;
      }

      // ---- edge safety: rotate the heading until something solid is ahead ----
      const probe = 1.5;
      const safe = (ux, uz) =>
        W05.groundAt(this.world.zones, p.pos.x + ux * probe, p.pos.z + uz * probe) !== null;
      const onGround = W05.groundAt(this.world.zones, p.pos.x, p.pos.z) !== null;
      if (!onGround) {
        // already over the void: head straight for the nearest solid centre
        let cx = zn.x - p.pos.x;
        let cz = zn.z - p.pos.z;
        const cl = Math.hypot(cx, cz) || 1;
        dx = cx / cl; dz = cz / cl;
        px = 0; pz = 0;
      } else if (!narrow && !safe(dx, dz)) {
        let found = false;
        const angles = [0.5, -0.5, 0.9, -0.9, 1.3, -1.3, 1.8, -1.8];
        for (let i = 0; i < angles.length; i++) {
          const a = angles[i];
          const nx = dx * Math.cos(a) - dz * Math.sin(a);
          const nz = dx * Math.sin(a) + dz * Math.cos(a);
          if (safe(nx, nz)) { dx = nx; dz = nz; found = true; break; }
        }
        if (!found) {
          let cx = zn.x - p.pos.x;
          let cz = zn.z - p.pos.z;
          const cl = Math.hypot(cx, cz) || 1;
          dx = cx / cl; dz = cz / cl;
        }
        px = 0; pz = 0;
      } else if (!narrow) {
        dx += px * this.sideBias * 0.7;
        dz += pz * this.sideBias * 0.7;
        const l = Math.hypot(dx, dz) || 1;
        dx /= l; dz /= l;
      }

      // ---- smooth steering so the bot does not oscillate ----
      const k = Math.min(1, 7 * dt);
      this.dirSmooth.x += (dx - this.dirSmooth.x) * k;
      this.dirSmooth.z += (dz - this.dirSmooth.z) * k;
      const sl = Math.hypot(this.dirSmooth.x, this.dirSmooth.z) || 1;

      // ---- stuck detection ----
      const moved = Math.hypot(p.pos.x - this.lastPos.x, p.pos.z - this.lastPos.z);
      this.lastPos.copy(p.pos);
      if (moved < 0.6 * dt) this.stuck += dt; else this.stuck = 0;
      let jump = false;
      if (this.stuck > 1.1) {
        jump = true;
        this.stuck = 0;
        this.sideBias *= -1;
      }

      return {
        x: this.dirSmooth.x / sl,
        z: this.dirSmooth.z / sl,
        jump: jump,
        sprint: dist > 4.5,
      };
    }
  }

  W05.DemoPilot = DemoPilot;
})();
