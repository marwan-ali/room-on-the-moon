import { fetchAsset } from '../assets.js';

/* ---------- طبقة الباب ----------
   باب وحيد بلا حائط. من يفتح من أي جهة يشوف نفس الغرفة، وهي أكبر من الباب نفسه.
   الحيلة: الغرفة مشهد ثاني. نرسمها أول، ونحجز فتحة الباب بقناع عمق غير مرئي، وبعدها نرسم الخارج حولها.
   من الداخل ينعكس الترتيب. إضاءة الغرفة مخبوزة بتتبع الأشعة، لكل رأس لونه. */
let roomAssets;                                // تُحمّل مرة وحدة، بالخلفية، والباب ينتظرها
export function buildDoor({ THREE, group, material, CONFIG, world }) {
  const D = CONFIG.door;
  const s = CONFIG.human.height / 1.75; // نفس نسبة تصغير الإنسان
  const half = D.width / 2, trim = 0.057;
  const { camera } = world;

  // ---- خشب أبيض ----
  const grain = Object.assign(document.createElement('canvas'), { width: 128, height: 256 });
  const pen = grain.getContext('2d');
  pen.fillStyle = '#fbfaf6';
  pen.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 150; i++) {
    pen.strokeStyle = `rgba(120,105,85,${0.03 + Math.random() * 0.1})`;
    pen.beginPath();
    const x = Math.random() * 128, bend = (Math.random() - 0.5) * 7;
    pen.moveTo(x, 0);
    pen.bezierCurveTo(x + bend, 85, x - bend, 170, x, 256);
    pen.stroke();
  }
  const wood = new THREE.CanvasTexture(grain);
  wood.colorSpace = THREE.SRGBColorSpace;
  const box = (parent, x, y, z, w, h, d, options = { map: wood }) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material(options));
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
  };
  function makeSlab() {                        // باب بست حشوات، المفصل عند x = 0
    const slab = new THREE.Group(), t = 0.035, w = D.width - 0.006, h = D.height - 0.01;
    box(slab, D.width / 2, h / 2 + 0.005, -t / 2, w, h, t);
    for (const x of [0.225, 0.588]) for (const [y, height] of [[1.8, 0.22], [1.33, 0.6], [0.52, 0.72]]) {
      for (const z of [0.001, -t - 0.001]) {
        box(slab, x, y, z, 0.27, height, 0.004, { map: wood, color: 0xd9d5cc });
        box(slab, x, y, z, 0.225, height - 0.045, 0.014);
      }
    }
    for (const z of [0.045, -t - 0.045]) {
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.028, 20, 14), material({ color: 0xb08d45 }));
      knob.position.set(D.width - 0.07, 0.92, z);
      slab.add(knob);
      box(slab, D.width - 0.07, 0.92, z * 0.6 - 0.005, 0.018, 0.018, 0.05, { color: 0xb08d45 });
    }
    return slab;
  }

  const outside = new THREE.Group();           // الإطار والباب المسدود، بالخارج
  outside.scale.setScalar(s);
  outside.position.y = D.sill;
  group.add(outside);
  for (const side of [-1, 1]) {
    box(outside, side * (half + 0.019), D.height / 2, 0, 0.038, D.height, D.depth);
    for (const z of [-1, 1]) box(outside, side * (half + trim / 2), D.height / 2, z * (D.depth / 2 + 0.009), trim, D.height, 0.018);
  }
  box(outside, 0, D.height + 0.019, 0, D.width + 0.076, 0.038, D.depth);
  for (const z of [-1, 1]) box(outside, 0, D.height + trim / 2, z * (D.depth / 2 + 0.009), D.width + trim * 2, trim, 0.018);
  const closedSlab = makeSlab();
  closedSlab.position.set(-half, 0, 0.0175);
  outside.add(closedSlab);

  // ---- الغرفة: مشهد مستقل ----
  const roomScene = new THREE.Scene();
  const room = new THREE.Group();
  room.scale.setScalar(s);
  room.position.y = D.sill;
  roomScene.add(room, new THREE.HemisphereLight(0xfff1dc, 0x8a6a48, 2.3));
  const lamp = new THREE.DirectionalLight(0xffe2b8, 0.9);
  lamp.position.set(0.2, 1, -0.5);
  room.add(lamp, lamp.target);
  const swing = makeSlab();
  swing.position.set(-half, 0, 0);
  const contents = new THREE.Group();           // كل محتوى الغرفة، حتى ينخفي دفعة وحدة والمصعد نازل
  room.add(contents);
  contents.add(swing);
  // ملحقات الغرفة: طبقات ثانية تركّب مكاناً وراء الخزانة (مثل المصعد). الشرح داخل js/layers.js
  const annexes = new Set(), panels = [];
  const holder = (x, z) => { for (const a of annexes) if (a.holds(x, z)) return a; return null; };
  const textures = [wood];
  const fishes = [];

  function furnish({ n, groups, bin, atlas, carpet, planks, street }) {
    let offset = 0;
    const take = (Type, count) => {
      const view = new Type(bin, offset, count);
      offset = Math.ceil((offset + view.byteLength) / 4) * 4;
      return view;
    };
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(take(Int16Array, n * 3), 3));
    geometry.setAttribute('uv', new THREE.BufferAttribute(take(Float32Array, n * 2), 2));
    geometry.setAttribute('color', new THREE.BufferAttribute(take(Uint8Array, n * 4), 4, true));
    geometry.setIndex(new THREE.BufferAttribute(take(Uint32Array, groups.reduce((a, b) => a + b)), 1));
    let start = 0;
    groups.slice(0, 3).forEach((count, i) => { geometry.addGroup(start, count, i); start += count; });
    const materials = [atlas, carpet, planks].map((image, i) => {
      const map = new THREE.Texture(image);
      Object.assign(map, { colorSpace: THREE.SRGBColorSpace, flipY: false, anisotropy: 2, needsUpdate: true });
      if (i) map.wrapS = map.wrapT = THREE.RepeatWrapping;
      textures.push(map);
      const m = new THREE.MeshBasicMaterial({ map, vertexColors: true, side: THREE.DoubleSide });
      m.onBeforeCompile = shader => {          // الضوء مخزون كجذر تربيعي حتى يبقى الظلام ناعماً
        shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>',
          'diffuseColor.rgb *= vColor.rgb * vColor.rgb * 2.0;');
      };
      return m;
    });
    const mesh = new THREE.Mesh(geometry, materials);
    mesh.scale.setScalar(1 / 8000);            // المواضع أعداد صحيحة: ١/٨ ملم
    contents.add(mesh);
    for (const count of groups.slice(3)) {     // ألواح الخزانة: نفس الرؤوس المخبوزة، بس كل لوح يتحرك وحده
      const part = new THREE.BufferGeometry();
      for (const name of ['position', 'uv', 'color']) part.setAttribute(name, geometry.attributes[name]);
      part.setIndex(new THREE.BufferAttribute(geometry.index.array.slice(start, start + count), 1));
      start += count;
      const panel = new THREE.Mesh(part, materials[0]);
      panel.scale.copy(mesh.scale);
      panel.frustumCulled = false;             // الحدود المحسوبة للغرفة كلها، مو للوح
      panels.push(panel);
      contents.add(panel);
    }

    // منظر الشباك: صورة حقيقية وراء الزجاج بستين سنتيمتر، فيتغير المنظر إذا تحركت
    const photo = new THREE.Texture(street);
    Object.assign(photo, { colorSpace: THREE.SRGBColorSpace, flipY: false, anisotropy: 2, needsUpdate: true });
    photo.repeat.set(1, -1);
    photo.offset.set(0, 1);
    textures.push(photo);
    const view = new THREE.Mesh(new THREE.PlaneGeometry(4.33, 3), new THREE.MeshBasicMaterial({ map: photo, color: 0xc4c4d0 }));
    view.position.set(1.07, 1.6, -4.02);
    contents.add(view);

    // حوض السمك: سمكتين ذهبيتين تسبحان، وماء وزجاج
    for (let i = 0; i < 2; i++) {
      const fish = new THREE.Group();
      const skin = { color: i ? 0xff9a3c : 0xf0641e, side: THREE.DoubleSide };
      const body = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), material(skin));
      body.scale.set(0.007, 0.011, 0.021);
      const fin = (points, z) => {
        const shape = new THREE.Shape(points.map(p => new THREE.Vector2(...p)));
        const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), material(skin));
        m.rotation.y = Math.PI / 2;
        m.position.z = z;
        fish.add(m);
        return m;
      };
      const tail = fin([[0, 0], [0.02, 0.014], [0.015, 0], [0.02, -0.014]], -0.018);
      fin([[-0.012, 0.009], [0.002, 0.019], [0.009, 0.007]], 0);
      for (const x of [-0.0062, 0.0062]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.0018, 8, 6), material({ color: 0x111111 }));
        eye.position.set(x * 0.8, 0.003, 0.014);
        fish.add(eye);
      }
      fish.add(body);
      fishes.push({ fish, tail, phase: i * 2.6, speed: 0.55 + i * 0.13 });
      contents.add(fish);
    }
    const water = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, 0.5),
      new THREE.MeshBasicMaterial({ color: 0x9fdbe6, transparent: true, opacity: 0.17, depthWrite: false }));
    water.position.set(2.64, 0.945, -0.52);
    contents.add(water);
  }
  function swim(time) {
    for (const { fish, tail, phase, speed } of fishes) {
      const a = time * speed + phase;
      const at = q => [2.64 + 0.07 * Math.sin(q * 1.7 + phase), 0.95 + 0.045 * Math.sin(q * 0.9 + phase * 2), -0.5 + 0.17 * Math.sin(q)];
      const p = at(a), next = at(a + 0.05);
      fish.position.set(...p);
      fish.rotation.y = Math.atan2(next[0] - p[0], next[2] - p[2]);
      tail.rotation.y = Math.PI / 2 + 0.55 * Math.sin(time * 9 + phase);
    }
  }

  let ready = false, failed = false, disposed = false;
  roomAssets ??= Promise.all(['room.json', 'room-atlas.jpg', 'room-carpet.jpg', 'room-wood.jpg', 'window-street.jpg'].map(fetchAsset));
  roomAssets.then(([packed, atlas, carpet, planks, street]) => {
    if (disposed) return;
    const bin = Uint8Array.from(atob(packed.base64), c => c.charCodeAt(0)).buffer;
    furnish({ n: packed.vertices, groups: packed.groups, bin, atlas, carpet, planks, street });
    ready = true;
  }).catch(error => { roomAssets = undefined; failed = true; console.warn('الغرفة ما تحملت، يبقى الباب مسدوداً', error); });

  // ---- قناع الفتحة: يكتب العمق فقط ----
  const maskScene = new THREE.Scene();
  const thickness = 0.05 * s;
  const overlap = 0.012;                       // حواف القناع تدخل بخشب الإطار، حتى لا يتطابق سطحان ويتشوشان
  const mask = new THREE.Mesh(new THREE.BoxGeometry((D.width + overlap * 2) * s, (D.height + overlap) * s, thickness),
    new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.BackSide }));
  maskScene.add(mask);

  // ---- الحالة ----
  let open = 0, wantOpen = false;
  let side = 1, inside = false;                // side: الجهة التي دخل أو ينظر منها اللاعب
  const corner = new THREE.Vector3();

  let usable = false;                          // هل الباب قريب ومو محجوز لملحق
  const toggle = () => {
    if (failed || wantOpen && Math.abs(camera.position.z) < 0.12) return; // لا ينسد على اللاعب
    wantOpen = !wantOpen;                      // إذا الغرفة بعدها تتحمل، ينفتح وحده لما تخلص
  };
  const onKey = e => { if (e.code === 'KeyE' && !e.repeat && usable) toggle(); };
  addEventListener('keydown', onKey);

  const place = (x0, x1, y0, y1, z0, z1) => {  // صندوق من مقياس الغرفة إلى مقياس العالم
    const a = side * s;
    return new THREE.Box3(
      new THREE.Vector3(Math.min(x0 * a, x1 * a), y0 * s + D.sill, Math.min(z0 * a, z1 * a)),
      new THREE.Vector3(Math.max(x0 * a, x1 * a), y1 * s + D.sill, Math.max(z0 * a, z1 * a)));
  };
  const jamb = D.depth / 2;
  const frameBoxes = () => [
    place(-half - trim, -half, -1, D.height, -jamb, jamb),
    place(half, half + trim, -1, D.height, -jamb, jamb),
    place(-half - trim, half + trim, D.height, D.height + trim, -jamb, jamb),
    ...(open < 0.6 ? [place(-half, half, -1, D.height, -0.02, 0.02)] : []),
  ];
  const furniture = [                          // جدران وأثاث: x0 x1 y0 y1 z0 z1
    [-1.8, -0.8, -1, 4, -5, 1], [2.86, 3.8, -1, 4, -5, 1], [-1.8, 3.8, -1, 4, -4.4, -3.35], [-1.8, 3.8, 2.44, 4, -5, 1],
    [-1.8, -half, -1, 4, -0.02, jamb], [half, 1.05, -1, 4, -0.02, jamb], [2.25, 3.8, -1, 4, -0.02, jamb], [1.05, 2.25, 2.05, 4, -0.02, jamb],
    [1.855, 2.86, -1, 0.64, -3.35, -1.36], [1.29, 1.75, -1, 0.61, -3.35, -2.88], [-0.75, 0.68, -1, 0.76, -3.35, -2.73],
    [-0.12, 0.36, -1, 0.5, -2.57, -2.09], [-0.8, -0.53, -1, 1.07, -2.51, -1.59], [2.37, 2.86, -1, 0.79, -1.26, -0.22],
  ];

  const closet = [1.05, 2.25, -1, 2.05, -0.03, jamb]; // مسدودة إذا ما اكو شي مركّب وراها

  function track() {                           // هل عبرت الكاميرا عتبة الباب؟
    const p = camera.position;
    if (inside) {
      const x = p.x * side / s, z = p.z * side / s;
      if (!holder(x, z) && (z > 0 || z < -3.6 || x < -1 || x > 3)) { inside = false; side = p.z >= 0 ? 1 : -1; }
    } else {
      const now = p.z >= 0 ? 1 : -1;
      if (now === side) return;
      const through = open > 0.5 && Math.abs(p.x) < half * s && p.y < D.height * s + D.sill && Math.abs(p.z) < 0.3;
      if (through) inside = true; else side = now;
    }
  }

  // مستطيل الفتحة على الشاشة، حتى ما نرسم المشهد الثاني إلا داخله
  function portalRect() {
    let x0 = 1, x1 = -1, y0 = 1, y1 = -1, behind = 0;
    camera.updateMatrixWorld();
    for (let i = 0; i < 8; i++) {
      corner.set((i & 1 ? 1 : -1) * (half + overlap) * s, D.sill + (i & 2 ? (D.height + overlap) * s : 0), (i & 4 ? 1 : -1) * thickness);
      corner.applyMatrix4(camera.matrixWorldInverse);
      if (corner.z > -0.03) { behind++; continue; }
      corner.applyMatrix4(camera.projectionMatrix);
      x0 = Math.min(x0, corner.x); x1 = Math.max(x1, corner.x);
      y0 = Math.min(y0, corner.y); y1 = Math.max(y1, corner.y);
    }
    if (behind === 8 && Math.abs(camera.position.z) > 0.06) return null; // الباب وراء ظهرك
    if (behind) return [-1, 1, -1, 1];         // جزء منه بمحاذاة العين: نرسم الشاشة كلها
    x0 = Math.max(-1, x0); y0 = Math.max(-1, y0); x1 = Math.min(1, x1); y1 = Math.min(1, y1);
    return x0 < x1 && y0 < y1 ? [x0, x1, y0, y1] : null;
  }

  function render(renderer) {
    track();
    room.rotation.y = side > 0 ? 0 : Math.PI;
    room.updateMatrixWorld();
    const near = inside ? roomScene : world.scene, far = inside ? world.scene : roomScene;
    const local = room.worldToLocal(corner.copy(camera.position));
    const away = inside && holder(local.x, local.z); // داخل الملحق ما ينشاف باب القمر
    for (const annex of annexes) annex.prepare(inside, local.clone());
    const rect = open > 0 && !away ? portalRect() : null;
    const film = inside && world.shared.film?.active ? world.shared.film : null; // كاميرا زمن ثاني
    renderer.autoClear = false;
    film?.open();
    renderer.clear();
    if (inside) world.shared.gate?.paint();    // باب ثاني داخل الملحقات (باب القاعة على المحطة)
    if (rect) {
      const [x0, x1, y0, y1] = rect;
      renderer.setScissor(Math.floor((x0 + 1) / 2 * innerWidth) - 1, Math.floor((y0 + 1) / 2 * innerHeight) - 1,
        Math.ceil((x1 - x0) / 2 * innerWidth) + 3, Math.ceil((y1 - y0) / 2 * innerHeight) + 3);
      renderer.setScissorTest(true);
      renderer.render(far, camera);
      renderer.setScissorTest(false);
      renderer.clearDepth();
      mask.position.set(0, D.sill + (D.height + overlap) * s / 2, (inside ? 1 : -1) * side * thickness / 2);
      renderer.render(maskScene, camera);
    }
    renderer.render(near, camera);
    film?.close();
    renderer.autoClear = true;
  }

  const smooth = t => t * t * (3 - 2 * t);
  const solids = [];
  function shape() {
    closedSlab.visible = open === 0;
    swing.rotation.y = smooth(open) * 1.83;
  }
  shape();

  world.shared.room = {
    scene: roomScene, group: room, contents, panels, annexes, scale: s,
    get ready() { return ready; },
    get inside() { return inside; },
    shut(on) { const was = closedSlab.visible; closedSlab.visible = on; return was; }, // يبين الباب مسدود للقطة وحدة
    local: (x, z) => [x * side / s, z * side / s], // من العالم إلى مقياس الغرفة
  };

  return {
    solids, render,
    update(dt, time) {
      track();
      const distance = Math.hypot(camera.position.x, camera.position.z);
      const walking = !world.controls.enabled;
      const before = open;
      const target = wantOpen && ready ? 1 : 0;
      open += THREE.MathUtils.clamp(target - open, -dt / D.swing, dt / D.swing);
      const changing = before !== open;

      const at = world.shared.room.local(camera.position.x, camera.position.z);
      const claimed = inside && [...annexes].some(a => a.claims(...at)); // مفتاح E لشي واحد بكل مرة
      usable = walking && (inside || distance < 0.8) && !claimed;

      if (changing) shape();
      solids.length = 0;
      solids.push(...frameBoxes());
      if (inside || open > 0) swim(time);
      if (changing) return true;
      return inside || open > 0 ? 'ambient' : false; // السمك وحده يتحرك
    },
    tap(ray) {
      const p = camera.position;
      if (inside ? holder(...world.shared.room.local(p.x, p.z)) : Math.hypot(p.x, p.z) > 1.2) return false;
      const hit = ray.ray.intersectsBox(place(-half - trim, half + trim, 0, D.height + trim, -jamb, jamb)) || ray.intersectObject(swing, true).length > 0;
      if (hit) toggle();
      return hit;
    },
    enclosure() {
      if (!inside) return null;
      return {
        gravity: CONFIG.worlds.white.gravity,  // جوّه الغرفة جاذبية الأرض
        floor: () => D.sill,
        get boxes() {                          // تنحسب إذا انطلبت بس: الجاذبية والأرض يسألن أكثر من التصادم
          const parts = [...annexes], gone = parts.some(a => a.replaces?.()); // المصعد نزل: الغرفة مو هنا
          const own = gone ? [] : [...furniture, ...(parts.length ? [] : [closet])];
          return [...own, ...parts.flatMap(a => a.boxes())].map(b => place(...b)).concat(gone ? [] : frameBoxes());
        },
      };
    },
    dispose() {
      disposed = true;
      roomAssets = undefined;                  // الملفات الأصلية ترجع من المحفوظ إذا احتجناها
      world.shared.room = null;
      removeEventListener('keydown', onKey);
      textures.forEach(t => t.dispose());
      for (const scene of [roomScene, maskScene]) scene.traverse(o => {
        o.geometry?.dispose();
        [o.material].flat().forEach(m => m?.dispose());
      });
    },
  };
}
