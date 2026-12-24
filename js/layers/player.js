/* ---------- طبقة اللاعب: منظور الشخص الأول ---------- */
export function buildPlayer({ THREE, group, material, CONFIG, world }) {
  const H = CONFIG.human;
  const height = H.height;
  const scale = height / 1.75;                 // نسبة التصغير عن إنسان طوله ١٫٧٥ م
  const radius = height * 0.13;
  const eye = height * 0.93;
  const jumpSpeed = Math.sqrt(2 * CONFIG.worlds.white.gravity * scale * H.jump * scale); // نفس قوة الساق بكل العوالم
  const { camera, renderer } = world;
  const canvas = renderer.domElement;

  // جسم لا يُرى، لكن ظله يُرى
  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(radius, height - radius * 2, 6, 16),
    material({ colorWrite: false, depthWrite: false }),
  );
  body.castShadow = true;
  group.add(body);

  const pos = new THREE.Vector3();             // موضع القدمين
  const vel = new THREE.Vector3();
  let era = world.era, yaw = 0, pitch = 0, grounded = false, changed = true, first = true, hadRig = false;
  function spawn() {
    const [x, z] = H.spawn;
    pos.set(x, Math.max(-1, world.floorAt(x, z)), z);
    vel.set(0, 0, 0);
    yaw = Math.atan2(x, z);
    pitch = 0.05;
    changed = true;
  }

  // ---- الإدخال ----
  const events = new AbortController();        // إلغاء واحد يفصل كل المستمعين
  const on = (target, type, fn) => target.addEventListener(type, fn, { signal: events.signal });
  const add = (tag, id, props = {}) => {
    const el = Object.assign(document.createElement(tag), { id, ...props });
    document.body.append(el);
    return el;
  };
  const touch = matchMedia('(pointer: coarse)').matches;
  const stick = add('div', 'stick', { hidden: true, innerHTML: '<i></i>' });
  const jump = add('button', 'jump', { hidden: !touch, textContent: 'اقفز' });
  const hint = add('p', 'hint', { textContent: touch
    ? 'يسار الشاشة للمشي، ويمينها للنظر'
    : 'WASD للمشي، الماوس للنظر، Shift للركض، Space للقفز، E للباب، العجلة للزوم' });

  const keys = new Set();
  const move = { id: null, x0: 0, y0: 0, x: 0, y: 0 };
  const looks = new Map();
  let wantJump = false;

  function look(dx, dy) {
    const speed = H.lookSpeed / camera.zoom;   // كلما قرّبت العدسة، صارت اللفة أدق
    yaw -= dx * speed;
    pitch = THREE.MathUtils.clamp(pitch - dy * speed, -1.5, 1.5);
    changed = true;
  }
  on(canvas, 'pointerdown', e => {
    hint.hidden = true;
    canvas.setPointerCapture(e.pointerId);
    if (e.pointerType === 'mouse') {
      try { canvas.requestPointerLock()?.catch?.(() => {}); } catch { /* يبقى السحب بالماوس */ }
    }
    if (e.pointerType !== 'mouse' && e.clientX < innerWidth / 2 && move.id === null) {
      Object.assign(move, { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, y: 0 });
      stick.style.left = `${e.clientX}px`;
      stick.style.top = `${e.clientY}px`;
      stick.firstChild.style.transform = '';
      stick.hidden = false;
    } else looks.set(e.pointerId, [e.clientX, e.clientY]);
  });
  on(canvas, 'pointermove', e => {
    if (e.pointerId === move.id) {
      let x = (e.clientX - move.x0) / 56, y = (e.clientY - move.y0) / 56;
      const length = Math.max(1, Math.hypot(x, y));
      move.x = x /= length; move.y = y /= length;
      stick.firstChild.style.transform = `translate(${x * 56}px,${y * 56}px)`;
    } else if (document.pointerLockElement === canvas) look(e.movementX * 0.5, e.movementY * 0.5);
    else if (looks.has(e.pointerId)) {
      const [x, y] = looks.get(e.pointerId);
      look(e.clientX - x, e.clientY - y);
      looks.set(e.pointerId, [e.clientX, e.clientY]);
    }
  });
  const release = e => {
    looks.delete(e.pointerId);
    if (e.pointerId === move.id) { Object.assign(move, { id: null, x: 0, y: 0 }); stick.hidden = true; }
  };
  on(canvas, 'pointerup', release);
  on(canvas, 'pointercancel', release);
  on(jump, 'pointerdown', e => { e.preventDefault(); wantJump = true; hint.hidden = true; });
  on(window, 'keydown', e => {
    if (e.code === 'Space' && !e.target.closest?.('button')) { e.preventDefault(); if (!e.repeat) wantJump = true; }
    if (e.code.startsWith('Arrow')) e.preventDefault();
    keys.add(e.code);
    hint.hidden = true;
  });
  on(window, 'keyup', e => keys.delete(e.code));
  on(window, 'blur', () => keys.clear());
  const key = (...codes) => (codes.some(c => keys.has(c)) ? 1 : 0);

  // ---- الحركة والتصادم: محور بعد محور ----
  function standOnFloor(wasGrounded) {         // الأرض غير المستوية: نصعد وننزل وياها
    const y = world.floorAt(pos.x, pos.z);
    const step = wasGrounded && vel.y <= 0 ? 0.03 : 0;
    if (pos.y > y + step) return;
    pos.y = y;
    grounded = true;
    vel.y = Math.max(0, vel.y);
  }
  const skin = 1e-4;                           // سماحية حتى لا تُحسب ملامسة الأرض اصطداماً جانبياً
  function shift(axis, amount, boxes) {
    if (!amount) return;
    pos[axis] += amount;
    for (const b of boxes) {
      const hit = pos.x + radius > b.min.x && pos.x - radius < b.max.x
        && pos.z + radius > b.min.z && pos.z - radius < b.max.z
        && pos.y + height > b.min.y && pos.y < b.max.y - (axis === 'y' ? 0 : skin);
      if (!hit) continue;
      if (axis === 'y') {
        if (amount <= 0) { pos.y = b.max.y; grounded = true; } else pos.y = b.min.y - height;
        vel.y = 0;
      } else {
        pos[axis] = amount > 0 ? b.min[axis] - radius - skin : b.max[axis] + radius + skin;
        // دگ بالزاوية مو بالوجه: ينزلق حولها، حتى لا يعلگ بإطار الباب
        const other = axis === 'x' ? 'z' : 'x';
        const low = pos[other] + radius - b.min[other], high = b.max[other] - pos[other] + radius;
        const overlap = Math.min(low, high);
        if (overlap < radius * 1.3) pos[other] += (low < high ? -1 : 1) * Math.min(Math.abs(amount) * 0.8, overlap + skin);
        else vel[axis] = 0;
      }
    }
  }

  world.useOrbit(false);
  spawn();

  return {
    resize() {
      camera.fov = camera.aspect < 1 ? 85 : 70; // الشاشة الطولية تحتاج زاوية أوسع
      camera.updateProjectionMatrix();
      changed = true;
    },
    update(dt, time) {
      const x = move.x + key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft');
      const z = move.y + key('KeyS', 'ArrowDown') - key('KeyW', 'ArrowUp');
      const speed = (key('ShiftLeft', 'ShiftRight') ? H.run : H.walk) * scale / Math.max(1, Math.hypot(x, z));
      const vx = (x * Math.cos(yaw) + z * Math.sin(yaw)) * speed;
      const vz = (z * Math.cos(yaw) - x * Math.sin(yaw)) * speed;
      const ease = 1 - Math.exp(-12 * dt);
      vel.x += (vx - vel.x) * ease;
      vel.z += (vz - vel.z) * ease;
      if (wantJump && grounded) vel.y = jumpSpeed;
      wantJump = false;

      const before = pos.clone(), groundedBefore = grounded, fall = Math.max(0, -vel.y);
      if (era !== world.era) {                 // تبدل العالم: نطلع من الحفرة قبل ما تنسد علينا
        era = world.era;
        pos.y = Math.max(pos.y, 0);
      }
      const boxes = world.solidBoxes();
      const gravity = world.currentGravity() * scale;
      const limit = world.bounds() - radius;
      const steps = Math.ceil(dt * 120);
      for (let i = 0; i < steps; i++) {
        const t = dt / steps;
        shift('x', vel.x * t, boxes);
        shift('z', vel.z * t, boxes);
        pos.x = THREE.MathUtils.clamp(pos.x, -limit, limit);
        pos.z = THREE.MathUtils.clamp(pos.z, -limit, limit);
        const wasGrounded = grounded;
        vel.y -= gravity * t;
        grounded = false;
        shift('y', vel.y * t, boxes);
        standOnFloor(wasGrounded);
      }
      if (pos.y < -4) spawn();                 // وقع بالبياض ← يرجع للبداية

      const moved = before.distanceToSquared(pos) > 1e-10;
      const rig = world.rig();
      if (!rig && hadRig) changed = true;
      hadRig = !!rig;
      if (!rig && !changed && !moved) return false;
      const onlyLooked = !moved && !first;
      const looked = changed;
      changed = first = false;
      body.visible = !world.enclosure();        // ظله ما يقع على القمر وهو بالغرفة
      body.position.set(pos.x, pos.y + height / 2, pos.z);
      camera.position.set(pos.x, pos.y + eye, pos.z);
      camera.rotation.set(pitch, yaw, 0, 'YXZ');
      if (rig) {
        const hand = rig({
          dt, time, grounded,
          speed: dt > 0 ? Math.hypot(pos.x - before.x, pos.z - before.z) / dt / scale : 0,
          impact: grounded && !groundedBefore ? fall / scale : 0,
          gravity: world.currentGravity() / CONFIG.worlds.white.gravity,
          targetYaw: yaw, targetPitch: pitch,
        });
        camera.position.x += Math.cos(yaw) * hand.side * scale;
        camera.position.z -= Math.sin(yaw) * hand.side * scale;
        camera.position.y += hand.up * scale;
        camera.rotation.set(hand.pitch, hand.yaw, hand.roll, 'YXZ');
        if (onlyLooked && !looked && !hand.busy) return 'ambient'; // نفَس اليد وحده
      }
      if (onlyLooked) return 'view';
    },
    dispose() {
      events.abort();
      if (document.pointerLockElement === canvas) document.exitPointerLock();
      [stick, jump, hint].forEach(el => el.remove());
      world.useOrbit(true);
    },
  };
}
