import { fetchAsset, fetchFilm, stash } from '../assets.js';
import { createFilm, LOOKS } from '../film.js';
import { createCinemaSound } from '../sound.js';

/* ---------- طبقة السينما ----------
   بقاع المصعد ممر سينما واحد ينعطف ست مرات، وكل انعطافة ترجع عشر سنين: من ١٩٧٠ إلى ١٩٢٠، وآخره القاعة وفيلم من ١٩٠٢.
   كل ممر ملف مستقل (tools/cinema) ضوؤه مخبوز، يتحمل قبل ما توصله ويرتاح من الذاكرة بعد ما تعبره.
   الأرقام بمتر بشري وبمحاور الغرفة. الممر الأول يبدي من باب المصعد باتجاه z السالب. */
const TURNS = [0, 1, -1, -1, 1, 1, -1];         // نفس tools/cinema/halls.js: ١ يمين، -١ يسار
const STEP = 14, HALF = 1.6, END = -12.4, HALL = 6;
const START = [1.65, -1.6];                     // مركز أول مربع، قدام باب المصعد
const PARTS = ['art', 'floor', 'wall', 'ceil', 'posters', 'trim'];
const UNIT = 1 / 2000;                          // المواضع أعداد صحيحة: نصف ملم

export function buildCinema({ THREE, CONFIG, world }) {
  const C = CONFIG.cinema, { renderer, camera } = world;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const film = createFilm(THREE, renderer, calm), sound = createCinemaSound(C.sound);
  const root = new THREE.Group();
  root.visible = false;

  // اتجاه ومكان كل ممر
  const halls = [];
  let heading = 0, [ox, oz] = START;
  TURNS.forEach((turn, i) => {
    heading -= turn * Math.PI / 2;
    if (i) { ox -= Math.round(Math.sin(heading + turn * Math.PI / 2)) * STEP; oz -= Math.round(Math.cos(heading + turn * Math.PI / 2)) * STEP; }
    const c = Math.round(Math.cos(heading)), s = Math.round(Math.sin(heading)), x = ox, z = oz;
    halls.push({
      i, x, z, heading, state: 'none', group: null,
      into: (px, pz) => [(px - x) * c - (pz - z) * s, (px - x) * s + (pz - z) * c], // من الغرفة إلى محاور الممر
      out: (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c],
    });
  });

  // ================= الخامة =================
  /* لون مخبوز لكل رأس، وانعكاس من صورة مكعبة للممر نفسه. الشفافية بلون الرأس = اللمعة:
     فوق ٠٫٧ معدن، وتحتها دهان أو بلاط. النتيجة تنكتب بصيغة العرض مباشرة حتى تمر بمؤثر الصورة بلا ضياع. */
  const flicker = { value: 1 }, raw = { value: 0 };
  const skin = (map, place) => new THREE.ShaderMaterial({
    defines: place.slats ? { SLATS: place.slats.value.length } : {},
    uniforms: { map: { value: map }, flicker, raw, ...place },
    vertexShader: `
      attribute vec4 paint; attribute vec4 facing; uniform mat4 stage;
      varying vec2 vUv; varying vec4 vC; varying vec3 vP, vN; varying float vB;
      void main() {
        vUv = uv; vC = paint; vB = facing.w; mat4 m = stage * modelMatrix;
        vP = (m * vec4(position, 1.)).xyz; vN = mat3(m) * facing.xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform sampler2D map; uniform samplerCube env; uniform vec3 eye, low, high, core; uniform float flicker, raw, ready;
      varying vec2 vUv; varying vec4 vC; varying vec3 vP, vN; varying float vB;
      #ifdef SLATS
      uniform vec2 slats[SLATS];                // الأربعينات: ضوء الشارع يعبر الستاير ويخطط الحائط الي گباله
      float stripes() {
        float sum = 0.;
        for (int i = 0; i < SLATS; i++) {
          vec3 d = vec3(slats[i].x * .8, .18, .2); float t = (slats[i].x * 1.6 - vP.x) / d.x; if (t < .25) continue;
          vec3 h = vP + d * t; float w = .06 + t * .035, s = fract((h.y - 1.26) / .077);
          float lit = smoothstep(1.2, 1.2 + w, h.y) * (1. - smoothstep(2.22 - w, 2.22, h.y)) * (1. - smoothstep(.33 - w, .33, abs(h.z - slats[i].y)));
          sum += lit * smoothstep(.22, .22 + w * 2., s) * (1. - smoothstep(.98 - w * 2., .98, s)) * max(0., dot(normalize(vN), normalize(d)));
        }
        return sum;
      }
      #endif
      void main() {
        vec3 light = vC.rgb * vC.rgb * 2.0, c = texture2D(map, vUv).rgb * light;
        c *= vB > .2 ? mix(1., flicker, vB > .45 ? .12 : .8) : 1.;
        #ifdef SLATS
        c += (c * 9. + .02) * stripes() * step(vB, .1);
        #endif
        float a = vC.a * ready;
        if (a > .01) {
          vec3 look = normalize(vP - eye), n = normalize(vN), r = reflect(look, n);
          vec3 far = max((high - vP) / r, (low - vP) / r);
          vec3 hit = vP + r * max(0., min(min(far.x, far.y), far.z)) - core;
          float metal = smoothstep(.6, .8, a), base = mix(.03 + a * .16, a, metal);
          float f = base + (1. - base) * pow(1. - clamp(-dot(look, n), 0., 1.), 5.) * mix(min(1., a * 1.6), 1., metal);
          vec3 tone = c / max(max(c.r, c.g), max(c.b, .02));
          c = mix(c, textureLod(env, hit, (1. - a) * 4.2).rgb * mix(vec3(1.), tone, metal), f);
        }
        vec3 shown = mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c));
        gl_FragColor = vec4(raw > .5 ? c : shown, 1.);
      }`,
  });

  // ================= التحميل =================
  let disposed = false, busy = false;
  async function load(hall) {
    hall.state = 'loading';
    try {
      const [data, ...images] = await Promise.all([fetchAsset(`cinema/${hall.i}.json`), ...PARTS.map(p => fetchAsset(`cinema/${hall.i}-${p}.jpg`))]);
      if (disposed) return;
      raise(hall, data, images);
      hall.state = 'ready';
      world.invalidate();
    } catch (error) {
      hall.state = 'failed';
      hall.retry = performance.now() + 4000;    // شبكة الموبايل تقطع: نجرب بعد شوية
      console.warn(`ممر السينما ${hall.i} ما تحمل`, error);
    }
  }
  // نت الموبايل أبطأ من المشي: ننزّل باقي الممرات والفيلم واحد واحد من لحظة المصعد، حتى ما يوصل اللاعب قبلها
  const later = halls.slice(2).flatMap(h => [`cinema/${h.i}.json`, ...PARTS.map(p => `cinema/${h.i}-${p}.jpg`)]).concat('cinema/voyage.webm');
  let fetching = false, pause = 0;
  function ahead() {
    if (fetching || !later.length || performance.now() < pause) return;
    const hall = halls[+later[0].match(/\/(\d)/)?.[1]];
    if (hall && hall.state !== 'none') { later.shift(); return; } // نزل بالطريق العادي
    fetching = true;
    stash(later[0]).then(() => { later.shift(); }, () => { pause = performance.now() + 4000; }).finally(() => { fetching = false; });
  }
  // ستارة تسد الفتحة إذا الي وراها بعده ما وصل، وترتفع من يجهز. بدونها يبين سواد
  const drape = new THREE.Mesh(new THREE.PlaneGeometry(2 * HALF - 0.2, 2.56).translate(0, -1.28, 0), new THREE.ShaderMaterial({
    uniforms: { raw },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float raw; varying vec2 vUv;
      void main() {
        float x = vUv.x * 62. + sin(vUv.x * 19.) * 1.3 + sin(vUv.y * 2. + vUv.x * 31.) * .25, fold = .5 + .5 * sin(x);
        vec3 c = mix(vec3(.16, .02, .03), vec3(.74, .12, .13), fold * fold) * (.55 + .45 * smoothstep(0., .8, vUv.y));
        c = mix(c, vec3(.62, .45, .18) * (.6 + .4 * fold), smoothstep(.045, .04, vUv.y));
        gl_FragColor = vec4(raw > .5 ? c * c : c, 1.);
      }`,
  }));
  let lifted = 0;                               // ٠ نازلة، ١ مرفوعة
  root.add(drape);
  drape.visible = false;
  function hang(dt) {
    const hall = halls[at], next = halls[at + 1], was = drape.visible, before = lifted;
    if (!next || hall.state !== 'ready') { drape.visible = false; return false; }
    if (drape.userData.at !== at) {
      drape.userData.at = at;
      const [px, pz] = hall.out(0, END + 0.06);
      drape.position.set(px, 2.52, pz);
      drape.rotation.y = hall.heading;
      lifted = next.state === 'ready' ? 1 : 0;
    }
    if (next.state === 'ready' && next.place.ready.value) lifted = Math.min(1, lifted + dt / 1.2);
    drape.scale.y = 1 - lifted * lifted * (3 - 2 * lifted) || 0.001;
    drape.visible = lifted < 1;
    return was !== drape.visible || before !== lifted;
  }
  function raise(hall, data, images) {
    const bin = Uint8Array.from(atob(data.base64), c => c.charCodeAt(0)).buffer, n = data.vertices;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Int16Array(bin, 0, n * 4), 4));
    geometry.setAttribute('facing', new THREE.BufferAttribute(new Int8Array(bin, n * 8, n * 4), 4, true));
    geometry.setAttribute('paint', new THREE.BufferAttribute(new Uint8Array(bin, n * 12, n * 4), 4, true));
    geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(bin, n * 16, n * 2), 2));
    const index = new Uint32Array(bin, n * 24);
    const local = data.solids, hallBox = hall.i === HALL ? [-HALF, HALF, -HALF, HALF] : [-HALF, HALF, END, HALF];
    hall.place = {
      env: { value: null }, eye: { value: new THREE.Vector3() }, ready: { value: 0 }, stage: { value: new THREE.Matrix4() },
      low: { value: new THREE.Vector3(hallBox[0], 0, hallBox[2]) }, high: { value: new THREE.Vector3(hallBox[1], data.height, hallBox[3]) },
      core: { value: new THREE.Vector3(0, 1.45, (hallBox[2] + hallBox[3]) / 2) },
    };
    if (data.blinds) hall.place.slats = { value: data.blinds.map(([side, z]) => new THREE.Vector2(side, z)) };
    hall.maps = images.map((image, k) => {
      const map = new THREE.Texture(image);
      Object.assign(map, { colorSpace: THREE.SRGBColorSpace, flipY: false, anisotropy: k === 4 || k === 1 ? 4 : 2, needsUpdate: true });
      if (k && k !== 4) map.wrapS = map.wrapT = THREE.RepeatWrapping;
      return map;
    });
    hall.skins = hall.maps.map(map => skin(map, hall.place));
    hall.group = new THREE.Group();
    hall.group.position.set(hall.x, 0, hall.z);
    hall.group.rotation.y = hall.heading;
    hall.geometries = [];
    hall.doors = [];
    let start = 0;
    data.groups.forEach((count, k) => {
      if (!count) return;
      const part = new THREE.BufferGeometry(), piece = index.subarray(start, start + count);
      for (const name of ['position', 'facing', 'paint', 'uv']) part.setAttribute(name, geometry.attributes[name]);
      part.setIndex(new THREE.BufferAttribute(piece, 1));
      start += count;
      const mesh = new THREE.Mesh(part, hall.skins[k > 5 ? 0 : k]);
      mesh.scale.setScalar(UNIT);
      mesh.frustumCulled = false;               // الممر كله ينرسم أو ينخفي سوا
      hall.geometries.push(part);
      if (k > 5) {                              // دفة باب القاعة: تدور حول مفصلها
        const pivot = new THREE.Group(), [hx, hz] = data.hinges[k - 6];
        pivot.position.set(hx, 0, hz);
        mesh.position.set(-hx, 0, -hz);
        pivot.add(mesh);
        hall.group.add(pivot);
        hall.doors.push(pivot);
      } else hall.group.add(mesh);
    });
    if (data.side) sideDoor(hall, data.side);
    hall.solids = local.map(([x0, x1, y0, y1, z0, z1]) => { // المحاور كلها أرباع دورة، فالصندوق يبقى محاذي
      const [ax, az] = hall.out(x0, z0), [bx, bz] = hall.out(x1, z1);
      return [Math.min(ax, bx), Math.max(ax, bx), y0 <= 0 ? -1 : y0, y1, Math.min(az, bz), Math.max(az, bz)];
    });
    if (hall.i === HALL) equip(hall, data);
    if (data.blinds) smoke(hall, data.blinds);
    root.add(hall.group);
    hall.group.visible = false;
  }
  let side = null;                              // باب الخدمة: طبقة المحطة تفتحه، وهنا بس مكانه
  function sideDoor(hall, { x: dx, z: dz, w: dw, h: dh }) {
    const pivot = hall.doors[2], corner = new THREE.Vector3();
    const area = (x0, x1, y0, y1, z0, z1) => { hall.group.updateWorldMatrix(true, false); return new THREE.Box3().setFromPoints([corner.set(x0, y0, z0).applyMatrix4(hall.group.matrixWorld).clone(), corner.set(x1, y1, z1).applyMatrix4(hall.group.matrixWorld)]); };
    side = {
      swing: 0, pivot,
      get turn() { return room.group.rotation.y + hall.heading + Math.PI; },
      get spot() { hall.group.updateWorldMatrix(true, false); return corner.set(dx - 0.02, 0, dz).applyMatrix4(hall.group.matrixWorld).clone(); },
      get hole() { return area(dx - 0.24, dx - 0.012, 0.005, dh + 0.012, dz - dw / 2 - 0.012, dz + dw / 2 + 0.012); },
      get leaf() { return swingOpen() ? area(dx - 0.05, dx + 0.6, 0, dh, dz - dw / 2, dz + dw * 1.5) : area(dx - 0.06, dx + 0.1, 0, dh, dz - dw / 2, dz + dw / 2); },
      get near() { const [lx, lz] = hall.into(x, z); return at === HALL && Math.hypot(lx - dx, lz - dz) < 2.6; },
      shut: [dx - 0.1, dx, 0, dh, dz - dw / 2, dz + dw / 2],
    };
    const swingOpen = () => side.swing > 0.5;
  }
  function release(hall) {                      // الصور ترجع لكرت الشاشة وحدها إذا انرسم الممر مرة ثانية
    if (!hall.warm) return;
    hall.warm = false;
    hall.maps.forEach(map => map.dispose());
    hall.geometries.forEach(g => g.dispose());
  }
  function raze(hall) {                         // بعيد بأكثر من ممرين: ينشال كله، ويرجع يتحمل من المحفوظ إذا رجعنا
    hall.warm = true;
    release(hall);
    hall.maps.forEach(map => map.image.close?.());
    hall.skins.forEach(m => m.dispose());
    hall.shot?.dispose();
    if (hall.haze) { hall.haze.geometry.dispose(); hall.haze.material.dispose(); }
    if (hall.i === HALL) { show.dispose(); show = side = null; }
    hall.group.removeFromParent();
    Object.assign(hall, { state: 'none', group: null, solids: null, place: null, maps: null, skins: null, geometries: null, shot: null, haze: null });
  }
  function mirror(hall) {                       // الممر يلقط صورة لنفسه مرة وحدة، ومنها كل انعكاساته
    const room = world.shared.room, shot = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    const seen = new Map(), angle = room.group.rotation.y, was = root.visible;
    for (const child of [...room.group.children, ...root.children]) if (child !== root && child !== hall.group) { seen.set(child, child.visible); child.visible = false; }
    root.visible = hall.group.visible = true;
    room.group.rotation.y = -hall.heading;      // محاور الممر تنطبق على محاور العالم أثناء اللقطة
    room.group.updateMatrixWorld(true);
    raw.value = 1;
    const eye = new THREE.CubeCamera(0.005, 12, shot);
    eye.position.copy(hall.place.core.value).applyMatrix4(hall.group.matrixWorld);
    eye.updateMatrixWorld(true);
    eye.update(renderer, room.scene);
    raw.value = 0;
    room.group.rotation.y = angle;
    room.group.updateMatrixWorld(true);
    root.visible = was;
    seen.forEach((v, child) => { child.visible = v; });
    hall.shot = shot;
    hall.warm = true;
    hall.place.env.value = shot.texture;
    hall.place.ready.value = 1;
  }

  function smoke(hall, blinds) {                // دخان ما يبين إلا وين يقطعه الضوء: صفيحة من كل شق
    const p = [], u = [];
    for (const [side, z] of blinds) for (let i = 0; i < 13; i += 2) {
      const y = 1.3 + i * 0.077, x = side * 1.56, far = -side * 1.5, t = (x - far) / side / 0.8, a = z - 0.33, b = z + 0.33;
      p.push(x, y, a, x, y, b, far, y - t * 0.18, a - t * 0.2, far, y - t * 0.18, a - t * 0.2, x, y, b, far, y - t * 0.18, b - t * 0.2);
      u.push(0, 0, 0, 1, 1, 0, 1, 0, 0, 1, 1, 1);
    }
    const sheet = new THREE.BufferGeometry();
    sheet.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    sheet.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
    hall.haze = new THREE.Mesh(sheet, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { time: { value: 0 } },
      vertexShader: 'varying vec2 vUv; varying vec3 vP; void main() { vUv = uv; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `
        uniform float time; varying vec2 vUv; varying vec3 vP;
        void main() {
          float puff = .5 + .3 * sin(vP.x * 4. + time * .35 + sin(vP.z * 3. - time * .2) * 1.6) + .2 * sin(vP.z * 7. + vP.x * 5. - time * .5);
          gl_FragColor = vec4(vec3(.9, .92, 1.), .075 * puff * (1. - vUv.x * .75) * smoothstep(0., .12, vUv.y) * smoothstep(1., .88, vUv.y));
        }`,
    }));
    hall.haze.frustumCulled = false;
    hall.group.add(hall.haze);
  }

  // ================= القاعة =================
  /* على الشاشة: عد تنازلي مثل بداية البكرات، وبعده «رحلة إلى القمر» لميلييس (١٩٠٢، ملك عام).
     ومن يخلص: القمر والباب الأبيض نفسه، حي، من عدسة ما ندري منو ماسكها */
  let show = null;
  function equip(hall, data) {
    const [sx, sy, sz, w, h] = data.screen, [px, py, pz] = data.projector;
    const picture = new THREE.WebGLRenderTarget(640, 480, { samples: 4, colorSpace: THREE.SRGBColorSpace });
    const paper = Object.assign(document.createElement('canvas'), { width: 640, height: 480 }), leader = new THREE.CanvasTexture(paper);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({
      uniforms: { shot: { value: leader }, moon: { value: 0 }, time: { value: 0 }, flash: { value: 1 } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `
        uniform sampler2D shot; uniform float moon, time, flash; varying vec2 vUv;
        float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
        void main() {
          float f = floor(time * 18.); vec2 uv = vUv + .0016 * (vec2(hash(vec2(f, 1.)), hash(vec2(f, 2.))) - .5);
          vec3 c = texture2D(shot, uv).rgb;
          if (moon > .5) { c = pow(max(c, 0.) * .5, vec3(1. / 2.2)); float y = dot(c, vec3(.3, .59, .11)); c = mix(vec3(y), c, .35) * vec3(1.06, 1., .88) * 1.12 + .02; }
          c += (hash(floor(vUv * vec2(480., 360.)) + f * 7.) - .5) * .13; c *= flash * (.94 + .08 * hash(vec2(f, 5.)));
          float x = hash(vec2(floor(f / 5.), 8.)); c += .12 * (1. - smoothstep(.0006, .0018, abs(vUv.x - x)));
          vec2 q = abs(vUv - .5) * 2.; c *= 1. - .35 * smoothstep(.5, 1.4, length(q));
          gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
        }`,
    }));
    screen.position.set(sx, sy, sz);
    // حزمة الضوء: صفائح رقيقة من العدسة إلى الشاشة، والغبار يسبح بيها
    const p = [], u = [], sheets = 7;
    for (let i = 0; i < sheets; i++) for (const flat of [0, 1]) {
      const t = i / (sheets - 1) - 0.5, a = flat ? [-w / 2, t * h] : [t * w, -h / 2], b = flat ? [w / 2, t * h] : [t * w, h / 2];
      p.push(px, py, pz, sx + a[0], sy + a[1], sz, sx + b[0], sy + b[1], sz);
      u.push(0.5, 0, 0, 1, 1, 1);
    }
    const fan = new THREE.BufferGeometry();
    fan.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    fan.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
    const beam = new THREE.Mesh(fan, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      uniforms: { time: { value: 0 }, flash: screen.material.uniforms.flash },
      vertexShader: 'varying vec2 vUv; varying vec3 vP; void main() { vUv = uv; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `
        uniform float time, flash; varying vec2 vUv; varying vec3 vP;
        void main() {
          float haze = .5 + .25 * sin(vP.x * 3. + time * .5 + sin(vP.z * 1.3)) + .25 * sin(vP.z * 2.1 - time * .35 + vP.y * 4.);
          gl_FragColor = vec4(vec3(.80, .86, 1.) * flash, (.008 + .05 * exp(-vUv.y * 3.2)) * haze * smoothstep(0., .02, vUv.y));
        }`,
    }));
    hall.group.add(screen, beam);
    const lens = new THREE.PerspectiveCamera(26, w / h, 0.05, 300), pen = paper.getContext('2d');
    let clock = 0, drawn = '', since = 1, reel = null, tape = null, gone = false, lost = false, primed = false, priming = false;
    const video = Object.assign(document.createElement('video'), { muted: true, playsInline: true, preload: 'auto' }), LEAD = 5.4, LIVE = 58, WAIT = LEAD * 7;
    video.setAttribute('playsinline', '');      // بلاها سفاري يفتح الفيديو بشاشته هو
    fetchFilm('cinema/voyage.webm').then(blob => {
      if (gone) return;
      reel = video.src = URL.createObjectURL(blob);
      tape = new THREE.VideoTexture(video);
      tape.generateMipmaps = false;
      prime();
    }).catch(error => { lost = true; console.warn('فيلم ميلييس ما تحمل، يبقى القمر الحي', error); });
    // الموبايل ما يفك أول صورة إلا إذا اشتغل الفيديو: نشغله لحظة ونوگفه، حتى يكون حاضراً قبل نهاية العد
    function prime() {
      if (!tape || primed || priming || gone) return;
      priming = true;
      video.play().then(() => { primed = true; if (stage !== 'film') { video.pause(); video.currentTime = 0; } }).catch(() => {}).finally(() => { priming = false; });
    }
    let stage = 'lead', from = 0, seen = false;
    const next = to => { stage = to; from = clock; };
    show = {
      swing: 0, clock: () => clock, screen,
      get stage() { return stage; }, video, prime,
      begin() { clock = 0; next('lead'); if (primed) { video.pause(); video.currentTime = 0; } else prime(); },
      rest() { if (primed) video.pause(); },
      play(dt, time, watching) {
        clock += dt;
        let t = clock - from;
        const U = screen.material.uniforms;
        if (video.error) lost = true;
        // العد ينعاد لحد ما يوصل الفيلم. وإذا تأخر هواية يطلع القمر، ومن يجهز الفيلم نرجعله
        if (stage === 'lead' && t >= LEAD && (primed || lost || t >= WAIT) && (t % LEAD < 0.2 || t < LEAD + 0.2)) { next(primed && !lost ? 'film' : 'live'); t = 0; if (stage === 'live') since = 1; else seen = true; }
        if (stage === 'live' && primed && !seen && !lost) { next('film'); t = 0; seen = true; }
        if (stage === 'film' && (video.ended || video.error)) { next('live'); t = 0; }
        if (stage === 'live' && t >= LIVE) { next('lead'); t = 0; if (primed) video.currentTime = 0; }
        if (stage === 'film' && video.paused) video.play().catch(error => { if (error.name === 'NotAllowedError') { primed = seen = false; next('live'); } }); // المتصفح يمنعه: القمر لحد أول لمسة
        U.time.value = beam.material.uniforms.time.value = calm ? 0 : time;
        const left = stage === 'film' ? video.duration - video.currentTime : LIVE - t;
        U.flash.value = stage === 'lead' ? 1 : Math.min(1, t / 1.2) * THREE.MathUtils.clamp(left / 1.5, 0, 1);
        U.moon.value = stage === 'live' ? 1 : 0;
        U.shot.value = stage === 'lead' ? leader : stage === 'film' ? tape : picture.texture;
        if (stage === 'lead') {
          const n = Math.max(1, 5 - Math.floor(t % LEAD)), key = calm ? `${n}` : `${n}${Math.floor(t * 18)}`;
          if (key !== drawn) { drawn = key; count(pen, n, calm ? 0.5 : t % LEAD % 1); leader.needsUpdate = true; }
          return;
        }
        if (stage === 'film') return;
        since += dt;
        if (!watching || since < 1 / 18) return;  // الفيلم ١٨ صورة بالثانية، فما نرسم القمر أكثر
        since = 0;
        const s = t / LIVE, reach = 4.6 - 3 * s * s * (3 - 2 * s);
        lens.position.set(0.55 * reach * 0.42, 0.5 - 0.12 * s, reach);
        lens.lookAt(0, 0.33, 0);
        const { shared } = world, target = renderer.getRenderTarget(), hole = shared.room.shut?.(true);
        renderer.setRenderTarget(picture);
        renderer.clear();
        renderer.render(world.scene, lens);
        renderer.setRenderTarget(target);
        shared.room.shut?.(hole);
      },
      dispose() { gone = true; video.pause(); video.removeAttribute('src'); video.load(); if (reel) URL.revokeObjectURL(reel); tape?.dispose(); picture.dispose(); leader.dispose(); for (const o of [screen, beam]) { o.geometry.dispose(); o.material.dispose(); } },
    };
  }
  function count(g, n, t) {
    const [w, h] = [640, 480], x = w / 2, y = h / 2;
    g.fillStyle = '#b9b2a2'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#8f8878'; g.beginPath(); g.moveTo(x, y); g.arc(x, y, 500, -Math.PI / 2, -Math.PI / 2 + t * Math.PI * 2); g.fill();
    g.strokeStyle = '#201d18'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.moveTo(x, 0); g.lineTo(x, h); g.stroke();
    g.strokeStyle = '#f4efe2'; g.lineWidth = 6;
    for (const r of [172, 196]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); }
    g.fillStyle = '#15130f'; g.font = '700 270px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, x, y + 10);
  }

  // ================= الحالة =================
  let at = -1, x = 0, z = 9, dip = -9;
  const lift = () => world.shared.elevator?.state;
  const inHall = (hall, px, pz) => {            // أي ممر تنتمي له النقطة. المربع ملك الممر الي يبدي منه
    const [lx, lz] = hall.into(px, pz);
    return hall.i === HALL ? lz <= HALF + 0.1 && lz > -16.4 && Math.abs(lx) < (lz < -1.8 ? 5.6 : HALF + 0.1) : Math.abs(lx) < HALF + 0.1 && lz <= HALF + 0.1 && lz > END - 0.05;
  };
  const find = (px, pz) => {
    if (at >= 0) for (const i of [at, at + 1, at - 1]) if (halls[i] && inHall(halls[i], px, pz)) return i;
    return halls.findIndex(hall => inHall(hall, px, pz));
  };
  const open = () => { const s = lift(); return !!s?.landed && (at >= 0 || s.doors > 0); }; // بلا مصعد ما اكو سينما
  // أول مربع من الممر: الي يلتفت منه يشوف الممر الي قبله لآخره، وبآخره فتحة الي قبلهن. بدونه تطلع سودة
  const porch = () => at > 1 && halls[at].into(x, z)[1] > -HALF - 0.4;
  const visiting = (px, pz) => open() && pz <= 0.02 && find(px, pz) >= 0;

  const annex = {
    holds: visiting,
    claims: visiting,
    boxes() {
      if (at < 0 && !lift()?.travel) return [];
      const list = [], reach = 1.5;
      for (const i of [at, at + 1, at - 1]) for (const b of halls[i]?.solids ?? []) if (x > b[0] - reach && x < b[1] + reach && z > b[4] - reach && z < b[5] + reach) list.push(b);
      if (at === HALL && show && show.swing < 0.75) { const [ax, az] = halls[HALL].out(-0.86, -1.76), [bx, bz] = halls[HALL].out(0.86, -1.66); list.push([Math.min(ax, bx), Math.max(ax, bx), -1, 2.2, Math.min(az, bz), Math.max(az, bz)]); }
      if (at === HALL && side && side.swing < 0.6) { const [a, b, y0, y1, c, d] = side.shut, [ax, az] = halls[HALL].out(a, c), [bx, bz] = halls[HALL].out(b, d); list.push([Math.min(ax, bx), Math.max(ax, bx), y0 - 1, y1, Math.min(az, bz), Math.max(az, bz)]); }
      for (const k of [at - 1, at]) {           // بوابة ممر بعده يتحمل: خط ما ينعبر، أحسن من فراغ
        const next = halls[k === at ? k + 1 : k];
        if (k < 0 || !next || next.state === 'ready') continue;
        const [ax, az] = halls[k].out(-HALF, END - 0.05), [bx, bz] = halls[k].out(HALF, END + (k === at ? 0.9 : 0.05)); // يوگف قبل الستارة بخطوة، حتى يشوفها
        list.push([Math.min(ax, bx), Math.max(ax, bx), -1, 4, Math.min(az, bz), Math.max(az, bz)]);
      }
      return list;
    },
    prepare(visible, viewer) {
      root.visible = visible && (at >= 0 || dip > -2.2 && !!lift()?.travel);
      if (!root.visible) return;
      root.position.y = at >= 0 ? 0 : dip;
      const here = Math.max(at, 0);
      for (const hall of halls) {
        if (!hall.group) continue;
        const near = Math.abs(hall.i - here) <= 1 || porch() && hall.i === here - 2;
        hall.group.visible = near;
        if (!near) { release(hall); continue; }
        hall.warm = true;
        const [lx, lz] = hall.into(viewer.x, viewer.z);
        hall.place.eye.value.set(lx, viewer.y, lz);
        root.updateMatrixWorld(true);
        hall.place.stage.value.copy(hall.group.matrixWorld).invert();
      }
    },
  };

  let room = null;
  world.shared.cinema = {                       // يستعملها المصعد: يعرف إذا القاع جاهز، ومتى يطلع مكانه
    get ready() { return halls[0].state === 'ready' && halls[0].place.ready.value === 1; },
    get failed() { return halls[0].state === 'failed'; },
    want: false,                                // المصعد يطلب التحميل أول ما تنفتح الخزانة
    set dip(value) { dip = value; },
    holds: visiting,
    get side() { return at === HALL && halls[HALL].state === 'ready' ? side : null; },
    leave() { show?.rest(); at = -1; tell(false); }, // طلع من باب المحطة، والقاعة بعدها بالذاكرة لحد ما يروح القطار
    get look() { const p = halls[0].place; return p && { env: p.env.value, low: p.low.value, high: p.high.value, core: p.core.value, x: START[0], z: START[1] }; },
    get state() { return { at, x, z, drape: lifted, left: later.length, states: halls.map(h => h.state), swing: show?.swing ?? 0, clock: show?.clock() ?? 0, stage: show?.stage, video: show?.video.currentTime ?? 0, film: film.active, sound: sound.state }; }, // للفحص
  };
  function detach() {
    if (!room) return;
    room.annexes.delete(annex);
    root.removeFromParent();
    room = null;
    if (at >= 0) { at = -1; tell(false); }
  }
  function tell(sudden) {                       // تبدل العقد: الصورة والشاشة والصوت يتبدلن سوا
    film.set(at < 0 ? null : at, sudden && at >= 0);
    world.shared.film = film;
    world.shared.age = at < 0 ? null : { index: at, year: LOOKS[at].year };
    sound.enter(at, sudden);
  }

  const unlock = () => { sound.unlock(); show?.prime(); };
  addEventListener('pointerdown', unlock);
  addEventListener('keydown', unlock);

  return {
    update(dt, time) {
      const current = world.shared.room;
      if (room !== current) detach();
      if (!current?.ready) return false;
      if (!room) { room = current; room.group.add(root); room.annexes.add(annex); }
      [x, z] = room.local(camera.position.x, camera.position.z);

      // التحميل: وحدة وحدة، الأقرب أول
      const wanted = at >= 0 ? [at, at + 1, at - 1, ...(porch() ? [at - 2] : []), at + 2] : world.shared.cinema.want ? [0, 1] : [];
      if (!busy) for (const i of wanted) {
        const hall = halls[i];
        if (!hall || hall.state === 'ready' || hall.state === 'loading' || hall.state === 'failed' && performance.now() < hall.retry) continue;
        busy = true;
        load(hall).finally(() => { busy = false; });
        break;
      }
      if (wanted.length && !busy) ahead();
      let dark = null;
      if (at >= 0) for (const hall of halls) if (hall.i && hall.state === 'ready' && Math.abs(hall.i - at) > (at === HALL && !porch() ? 1 : 2)) raze(hall); // الأول يبقى: ستيل المصعد يعكسه
      for (const hall of halls) if (hall.state === 'ready' && !hall.place.ready.value) dark ??= hall;
      if (dark) mirror(dark);

      const was = at, now = room.inside && open() && z <= 0.02 ? find(x, z) : -1;
      if (now !== at) { if (at === HALL) show?.rest(); at = now; tell(was >= 0); if (at === HALL && was >= 0 && show) show.begin(); }
      film.update(dt, time);
      if (at < 0) return dark ? 'view' : false;

      const beat = Math.sin(time * 1.7) + Math.sin(time * 4.3) + Math.sin(time * 9.1); // نيون تعبان: يرمش مرات
      flicker.value = calm ? 1 : beat > 1.9 ? 0.35 + 0.5 * Math.abs(Math.sin(time * 47)) : 0.97 + 0.03 * Math.sin(time * 71);
      const [lx, lz] = halls[at].into(x, z);
      sound.move(lx, lz);
      if (halls[at].haze) halls[at].haze.material.uniforms.time.value = calm ? 0 : time;
      let result = hang(dt) ? 'view' : film.moving || (at === HALL ? 'ambient' : false);
      if (at >= HALL - 1 && show) {
        const [hx, hz] = halls[HALL].into(x, z), want = at === HALL && Math.abs(hz + 1.7) < 1.45 && Math.abs(hx) < 1.3 ? 1 : 0, before = show.swing;
        show.swing = THREE.MathUtils.clamp(show.swing + (want ? dt / 0.9 : -dt / 1.6), 0, 1);
        if (before !== show.swing) {
          if (!before) sound.creak();
          const a = show.swing * show.swing * (3 - 2 * show.swing) * 1.5;
          halls[HALL].doors.slice(0, 2).forEach((door, k) => { door.rotation.y = k ? -a : a; });
          result = 'view';
        }
        if (side) side.pivot.rotation.y = -2.72 * side.swing * side.swing * (3 - 2 * side.swing);
        if (at === HALL) show.play(dt, time, hz < 0 || show.swing > 0);
      }
      return result;
    },
    dispose() {
      disposed = true;
      detach();
      world.shared.cinema = world.shared.film = world.shared.age = null;
      removeEventListener('pointerdown', unlock);
      removeEventListener('keydown', unlock);
      for (const hall of halls) if (hall.group) raze(hall);
      drape.geometry.dispose(); drape.material.dispose();
      film.dispose();
      sound.dispose();
    },
  };
}
