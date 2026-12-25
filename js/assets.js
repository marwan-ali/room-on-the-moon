/* تحميل الملفات من مجلد assets، مهما چان مكان الصفحة */
export async function fetchAsset(name) {
  const response = await fetch(new URL(`../assets/${name}`, import.meta.url));
  if (!response.ok) throw new Error(`${name}: ${response.status}`);
  if (name.endsWith('.json')) return response.json();
  return createImageBitmap(await response.blob());
}
// الفيديو ينزل كامل ويشتغل من الذاكرة: sw.js يرجع الملف كله، والمشغل يطلب قطعاً
export async function fetchFilm(name) {
  const response = await fetch(new URL(`../assets/${name}`, import.meta.url));
  if (!response.ok) throw new Error(`${name}: ${response.status}`);
  return response.blob();
}
export async function fetchSound(name) {
  const response = await fetch(new URL(`../assets/${name}`, import.meta.url));
  if (!response.ok) throw new Error(`${name}: ${response.status}`);
  return response.arrayBuffer();
}
