import { fetchAsset, fetchSound } from '../assets.js';
import { createSchoolSound } from '../sound.js';
import { createPortal, picture, progress, unpack } from '../baked.js';

/* ---------- طبقة المدرسة: المرحلة الثالثة ----------
   باب آخر الدرج هو باب غرفة المعلمين. تطلع منه للممر الواسع، وينسد وراك، ووياه تنحذف المحطة من الذاكرة.
   المحاور بمتر بشري (tools/school): x=0 نص الممر، z=0 حائط الضلع الوسط على الساحة، والساحة بالسالب. */
const FILES = ['school.json', 'light.jpg', 'court0.jpg', 'court1.jpg', 'court2.jpg', 'art.jpg', 'wall.jpg', 'yard.jpg', 'floor.jpg', 'paint.jpg', 'brick.jpg'];
const SOUNDS = ['laughs.mp3', 'laughs.json'];
const HAZE = [0.74, 0.75, 0.70];

export async function loadSchool(step = () => {}) {
  let done = 0; const all = FILES.length + 1, tick = file => { step(++done, all); return file; };
  const [files, laughs] = await Promise.all([
    Promise.all(FILES.map(name => fetchAsset(name === 'paint.jpg' ? 'station/paint.jpg' : `school/${name}`).then(tick))),
    Promise.all([fetchSound(`school/${SOUNDS[0]}`), fetchAsset(`school/${SOUNDS[1]}`)]).then(tick, () => null), // الصوت إذا ما وصل، المدرسة تفتح بدونه
  ]);
  return { files, laughs };
}

export function buildSchool({ THREE, CONFIG, world, assets }) {
  const { camera, renderer } = world, s = CONFIG.human.height / 1.75, resumed = !!assets, { clamp } = THREE.MathUtils;
  const sound = createSchoolSound(CONFIG.school.sound);
  const scene = new THREE.Scene(), root = new THREE.Group(), trash = [];
  const keep = thing => { trash.push(thing); return thing; };
  scene.background = new THREE.Color(...HAZE);
  root.scale.setScalar(s);
  scene.add(root);

  // ================= الخامة =================
  const shared = { eye: { value: new THREE.Vector3() }, stage: { value: new THREE.Matrix4() }, sun: { value: new THREE.Vector3() }, iris: { value: 1.8 }, time: { value: 0 } };
  const COMMON = `
    uniform vec3 eye, sun; uniform float iris;
    vec3 sky(vec3 d) { float h = clamp(d.y, 0., 1.), k = max(dot(d, sun), 0.); return mix(vec3(${HAZE}), vec3(.27, .46, .74), pow(h, .55)) + vec3(1., .9, .7) * (.22 * pow(k, 14.) + 3. * smoothstep(.9994, .9998, k)); }
    vec4 show(vec3 c, vec3 p) {               // غبرة خفيفة تبلع البعيد، ثم البؤبؤ، ثم صيغة العرض
      vec3 d = p - eye; float far = length(d); c = mix(c, vec3(${HAZE}), .72 * (1. - exp(-max(far - 24., 0.) * .013))) * iris;
      c = min(c, vec3(.8)) + (1. - exp(-max(c - .8, 0.) * 2.)) * .2;
      return vec4(mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c)), 1.);
    }`;
  const VERTEX = `
    attribute vec4 paint; attribute vec4 facing; attribute vec2 spot; uniform mat4 stage;
    varying vec2 vUv, vS; varying vec4 vC; varying vec3 vP, vN;
    void main() { mat4 m = stage * modelMatrix; vUv = uv; vS = spot; vC = paint; vP = (m * vec4(position, 1.)).xyz; vN = mat3(m) * facing.xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
  const skin = (map, light) => keep(new THREE.ShaderMaterial({
    defines: light ? { BAKED: 1 } : {},
    uniforms: { map: { value: map }, light: light ?? { value: null }, ...shared },
    vertexShader: VERTEX,
    fragmentShader: `
      uniform sampler2D map, light; varying vec2 vUv, vS; varying vec4 vC; varying vec3 vP, vN;${COMMON}
      void main() {
        vec3 c = texture2D(map, vUv).rgb * vC.rgb * vC.rgb * 2.;
        #ifdef BAKED
        vec3 l = texture2D(light, vS).rgb; c *= l * l * 2.;
        #endif
        c *= vec3(1.07, 1., .89);               // دفو الظهر
        if (vC.a > .02) {                       // دهن وكاشي ممسوح: لمعة من السماء، أقوى بالزاوية المايلة
          vec3 n = normalize(vN), look = normalize(vP - eye); float f = (.02 + .10 * vC.a) + .55 * vC.a * pow(1. - clamp(-dot(look, n), 0., 1.), 4.);
          c = mix(c, vec3(.62, .64, .62) * clamp(dot(c, vec3(.9)) + .04, 0., 1.), f);
        }
        gl_FragColor = show(c, vP);
      }`,
  }));
  const dome = new THREE.Mesh(keep(new THREE.SphereGeometry(200, 24, 12)), keep(new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: shared,
    vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 vP;${COMMON} void main() { vec3 d = normalize(vP); gl_FragColor = show(sky(d), eye + d); }`,
  })));
  dome.renderOrder = -1; dome.frustumCulled = false;
  root.add(dome);

  // ================= التحميل =================
  let state = 'none', retry = 0, disposed = false, data, courts, courtLight = { value: null }, bags, roll, net, leaf, shut, walls = [], act = 0;
  async function load() {
    state = 'loading';
    try { const got = await loadSchool(); if (!disposed) raise(got); }
    catch (error) { state = 'failed'; retry = performance.now() + 4000; console.warn('المدرسة ما تحملت', error); }
  }
  function add(packed, set, parent = root) {
    const { whole, unit } = unpack(THREE, packed), mesh = new THREE.Mesh(keep(whole), set);
    mesh.scale.setScalar(unit); mesh.frustumCulled = false; parent.add(mesh);
    return mesh;
  }
  function raise({ files: [place, light, court0, court1, court2, art, ...tiled], laughs }) {
    data = place;
    const maps = [keep(picture(THREE, art, false)), ...tiled.map(image => keep(picture(THREE, image, true)))]; // ٠ أطلس، ١ بياض، ٢ صبة، ٣ كاشي، ٤ دهن، ٥ طابوق
    const main = { value: keep(picture(THREE, light, null)) }, plain = maps.map(map => skin(map));
    courts = [court0, court1, court2].map(image => keep(picture(THREE, image, null)));
    courts.forEach(map => renderer.initTexture(map)); // حتى التبديل يصير بلا قطعة
    add(place.big, maps.map(map => skin(map, main))); add(place.small, plain); add(place.court, maps.map(map => skin(map, courtLight)));
    bags = add(place.bags, plain); roll = add(place.roll, plain);
    shared.sun.value.set(...place.sun).normalize();
    leaf = new THREE.Group(); root.add(leaf);  // دفة باب غرفة المعلمين. مفصلها على جهة البوابة، وتنفتح للممر
    leaf.position.set(place.door[0] - 0.1, 0, place.door[2] + place.wide / 2);
    leaf.rotation.y = Math.PI / 2;
    add(place.leaf, plain, leaf);
    const behind = new THREE.Mesh(keep(new THREE.PlaneGeometry(1.1, 2.2)), keep(new THREE.MeshBasicMaterial({ color: 0x050606 }))); // بعد ما ينسد: ظلمة ورا شگوگ الدفة
    behind.rotation.y = Math.PI / 2; behind.position.set(place.door[0] - 0.2, 1.05, place.door[2]); shut = behind; root.add(behind);
    weave();
    sound.voices(laughs);
    stageOf(0);
    state = 'ready';
  }
  function weave() {                            // الشبكة: خيوط مرسومة بالخامة، لأن الهوا يحركها
    const [x, z] = data.net, sheet = keep(new THREE.PlaneGeometry(2 * x, 1, 48, 6));
    net = new THREE.Mesh(sheet, keep(new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: shared, alphaToCoverage: true,
      vertexShader: `varying vec2 vUv; varying vec3 vP; uniform float time; uniform mat4 stage;
        void main() { vUv = uv; vec3 p = position; float hang = sin(uv.x * 3.1416); p.y -= .07 * hang; p.z += hang * (1.2 - uv.y) * (.05 * sin(time * 1.3 + uv.x * 5.) + .025 * sin(time * 2.9 + uv.x * 13.)); vP = (stage * modelMatrix * vec4(p, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
      fragmentShader: `varying vec2 vUv; varying vec3 vP;${COMMON}
        void main() {
          vec2 q = vec2(vUv.x * ${(2 * x / 0.1).toFixed(1)}, vUv.y * 10.), w = fwidth(q), g = abs(fract(q) - .5); float thin = .06;
          vec2 line = clamp((g - .5 + thin + w * .5) / max(w, vec2(1e-4)), 0., 1.) * min(vec2(1.), thin * 2. / max(w, vec2(1e-4)) + .25);
          float tape = step(.93, vUv.y) + step(vUv.y, .025) * .8, a = max(max(line.x, line.y), tape);
          if (a < .12) discard;
          vec4 c = show(tape > .5 ? vec3(.80, .77, .68) : vec3(.07, .075, .07), vP); gl_FragColor = vec4(c.rgb, a);
        }`,
    })));
    net.position.set(0, 1.79, z); net.frustumCulled = false;
    root.add(net);
  }
  /* الأدوار: ٠ الشبكة مرفوعة، ١ انشالت، ٢ انلفت بغرفة الرياضة ودگ الجرس، والجنط مصفوفة. ما ننبه على ولا وحدة. */
  function stageOf(n) {
    act = n;
    net.visible = n === 0; roll.visible = n > 0; bags.visible = n === 2;
    courtLight.value = courts[n];
    if (inside) walls = place();
    world.invalidate();
  }

  // ================= المكان =================
  const here = new THREE.Vector3(), corner = new THREE.Vector3(), ahead = new THREE.Vector3();
  const aim = () => { root.updateMatrixWorld(true); shared.stage.value.copy(root.matrixWorld).invert(); };
  const local = () => here.copy(camera.position).applyMatrix4(shared.stage.value);
  const boxed = ([x0, x1, y0, y1, z0, z1]) => { const box = new THREE.Box3(); for (const p of [[x0, y0 <= 0 ? -3 : y0, z0], [x1, y1, z1]]) box.expandByPoint(corner.set(...p).applyMatrix4(root.matrixWorld)); return box; };
  const place = () => {
    const [dx, , dz] = data.door, w = data.wide / 2;
    // الغرف المقفولة كتلة وحدة، والي يعبر الباب يمر من داخلها: نفتح بيها مكان الباب، وإلا ينذب برّه الحيطان
    const list = data.solids.flatMap(([x0, x1, y0, y1, z0, z1]) => (x1 === dx && z0 < dz && z1 > dz
      ? [[x0, x1, y0, y1, z0, dz - w], [x0, x1, y0, y1, dz + w, z1], [x0, dx - 1.2, y0, y1, dz - w, dz + w]] : [[x0, x1, y0, y1, z0, z1]])).map(boxed);
    if (bags.visible) { const [x0, x1, z0, z1] = data.rows, [lines, gap] = data.gap; for (let i = 0; i < lines; i++) { const x = (i - (lines >> 1)) * gap; list.push(boxed([Math.max(x0, x - 0.2), Math.min(x1, x + 0.2), -1, 0.25, z0, z1])); } }
    return list;
  };
  const ground = (x, z) => (Math.abs(x) < data.yard && z < -3) || z < data.end ? -data.drop : 0;
  const rooms = () => Object.entries(data.open).map(([key, [side, k]]) => ({ key, side, z1: -3.5 - k * data.room, z0: -3.5 - (k + 1) * data.room }));
  const within = p => rooms().find(({ side, z0, z1 }) => p.x * side > data.wing + 0.3 && p.z > z0 && p.z < z1)?.key ?? null;
  function unseen(x, z, wide) {                 // المكان بعيد عن عين اللاعب؟ نبدّل بهالوقت بس
    camera.getWorldDirection(ahead).transformDirection(shared.stage.value); ahead.y = 0; ahead.normalize();
    corner.set(x - here.x, 0, z - here.z); const far = corner.length(); corner.normalize();
    return Math.acos(clamp(ahead.dot(corner), -1, 1)) > camera.aspect * 0.55 + 0.5 + Math.atan(wide / far);
  }

  // ================= الباب =================
  let inside = false, swing = 0, want = false, back = -9, stay = 0, room = null, rang = false;
  const seen = new Set(), exit = () => world.shared.station?.exit;
  const portal = keep(createPortal(THREE, world));
  const draw = () => { shared.eye.value.copy(local()); renderer.render(scene, camera); };
  function hinge() { leaf.rotation.y = Math.PI / 2 - swing * 1.75; shut.visible = !swing; }
  function crossing() {                         // احنا بالدرج، والمدرسة تبين من الفتحة
    const door = exit();
    if (!swing) { door.draw(); return; }
    portal.paint(door.hole, draw); door.over(portal);
  }
  function stairs(dt) {
    const door = exit();
    if (!door?.climb) return false;
    if (state === 'none' || state === 'failed' && performance.now() > retry) { if (door.climb > 0.15) load(); return false; } // نحملها وهو يصعد
    if (state !== 'ready') return false;
    door.push ??= () => { if (want) return true; want = true; door.place(root, data.door); aim(); door.open(true); door.painted = crossing; sound.unlock(); sound.latch(); return true; };
    if (!want) return false;
    const was = swing; swing = clamp(swing + dt / 1.5, 0, 1); hinge(); sound.near(swing);
    shared.iris.value = 1.8;
    if (local().x > data.door[0] - 0.12 && swing > 0.5) { enter(); return 'view'; }
    return was !== swing ? 'view' : 'ambient';
  }
  function enter() {
    inside = true; back = -9; walls = place();
    const door = exit();
    if (door) { door.leave(); world.suspend(['station']); }
    sound.enter(); progress.at = 'school';
  }
  function behind(dt) {                         // تنسد وراه، وهنا تنحذف المحطة
    if (!swing) return false;
    back = Math.max(back, Math.min(here.x - 0.4, data.door[0]));
    if (here.x < data.door[0] + 1.25 && Math.abs(here.z - data.door[2]) < 1.5) return false; // ينتظره يبتعد عن الدفة
    swing = Math.max(0, swing - dt / 1.2); hinge();
    if (!swing) { sound.shut(); world.retire(['station']); }
    return true;
  }

  // ================= الدوام =================
  function lesson(dt) {
    const now = within(here);
    if (now !== room) { if (now) stay = 0; room = now; }
    if (now) { stay += dt; if (stay > 1.5) seen.add(now); }
    // ثاني صف: وهو جوّه وعينه مو على الساحة، تنشال الشبكة
    if (act === 0 && seen.has('a') && seen.has('b') && unseen(0, data.net[1], data.net[0])) stageOf(1);
    if (act === 1 && now === 'gym') {
      if (stay > 5 && !rang) { rang = true; sound.bell(); }
      if (rang && stay > 9 && unseen(0, -11.5, 7)) stageOf(2);
    }
  }
  const LOCKED = [[-15, -7], [-15, -14], [-15, -28], [15, -7], [15, -21], [15, -28], [15, -35], [-2.5, 5.6], [2.5, 2.2], [2.5, 5.6]];
  let laughAt = null, pause = 14;
  function laugh(dt) {                          // ورا باب مقفول بعيد، وتسكت من تقترب
    if (laughAt) { const near = Math.hypot(here.x - laughAt[0], here.z - laughAt[1]); if (near < 5) { sound.quiet(); laughAt = null; pause = 25; } else sound.aim(...bearing(laughAt), near); }
    pause -= dt;
    if (pause > 0) return;
    const far = act === 2 ? [[0, 6.4], [-15, -7], [15, -7]] : LOCKED, able = far.filter(([x, z]) => { const d = Math.hypot(here.x - x, here.z - z); return d > 9 && d < 34; });
    if (!able.length) { pause = 4; return; }
    laughAt = able[Math.floor(Math.random() * able.length)];
    const long = sound.laugh(...bearing(laughAt), Math.hypot(here.x - laughAt[0], here.z - laughAt[1]), act === 2 ? 0.7 : 1);
    pause = (long || 3) + (act === 2 ? 34 : 24) + Math.random() * 22;
    setTimeout(() => { laughAt = null; }, (long || 0) * 1000);
  }
  function bearing([x, z]) { camera.getWorldDirection(ahead).transformDirection(shared.stage.value); const a = Math.atan2(x - here.x, -(z - here.z)) - Math.atan2(ahead.x, -ahead.z); return [Math.sin(a), Math.cos(a)]; }

  // ================= اللمس =================
  const doors = () => { const list = [[-data.passage, 2.2], [-data.passage, 5.6], [data.passage, 2.2], [data.passage, 5.6]]; for (const side of [-1, 1]) for (let k = 0; k < 5; k++) if (!rooms().some(r => r.side === side && r.z1 === -3.5 - k * data.room)) list.push([side * data.wing, -3.5 - k * data.room - 0.95]); return list; };
  const reach = () => { local(); return inside ? doors().find(([x, z]) => Math.hypot(here.x - x, here.z - z) < 2.2) : null; };
  function tap(ray) {
    if (!inside) return false;
    const line = ray.ray.clone().applyMatrix4(shared.stage.value); local();
    const hits = (x0, x1, y0, y1, z0, z1) => line.intersectsBox(new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1)));
    for (const [x, z] of doors()) if (Math.hypot(here.x - x, here.z - z) < 2.4 && hits(x - 0.25, x + 0.25, 0, data.high, z - 0.5, z + 0.5)) { sound.rattle(); return true; }
    if (here.z > data.deep - 2.4 && hits(-data.passage, data.passage, 0, 3.2, data.deep, data.deep + 0.1)) { sound.chain(); return true; }
    return false;
  }
  const onKey = e => { sound.unlock(); if (e.code === 'KeyE' && !e.repeat && !world.controls.enabled && reach()) sound.rattle(); };
  const unlock = () => { if (inside || swing) sound.unlock(); };
  addEventListener('keydown', onKey); addEventListener('pointerdown', unlock);

  if (resumed) {
    aim(); raise(assets);
    world.shared.spawn = { x: (data.door[0] + 1.1) * s, z: data.door[2] * s, yaw: -Math.PI / 2 };
    enter();
  }
  world.shared.school = {
    get state() { local(); return { state, inside, act, room, swing, x: here.x, y: here.y, z: here.z, iris: shared.iris.value, seen: [...seen], rang, sound: sound.state }; }, // للفحص
    root, laugh: () => { pause = 0; }, set: n => stageOf(n),
  };

  return {
    get render() {
      if (!inside) return null;
      return () => {
        if (swing && exit()) { portal.paint(exit().hole, exit().draw); shared.eye.value.copy(local()); portal.over(scene); } else draw();
      };
    },
    update(dt, time) {
      shared.time.value = time;
      if (!inside) return stairs(dt);
      local();
      let moved = behind(dt); lesson(dt); laugh(dt);
      // البؤبؤ: داخل الصف يتوسع والساحة تبيضّ من الشباك، وبرّه يضيق
      const shade = room ? 3 : Math.abs(here.x) < data.passage && here.z > 0 ? 1.8 : ground(here.x, here.z) < 0 ? 1.06 : 1.35, was = shared.iris.value;
      shared.iris.value += (shade - was) * (1 - Math.exp(-dt * 1.6));
      if (Math.abs(shade - was) > 0.004) moved = true;
      sound.place(room ? 0.35 : 1, Math.hypot(here.x - data.pole[0], here.z - data.pole[1]));
      return moved ? 'view' : act === 0 && !room ? 'ambient' : false;
    },
    tap,
    enclosure() {
      if (!inside) return null;
      return {
        gravity: CONFIG.worlds.white.gravity,
        floor: (x, z) => { corner.set(x, 0, z).applyMatrix4(shared.stage.value); return root.position.y + ground(corner.x, corner.z) * s; },
        get boxes() { const [x, , z] = data.door; return [...walls, boxed(swing ? [x - 2, Math.max(x - 0.8, back), -1, 9, z - 0.5, z + 0.5] : [x - 1, x - 0.02, -1, 9, z - 0.5, z + 0.5])]; },
      };
    },
    dispose() {
      disposed = true;
      const door = exit(); if (door) { door.push = door.painted = null; door.open(false); }
      world.shared.school = null;
      removeEventListener('keydown', onKey); removeEventListener('pointerdown', unlock);
      trash.forEach(thing => thing.dispose()); sound.dispose();
    },
  };
}
