const WALK = (() => {
  const enter = 1.32;
  const exit = 2.15;
  const duration = 3;
  const turn = 0.34;
  const beat = 0.59;
  const speed = 6.2;

  function create() {
    return { x: CAMPUS.spawn.x, z: CAMPUS.spawn.z, yaw: Math.PI / 2, npcYaw: -Math.PI / 2,
      npcX: CAMPUS.npc.x, npcZ: CAMPUS.npc.z, elapsed: null, armed: true, pitch: 0, npcPitch: 0,
      moving: false, count: 0 };
  }

  function angle(from, to, weight) {
    return from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * weight;
  }

  function step(state, inputX, inputZ, dt) {
    state.moving = false;
    if (state.elapsed !== null) {
      state.elapsed = Math.min(state.elapsed + dt, duration);
      const t = state.elapsed;
      const facing = Math.min(1, t / turn);
      const ease = facing * facing * (3 - 2 * facing);
      state.yaw = angle(state.startYaw, state.targetYaw, ease);
      state.npcYaw = angle(state.npcStartYaw, state.targetYaw + Math.PI, ease);
      const phase = (t - turn) / beat;
      const nod = 0.53 * Math.sin(Math.PI * phase) ** 2;
      state.pitch = phase >= 0 && phase < 2 ? nod : 0;
      state.npcPitch = phase >= 2 && phase < 4 ? nod : 0;
      if (t === duration) state.elapsed = null;
      return;
    }

    const length = Math.hypot(inputX, inputZ);
    if (length) {
      const oldX = state.x;
      const oldZ = state.z;
      const distancePerFrame = Math.min(1,length) * dt * speed;
      let x = oldX + inputX / length * distancePerFrame;
      let z = oldZ + inputZ / length * distancePerFrame;
      if (!CAMPUS.open(x, oldZ)) x = oldX;
      if (!CAMPUS.open(x, z)) z = oldZ;
      const dx = x - state.npcX;
      const dz = z - state.npcZ;
      const distance = Math.hypot(dx, dz);
      if (distance < enter) {
        x = distance ? state.npcX + dx / distance * enter : oldX;
        z = distance ? state.npcZ + dz / distance * enter : oldZ;
              }
      if (!CAMPUS.open(x,z)) { x=oldX; z=oldZ; }
      state.x = x;
      state.z = z;
      state.moving = Math.hypot(x - oldX, z - oldZ) > 0.001;
      if (state.moving) state.yaw = Math.atan2(inputX, inputZ);
    }

    const distance = Math.hypot(state.x - state.npcX, state.z - state.npcZ);
    if (distance >= exit) state.armed = true;
    if (state.armed && distance <= enter + 1e-8) {
      state.armed = false;
      state.elapsed = 0;
      state.count += 1;
      state.moving = false;
      state.startYaw = state.yaw;
      state.npcStartYaw = state.npcYaw;
      state.targetYaw = Math.atan2(state.npcX - state.x, state.npcZ - state.z);
    }
  }

  return { create, step, enter, exit, duration };
})();
