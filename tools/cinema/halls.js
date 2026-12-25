/* هندسة الممرات. كل ممر بمحاوره: اللاعب يمشي باتجاه z السالب، x يمين، بمتر بشري.
   يبدي بمربع الانعطافة (z من 1.6 إلى -1.6) وينتهي عند z = -12.4، والممر الجاي يكمل من هناك. */
import * as THREE from './three.module.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const HALF = 1.6, END = -12.4, STEP = 14, GATE = 2.5;
export const TURNS = [0, 1, -1, -1, 1, 1, -1];  // ١ يمين، -١ يسار، قبل كل ممر
const HEIGHT = [2.95, 2.95, 2.95, 2.85, 2.8, 3.25, 3.25];

export function build(era, tex, posterRects, list) {
  const P = [], I = [], A = [], lights = [], solids = [], stack = []; let M = new THREE.Matrix4();
  const N3 = new THREE.Matrix3(), H = HEIGHT[era];
  let seed = 9 + era * 57; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const at = (x, y, z, ry, f, rx = 0, rz = 0) => { stack.push(M.clone()); M.multiply(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(1, 1, 1))); f(); M = stack.pop(); };
  const lin = c => { const k = new THREE.Color(c); return [k.r, k.g, k.b]; };

  // ---- الخامات: ٠ أطلس، ١ أرضية، ٢ حائط، ٣ سقف، ٤ بوسترات، ٥ تلبيسة، ٦ و٧ دفتا الباب ----
  const art = tex.art, sizes = { 1: 1.1, 2: 1.3, 3: 1.2, 5: 1 };
  if (era === 5 || era === 6) Object.assign(sizes, { 5: 0.9, 2: 0.8 });
  if (era === 4) Object.assign(sizes, { 1: 0.8, 5: 1 });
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
  const mean = r => { const a = average(posterRects.cv, r); return a.map(v => 0.35 + v * 1.2); };
  function poster(name, k = 1) {                // إطار كل عقد غير
    const w = 0.82 * k, h = 1.23 * k, y = 1.5 + (k > 1 ? 0.06 : 0), o = hang(name), r = posterRects.rects[name];
    const frame = (t, d, q) => { for (const s of [-1, 1]) { box(s * (w / 2 + t / 2), y, d / 2, t, h + 2 * t, d, q); box(0, y + s * (h / 2 + t / 2), d / 2, w, t, d, q); } };
    const face = (z, extra) => quad(V(0, y, z), V(w, 0, 0), V(0, h, 0), { ...o, gl: 0.34, ...extra });
    if (era === 0) { frame(0.035, 0.07, { c: '#0b0c0e', gl: 0.5 }); face(0.055, { e: 1.02 }); panel(V(0, y, 0.08), V(w, 0, 0), V(0, h, 0), mean(r).map(v => v * 0.34)); }
    else if (era === 1) { frame(0.06, 0.09, { c: '#b9bdc2', gl: 0.86 }); face(0.05, { e: 1.08 }); panel(V(0, y, 0.1), V(w, 0, 0), V(0, h, 0), mean(r).map(v => v * 0.42)); }
    else if (era === 2) { frame(0.045, 0.07, { c: '#0c0b12', gl: 0.5 }); face(0.045, { e: 0.86 }); const c = rnd() < 0.5 ? ['#4ff4ff', [0.05, 0.55, 0.6]] : ['#ff58bd', [0.62, 0.07, 0.4]], a = w / 2 + 0.085, b = h / 2 + 0.085; neon([V(-a, y - b, 0.05), V(a, y - b, 0.05), V(a, y + b, 0.05), V(-a, y + b, 0.05), V(-a, y - b, 0.05)], c[0], c[1].map(v => v * 0.45)); }
    else if (era === 3) { frame(0.1, 0.06, { c: '#c9ced8', gl: 0.92 }); face(0.03, { e: 0.8 }); const a = w / 2 + 0.05, b = h / 2 + 0.05; for (let i = -4; i <= 4; i++) for (const s of [-1, 1]) ball(i * a / 4.5, y + s * b, 0.065, 0.017, { c: '#ffe3b0', e: 1.9 }, 6); for (let i = -5; i <= 5; i++) for (const s of [-1, 1]) ball(s * a, y + i * b / 6, 0.065, 0.017, { c: '#ffe3b0', e: 1.9 }, 6); panel(V(0, y, 0.09), V(w, 0, 0), V(0, h, 0), [0.5, 0.38, 0.24]); }
    else {
      const gold = era > 4, q = gold ? { c: '#b98a35', gl: 0.8 } : { c: '#5b3214', gl: 0.3 }; frame(0.075, 0.05, q); if (gold) { frame(0.025, 0.085, { c: '#e0bd6a', gl: 0.8 }); for (const s of [-1, 1]) for (const t of [-1, 1]) ball(s * (w / 2 + 0.04), y + t * (h / 2 + 0.04), 0.05, 0.05, q, 10, 1); }
      face(gold ? 0.045 : 0.025, {}); const top = y + h / 2 + 0.2; rod(V(-0.2, top, 0.2), V(0.2, top, 0.2), 0.028, q, 10); rod(V(0, top - 0.06, 0.02), V(0, top, 0.2), 0.009, q); quad(V(0, top - 0.03, 0.2), V(0.36, 0, 0), V(0, 0, 0.04), { c: '#fff0c8', e: 1.9 }); lamp(V(0, top - 0.08, 0.24), 0.05, [0.62, 0.47, 0.28]);
    }
  }
  function doors(i) {                           // باب قاعة مسدود، وفوقه رقمها واسم الفيلم
    const col = ['#22262b', '#5a1a2a', '#0b5a6b', '#8b1550', '#7a3b16', '#7a0f19'][era], metal = era === 5 ? { c: '#c79f4c', gl: 0.85 } : { c: '#aeb4bb', gl: 0.85 };
    for (const s of [-1, 1]) {
      box(s * 0.39, 1.06, 0.025, 0.765, 2.1, 0.05, { c: col, gl: era === 3 ? 0.45 : 0.16 });
      if (era > 1) { at(s * 0.39, 1.52, 0.052, 0, () => { geo(new THREE.CircleGeometry(0.13, 22), { c: '#0a0a0c', gl: 0.55 }); geo(new THREE.TorusGeometry(0.14, 0.016, 8, 26), metal); }); } else box(s * 0.2, 1.45, 0.052, 0.1, 0.8, 0.004, { c: '#0a0a0c', gl: 0.55 });
      if (era < 3) { box(s * 0.39, 1.02, 0.085, 0.62, 0.035, 0.03, metal); for (const t of [-0.28, 0.28]) box(s * 0.39 + t, 1.02, 0.06, 0.04, 0.05, 0.03, metal); } else { rod(V(s * 0.09, 0.9, 0.09), V(s * 0.09, 1.25, 0.09), 0.013, metal); for (const t of [0.92, 1.23]) rod(V(s * 0.09, t, 0.04), V(s * 0.09, t, 0.09), 0.01, metal); }
      box(s * 0.39, 0.14, 0.053, 0.74, 0.24, 0.006, metal); box(s * 0.83, 1.09, 0.05, 0.1, 2.18, 0.1, era === 5 ? metal : { c: era === 1 ? '#8b5a3a' : '#15161a', gl: 0.3 });
    }
    box(0, 2.16, 0.05, 1.76, 0.09, 0.1, era === 5 ? metal : { c: era === 1 ? '#8b5a3a' : '#15161a', gl: 0.3 });
    const r = art.rects['door' + i], c = average(art.cv, r); box(0, 2.42, 0.07, 1.32, 0.31, 0.14, { c: '#17181b', gl: 0.4, skip: 'F' }); quad(V(0, 2.42, 0.141), V(1.3, 0, 0), V(0, 0.29, 0), { r, e: 1.15, res: 0.3 }); panel(V(0, 2.42, 0.16), V(1.3, 0, 0), V(0, 0.29, 0), c.map(v => 0.1 + v * 0.55));
    solid(0, 0.05, 1.8, 0.1, 2.2);
  }

  // ---- بروبز ----
  const trash = () => {                         // سلة كل عقد
    if (era === 0) { for (const [x, l, c] of [[-0.24, 'bin', '#3a3f45'], [0.24, 'recycle', '#1c7f4a']]) { box(x, 0.5, 0.24, 0.46, 1, 0.42, { c: '#c4c8cb', gl: 0.6 }); box(x, 1.02, 0.24, 0.47, 0.05, 0.43, { c }); quad(V(x, 0.8, 0.452), V(0.36, 0, 0), V(0, 0.2, 0), { r: art.rects[l], res: 0.4 }); box(x, 0.94, 0.452, 0.3, 0.05, 0.004, { c: '#050505' }); } solid(0, 0.24, 0.96, 0.44); }
    else if (era === 1 || era === 3) { cyl(0, 0.42, 0.27, 0.2, 0.19, 0.84, { c: '#b4b8be', gl: 0.86 }, 22, true); ball(0, 0.84, 0.27, 0.2, { c: '#c9ced4', gl: 0.86 }, 20, 0.75); at(0, 0.92, 0.45, 0, () => quad(V(0, 0, 0), V(0.17, 0, 0), V(0, 0.09, 0), { c: '#060607' }), -0.55); solid(0, 0.27, 0.4, 0.4); }
    else if (era === 2) { box(0, 0.48, 0.24, 0.46, 0.96, 0.42, { c: '#1a1030', f: { F: { c: '#fff', r: art.rects.popcorn } } }); at(0, 1.05, 0.24, 0, () => box(0, 0, 0, 0.48, 0.05, 0.44, { c: '#ff2fa0' })); box(0, 0.87, 0.453, 0.34, 0.1, 0.004, { c: '#050505' }); solid(0, 0.24, 0.48, 0.44); }
    else { const c = era === 4 ? { c: '#c4581c', gl: 0.35 } : { c: '#c79f4c', gl: 0.85 }; cyl(0, 0.36, 0.26, 0.17, 0.15, 0.72, c, 22, true); cyl(0, 0.73, 0.26, 0.185, 0.185, 0.03, { c: '#d8d2c4', gl: 0.8 }, 22); cyl(0, 0.747, 0.26, 0.155, 0.155, 0.012, { c: '#cbbd9c' }, 20); for (let i = 0; i < 5; i++) at(-0.08 + i * 0.04, 0.765, 0.22 + rnd() * 0.08, rnd() * 3, () => cyl(0, 0, 0, 0.005, 0.005, 0.045, { c: i % 2 ? '#f4efe4' : '#d89a4c' }, 6), 0.5); solid(0, 0.26, 0.38, 0.38); }
  };
  const spill = n => { for (let i = 0; i < n; i++) { const a = rnd() * 6.3, r = rnd() ** 0.6 * 0.55; at(Math.cos(a) * r, 0.012, Math.sin(a) * r, rnd() * 6, () => box(0, 0, 0, 0.018, 0.016, 0.02, { c: rnd() < 0.3 ? '#e8c65a' : '#f7f1da', res: 1 }), rnd()); } }; // فشار واگع
  const striped = (r1, r2, h, y, z) => { for (let i = 0; i < 3; i++) at(0, y, z, 0, () => geo(new THREE.CylinderGeometry(r1, r2, h, 10, Math.max(1, Math.round(h / 0.2)), true, i * 2.0944, 2.0944), { r: art.rects.popcorn })); }; // الاسم ثلاث مرات حول العلبة
  const bucket = (x, z) => at(x, 0, z, rnd() * 6, () => { at(0, 0.09, 0, 0, () => { striped(0.088, 0.066, 0.17, 0, 0); geo(new THREE.CylinderGeometry(0.084, 0.063, 0.165, 18, 1, true).scale(-1, 1, 1), { c: '#e8e0cc' }); }, 1.5); });
  const ticket = (x, z) => at(x, 0.004, z, rnd() * 6, () => quad(V(0, 0, 0), V(0.085, 0, 0), V(0, 0, -0.038), { r: art.rects.ticket, res: 1 }));
  const post = (x, z) => { const m = era > 3 ? { c: '#c79f4c', gl: 0.88 } : { c: era === 0 ? '#1b1d20' : '#b4b8be', gl: 0.8 }; cyl(x, 0.012, z, 0.15, 0.16, 0.024, m, 22); cyl(x, 0.5, z, 0.022, 0.022, 0.96, m, 12, true); era > 3 ? ball(x, 1, z, 0.045, m, 14) : cyl(x, 0.98, z, 0.032, 0.032, 0.07, m, 14); solid(x, z, 0.16, 0.16, 1); };
  const rope = (a, b) => { const n = 12, thick = era > 3; let last = null; for (let i = 0; i <= n; i++) { const t = i / n, p = V(a[0] + (b[0] - a[0]) * t, 0.9 - (thick ? 0.2 : 0.015) * 4 * t * (1 - t), a[1] + (b[1] - a[1]) * t); if (last) thick ? rod(last, p, 0.019, { c: era === 5 ? '#8c1522' : '#c4581c' }, 8) : quad(last.clone().add(p).multiplyScalar(0.5), p.clone().sub(last), V(0, 0.05, 0), { c: era === 0 ? '#1f9aa5' : '#27346a' }); if (last && !thick) quad(last.clone().add(p).multiplyScalar(0.5), last.clone().sub(p), V(0, 0.05, 0), { c: era === 0 ? '#1f9aa5' : '#27346a' }); last = p; } };
  const queue = () => { post(-0.75, 0.42); post(0.75, 0.42); rope([-0.75, 0.42], [0.75, 0.42]); };
  const bench = c => { soft(0, 0.4, 0.26, 1.5, 0.14, 0.46, 0.05, { c, gl: era === 0 ? 0.1 : 0.16 }); if (era > 2) soft(0, 0.68, 0.07, 1.5, 0.44, 0.12, 0.05, { c, gl: 0.16 }); for (const x of [-0.62, 0.62]) for (const z of [0.08, 0.42]) cyl(x, 0.17, z, 0.018, 0.014, 0.34, era > 3 ? { c: '#5b3214' } : { c: '#aeb4bb', gl: 0.8 }, 8, true); solid(0, 0.26, 1.5, 0.5, 0.48); };
  const plant = c => { cyl(0, 0.19, 0.3, 0.17, 0.13, 0.38, { c, gl: 0.3 }, 20, true); cyl(0, 0.36, 0.3, 0.155, 0.155, 0.02, { c: '#2a1c12' }, 16); for (let i = 0; i < 15; i++) { const a = i * 2.4, G = new THREE.PlaneGeometry(0.075, 0.95, 2, 8), p = G.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k) + 0.475, t = y / 0.95; p.setXYZ(k, p.getX(k) * Math.sin(Math.min(1, t * 1.25 + 0.12) * Math.PI) * 1.4, y * (0.92 - t * 0.28), 0.42 * t * t * (0.5 + 0.5 * ((i * 7) % 5) / 4)); } G.computeVertexNormals(); at(0, 0.36, 0.3, a, () => { const k = { c: ['#2f6b34', '#3f8a40', '#27592d'][i % 3], gl: 0.1 }; geo(G, k); const B = G.clone(); B.index.array.reverse(); const n = B.attributes.normal; for (let q = 0; q < n.array.length; q++) n.array[q] *= -1; geo(B, k); }); } solid(0, 0.3, 0.36, 0.36, 1); };
  const reach = era === 5 ? 0.24 : 0.07;       // بالستينات الستار أعمق من اللافتة، فتطلع قدامه
  const exit = () => { box(0, 2.62, reach / 2 + 0.005, 0.42, 0.2, reach - 0.01, { c: '#dcdcd6', skip: 'F' }); quad(V(0, 2.62, reach + 0.001), V(0.4, 0, 0), V(0, 0.18, 0), { r: art.rects.exit, e: 1.3 }); lamp(V(0, 2.6, reach + 0.09), 0.05, era < 2 ? [0.03, 0.16, 0.07] : [0.2, 0.03, 0.02]); };
  const big = (r, w, h, d, side, e = 1) => { box(0, h / 2, d / 2, w, h, d, { c: side, gl: 0.2, skip: 'F' }); quad(V(0, h / 2, d + 0.001), V(w, 0, 0), V(0, h, 0), { r: art.rects[r], e, res: 0.2, gl: 0.3 }); solid(0, d / 2, w, d, h); };

  // ---- الهيكل ----
  const floorGloss = [0.05, 0, 0, 0.5, 0, 0, 0][era];
  const wainscot = [0, 0.95, 0.8, 0, 0, 0.95, 0.95][era];
  const strip = (side, z0, z1) => {             // حائط من z0 إلى z1
    const l = z0 - z1, mid = (z0 + z1) / 2, wall = (y0, y1, o) => on(side, side === 'B' ? 0 : mid, () => quad(V(0, (y0 + y1) / 2, 0), V(l, 0, 0), V(0, y1 - y0, 0), o));
    wall(wainscot, H, { m: 2, gl: era === 3 ? 0.42 : era === 0 ? 0.08 : 0, res: 0.13 });
    if (wainscot) { wall(0, wainscot, { m: 5, fit: era >= 5, mm: era >= 5 ? 0.9 : 1, gl: 0.05, res: 0.13 }); on(side, side === 'B' ? 0 : mid, () => box(0, wainscot, 0.018, l, 0.06, 0.036, era >= 5 ? { c: '#c79f4c', gl: 0.7 } : era === 1 ? { c: '#8b5a3a', gl: 0.25 } : { c: '#ffe22e' })); }
    on(side, side === 'B' ? 0 : mid, () => {
      box(0, 0.06, 0.012, l, 0.12, 0.024, { c: ['#15171a', '#30101a', '#0c0a1c', '#c9ced8', '#3a1c0a', '#e9dcc0', '#e9dcc0'][era], gl: era === 3 ? 0.85 : 0.2 });
      if (era === 0) box(0, H - 0.03, 0.03, l, 0.06, 0.06, { c: '#101214' });
      if (era === 3) { box(0, 0.98, 0.006, l, 0.09, 0.012, { c: '#ff3f9b' }); box(0, 0.87, 0.006, l, 0.045, 0.012, { c: '#19c7d6' }); }
      if (era === 4) quad(V(0, 1.02, 0.004), V(l, 0, 0), V(0, 0.42, 0), { m: 5, fit: true, mm: 1, res: 0.14 });
      if (era >= 5) { for (const [y, h, d, c] of [[H - 0.05, 0.1, 0.1, '#efe4cb'], [H - 0.13, 0.06, 0.06, '#c79f4c'], [H - 0.2, 0.08, 0.035, '#efe4cb']]) box(0, y, d / 2, l, h, d, { c, gl: c === '#c79f4c' ? 0.7 : 0.05 }); }
    });
  };
  const isHall = era === 6, far = isHall ? -HALF : END, len = HALF - far, mz = (HALF + far) / 2;
  quad(V(0, 0, mz), V(2 * HALF, 0, 0), V(0, 0, -len), { m: 1, gl: floorGloss, res: 0.11 });
  quad(V(0, H, mz), V(2 * HALF, 0, 0), V(0, 0, len), { m: 3, gl: era === 3 ? 0.5 : 0, res: 0.2 });
  for (const [side, s] of [['L', -1], ['R', 1]]) {
    if (open === s) { if (!isHall) strip(side, -HALF, far); on(side, 0, () => { quad(V(0, (GATE + H) / 2, 0), V(2 * HALF, 0, 0), V(0, H - GATE, 0), { m: 2 }); }); for (const t of [-1, 1]) solids.push([s > 0 ? HALF : -HALF - 0.2, s > 0 ? HALF + 0.2 : -HALF, 0, H, ...(t < 0 ? [-HALF, -HALF + 0.13] : [HALF - 0.13, HALF])]); }
    else strip(side, HALF, far);
  }
  if (era) strip('B', HALF, -HALF);
  else {                                        // حائط المصعد: فتحته ١٫٢ × ٢٫٠٥
    on('B', 0, () => { for (const s of [-1, 1]) quad(V(s * 1.1, H / 2, 0), V(1, 0, 0), V(0, H, 0), { m: 2, gl: 0.08 }); quad(V(0, (2.05 + H) / 2, 0), V(1.2, 0, 0), V(0, H - 2.05, 0), { m: 2, gl: 0.08 }); for (const s of [-1, 1]) box(s * 0.65, 1.05, 0.02, 0.1, 2.1, 0.04, { c: '#aeb4bb', gl: 0.8 }); box(0, 2.1, 0.02, 1.4, 0.1, 0.04, { c: '#aeb4bb', gl: 0.8 }); box(0.95, 1.1, 0.012, 0.09, 0.2, 0.02, { c: '#aeb4bb', gl: 0.8 }); at(0.95, 1.13, 0.024, 0, () => geo(new THREE.CircleGeometry(0.016, 14), { c: '#ffa43a', e: 1.6 })); });
  }
  if (!isHall) {                                // بوابة الانتقال للعقد الجاي
    const c = ['#101214', '#8b5a3a', '#0c0a1c', '#c9ced8', '#5b3214', '#c79f4c'][era], g = [0.4, 0.3, 0.4, 0.9, 0.3, 0.8][era];
    for (const s of [-1, 1]) { box(s * (HALF - 0.065), H / 2, END + 0.1, 0.13, H, 0.2, { c, gl: g }); solids.push([...(s < 0 ? [-HALF, -HALF + 0.13] : [HALF - 0.13, HALF]), 0, H, END, END + 0.2]); }
    box(0, (GATE + H) / 2, END + 0.1, 2 * HALF - 0.26, H - GATE, 0.2, { c, gl: g }); box(0, 0.004, END + 0.02, 2 * HALF - 0.26, 0.012, 0.09, { c: '#a9adb2', gl: 0.8 });
    const r = art.rects.head, a = average(art.cv, r), h = Math.min(0.34, H - GATE - 0.03); quad(V(0, (GATE + H) / 2, END + 0.202), V(h * 7.6, 0, 0), V(0, h, 0), { r, e: 1.25, bl: era === 3 ? 1 : 0, res: 0.3 }); panel(V(0, (GATE + H) / 2, END + 0.22), V(h * 7.6, 0, 0), V(0, h, 0), a.map(v => 0.15 + v * 1.3));
  }

  // ---- الإضاءة ----
  if (era === 0) for (const x of [-0.62, 0.62]) { box(x, H - 0.02, mz - 0.4, 0.06, 0.03, len - 1.6, { c: '#eef6ff', e: 1.7, res: 1 }); for (let z = 1; z > END + 0.6; z -= 1.9) panel(V(x, H - 0.05, z - 0.4), V(0.06, 0, 0), V(0, 0, 1.8), [0.6, 0.64, 0.7]); }
  if (era === 1) for (let z = 0.6; z > END + 0.7; z -= 1.8) for (const x of [-0.75, 0.75]) { at(x, H - 0.006, z, 0, () => geo(new THREE.CircleGeometry(0.085, 18), { c: '#fff0d4', e: 1.9 }), Math.PI / 2); at(x, H - 0.008, z, 0, () => geo(new THREE.RingGeometry(0.085, 0.11, 18), { c: '#d8d4cc', gl: 0.5 }), Math.PI / 2); panel(V(x, H - 0.02, z), V(0.16, 0, 0), V(0, 0, 0.16), [1.15, 0.98, 0.76]); }
  if (era === 2) {
    const wave = (x, y, s) => { const p = []; for (let z = 1.3; z > END + 0.5; z -= 0.35) p.push(V(x, y + 0.1 * Math.sin(z * 2.1), z)); neon(p, ...s); };
    wave(-HALF + 0.07, 2.55, ['#4ff4ff', [0.1, 0.95, 1.05]]); wave(HALF - 0.07, 2.55, ['#ff58bd', [1.1, 0.12, 0.72]]);
    if (open) neon([V(-1.2, H - 0.05, 1.3), V(1.2, H - 0.05, 1.3)], '#ffe95a', [0.5, 0.44, 0.1]);
    for (let z = 0; z > END + 1; z -= 2.6) { at(0, H - 0.006, z, 0, () => geo(new THREE.CircleGeometry(0.07, 16), { c: '#fff0d4', e: 1.9 }), Math.PI / 2); panel(V(0, H - 0.02, z), V(0.14, 0, 0), V(0, 0, 0.14), [1.05, 0.92, 0.85]); }
  }
  if (era === 3) {
    for (const [s, c, k, bl] of [[-1, '#ff5fb0', [1.05, 0.16, 0.58], 0], [1, '#55e6ff', [0.16, 0.86, 1.02], 1]]) for (const y of [2.38, 2.48]) { if (open === s) neon([V(s * (HALF - 0.05), y, -HALF - 0.1), V(s * (HALF - 0.05), y, END + 0.3)], c, k.map(v => v * 0.5), 0.012, bl); else neon([V(s * (HALF - 0.05), y, HALF - 0.05), V(s * (HALF - 0.05), y, END + 0.3)], c, k.map(v => v * 0.5), 0.012, bl); }
    for (let z = 1; z > END + 0.6; z -= 0.8) { for (const x of [-0.5, 0.5]) ball(x, H - 0.02, z, 0.032, { c: '#ffe3b0', e: 1.9 }, 8); lamp(V(0, H - 0.1, z), 0.06, [0.36, 0.3, 0.22]); }
  }
  if (era === 4) for (let z = 0; z > END + 1; z -= 2.75) { rod(V(0, H, z), V(0, H - 0.3, z), 0.006, { c: '#b9853a', gl: 0.7 }); cyl(0, H - 0.31, z, 0.05, 0.05, 0.03, { c: '#b9853a', gl: 0.7 }); ball(0, H - 0.45, z, 0.15, { c: '#ffc070', e: 1.55 }, 20); lamp(V(0, H - 0.45, z), 0.14, [2.15, 1.42, 0.72]); }
  if (era >= 5) for (let z = 0; z > far + 1; z -= 3.4) {
    const y = H - 0.55, m = { c: '#d8b055', gl: 0.88 }; rod(V(0, H, z), V(0, y + 0.1, z), 0.011, m); ball(0, y + 0.08, z, 0.055, m, 12); at(0, y, z, 0, () => geo(new THREE.TorusGeometry(0.27, 0.012, 8, 28).rotateX(Math.PI / 2), m));
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, x = Math.cos(a) * 0.27, q = z + Math.sin(a) * 0.27; rod(V(0, y + 0.06, z), V(x, y, q), 0.006, m, 6); cyl(x, y + 0.045, q, 0.011, 0.011, 0.07, { c: '#f4ead2' }, 8); ball(x, y + 0.1, q, 0.021, { c: '#ffdca0', e: 1.9 }, 8, 1.6); for (let k = 0; k < 3; k++) ball(x, y - 0.05 - k * 0.045, q, 0.013, { c: '#f4f8ff', gl: 0.7 }, 6, 1.5); }
    lamp(V(0, y + 0.02, z), 0.24, [2.0, 1.5, 0.92]);
  }

  // ---- توزيع الجدران ----
  const other = open === 1 ? 'L' : 'R', hero = open === 0 ? 'R' : other, bays = [-2.75, -4.85, -6.95, -9.05, -11.15];
  if (isHall) { on('R', 0, () => poster(list[0], 1.3)); }
  else {
    on(hero, 0, () => poster(list[0], era ? 1.35 : 1.15)); if (era) on('B', 0, () => poster(list[1], 1.1)); else on('L', 0, () => poster(list[1], 1.15));
    let n = 2; for (const side of ['L', 'R']) bays.forEach((z, i) => { const d = side === 'L' ? 1 : 3; on(side, z, () => (i === d ? doors(side === 'L' ? 0 : 1) : poster(list[n++]))); });
    on('R', bays[3] + 1.04, exit); on('L', bays[1] - 1.04, exit);
  }
  const mid = i => (bays[i] + bays[i + 1]) / 2;
  if (!isHall) {
    on('R', mid(0), trash); on('L', mid(3), trash); at(0.9, 0, mid(0) - 0.35, 0, () => spill(34)); bucket(0.72, mid(0) - 0.7); at(-0.6, 0, -9.6, 0, () => spill(16)); for (let i = 0; i < 7; i++) ticket(-1.1 + rnd() * 2.2, -1.8 - rnd() * 9.8);
  }
  if (era === 0) { on('L', mid(2), () => big('kiosk', 0.62, 1.55, 0.32, '#1a1c20', 1.1)); on('R', mid(1), () => { box(0, 1.4, 0.03, 0.42, H - 0.2, 0.05, { m: 5, gl: 0.08 }); }); on('L', mid(0), () => box(0, 1.4, 0.03, 0.42, 2.7, 0.05, { m: 5, gl: 0.08 })); on('R', bays[1], () => bench('#1f9aa5')); on('R', mid(2), () => box(0, 1.4, 0.03, 0.42, 2.7, 0.05, { m: 5, gl: 0.08 })); on('L', bays[4], () => bench('#3a3f45')); on('L', bays[1] + 0.02, () => at(0, 0, 0.35, 0, queue)); }
  if (era === 1) {
    on('L', mid(2), () => { box(0, 0.45, 0.2, 0.3, 0.9, 0.3, { c: '#16316f', skip: 'F' }); quad(V(0, 0.52, 0.351), V(0.3, 0, 0), V(0, 0.38, 0), { r: art.rects.glasses, res: 0.3 }); quad(V(0, 0.16, 0.351), V(0.3, 0, 0), V(0, 0.34, 0), { c: '#16316f' }); box(0, 0.91, 0.2, 0.32, 0.02, 0.32, { c: '#0c1c42' }); for (let i = 0; i < 6; i++) at(-0.06 + i * 0.03, 0.935, 0.16 + rnd() * 0.08, rnd() * 3, () => { box(-0.035, 0, 0, 0.05, 0.004, 0.035, { c: '#e02424', res: 1 }); box(0.035, 0, 0, 0.05, 0.004, 0.035, { c: '#2ec4e6', res: 1 }); }); solid(0, 0.2, 0.32, 0.34, 0.95); });
    on('R', mid(1), () => { for (const x of [-0.19, 0.19]) { cyl(x, 0.35, 0.24, 0.03, 0.03, 0.66, { c: '#8f959b', gl: 0.8 }, 12, true); cyl(x, 0.02, 0.24, 0.14, 0.15, 0.04, { c: '#2a2c30' }, 18); box(x, 0.78, 0.24, 0.2, 0.2, 0.2, { c: '#b81c22', gl: 0.35, f: { F: { c: '#fff', r: art.rects.gum } } }); for (let i = 0; i < 90; i++) { const a = i * 2.4, t = 1 - 1.86 * i / 89, q = Math.sqrt(1 - t * t) * 0.088; ball(x + Math.cos(a) * q, 0.985 - t * 0.088, 0.24 + Math.sin(a) * q, 0.017, { c: ['#e02424', '#ffd34d', '#2f9e4a', '#2f6df0', '#f7f7f7', '#ff7ab0'][i % 6], gl: 0.4 }, 6); } cyl(x, 1.09, 0.24, 0.05, 0.075, 0.04, { c: '#b81c22', gl: 0.35 }, 16); cyl(x, 0.89, 0.24, 0.06, 0.08, 0.03, { c: '#b4b8be', gl: 0.8 }, 16); } solid(0, 0.24, 0.66, 0.28, 1.1); });
    on('L', bays[1], () => at(0, 0, 0.35, 0, queue)); on('L', bays[0], () => bench('#27346a')); on('R', bays[4], () => plant('#8b5a3a'));
    at(0, 0, END + 1.4, 0, () => { box(0, H - 0.13, 0, 0.04, 0.26, 0.04, { c: '#222' }); box(0, H - 0.48, 0, 0.92, 0.55, 0.09, { c: '#0c0d10', gl: 0.5, f: { F: {} } }); quad(V(0, H - 0.48, 0.047), V(0.86, 0, 0), V(0, 0.49, 0), { r: art.rects.tv, e: 1.1, bl: 2 }); panel(V(0, H - 0.48, 0.08), V(0.86, 0, 0), V(0, 0.49, 0), [0.14, 0.26, 0.5]); });
    // مجسم كرتون: أرنب بلندر الحر واقف على قاعدة
    on('R', mid(2), () => { const r = posterRects.rects.bunny; at(0, 0, 0.2, 0.25, () => { quad(V(0, 0.72, 0), V(0.82, 0, 0), V(0, 1.24, 0), { m: 4, r, res: 0.25 }); quad(V(0, 0.72, -0.012), V(-0.82, 0, 0), V(0, 1.24, 0), { c: '#a98a62' }); box(0, 0.05, 0.02, 0.86, 0.1, 0.2, { c: '#f2c53a' }); }, -0.06); solid(0, 0.2, 0.86, 0.34, 1.3); });
  }
  if (era === 2) {
    const cabinet = (kind) => { const r = art.rects; for (const s of [-1, 1]) quad(V(s * 0.33, 0.9, 0.36), V(0, 0, -s * 0.66), V(0, 1.8, 0), { r: r.side, res: 0.2 }); box(0, 0.42, 0.34, 0.62, 0.84, 0.62, { c: '#120c26', gl: 0.2 }); box(0, 1.68, 0.36, 0.64, 0.22, 0.6, { c: '#120c26' }); quad(V(0, 1.68, 0.664), V(0.62, 0, 0), V(0, 0.2, 0), { r: r[kind === 1 ? 'claw' : 'marquee'], e: 1.4 }); panel(V(0, 1.68, 0.69), V(0.62, 0, 0), V(0, 0.2, 0), kind === 1 ? [0.5, 0.44, 0.1] : [0.55, 0.15, 0.4]); at(0, 1.27, 0.4, 0, () => { quad(V(0, 0, 0), V(0.52, 0, 0), V(0, 0.42, 0), { r: r.screen, e: 1.25, bl: 2 }); panel(V(0, 0, 0.03), V(0.52, 0, 0), V(0, 0.42, 0), [0.14, 0.16, 0.32]); }, -0.2); quad(V(0, 0.92, 0.6), V(0.62, 0, 0), V(0, 0.1, -0.24), { c: '#241a4a', gl: 0.3 }); rod(V(-0.15, 0.92, 0.6), V(-0.15, 1.02, 0.63), 0.008, { c: '#ddd', gl: 0.8 }); ball(-0.15, 1.03, 0.633, 0.022, { c: '#e02424', gl: 0.4 }, 10); for (let i = 0; i < 3; i++) at(0.04 + i * 0.065, 0.925, 0.61, 0, () => cyl(0, 0, 0, 0.017, 0.017, 0.018, { c: ['#ffe22e', '#39ff7a', '#19e3e0'][i], gl: 0.3 }, 12), 0.4); for (const x of [-0.1, 0.1]) { box(x, 0.55, 0.652, 0.11, 0.16, 0.006, { c: '#33303f' }); box(x, 0.59, 0.657, 0.012, 0.03, 0.004, { c: '#ff5a2a', e: 1.6, res: 1 }); } solid(0, 0.35, 0.68, 0.7, 1.8); };
    on('L', mid(2), () => cabinet(0)); on('R', mid(1), () => cabinet(0)); 
    on('L', bays[0], () => bench('#ff2fa0')); on('L', bays[1], () => at(0, 0, 0.35, 0, queue)); on('R', mid(2), () => at(0, 0, 0, 0, () => { // برميل فشار عملاق ديكور
      at(0, 0, 0, 0, () => striped(0.3, 0.22, 1.24, 0.62, 0.3)); for (let i = 0; i < 40; i++) { const a = rnd() * 6.3, q = rnd() ** 0.5 * 0.27; ball(Math.cos(a) * q, 1.24 + (0.27 - q) * 0.5 + rnd() * 0.04, 0.3 + Math.sin(a) * q, 0.05 + rnd() * 0.02, { c: rnd() < 0.3 ? '#f0cf6a' : '#fbf5e0' }, 11, 0.8); } solid(0, 0.3, 0.56, 0.56, 1.4); }));
  }
  if (era === 3) {
    on('L', mid(2), () => big('soda', 0.82, 1.62, 0.5, '#2a2438', 1.0)); on('L', mid(2), () => panel(V(0, 0.9, 0.53), V(0.8, 0, 0), V(0, 1.5, 0), [0.42, 0.16, 0.34]));
    on('R', mid(1), () => { box(0, 1.35, 0.12, 0.42, 0.66, 0.24, { c: '#8d929c', gl: 0.7, skip: 'F' }); quad(V(0, 1.35, 0.241), V(0.4, 0, 0), V(0, 0.62, 0), { r: art.rects.phone, res: 0.2 }); rod(V(-0.13, 1.23, 0.275), V(-0.13, 1.46, 0.275), 0.021, { c: '#141418', gl: 0.35 }, 10); for (const y of [1.23, 1.46]) at(-0.13, y, 0.262, 0, () => cyl(0, 0, 0, 0.034, 0.034, 0.045, { c: '#141418', gl: 0.35 }, 14), Math.PI / 2); let l = null; for (let i = 0; i <= 14; i++) { const t = i / 14, p = V(-0.13 + t * 0.2, 1.2 - Math.sin(t * Math.PI) * 0.3, 0.27); if (l) rod(l, p, 0.007, { c: '#b9bec8', gl: 0.7 }, 6); l = p; } box(0, 0.94, 0.15, 0.46, 0.03, 0.3, { c: '#b9bec8', gl: 0.8 }); solid(0, 0.15, 0.46, 0.3, 1.7); });
    for (const [s, i] of [['R', 2], ['L', 1]]) on(s, mid(i), () => { quad(V(0, H / 2, 0.022), V(0.5, 0, 0), V(0, H, 0), { m: 5, gl: 0.4, mm: 0.8 }); });
    on('L', bays[0], () => bench('#1d1b26')); on('L', bays[1], () => at(0, 0, 0.35, 0, queue)); on('R', bays[4], () => plant('#c9ced8')); on('R', mid(3), () => plant('#ff3f9b'));
    on('L', mid(0), () => quad(V(0, 2.1, 0.012), V(0.44, 0, 0), V(0, 0.44, 0), { r: art.rects.sun, e: 1.1 }));
  }
  if (era === 4) {
    on('L', mid(2), () => { box(0, 1.1, 0.2, 0.72, 0.7, 0.4, { c: '#5a2a10', gl: 0.2, skip: 'FB' }); quad(V(0, 1.1, 0.421), V(0.72, 0, 0), V(0, 0.68, 0), { r: art.rects.cigs, e: 0.95 }); quad(V(0, 0.38, 0.424), V(0.72, 0, 0), V(0, 0.74, 0), { c: '#7a3b16', gl: 0.2 }); solid(0, 0.21, 0.72, 0.44, 1.5); });
    on('L', bays[0], () => bench('#c4581c')); on('R', bays[4], () => bench('#e9a52c')); on('L', bays[1], () => at(0, 0, 0.35, 0, queue)); on('R', mid(1), () => plant('#e9a52c')); on('R', mid(3), () => plant('#c4581c')); on('R', mid(2), trash); for (const [s, i] of [['L', 0], ['R', 2], ['L', 1]]) on(s, mid(i), () => quad(V(0, 2.1, 0.01), V(0.46, 0, 0), V(0, 0.46, 0), { r: art.rects.flower }));
  }
  if (era === 5) {
    const curtain = w => { const G = new THREE.PlaneGeometry(w, 2.75, Math.round(w * 44), 10), p = G.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, 0.09 + 0.045 * Math.sin(x * 38 + Math.sin(y * 2) * 0.6) + 0.012 * Math.sin(x * 91)); } G.computeVertexNormals(); at(0, 1.42, 0, 0, () => geo(G, { c: '#8e0f1c' })); box(0, 2.83, 0.1, w + 0.1, 0.16, 0.2, { c: '#c79f4c', gl: 0.75 }); for (let x = -w / 2; x < w / 2; x += 0.045) rod(V(x, 0.12, 0.13), V(x, 0.03, 0.13), 0.009, { c: '#d8b055', gl: 0.4 }, 5); };
    for (const [s, i] of [['L', 0], ['L', 1], ['R', 2], ['R', 3]]) on(s, mid(i), () => curtain(0.5));
    on('R', mid(1), () => { // عربة فشار
      box(0, 0.7, 0.32, 0.62, 0.36, 0.46, { c: '#b01620', gl: 0.35, f: { F: { c: '#fff', r: art.rects.cart } } }); for (const x of [-0.25, 0.25]) for (const z of [0.13, 0.51]) rod(V(x, 0.88, z), V(x, 1.5, z), 0.012, { c: '#d8b055', gl: 0.88 }); box(0, 0.895, 0.32, 0.6, 0.02, 0.44, { c: '#d8b055', gl: 0.8 }); box(0, 1.53, 0.32, 0.66, 0.07, 0.5, { c: '#b01620', gl: 0.35 }); at(0, 1.62, 0.32, Math.PI / 4, () => cyl(0, 0, 0, 0.1, 0.42, 0.14, { c: '#b01620', gl: 0.35 }, 4)); for (let i = 0; i < 90; i++) { const X = (rnd() - 0.5) * 0.5, Z = (rnd() - 0.5) * 0.36; ball(X, 0.93 + rnd() * 0.05 + 0.1 * (1 - Math.abs(X) * 4) * (rnd()), 0.32 + Z, 0.022, { c: rnd() < 0.3 ? '#f0cf6a' : '#fbf5e0' }, 8); } cyl(0, 1.36, 0.32, 0.08, 0.06, 0.12, { c: '#c4c8cc', gl: 0.88 }, 16); rod(V(0, 1.42, 0.32), V(0, 1.5, 0.32), 0.01, { c: '#c4c8cc', gl: 0.8 }); quad(V(0, 1.49, 0.32), V(0.5, 0, 0), V(0, 0, 0.34), { c: '#ffe0a0', e: 1.8 }); panel(V(0, 1.47, 0.32), V(0.5, 0, 0), V(0, 0, 0.34), [0.5, 0.38, 0.2]);
      for (const s of [-1, 1]) at(s * 0.33, 0.27, 0.32, Math.PI / 2, () => { geo(new THREE.TorusGeometry(0.255, 0.014, 6, 28), { c: '#d8b055', gl: 0.7 }); for (let i = 0; i < 6; i++) rod(V(0, 0, 0), V(Math.cos(i * 1.047) * 0.25, Math.sin(i * 1.047) * 0.25, 0), 0.007, { c: '#b01620' }, 5); }); solid(0, 0.32, 0.7, 0.54, 1.6); });
    on('L', bays[1], () => at(0, 0, 0.35, 0, queue)); on('L', mid(2), () => { cyl(0, 0.02, 0.28, 0.15, 0.17, 0.04, { c: '#d8b055', gl: 0.85 }, 20); cyl(0, 0.55, 0.28, 0.014, 0.014, 1.04, { c: '#d8b055', gl: 0.85 }, 10, true); box(0, 1.25, 0.28, 0.4, 0.47, 0.025, { c: '#d8b055', gl: 0.85 }); quad(V(0, 1.25, 0.294), V(0.36, 0, 0), V(0, 0.42, 0), { r: art.rects.sign }); solid(0, 0.28, 0.4, 0.3, 1.5); }); on('L', bays[0], () => bench('#8c1522'));
  }

  // ================= القاعة =================
  let extra = {};
  if (isHall) {
    const w = 0.86, back = -1.85, deep = -16, wide = 5.4, tall = 5.6;
    // حائط الباب بفتحة ١٫٧ × ٢٫٢
    for (const s of [-1, 1]) { quad(V(s * (w + HALF) / 2, wainscot + (H - wainscot) / 2, -HALF), V(HALF - w, 0, 0), V(0, H - wainscot, 0), { m: 2 }); quad(V(s * (w + HALF) / 2, wainscot / 2, -HALF), V(HALF - w, 0, 0), V(0, wainscot, 0), { m: 5, fit: true, mm: 0.9 }); box(s * (w + 0.05), 1.12, -HALF + 0.02, 0.1, 2.24, 0.1, { c: '#c79f4c', gl: 0.8 }); box(s * (w + 0.01), 1.1, -1.72, 0.02, 2.2, 0.26, { c: '#c79f4c', gl: 0.6 }); solids.push([...(s < 0 ? [-wide - 1, -w] : [w, wide + 1]), 0, 6, back, -HALF]); }
    quad(V(0, (2.2 + H) / 2, -HALF), V(2 * w, 0, 0), V(0, H - 2.2, 0), { m: 2 }); box(0, 2.25, -HALF + 0.02, 2 * w + 0.3, 0.1, 0.1, { c: '#c79f4c', gl: 0.8 }); box(0, 2.21, -1.72, 2 * w, 0.02, 0.26, { c: '#c79f4c', gl: 0.6 }); quad(V(0, 0.001, -1.72), V(2 * w, 0, 0), V(0, 0, -0.27), { m: 1 }); solids.push([-w, w, 2.2, 6, back, -HALF]);
    const rh = art.rects.head; box(0, 2.62, -HALF + 0.05, 2.3, 0.32, 0.1, { c: '#8c1522', skip: 'F' }); quad(V(0, 2.62, -HALF + 0.101), V(2.28, 0, 0), V(0, 0.3, 0), { r: rh, e: 1.2 }); panel(V(0, 2.62, -HALF + 0.13), V(2.28, 0, 0), V(0, 0.3, 0), [0.6, 0.5, 0.34]);
    for (const s of [-1, 1]) at(s * 1.25, 0, 0, 0, () => { post(0, -1.1); }); on('B', 0, () => bench('#8c1522'));
    for (const [s, part] of [[-1, 6], [1, 7]]) { // دفتين جلد مزررة، تنفتحن لجوّه
      const o = { part, c: '#7a0f19', gl: 0.22 }, brass = { part, c: '#d8b055', gl: 0.85 }, x = s * w / 2; box(x, 1.09, -1.7, w - 0.012, 2.17, 0.05, o); for (const f of [1, -1]) { for (let i = 0; i < 3; i++) for (let j = 0; j < 7; j++) ball(x + (i - 1) * 0.24, 0.35 + j * 0.27, -1.7 + f * 0.028, 0.016, brass, 6, 1); at(x, 1.55, -1.7 + f * 0.031, f < 0 ? Math.PI : 0, () => { geo(new THREE.CircleGeometry(0.12, 20), { part, c: '#0a0a0c', gl: 0.55 }); geo(new THREE.TorusGeometry(0.13, 0.015, 8, 24), brass); }); rod(V(s * 0.09, 0.9, -1.7 + f * 0.08), V(s * 0.09, 1.25, -1.7 + f * 0.08), 0.014, brass); } }
    extra.hinges = [[-w, -1.7], [w, -1.7]];
    // جوّه القاعة
    const zz = (back + deep) / 2, L = back - deep; quad(V(0, 0, zz), V(2 * wide, 0, 0), V(0, 0, -L), { m: 1, res: 0.2 }); quad(V(0, tall, zz), V(2 * wide, 0, 0), V(0, 0, L), { m: 3, res: 0.5 });
    const cloth = (a, b, y1, out, c) => { const d = b.clone().sub(a), l = d.length(), G = new THREE.PlaneGeometry(l, y1, Math.round(l * 13), 6), p = G.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, out + 0.07 * Math.sin(p.getX(i) * 15) + 0.02 * Math.sin(p.getX(i) * 37)); G.computeVertexNormals(); at((a.x + b.x) / 2, y1 / 2, (a.z + b.z) / 2, Math.atan2(-d.z, d.x), () => geo(G, { c })); };
    cloth(V(-wide, 0, back), V(-wide, 0, deep), tall, 0.12, '#5e0d18'); cloth(V(wide, 0, deep), V(wide, 0, back), tall, 0.12, '#5e0d18');
    for (const s of [-1, 1]) quad(V(s * (w + wide) / 2, tall / 2, back), V(-(wide - w), 0, 0), V(0, tall, 0), { c: '#4a1016', res: 0.3 }); quad(V(0, (2.2 + tall) / 2, back), V(-2 * w, 0, 0), V(0, tall - 2.2, 0), { c: '#4a1016', res: 0.3 }); quad(V(0, tall / 2, deep), V(2 * wide, 0, 0), V(0, tall, 0), { c: '#140a0c', res: 0.6 });
    const sw = 7.4, sh = 3.15, sy = 2.95; extra.screen = [0, sy, deep + 0.24, sw, sh]; box(0, sy, deep + 0.1, sw + 0.3, sh + 0.3, 0.2, { c: '#060607', res: 0.6 }); panel(V(0, sy, deep + 0.4), V(sw, 0, 0), V(0, sh, 0), [44, 46, 54]);
    box(0, 0.45, deep + 0.75, 2 * wide - 0.4, 0.9, 1.5, { c: '#2a1208', gl: 0.25, res: 0.25 }); solids.push([-wide, wide, 0, 6, deep - 0.5, deep + 1.5]); for (const s of [-1, 1]) cloth(V(s * 4.75 - 0.75, 0.9, deep + 0.5), V(s * 4.75 + 0.75, 0.9, deep + 0.5), tall, 0, '#8e0f1c'); box(0, tall - 0.35, deep + 0.6, 2 * wide, 0.7, 0.2, { c: '#8e0f1c', res: 0.3 }); for (let x = -wide; x < wide; x += 0.12) rod(V(x, tall - 0.7, deep + 0.71), V(x, tall - 0.82, deep + 0.71), 0.016, { c: '#d8b055', gl: 0.5 }, 5);
    for (const s of [-1, 1]) solids.push([s < 0 ? -wide - 1 : wide - 0.18, s < 0 ? -wide + 0.18 : wide + 1, 0, 6, deep, back]);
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
