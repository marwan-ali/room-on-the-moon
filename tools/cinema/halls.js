/* هندسة الممرات. كل ممر بمحاوره: اللاعب يمشي باتجاه z السالب، x يمين، بمتر بشري.
   يبدي بمربع الانعطافة (z من 1.6 إلى -1.6) وينتهي عند z = -12.4، والممر الجاي يكمل من هناك. */
import * as THREE from './three.module.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const HALF = 1.6, END = -12.4, STEP = 14, GATE = 2.5;
export const TURNS = [0, 1, -1, -1, 1, 1, -1];  // ١ يمين، -١ يسار، قبل كل ممر
export const DECADE = [70, 60, 50, 40, 30, 20, 0];     // عقد كل ممر. ٠ = القاعة
export const SIDE = { x: -5.15, z: -13.3, w: 0.9, h: 2.05 }; // باب القاعة الجانبي: وجهه، مركزه، عرضه، ارتفاعه
const HEIGHT = [2.8, 3.25, 2.9, 3, 3.35, 3.25, 3.25];

export function build(era, tex, posterRects, list) {
  const P = [], I = [], A = [], lights = [], solids = [], stack = []; let M = new THREE.Matrix4();
  const N3 = new THREE.Matrix3(), H = HEIGHT[era], Y = DECADE[era], pick = o => o[Y] ?? o.z; // z: الباقي
  let seed = 9 + era * 57; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const at = (x, y, z, ry, f, rx = 0, rz = 0) => { stack.push(M.clone()); M.multiply(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(1, 1, 1))); f(); M = stack.pop(); };
  const lin = c => { const k = new THREE.Color(c); return [k.r, k.g, k.b]; };

  // ---- الخامات: ٠ أطلس، ١ أرضية، ٢ حائط، ٣ سقف، ٤ بوسترات، ٥ تلبيسة، ٦ و٧ دفتا الباب، ٨ باب الخدمة ----
  const art = tex.art, sizes = { 1: 1.1, 2: 1.3, 3: 1.2, 5: 1 };
  Object.assign(sizes, pick({ 70: { 1: 0.8 }, 60: { 5: 0.9, 2: 0.8 }, 50: { 1: 1.2, 2: 1.15 }, 40: { 1: 1.25, 2: 1.05 }, 30: { 1: 1.0, 2: 1.0, 3: 1.05 }, 20: { 1: 1.6, 2: 0.95 }, 0: { 5: 0.9, 2: 0.8 } }));
  const dims = m => (m === 4 ? [posterRects.cv.width, posterRects.cv.height] : [1024, 1024]);
  const small = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  small.imageSmoothingQuality = 'high';
  const memo = new Map();
  const average = (cv, r) => { const key = `${cv.id ||= Math.random()}${r}`; if (!memo.has(key)) { const t = Object.assign(document.createElement('canvas'), { width: 16, height: 16 }).getContext('2d', { willReadFrequently: true }); t.imageSmoothingQuality = 'high'; t.drawImage(cv, ...r, 0, 0, 16, 16); const d = t.getImageData(0, 0, 16, 16).data, s = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) s[k] += (d[i + k] / 255) ** 2.2 / 256; memo.set(key, s); } return memo.get(key); };
  const picture = { 1: tex.floor, 2: tex.wall, 3: tex.ceil, 5: tex.trim };
  // o: c لون، m خامة، r مستطيل بالأطلس، e سطوع ذاتي، gl لمعة ٠-١، bl وميض (١ نيون تعبان، ٢ شاشة)، mm متر لكل تكرار
  function vert(p, n, u, v, o) {
    const q = p.clone().applyMatrix4(M), k = n.clone().applyMatrix3(N3).normalize(), m = o.m ?? 0; let U = u, W = v;
    if (m === 0 || m >= 4 && m !== 5) { const r = o.r ?? art.rects.white, [w, h] = dims(m); U = (r[0] + u * r[2]) / w; W = (r[1] + (1 - v) * r[3]) / h; }
    P.push(q.x, q.y, q.z, k.x, k.y, k.z, U, W, ...lin(o.c ?? '#fff'), o.part ?? m, o.e ?? 0, o.gl ?? 0, o.bl ?? 0);
    return P.length / 15 - 1;
  }
  function tri(a, b, c, o) {
    I.push(a, b, c); const m = o.m ?? 0, k = lin(o.c ?? '#fff');
    const t = picture[m] ? average(picture[m], [0, 0, 512, 512]) : o.r ? average(m === 4 ? posterRects.cv : art.cv, o.r) : [1, 1, 1];
    A.push(k[0] * t[0], k[1] * t[1], k[2] * t[2], o.e ? 1 : 0);
  }
  function quad(c, u, v, o = {}) {
    N3.getNormalMatrix(M); const lu = u.length(), lv = v.length(), res = o.res ?? 0.14, nu = Math.max(1, Math.ceil(lu / res)), nv = Math.max(1, Math.ceil(lv / res)), n = u.clone().cross(v).normalize(), id = [];
    const wu = u.clone().normalize(), wv = v.clone().normalize(), s = o.mm ?? sizes[o.m];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const a = i / nu, b = j / nv, p = c.clone().addScaledVector(u, a - 0.5).addScaledVector(v, b - 0.5);
      const tiled = picture[o.m]; id.push(vert(p, n, tiled ? p.dot(wu) / s : a, tiled ? (o.fit ? 1 - b : -p.dot(wv) / s) : b, o));
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, d = a + nu + 1; tri(id[a], id[a + 1], id[d + 1], o); tri(id[a], id[d + 1], id[d], o); }
  }
  function box(x, y, z, w, h, d, o = {}) {      // f: خيارات لوجه بعينه (R L T B F K)
    const f = o.f ?? {}, Q = (k, c, u, v) => { if (!(o.skip ?? '').includes(k)) quad(c, u, v, { ...o, ...f[k] }); };
    Q('R', V(x + w / 2, y, z), V(0, 0, -d), V(0, h, 0)); Q('L', V(x - w / 2, y, z), V(0, 0, d), V(0, h, 0)); Q('T', V(x, y + h / 2, z), V(w, 0, 0), V(0, 0, -d));
    Q('B', V(x, y - h / 2, z), V(w, 0, 0), V(0, 0, d)); Q('F', V(x, y, z + d / 2), V(w, 0, 0), V(0, h, 0)); Q('K', V(x, y, z - d / 2), V(-w, 0, 0), V(0, h, 0));
  }
  function geo(G, o = {}) { N3.getNormalMatrix(M); const p = G.attributes.position, n = G.attributes.normal, u = G.attributes.uv, b = P.length / 15; for (let i = 0; i < p.count; i++) vert(V(0, 0, 0).fromBufferAttribute(p, i), V(0, 0, 0).fromBufferAttribute(n, i), u.getX(i), u.getY(i), o); const x = G.index.array; for (let i = 0; i < x.length; i += 3) tri(b + x[i], b + x[i + 1], b + x[i + 2], o); }
  const cyl = (x, y, z, r1, r2, h, o, s = 14, open = false) => at(x, y, z, 0, () => geo(new THREE.CylinderGeometry(r1, r2, h, s, Math.max(1, Math.round(h / 0.25)), open), o));
  const rod = (a, b, r, o, s = 8) => { const d = b.clone().sub(a), G = new THREE.CylinderGeometry(r, r, d.length(), s, Math.max(1, Math.ceil(d.length() / 0.25)), true); G.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())); G.translate(...a.clone().add(b).multiplyScalar(0.5).toArray()); geo(G, o); };
  const ball = (x, y, z, r, o, s = 14, sy = 1) => at(x, y, z, 0, () => geo(new THREE.SphereGeometry(r, s, Math.round(s * 0.7)).scale(1, sy, 1), o));
  function soft(x, y, z, w, h, d, r, o = {}) {  // صندوق بحواف مدورة: للجلود والمخدات
    const s = l => Math.max(3, Math.min(8, Math.ceil(l / 0.1))), G = new THREE.BoxGeometry(w, h, d, s(w), s(h), s(d)), p = G.attributes.position, n = G.attributes.normal, a = V(0, 0, 0), b = V(0, 0, 0);
    for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i); b.set(Math.max(-w / 2 + r, Math.min(w / 2 - r, a.x)), Math.max(-h / 2 + r, Math.min(h / 2 - r, a.y)), Math.max(-d / 2 + r, Math.min(d / 2 - r, a.z))); a.sub(b); if (a.lengthSq() > 1e-9) { a.normalize(); n.setXYZ(i, a.x, a.y, a.z); b.addScaledVector(a, r); } p.setXYZ(i, b.x, b.y, b.z); }
    at(x, y, z, 0, () => geo(G, o));
  }
  const solid = (x, z, w, d, h = 1.1) => { const c = []; for (const [a, b] of [[-1, -1], [1, 1]]) c.push(V(x + a * w / 2, 0, z + b * d / 2).applyMatrix4(M)); solids.push([Math.min(c[0].x, c[1].x), Math.max(c[0].x, c[1].x), 0, h, Math.min(c[0].z, c[1].z), Math.max(c[0].z, c[1].z)].map(v => +v.toFixed(3))); };
  const lamp = (p, r, c) => { const q = p.clone().applyMatrix4(M); lights.push([0, q.x, q.y, q.z, r, 0, 0, 0, 0, 0, 0, 0, 0, ...c]); };
  const panel = (c, u, v, col) => { const q = c.clone().applyMatrix4(M), r = new THREE.Matrix3().setFromMatrix4(M), a = u.clone().applyMatrix3(r), b = v.clone().applyMatrix3(r), n = a.clone().cross(b).normalize(); lights.push([1, q.x, q.y, q.z, a.x, a.y, a.z, b.x, b.y, b.z, n.x, n.y, n.z, ...col]); };
  const neon = (pts, c, col, r = 0.011, bl = 0) => { for (let i = 0; i + 1 < pts.length; i++) { rod(pts[i], pts[i + 1], r, { c, e: 1.9, bl }, 6); const l = pts[i].distanceTo(pts[i + 1]), n = Math.max(1, Math.round(l / 0.9)); for (let k = 0; k < n; k++) lamp(pts[i].clone().lerp(pts[i + 1], (k + 0.5) / n), 0.03, col.map(v => v * l / n)); } };
  // ---- على الحائط: x مع الحائط، y فوق، z طالع منه ----
  const LEFT = -HALF, RIGHT = HALF, open = TURNS[era];
  const on = (side, along, f) => side === 'L' ? at(LEFT, 0, along, Math.PI / 2, f) : side === 'R' ? at(RIGHT, 0, along, -Math.PI / 2, f) : at(along, 0, HALF, Math.PI, f);
  const hang = n => { const r = posterRects.rects[n]; return { m: 4, r, res: 0.2 }; };
  const palace = Y === 60 || Y === 0, brass = palace || Y === 30 || Y === 20; // المخمل الأحمر، والمعادن الذهبية
  const GOLD = { c: '#c79f4c', gl: 0.85 }, CHROME = { c: '#c9ced8', gl: 0.92 }, metal = brass ? GOLD : Y === 50 ? CHROME : { c: '#aeb4bb', gl: 0.85 };
  function poster(name, k = 1) {                // إطار كل عقد غير
    const w = 0.82 * k, h = 1.23 * k, y = 1.5 + (k > 1 ? 0.06 : 0), o = hang(name), A = w / 2, B = h / 2;
    const frame = (t, d, q, grow = 0) => { for (const s of [-1, 1]) { box(s * (A + grow + t / 2), y, d / 2, t, h + 2 * (t + grow), d, q); box(0, y + s * (B + grow + t / 2), d / 2, w + 2 * grow, t, d, q); } };
    const face = (z, extra) => quad(V(0, y, z), V(w, 0, 0), V(0, h, 0), { ...o, gl: 0.34, ...extra });
    if (Y === 50) {                             // كروم ومصابيح
      frame(0.1, 0.06, CHROME); face(0.05, { e: 0.8 });
      for (let i = -4; i <= 4; i++) for (const s of [-1, 1]) ball(i * (A + 0.05) / 4.5, y + s * (B + 0.05), 0.065, 0.017, { c: '#ffe3b0', e: 1.9 }, 6);
      for (let i = -5; i <= 5; i++) for (const s of [-1, 1]) ball(s * (A + 0.05), y + i * (B + 0.05) / 6, 0.065, 0.017, { c: '#ffe3b0', e: 1.9 }, 6);
      panel(V(0, y, 0.09), V(w, 0, 0), V(0, h, 0), [0.5, 0.38, 0.24]);
      return;
    }
    const q = { 70: { c: '#5b3214', gl: 0.3 }, 40: { c: '#141211', gl: 0.45 }, 30: { c: '#0d0d10', gl: 0.5 }, 20: { c: '#8a6428', gl: 0.8 } }[Y] ?? { c: '#b98a35', gl: 0.8 };
    if (Y === 30) {                             // درجات ذهب وأسود، وتاج أعمدة فوق
      frame(0.022, 0.075, GOLD); frame(0.045, 0.055, q, 0.022); frame(0.016, 0.065, GOLD, 0.067);
      for (let i = -3; i <= 3; i++) { const l = 0.2 - Math.abs(i) * 0.045; box(i * 0.05, y + B + 0.083 + l / 2, 0.035, 0.028, l, 0.05, i % 2 ? q : GOLD); }
    } else frame(0.075, 0.05, q);
    if (palace || Y === 20) { frame(0.025, 0.085, { c: '#e0bd6a', gl: 0.8 }); for (const s of [-1, 1]) for (const t of [-1, 1]) ball(s * (A + 0.04), y + t * (B + 0.04), 0.05, Y === 20 ? 0.065 : 0.05, q, 10, 1); }
    if (Y === 20) { for (let i = -4; i <= 4; i++) ball(i * 0.055, y + B + 0.12 - Math.abs(i) * 0.012, 0.04, 0.04 - Math.abs(i) * 0.004, GOLD, 8); }
    if (Y === 40) frame(0.012, 0.06, { c: '#c4c8cc', gl: 0.85 });
    face(Y === 70 ? 0.025 : 0.045, {});
    const top = y + B + (Y === 30 ? 0.36 : 0.2), m = Y === 30 || Y === 20 ? GOLD : q; rod(V(-0.2, top, 0.2), V(0.2, top, 0.2), 0.028, m, 10); rod(V(0, top - 0.06, 0.02), V(0, top, 0.2), 0.009, m); quad(V(0, top - 0.03, 0.2), V(0.36, 0, 0), V(0, 0, 0.04), { c: '#fff0c8', e: 1.9 });
    lamp(V(0, top - 0.08, 0.24), 0.05, Y === 40 ? [0.62, 0.56, 0.48] : [0.62, 0.47, 0.28]);
  }
  function doors(i) {                           // باب قاعة مسدود، وفوقه رقمها واسم الفيلم
    const col = pick({ 70: '#7a3b16', 60: '#7a0f19', 50: '#b3202c', 40: '#3a2418', 30: '#0e0e12', 20: '#4a2212', z: '#7a0f19' }), side = brass ? GOLD : Y === 50 ? CHROME : { c: '#15161a', gl: 0.3 };
    for (const s of [-1, 1]) {
      box(s * 0.39, 1.06, 0.025, 0.765, 2.1, 0.05, { c: col, gl: pick({ 50: 0.3, 30: 0.5, z: 0.16 }) });
      const pane = (x, y, w, h) => { quad(V(x, y, 0.053), V(w, 0, 0), V(0, h, 0), { c: '#d9cfae', e: 0.42, gl: 0.3 }); for (const t of [-1, 1]) { box(x + t * w / 2, y, 0.056, 0.02, h + 0.02, 0.02, side); box(x, y + t * h / 2, 0.056, w, 0.02, 0.02, side); } };
      if (Y === 40) pane(s * 0.39, 1.5, 0.5, 0.8);                                       // زجاج مضبب مثل باب مكتب
      else if (Y === 20) for (const t of [0, 1, 2]) pane(s * 0.39, 1.15 + t * 0.33, 0.44, 0.27);
      else if (Y === 30) for (let k = 0; k < 7; k++) { const a = k / 6 * Math.PI / 2; rod(V(s * 0.03, 1.0, 0.057), V(s * (0.03 + 0.7 * Math.cos(a)), 1.0 + 0.98 * Math.sin(a), 0.057), 0.011, GOLD, 6); } // شمس نصها بكل دفة
      else at(s * 0.39, 1.52, 0.052, 0, () => { geo(new THREE.CircleGeometry(0.13, 22), { c: '#0a0a0c', gl: 0.55 }); geo(new THREE.TorusGeometry(0.14, 0.016, 8, 26), metal); });
      rod(V(s * 0.09, 0.9, 0.09), V(s * 0.09, 1.25, 0.09), 0.013, metal); for (const t of [0.92, 1.23]) rod(V(s * 0.09, t, 0.04), V(s * 0.09, t, 0.09), 0.01, metal);
      box(s * 0.39, 0.14, 0.053, 0.74, 0.24, 0.006, metal); box(s * 0.83, 1.09, 0.05, 0.1, 2.18, 0.1, side);
    }
    box(0, 2.16, 0.05, 1.76, 0.09, 0.1, side);
    const r = art.rects['door' + i], c = average(art.cv, r); box(0, 2.42, 0.07, 1.32, 0.31, 0.14, { c: '#17181b', gl: 0.4, skip: 'F' }); quad(V(0, 2.42, 0.141), V(1.3, 0, 0), V(0, 0.29, 0), { r, e: 1.15, res: 0.3 }); panel(V(0, 2.42, 0.16), V(1.3, 0, 0), V(0, 0.29, 0), c.map(v => 0.1 + v * 0.55));
    solid(0, 0.05, 1.8, 0.1, 2.2);
  }

  // ---- بروبز ----
  const trash = () => {                         // سلة كل عقد
    if (Y === 50) { cyl(0, 0.42, 0.27, 0.2, 0.19, 0.84, { c: '#b4b8be', gl: 0.86 }, 22, true); cyl(0, 0.5, 0.27, 0.203, 0.203, 0.09, { c: '#b3202c', gl: 0.3 }, 22, true); ball(0, 0.84, 0.27, 0.2, { c: '#c9ced4', gl: 0.86 }, 20, 0.75); at(0, 0.92, 0.45, 0, () => quad(V(0, 0, 0), V(0.17, 0, 0), V(0, 0.09, 0), { c: '#060607' }), -0.55); solid(0, 0.27, 0.4, 0.4); return; }
    const c = pick({ 70: { c: '#c4581c', gl: 0.35 }, 40: { c: '#2a2624', gl: 0.5 }, 30: { c: '#101014', gl: 0.55 }, z: GOLD }); cyl(0, 0.36, 0.26, 0.17, 0.15, 0.72, c, 22, true); if (Y === 30) for (const y of [0.1, 0.36, 0.62]) cyl(0, y, 0.26, 0.176, 0.174, 0.03, GOLD, 22);
    cyl(0, 0.73, 0.26, 0.185, 0.185, 0.03, { c: '#d8d2c4', gl: 0.8 }, 22); cyl(0, 0.747, 0.26, 0.155, 0.155, 0.012, { c: '#cbbd9c' }, 20); for (let i = 0; i < 5; i++) at(-0.08 + i * 0.04, 0.765, 0.22 + rnd() * 0.08, rnd() * 3, () => cyl(0, 0, 0, 0.005, 0.005, 0.045, { c: i % 2 ? '#f4efe4' : '#d89a4c' }, 6), 0.5); solid(0, 0.26, 0.38, 0.38);
  };
  const spill = n => { for (let i = 0; i < n; i++) { const a = rnd() * 6.3, r = rnd() ** 0.6 * 0.55; at(Math.cos(a) * r, 0.012, Math.sin(a) * r, rnd() * 6, () => box(0, 0, 0, 0.018, 0.016, 0.02, { c: rnd() < 0.3 ? '#e8c65a' : '#f7f1da', res: 1 }), rnd()); } }; // فشار واگع
  const striped = (r1, r2, h, y, z) => { for (let i = 0; i < 3; i++) at(0, y, z, 0, () => geo(new THREE.CylinderGeometry(r1, r2, h, 10, Math.max(1, Math.round(h / 0.2)), true, i * 2.0944, 2.0944), { r: art.rects.popcorn })); }; // الاسم ثلاث مرات حول العلبة
  const bucket = (x, z) => at(x, 0, z, rnd() * 6, () => { at(0, 0.09, 0, 0, () => { striped(0.088, 0.066, 0.17, 0, 0); geo(new THREE.CylinderGeometry(0.084, 0.063, 0.165, 18, 1, true).scale(-1, 1, 1), { c: '#e8e0cc' }); }, 1.5); });
  const ticket = (x, z) => at(x, 0.004, z, rnd() * 6, () => quad(V(0, 0, 0), V(0.085, 0, 0), V(0, 0, -0.038), { r: art.rects.ticket, res: 1 }));
  const post = (x, z) => { const m = Y === 70 ? GOLD : metal; cyl(x, 0.012, z, 0.15, 0.16, 0.024, m, 22); cyl(x, 0.5, z, 0.022, 0.022, 0.96, m, 12, true); ball(x, 1, z, 0.045, m, 14); solid(x, z, 0.16, 0.16, 1); };
  const rope = (a, b) => { let last = null; for (let i = 0; i <= 12; i++) { const t = i / 12, p = V(a[0] + (b[0] - a[0]) * t, 0.9 - 0.8 * t * (1 - t), a[1] + (b[1] - a[1]) * t); if (last) rod(last, p, 0.019, { c: pick({ 70: '#c4581c', 40: '#2a1a1c', 30: '#0f5a50', 20: '#5a2a16', z: '#8c1522' }) }, 8); last = p; } };
  const queue = () => { post(-0.75, 0.42); post(0.75, 0.42); rope([-0.75, 0.42], [0.75, 0.42]); };
  const bench = c => { soft(0, 0.4, 0.26, 1.5, 0.14, 0.46, 0.05, { c, gl: 0.16 }); soft(0, 0.68, 0.07, 1.5, 0.44, 0.12, 0.05, { c, gl: 0.16 }); for (const x of [-0.62, 0.62]) for (const z of [0.08, 0.42]) cyl(x, 0.17, z, 0.018, 0.014, 0.34, Y === 50 ? CHROME : Y === 30 ? GOLD : { c: '#5b3214' }, 8, true); solid(0, 0.26, 1.5, 0.5, 0.48); };
  const plant = c => { cyl(0, 0.19, 0.3, 0.17, 0.13, 0.38, { c, gl: 0.3 }, 20, true); cyl(0, 0.36, 0.3, 0.155, 0.155, 0.02, { c: '#2a1c12' }, 16); for (let i = 0; i < 15; i++) { const a = i * 2.4, G = new THREE.PlaneGeometry(0.075, 0.95, 2, 8), p = G.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k) + 0.475, t = y / 0.95; p.setXYZ(k, p.getX(k) * Math.sin(Math.min(1, t * 1.25 + 0.12) * Math.PI) * 1.4, y * (0.92 - t * 0.28), 0.42 * t * t * (0.5 + 0.5 * ((i * 7) % 5) / 4)); } G.computeVertexNormals(); at(0, 0.36, 0.3, a, () => { const k = { c: ['#2f6b34', '#3f8a40', '#27592d'][i % 3], gl: 0.1 }; geo(G, k); const B = G.clone(); B.index.array.reverse(); const n = B.attributes.normal; for (let q = 0; q < n.array.length; q++) n.array[q] *= -1; geo(B, k); }); } solid(0, 0.3, 0.36, 0.36, 1); };
  const reach = palace || Y === 20 ? 0.24 : Y === 30 ? 0.15 : 0.07; // بعض العقود وراء اللافتة ستار أو عمود، فتطلع قدامه
  const exit = () => { box(0, 2.62, reach / 2 + 0.005, 0.42, 0.2, reach - 0.01, { c: '#dcdcd6', skip: 'F' }); quad(V(0, 2.62, reach + 0.001), V(0.4, 0, 0), V(0, 0.18, 0), { r: art.rects.exit, e: 1.3 }); lamp(V(0, 2.6, reach + 0.09), 0.05, [0.2, 0.03, 0.02]); };
  const big = (r, w, h, d, side, e = 1) => { box(0, h / 2, d / 2, w, h, d, { c: side, gl: 0.2, skip: 'F' }); quad(V(0, h / 2, d + 0.001), V(w, 0, 0), V(0, h, 0), { r: art.rects[r], e, res: 0.2, gl: 0.3 }); solid(0, d / 2, w, d, h); };
  const curtain = (w, c = '#8e0f1c') => { const G = new THREE.PlaneGeometry(w, 2.75, Math.round(w * 44), 10), p = G.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, 0.09 + 0.045 * Math.sin(x * 38 + Math.sin(y * 2) * 0.6) + 0.012 * Math.sin(x * 91)); } G.computeVertexNormals(); at(0, 1.42, 0, 0, () => geo(G, { c })); box(0, 2.83, 0.1, w + 0.1, 0.16, 0.2, { c: '#c79f4c', gl: 0.75 }); for (let x = -w / 2; x < w / 2; x += 0.045) rod(V(x, 0.12, 0.13), V(x, 0.03, 0.13), 0.009, { c: '#d8b055', gl: 0.4 }, 5); };
  const wagon = () => {                         // عربة فشار
      box(0, 0.7, 0.32, 0.62, 0.36, 0.46, { c: '#b01620', gl: 0.35, f: { F: { c: '#fff', r: art.rects.cart } } }); for (const x of [-0.25, 0.25]) for (const z of [0.13, 0.51]) rod(V(x, 0.88, z), V(x, 1.5, z), 0.012, { c: '#d8b055', gl: 0.88 }); box(0, 0.895, 0.32, 0.6, 0.02, 0.44, { c: '#d8b055', gl: 0.8 }); box(0, 1.53, 0.32, 0.66, 0.07, 0.5, { c: '#b01620', gl: 0.35 }); at(0, 1.62, 0.32, Math.PI / 4, () => cyl(0, 0, 0, 0.1, 0.42, 0.14, { c: '#b01620', gl: 0.35 }, 4)); for (let i = 0; i < 90; i++) { const X = (rnd() - 0.5) * 0.5, Z = (rnd() - 0.5) * 0.36; ball(X, 0.93 + rnd() * 0.05 + 0.1 * (1 - Math.abs(X) * 4) * (rnd()), 0.32 + Z, 0.022, { c: rnd() < 0.3 ? '#f0cf6a' : '#fbf5e0' }, 8); } cyl(0, 1.36, 0.32, 0.08, 0.06, 0.12, { c: '#c4c8cc', gl: 0.88 }, 16); rod(V(0, 1.42, 0.32), V(0, 1.5, 0.32), 0.01, { c: '#c4c8cc', gl: 0.8 }); quad(V(0, 1.49, 0.32), V(0.5, 0, 0), V(0, 0, 0.34), { c: '#ffe0a0', e: 1.8 }); panel(V(0, 1.47, 0.32), V(0.5, 0, 0), V(0, 0, 0.34), [0.5, 0.38, 0.2]);
      for (const s of [-1, 1]) at(s * 0.33, 0.27, 0.32, Math.PI / 2, () => { geo(new THREE.TorusGeometry(0.255, 0.014, 6, 28), { c: '#d8b055', gl: 0.7 }); for (let i = 0; i < 6; i++) rod(V(0, 0, 0), V(Math.cos(i * 1.047) * 0.25, Math.sin(i * 1.047) * 0.25, 0), 0.007, { c: '#b01620' }, 5); }); solid(0, 0.32, 0.7, 0.54, 1.6); 
  };
  const burst = (y, r, n, tip, face) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, l = r * (i % 2 ? 0.72 : 1), p = V(Math.cos(a) * l, y + Math.sin(a) * l, 0.03); rod(V(0, y, 0.03), p, 0.006, metal, 6); if (tip) ball(p.x, p.y, 0.03, 0.02, { c: tip[i % tip.length], gl: 0.4 }, 8); } at(0, y, 0.045, 0, () => geo(new THREE.CylinderGeometry(r * 0.42, r * 0.42, 0.03, 28).rotateX(Math.PI / 2), { c: face, gl: 0.2 })); for (const [a, l] of [[2.094, 0.3], [1.614, 0.2]]) rod(V(0, y, 0.066), V(Math.cos(a) * r * l * 1.2, y + Math.sin(a) * r * l * 1.2, 0.066), 0.006, { c: '#141414' }, 5); }; // ساعة شمس، توگف على ١١:٥٥
  const sign = () => { cyl(0, 0.02, 0.28, 0.15, 0.17, 0.04, metal, 20); cyl(0, 0.55, 0.28, 0.014, 0.014, 1.04, metal, 10, true); box(0, 1.25, 0.28, 0.4, 0.47, 0.025, metal); quad(V(0, 1.25, 0.294), V(0.36, 0, 0), V(0, 0.42, 0), { r: art.rects.sign }); solid(0, 0.28, 0.4, 0.3, 1.5); };

  // ---- الهيكل ----
  const extra = {};
  const floorGloss = pick({ 50: 0.5, 40: 0.5, 30: 0.42, z: 0 }), wallGloss = pick({ 50: 0.14, 30: 0.22, z: 0 });
  const wainscot = pick({ 70: 0, 50: 0.9, 40: 1.05, 30: 0.8, 20: 1.05, z: 0.95 });
  const strip = (side, z0, z1) => {             // حائط من z0 إلى z1
    const l = z0 - z1, mid = (z0 + z1) / 2, wall = (y0, y1, o) => on(side, side === 'B' ? 0 : mid, () => quad(V(0, (y0 + y1) / 2, 0), V(l, 0, 0), V(0, y1 - y0, 0), o));
    wall(wainscot, H, { m: 2, gl: wallGloss, res: 0.13 });
    if (wainscot) wall(0, wainscot, { m: 5, fit: true, mm: 0.9, gl: pick({ 50: 0.75, 40: 0.2, 30: 0.5, 20: 0.18, z: 0.05 }), res: 0.13 });
    on(side, side === 'B' ? 0 : mid, () => {
      if (wainscot) box(0, wainscot, 0.018, l, 0.06, 0.036, pick({ 50: CHROME, 40: { c: '#2c1a10', gl: 0.3 }, 20: { c: '#3c1b0e', gl: 0.35 }, z: { c: '#c79f4c', gl: 0.7 } }));
      box(0, 0.06, 0.012, l, 0.12, 0.024, pick({ 70: { c: '#3a1c0a', gl: 0.2 }, 50: { c: '#15161a', gl: 0.4 }, 40: { c: '#1c110b', gl: 0.3 }, 30: { c: '#c79f4c', gl: 0.75 }, 20: { c: '#2c130a', gl: 0.3 }, z: { c: '#e9dcc0', gl: 0.2 } }));
      const crown = rows => { for (const [y, h, d, c] of rows) box(0, H - y, d / 2, l, h, d, { c, gl: c === '#c79f4c' ? 0.7 : 0.05 }); };
      if (Y === 70) quad(V(0, 1.02, 0.004), V(l, 0, 0), V(0, 0.42, 0), { m: 5, fit: true, mm: 1, res: 0.14 });
      if (palace || Y === 20) crown([[0.05, 0.1, 0.1, '#efe4cb'], [0.13, 0.06, 0.06, '#c79f4c'], [0.2, 0.08, 0.035, '#efe4cb']]);
      if (Y === 40) crown([[0.05, 0.1, 0.07, '#4a4640'], [0.55, 0.035, 0.025, '#2c1a10']]);
      if (Y === 30) crown([[0.06, 0.12, 0.2, '#efe4cb'], [0.15, 0.06, 0.14, '#c79f4c'], [0.22, 0.08, 0.09, '#141418'], [0.29, 0.05, 0.05, '#c79f4c']]); // سقف مدرّج
      if (Y === 50) box(0, H - 0.2, 0.03, l, 0.05, 0.06, CHROME);
    });
  };
  const isHall = era === 6, far = isHall ? -HALF : END, len = HALF - far, mz = (HALF + far) / 2;
  quad(V(0, 0, mz), V(2 * HALF, 0, 0), V(0, 0, -len), { m: 1, gl: floorGloss, res: 0.11 });
  quad(V(0, H, mz), V(2 * HALF, 0, 0), V(0, 0, len), { m: 3, res: 0.2 });
  for (const [side, s] of [['L', -1], ['R', 1]]) {
    if (open === s) { if (!isHall) strip(side, -HALF, far); on(side, 0, () => { quad(V(0, (GATE + H) / 2, 0.004), V(2 * HALF, 0, 0), V(0, H - GATE, 0), { m: 2 }); /* ٤ ملم قدام ظهر بوابة الممر الي قبله، وإلا يرتعشن */ }); for (const t of [-1, 1]) solids.push([s > 0 ? HALF : -HALF - 0.2, s > 0 ? HALF + 0.2 : -HALF, 0, H, ...(t < 0 ? [-HALF, -HALF + 0.13] : [HALF - 0.13, HALF])]); }
    else strip(side, HALF, far);
  }
  if (era) strip('B', HALF, -HALF);
  else {                                        // حائط المصعد: فتحته ١٫٢ × ٢٫٠٥
    on('B', 0, () => { for (const s of [-1, 1]) quad(V(s * 1.1, H / 2, 0), V(1, 0, 0), V(0, H, 0), { m: 2 }); quad(V(0, (2.05 + H) / 2, 0), V(1.2, 0, 0), V(0, H - 2.05, 0), { m: 2 }); for (const s of [-1, 1]) box(s * 0.65, 1.05, 0.02, 0.1, 2.1, 0.04, { c: '#aeb4bb', gl: 0.8 }); box(0, 2.1, 0.02, 1.4, 0.1, 0.04, { c: '#aeb4bb', gl: 0.8 }); box(0.95, 1.1, 0.012, 0.09, 0.2, 0.02, { c: '#aeb4bb', gl: 0.8 }); at(0.95, 1.13, 0.024, 0, () => geo(new THREE.CircleGeometry(0.016, 14), { c: '#ffa43a', e: 1.6 })); });
  }
  if (!isHall) {                                // بوابة الانتقال للعقد الجاي
    const { c, gl: g } = pick({ 70: { c: '#5b3214', gl: 0.3 }, 50: CHROME, 40: { c: '#2c1a10', gl: 0.35 }, 30: { c: '#101014', gl: 0.55 }, 20: { c: '#4a2212', gl: 0.3 }, z: GOLD });
    for (const s of [-1, 1]) { box(s * (HALF - 0.065), H / 2, END + 0.1, 0.13, H, 0.2, { c, gl: g }); solids.push([...(s < 0 ? [-HALF, -HALF + 0.13] : [HALF - 0.13, HALF]), 0, H, END, END + 0.2]); }
    box(0, (GATE + H) / 2, END + 0.1, 2 * HALF - 0.26, H - GATE, 0.2, { c, gl: g }); box(0, 0.004, END + 0.02, 2 * HALF - 0.26, 0.012, 0.09, { c: '#a9adb2', gl: 0.8 });
    const r = art.rects.head, a = average(art.cv, r), h = Math.min(0.34, H - GATE - 0.03); quad(V(0, (GATE + H) / 2, END + 0.202), V(h * 7.6, 0, 0), V(0, h, 0), { r, e: 1.25, bl: Y === 50 ? 1 : 0, res: 0.3 }); panel(V(0, (GATE + H) / 2, END + 0.22), V(h * 7.6, 0, 0), V(0, h, 0), a.map(v => 0.15 + v * 1.3));
  }

  // ---- الإضاءة ----
  if (Y === 70) for (let z = 0; z > END + 1; z -= 2.75) { rod(V(0, H, z), V(0, H - 0.3, z), 0.006, { c: '#b9853a', gl: 0.7 }); cyl(0, H - 0.31, z, 0.05, 0.05, 0.03, { c: '#b9853a', gl: 0.7 }); ball(0, H - 0.45, z, 0.15, { c: '#ffc070', e: 1.55 }, 20); lamp(V(0, H - 0.45, z), 0.14, [2.15, 1.42, 0.72]); }
  if (Y === 50) {
    for (const [s, c, k, bl] of [[-1, '#ff6fae', [1.0, 0.22, 0.55], 0], [1, '#5ff0e4', [0.18, 0.9, 0.85], 1]]) for (const y of [H - 0.12, H - 0.28]) neon([V(s * (HALF - 0.05), y, open === s ? -HALF - 0.1 : HALF - 0.05), V(s * (HALF - 0.05), y, END + 0.3)], c, k.map(v => v * 0.5), 0.012, bl);
    for (let z = 0; z > END + 1; z -= 2.75) {   // ثريا سبوتنك
      const y = H - 0.42; rod(V(0, H, z), V(0, y, z), 0.008, CHROME); ball(0, y, z, 0.055, CHROME, 14);
      for (let i = 0; i < 14; i++) { const t = 1 - 2 * (i + 0.5) / 14, q = Math.sqrt(1 - t * t), a = i * 2.4, d = V(Math.cos(a) * q, t, Math.sin(a) * q).multiplyScalar(i % 2 ? 0.27 : 0.2), p = V(0, y, z).add(d); rod(V(0, y, z), p, 0.005, CHROME, 5); ball(p.x, p.y, p.z, 0.026, { c: '#fff0d0', e: 1.9 }, 8); }
      lamp(V(0, y, z), 0.2, [1.55, 1.3, 0.98]);
    }
  }
  if (Y === 40) for (let z = -1; z > END + 1; z -= 3.6) { rod(V(0, H, z), V(0, H - 0.42, z), 0.012, { c: '#4a4238', gl: 0.6 }); cyl(0, H - 0.44, z, 0.07, 0.09, 0.07, { c: '#4a4238', gl: 0.6 }, 16); ball(0, H - 0.58, z, 0.16, { c: '#fff0d8', e: 1.4 }, 20, 0.8); lamp(V(0, H - 0.58, z), 0.14, [1.0, 0.9, 0.76]); }
  if (Y === 30) for (let z = 0; z > END + 1; z -= 2.75) { // قرص فوق قرص
    [[0.46, 0], [0.33, 0.09], [0.2, 0.18]].forEach(([r, d]) => { cyl(0, H - d - 0.035, z, r - 0.015, r - 0.015, 0.07, { c: '#ffe2b0', e: 1.5 }, 30); cyl(0, H - d - 0.078, z, r, r, 0.018, GOLD, 30); }); ball(0, H - 0.29, z, 0.04, GOLD, 10); lamp(V(0, H - 0.42, z), 0.2, [1.9, 1.45, 0.92]);
  }
  if (palace || Y === 20) for (let z = 0; z > far + 1; z -= 3.4) {
    const y = H - 0.55, m = { c: '#d8b055', gl: 0.88 }; rod(V(0, H, z), V(0, y + 0.1, z), 0.011, m); ball(0, y + 0.08, z, 0.055, m, 12); at(0, y, z, 0, () => geo(new THREE.TorusGeometry(0.27, 0.012, 8, 28).rotateX(Math.PI / 2), m));
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, x = Math.cos(a) * 0.27, q = z + Math.sin(a) * 0.27; rod(V(0, y + 0.06, z), V(x, y, q), 0.006, m, 6); cyl(x, y + 0.045, q, 0.011, 0.011, 0.07, { c: '#f4ead2' }, 8); ball(x, y + 0.1, q, 0.021, { c: '#ffdca0', e: 1.9 }, 8, 1.6); for (let k = 0; k < 3; k++) ball(x, y - 0.05 - k * 0.045, q, 0.013, { c: '#f4f8ff', gl: 0.7 }, 6, 1.5); }
    lamp(V(0, y + 0.02, z), 0.24, [2.0, 1.5, 0.92]);
  }

  // ---- توزيع الجدران ----
  const other = open === 1 ? 'L' : 'R', hero = open === 0 ? 'R' : other, bays = [-2.75, -4.85, -6.95, -9.05, -11.15], mid = i => (bays[i] + bays[i + 1]) / 2;
  if (isHall) on('R', 0, () => poster(list[0], 1.3));
  else {
    on(hero, 0, () => poster(list[0], era ? 1.35 : 1.15)); if (era) on('B', 0, () => poster(list[1], 1.1)); else on('L', 0, () => poster(list[1], 1.15));
    let n = 2; for (const side of ['L', 'R']) bays.forEach((z, i) => { const d = side === 'L' ? 1 : 3; on(side, z, () => (i === d ? doors(side === 'L' ? 0 : 1) : poster(list[n++]))); });
    on('R', bays[3] + 1.04, exit); on('L', bays[1] - 1.04, exit); on('L', bays[1], () => at(0, 0, 0.35, 0, queue));
    on('R', mid(0), trash); on('L', mid(3), trash); at(0.9, 0, mid(0) - 0.35, 0, () => spill(34)); bucket(0.72, mid(0) - 0.7); at(-0.6, 0, -9.6, 0, () => spill(16)); for (let i = 0; i < 7; i++) ticket(-1.1 + rnd() * 2.2, -1.8 - rnd() * 9.8);
  }
  const corner = f => at((open === 1 ? -1 : 1) * 1.22, 0, 1.22, 0, f); // الزاوية المسدودة من مربع الانعطافة
  if (Y === 70) {
    on('L', mid(2), () => { box(0, 1.1, 0.2, 0.72, 0.7, 0.4, { c: '#5a2a10', gl: 0.2, skip: 'FB' }); quad(V(0, 1.1, 0.421), V(0.72, 0, 0), V(0, 0.68, 0), { r: art.rects.cigs, e: 0.95 }); quad(V(0, 0.38, 0.424), V(0.72, 0, 0), V(0, 0.74, 0), { c: '#7a3b16', gl: 0.2 }); solid(0, 0.21, 0.72, 0.44, 1.5); });
    on('L', bays[0], () => bench('#c4581c')); on('R', bays[4], () => bench('#e9a52c')); on('R', mid(1), () => plant('#e9a52c')); on('R', mid(3), () => plant('#c4581c')); on('R', mid(2), trash); for (const [s, i] of [['L', 0], ['R', 2], ['L', 1]]) on(s, mid(i), () => quad(V(0, 2.1, 0.01), V(0.46, 0, 0), V(0, 0.46, 0), { r: art.rects.flower }));
  }
  if (Y === 60) {
    for (const [s, i] of [['L', 0], ['L', 1], ['R', 2], ['R', 3]]) on(s, mid(i), () => curtain(0.5));
    on('R', mid(1), wagon); on('L', mid(2), sign); on('L', bays[0], () => bench('#8c1522'));
  }
  if (Y === 50) {
    on('L', mid(2), () => {                     // جوك بوكس
      const wood = { c: '#6a3216', gl: 0.35 }, arc = (r, z, c, t = 0.02) => { let l = null; for (let i = 0; i <= 22; i++) { const u = i / 22, p = u < 0.25 ? V(-r, 0.42 + u * 4 * 0.63, z) : u > 0.75 ? V(r, 1.05 - (u - 0.75) * 4 * 0.63, z) : V(-r * Math.cos((u - 0.25) * 2 * Math.PI), 1.05 + r * Math.sin((u - 0.25) * 2 * Math.PI), z); if (l) rod(l, p, t, { c, e: 1.55 }, 7); l = p; } };
      box(0, 0.525, 0.27, 0.86, 1.05, 0.5, wood); at(0, 1.05, 0.27, 0, () => geo(new THREE.CylinderGeometry(0.43, 0.43, 0.5, 30, 2, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), wood));
      arc(0.39, 0.53, '#ff9a2e', 0.026); arc(0.33, 0.535, '#ff4f9a', 0.018); arc(0.285, 0.535, '#5ff0e4', 0.014);
      quad(V(0, 1.08, 0.525), V(0.46, 0, 0), V(0, 0.42, 0), { r: art.rects.juke, e: 1.2 }); quad(V(0, 0.6, 0.525), V(0.46, 0, 0), V(0, 0.44, 0), { r: art.rects.grille, gl: 0.75 }); box(0, 0.83, 0.55, 0.5, 0.05, 0.07, CHROME); box(0, 0.2, 0.53, 0.8, 0.06, 0.03, CHROME);
      panel(V(0, 1.05, 0.57), V(0.8, 0, 0), V(0, 1.1, 0), [0.7, 0.34, 0.24]); solid(0, 0.27, 0.86, 0.54, 1.5);
    });
    on('R', mid(1), () => { big('soda', 0.78, 1.6, 0.5, '#a81822', 0.95); panel(V(0, 0.9, 0.53), V(0.76, 0, 0), V(0, 1.5, 0), [0.4, 0.1, 0.08]); });
    on('R', mid(2), () => { for (const x of [-0.19, 0.19]) { cyl(x, 0.35, 0.24, 0.03, 0.03, 0.66, { c: '#8f959b', gl: 0.8 }, 12, true); cyl(x, 0.02, 0.24, 0.14, 0.15, 0.04, { c: '#2a2c30' }, 18); box(x, 0.78, 0.24, 0.2, 0.2, 0.2, { c: '#b81c22', gl: 0.35, f: { F: { c: '#fff', r: art.rects.gum } } }); for (let i = 0; i < 90; i++) { const a = i * 2.4, t = 1 - 1.86 * i / 89, q = Math.sqrt(1 - t * t) * 0.088; ball(x + Math.cos(a) * q, 0.985 - t * 0.088, 0.24 + Math.sin(a) * q, 0.017, { c: ['#e02424', '#ffd34d', '#2f9e4a', '#2f6df0', '#f7f7f7', '#ff7ab0'][i % 6], gl: 0.4 }, 6); } cyl(x, 1.09, 0.24, 0.05, 0.075, 0.04, { c: '#b81c22', gl: 0.35 }, 16); cyl(x, 0.89, 0.24, 0.06, 0.08, 0.03, { c: '#b4b8be', gl: 0.8 }, 16); } solid(0, 0.24, 0.66, 0.28, 1.1); }); on('R', mid(3), () => { box(0, 0.45, 0.2, 0.3, 0.9, 0.3, { c: '#16316f', skip: 'F' }); quad(V(0, 0.52, 0.351), V(0.3, 0, 0), V(0, 0.38, 0), { r: art.rects.glasses, res: 0.3 }); quad(V(0, 0.16, 0.351), V(0.3, 0, 0), V(0, 0.34, 0), { c: '#16316f' }); box(0, 0.91, 0.2, 0.32, 0.02, 0.32, { c: '#0c1c42' }); for (let i = 0; i < 6; i++) at(-0.06 + i * 0.03, 0.935, 0.16 + rnd() * 0.08, rnd() * 3, () => { box(-0.035, 0, 0, 0.05, 0.004, 0.035, { c: '#e02424', res: 1 }); box(0.035, 0, 0, 0.05, 0.004, 0.035, { c: '#2ec4e6', res: 1 }); }); solid(0, 0.2, 0.32, 0.34, 0.95); });
    on('L', mid(0), () => burst(1.95, 0.3, 16, ['#ff6fae', '#5ff0e4', '#ffd34d'], '#f6efdc')); on('L', bays[0], () => bench('#b3202c')); on('R', bays[4], () => bench('#1f9a94'));
  }
  if (Y === 40) {
    const blind = (side, z) => {                // شباك بستاير معدنية. خطوط الضوء الي تطلع منه يرسمها المتصفح (blinds داخل cinema.js)
      (extra.blinds ??= []).push([side === 'L' ? -1 : 1, z]);
      on(side, z, () => { quad(V(0, 1.72, 0.012), V(0.66, 0, 0), V(0, 1, 0), { c: '#f4f2ea', e: 1.7 }); for (let i = 0; i < 13; i++) at(0, 1.26 + i * 0.077, 0.03, 0, () => box(0, 0, 0, 0.66, 0.004, 0.046, { c: '#3a3632', res: 0.4 }), 0.6); for (const s of [-1, 1]) { box(s * 0.36, 1.72, 0.035, 0.07, 1.14, 0.07, { c: '#2c1a10', gl: 0.3 }); box(0, 1.72 + s * 0.54, 0.035, 0.66, 0.07, 0.07, { c: '#2c1a10', gl: 0.3 }); rod(V(s * 0.2, 1.22, 0.055), V(s * 0.2, 2.22, 0.055), 0.003, { c: '#c9c2b0' }, 4); } box(0, 1.17, 0.07, 0.86, 0.035, 0.14, { c: '#2c1a10', gl: 0.3 }); panel(V(0, 1.72, 0.08), V(0.66, 0, 0), V(0, 1, 0), [0.34, 0.35, 0.36]); });
    };
    blind('L', mid(0)); blind('R', mid(2)); blind('L', mid(3));
    const radiator = () => { for (let i = 0; i < 9; i++) { const x = -0.32 + i * 0.08; soft(x, 0.42, 0.13, 0.06, 0.62, 0.14, 0.028, { c: '#b9b4a8', gl: 0.3 }); } rod(V(-0.42, 0.18, 0.13), V(0.42, 0.18, 0.13), 0.02, { c: '#8d887c', gl: 0.5 }); solid(0, 0.13, 0.8, 0.2, 0.75); };
    on('L', mid(0), radiator); on('R', mid(2), radiator);
    on('R', mid(1), () => { box(0, 1.35, 0.12, 0.42, 0.66, 0.24, { c: '#1c1a1a', gl: 0.35, skip: 'F' }); quad(V(0, 1.35, 0.241), V(0.4, 0, 0), V(0, 0.62, 0), { r: art.rects.phone, res: 0.2 }); rod(V(-0.13, 1.23, 0.275), V(-0.13, 1.46, 0.275), 0.021, { c: '#141418', gl: 0.35 }, 10); for (const y of [1.23, 1.46]) at(-0.13, y, 0.262, 0, () => cyl(0, 0, 0, 0.034, 0.034, 0.045, { c: '#141418', gl: 0.35 }, 14), Math.PI / 2); let l = null; for (let i = 0; i <= 14; i++) { const t = i / 14, p = V(-0.13 + t * 0.2, 1.2 - Math.sin(t * Math.PI) * 0.3, 0.27); if (l) rod(l, p, 0.007, { c: '#b9bec8', gl: 0.7 }, 6); l = p; } box(0, 0.94, 0.15, 0.46, 0.03, 0.3, { c: '#b9bec8', gl: 0.8 }); solid(0, 0.15, 0.46, 0.3, 1.7); });
    on('L', mid(2), () => big('cigs', 0.72, 1.5, 0.36, '#241812', 0.9)); on('R', mid(3), sign); on('L', bays[0], () => bench('#3a1c14')); on('R', bays[4], () => bench('#3a1c14'));
    corner(() => { cyl(0, 0.02, 0, 0.17, 0.19, 0.04, { c: '#2a1a10', gl: 0.35 }, 20); cyl(0, 0.92, 0, 0.02, 0.028, 1.8, { c: '#2a1a10', gl: 0.35 }, 10); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; rod(V(0, 1.66, 0), V(Math.cos(a) * 0.17, 1.8, Math.sin(a) * 0.17), 0.011, { c: '#2a1a10', gl: 0.35 }); }
      at(-0.1, 1.8, -0.1, 0.4, () => { cyl(0, 0, 0, 0.17, 0.17, 0.012, { c: '#4a443c' }, 26); cyl(0, 0.06, 0, 0.085, 0.1, 0.12, { c: '#4a443c' }, 20); cyl(0, 0.022, 0, 0.103, 0.103, 0.032, { c: '#141210' }, 20); }, 0.18); solid(0, 0, 0.3, 0.3, 1.8); }); // علاگة وبرنيطة منسية
  }
  if (Y === 30) {
    const pier = sconce => { for (const [w, d, c] of [[0.52, 0.04, { c: '#141418', gl: 0.5 }], [0.36, 0.07, GOLD], [0.3, 0.1, { c: '#141418', gl: 0.5 }], [0.05, 0.12, GOLD]]) box(0, (H - 0.3) / 2, d / 2, w, H - 0.3, d, c); if (sconce) { for (let i = -2; i <= 2; i++) { const l = 0.44 - Math.abs(i) * 0.1; box(i * 0.052, 1.75 + l / 2, 0.15, 0.04, l, 0.05, { c: '#ffe0a8', e: 1.45, res: 0.3 }); } box(0, 1.73, 0.15, 0.32, 0.05, 0.12, GOLD); box(0, 1.68, 0.14, 0.2, 0.05, 0.09, GOLD); lamp(V(0, 2.0, 0.24), 0.1, [0.75, 0.55, 0.32]); } solid(0, 0.06, 0.52, 0.12, 3); };
    for (const [s, i, l] of [['L', 0, 1], ['L', 1, 0], ['L', 2, 1], ['R', 1, 1], ['R', 2, 0], ['R', 3, 0]]) on(s, mid(i), () => pier(l));
    const torch = () => { cyl(0, 0.03, 0, 0.17, 0.2, 0.06, { c: '#101014', gl: 0.55 }, 24); cyl(0, 0.08, 0, 0.12, 0.14, 0.04, GOLD, 24); cyl(0, 0.85, 0, 0.026, 0.034, 1.5, GOLD, 14, true); for (let i = 0; i < 3; i++) cyl(0, 1.5 + i * 0.05, 0, 0.06 + i * 0.03, 0.05 + i * 0.03, 0.02, GOLD, 20); cyl(0, 1.75, 0, 0.24, 0.09, 0.24, { c: '#ffe2b0', e: 1.3 }, 26, true); cyl(0, 1.875, 0, 0.245, 0.245, 0.014, GOLD, 26, true); lamp(V(0, 1.98, 0), 0.1, [0.9, 0.66, 0.38]); solid(0, 0, 0.4, 0.4, 1.9); };
    corner(torch); on('L', mid(2), () => at(0, 0, 0.14, 0, sign)); on('L', bays[0], () => bench('#0f5a50')); on('R', bays[4], () => bench('#0f5a50'));
    on('R', mid(3), () => at(0, 0, 0.34, 0, torch)); on('R', mid(1), () => at(0, 0, 0.12, 0, () => { // مكينة فشار على خزانة
      box(0, 0.45, 0.24, 0.6, 0.9, 0.44, { c: '#101014', gl: 0.5 }); for (const x of [-0.2, 0, 0.2]) box(x, 0.45, 0.465, 0.03, 0.8, 0.012, GOLD); for (const x of [-0.27, 0.27]) for (const z of [0.05, 0.43]) rod(V(x, 0.9, z), V(x, 1.42, z), 0.012, GOLD); box(0, 0.91, 0.24, 0.6, 0.03, 0.44, GOLD); box(0, 1.45, 0.24, 0.62, 0.08, 0.46, GOLD); box(0, 1.52, 0.24, 0.44, 0.06, 0.32, { c: '#101014', gl: 0.5 }); quad(V(0, 1.45, 0.472), V(0.5, 0, 0), V(0, 0.07, 0), { r: art.rects.corn, e: 1.1, res: 0.3 });
      for (let i = 0; i < 90; i++) { const x = (rnd() - 0.5) * 0.5, z = (rnd() - 0.5) * 0.36; ball(x, 0.94 + rnd() * 0.13 * (1 - Math.abs(x) * 2), 0.24 + z, 0.022, { c: rnd() < 0.3 ? '#f0cf6a' : '#fbf5e0' }, 7); } quad(V(0, 1.405, 0.24), V(0.5, 0, 0), V(0, 0, 0.34), { c: '#ffe0a0', e: 1.8 }); panel(V(0, 1.39, 0.24), V(0.5, 0, 0), V(0, 0, 0.34), [0.5, 0.38, 0.2]); solid(0, 0.24, 0.62, 0.46, 1.5); }));
  }
  if (Y === 20) {
    for (const [s, i] of [['L', 0], ['L', 1], ['R', 2]]) on(s, mid(i), () => curtain(0.5, '#2f4a34'));
    on('R', mid(1), wagon); on('R', mid(3), sign); on('L', bays[0], () => bench('#5a2a16')); on('R', bays[4], () => plant('#8a6428'));
    on('L', mid(2), () => {                     // بيانو: صوت الأفلام الصامتة
      const w = { c: '#2a130b', gl: 0.42 }; box(0, 0.6, 0.17, 1.16, 1.2, 0.32, w); box(0, 1.215, 0.18, 1.22, 0.035, 0.37, w); box(0, 0.68, 0.42, 1.16, 0.06, 0.24, w); for (const s of [-1, 1]) { box(s * 0.555, 0.76, 0.42, 0.05, 0.12, 0.24, w); box(s * 0.53, 0.33, 0.49, 0.06, 0.66, 0.06, w); at(s * 0.4, 0.98, 0.35, 0, () => { rod(V(0, 0, -0.02), V(0, 0, 0.09), 0.007, GOLD); cyl(0, 0.05, 0.09, 0.013, 0.013, 0.1, { c: '#f4ead2' }, 8); ball(0, 0.115, 0.09, 0.012, { c: '#ffdca0', e: 1.9 }, 6, 1.8); lamp(V(0, 0.13, 0.12), 0.03, [0.2, 0.13, 0.06]); }); }
      quad(V(0, 0.722, 0.44), V(1.05, 0, 0), V(0, 0, -0.16), { r: art.rects.keys, gl: 0.3 }); at(0, 0.98, 0.35, 0, () => { quad(V(0, 0, 0), V(0.4, 0, 0), V(0, 0.27, 0), { r: art.rects.sheet }); box(0, -0.145, 0.015, 0.5, 0.014, 0.04, w); }, -0.16); for (const x of [-0.05, 0.05]) box(x, 0.06, 0.37, 0.04, 0.015, 0.1, GOLD);
      cyl(0, 0.47, 0.82, 0.16, 0.16, 0.07, { c: '#5a1f18' }, 22); cyl(0, 0.24, 0.82, 0.03, 0.03, 0.42, w, 12); for (let i = 0; i < 3; i++) rod(V(0, 0.12, 0.82), V(Math.cos(i * 2.1) * 0.17, 0.01, 0.82 + Math.sin(i * 2.1) * 0.17), 0.016, w); solid(0, 0.27, 1.2, 0.54, 1.25); solid(0, 0.82, 0.3, 0.3, 0.5);
    });
    corner(() => {                              // كاميرا خشب بمقبض يدوي، وعلب بكرات
      const w = { c: '#6a3a1a', gl: 0.35 }; for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; rod(V(Math.cos(a) * 0.05, 1.2, Math.sin(a) * 0.05), V(Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3), 0.015, w); } cyl(0, 1.22, 0, 0.08, 0.08, 0.04, GOLD, 18);
      at(0, 1.42, 0, open === 1 ? -2.5 : 2.5, () => { box(0, 0, 0, 0.17, 0.34, 0.3, w); for (const s of [-1, 1]) box(s * 0.087, 0, 0, 0.004, 0.3, 0.26, { c: '#8a5426', gl: 0.35 }); at(0, 0.02, 0.19, 0, () => { geo(new THREE.CylinderGeometry(0.035, 0.045, 0.1, 18).rotateX(Math.PI / 2), GOLD); at(0, 0, 0.051, 0, () => geo(new THREE.CircleGeometry(0.03, 18), { c: '#0a0a10', gl: 0.6 })); }); rod(V(0.09, -0.03, 0.02), V(0.14, -0.03, 0.02), 0.008, GOLD); rod(V(0.14, -0.03, 0.02), V(0.14, -0.12, 0.05), 0.008, GOLD); ball(0.16, -0.12, 0.05, 0.018, { c: '#1a1210' }, 8); box(0, 0.19, 0, 0.06, 0.03, 0.16, { c: '#1a1210' }); });
      for (let i = 0; i < 4; i++) cyl(0.02 - i * 0.012, 0.022 + i * 0.044, 0.05, 0.16, 0.16, 0.04, { c: '#9a958a', gl: 0.72 }, 26); solid(0, 0, 0.44, 0.44, 1.6);
    });
  }

  // ================= القاعة =================
  if (isHall) {
    const w = 0.86, back = -1.85, deep = -16, wide = 5.4, tall = 5.6;
    // حائط الباب بفتحة ١٫٧ × ٢٫٢
    for (const s of [-1, 1]) { quad(V(s * (w + HALF) / 2, wainscot + (H - wainscot) / 2, -HALF), V(HALF - w, 0, 0), V(0, H - wainscot, 0), { m: 2 }); quad(V(s * (w + HALF) / 2, wainscot / 2, -HALF), V(HALF - w, 0, 0), V(0, wainscot, 0), { m: 5, fit: true, mm: 0.9 }); box(s * (w + 0.05), 1.12, -HALF + 0.02, 0.1, 2.24, 0.1, { c: '#c79f4c', gl: 0.8 }); box(s * (w + 0.01), 1.1, -1.72, 0.02, 2.2, 0.26, { c: '#c79f4c', gl: 0.6 }); solids.push([...(s < 0 ? [-wide - 1, -w] : [w, wide + 1]), 0, 6, back, -HALF]); }
    quad(V(0, (2.2 + H) / 2, -HALF), V(2 * w, 0, 0), V(0, H - 2.2, 0), { m: 2 }); box(0, 2.25, -HALF + 0.02, 2 * w + 0.3, 0.1, 0.1, { c: '#c79f4c', gl: 0.8 }); box(0, 2.21, -1.72, 2 * w, 0.02, 0.26, { c: '#c79f4c', gl: 0.6 }); quad(V(0, 0.001, -1.72), V(2 * w, 0, 0), V(0, 0, -0.27), { m: 1 }); solids.push([-w, w, 2.2, 6, back, -HALF]);
    const rh = art.rects.head; box(0, 2.62, -HALF + 0.05, 2.3, 0.32, 0.1, { c: '#8c1522', skip: 'F' }); quad(V(0, 2.62, -HALF + 0.101), V(2.28, 0, 0), V(0, 0.3, 0), { r: rh, e: 1.2 }); panel(V(0, 2.62, -HALF + 0.13), V(2.28, 0, 0), V(0, 0.3, 0), [0.6, 0.5, 0.34]);
    for (const s of [-1, 1]) at(s * 1.25, 0, 0, 0, () => { post(0, -1.1); }); on('B', 0, () => bench('#8c1522'));
    for (const [s, part] of [[-1, 6], [1, 7]]) { // دفتين جلد مزررة، تنفتحن لجوّه
      const o = { part, c: '#7a0f19', gl: 0.22 }, brass = { part, c: '#d8b055', gl: 0.85 }, x = s * w / 2; box(x, 1.09, -1.7, w - 0.012, 2.17, 0.05, o); for (const f of [1, -1]) { for (let i = 0; i < 3; i++) for (let j = 0; j < 7; j++) ball(x + (i - 1) * 0.24, 0.35 + j * 0.27, -1.7 + f * 0.028, 0.016, brass, 6, 1); at(x, 1.55, -1.7 + f * 0.031, f < 0 ? Math.PI : 0, () => { geo(new THREE.CircleGeometry(0.12, 20), { part, c: '#0a0a0c', gl: 0.55 }); geo(new THREE.TorusGeometry(0.13, 0.015, 8, 24), brass); }); rod(V(s * 0.09, 0.9, -1.7 + f * 0.08), V(s * 0.09, 1.25, -1.7 + f * 0.08), 0.014, brass); } }
    extra.hinges = [[-w, -1.7], [w, -1.7], [SIDE.x, SIDE.z + SIDE.w / 2]];
    // جوّه القاعة
    const zz = (back + deep) / 2, L = back - deep; quad(V(0, 0, zz), V(2 * wide, 0, 0), V(0, 0, -L), { m: 1, res: 0.2 }); quad(V(0, tall, zz), V(2 * wide, 0, 0), V(0, 0, L), { m: 3, res: 0.5 });
    const cloth = (a, b, y1, out, c, y0 = 0) => { const d = b.clone().sub(a), l = d.length(), G = new THREE.PlaneGeometry(l, y1, Math.round(l * 13), 6), p = G.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, out + 0.07 * Math.sin(p.getX(i) * 15) + 0.02 * Math.sin(p.getX(i) * 37)); G.computeVertexNormals(); at((a.x + b.x) / 2, y0 + y1 / 2, (a.z + b.z) / 2, Math.atan2(-d.z, d.x), () => geo(G, { c })); };
    // باب الخدمة: يسار اللاعب، بين أول صف والمسرح. وراه المحطة (SIDE مشترك ويا js/layers/station.js)
    const { z: dz, w: dw, h: dh, x: dx } = SIDE, za = dz + dw / 2, zb = dz - dw / 2;
    cloth(V(-wide, 0, back), V(-wide, 0, za + 0.07), tall, 0.12, '#5e0d18'); cloth(V(-wide, 0, zb - 0.07), V(-wide, 0, deep), tall, 0.12, '#5e0d18'); cloth(V(-wide, 0, za + 0.07), V(-wide, 0, zb - 0.07), tall - dh - 0.07, 0.12, '#5e0d18', dh + 0.07);
    const steel = { c: '#4b4a46', gl: 0.2 }, deepX = dx + wide + 0.1, midX = (dx - wide - 0.1) / 2; for (const z of [za + 0.035, zb - 0.035]) box(midX, dh / 2 + 0.035, z, deepX, dh + 0.07, 0.07, steel); box(midX, dh + 0.035, dz, deepX, 0.07, dw, steel);
    const leaf = { part: 8, c: '#6a6259', gl: 0.16 }, chrome = { part: 8, c: '#b9b6ae', gl: 0.82 }; box(dx - 0.03, dh / 2 + 0.004, dz, 0.044, dh - 0.012, dw - 0.008, leaf);
    box(dx - 0.004, 0.13, dz, 0.004, 0.22, dw - 0.06, chrome); for (const f of [1, -1]) { const kx = dx - 0.03 + f * 0.022; box(kx + f * 0.003, 1.02, zb + 0.075, 0.006, 0.2, 0.05, chrome); ball(kx + f * 0.055, 1.02, zb + 0.075, 0.029, chrome, 16, 1); rod(V(kx, 1.02, zb + 0.075), V(kx + f * 0.05, 1.02, zb + 0.075), 0.011, chrome); }
    for (const y of [0.25, 1.02, 1.8]) cyl(dx, y, za - 0.004, 0.009, 0.009, 0.1, { c: '#8d8a83', gl: 0.8 }, 8);
    extra.side = SIDE; cloth(V(wide, 0, deep), V(wide, 0, back), tall, 0.12, '#5e0d18');
    for (const s of [-1, 1]) quad(V(s * (w + wide) / 2, tall / 2, back), V(-(wide - w), 0, 0), V(0, tall, 0), { c: '#4a1016', res: 0.3 }); quad(V(0, (2.2 + tall) / 2, back), V(-2 * w, 0, 0), V(0, tall - 2.2, 0), { c: '#4a1016', res: 0.3 }); quad(V(0, tall / 2, deep), V(2 * wide, 0, 0), V(0, tall, 0), { c: '#140a0c', res: 0.6 });
    const sw = 4.6, sh = 3.45, sy = 2.85; extra.screen = [0, sy, deep + 0.24, sw, sh]; box(0, sy, deep + 0.1, sw + 0.3, sh + 0.3, 0.2, { c: '#060607', res: 0.6 }); panel(V(0, sy, deep + 0.4), V(sw, 0, 0), V(0, sh, 0), [60, 58, 52]);
    box(0, 0.45, deep + 0.75, 2 * wide - 0.4, 0.9, 1.5, { c: '#2a1208', gl: 0.25, res: 0.25 }); solids.push([-wide, wide, 0, 6, deep - 0.5, deep + 1.5]); for (const s of [-1, 1]) cloth(V(s * 3.95 - 1.5, 0.9, deep + 0.5), V(s * 3.95 + 1.5, 0.9, deep + 0.5), tall, 0, '#8e0f1c'); box(0, tall - 0.35, deep + 0.6, 2 * wide, 0.7, 0.2, { c: '#8e0f1c', res: 0.3 }); for (let x = -wide; x < wide; x += 0.12) rod(V(x, tall - 0.7, deep + 0.71), V(x, tall - 0.82, deep + 0.71), 0.016, { c: '#d8b055', gl: 0.5 }, 5);
    for (const s of [-1, 1]) for (const [a, b] of s < 0 ? [[deep, zb], [za, back]] : [[deep, back]]) solids.push([s < 0 ? -wide - 1 : wide - 0.18, s < 0 ? -wide + 0.18 : wide + 1, 0, 6, a, b]);
    const seat = o => { soft(0, 0.44, 0, 0.5, 0.13, 0.46, 0.05, o); at(0, 0.8, 0.24, 0, () => soft(0, 0, 0, 0.5, 0.66, 0.11, 0.05, o), 0.16); for (const x of [-0.28, 0.28]) { box(x, 0.3, 0.04, 0.045, 0.6, 0.38, { c: '#1a1210', res: 1 }); box(x, 0.62, -0.02, 0.06, 0.035, 0.42, { c: '#5b3214', gl: 0.25, res: 1 }); } };
    for (let r = 0; r < 8; r++) { const z = -4 - r * 1.12; for (const s of [-1, 1]) { for (let i = 0; i < 7; i++) at(s * (1.1 + i * 0.56), 0, z, 0, () => seat({ c: '#96141f' })); solids.push([...(s < 0 ? [-4.8, -0.8] : [0.8, 4.8]), 0, 0.95, z - 0.25, z + 0.36]); } if (r % 2 === 0) for (const s of [-1, 1]) { box(s * 0.76, 0.07, z, 0.015, 0.05, 0.1, { c: '#ffb45a', e: 1.7, res: 1 }); lamp(V(s * 0.7, 0.08, z), 0.02, [0.05, 0.032, 0.014]); } }
    for (const s of [-1, 1]) for (const z of [-4, -7.6, -11.2]) at(s * (wide - 0.22), 2.3, z, -s * Math.PI / 2, () => { box(0, 0, 0.02, 0.16, 0.42, 0.05, { c: '#d8b055', gl: 0.8 }); at(0, 0.06, 0.09, 0, () => geo(new THREE.CylinderGeometry(0.11, 0.05, 0.22, 16, 2, true), { c: '#ffce8a', e: 1.2 })); lamp(V(0, 0.2, 0.14), 0.05, [0.62, 0.38, 0.17]); });
    box(0, 4.35, back - 0.03, 0.6, 0.36, 0.06, { c: '#0a0a0c' }); quad(V(0, 4.35, back - 0.065), V(-0.24, 0, 0), V(0, 0.2, 0), { c: '#f4f8ff', e: 1.9 }); extra.projector = [0, 4.35, back - 0.08];
    for (let i = 0; i < 9; i++) ticket(-0.6 + rnd() * 1.2, -2.5 - rnd() * 9); bucket(0.5, -6.2); at(0.35, 0, -6.4, 0, () => spill(26));
  } else {
    solids.push([-HALF - 1, -HALF, 0, 4, open === -1 ? END : END, open === -1 ? -HALF : HALF], [HALF, HALF + 1, 0, 4, END, open === 1 ? -HALF : HALF]);
  }
  if (isHall) solids.push([HALF, HALF + 1, 0, 4, -HALF, HALF]);
  if (era) solids.push([-HALF - 1, HALF + 1, 0, 4, HALF, HALF + 1]);
  else solids.push([-HALF - 1, -0.6, 0, 4, HALF, HALF + 0.06], [0.6, HALF + 1, 0, 4, HALF, HALF + 0.06]);
  return { P, I, A, lights: lights.flat(), meta: { height: H, solids, ...extra } };
}
