import { buildWhite } from './layers/white.js';
import { loadMoon, buildMoon } from './layers/moon.js';
import { buildDoor } from './layers/door.js';
import { buildElevator } from './layers/elevator.js';
import { buildCinema } from './layers/cinema.js';
import { buildStation, loadStation } from './layers/station.js';
import { buildSchool, loadSchool } from './layers/school.js';
import { buildHandcam } from './layers/handcam.js';
import { buildPlayer } from './layers/player.js';

/* ============================================================
   الطبقات — كل فكرة طبقة مستقلة.
   لإضافة فكرة جديدة: ملف جديد داخل js/layers، وعنصر واحد بهذه القائمة:
     {
       id: 'ball', label: 'الكرة',
       enabled: true,                 // اختياري، الأصل: شغالة
       build({ THREE, group, material, CONFIG, world }) {
         ...أضف المجسمات إلى group
         return {                      // كله اختياري
           solids: [mesh],             // أجسام صلبة يصطدم بها اللاعب
           update(dt, time) {},        // كل إطار؛ أرجع false إذا ما تغير شي، أو 'view' إذا تغير النظر فقط، أو 'ambient' لحركة خلفية بسيطة
           floor(x, z) {},             // ارتفاع أرض غير مستوية
           enclosure() {},             // إذا اللاعب بداخلها: { boxes, floor, gravity } وتلغي الخارج
           render(renderer) {},        // رسم خاص بدل الرسم العادي (مثل البوابات)
           rig(state) {},              // يحرك عين اللاعب (مثل كاميرا اليد)، ويرجع إزاحات
           tap(ray) {},                // لمسة على العالم: أرجع true إذا الشعاع دگ شي يخصك
           focus(sharp) {},            // تغيّر حالة الصورة: وقف اللاعب (true) أو تحرك (false)
           bounds: 7.9,                // حد المشي: نصف ضلع المربع
           resize() {}, dispose() {},
         };
       },
       // slot: 'world'                // طبقات نفس الخانة: وحدة بس تشتغل بكل مرة
       // load: async () => ملفات      // تنتظر التحميل، وتوصل إلى build باسم assets
       // chapter: 1                   // آخر مرحلة تشتغل بيها. resume بدل load إذا اللعبة رجعت لمرحلة محفوظة
     }
   الطبقات تتشارك عن طريق world.shared:
     room            // الغرفة. طبقة تضيف إلى room.annexes ملحقاً وراء الخزانة:
                     // { holds(x,z), claims(x,z), boxes(), prepare(visible, eye) } وكله بمقياس الغرفة
     tremor, heave   // رجفة المكان ودفعته، وكاميرا اليد تحس بيها
     cinema          // قاع المصعد: { ready, failed, want, dip, holds(x,z), look }. المصعد يطلبه ويطلعه
     film            // مؤثر الصورة: { active, open(), close() }. طبقة الباب ترسم من خلاله
     gate            // باب بين مكانين: { paint() } ترسم المكان الثاني وقناعه. طبقة الباب تناديها قبل الغرفة
     spawn           // مكان بداية ثاني للاعب: { x, z, yaw }
     station         // المحطة، ومنها exit: باب آخر الدرج، تاخذه المدرسة
     school          // المدرسة، للفحص
     age             // عقد المكان الحالي { index, year }، وحبيبات الصورة تتغير وياه. null = زمن القصة
   التشغيل والإطفاء وتنظيف الذاكرة تصير تلقائياً، وأزرار الطبقات تطلع إذا الرابط بآخره ?dev.
   ============================================================ */
export const LAYERS = [                       // الأماكن الجديدة أول: لما اللاعب بيها، هي الي ترسم وتحدد المكان
  {
    id: 'school', label: 'المدرسة',            // إطفاؤها يخلي باب آخر الدرج مقفول
    resume: loadSchool,
    build: buildSchool,
  },
  {
    id: 'station', chapter: 2, label: 'المحطة',
    resume: loadStation,
    build: buildStation,
  },
  {
    id: 'ground', chapter: 1, label: 'الأبيض', slot: 'world', enabled: false,
    build: buildWhite,
  },
  {
    id: 'moon', chapter: 1, label: 'القمر', slot: 'world',
    load: loadMoon,
    build: buildMoon,
  },
  {
    id: 'door', chapter: 1, label: 'الباب',
    build: buildDoor,
  },
  {
    id: 'elevator', chapter: 1, label: 'المصعد',             // وراء باب الخزانة. إطفاؤه يرجعها خزانة مسدودة
    build: buildElevator,
  },
  {
    id: 'cinema', chapter: 1, label: 'السينما',            // قاع المصعد. إطفاؤها يرجع القاع جدار خرسانة
    build: buildCinema,
  },
  {
    id: 'handcam', label: 'الكاميرا',           // إطفاؤها يرجع نظراً ثابتاً بلا اهتزاز
    build: buildHandcam,
  },
  {
    id: 'player', label: 'اللاعب',              // إطفاؤه يرجع كاميرا الدوران من فوق
    build: buildPlayer,
  },
];
