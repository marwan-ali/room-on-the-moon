import { LAYERS } from './layers.js';
import { createWorld } from './world.js';
import { buildButtons, openStart } from './ui.js';
import { progress } from './layers/station.js';

const msg = document.getElementById('msg');
try {
  const THREE = await import('three');
  const { OrbitControls } = await import('three/addons/controls/OrbitControls.js');
  const world = createWorld(THREE, OrbitControls);
  const resumed = progress.at === 'station', layers = LAYERS.filter(layer => !resumed || !layer.chapter); // مرحلة محفوظة: ما نحمل الي قبلها
  for (const layer of layers) {
    const load = resumed && layer.resume || layer.load;
    if (load) layer.assets = await load((done, all) => { msg.textContent = `جاري تجهيز ${layer.label}… ${done} من ${all}`; });
  }
  layers.forEach(world.register);
  if (new URLSearchParams(location.search).has('dev')) buildButtons(world, layers); // أزرار الطبقات للتجربة: الرابط وبآخره ?dev
  world.start();
  window.world = world;                        // للتجربة من الكونسول
  msg.hidden = true;
  openStart(resumed && (() => { progress.at = null; location.reload(); }));
} catch (error) {
  console.error(error);
  msg.textContent = 'ما اشتغل المشهد. تأكد من الإنترنت وحدّث الصفحة.';
}
