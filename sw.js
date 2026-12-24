/* يخلي كل زيارة تجيب آخر نسخة من كل ملف. بدونه يضل المتصفح على ملفات قديمة بعد كل نشر، لأن گيت‌هاب يحفظها ١٠ دقائق.
   نسأل السيرفر عن بصمة كل ملف: إذا ما تغيرت يجاوب ٣٠٤ ونستعمل المحفوظ، فالباقة ما تنحرق. وإذا انقطع النت يكفينا المحفوظ. */
const FILES = 'files';
addEventListener('install', () => skipWaiting());
addEventListener('activate', e => e.waitUntil(clients.claim()));
addEventListener('fetch', e => {
  const { request } = e, url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(latest(e, url.origin + url.pathname));
});
async function latest(e, url) {
  const files = await caches.open(FILES).catch(() => null);
  const saved = await files?.match(url);
  const tag = saved?.headers.get('etag');
  try {
    const answer = await fetch(url, tag ? { headers: { 'If-None-Match': tag }, cache: 'no-store' } : { cache: 'no-cache' });
    if (answer.status === 304) return saved;
    if (answer.ok && !answer.redirected && files) e.waitUntil(files.put(url, answer.clone()).catch(() => {}));
    return answer;
  } catch (error) {
    if (saved) return saved;
    throw error;
  }
}
