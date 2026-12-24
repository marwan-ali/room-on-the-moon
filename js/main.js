import { LAYERS } from './layers.js';
import { createWorld } from './world.js';
import { buildButtons } from './ui.js';

const msg = document.getElementById('msg');
try {
  const THREE = await import('three');
  const { OrbitControls } = await import('three/addons/controls/OrbitControls.js');
  const world = createWorld(THREE, OrbitControls);
  for (const layer of LAYERS) if (layer.load) {
    layer.assets = await layer.load((done, all) => { msg.textContent = `جاري تجهيز ${layer.label}… ${done} من ${all}`; });
  }
  LAYERS.forEach(world.register);
  buildButtons(world, LAYERS);
  world.start();
  window.world = world;                        // للتجربة من الكونسول
  msg.hidden = true;
} catch (error) {
  console.error(error);
  msg.textContent = 'ما اشتغل المشهد. تأكد من الإنترنت وحدّث الصفحة.';
}
