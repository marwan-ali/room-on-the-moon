import { fetchAsset } from '../assets.js';

/* ---------- طبقة القمر ----------
   أرض حقيقية (مجسم) يمشي عليها اللاعب، وضوءها وظلالها مخبوزة بصورة.
   بعدها أرض تنحدر وتختفي، ووراها الأفق: صورة ثابتة ملفوفة حول المشهد. */
export async function loadMoon(progress) {
  const names = ['moon-ground.jpg', 'moon-around.jpg', 'moon-horizon.jpg', 'moon-soil.jpg', 'earth.jpg', 'moon-heights.json', 'moon-far-1.jpg', 'moon-far-2.jpg'];
  let done = 0;
  const files = await Promise.all(names.map(async name => {
    const data = await fetchAsset(name);
    progress(++done, names.length);
    return data;
  }));
  const [ground, around, horizon, soil, earth, heights, ...far] = files;
  return { ground, around, horizon, soil, earth, heights, far };
}

export function buildMoon({ THREE, group, material, CONFIG, world, assets }) {
  const M = CONFIG.moon;
  world.setEnvironment(CONFIG.worlds.moon);

  const textures = [];
  const texture = (image, options = {}) => {
    const t = new THREE.Texture(image);
    Object.assign(t, { colorSpace: THREE.SRGBColorSpace, flipY: false, needsUpdate: true }, options);
    textures.push(t);
    return t;
  };
  const flipped = image => {                   // للصور الواقفة: أول سطر فوق
    const t = texture(image);
    t.repeat.set(1, -1);
    t.offset.set(0, 1);
    return t;
  };

  // ---- الأرض ----
  const [near, around] = assets.heights;
  const soil = texture(assets.soil, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping,
    anisotropy: Math.min(4, world.renderer.capabilities.getMaxAnisotropy()) });
  function terrain({ size, n, mm }, image, hole = 0) {
    const position = [], uv = [], uv1 = [], index = [], step = size / (n - 1);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = i * step - size / 2, z = j * step - size / 2;
      position.push(x, mm[j * n + i] / 1000, z);
      uv.push(x / M.soilTile, z / M.soilTile);
      uv1.push(i / (n - 1), j / (n - 1));
    }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
      const cx = (i + 0.5) * step - size / 2, cz = (j + 0.5) * step - size / 2;
      if (Math.max(Math.abs(cx), Math.abs(cz)) < hole) continue; // مكان الأرض القريبة
      const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
      index.push(a, c, b, b, c, d);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setAttribute('uv1', new THREE.Float32BufferAttribute(uv1, 2));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    const baked = texture(image, { channel: 1, anisotropy: 2 });
    // اللون = نسيج التربة × الضوء المخبوز. ٠٫٤٢ هو متوسط سطوع النسيج
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
      map: soil, lightMap: baked, lightMapIntensity: Math.PI / 0.42 }));
    group.add(mesh);
    return geometry;
  }
  const nearGeometry = terrain(near, assets.ground);
  terrain(around, assets.around, near.size / 2);

  // طبقة شفافة تستقبل ظل الأجسام المتحركة فوق الضوء المخبوز
  const shadows = new THREE.Mesh(nearGeometry, new THREE.ShadowMaterial({ opacity: 0.94 }));
  shadows.receiveShadow = true;
  shadows.renderOrder = 1;
  group.add(shadows);

  function floor(x, z) {
    const { size, n, mm } = near, cells = n - 1;
    const u = THREE.MathUtils.clamp((x / size + 0.5) * cells, 0, cells - 1e-3);
    const v = THREE.MathUtils.clamp((z / size + 0.5) * cells, 0, cells - 1e-3);
    const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * n + i;
    return ((mm[k] * (1 - a) + mm[k + 1] * a) * (1 - b) + (mm[k + n] * (1 - a) + mm[k + n + 1] * a) * b) / 1000;
  }

  // ---- الصخور ----
  let seed = 11;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function rockGeometry(segments) {
    const g = new THREE.SphereGeometry(1, segments, Math.round(segments * 0.7));
    const p = g.attributes.position, v = new THREE.Vector3(), k = random() * 9;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      let bump = 1, size = 0.17;
      for (let f = 2.1; f < 40; f *= 1.9, size *= 0.52) { // طبقات نتوءات من الكبير إلى الصغير
        bump += size * Math.sin(v.x * f + v.y * f * 0.6 + k * f) * Math.cos(v.z * f - v.y * f * 0.8 + k);
      }
      p.setXYZ(i, v.x * bump, v.y * bump * 0.72, v.z * bump * 0.88);
    }
    g.computeVertexNormals();
    return g;
  }
  const rockMaterial = () => material({ map: soil, color: new THREE.Color(0.66, 0.64, 0.61).multiplyScalar(1 / 0.42) });
  const solids = M.boulders.map(([x, z, r]) => {
    const rock = new THREE.Mesh(rockGeometry(56), rockMaterial());
    rock.scale.setScalar(r);
    rock.rotation.y = random() * 6;
    rock.position.set(x, floor(x, z) + r * 0.35, z);
    rock.castShadow = rock.receiveShadow = true;
    group.add(rock);
    return rock;
  });
  const pebbles = new THREE.InstancedMesh(rockGeometry(9), rockMaterial(), M.pebbles);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < M.pebbles; i++) {
    const angle = random() * Math.PI * 2, distance = 1.3 + 9.5 * Math.sqrt(random());
    const x = Math.cos(angle) * distance, z = Math.sin(angle) * distance;
    const r = 0.014 / Math.pow(1 - random() * 0.97, 0.45);
    dummy.position.set(x, floor(x, z) + r * 0.3, z);
    dummy.rotation.set(random(), random() * 6, random());
    dummy.scale.setScalar(r);
    dummy.updateMatrix();
    pebbles.setMatrixAt(i, dummy.matrix);
  }
  pebbles.castShadow = pebbles.receiveShadow = true;
  group.add(pebbles);

  // ---- الصور الثابتة: الأفق والأرض والشمس ----
  const top = THREE.MathUtils.degToRad(90 - 22.5); // الصورة تغطي من +٢٢٫٥ إلى −٦٧٫٥ درجة
  const horizon = new THREE.Mesh(
    new THREE.SphereGeometry(200, 96, 24, 0, Math.PI * 2, top, Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: flipped(assets.horizon), side: THREE.BackSide }),
  );
  horizon.renderOrder = 1;                     // ينرسم آخر شي، فما يضيع وقت على المخفي وراء الأرض
  group.add(horizon);
  // شريط الجبال بضعف الدقة، حتى يتحمل زوم الكاميرا (من +١٣ إلى −٧ درجات)
  assets.far.forEach((image, i) => {
    const strip = new THREE.Mesh(
      new THREE.SphereGeometry(198, 64, 10, i * Math.PI, Math.PI, (90 - 22.5 + 432 / 4096 * 90) * Math.PI / 180, (1342 - 432) / 4096 * Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: flipped(image), side: THREE.BackSide }));
    strip.renderOrder = 1;
    group.add(strip);
  });
  function skyImage(map, direction, degrees) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, blending: THREE.AdditiveBlending, depthWrite: false }));
    sprite.position.set(...direction).setLength(190);
    sprite.scale.setScalar(2 * 190 * Math.tan(THREE.MathUtils.degToRad(degrees) / 2));
    group.add(sprite);
  }
  skyImage(flipped(assets.earth), M.earth.direction, M.earth.degrees / 0.9);

  const glow = Object.assign(document.createElement('canvas'), { width: 256, height: 256 });
  const g2 = glow.getContext('2d');
  const gradient = g2.createRadialGradient(128, 128, 0, 128, 128, 128);
  [[0, '#fff'], [0.06, '#fff'], [0.085, '#8a8780'], [0.2, '#2b2a28'], [0.5, '#0a0a09'], [1, '#000']]
    .forEach(([at, color]) => gradient.addColorStop(at, color));
  g2.fillStyle = gradient;
  g2.fillRect(0, 0, 256, 256);
  skyImage(texture(glow), CONFIG.worlds.moon.sun.position, 14);

  return {
    solids, floor,
    bounds: Math.sqrt(CONFIG.ground.area) / 2,
    dispose() { textures.forEach(t => t.dispose()); pebbles.dispose(); },
  };
}
