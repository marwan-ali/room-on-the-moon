/* يرص البوسترات الحقيقية الحرة (من posters/، ينزلها fetch.py) بأطلس واحد لكل ممر. كل بوستر ٥١٢×٧٦٨. */
const W = 512, H = 768;

// ترتيب البوسترات بكل ممر: أول اثنين بمربع الانعطافة (الأول الأكبر)، وبعدهم حائط اليسار ثم اليمين
export const WALLS = [
  ['jaws', 'zabriskie', 'sting', 'star', 'mash', 'wicker', 'eraserhead', 'nashville', 'python', 'influence'],
  ['westside', 'psycho', 'lawrence', 'birds', 'tiffany', 'seven', 'mockingbird', 'spartacus', 'apartment', 'cleopatra'],
  ['singin', 'godzilla', 'vertigo', 'somelike', 'lagoon', 'roman', 'forbidden', 'rebel', 'sunset', 'fifty'],
  ['falcon', 'casablanca', 'kane', 'indemnity', 'wonderful', 'cat', 'notorious', 'dictator', 'laura', 'past'],
  ['oz', 'frankenstein', 'wind', 'kong', 'dracula', 'modern', 'city', 'bride', 'freaks', 'mummy'],
  ['phantom', 'metropolis', 'potemkin', 'gold', 'lost', 'sherlock', 'wings', 'kid', 'jazz', 'benhur'],
  ['voyage'],
];

export function posterAtlas(list, images) {     // ٤ أعمدة
  const rows = Math.ceil(list.length / 4), cv = Object.assign(document.createElement('canvas'), { width: list.length === 1 ? W : W * 4, height: H * rows });
  const g = cv.getContext('2d', { willReadFrequently: true }), rects = {};
  g.imageSmoothingQuality = 'high';
  list.forEach((name, i) => {
    const x = i % 4 * W, y = Math.floor(i / 4) * H, real = images[name], wide = real.width / real.height;
    const put = k => g.drawImage(real, x + (W - real.width * k) / 2, y + (H - real.height * k) / 2, real.width * k, real.height * k);
    const fill = Math.max(W / real.width, H / real.height);
    g.save(); g.beginPath(); g.rect(x, y, W, H); g.clip();
    if (wide > 0.6 && wide < 0.74) put(fill);   // نسبته قريبة: قص طفيف
    else { g.filter = 'blur(26px) brightness(.55)'; put(fill); g.filter = 'none'; put(Math.min(W / real.width, H / real.height)); }
    g.restore();
    rects[name] = [x, y, W, H];
  });
  return { cv, rects };
}
