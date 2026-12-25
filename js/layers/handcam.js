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
  finder.innerHTML = '<i class="grain"></i>';
  canvas.after(finder);

  const noise = Object.assign(document.createElement('canvas'), { width: 128, height: 128 });
  const pen = noise.getContext('2d'), pixels = pen.createImageData(128, 128);
  for (let i = 0; i < pixels.data.length; i += 4) {
    pixels.data.fill(Math.random() * 255, i, i + 3);
    pixels.data[i + 3] = 17;
  }
  pen.putImageData(pixels, 0, 0);
  finder.querySelector('.grain').style.backgroundImage = `url(${noise.toDataURL()})`;

  let age = null;                              // عقد المكان الي احنا بيه، من طبقة السينما

  // ---- الزوم: زر واحد يدور على الدرجات، والعدسة تنزلق بينهن. والحاسبة إلها العجلة وZ وX ----
  const events = new AbortController();
  const on = (target, type, fn, options) => target.addEventListener(type, fn, { signal: events.signal, ...options });
  let step = 0, level = 0;                     // level لوغاريتمي، حتى الانزلاق يبين متساوي
  const button = Object.assign(document.createElement('button'), { id: 'zoom', dir: 'ltr' });
  document.body.append(button);
  function choose(next) {
    step = THREE.MathUtils.clamp(next, 0, C.zoom.length - 1);
    button.textContent = `${C.zoom[step]}×`;
    button.setAttribute('aria-label', `الزوم ${C.zoom[step]}`);
  }
  choose(0);
  on(button, 'click', e => { choose((step + 1) % C.zoom.length); if (e.detail) button.blur(); });
  on(button, 'contextmenu', e => e.preventDefault());
  let wheeled = 0;
  on(canvas, 'wheel', e => {
    e.preventDefault();
    if (e.timeStamp - wheeled < 180) return;   // لوح اللمس يرسل عشرات الحركات بسحبة وحدة
    wheeled = e.timeStamp;
    choose(step - Math.sign(e.deltaY));
  }, { passive: false });
  on(window, 'keydown', e => { if (!e.repeat) { if (e.code === 'KeyZ') choose(step + 1); if (e.code === 'KeyX') choose(step - 1); } });

  function runZoom(dt) {                       // يرجع true إذا تحركت العدسة
    const goal = Math.log(C.zoom[step]);
    if (level === goal) return false;
    level += (goal - level) * (1 - Math.exp(-6 * dt));
    if (Math.abs(goal - level) < 0.002) level = goal;
    show();
    return true;
  }
  function show() {
    world.camera.zoom = Math.exp(level);
    world.camera.updateProjectionMatrix();
  }
  show();

  const wave = (t, a, b, c) => (Math.sin(t * a) + Math.sin(t * b + 1.7) * 0.6 + Math.sin(t * c + 4.1) * 0.35) / 1.95;
  let yaw = null, pitch = 0, yawSpeed = 0, pitchSpeed = 0;
  let phase = 0, walk = 0, dip = 0, dipSpeed = 0, jolt = 0;

  return {
    update(dt) {
      const off = world.controls.enabled;      // كاميرا الدوران من فوق: بلا شاشة تصوير ولا زوم
      finder.hidden = button.hidden = off;
      const next = world.shared.age ?? null;
      if (next?.index !== age?.index) {        // كل عقد إله كاميرته: حبيباتها تتبدل وياه
        age = next;
        age ? finder.dataset.age = age.index : delete finder.dataset.age;
      }
      if (off) {
        if (level) { level = 0; choose(0); show(); return 'view'; }
        return false;
      }
      return runZoom(dt) ? 'view' : false;
    },
    focus(sharp) {
      if (calm) return;
      canvas.classList.toggle('focusing', sharp);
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
      events.abort();
      button.remove();
      world.camera.zoom = 1;
      world.camera.updateProjectionMatrix();
      finder.remove();
      canvas.classList.remove('focusing');
    },
  };
}
