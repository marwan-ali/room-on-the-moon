/* ---------- شريط الصورة ----------
   كل عقد تصوره كاميرا زمنه: نرسم المشهد على لوحة، وبعدها نمررها بهالمؤثر. برّه السينما بلا تمريرة. */
export const LOOKS = [
  { year: 1978, scale: 0.85, film: 1, fps: 18, noise: 0.13, warm: 1, vignette: 0.95 },         // سوبر ٨
  { year: 1968, scale: 0.95, film: 0.6, fps: 24, noise: 0.075, warm: 0.42, vignette: 0.6 },    // ١٦ ملم
  { year: 1955, scale: 0.95, film: 0.3, fps: 24, noise: 0.04, warm: 0.12, vignette: 0.4, sat: 0.5 }, // تكنيكولور مشبع
  { year: 1945, scale: 0.9, film: 0.55, fps: 24, noise: 0.085, vignette: 1, mono: 1, hard: 0.6 },   // نوار: أبيض وأسود، وتباين
  { year: 1935, scale: 0.9, film: 0.6, fps: 24, noise: 0.075, vignette: 0.75, strip: 0.42, warm: 0.25 },   // تكنيكولور أول أيامه: شريطين بس، أحمر وأخضر
  { year: 1925, scale: 0.85, film: 1, fps: 16, noise: 0.12, vignette: 1.35, mono: 1, sepia: 1, flicker: 1 }, // صامت
  { year: 1902, scale: 0.9, film: 0.6, fps: 16, noise: 0.08, vignette: 0.9, warm: 0.3, mono: 0.45, flicker: 0.5 }, // القاعة: ألوان باهتة كأنها ملونة باليد
];
const KNOBS = ['noise', 'vignette', 'film', 'warm', 'sat', 'mono', 'hard', 'strip', 'sepia', 'flicker'], PLAIN = { scale: 1 };
const CUT = 0.5;                               // ثواني القطع بين عقدين

export function createFilm(THREE, renderer, calm) {
  const target = new THREE.WebGLRenderTarget(4, 4, { samples: 4, generateMipmaps: false });
  const size = new THREE.Vector2(), uniforms = { shot: { value: target.texture }, grid: { value: new THREE.Vector2() }, time: { value: 0 }, cut: { value: 0 } };
  for (const name of KNOBS) uniforms[name] = { value: 0 };
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `
      uniform sampler2D shot; uniform vec2 grid; uniform float time, cut, ${KNOBS.join(', ')}; varying vec2 vUv;
      float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float luma(vec3 c) { return dot(c, vec3(.299, .587, .114)); }
      void main() {
        vec2 uv = vUv; float frame = floor(time * 60.);
        uv += film * .0011 * (vec2(hash(vec2(frame, 1.)), hash(vec2(frame, 7.))) - .5); // الشباك يرجف شوية ويا كل صورة
        uv.y = fract(uv.y + cut * cut * .5);
        vec3 c = texture2D(shot, uv).rgb;
        c = mix(vec3(luma(c)), c, 1. + sat);
        c = mix(c, vec3(c.r * 1.06 + .01, mix(c.g, c.b, .42), mix(c.g, c.b, .30) * .92 + .025), strip); // ما اكو طبقة زرقاء: السماء تصير فيروزية والذهب وردي
        c = mix(c, vec3(dot(c, vec3(.38, .52, .10))), mono);
        c = mix(c, smoothstep(vec3(.02), vec3(.92), c), hard);
        c = mix(c, vec3(1.06, .88, .64) * c + vec3(.055, .035, .015), sepia);
        float g = hash(gl_FragCoord.xy * .5 + vec2(frame * 13.7, frame * 7.1)) - .5, y = luma(c);
        c += g * noise * (1. - .6 * y);
        if (film > 0.) {
          c = mix(c, vec3(c.r * 1.07 + .035, c.g * .99 + .014, c.b * .80 + .018), warm);
          c = mix(c, c * c * (3. - 2. * c), .35);
          c *= 1. + (film * .05 + flicker * .09) * (hash(vec2(frame, 3.)) - .5);
          float x = hash(vec2(floor(frame / 9.), 5.)), line = 1. - smoothstep(.0004, .0013, abs(vUv.x - x - .003 * sin(vUv.y * 6.)));
          c += line * .13 * step(.45, hash(vec2(floor(frame / 9.), 9.)));
          vec2 at = vec2(hash(vec2(frame, 11.)), hash(vec2(frame, 12.))), d = (vUv - at) * vec2(grid.x / grid.y, 1.);
          c -= step(.6, hash(vec2(frame, 13.))) * (1. - smoothstep(.002, .006, length(d * vec2(1., .5 + hash(vec2(frame, 14.)))))) * .5;
          float leak = smoothstep(.55, 1.25, vUv.x + .25 * sin(vUv.y * 2.5 + time * .5)) * (.5 + .5 * sin(time * .7));
          c += warm * warm * leak * vec3(.26, .10, .02);
        }
        vec2 q = abs(vUv - .5) * 2.; c *= 1. - vignette * .55 * smoothstep(.55, 1.5, length(q * vec2(.95, .9)));
        if (film > 0.) { vec2 r = max(q - (1. - vec2(.10 * grid.y / grid.x, .10)), 0.) / vec2(.10 * grid.y / grid.x, .10); c *= mix(1., 1. - smoothstep(.93, 1.02, length(r)), film); } // زوايا شباك الفيلم مدورة
        c = mix(c, vec3(1., .93, .78), smoothstep(.45, 1., cut)); // قطع بين عقدين: الفيلم يحترگ ثانية
        gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
      }`,
  }));
  quad.frustumCulled = false;
  const scene = new THREE.Scene(), camera = new THREE.Camera();
  scene.add(quad);
  let look = PLAIN, cut = 0;
  const alive = () => !!look.film;
  return {
    get active() { return alive() || cut > 0; },
    get moving() { return cut > 0 ? 'view' : alive() && !calm ? 'ambient' : false; },
    set(index, sudden) {                       // index: رقم العقد، أو null برّه السينما
      look = LOOKS[index] ?? PLAIN;
      cut = sudden && !calm ? 1 : 0;
      for (const name of KNOBS) uniforms[name].value = look[name] ?? 0;
    },
    update(dt, time) {
      cut = Math.max(0, cut - dt / CUT);
      uniforms.cut.value = cut;
      if (!calm) uniforms.time.value = Math.floor(time * (look.fps ?? 25)) / (look.fps ?? 25);
    },
    open() {
      renderer.getDrawingBufferSize(size).multiplyScalar(look.scale).round();
      if (target.width !== size.x || target.height !== size.y) target.setSize(size.x, size.y);
      uniforms.grid.value.copy(size);
      renderer.setRenderTarget(target);
    },
    close() {
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
    },
    dispose() { target.dispose(); quad.geometry.dispose(); quad.material.dispose(); },
  };
}
