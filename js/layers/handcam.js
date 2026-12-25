/* ---------- طبقة كاميرا اليد ----------
   كل ما نشوفه تسجيل كاميرا فيديو من ٢٠٠٨. الحركة تهزها وتغبشها، والوقوف يخليها تركز وتصفى. */
export function buildHandcam({ THREE, CONFIG, world }) {
  const C = CONFIG.handcam;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const amount = C.shake * (calm ? 0.12 : 1);
  const canvas = world.renderer.domElement;

  const finder = document.createElement('div');
  finder.id = 'finder';
  finder.setAttribute('aria-hidden', 'true');
  finder.innerHTML = '<i class="grain"></i><b class="rec"><s></s>REC <span></span></b><b class="tape">SP <u><u></u></u></b>'
    + '<b class="date"></b><b class="lens">W <em><em></em></em> T <span></span></b><i class="af"></i>';
  canvas.after(finder);                        // تحت الأزرار، فوق الصورة
  const counter = finder.querySelector('.rec span'), date = finder.querySelector('.date'), af = finder.querySelector('.af');
  const lens = finder.querySelector('.lens'), knob = lens.querySelector('em em'), power = lens.querySelector('span');

  const noise = Object.assign(document.createElement('canvas'), { width: 128, height: 128 });
  const pen = noise.getContext('2d'), pixels = pen.createImageData(128, 128);
  for (let i = 0; i < pixels.data.length; i += 4) {
    pixels.data.fill(Math.random() * 255, i, i + 3);
    pixels.data[i + 3] = 17;
  }
  pen.putImageData(pixels, 0, 0);
  finder.querySelector('.grain').style.backgroundImage = `url(${noise.toDataURL()})`;

  let age = null;                              // عقد المكان الي احنا بيه، من طبقة السينما
  const begin = new Date(...C.start).getTime(), started = performance.now();
  const two = n => String(Math.floor(n)).padStart(2, '0');
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  function tick() {
    const seconds = (performance.now() - started) / 1000, now = new Date(begin + seconds * 1000), h = now.getHours();
    counter.textContent = `${two(seconds / 3600)}:${two(seconds / 60 % 60)}:${two(seconds % 60)}`;
    date.textContent = `${months[now.getMonth()]} ${now.getDate()} ${age ? age.year : now.getFullYear()}  ${h < 12 ? 'AM' : 'PM'} ${h % 12 || 12}:${two(now.getMinutes())}`;
  }
  tick();
  const timer = setInterval(tick, 500);

  // ---- الزوم: موتور ناعم، بالأزرار أو بقرصة إصبعين يمين الشاشة أو عجلة الماوس أو Z و X ----
  const full = Math.log(C.zoom.max), events = new AbortController();
  const on = (target, type, fn, options) => target.addEventListener(type, fn, { signal: events.signal, ...options });
  let level = 0, motor = 0, wanted = null;     // level لوغاريتمي: ٠ = واسع، full = أقصى تقريب
  const held = new Set();
  const nudge = amount => { wanted = THREE.MathUtils.clamp((wanted ?? level) + amount, 0, full); };
  const rocker = Object.assign(document.createElement('div'), { id: 'zoom' });
  for (const [label, text, sign] of [['قرّب', '+', 1], ['بعّد', '−', -1]]) {
    const button = Object.assign(document.createElement('button'), { textContent: text });
    button.setAttribute('aria-label', label);
    on(button, 'pointerdown', e => { e.preventDefault(); button.setPointerCapture(e.pointerId); held.add(sign); wanted = null; document.getElementById('hint')?.setAttribute('hidden', ''); });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) on(button, type, () => held.delete(sign));
    on(button, 'contextmenu', e => e.preventDefault());
    on(button, 'click', e => { if (!e.detail) nudge(sign * 0.4); }); // من لوحة المفاتيح
    rocker.append(button);
  }
  document.body.append(rocker);
  on(canvas, 'wheel', e => { e.preventDefault(); nudge(-Math.sign(e.deltaY) * 0.18); }, { passive: false });
  const zoomKeys = { KeyZ: 1, KeyX: -1 };
  on(window, 'keydown', e => { if (zoomKeys[e.code]) { held.add(zoomKeys[e.code]); wanted = null; } });
  on(window, 'keyup', e => held.delete(zoomKeys[e.code]));
  on(window, 'blur', () => held.clear());
  const fingers = new Map();
  const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  on(canvas, 'pointerdown', e => { if (e.pointerType === 'touch' && e.clientX >= innerWidth / 2) fingers.set(e.pointerId, [e.clientX, e.clientY]); });
  on(canvas, 'pointermove', e => {
    if (!fingers.has(e.pointerId)) return;
    const pinching = fingers.size === 2, was = pinching ? spread() : 0;
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinching && was > 10) nudge(Math.log(spread() / was) * 1.3);
  });
  for (const type of ['pointerup', 'pointercancel']) on(canvas, type, e => fingers.delete(e.pointerId));

  function runZoom(dt) {                       // يرجع true إذا تحركت العدسة
    const push = (held.has(1) ? 1 : 0) - (held.has(-1) ? 1 : 0);
    motor += (push * full / C.zoom.seconds - motor) * (1 - Math.exp(-9 * dt));
    if (Math.abs(motor) < 0.01) motor = 0;
    const before = level;
    level += motor * dt;
    if (wanted !== null) {
      level += (wanted - level) * (1 - Math.exp(-10 * dt));
      if (Math.abs(wanted - level) < 0.002) { level = wanted; wanted = null; }
    }
    level = THREE.MathUtils.clamp(level, 0, full);
    if (level === before) return false;
    show();
    return true;
  }
  function show() {
    const zoom = Math.exp(level);
    world.camera.zoom = zoom;
    world.camera.updateProjectionMatrix();
    knob.style.left = `${level / full * 100}%`;
    power.textContent = `${zoom.toFixed(1)}×`;
  }
  show();

  const wave = (t, a, b, c) => (Math.sin(t * a) + Math.sin(t * b + 1.7) * 0.6 + Math.sin(t * c + 4.1) * 0.35) / 1.95;
  let yaw = null, pitch = 0, yawSpeed = 0, pitchSpeed = 0;
  let phase = 0, walk = 0, dip = 0, dipSpeed = 0, jolt = 0;

  return {
    update(dt) {
      const off = world.controls.enabled;      // كاميرا الدوران من فوق: بلا شاشة تصوير ولا زوم
      finder.hidden = rocker.hidden = off;
      const next = world.shared.age ?? null;
      if (next?.index !== age?.index) {        // كل عقد إله كاميرته: شاشتها تتبدل وياه
        age = next;
        age ? finder.dataset.age = age.index : delete finder.dataset.age;
        tick();
      }
      if (off) {
        if (level) { level = motor = 0; wanted = null; show(); return 'view'; }
        return false;
      }
      return runZoom(dt) ? 'view' : false;
    },
    focus(sharp) {
      if (calm) return;
      canvas.classList.toggle('focusing', sharp);
      af.classList.toggle('locked', sharp);
    },
    // speed بمقياس الإنسان (م/ث)، impact سرعة الهبوط، gravity نسبة لجاذبية الأرض
    rig({ dt, time, speed, grounded, impact, gravity, targetYaw, targetPitch }) {
      if (yaw === null || Math.abs(yaw - targetYaw) > 2.5) { yaw = targetYaw; pitch = targetPitch; yawSpeed = pitchSpeed = 0; }
      // يد تلحق العين: نابض يتأخر قليلاً ويتجاوز قليلاً
      const k = C.stiffness ** 2, d = 2 * C.stiffness * C.damping, steps = Math.max(1, Math.ceil(dt * 120)), h = dt / steps;
      dipSpeed -= Math.min(impact, 6) * 0.06;
      for (let i = 0; i < steps; i++) {
        yawSpeed += ((targetYaw - yaw) * k - yawSpeed * d) * h; yaw += yawSpeed * h;
        pitchSpeed += ((targetPitch - pitch) * k - pitchSpeed * d) * h; pitch += pitchSpeed * h;
        dipSpeed += (-dip * 90 - dipSpeed * 11) * h; dip += dipSpeed * h;
      }
      if (calm) { yaw = targetYaw; pitch = targetPitch; }
      // الخطوات: على القمر أبطأ وأعلى، مثل قفزات رواد الفضاء
      const float = Math.pow(gravity, 0.25);
      const goal = grounded ? Math.min(speed / 3, 1.7) : 0;
      walk += (goal - walk) * (1 - Math.exp(-7 * dt));
      const last = Math.floor(phase / Math.PI);
      phase += Math.PI * (1.1 + speed * 0.28) * float * dt * Math.min(1, walk * 3);
      if (Math.floor(phase / Math.PI) !== last && walk > 0.2) jolt = walk; // القدم تضرب الأرض
      jolt *= Math.exp(-9 * dt);
      const steady = Math.pow(world.camera.zoom, -0.55); // مثبّت الصورة: الزوم يكبّر الهزة، بس مو بالكامل
      const a = amount * walk, hit = amount * jolt, bounce = Math.abs(Math.sin(phase));
      const { tremor = 0, heave = 0 } = world.shared; // اهتزاز مكان متحرك مثل المصعد
      const shiver = amount * tremor;
      const lean = THREE.MathUtils.clamp(yawSpeed * 0.018, -0.06, 0.06) * amount;
      return {
        side: a * 0.028 * Math.sin(phase) + amount * 0.004 * wave(time, 0.9, 1.7, 2.9),
        up: a * 0.042 / float * (bounce - 0.6) + dip * amount + amount * 0.005 * Math.sin(time * 1.5)
          + amount * heave + shiver * 0.0022 * wave(time, 31, 43, 57),
        yaw: yaw + steady * (amount * 0.0055 * wave(time, 0.7, 1.9, 3.3) + a * 0.011 * wave(time, 5.1, 7.7, 12.3) + a * 0.008 * Math.sin(phase)),
        pitch: pitch + steady * (amount * 0.0045 * wave(time + 9, 0.8, 2.1, 3.7) + a * 0.010 * wave(time + 3, 4.7, 8.9, 13.1) - hit * 0.013 + dip * 0.5 * amount),
        roll: shiver * 0.0016 * wave(time + 2, 23, 37, 51) + amount * 0.006 * wave(time + 5, 0.5, 1.3, 2.3) + a * 0.017 * Math.sin(phase + 0.5) - lean,
        busy: walk > 0.05 || Math.abs(yawSpeed) + Math.abs(pitchSpeed) > 0.08 / world.camera.zoom || Math.abs(dipSpeed) > 0.03,
      };
    },
    dispose() {
      clearInterval(timer);
      events.abort();
      rocker.remove();
      world.camera.zoom = 1;
      world.camera.updateProjectionMatrix();
      finder.remove();
      canvas.classList.remove('focusing');
    },
  };
}
