import { fetchAsset } from '../assets.js';
import { createStationSound } from '../sound.js';

/* ---------- طبقة المحطة: المرحلة الثانية ----------
   باب القاعة الجانبي يطلّعك من قطار مترو. تستدير فيروح القطار، ووياه ينحذف كل العالم القديم من الذاكرة.
   المحاور بمتر بشري (tools/station): x=0 حافة الرصيف، z=0 باب القطار، والسكة بالسالب. */
const FILES = ['station.json', 'train.json', 'light.jpg', 'art.jpg', 'tile.jpg', 'floor.jpg', 'rough.jpg', 'paint.jpg'];
const OLD = ['cinema', 'elevator', 'door', 'moon', 'ground'];
const CARS = [-1, 0, 1, 2, 3], CAR = 16.1, OPEN = 0.6;  // خمس عربات، الي نزلت منها رقم ٠
const LANE = [6.15, 0.6];                       // وين تبدي ذراع البوابة تتحرك، وكم متر
const SAVED = 'room-on-the-moon.stage';

export const progress = {                       // المتصفح يگدر يمنع الحفظ، واللعبة تشتغل بدونه
  get at() { try { return localStorage.getItem(SAVED); } catch { return null; } },
  set at(stage) { try { stage ? localStorage.setItem(SAVED, stage) : localStorage.removeItem(SAVED); } catch { /* بلا حفظ */ } },
};
export async function loadStation(step = () => {}) {
  let done = 0;
  return Promise.all(FILES.map(name => fetchAsset(`station/${name}`).then(file => { step(++done, FILES.length); return file; })));
}

export function buildStation({ THREE, CONFIG, world, assets }) {
  const { camera, renderer } = world, s = CONFIG.human.height / 1.75, resumed = !!assets;
  const sound = createStationSound(CONFIG.station.sound);
  const scene = new THREE.Scene(), root = new THREE.Group();
  scene.background = new THREE.Color(0);
  scene.add(root);
  root.scale.setScalar(s);
  const trash = [];
  const keep = thing => { trash.push(thing); return thing; };

  // ================= الخامة =================
  /* لون × ضوء مخبوز. facing.w: فوق الصفر = يضوّي وحده، و-١ = جسم القطار من برّه، ضوؤه ينحسب حي لأنه يتحرك. */
  const shared = {
    env: { value: null }, eye: { value: new THREE.Vector3() }, ready: { value: 0 }, raw: { value: 0 }, light: { value: null },
    stage: { value: new THREE.Matrix4() }, train: { value: new THREE.Vector2(0, 0) }, // مكان القطار، وقوة ضوا شبابيكه
  };
  const skin = (map, baked) => keep(new THREE.ShaderMaterial({
    defines: baked ? { BAKED: 1 } : {},
    uniforms: { map: { value: map }, ...shared },
    vertexShader: `
      attribute vec4 paint; attribute vec4 facing; attribute vec2 spot; uniform mat4 stage;
      varying vec2 vUv, vS; varying vec4 vC; varying vec3 vP, vN; varying float vB;
      void main() {
        vec4 p = vec4(position, 1.); vec3 n = facing.xyz;
        #ifdef USE_INSTANCING
        p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
        #endif
        mat4 m = stage * modelMatrix;
        vUv = uv; vS = spot; vC = paint; vB = facing.w * 3.175; vP = (m * p).xyz; vN = mat3(m) * n;
        gl_Position = projectionMatrix * modelViewMatrix * p;
      }`,
    fragmentShader: `
      uniform sampler2D map, light; uniform samplerCube env; uniform vec3 eye; uniform vec2 train; uniform float raw, ready;
      varying vec2 vUv, vS; varying vec4 vC; varying vec3 vP, vN; varying float vB;
      void main() {
        vec3 n = normalize(vN), c = texture2D(map, vUv).rgb * vC.rgb * vC.rgb * 2.0;
        if (vB > .01) c *= vB;
        else if (vB < -1.) {                    // القطار من برّه: صف الفلورسنت يمر عليه وهو يمشي
          vec3 d = vec3(2.75, 3., vP.z) - vP; float lamp = (.8 + .2 * cos(vP.z * 2.0614)) * smoothstep(17.5, 12., abs(vP.z));
          c *= .02 + lamp * (.07 + 1.9 * max(0., dot(n, normalize(d))) / (1. + .16 * dot(d, d)));
        } else {
          #ifdef BAKED
          vec3 l = texture2D(light, vS).rgb; vec3 lit = c * l * l * 2.0;
          #else
          vec3 lit = c;
          #endif
          if (train.y > 0.) {                   // شبابيك القطار تركض على الحيطان والأعمدة
            float z = vP.z - train.x, side = vP.x > -1.36 ? vP.x + .05 : -2.67 - vP.x, d = max(side, 0.);
            float inside = smoothstep(${(CARS[0] * CAR - 9).toFixed(1)}, ${(CARS[0] * CAR - 6).toFixed(1)}, z) * smoothstep(${(CARS[4] * CAR + 9).toFixed(1)}, ${(CARS[4] * CAR + 6).toFixed(1)}, z);
            float row = .5 + .5 * cos(z * 4.13), wide = smoothstep(.3, 4.5, d);
            float pour = mix(smoothstep(.25, .75, row), .55, wide) * mix(1. - .7 * smoothstep(6.6, 7.8, abs(mod(z + ${(CAR / 2).toFixed(2)}, ${CAR.toFixed(1)}) - ${(CAR / 2).toFixed(2)})), .9, wide);
            vec3 to = normalize(vec3(vP.x > -1.36 ? -d - .1 : d + .1, 1.35 - vP.y, 0.));
            vec3 base = c;
            #ifndef BAKED
            base = min(c, vec3(.25));
            #endif
            lit += base * train.y * inside * pour * max(0., dot(n, to)) * step(0., side + .1) / (.7 + d * d * .22) * vec3(1., .97, .88) * smoothstep(-.9, .1, vP.y);
          }
          c = lit;
        }
        float a = vC.a * ready;
        if (a > .02 && vB <= .01) {
          vec3 look = normalize(vP - eye), r = reflect(look, n), hit = r;
          if (vP.x < 5.02) { vec3 far = max((vec3(5., 3.1, 17.) - vP) / r, (vec3(-12.4, 0., -17.) - vP) / r); hit = vP + r * max(0., min(min(far.x, far.y), far.z)) - vec3(2.6, 1.5, 0.); }
          float metal = smoothstep(.6, .8, a), base = mix(.02 + a * .10, a, metal), f = base + (1. - base) * pow(1. - clamp(-dot(look, n), 0., 1.), 5.) * mix(min(1., a * 1.3), 1., metal);
          vec3 tone = c / max(max(c.r, c.g), max(c.b, .02));
          float here = mix(1., clamp(dot(c, vec3(.5)) * 3. + .1, 0., 1.), .85); // مكان مظلم ما يعكس ضوا مو عنده
          float brushed = step(vB, -1.); f *= 1. - .5 * brushed; // ستيل القطار مفروك بالفرشاة: يلمع بلا ما يصير مراية
          c = mix(c, textureLod(env, hit, (1. - a) * 4.6 + brushed * 3.2).rgb * mix(vec3(1.), tone, metal) * here, f);
        }
        c *= smoothstep(62., 30., abs(vP.z));   // النفق يبلع كل شي
        vec3 shown = mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c));
        gl_FragColor = vec4(raw > .5 ? c : shown, 1.);
      }`,
  }));

  // ================= التحميل =================
  let state = 'none', retry = 0, disposed = false, data = null, skins, cars, leafs, arms = [], solids = [];
  async function load() {
    state = 'loading';
    try { const files = await loadStation(); if (!disposed) raise(files); }
    catch (error) { state = 'failed'; retry = performance.now() + 4000; console.warn('المحطة ما تحملت', error); }
  }
  const picture = (image, repeat) => {
    const map = keep(new THREE.Texture(image));
    Object.assign(map, { flipY: false, anisotropy: 4, needsUpdate: true });
    if (repeat) map.wrapS = map.wrapT = THREE.RepeatWrapping;
    if (repeat !== null) map.colorSpace = THREE.SRGBColorSpace;
    else map.generateMipmaps = false, map.minFilter = THREE.LinearFilter;
    return map;
  };
  function unpack({ vertices: n, groups, unit, light, base64 }, parent, count = 0) {
    const bin = Uint8Array.from(atob(base64), c => c.charCodeAt(0)).buffer, whole = keep(new THREE.BufferGeometry());
    whole.setAttribute('position', new THREE.BufferAttribute(new Int16Array(bin, 0, n * 4), 4));
    whole.setAttribute('facing', new THREE.BufferAttribute(new Int8Array(bin, n * 8, n * 4), 4, true));
    whole.setAttribute('paint', new THREE.BufferAttribute(new Uint8Array(bin, n * 12, n * 4), 4, true));
    whole.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(bin, n * 16, n * 2), 2));
    if (light) whole.setAttribute('spot', new THREE.BufferAttribute(new Uint16Array(bin, n * 24, n * 2), 2, true));
    whole.setIndex(new THREE.BufferAttribute(new Uint32Array(bin, n * (light ? 28 : 24)), 1));
    let start = 0;
    groups.forEach((size, k) => { if (size) whole.addGroup(start, size, k); start += size; });
    const mesh = count ? new THREE.InstancedMesh(whole, skins.map(pair => pair[0]), count) : new THREE.Mesh(whole, skins.map(pair => pair[+!!light]));
    mesh.scale.setScalar(unit);
    mesh.frustumCulled = false;
    parent.add(mesh);
    if (count) { keep(mesh); CARS.forEach((k, i) => mesh.setMatrixAt(i, new THREE.Matrix4().makeTranslation(0, 0, k * CAR / unit))); }
    return mesh;
  }
  const train = new THREE.Group();
  function raise([place, wagon, light, art, ...tiled]) {
    data = place;
    shared.light.value = picture(light, null);
    skins = [picture(art, false), ...tiled.map(image => picture(image, true))].map(map => [skin(map, false), skin(map, true)]);
    unpack(place.big, root); unpack(place.small, root);
    root.add(train);
    unpack(wagon.body, train, CARS.length);
    leafs = [unpack(wagon.near, train, CARS.length), unpack(wagon.far, train, CARS.length)];
    solids = place.solids;
    // أذرع البوابات: ثلاث أنابيب حول محور مايل، وحدة منهن دائماً أفقية وتسد الطريق
    const rod = keep(new THREE.CylinderGeometry(0.019, 0.019, 0.56, 10).translate(0, 0.28, 0)), n = rod.attributes.position.count;
    rod.setAttribute('facing', new THREE.BufferAttribute(new Float32Array(n * 4).map((_, i) => i % 4 < 3 ? rod.attributes.normal.array[(i >> 2) * 3 + i % 4] : 0), 4));
    rod.setAttribute('paint', new THREE.BufferAttribute(new Uint8Array(n * 4).map((_, i) => i % 4 < 3 ? 110 : 218), 4, true));
    rod.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2).fill(0.1), 2));
    const axis = new THREE.Vector3(0, -0.8165, 0.5774), up = new THREE.Vector3(0, 1, 0);
    arms = place.arms.map(([x, y, z]) => {
      const hub = new THREE.Group();
      hub.position.set(x, y, z);
      for (const way of [[0, 0, 1], [0.7071, -0.7071, 0], [-0.7071, -0.7071, 0]]) { const arm = new THREE.Mesh(rod, skins[4][0]); arm.quaternion.setFromUnitVectors(up, new THREE.Vector3(...way)); hub.add(arm); }
      root.add(hub);
      return { hub, axis, z: z + 0.32, turn: 0 };
    });
    pull(1);
    mirror();
    state = 'ready';
    world.invalidate();
  }
  function mirror() {                           // المحطة تلقط صورة لنفسها مرة وحدة، ومنها كل انعكاساتها. وبنفس الوقت تتجهز الصور بكرت الشاشة
    const shot = keep(new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }));
    const turn = root.rotation.y, at = root.position.clone(), eye = new THREE.CubeCamera(0.005, 25, shot), before = renderer.autoClear;
    root.rotation.y = 0; root.position.set(0, 0, 0); train.visible = false;
    aim();
    eye.position.set(2.6, 1.5, 0).multiplyScalar(s);
    eye.updateMatrixWorld(true);
    renderer.autoClear = true; shared.raw.value = 1;
    eye.update(renderer, scene);
    renderer.autoClear = before; shared.raw.value = 0;
    root.rotation.y = turn; root.position.copy(at); train.visible = true;
    shared.env.value = shot.texture; shared.ready.value = 1;
    aim();
  }
  function aim() {
    root.updateMatrixWorld(true);
    shared.stage.value.copy(root.matrixWorld).invert();
  }

  // ================= المكان =================
  // المحطة تنركب بحيث باب القطار ينطبق على باب القاعة: نعبر بلا نقلة ولا شاشة سودة
  const here = new THREE.Vector3(), corner = new THREE.Vector3(), spin = new THREE.Vector3();
  function anchor(side) {
    root.rotation.y = side.turn;
    root.position.copy(side.spot);
    aim();
  }
  const local = () => here.copy(camera.position).applyMatrix4(shared.stage.value);
  const boxed = ([x0, x1, y0, y1, z0, z1]) => {
    const box = new THREE.Box3();
    for (const p of [[x0, y0 <= 0 ? -3 : y0, z0], [x1, y1, z1]]) box.expandByPoint(corner.set(...p).applyMatrix4(root.matrixWorld));
    return box;
  };

  // ================= الحالة =================
  /* wait: القطار واقف وراك مفتوح ← chime: جرس ← shut: الأبواب تنسد ← go: يمشي ← gone: راح، وانحذف العالم القديم */
  let inside = false, phase = 'wait', clock = 0, since = 0, seen = 0, travel = 0, speed = 0, edge = -1, walls = null, swing = 0, wantOpen = false;
  const door = () => world.shared.cinema?.side;
  function enter() {
    inside = true;
    edge = -1; since = 0;
    world.shared.cinema?.leave();
    world.suspend(OLD);
    world.shared.gate = null;
    walls = solids.map(boxed);
    sound.enter(phase !== 'gone');
    progress.at = 'station';
  }
  function next(to) { phase = to; clock = 0; }
  function pull(open) { leafs.forEach((leaf, i) => { leaf.position.z = (i ? 1 : -1) * open * OPEN; }); }
  function ride(dt) {                           // يرجع true إذا تحرك شي
    clock += dt;
    if (phase === 'wait') {
      camera.getWorldDirection(spin).transformDirection(shared.stage.value);
      since += dt;
      seen = spin.x < -0.5 && here.x > 0.35 ? seen + dt : 0;
      if (since > 1.2 && seen > 0.7 || here.x > 6.8) { next('chime'); sound.chime(); }
      return false;
    }
    if (phase === 'chime') { if (clock > 1.1) { next('shut'); sound.doors(); } return false; }
    if (phase === 'shut') { const t = Math.min(1, clock / 1.5); pull(1 - t * t * (3 - 2 * t)); if (clock > 2.6) { next('go'); sound.depart(); } return clock < 1.6; }
    if (phase === 'go') {
      speed = Math.min(14, speed + dt * Math.min(0.95, 0.25 + clock * 0.35));
      travel += speed * dt;
      train.position.z = -travel;
      const tail = CARS[4] * CAR + 8 - travel;   // ذيل القطار: الصوت والضوا يلحگونه
      sound.move(speed / 14, tail);
      shared.train.value.set(-travel, 0.55 * THREE.MathUtils.smoothstep(tail, -40, -18));
      if (tail < -58) { next('gone'); vanish(); }
      return true;
    }
    return false;
  }
  function vanish() {                           // هنا يخف الجهاز: القطار والقمر والغرفة والمصعد والسينما كلهن
    sound.gone();
    shared.train.value.set(0, 0);
    for (const mesh of [...train.children]) { mesh.geometry.dispose(); mesh.dispose(); trash.splice(trash.indexOf(mesh.geometry), 1); trash.splice(trash.indexOf(mesh), 1); }
    train.clear(); train.removeFromParent(); leafs = [];
    world.retire(OLD);
  }
  const stair = z => { const [z1, z2, z3, z4, , h1, h2] = data.stair; return z < z3 ? h1 * THREE.MathUtils.clamp((z - z1 + 0.145) / (z2 - z1), 0, 1) : h1 + (h2 - h1) * THREE.MathUtils.clamp((z - z3 + 0.145) / (z4 - z3), 0, 1); };
  function height(x, z) {
    corner.set(x, 0, z).applyMatrix4(shared.stage.value);
    return corner.x > data.stair[7] - 0.3 && corner.x < data.stair[8] + 0.3 && corner.z > data.stair[0] - 0.2 ? stair(corner.z) : 0;
  }

  // ================= باب القاعة =================
  const veil = new THREE.Scene(), mask = new THREE.Mesh(keep(new THREE.BoxGeometry(1, 1, 1)), keep(new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.BackSide })));
  veil.add(mask);
  function rect(box) {                          // مستطيل الفتحة على الشاشة، حتى ما نرسم المحطة إلا داخله
    let x0 = 1, x1 = -1, y0 = 1, y1 = -1, behind = 0;
    for (let i = 0; i < 8; i++) {
      corner.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).applyMatrix4(camera.matrixWorldInverse);
      if (corner.z > -0.02) { behind++; continue; }
      corner.applyMatrix4(camera.projectionMatrix);
      x0 = Math.min(x0, corner.x); x1 = Math.max(x1, corner.x); y0 = Math.min(y0, corner.y); y1 = Math.max(y1, corner.y);
    }
    if (behind === 8) return null;
    if (behind) return [0, 0, 1, 1];
    [x0, y0, x1, y1] = [x0, y0, x1, y1].map(v => THREE.MathUtils.clamp(v / 2 + 0.5, 0, 1));
    return x0 < x1 && y0 < y1 ? [x0, y0, x1 - x0, y1 - y0] : null;
  }
  const size = new THREE.Vector2(), gate = {
    paint() {                                   // تناديها طبقة الباب قبل ما ترسم القاعة فوقنا
      const side = door();
      if (!side || !swing || state !== 'ready') return;
      const box = side.hole; camera.updateMatrixWorld();
      const at = rect(box);
      if (!at) return;
      const target = renderer.getRenderTarget();
      if (target) size.set(target.width, target.height); else renderer.getSize(size);
      const cut = [Math.floor(at[0] * size.x) - 1, Math.floor(at[1] * size.y) - 1, Math.ceil(at[2] * size.x) + 3, Math.ceil(at[3] * size.y) + 3];
      const scissor = on => { if (target) { target.scissor.set(...(on ? cut : [0, 0, size.x, size.y])); target.scissorTest = on; renderer.setRenderTarget(target); } else { renderer.setScissor(...(on ? cut : [0, 0, size.x, size.y])); renderer.setScissorTest(on); } };
      scissor(true);
      train.visible = false;                    // احنا داخله هسه، فما نشوفه
      shared.eye.value.copy(local());
      renderer.render(scene, camera);
      train.visible = true;
      scissor(false);
      renderer.clearDepth();
      box.getCenter(mask.position); box.getSize(mask.scale);
      renderer.render(veil, camera);
    },
  };
  function knob() {                             // باب القاعة ينفتح مرة، ويبقى مفتوح
    if (state === 'failed') { sound.unlock(); sound.rattle(); return; }
    wantOpen = !wantOpen;
  }
  function hall(dt) {                           // قبل العبور: التحميل، والدفة، ولحظة العتبة
    const side = door();
    if (!side) { if (swing) { swing = 0; wantOpen = false; } world.shared.gate = null; return false; }
    if (state === 'none' || state === 'failed' && performance.now() > retry) load();
    if (state !== 'ready') return false;
    const was = swing;
    if (!was && wantOpen) { anchor(side); sound.unlock(); sound.creak(); }
    swing = THREE.MathUtils.clamp(swing + (wantOpen ? dt / 1.3 : -dt / 1.1), 0, 1);
    side.swing = swing;
    world.shared.gate = swing ? gate : null;
    sound.near(swing);
    if (swing > 0.6) { const p = local(); if (p.x > 0 && p.x < 1.2 && Math.abs(p.z) < 0.6) { enter(); return 'view'; } }
    return was !== swing ? 'view' : false;
  }

  const onKey = e => {
    sound.unlock();
    if (e.code !== 'KeyE' || e.repeat || world.controls.enabled) return;
    if (inside) { if (nearExit()) shake(); } else if (door()?.near) knob();
  };
  const nearExit = () => data && here.z > data.stair[3] && here.x > data.stair[7] - 0.2;
  const shake = () => sound.rattle();
  const unlock = () => { if (inside || swing) sound.unlock(); };
  addEventListener('keydown', onKey);
  addEventListener('pointerdown', unlock);

  if (resumed) {                                // رجع لنفس المرحلة: القطار راح من زمان
    aim();
    raise(assets);
    phase = 'gone';
    vanish();
    world.shared.spawn = { x: 1.1 * s, z: 0.4 * s, yaw: -Math.PI / 2 };
    enter();
    edge = 0.28;
  }
  world.shared.station = {
    get state() { local(); return { state, inside, phase, x: here.x, y: here.y, z: here.z, swing, travel, resumed, sound: sound.state }; }, // للفحص
    root,
  };

  return {
    get render() {
      if (!inside) return null;
      return () => { shared.eye.value.copy(local()); renderer.render(scene, camera); };
    },
    update(dt) {
      if (!inside) return hall(dt);
      const p = local();
      edge = Math.min(0.28, Math.max(edge, p.x - 0.25)); // وراك باب القطار: ما ترجع، وما توگع بالسكة
      let moved = ride(dt);
      for (const arm of arms) {
        const goal = Math.abs(p.z - arm.z) < 0.34 && p.y < 2 ? THREE.MathUtils.clamp((p.x - LANE[0]) / LANE[1], 0, 1) : p.x > LANE[0] + LANE[1] / 2 ? 1 : 0;
        if (goal === arm.turn) continue;
        if (goal > 0.45 !== arm.turn > 0.45 && Math.abs(p.z - arm.z) < 0.34) sound.click();
        if (Math.abs(p.z - arm.z) < 0.34) moved = true;
        arm.turn = goal;
        arm.hub.quaternion.setFromAxisAngle(arm.axis, -goal * Math.PI * 2 / 3);
      }
      return moved ? 'view' : false;
    },
    tap(ray) {
      const line = ray.ray.clone();
      if (inside) {
        line.applyMatrix4(shared.stage.value);
        const hits = (x0, y0, z0, x1, y1, z1) => line.intersectsBox(new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1)));
        if (nearExit() && hits(8.9, data.stair[6], data.stair[4] - 0.2, 10.9, data.stair[6] + 2.2, data.stair[4] + 0.1)) { shake(); return true; }
        const [fx, fy, fz] = data.phone;
        if (Math.hypot(here.x - fx, here.z - fz - 0.4) < 1.6 && hits(fx - 0.3, fy - 0.5, fz - 0.4, fx + 0.3, fy + 0.6, fz + 1.2)) { sound.dial(); return true; }
        return false;
      }
      const side = door();
      if (!side?.near || !line.intersectsBox(side.leaf)) return false;
      knob();
      return true;
    },
    enclosure() {
      if (!inside) return null;
      return {
        gravity: CONFIG.worlds.white.gravity,
        floor: (x, z) => root.position.y + height(x, z) * s,
        get boxes() { return [...walls, boxed([-9, edge, 0, 4, -40, 40])]; },
      };
    },
    dispose() {
      disposed = true;
      world.shared.gate = world.shared.station = null;
      removeEventListener('keydown', onKey);
      removeEventListener('pointerdown', unlock);
      trash.forEach(thing => thing.dispose());
      sound.dispose();
    },
  };
}
