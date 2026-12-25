import { createElevatorSound } from '../sound.js';

/* ---------- طبقة المصعد ----------
   وراء خزانة الغرفة مصعد. ينفتح باب الخزانة، يرن الجرس، ولما يركب اللاعب تنسد الأبواب وينزل على موسيقى.
   الحيلة: المقصورة ما تتحرك أبداً. جدار البئر هو الي يصعد وراء شباك الباب، والكاميرا تحس بالرجفة.
   كل الأرقام بمتر بشري وبمحاور الغرفة: الحائط عند z = 0، والمصعد وراءه باتجاه z الموجب. */
const X0 = 0.9, X1 = 2.4, Z0 = 0.23, Z1 = 1.65, H = 2.3, MID = 1.65; // المقصورة من الداخل
const OPEN0 = 1.15, OPEN1 = 2.15, TALL = 2.0;                        // فتحة باب المصعد
const CLOSET0 = 1.05, CLOSET1 = 2.25, SHAFT = 0.15;                  // الخزانة، وعمق جدار البئر
const LAMPS = [0.58, 1.3];                                           // مواضع لوحي الضوء بالسقف

export function buildElevator({ THREE, CONFIG, world }) {
  const E = CONFIG.elevator, depth = E.floors * E.floorHeight;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const sound = createElevatorSound(E.music);
  const trash = [];                            // كل شي ينراد تنظيفه عند الإطفاء
  const keep = thing => { trash.push(thing); return thing; };

  // ================= الصور =================
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; // ثابتة: نفس الخشب بكل مرة
  function paint(w, h, draw, repeat = true) {
    const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const g = canvas.getContext('2d');
    draw(g, w, h);
    const map = keep(new THREE.CanvasTexture(canvas));
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    if (repeat) map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.redraw = f => { f(g, w, h); map.needsUpdate = true; };
    return map;
  }
  const speckle = (g, w, h, count, size, colors) => {
    for (let i = 0; i < count; i++) {
      g.fillStyle = colors[Math.floor(rnd() * colors.length)];
      g.fillRect(rnd() * w, rnd() * h, 0.5 + rnd() * size, 0.5 + rnd() * size);
    }
  };
  const maps = {
    walnut: paint(512, 1024, (g, w, h) => {
      g.fillStyle = '#80502d';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 26; i++) {           // حزم لون عريضة
        const x = rnd() * w, band = 20 + rnd() * 70, fade = g.createLinearGradient(x, 0, x + band, 0);
        const c = rnd() < 0.5 ? '58,30,14' : '176,116,68';
        fade.addColorStop(0, `rgba(${c},0)`); fade.addColorStop(0.5, `rgba(${c},.24)`); fade.addColorStop(1, `rgba(${c},0)`);
        g.fillStyle = fade;
        g.fillRect(x, 0, band, h);
      }
      for (let i = 0; i < 620; i++) {          // عروق
        const x = rnd() * w, a = (rnd() - 0.5) * 16;
        g.strokeStyle = `rgba(${rnd() < 0.75 ? '48,24,10' : '205,150,98'},${0.05 + rnd() * 0.17})`;
        g.lineWidth = 0.5 + rnd() * 1.3;
        g.beginPath();
        g.moveTo(x, 0);
        g.bezierCurveTo(x + a, h * 0.33, x - a, h * 0.66, x, h);
        g.stroke();
      }
      for (let i = 0; i < 2600; i++) {         // مسامات قصيرة
        g.fillStyle = `rgba(36,17,7,${0.1 + rnd() * 0.25})`;
        g.fillRect(rnd() * w, rnd() * h, 1, 4 + rnd() * 16);
      }
    }),
    steel: paint(256, 256, (g, w, h) => {
      g.fillStyle = '#b9b9b6';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 1500; i++) {
        g.fillStyle = `rgba(${rnd() < 0.5 ? '70,70,72' : '245,245,240'},${0.02 + rnd() * 0.035})`;
        g.fillRect(rnd() * w, 0, 0.5 + rnd(), h);
      }
    }),
    granite: paint(512, 512, (g, w, h) => {
      g.fillStyle = '#5d5751';
      g.fillRect(0, 0, w, h);
      speckle(g, w, h, 9000, 3.2, ['#2b2826', '#8c857c', '#443e3a', '#a89f93', '#6d5f55', '#37312e']);
      g.strokeStyle = '#262321';
      g.lineWidth = 4;
      g.strokeRect(0, 0, w, h);
    }),
    concrete: paint(512, 1024, (g, w, h) => {  // طابق كامل من البئر
      g.fillStyle = '#7d7a74';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) {
        const x = rnd() * w, y = rnd() * h, r = 30 + rnd() * 110, c = rnd() < 0.5 ? '50,47,43' : '165,160,150';
        for (const dy of [-h, 0, h]) {         // يلتف فوق وتحت حتى يتكرر بلا خط
          const blot = g.createRadialGradient(x, y + dy, 0, x, y + dy, r);
          blot.addColorStop(0, `rgba(${c},.16)`); blot.addColorStop(1, `rgba(${c},0)`);
          g.fillStyle = blot;
          g.fillRect(0, 0, w, h);
        }
      }
      speckle(g, w, h, 5000, 2, ['rgba(40,38,34,.35)', 'rgba(190,185,175,.25)']);
      g.fillStyle = 'rgba(30,28,25,.55)';      // خطوط القالب
      for (const y of [0, 256, 512, 768]) g.fillRect(0, y, w, 2);
      for (const x of [90, 420]) for (const y of [128, 384, 640, 896]) {
        g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill();
      }
      g.fillStyle = '#4a4742';                 // جسر الخرسانة بين الطوابق
      g.fillRect(0, 96, w, 46);
      g.fillStyle = 'rgba(0,0,0,.4)';
      g.fillRect(0, 142, w, 9);
      const glow = g.createRadialGradient(256, 222, 4, 256, 222, 190);
      glow.addColorStop(0, 'rgba(255,214,150,.95)'); glow.addColorStop(0.18, 'rgba(255,190,110,.5)'); glow.addColorStop(1, 'rgba(255,170,90,0)');
      g.fillStyle = glow;
      g.fillRect(0, 0, w, 460);
      g.fillStyle = '#fff3d8';
      g.beginPath(); g.ellipse(256, 218, 30, 17, 0, 0, 7); g.fill();
      g.strokeStyle = '#1f1d1a';
      g.lineWidth = 3;
      for (const x of [-18, 0, 18]) { g.beginPath(); g.moveTo(256 + x, 198); g.lineTo(256 + x, 238); g.stroke(); }
      g.strokeRect(222, 198, 68, 40);
    }),
    white: paint(4, 4, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); }),
    opal: paint(256, 128, (g, w, h) => {       // غطاء الضوء: محبب، أهدأ عند الحواف
      g.fillStyle = '#fffaf0';
      g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(190,176,150,.22)';
      for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) g.fillRect(x, y, 6, 1);
      g.strokeStyle = 'rgba(150,135,110,.5)';
      g.lineWidth = 6;
      g.strokeRect(0, 0, w, h);
    }, false),
    sign: paint(256, 256, () => {}, false),
    display: paint(256, 96, () => {}, false),
    plate: paint(256, 1024, (g, w, h) => {
      g.fillStyle = '#a9a9a6';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '60,60,62' : '240,240,235'},.06)`; g.fillRect(rnd() * w, 0, 1, h); }
      g.strokeStyle = 'rgba(40,40,42,.6)';
      g.lineWidth = 3;
      g.strokeRect(4, 4, w - 8, h - 8);
      g.fillStyle = '#17181a';
      for (let y = 0; y < 6; y++) for (let x = 0; x < 12; x++) { g.beginPath(); g.arc(62 + x * 12, 172 + y * 12, 3.2, 0, 7); g.fill(); }
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = '700 30px Arial, sans-serif';
      buttons().forEach(([name, u, v]) => g.fillText(name, u * w + (u < 0.5 ? -44 : 44), v * h));
      g.font = '700 15px Arial, sans-serif';
      g.fillText('CAPACITY 2000 LB', w / 2, 962);
      g.fillText('IN CASE OF FIRE USE STAIRS', w / 2, 986);
    }, false),
    paper: paint(320, 416, (g, w, h) => {
      g.fillStyle = '#f3ecd8';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#6d5a34';
      g.lineWidth = 5;
      g.strokeRect(14, 14, w - 28, h - 28);
      g.lineWidth = 1.5;
      g.strokeRect(22, 22, w - 44, h - 44);
      g.fillStyle = '#2b2620';
      g.textAlign = 'center';
      g.font = '700 26px Georgia, serif';
      g.fillText('CERTIFICATE', w / 2, 74);
      g.font = '18px Georgia, serif';
      g.fillText('of Elevator Inspection', w / 2, 102);
      g.textAlign = 'left';
      g.font = '15px Georgia, serif';
      ['Type:  Passenger', 'Capacity:  2000 lb', 'Persons:  13', 'Last inspected:  DEC 24 2007', 'Expires:  DEC 24 2008'].forEach((line, i) => {
        g.fillText(line, 44, 162 + i * 36);
        g.fillRect(44, 169 + i * 36, w - 88, 1);
      });
      g.strokeStyle = '#27376b';
      g.lineWidth = 2;
      g.beginPath();
      for (let i = 0; i < 90; i++) g.lineTo(150 + i, 366 + Math.sin(i * 0.33) * 9 * Math.cos(i * 0.09));
      g.stroke();
    }, false),
  };
  function buttons() {                         // [الاسم، u، v] على لوحة الأزرار
    const names = ['1', ...Array.from({ length: E.floors }, (_, i) => `B${i + 1}`)];
    const rows = Math.ceil(names.length / 2);
    return names.map((name, i) => [name, i % 2 ? 0.68 : 0.32, 0.29 + Math.floor(i / 2) * 0.6 / rows]);
  }

  // ================= الخامات =================
  /* ضوء محسوب لكل رأس، وفوقه انعكاس من صورة مكعبة للمكان نفسه، مصححة لجدرانه:
     الستيل يعكس السقف والخشب بمكانهن الصحيح، بلا أي مصباح حي. */
  const cab = { value: new THREE.Matrix4() }, eye = { value: V(0, 0, 0) }, power = { value: 1 }, one = { value: 1 };
  const inner = { env: { value: null }, low: { value: V(X0, 0, 0.19) }, high: { value: V(X1, H, Z1) }, core: { value: V(MID, 1.2, 0.95) }, on: power };
  const outer = { env: { value: null }, low: { value: V(-0.8, 0, -3.35) }, high: { value: V(2.86, 2.44, 0.2) }, core: { value: V(1.2, 1.3, -1.3) }, on: one };
  function surface(map, { place = inner, gloss = 0, edge = 1, blur = 0, tint = 0xffffff, glow = false, alpha = 1 } = {}) {
    return keep(new THREE.ShaderMaterial({
      transparent: alpha < 1, depthWrite: alpha === 1,
      uniforms: {
        map: { value: map }, shift: { value: new THREE.Vector2() }, tint: { value: new THREE.Color(tint) },
        gloss: { value: gloss }, edge: { value: edge }, blur: { value: blur }, alpha: { value: alpha },
        cab, eye, env: place.env, low: place.low, high: place.high, core: place.core, power: place.on, lit: { value: glow ? 0 : 1 },
      },
      vertexShader: `
        attribute float light; uniform mat4 cab; varying vec3 vP, vN; varying vec2 vUv; varying float vL;
        void main() {
          mat4 m = cab * modelMatrix;
          vP = (m * vec4(position, 1.)).xyz; vN = mat3(m) * normal; vUv = uv; vL = light;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }`,
      fragmentShader: `
        uniform sampler2D map; uniform samplerCube env; uniform vec2 shift; uniform vec3 tint, eye, low, high, core;
        uniform float gloss, edge, blur, alpha, power, lit; varying vec3 vP, vN; varying vec2 vUv; varying float vL;
        void main() {
          vec3 base = texture2D(map, vUv + shift).rgb * tint;
          vec3 color = base * power * (lit > .5 ? vL * vec3(1., .955, .87) : vec3(vL));
          vec3 look = normalize(vP - eye), n = normalize(vN), r = reflect(look, n);
          vec3 far = max((high - vP) / r, (low - vP) / r);
          vec3 hit = vP + r * max(0., min(min(far.x, far.y), far.z)) - core;
          float f = gloss + (1. - gloss) * edge * pow(1. - clamp(-dot(look, n), 0., 1.), 5.);
          vec3 mirror = textureLod(env, hit, blur).rgb * power * mix(vec3(1.), base * 1.7, step(.5, gloss));
          gl_FragColor = vec4(mix(color, mirror, f), alpha + f * (1. - alpha));
          #include <colorspace_fragment>
        }`,
    }));
  }
  const skins = {
    wood: surface(maps.walnut, { gloss: 0.05, edge: 0.55, blur: 1.6 }),
    steel: surface(maps.steel, { gloss: 0.72, blur: 2.6 }),
    rail: surface(maps.steel, { gloss: 0.8, blur: 1.4 }),
    hall: surface(maps.steel, { place: outer, gloss: 0.62, blur: 3 }),
    floor: surface(maps.granite, { gloss: 0.06, edge: 0.7, blur: 1.2 }),
    plaster: surface(maps.white, { tint: 0xece8df }),
    dark: surface(maps.white, { tint: 0x191817 }),
    lamp: surface(maps.opal, { glow: true, tint: 0xfff4de }),
    plate: surface(maps.plate, { gloss: 0.22, blur: 2.6 }),
    paper: surface(maps.paper, { gloss: 0.05, blur: 0.6 }),
    display: surface(maps.display, { place: outer, glow: true }),
    concrete: surface(maps.concrete),
    sign: surface(maps.sign, { alpha: 0.999 }),
    ring: surface(maps.white, { glow: true, tint: 0xffa43a }),
    glass: surface(maps.white, { gloss: 0.06, blur: 0.8, tint: 0x9fb0ae, alpha: 0.1 }),
  };
  // لوحات تحتاج شفافية من الصورة نفسها
  skins.sign.fragmentShader = skins.sign.fragmentShader.replace('alpha + f * (1. - alpha)', 'texture2D(map, vUv + shift).a * .82');
  skins.sign.transparent = true;
  skins.sign.depthWrite = false;

  // ================= الضوء =================
  const ray = V(0, 0, 0);
  function raw(p, n) {
    let sum = 0;
    for (const z of LAMPS) for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) {
      ray.set(MID - 0.44 + i * 0.22, H - 0.03, z - 0.17 + j * 0.17).sub(p);
      const r2 = Math.max(ray.lengthSq(), 0.01);
      sum += Math.max(0, ray.dot(n)) * Math.max(0, ray.y) / (r2 * r2);
    }
    return sum;
  }
  const full = raw(V(MID, 0, 0.94), V(0, 1, 0));
  function light(p, n) {
    if (p.z < 0.2) return p.z < 0.1 ? 0.52 - p.z * 2.2 : 0.4; // خارج المقصورة: ضوء الغرفة يخف كلما دخلنا
    let corner = 1;                            // الزوايا يوصلها ضوء مرتد أقل
    const near = (distance, facing) => { if (Math.abs(facing) < 0.5) corner *= 1 - 0.5 * Math.exp(-Math.max(0, distance) / 0.1); };
    near(p.x - X0, n.x); near(X1 - p.x, n.x); near(p.y, n.y); near(H - p.y, n.y); near(p.z - Z0, n.z); near(Z1 - p.z, n.z);
    const rail = Math.abs(n.y) < 0.5 && p.y < 0.9 ? 1 - 0.22 * Math.exp(-(0.9 - p.y) / 0.12) : 1; // ظل الدرابزين
    return Math.min(1.25, (raw(p, n) / full * 0.62 + 0.3) * corner * rail);
  }

  // ================= الهندسة =================
  const lift = new THREE.Group();
  const bins = new Map();
  let target = lift;
  function bin(skin) {
    const key = `${target.uuid}${skin}`;
    if (!bins.has(key)) bins.set(key, { parent: target, skin, p: [], n: [], uv: [], l: [], i: [] });
    return bins.get(key);
  }
  function quad(skin, c, u, v, { uv, res = 0.09, bright } = {}) {
    const b = bin(skin), lu = u.length(), lv = v.length(), nu = Math.ceil(lu / res), nv = Math.ceil(lv / res);
    const n = u.clone().cross(v).normalize(), start = b.p.length / 3, p = V(0, 0, 0);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      p.copy(c).addScaledVector(u, i / nu - 0.5).addScaledVector(v, j / nv - 0.5);
      b.p.push(p.x, p.y, p.z);
      b.n.push(n.x, n.y, n.z);
      const [x, y, w, h] = uv ?? [0, 0, 1, 1];
      b.uv.push(x + i / nu * w, y + j / nv * h);
      b.l.push(bright ?? light(p, n));
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = start + j * (nu + 1) + i, d = a + nu + 1;
      b.i.push(a, a + 1, d + 1, a, d + 1, d);
    }
  }
  // صندوق من حد إلى حد. size: كم متر تغطي الصورة
  function block(skin, x0, x1, y0, y1, z0, z1, { size = [0.6, 1.2], ...o } = {}) {
    const x = (x0 + x1) / 2, y = (y0 + y1) / 2, z = (z0 + z1) / 2, w = x1 - x0, h = y1 - y0, d = z1 - z0, k = rnd(), q = rnd();
    const metal = skin === 'steel' || skin === 'hall'; // خطوط الستيل تكمل من قطعة لجارتها، والخشب كل لوح شكل
    const side = (c, u, v) => {
      const lu = u.length(), at = metal ? (c.x + c.z - lu / 2) / 0.35 : k;
      quad(skin, c, u, v, { uv: [at, q, lu / (metal ? 0.35 : size[0]), v.length() / size[1]], ...o });
    };
    side(V(x1, y, z), V(0, 0, -d), V(0, h, 0)); side(V(x0, y, z), V(0, 0, d), V(0, h, 0));
    side(V(x, y1, z), V(w, 0, 0), V(0, 0, -d)); side(V(x, y0, z), V(w, 0, 0), V(0, 0, d));
    side(V(x, y, z1), V(w, 0, 0), V(0, h, 0)); side(V(x, y, z0), V(-w, 0, 0), V(0, h, 0));
  }
  function tube(skin, a, b, r, sides = 12, bright) {
    const store = bin(skin), axis = b.clone().sub(a), u = V(0, 1, 0).cross(axis).normalize();
    if (u.lengthSq() < 0.5) u.set(1, 0, 0);
    const w = axis.clone().normalize().cross(u), start = store.p.length / 3, n = V(0, 0, 0), p = V(0, 0, 0);
    for (let i = 0; i <= sides; i++) for (const end of [a, b]) {
      const t = i / sides * Math.PI * 2;
      n.copy(u).multiplyScalar(Math.cos(t)).addScaledVector(w, Math.sin(t));
      p.copy(end).addScaledVector(n, r);
      store.p.push(p.x, p.y, p.z); store.n.push(n.x, n.y, n.z); store.uv.push(i / sides, 0); store.l.push(bright ?? light(p, n));
    }
    for (let i = 0; i < sides; i++) { const k = start + i * 2; store.i.push(k, k + 2, k + 3, k, k + 3, k + 1); }
  }
  function disc(skin, c, r, bright, hole = 0, sides = 20) { // وجهه باتجاه z الموجب
    const b = bin(skin), start = b.p.length / 3;
    for (let i = 0; i <= sides; i++) for (const q of [hole, r]) {
      const t = i / sides * Math.PI * 2;
      b.p.push(c.x + Math.cos(t) * q, c.y + Math.sin(t) * q, c.z);
      b.n.push(0, 0, 1); b.uv.push(0.5, 0.5); b.l.push(bright);
    }
    for (let i = 0; i < sides; i++) { const k = start + i * 2; b.i.push(k, k + 1, k + 3, k, k + 3, k + 2); }
  }

  // ---- عتبة الخزانة وإطار المصعد ----
  block('plaster', CLOSET0 - 0.02, CLOSET0, 0, 2.05, 0, 0.06);
  block('plaster', CLOSET1, CLOSET1 + 0.02, 0, 2.05, 0, 0.06);
  block('plaster', CLOSET0, CLOSET1, 2.05, 2.07, 0, 0.06);
  block('hall', CLOSET0, OPEN0, 0, 2.05, 0.06, 0.1);
  block('hall', OPEN1, CLOSET1, 0, 2.05, 0.06, 0.1);
  block('hall', OPEN0, OPEN1, TALL, 2.05, 0.06, 0.1);
  block('hall', CLOSET0, CLOSET1, -0.03, 0.003, 0, Z0);
  for (const z of [0.115, 0.185]) block('dark', OPEN0, OPEN1, 0, 0.0042, z - 0.006, z + 0.006);

  // ---- المقصورة ----
  const cx = MID, cz = (Z0 + Z1) / 2, W = X1 - X0, L = Z1 - Z0;
  quad('floor', V(cx, 0, cz), V(W, 0, 0), V(0, 0, -L), { uv: [0, 0, W / 0.5, L / 0.473], res: 0.07 });
  quad('plaster', V(cx, H, cz), V(W, 0, 0), V(0, 0, L), { res: 0.07, bright: 0.62 });
  for (const z of LAMPS) {
    block('steel', cx - 0.58, cx + 0.58, H - 0.035, H, z - 0.28, z + 0.28);
    quad('lamp', V(cx, H - 0.036, z), V(1.1, 0, 0), V(0, 0, 0.5), { bright: 1.5 });
  }
  block('steel', X0, OPEN0, 0, H, 0.203, Z0);
  block('steel', OPEN1, X1, 0, H, 0.203, Z0);
  block('steel', OPEN0, OPEN1, TALL, H, 0.203, Z0);
  // جدار = طول، ودالة تحوّل (مسافة على الجدار، بروز عنه) إلى x و z
  const wall = (length, at) => {
    const span = (skin, a, b, y0, y1, out, o) => {
      const [xa, za] = at(a, 0), [xb, zb] = at(b, out);
      block(skin, Math.min(xa, xb), Math.max(xa, xb), y0, y1, Math.min(za, zb), Math.max(za, zb), o);
    };
    span('dark', 0, length, 0.1, H, 0.002);
    span('steel', 0, length, 0, 0.13, 0.02);
    span('steel', 0, length, 0.86, 0.98, 0.012);
    span('steel', 0, length, 2.19, H, 0.012);
    const count = 3, gap = 0.014, w = (length - gap * (count + 1)) / count;
    for (let i = 0; i < count; i++) {
      const a = gap + i * (w + gap);
      span('wood', a, a + w, 0.144, 0.846, 0.016);
      span('wood', a, a + w, 0.994, 2.176, 0.016);
    }
    const [ax, az] = at(0.12, 0.07), [bx, bz] = at(length - 0.12, 0.07);
    tube('rail', V(ax, 0.92, az), V(bx, 0.92, bz), 0.019, 16);
    for (const t of [0.16, length / 2, length - 0.16]) {
      const [x, z] = at(t, 0.012), [x2, z2] = at(t, 0.06);
      tube('rail', V(x, 0.92, z), V(x2, 0.92, z2), 0.009, 8);
    }
    for (const t of [0.12, length - 0.12]) {   // أطراف الدرابزين ترجع للحائط
      const [x, z] = at(t, 0), [x2, z2] = at(t, 0.075);
      tube('rail', V(x, 0.92, z), V(x2, 0.92, z2), 0.019, 14);
    }
  };
  wall(W, (a, out) => [X0 + a, Z1 - out]);
  wall(L, (a, out) => [X0 + out, Z0 + a]);
  wall(L, (a, out) => [X1 - out, Z0 + a]);
  // شهادة الفحص بإطارها
  block('steel', X1 - 0.03, X1 - 0.016, 1.38, 1.7, 0.36, 0.61);
  quad('paper', V(X1 - 0.0305, 1.54, 0.485), V(0, 0, 0.23), V(0, 0.3, 0));
  // لوحة الأزرار: الناظر للباب يلگاها على يمينه
  const plate = { x: 2.275, y: 1.3, w: 0.19, h: 0.76, z: Z0 + 0.004 };
  block('steel', plate.x - plate.w / 2 - 0.004, plate.x + plate.w / 2 + 0.004, plate.y - plate.h / 2 - 0.004, plate.y + plate.h / 2 + 0.004, Z0, plate.z - 0.0005);
  quad('plate', V(plate.x, plate.y, plate.z), V(plate.w, 0, 0), V(0, plate.h, 0));
  const spots = buttons().map(([, u, v]) => V(plate.x + (u - 0.5) * plate.w, plate.y + (0.5 - v) * plate.h, plate.z));
  for (const s of spots) {
    tube('rail', s, V(s.x, s.y, s.z + 0.007), 0.0125, 18);
    disc('rail', V(s.x, s.y, s.z + 0.007), 0.0125, 0.7);
  }
  quad('display', V(plate.x, plate.y + 0.315, plate.z + 0.001), V(0.13, 0, 0), V(0, 0.049, 0), { bright: 1.2 });
  block('dark', MID - 0.17, MID + 0.17, 2.08, 2.215, Z0, Z0 + 0.006);
  quad('display', V(MID, 2.147, Z0 + 0.0065), V(0.31, 0, 0), V(0, 0.116, 0), { bright: 1.2 });

  // ---- الأبواب: زوج بالطابق وزوج بالمقصورة، ولكل دفة شباك طولي ----
  const leaves = [];
  for (const [skin, z] of [['hall', 0.1], ['steel', 0.17]]) for (const s of [-1, 1]) {
    const leaf = new THREE.Group();
    target = leaf;
    const span = (kind, a, b, y0, y1, d0, d1) => // a و b: المسافة عن خط الالتقاء
      block(kind, Math.min(MID + s * a, MID + s * b), Math.max(MID + s * a, MID + s * b), y0, y1, z + d0, z + d1);
    const [a, b, y0, y1] = [0.1, 0.24, 1.15, 1.75], t = 0.028;
    span(skin, 0.003, 0.52, 0.006, y0, 0, t);
    span(skin, 0.003, 0.52, y1, 2.03, 0, t);
    span(skin, 0.003, a, y0, y1, 0, t);
    span(skin, b, 0.52, y0, y1, 0, t);
    span('dark', 0, 0.003, 0.006, 2.03, 0.002, t - 0.002); // مطاط الحافة
    for (const [p, q, r, v] of [[a, a + 0.007, y0, y1], [b - 0.007, b, y0, y1], [a, b, y0, y0 + 0.007], [a, b, y1 - 0.007, y1]]) span('dark', p, q, r, v, -0.003, t + 0.003);
    quad('glass', V(MID + s * (a + b) / 2, (y0 + y1) / 2, z + t / 2), V(b - a, 0, 0), V(0, y1 - y0, 0));
    if (skin === 'hall') quad('glass', V(MID + s * (a + b) / 2, (y0 + y1) / 2, z + t / 2), V(a - b, 0, 0), V(0, y1 - y0, 0));
    leaves.push({ leaf, side: s, hall: skin === 'hall' });
    lift.add(leaf);
  }

  // ---- البئر ----
  const shaft = new THREE.Group();
  target = shaft;
  quad('concrete', V(MID, E.floorHeight / 2, SHAFT), V(1.7, 0, 0), V(0, E.floorHeight, 0), { bright: 0.62, res: 1 });
  const number = new THREE.Group();
  target = number;
  quad('sign', V(MID, 1.42, SHAFT + 0.002), V(0.8, 0, 0), V(0, 0.8, 0), { bright: 0.75, res: 1 });
  shaft.add(number);
  lift.add(shaft);
  const glow = new THREE.Group();              // حلقة الزر المضغوط
  target = glow;
  disc('ring', V(0, 0, 0.0074), 0.0165, 1.3, 0.0122);
  lift.add(glow);

  for (const b of bins.values()) {
    const g = keep(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    g.setAttribute('light', new THREE.Float32BufferAttribute(b.l, 1));
    g.setIndex(b.i);
    const mesh = new THREE.Mesh(g, skins[b.skin]);
    if (b.skin === 'glass') mesh.renderOrder = 2;
    if (b.skin === 'sign') mesh.renderOrder = 1;
    b.parent.add(mesh);
  }

  // ضوء المقصورة ينزل على سجاد الغرفة
  const beam = paint(128, 128, (g, w, h) => {
    const pixels = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const far = y / h, spread = 0.27 + far * 0.2, k = THREE.MathUtils.smoothstep(spread - Math.abs(x / w - 0.5), -0.09 - far * 0.1, 0.06 + far * 0.1);
      pixels.data.set([255, 238, 208, 255 * k * (1 - far) ** 1.6], (y * w + x) * 4);
    }
    g.putImageData(pixels, 0, 0);
  }, false);
  const spill = new THREE.Mesh(keep(new THREE.PlaneGeometry(2, 1.5)),
    keep(new THREE.MeshBasicMaterial({ map: beam, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })));
  spill.rotation.set(-Math.PI / 2, 0, Math.PI); // أعلى الصورة عند العتبة
  spill.position.set(MID, 0.004, -0.75);
  lift.add(spill);

  // ================= الشاشة والأرقام =================
  const glyphs = { // نقاط ٥×٧
    0: '01110100011001110101110011000101110', 1: '00100011000010000100001000010001110', 2: '01110100010000100010001000100011111',
    3: '11111000100010000010000011000101110', 4: '00010001100101010010111110001000010', 5: '11111100001111000001000011000101110',
    6: '00110010001000011110100011000101110', 7: '11111000010001000100010000100001000', 8: '01110100011000101110100011000101110',
    9: '01110100011000101111000010001001100', B: '11110100011000111110100011000111110',
    v: '00100001000010000100101010111000100', '^': '00100011101010100100001000010000100', ' ': '0'.repeat(35),
  };
  const nameOf = floor => (floor ? `B${floor}` : '1');
  let shown = '';
  function showFloor(floor, arrow) {
    const text = (arrow + nameOf(floor).padStart(3)).padEnd(4);
    if (text === shown) return;
    shown = text;
    maps.display.redraw((g, w, h) => {
      g.fillStyle = '#120404';
      g.fillRect(0, 0, w, h);
      [...text].forEach((c, k) => {
        for (let i = 0; i < 35; i++) {
          g.fillStyle = glyphs[c][i] === '1' ? '#ff4326' : '#2b0a08';
          g.beginPath(); g.arc(18 + k * 58 + (i % 5) * 10, 18 + Math.floor(i / 5) * 10, 4, 0, 7); g.fill();
        }
      });
    });
  }
  let stencil = null;
  function showStencil(floor) {
    if (floor === stencil) return;
    stencil = floor;
    maps.sign.redraw((g, w, h) => {
      g.clearRect(0, 0, w, h);
      if (!floor) return;
      g.fillStyle = '#e2dccb';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = `900 ${floor > 9 ? 112 : 150}px "Arial Narrow", Arial, sans-serif`;
      g.fillText(nameOf(floor), w / 2, h / 2);
      g.globalCompositeOperation = 'destination-out'; // جسور الاستنسل، وصبغ متآكل
      for (const x of [0.3, 0.52, 0.74]) g.fillRect(w * x, 0, 5, h);
      for (let i = 0; i < 700; i++) { g.globalAlpha = rnd(); g.fillRect(rnd() * w, rnd() * h, rnd() * 4, rnd() * 4); }
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
    });
  }

  // ================= الحالة =================
  let room = null, wantCloset = false, closet = 0, wantDoors = false, doors = 0, pause = 0;
  let travel = 0, speed = 0, goal = 0, riding = false, armed = true, boarded = 0, flicker = 0, x = 0, z = -9;
  const smooth = t => t * t * (3 - 2 * t);
  const within = () => room.inside && x > X0 - 0.1 && x < X1 + 0.1 && z > 0;
  let landing = false, stalled = 0;            // landing: القاع بيه مكان ينفتح عليه الباب (طبقة السينما)
  const landed = () => landing && travel === depth;
  const visiting = () => landed() && room.inside && z <= 0.02 && !!world.shared.cinema?.holds(x, z);
  const body = 0.13 * 1.75;                    // نصف عرض اللاعب بمتر بشري

  function pose() {
    // خزانة منطوية: كل زوج ألواح مفصله على الإطار، وحافته تمشي على السكة
    const a = smooth(closet) * 1.42, w = 0.3, reach = w * Math.cos(a), out = -w * Math.sin(a);
    const set = (panel, pivot, px, pz, angle) => {
      const c = Math.cos(angle), s = Math.sin(angle);
      panel.position.set(px - pivot * c, 0, pz + pivot * s);
      panel.rotation.y = angle;
    };
    if (room?.panels.length === 4) {
      set(room.panels[0], CLOSET0, CLOSET0, 0, a);
      set(room.panels[1], CLOSET0 + w, CLOSET0 + reach, out, -a);
      set(room.panels[2], CLOSET1 - w, CLOSET1 - reach, out, a);
      set(room.panels[3], CLOSET1, CLOSET1, 0, -a);
    }
    const slide = smooth(doors) * (OPEN1 - OPEN0) / 2;
    for (const { leaf, side, hall } of leaves) {
      leaf.position.x = side * (hall && travel && !landed() ? 0 : slide); // باب الطابق ما يتحرك إلا والمقصورة واقفة وياه
      leaf.position.y = hall && landing && travel > 2.2 ? travel - depth : 0;
      leaf.visible = !hall || travel < 2.2 || landing && depth - travel < 2.2;
    }
    spill.material.opacity = travel ? 0 : smooth(doors) * 0.34;
    // جدار البئر يصعد من تحت، وبعد أول طابق يلف على نفسه
    const F = E.floorHeight, rise = Math.min(travel, F);
    const lifted = landing ? Math.max(0, TALL + 0.1 - (depth - travel)) : 0; // آخر الجدار: يصعد ويكشف باب القاع
    shaft.visible = travel > 0 && !landed();
    shaft.position.y = rise - F + lifted;
    skins.concrete.uniforms.shift.value.y = -((travel - rise - lifted) / F % 1);
    if (landing) world.shared.cinema.dip = travel - depth;
    const nearest = Math.round(travel / F);
    number.position.y = travel - nearest * F - shaft.position.y;
    showStencil(nearest);
    showFloor(nearest, riding && speed ? (goal ? 'v' : '^') : ' ');
    glow.visible = riding;
    if (riding) glow.position.copy(spots[goal]);
    if (room) room.contents.visible = travel < 2.4;
  }

  function reset() {
    wantDoors = riding = false;
    doors = travel = speed = goal = boarded = pause = 0;
    armed = true;
    dress(false);
    world.shared.tremor = world.shared.heave = 0;
    sound.music(false);
    sound.motor(0);
    pose();
  }

  // ---- الانعكاسات: صورة وحدة للغرفة ووحدة للمقصورة، تنلقط مرة ----
  const shots = [];
  function capture() {
    const { renderer } = world, angle = room.group.rotation.y;
    room.group.rotation.y = 0;
    room.group.updateMatrixWorld(true);
    cab.value.copy(lift.matrixWorld).invert();
    const shoot = (place, size) => {
      const film = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
      const camera = new THREE.CubeCamera(0.005, 5, film);
      camera.position.copy(place.core.value).applyMatrix4(room.group.matrixWorld);
      camera.updateMatrixWorld(true);
      camera.update(renderer, room.scene);
      shots.push(film);
      return film.texture;
    };
    lift.visible = false;
    const hall = shoot(outer, 128);
    lift.visible = true;
    const glossy = Object.values(skins).map(m => [m.uniforms.gloss, m.uniforms.gloss.value, m.uniforms.edge, m.uniforms.edge.value]);
    glossy.forEach(([g, , e]) => { g.value = Math.min(g.value, 0); e.value = 0; });
    const cabin = shoot(inner, 256);
    glossy.forEach(([g, a, e, b]) => { g.value = a; e.value = b; });
    outer.env.value = hall;
    inner.env.value = cabin;
    for (const m of Object.values(skins)) m.uniforms.env.value = m.uniforms.core.value === outer.core.value ? hall : cabin;
    room.group.rotation.y = angle;
    room.group.updateMatrixWorld(true);
  }

  // باب الطابق يعكس الي قدامه: الغرفة فوق، وممر السينما جوّه
  const upstairs = { low: outer.low.value.clone(), high: outer.high.value.clone(), core: outer.core.value.clone() };
  function dress(down) {
    landing = down;
    if (!down && world.shared.cinema) world.shared.cinema.dip = -9; // بعيد: ما ينرسم
    const look = down ? world.shared.cinema.look : null, set = (name, v, dx = 0, dz = 0) => outer[name].value.set(v.x + dx, v.y, v.z + dz);
    for (const name of ['low', 'high', 'core']) look ? set(name, look[name], look.x, look.z) : set(name, upstairs[name]);
    if (shots.length) outer.env.value = look ? look.env : shots[0].texture;
    for (const m of Object.values(skins)) if (m.uniforms.core.value === outer.core.value) m.uniforms.env.value = outer.env.value;
  }

  const annex = {
    replaces: () => travel > 0,
    holds: (px, pz) => pz > -0.05 && pz < Z1 + 0.1 && px > (pz < 0.2 ? CLOSET0 - 0.05 : X0 - 0.1) && px < (pz < 0.2 ? CLOSET1 + 0.05 : X1 + 0.1),
    claims: (px, pz) => (travel ? pz > 0 && px > X0 - 0.1 && px < X1 + 0.1 : pz > -1.25 && px > 0.85),
    boxes() {
      const list = [
        [0.5, OPEN0, -1, 4, 0, Z0], [OPEN1, 2.9, -1, 4, 0, Z0], [CLOSET0, CLOSET1, TALL, 4, 0, Z0],
        [0.4, X0, -1, 4, 0.2, 2.2], [X1, 2.9, -1, 4, 0.2, 2.2], [0.4, 2.9, -1, 4, Z1, 2.2], [0.4, 2.9, H, 4, 0.2, 2.2],
      ];
      if (z < -4 || x < -3 || x > 6) return []; // بعيد بالممرات
      if (travel) { /* الخزانة بقت فوق */ } else if (closet < 0.9) list.push([CLOSET0, CLOSET1, -1, 2.05, -0.03, 0.05]);
      else list.push([CLOSET0, CLOSET0 + 0.09, -1, 2, -0.3, 0], [CLOSET1 - 0.09, CLOSET1, -1, 2, -0.3, 0]);
      if (doors < 0.8) list.push([OPEN0, OPEN1, -1, 2.1, 0.09, 0.2]);
      if (travel && !landed()) list.push([1, 2.3, -1, 3, 0.05, SHAFT + 0.01]);
      return list;
    },
    prepare(visible, viewer) {                 // قبل الرسم مباشرة، بعد ما تستقر الغرفة
      lift.visible = visible && (closet > 0 || z > 0) && (!visiting() || x > 0 && x < 3.3 && z > -15.7); // ما ينشاف إلا من أول ممر وأول انعطافة
      cab.value.copy(lift.matrixWorld).invert();
      eye.value.copy(viewer);
    },
  };

  // ---- اللمس ومفتاح E ----
  let usable = false;                          // داخل الغرفة أو المقصورة والمصعد واقف
  const closetBox = new THREE.Box3(V(CLOSET0 - 0.08, 0, -0.35), V(CLOSET1 + 0.08, 2.15, 0.1));
  const plateBox = new THREE.Box3().setFromCenterAndSize(V(plate.x, plate.y, plate.z), V(plate.w + 0.2, plate.h + 0.3, 0.12)); // أوسع من اللوحة: الإصبع مو دقيق
  const local = new THREE.Ray(), back = new THREE.Matrix4();
  const press = () => {
    sound.unlock();
    if (within() && z > 0.2) { ride(travel ? 0 : E.floors); return; }
    if (wantCloset && z > -0.3 - body) return; // لا تنسد عليه
    wantCloset = !wantCloset;
    pause = 0;
    if (wantCloset) {
      sound.slide(E.closet, 700, 0.05);
      if (world.shared.cinema) world.shared.cinema.want = true; // القاع يتحمل واللاعب بعده فوق
    }
  };
  const onKey = e => { if (e.code === 'KeyE' && !e.repeat && usable && annex.claims(x, z)) press(); };
  addEventListener('keydown', onKey);
  function ride(floor) {
    if (riding) return;
    riding = true;
    goal = floor;
    boarded = pause = 0;
    sound.music(true);
  }

  function attach() {
    room = world.shared.room;
    room.group.add(lift);
    capture();
    room.annexes.add(annex);
    reset();
  }
  function detach() {
    if (!room) return;
    if (!world.shared.cinema) landing = false;
    closet = 0;
    wantCloset = false;
    reset();
    room.annexes.delete(annex);
    lift.removeFromParent();
    shots.splice(0).forEach(film => film.dispose());
    for (const m of Object.values(skins)) m.uniforms.env.value = null;
    room = null;
  }
  const toward = (value, want, step) => value + THREE.MathUtils.clamp((want ? 1 : 0) - value, -step, step);

  world.shared.elevator = { get state() { return { closet, landed: landed(), doors, travel, speed, riding, armed, x, z, sound: sound.state }; } }; // للفحص

  return {
    update(dt) {
      const current = world.shared.room;
      if (room !== current) detach();
      if (!current?.ready) { usable = false; return false; }
      if (!room) attach();
      const { camera } = world;
      [x, z] = room.local(camera.position.x, camera.position.z);
      if (landing && !world.shared.cinema) reset(); // انطفت طبقة السينما
      const aboard = within(), away = visiting(), clear = aboard && z > Z0 + body;
      const inDoorway = room.inside && x > CLOSET0 && x < CLOSET1 && z > -body && !clear;
      if (!aboard && !away && (travel || riding)) reset(); // انتقل اللاعب لمكان ثاني والمصعد ماشي
      if (!aboard) { sound.music(false); if (z < -body) armed = true; }

      const before = [closet, doors, travel, power.value];
      // الأبواب
      const wanted = wantDoors;
      if (riding) wantDoors = false;
      else if (travel) wantDoors = travel === depth && !(away && Math.hypot(x - MID, z) > 3.4); // ينسد وراك، ويرجع ينفتح إذا رجعتله
      else {
        if (wantCloset && closet === 1) pause += dt;
        wantDoors = wantCloset ? closet === 1 && pause > 0.5 : false;
      }
      if (inDoorway && doors > 0) {            // حساس الباب: ينفتح إذا اكو أحد بالنص
        if (riding && (!travel || landed())) { riding = false; sound.music(false); }
        wantDoors = true;
      }
      if (wantDoors !== wanted) {
        if (wantDoors && doors === 0) sound.ding();
        sound.slide(E.doors * (wantDoors ? 1 - doors : doors) + 0.1);
      }
      doors = toward(doors, wantDoors, dt / E.doors);
      const folded = closet;
      if (wantCloset || doors === 0) closet = toward(closet, wantCloset, dt / E.closet);
      if (!wantCloset && folded === 1 && closet < 1) sound.slide(E.closet, 700, 0.05);

      // يركب ← ينتظر لحظة ← ينزل
      if (!riding && (!travel || landed()) && armed && clear && doors === 1) {
        boarded += dt;
        if (boarded > 0.9) ride(travel ? 0 : E.floors);
      } else boarded = 0;
      let push = 0;
      if (riding && doors === 0) {
        pause += dt;
        if (pause > 0.7) {
          const end = goal * E.floorHeight, left = Math.abs(end - travel), a = E.acceleration, was = speed;
          if (!speed && left > 1) flicker = 0.5; // المحرك يسحب، فالضوء يرمش
          speed = Math.min(speed + a * dt, E.speed, Math.sqrt(2 * a * left) + 0.02);
          push = dt ? (speed - was) / dt / a * (goal ? 1 : -1) : 0;
          const below = world.shared.cinema;
          if (goal && !landing && left < 3) {  // قبل القاع: لازم المكان يكون جاهز، وإذا بعده يتحمل ننتظره
            if (below?.ready) dress(true);
            else if (below && !below.failed && (stalled += dt) < 25) { speed = 0; below.want = true; }
          }
          travel += Math.sign(end - travel) * Math.min(left, speed * dt);
          if (landing && depth - travel > 3) dress(false);
          if (Math.abs(end - travel) < 0.002) {
            travel = end;
            speed = pause = 0;
            riding = false;
            stalled = 0;
            armed = false;                     // ما يرجع ينزل وحده إلا إذا طلع اللاعب وركب من جديد
          }
        }
      }
      flicker = Math.max(0, flicker - dt);
      power.value = flicker > 0 ? 0.8 + 0.2 * Math.cos(flicker * 60) * (1 - flicker) : 1;
      const run = speed / E.speed, shared = world.shared;
      shared.tremor = run * 0.8;
      shared.heave = (shared.heave ?? 0) + (THREE.MathUtils.clamp(push, -1, 1) * 0.022 - (shared.heave ?? 0)) * (1 - Math.exp(-3 * dt));
      sound.motor(run);

      const cabin = aboard && z > 0.2;
      usable = !world.controls.enabled && !away && room.inside && !riding && !(cabin && armed && !travel);

      if ([closet, doors, travel, power.value].every((v, i) => v === before[i]) && !speed) return false;
      pose();
      return 'view';
    },
    tap(ray) {
      if (!usable) return false;
      local.copy(ray.ray).applyMatrix4(back.copy(room.group.matrixWorld).invert());
      const hit = local.intersectsBox(within() && z > 0.2 ? plateBox : closetBox);
      if (hit) press();
      return hit;
    },
    dispose() {
      detach();
      world.shared.elevator = null;
      sound.dispose();
      removeEventListener('keydown', onKey);
      trash.forEach(thing => thing.dispose());
    },
  };
}
