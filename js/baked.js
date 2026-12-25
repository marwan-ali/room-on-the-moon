/* أدوات الأماكن المخبوزة: المحطة والمدرسة تتحمل وتنرسم وتتوصل ببعضها بيهن */
export const progress = {                       // المتصفح يگدر يمنع الحفظ، واللعبة تشتغل بدونه
  get at() { try { return localStorage.getItem('room-on-the-moon.stage'); } catch { return null; } },
  set at(stage) { try { stage ? localStorage.setItem('room-on-the-moon.stage', stage) : localStorage.removeItem('room-on-the-moon.stage'); } catch { /* بلا حفظ */ } },
};
export function picture(THREE, image, repeat) { // repeat: صح = خامة تتكرر، خطأ = أطلس، null = صورة ضوء
  const map = new THREE.Texture(image);
  Object.assign(map, { flipY: false, anisotropy: 4, needsUpdate: true });
  if (repeat) map.wrapS = map.wrapT = THREE.RepeatWrapping;
  if (repeat !== null) map.colorSpace = THREE.SRGBColorSpace;
  else map.generateMipmaps = false, map.minFilter = THREE.LinearFilter;
  return map;
}
export function unpack(THREE, { vertices: n, groups, unit, light, base64 }) {
  const bin = Uint8Array.from(atob(base64), c => c.charCodeAt(0)).buffer, whole = new THREE.BufferGeometry();
  whole.setAttribute('position', new THREE.BufferAttribute(new Int16Array(bin, 0, n * 4), 4));
  whole.setAttribute('facing', new THREE.BufferAttribute(new Int8Array(bin, n * 8, n * 4), 4, true));
  whole.setAttribute('paint', new THREE.BufferAttribute(new Uint8Array(bin, n * 12, n * 4), 4, true));
  whole.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(bin, n * 16, n * 2), 2));
  if (light) whole.setAttribute('spot', new THREE.BufferAttribute(new Uint16Array(bin, n * 24, n * 2), 2, true));
  whole.setIndex(new THREE.BufferAttribute(new Uint32Array(bin, n * (light ? 28 : 24)), 1));
  let start = 0;
  groups.forEach((size, k) => { if (size) whole.addGroup(start, size, k); start += size; });
  return { whole, unit };
}
/* باب بين مكانين: نرسم البعيد داخل مستطيل الفتحة بس، ثم قناع عمق، وبعدها القريب ينرسم فوقه بلا مسح */
export function createPortal(THREE, { renderer, camera }) {
  const veil = new THREE.Scene(), mask = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.BackSide }));
  const corner = new THREE.Vector3(), size = new THREE.Vector2();
  let painted = false;
  veil.add(mask);
  function rect(box) {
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
  return {
    paint(box, far) {
      camera.updateMatrixWorld();
      const at = rect(box);
      painted = !!at;
      if (!at) return;
      const target = renderer.getRenderTarget();
      if (target) size.set(target.width, target.height); else renderer.getSize(size);
      const cut = [Math.floor(at[0] * size.x) - 1, Math.floor(at[1] * size.y) - 1, Math.ceil(at[2] * size.x) + 3, Math.ceil(at[3] * size.y) + 3];
      const scissor = on => { if (target) { target.scissor.set(...(on ? cut : [0, 0, size.x, size.y])); target.scissorTest = on; renderer.setRenderTarget(target); } else { renderer.setScissor(...(on ? cut : [0, 0, size.x, size.y])); renderer.setScissorTest(on); } };
      scissor(true); far(); scissor(false);
      renderer.clearDepth();
      box.getCenter(mask.position); box.getSize(mask.scale);
      const clear = renderer.autoClear;
      renderer.autoClear = false;               // وإلا القناع يمسح المكان البعيد الي رسمناه توّنا
      renderer.render(veil, camera);
      renderer.autoClear = clear;
    },
    over(scene) {                               // القريب فوق البعيد
      const back = scene.background, clear = renderer.autoClear;
      if (!painted) renderer.clear();           // الفتحة برّه الشاشة
      scene.background = null; renderer.autoClear = false;
      renderer.render(scene, camera);
      scene.background = back; renderer.autoClear = clear;
    },
    dispose() { mask.geometry.dispose(); mask.material.dispose(); },
  };
}
