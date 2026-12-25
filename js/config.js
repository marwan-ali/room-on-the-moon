/* ============================================================
   الإعدادات — كل الأرقام هنا. الوحدة = متر واحد.
   ============================================================ */
export const CONFIG = {
  color: 0xffffff,
  ground: { area: 250 },                       // م² — مربعة، طول ضلعها جذر المساحة ≈ ١٥٫٨ م
  human: {
    height: 0.5,                               // متر. كل شيء بشري (الباب والغرفة والخطوة) يتصغر وياه
    walk: 3, run: 5.5, jump: 0.6, // بمقاييس إنسان طبيعي، وتتصغر تلقائياً مع طوله
    lookSpeed: 0.005,
    spawn: [0.9, 2.2],                         // x, z — والنظر يبدأ باتجاه الباب
  },
  sun:    { intensity: 1.7, position: [-3, 4, 1.2] },
  sky:    { intensity: 1.5 },
  camera: { fov: 35, direction: [1, 0.75, 1.35] },
};

// البيئات: كل عالم إله سماء وشمس وجاذبية (م/ث²)
CONFIG.worlds = {
  white: {
    gravity: 9.8, background: 0xffffff,
    sun: CONFIG.sun, sky: { top: 0xffffff, bottom: 0xffffff, intensity: CONFIG.sky.intensity },
  },
  moon: {
    gravity: 1.62, background: 0x000000,
    // الاتجاه مخبوز داخل الصور: إذا غيرته لازم الصور تنخبز من جديد
    sun: { intensity: 3.4, position: [-3, 1.7, 2.2] },
    sky: { top: 0x05070c, bottom: 0x8a8680, intensity: 0.35 },
  },
};
CONFIG.handcam = {
  shake: 1,                                    // ٠ = ثابتة تماماً، ١ = يد طبيعية، ٢ = ركض وخوف
  stiffness: 13, damping: 0.72,                // ثقل الكاميرا باليد: كم تتأخر عن حركتك وتتجاوزها
  zoom: [1, 3, 10],                            // درجات زر الزوم
};
CONFIG.door = {
  swing: 1.1,                                  // ثواني الفتح
  width: 0.8128, height: 2.032, depth: 0.115,  // باب غرفة أمريكي قياسي ٣٢×٨٠ إنش، بمقياس إنسان طبيعي
  sill: 0.004,
};
CONFIG.elevator = {
  floors: 12, floorHeight: 3.4,                // كم طابق ينزل، وارتفاع الطابق بمتر بشري
  speed: 1.05, acceleration: 0.45,             // م/ث، مثل مصعد عمارة قديم: النزلة حوالي ٤٢ ثانية
  closet: 1.3, doors: 2.0,                     // ثواني فتح الخزانة، وثواني باب المصعد
  music: 0.5,                                  // علو الموسيقى من ٠ إلى ١
};
CONFIG.cinema = {
  sound: 0.55,                                 // علو صوت الممرات والقاعة من ٠ إلى ١
};
CONFIG.station = {
  sound: 0.6,                                  // علو صوت المحطة والقطار من ٠ إلى ١
};
CONFIG.school = {
  sound: 0.6,                                  // علو صوت المدرسة والضحكات من ٠ إلى ١
};
CONFIG.moon = {
  soilTile: 1.3,                               // كل كم متر يتكرر نسيج التربة
  pebbles: 110,
  boulders: [[2.9, -1.6, 0.26], [-2.7, 2.4, 0.2], [0.6, -4.2, 0.34], [6.2, 1.8, 0.3]], // x, z, نصف القطر
  earth: { direction: [-0.36, 0.51, -0.93], degrees: 5 }, // الحقيقي حوالي ١٫٩ درجة، مكبرة للجمال
};

// الأداء: الدقة تنزل تلقائياً إذا الجهاز تعب، والظل ينحسب فقط إذا تحرك جسم
CONFIG.quality = { maxPixelRatio: 2, minPixelRatio: 1, slowFrame: 0.024, fastFrame: 0.0175, stillAfter: 0.3, shadowMap: 2048 };
