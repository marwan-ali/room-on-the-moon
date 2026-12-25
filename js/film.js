/* ---------- شريط الصورة ----------
   كل عقد تصوره كاميرا زمنه: نرسم المشهد على لوحة، وبعدها نمررها بهالمؤثر.
   ٢٠١٠ و٢٠٠٠ بلا تمريرة (الصورة العادية هي كاميرا ٢٠٠٨)، إلا لحظة القطع. */
export const LOOKS = [
  { year: 2018, scale: 1 },                    // رقمي نظيف
  { year: 2008, scale: 1 },                    // ميني دي في: نفس كاميرا القصة
  { year: 1998, scale: 0.8, tape: 0.45, noise: 0.05, bleed: 0.004 },             // هاي ٨
  { year: 1988, scale: 0.7, tape: 1, noise: 0.085, bleed: 0.0075, vignette: 0.25 }, // في إتش إس
  { year: 1978, scale: 0.85, film: 1, fps: 18, noise: 0.13, warm: 1, vignette: 0.95 }, // سوبر ٨
  { year: 1968, scale: 0.95, film: 0.6, fps: 24, noise: 0.075, warm: 0.42, vignette: 0.6 }, // ١٦ ملم
];
const CUT = 0.5;                               // ثواني القطع بين عقدين

export function createFilm(THREE, renderer, calm) {
  const target = new THREE.WebGLRenderTarget(4, 4, { samples: 4, generateMipmaps: false });
  const size = new THREE.Vector2(), uniforms = { shot: { value: target.texture }, grid: { value: new THREE.Vector2() }, time: { value: 0 }, cut: { value: 0 } };
  for (const name of ['tape', 'noise', 'bleed', 'vignette', 'film', 'warm']) uniforms[name] = { value: 0 };
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `
      uniform sampler2D shot; uniform vec2 grid; uniform float time, cut, tape, noise, bleed, vignette, film, warm; varying vec2 vUv;
      float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float luma(vec3 c) { return dot(c, vec3(.299, .587, .114)); }
      void main() {
        vec2 uv = vUv; float frame = floor(time * 60.), row = floor(uv.y * 240.);
        // فيلم: الشباك يرجف شوية ويا كل صورة. شريط: السطور تتمايل، وشريط تشويش يصعد
        uv += film * .0011 * (vec2(hash(vec2(frame, 1.)), hash(vec2(frame, 7.))) - .5);
        float band = 1. - smoothstep(0., .035, abs(uv.y - fract(time * .055) * 1.5 + .2)), foot = (1. - smoothstep(.0, .022, uv.y)) * tape;
        uv.x += tape * (.0009 * sin(row * .11 + time * 4.) + .0011 * (hash(vec2(row, frame)) - .5)) + tape * tape * band * .012 * (hash(vec2(row, frame + 3.)) - .3) + foot * .05 * (hash(vec2(row, frame)) - .2);
        float slip = cut * (1. - step(.5, film));
        uv.x += slip * .16 * (hash(vec2(floor(uv.y * 24.), frame)) - .5); uv.y = fract(uv.y + slip * slip * .35);
        uv.y = fract(uv.y + step(.5, film) * cut * cut * .5);
        vec3 c = texture2D(shot, uv).rgb;
        if (bleed > 0.) {                      // اللون يتأخر وراء الضوء، والأحمر أكثر شي
          vec3 soft = vec3(0.); for (int i = 0; i < 5; i++) soft += texture2D(shot, uv - vec2((float(i) - 1.) * bleed, 0.)).rgb * .2;
          float y = luma(c), edge = y - luma(texture2D(shot, uv + vec2(bleed * .5, 0.)).rgb);
          c = y + (soft - luma(soft)) * 1.12 + edge * .35 * tape;
          c = c * .93 + .035 * tape;
          c *= 1. - .05 * tape * step(.5, fract(gl_FragCoord.y * .25));
        }
        float g = hash(gl_FragCoord.xy * .5 + vec2(frame * 13.7, frame * 7.1)) - .5, y = luma(c);
        c += g * noise * (1. - .6 * y) * (tape > 0. ? vec3(1., .8, 1.25) : vec3(1.));
        c += tape * tape * (band * .16 + foot * .5) * step(.74, hash(vec2(floor(uv.x * 90.), row + frame)));
        if (film > 0.) {
          c = mix(c, vec3(c.r * 1.07 + .035, c.g * .99 + .014, c.b * .80 + .018), warm);
          c = mix(c, c * c * (3. - 2. * c), .35);
          c *= 1. + film * .05 * (hash(vec2(frame, 3.)) - .5);
          float x = hash(vec2(floor(frame / 9.), 5.)), line = 1. - smoothstep(.0004, .0013, abs(vUv.x - x - .003 * sin(vUv.y * 6.)));
          c += line * .13 * step(.45, hash(vec2(floor(frame / 9.), 9.)));
          vec2 at = vec2(hash(vec2(frame, 11.)), hash(vec2(frame, 12.))), d = (vUv - at) * vec2(grid.x / grid.y, 1.);
          c -= step(.6, hash(vec2(frame, 13.))) * (1. - smoothstep(.002, .006, length(d * vec2(1., .5 + hash(vec2(frame, 14.)))))) * .5;
          float leak = smoothstep(.55, 1.25, vUv.x + .25 * sin(vUv.y * 2.5 + time * .5)) * (.5 + .5 * sin(time * .7));
          c += warm * warm * leak * vec3(.26, .10, .02);
        }
        vec2 q = abs(vUv - .5) * 2.; c *= 1. - vignette * .55 * smoothstep(.55, 1.5, length(q * vec2(.95, .9)));
        if (film > 0.) { vec2 r = max(q - (1. - vec2(.10 * grid.y / grid.x, .10)), 0.) / vec2(.10 * grid.y / grid.x, .10); c *= mix(1., 1. - smoothstep(.93, 1.02, length(r)), film); } // زوايا شباك الفيلم مدورة
        c = mix(c, vec3(1., .93, .78), step(.5, film) * smoothstep(.45, 1., cut));
        c += slip * .5 * step(.8, hash(vec2(floor(vUv.x * 60.), row + frame)));
        gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
      }`,
  }));
  quad.frustumCulled = false;
  const scene = new THREE.Scene(), camera = new THREE.Camera();
  scene.add(quad);
  let look = LOOKS[0], cut = 0;
  const alive = () => !!(look.tape || look.film);
  return {
    get active() { return alive() || cut > 0; },
    get moving() { return cut > 0 ? 'view' : alive() && !calm ? 'ambient' : false; },
    set(index, sudden) {                       // index: رقم العقد، أو null برّه السينما
      look = LOOKS[Math.min(index ?? 0, 5)];
      cut = sudden && !calm ? 1 : 0;
      for (const name of ['tape', 'noise', 'bleed', 'vignette', 'film', 'warm']) uniforms[name].value = look[name] ?? 0;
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
