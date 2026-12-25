import { CONFIG } from './config.js';

/* ============================================================
   المحرك — نادراً ما تحتاج تعدّل هنا.
   ============================================================ */
export function createWorld(THREE, OrbitControls) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  let pixelRatio = Math.min(devicePixelRatio, CONFIG.quality.maxPixelRatio);
  renderer.setPixelRatio(pixelRatio);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap; // حافة ناعمة بدون تمريرات تنعيم مكلفة
  renderer.shadowMap.autoUpdate = false;
  document.body.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const backdrop = new THREE.Mesh(             // لون السماء كمجسم، حتى يحترم قناع البوابة
    new THREE.SphereGeometry(250, 16, 12),
    new THREE.MeshBasicMaterial({ side: THREE.BackSide, depthWrite: false }));
  backdrop.renderOrder = -1000;
  scene.add(backdrop);

  // الإضاءة
  const sky = new THREE.HemisphereLight();
  scene.add(sky);
  const sun = new THREE.DirectionalLight(CONFIG.color);
  const groundRadius = Math.sqrt(CONFIG.ground.area / 2); // من المركز إلى زاوية الأرضية
  const reach = groundRadius + 0.5;
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(CONFIG.quality.shadowMap);
  sun.shadow.normalBias = 0.03;
  sun.shadow.bias = -0.0006;
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.1, far: reach * 3 });
  scene.add(sun);

  // الكاميرا
  const camera = new THREE.PerspectiveCamera(CONFIG.camera.fov, 1, 0.006, 300);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0.3, 0);
  controls.enableDamping = true;
  controls.maxPolarAngle = Math.PI / 2 - 0.03; // لا تنزل تحت الأرضية
  controls.minDistance = 2;

  // سجل الطبقات
  const active = new Map();
  const asleep = new Set();                    // طبقات واقفة: موجودة بالذاكرة بس ما تتحدث ولا تنرسم
  let live = [];                               // الصاحيات بس. تنحسب إذا تغير شي، لأنها تنقرا مرات هواية بكل إطار
  const refresh = () => { live = [...active].filter(([id]) => !asleep.has(id)).map(([, layer]) => layer); };
  const defs = new Map();
  const material = (options = {}) => new THREE.MeshLambertMaterial({ color: CONFIG.color, shadowSide: THREE.FrontSide, ...options });

  let dirty = true;                            // لا نرسم إلا عند التغيير: أوفر للبطارية
  let shadowsDirty = true;
  const invalidate = () => { dirty = true; };
  controls.addEventListener('change', invalidate);

  let touched = false;
  controls.addEventListener('start', () => { touched = true; });
  function fitCamera() {                       // المسافة المناسبة لأي شاشة، طولية أو عرضية
    const v = THREE.MathUtils.degToRad(camera.fov) / 2;
    const h = Math.atan(Math.tan(v) * camera.aspect);
    const distance = (groundRadius + 0.2) / Math.sin(Math.min(v, h));
    controls.maxDistance = distance * 2;
    camera.position.set(...CONFIG.camera.direction).setLength(distance).add(controls.target);
  }
  function resize() {
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    if (controls.enabled && !touched) fitCamera();
    for (const { hooks } of live) hooks.resize?.();
    invalidate();
  }
  addEventListener('resize', resize);

  // أثناء الحركة: دقة تناسب سرعة الجهاز، تنزل وتصعد. وعند الوقوف: دقة كاملة حتى تنقرا الكتابة
  const Q = CONFIG.quality, sharp = pixelRatio;
  let moving = pixelRatio, ceiling = sharp, frames = 0, elapsed = 0, still = 0, focused = false;
  function setRatio(value) {
    if (Math.abs(value - pixelRatio) < 0.01) return;
    pixelRatio = value;
    renderer.setPixelRatio(value);
    invalidate();
  }
  function adaptQuality(dt, busy) {
    still = busy ? 0 : still + dt;
    const nowFocused = still > Q.stillAfter;
    if (nowFocused !== focused) {
      focused = nowFocused;
      for (const { hooks } of live) hooks.focus?.(focused);
    }
    if (focused) { frames = elapsed = 0; setRatio(sharp); return; }
    setRatio(moving);
    if (!busy || dt > 0.25) return;            // توقف أو رجوع من تبويب ثاني، مو بطء
    elapsed += dt;
    if (++frames < 40) return;
    const average = elapsed / frames;
    frames = elapsed = 0;
    if (average > Q.slowFrame && moving > Q.minPixelRatio) {
      ceiling = moving * 0.95;                 // هذي الدقة ثقيلة على الجهاز، ما نرجعلها
      moving = Math.max(Q.minPixelRatio, moving * 0.82);
    } else if (average < Q.fastFrame) moving = Math.min(ceiling, sharp, moving * 1.12);
    setRatio(moving);
  }

  const ray = new THREE.Raycaster();
  const world = {
    THREE, scene, camera, controls, renderer, sun, invalidate,
    gravity: 0,
    era: 0,                                    // يزيد كلما تبدل العالم
    onChange: () => {},
    shared: {},                                // لوحة مشتركة تحچي بيها الطبقات ويا بعضها
    setEnvironment(env) {
      world.era++;
      world.gravity = env.gravity;
      backdrop.material.color.set(env.background);
      renderer.setClearColor(env.background);
      sky.color.set(env.sky.top);
      sky.groundColor.set(env.sky.bottom);
      sky.intensity = env.sky.intensity;
      sun.intensity = env.sun.intensity;
      sun.position.set(...env.sun.position).setLength(reach * 1.5); // الاتجاه هو المهم، والمسافة تتبع حجم الأرضية
      shadowsDirty = true;
      invalidate();
    },
    enclosure() {                              // المكان المغلق الذي بداخله اللاعب، إن وجد
      for (const { hooks } of live) { const e = hooks.enclosure?.(); if (e) return e; }
      return null;
    },
    rig() {
      for (const { hooks } of live) if (hooks.rig) return hooks.rig;
      return null;
    },
    tap(x, y) {                                // لمسة على الصورة (من -١ إلى ١): أول طبقة إلها شي بهالمكان تاخذها
      ray.setFromCamera(new THREE.Vector2(x, y), camera);
      for (const { hooks } of live) if (hooks.tap?.(ray)) return true;
      return false;
    },
    currentGravity: () => world.enclosure()?.gravity ?? world.gravity,
    floorAt(x, z) {                            // أعلى أرض غير مستوية بهذي النقطة
      const enclosed = world.enclosure();
      if (enclosed) return enclosed.floor(x, z);
      let y = -Infinity;
      for (const { hooks } of live) if (hooks.floor) y = Math.max(y, hooks.floor(x, z));
      return y;
    },
    bounds() {
      if (world.enclosure()) return Infinity;
      let limit = Infinity;
      for (const { hooks } of live) limit = Math.min(limit, hooks.bounds ?? Infinity);
      return limit;
    },
    register(def) {
      if (defs.has(def.id)) throw new Error(`الطبقة "${def.id}" مسجلة مسبقاً`);
      defs.set(def.id, def);
      if (def.enabled !== false) world.enable(def.id);
    },
    isEnabled: id => active.has(id),
    useOrbit(on) {                             // تبديل بين كاميرا الدوران وكاميرا طبقة أخرى
      controls.enabled = on;
      if (!on) return;
      camera.fov = CONFIG.camera.fov;
      camera.updateProjectionMatrix();
      touched = false;
      fitCamera();
    },
    solidBoxes() {                             // صناديق التصادم لكل الأجسام الصلبة الشغالة
      const enclosed = world.enclosure();
      if (enclosed) return enclosed.boxes;
      const boxes = [];
      for (const { hooks } of live)
        for (const mesh of hooks.solids ?? []) {
          if (mesh.isBox3) { boxes.push(mesh); continue; }
          const box = new THREE.Box3().setFromObject(mesh);
          if (box.max.y - box.min.y < 0.2) box.min.y = box.max.y - 0.2; // سماكة للأسطح الرقيقة
          boxes.push(box);
        }
      return boxes;
    },
    get: id => active.get(id)?.group,          // للوصول إلى طبقة من طبقة أخرى
    enable(id) {
      if (active.has(id)) return;
      const def = defs.get(id);
      if (def.slot) for (const other of defs.values()) if (other.slot === def.slot) world.disable(other.id);
      const group = new THREE.Group();
      group.name = id;
      const hooks = def.build({ THREE, group, material, CONFIG, world, assets: def.assets }) ?? {};
      scene.add(group);
      active.set(id, { group, hooks });
      refresh();
      hooks.resize?.();
      shadowsDirty = true;
      invalidate();
    },
    disable(id) {
      const layer = active.get(id);
      if (!layer) return;
      layer.hooks.dispose?.();
      layer.group.traverse(o => {
        o.geometry?.dispose();
        [o.material].flat().forEach(m => m?.dispose());
      });
      scene.remove(layer.group);
      active.delete(id);
      refresh();
      shadowsDirty = true;
      invalidate();
    },
    suspend(ids) { ids.forEach(id => asleep.add(id)); refresh(); },
    retire(ids) {                              // حذف نهائي: مرحلة خلصت، وصورها تطلع من الذاكرة
      for (const id of ids) {
        const def = defs.get(id);
        if (!def) continue;
        world.disable(id);
        Object.values(def.assets ?? {}).flat().forEach(file => file?.close?.());
        def.assets = null;
        defs.delete(id);
      }
      world.onChange();
    },
    toggle(id) { active.has(id) ? world.disable(id) : world.enable(id); world.onChange(); },
    start() {
      const clock = new THREE.Clock();
      let sinceAmbient = 0;
      renderer.setAnimationLoop(() => {
        const raw = clock.getDelta();
        const dt = Math.min(raw, 0.1);
        let busy = false, ambient = false;
        for (const { hooks } of live)
          {
            const result = hooks.update ? hooks.update(dt, clock.elapsedTime) : false;
            if (result === false) continue;
            if (result === 'ambient') { ambient = true; continue; }
            dirty = busy = true;
            if (result !== 'view') shadowsDirty = true;
          }
        if (controls.enabled) controls.update();
        if (controls.enabled && dirty) busy = true;
        adaptQuality(raw, busy);
        sinceAmbient += raw;
        if (ambient && sinceAmbient > 0.04) dirty = true; // حركة الخلفية تكفيها ٢٥ لقطة بالثانية
        if (!dirty) return;
        sinceAmbient = 0;
        renderer.shadowMap.needsUpdate = shadowsDirty;
        dirty = shadowsDirty = false;
        const special = live.find(layer => layer.hooks.render);
        if (special) special.hooks.render(renderer); else renderer.render(scene, camera);
      });
    },
  };
  world.setEnvironment(CONFIG.worlds.white);
  resize();
  return world;
}
