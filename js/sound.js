/* ---------- أصوات المصعد ----------
   الموسيقى ملف، والباقي (الجرس، المحرك، الأبواب) يتولد بالمتصفح. المتصفحات تمنع الصوت قبل أول لمسة، فـunlock لازم تنادى من زر. */
import { fetchSound } from './assets.js';

const LOOP = { start: 0.25, length: 16 * 4 * 60 / 116 }; // نفس LEAD و BPM داخل tools/elevator/music.py

export function createElevatorSound(volume) {
  let ctx, master, noise, motor, music, track, wantMusic = false, disposed = false;
  const hush = () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); };
  document.addEventListener('visibilitychange', hush);

  function unlock() {
    if (disposed) return;
    if (ctx) { ctx.resume(); return; }
    const Context = window.AudioContext ?? window.webkitAudioContext;
    if (!Context) return;
    ctx = new Context();
    ctx.resume();
    master = ctx.createGain();
    master.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    // محرك: همهمة ٦٠ هرتز وحفيف هواء البئر
    motor = ctx.createGain();
    motor.gain.value = 0;
    motor.connect(master);
    for (const [f, g] of [[60, 0.5], [120, 0.3], [181, 0.1]]) {
      const osc = ctx.createOscillator(), level = ctx.createGain();
      osc.frequency.value = f;
      level.gain.value = g;
      osc.connect(level).connect(motor);
      osc.start();
    }
    hiss(motor, 260, 0.6, 1.4).start();

    // سماعة سقف صغيرة: بلا عمق وبلا لمعة
    music = ctx.createGain();
    music.gain.value = 0;
    const low = Object.assign(ctx.createBiquadFilter(), { type: 'highpass' }), high = Object.assign(ctx.createBiquadFilter(), { type: 'lowpass' });
    low.frequency.value = 170;
    high.frequency.value = 5200;
    music.connect(low).connect(high).connect(master);
    fetchSound('elevator-music.mp3').then(bytes => ctx.decodeAudioData(bytes)).then(buffer => {
      if (disposed) return;
      track = buffer;
      if (wantMusic) play();
    }).catch(error => console.warn('موسيقى المصعد ما تحملت', error));
  }
  function hiss(target, frequency, q, gain) {
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), level = ctx.createGain();
    source.buffer = noise;
    source.loop = true;
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    filter.Q.value = q;
    level.gain.value = gain;
    source.connect(filter).connect(level).connect(target);
    return source;
  }
  let source = null;
  function play() {
    if (source || !track) return;
    source = ctx.createBufferSource();
    Object.assign(source, { buffer: track, loop: true, loopStart: LOOP.start, loopEnd: LOOP.start + LOOP.length });
    source.connect(music);
    source.start(0, LOOP.start);
  }
  function setMusic(on) {
    if (on === wantMusic || !ctx) return;
    wantMusic = on;
    if (on) play();
    music.gain.cancelScheduledValues(ctx.currentTime);
    music.gain.setTargetAtTime(on ? volume : 0, ctx.currentTime, on ? 0.5 : 0.35);
    const ending = source;
    if (!on && ending) {                       // المرة الجاية تبدي من أول اللحن
      source = null;
      ending.stop(ctx.currentTime + 2);
    }
  }
  function ding() {
    if (!ctx) return;
    const now = ctx.currentTime;
    for (const [f, g, decay] of [[1319, 0.16, 1.3], [2637, 0.05, 0.7], [3960, 0.025, 0.35]]) {
      const osc = ctx.createOscillator(), level = ctx.createGain();
      osc.frequency.value = f;
      level.gain.setValueAtTime(0, now);
      level.gain.linearRampToValueAtTime(g, now + 0.004);
      level.gain.exponentialRampToValueAtTime(1e-4, now + decay);
      osc.connect(level).connect(master);
      osc.start(now);
      osc.stop(now + decay);
    }
  }
  function slide(seconds, frequency = 420, loud = 0.09) { // باب يمشي على سكة، وبآخره دگة
    if (!ctx) return;
    const now = ctx.currentTime, level = ctx.createGain(), thud = ctx.createOscillator(), hit = ctx.createGain();
    level.gain.setValueAtTime(0, now);
    level.gain.linearRampToValueAtTime(loud, now + 0.15);
    level.gain.setValueAtTime(loud, now + seconds * 0.8);
    level.gain.linearRampToValueAtTime(0, now + seconds);
    level.connect(master);
    const rub = hiss(level, frequency, 0.8, 1);
    rub.start(now);
    rub.stop(now + seconds);
    thud.frequency.setValueAtTime(95, now + seconds);
    thud.frequency.exponentialRampToValueAtTime(45, now + seconds + 0.1);
    hit.gain.setValueAtTime(0, now);
    hit.gain.setValueAtTime(loud * 2, now + seconds);
    hit.gain.exponentialRampToValueAtTime(1e-4, now + seconds + 0.16);
    thud.connect(hit).connect(master);
    thud.start(now + seconds);
    thud.stop(now + seconds + 0.18);
  }
  return {
    unlock, ding, slide, music: setMusic,
    motor(level) { if (ctx) motor.gain.setTargetAtTime(level * 0.1, ctx.currentTime, 0.12); },
    get state() { return { context: ctx?.state, loaded: !!track, playing: !!source, gain: music?.gain.value }; },
    dispose() {
      disposed = true;
      document.removeEventListener('visibilitychange', hush);
      ctx?.close();
    },
  };
}

/* ---------- أصوات السينما ----------
   كلها تتولد: فيلم مكتوم وراء أبواب القاعات، وهمهمة كل عقد (تكييف، نيون، شريط، بكرة). */
const AIR = [                                  // هواء، نيون، خشخشة، بكرة (٠ إلى ١)
  [0.4, 0, 0.2, 0.35], [0.35, 0, 0.1, 0.6], [0.3, 0.7, 0, 0.45], [0.25, 0.12, 0.15, 0.5], [0.2, 0, 0.1, 0.6], [0.1, 0, 0.3, 0.85], [0.12, 0, 0.2, 1],
];
/* آلات تعزف وحدها: جوك بوكس الخمسينات، وبيانو الأفلام الصامتة بممر العشرينات وبالقاعة. ألحان من عندنا.
   كل نغمة: [الضربة، رقم ميدي، الطول، القوة]، والبار ينعاد ويا تبدل الوتر */
const SPOT = [-1.35, -8];                      // مكان الجوك بوكس والبيانو بممرهم (mid(2) داخل halls.js)
const TUNES = {
  2: { beat: 60 / 84, chords: [[48, 'M'], [45, 'm'], [53, 'M'], [55, 'M']], wave: 'triangle',
    bar: (root, third, n) => [...[0, 1, 2, 3].map(b => [b, root, 0.9, 0.5]), ...Array.from({ length: 12 }, (_, i) => [i / 3, root + 12 + [0, third, 7][i % 3], 0.25, 0.22]), ...[[0, 24 + 7], [1.5, 24 + third], [2, 24 + 7], [3, 24 + (n % 2 ? 12 : 9)]].map(([b, k]) => [b, root + k, 0.9, 0.3])] },
  5: { beat: 60 / 132, chords: [[45, 'm'], [45, 'm'], [50, 'm'], [45, 'm'], [40, 'M'], [45, 'm'], [40, 'M'], [45, 'm']], wave: 'triangle',
    bar: (root, third, n) => [[0, root - 12, 0.5, 0.5], [2, root - 5, 0.5, 0.45], ...[1, 3].flatMap(b => [0, third, 7].map(k => [b, root + 12 + k, 0.3, 0.2])),
      ...[[[0, 7], [0.5, 8], [1, 7], [1.5, third], [2, 0], [3, 7]], [[0, 12], [0.75, 11], [1, 12], [2, 7], [2.5, third], [3, 0]]][n % 2].map(([b, k]) => [b, root + 24 + k, 0.45, 0.34])] },
};
TUNES[6] = TUNES[5];
export function createCinemaSound(volume) {
  let ctx, master, noise, films, band, timer, player, due = 0, bars = 0, lanes = [], era = -1, near = 0, close = 0, disposed = false;
  const hush = () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); };
  document.addEventListener('visibilitychange', hush);
  const gain = (value, to) => { const g = ctx.createGain(); g.gain.value = value; g.connect(to); return g; };
  const filter = (type, f, q, to) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const loop = to => { const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; s.connect(to); s.start(0, Math.random() * 2); return s; };
  const wave = (type, f, to) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(); return o; };

  function unlock() {
    if (disposed) return;
    if (ctx) { if (ctx.state === 'suspended' && !document.hidden) ctx.resume(); return; }
    const Context = window.AudioContext ?? window.webkitAudioContext;
    if (!Context) return;
    ctx = new Context();
    master = gain(volume, ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const air = gain(0, master), neon = gain(0, master), tape = gain(0, master), reel = gain(0, master);
    loop(filter('lowpass', 240, 0.4, gain(0.16, air)));
    for (const [f, g] of [[120, 0.02], [240, 0.011], [361, 0.007]]) wave('sawtooth', f, filter('lowpass', 1400, 0.5, gain(g, neon)));
    loop(filter('highpass', 5200, 0.5, gain(0.018, tape)));
    // بكرة العرض: طقطقة ٢٤ مرة بالثانية
    const teeth = gain(0, filter('bandpass', 2100, 0.9, gain(0.16, reel)));
    loop(teeth);
    wave('sawtooth', 24, gain(0.32, teeth.gain));
    loop(filter('lowpass', 420, 0.5, gain(0.1, reel)));
    lanes = [air, neon, tape, reel];
    films = gain(0, filter('lowpass', 210, 0.6, master)); // جدار بينك وبين الفيلم
    band = gain(0, filter('lowpass', 2600, 0.4, master));
    timer = setInterval(scene, 2600);
    player = setInterval(perform, 200);
    enter(era, false);
  }
  function scene() {                           // لقطة من فيلم ما نشوفه: وتر طويل، أو ضربات، أو حچي مكتوم
    if (!ctx || era < 0 || document.hidden || ctx.state !== 'running') return;
    const now = ctx.currentTime + 0.05, dice = Math.random();
    if (dice < 0.45) {
      const root = [55, 61.7, 65.4, 73.4, 82.4][Math.floor(Math.random() * 5)];
      for (const k of [1, 1.5, 2, 2.4]) {
        const o = ctx.createOscillator(), g = gain(0, films);
        o.type = 'sawtooth'; o.frequency.value = root * k * (1 + Math.random() * 0.006);
        g.gain.linearRampToValueAtTime(0.13, now + 1.3); g.gain.linearRampToValueAtTime(0, now + 3.6);
        o.connect(g); o.start(now); o.stop(now + 3.7);
      }
    } else if (dice < 0.7) {
      for (let i = 0; i < 2 + Math.random() * 4; i++) thump(now + i * 0.42, 62, 0.9);
    } else {
      const s = ctx.createBufferSource(), band = filter('bandpass', 190, 2.5, gain(1, films)), g = gain(0, band);
      s.buffer = noise; s.loop = true; s.connect(g);
      for (let t = 0; t < 2.2; t += 0.13 + Math.random() * 0.14) { g.gain.linearRampToValueAtTime(Math.random() < 0.75 ? 0.5 + Math.random() * 0.5 : 0, now + t + 0.05); g.gain.linearRampToValueAtTime(0.06, now + t + 0.12); }
      g.gain.linearRampToValueAtTime(0, now + 2.5); s.start(now); s.stop(now + 2.6);
    }
  }
  function perform() {                         // نحضّر البار الجاي قبل وقته بشوية
    const tune = TUNES[era];
    if (!ctx || !tune || document.hidden || ctx.state !== 'running') return;
    if (due < ctx.currentTime) due = ctx.currentTime + 0.1;
    if (due > ctx.currentTime + 0.5) return;
    const [root, kind] = tune.chords[bars % tune.chords.length];
    for (const [b, midi, length, loud] of tune.bar(root, kind === 'm' ? 3 : 4, bars)) note(due + b * tune.beat + Math.random() * 0.008, midi, length * tune.beat, loud, tune.wave);
    due += 4 * tune.beat; bars++;
  }
  function note(when, midi, length, loud, type) {
    const f = 440 * 2 ** ((midi - 69) / 12), g = gain(0, band);
    g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(loud * 0.3, when + 0.006); g.gain.exponentialRampToValueAtTime(1e-4, when + length + 0.5);
    for (const [k, off] of [[1, 0], [1, 7], [2, -4]]) { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f * k; o.detune.value = off; o.connect(k > 1 ? gain(0.3, g) : g); o.start(when); o.stop(when + length + 0.55); } // وترين مو متساويين: بيانو صالة قديم
  }
  function thump(when, f, loud, to = films) {
    const o = ctx.createOscillator(), g = gain(0, to);
    o.frequency.setValueAtTime(f, when); o.frequency.exponentialRampToValueAtTime(f * 0.45, when + 0.3);
    g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(loud, when + 0.012); g.gain.exponentialRampToValueAtTime(1e-4, when + 0.6);
    o.connect(g); o.start(when); o.stop(when + 0.65);
  }
  function enter(index, sudden) {
    era = index; bars = 0;
    if (!ctx) return;
    const now = ctx.currentTime;
    lanes.forEach((lane, k) => lane.gain.setTargetAtTime(era < 0 ? 0 : AIR[era][k], now, 0.25));
    level();
    if (!sudden || era < 0) return;            // القطع: فيلم ينقطع
    const s = ctx.createBufferSource(), tear = filter('bandpass', 900, 0.7, gain(0.5, master)), g = gain(0.5, tear);
    s.buffer = noise; s.connect(g);
    tear.frequency.exponentialRampToValueAtTime(160, now + 0.4);
    g.gain.exponentialRampToValueAtTime(1e-3, now + 0.42); s.start(now); s.stop(now + 0.45);
    for (let i = 0; i < 6; i++) thump(now + i * 0.045, 190, 0.2, master);
  }
  function level() {
    if (!ctx) return;
    films.gain.setTargetAtTime(era < 0 || era === 6 ? 0 : (0.3 + near * 0.75) * (era === 5 ? 0.3 : 1), ctx.currentTime, 0.2); // أفلام العشرينات بلا صوت
    band.gain.setTargetAtTime(!TUNES[era] ? 0 : era === 6 ? 0.55 : 0.08 + 0.6 * close, ctx.currentTime, 0.2);
  }
  return {
    unlock, enter,
    move(x, z) {                               // قرب باب قاعة الصوت يعلى
      const d = Math.min(Math.hypot(x + 1.6, z + 4.85), Math.hypot(x - 1.6, z + 9.05)), now = Math.max(0, 1 - d / 3.2);
      const by = Math.max(0, 1 - Math.hypot(x - SPOT[0], z - SPOT[1]) / 7) ** 1.6;
      if (Math.abs(now - near) > 0.04 || Math.abs(by - close) > 0.03) { near = now; close = by; level(); }
    },
    creak() { if (ctx) { const now = ctx.currentTime; thump(now, 120, 0.35, master); const s = ctx.createBufferSource(), g = gain(0.1, filter('bandpass', 480, 1.2, master)); s.buffer = noise; s.connect(g); g.gain.linearRampToValueAtTime(0, now + 0.8); s.start(now); s.stop(now + 0.85); } },
    get state() { return { context: ctx?.state, era, films: films?.gain.value, band: band?.gain.value, bars }; },
    dispose() { disposed = true; clearInterval(timer); clearInterval(player); document.removeEventListener('visibilitychange', hush); ctx?.close(); },
  };
}

/* ---------- أصوات المحطة ----------
   كلها تتولد: نيون وهواء نفق وقطرات ماي، والقطار من جرس أبوابه لحد ما يختفي، وكلها تمر بصدى صالة كاشي. */
export function createStationSound(volume) {
  let ctx, master, room, noise, air, idle, roll, motor, whine, squeal, drips, high = false, here = false, coach = false, disposed = false;
  const hush = () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); };
  document.addEventListener('visibilitychange', hush);
  const gain = (value, ...to) => { const g = ctx.createGain(); g.gain.value = value; to.forEach(t => g.connect(t)); return g; };
  const filter = (type, f, q, to) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const loop = to => { const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; s.connect(to); s.start(0, Math.random() * 2); return s; };
  const wave = (type, f, to) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(); return o; };
  const glide = (param, value, time = 0.2) => param.setTargetAtTime(value, ctx.currentTime, time);
  function unlock() {
    if (disposed) return;
    if (ctx) { if (ctx.state === 'suspended' && !document.hidden) ctx.resume(); return; }
    const Context = window.AudioContext ?? window.webkitAudioContext;
    if (!Context) return;
    ctx = new Context();
    master = gain(volume, ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const hall = ctx.createConvolver(), echo = ctx.createBuffer(2, ctx.sampleRate * 2.4, ctx.sampleRate); // صدى: ضجيج يذوب، والحاد يموت قبل الغليظ
    for (let c = 0; c < 2; c++) { const e = echo.getChannelData(c); let low = 0; for (let i = 0; i < e.length; i++) { const t = i / e.length, k = 0.75 * (1 - t) ** 2 + 0.06; low += (Math.random() * 2 - 1 - low) * k; e[i] = low * (1 - t) ** 3.2; } }
    hall.buffer = echo; hall.connect(gain(0.5, master));
    room = gain(1, master, hall);
    air = gain(0, room);
    loop(filter('lowpass', 150, 0.5, gain(0.35, air)));
    for (const [f, g] of [[120, 0.012], [240, 0.008], [361, 0.004]]) wave('sawtooth', f, filter('lowpass', 1500, 0.5, gain(g, air)));
    idle = gain(0, room);                      // قطار واقف: مروحة وضاغط
    loop(filter('bandpass', 330, 0.7, gain(0.28, idle))); wave('triangle', 58, gain(0.12, idle));
    roll = gain(0, room); motor = gain(0, room); squeal = gain(0, room);
    const joints = gain(0.55, filter('lowpass', 520, 0.5, roll)); loop(joints); const beat = wave('square', 1, gain(0.4, joints.gain));
    whine = [wave('sawtooth', 70, filter('lowpass', 900, 1.2, gain(0.10, motor))), wave('triangle', 141, gain(0.12, motor)), beat];
    loop(filter('bandpass', 2900, 14, gain(0.6, squeal))); loop(filter('bandpass', 4100, 18, gain(0.35, squeal)));
    drips = setInterval(drip, 1900);
    if (here) enter(coach);
  }
  const tone = (f, at, length, loud, type = 'sine') => { const g = gain(0, room), o = ctx.createOscillator(), now = ctx.currentTime + at; o.type = type; o.frequency.value = f; o.connect(g); g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(loud, now + 0.008); g.gain.exponentialRampToValueAtTime(1e-4, now + length); o.start(now); o.stop(now + length + 0.02); return o; };
  const burst = (at, length, f, q, loud) => { const g = gain(0, room), s = ctx.createBufferSource(), now = ctx.currentTime + at; s.buffer = noise; s.loop = true; s.connect(filter('bandpass', f, q, g)); g.gain.setValueAtTime(loud, now); g.gain.exponentialRampToValueAtTime(1e-4, now + length); s.start(now, Math.random() * 2); s.stop(now + length + 0.02); };
  const slide = (at, length, f, loud) => { const g = gain(0, room), s = ctx.createBufferSource(), now = ctx.currentTime + at; s.buffer = noise; s.loop = true; s.connect(filter('bandpass', f, 0.8, g)); g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(loud, now + 0.12); g.gain.setValueAtTime(loud, now + length * 0.8); g.gain.linearRampToValueAtTime(0, now + length); s.start(now); s.stop(now + length + 0.02); };
  const live = play => (...args) => { if (ctx) play(...args); };
  function drip() {
    if (!here || high || document.hidden || ctx.state !== 'running' || Math.random() < 0.4) return;
    const o = tone(900 + Math.random() * 900, 0, 0.12, 0.05), now = ctx.currentTime; o.frequency.exponentialRampToValueAtTime(o.frequency.value * 1.7, now + 0.05);
    if (Math.random() < 0.12) { const g = gain(0, room), s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; s.connect(filter('lowpass', 90, 0.7, g)); g.gain.linearRampToValueAtTime(0.9, now + 3); g.gain.linearRampToValueAtTime(0, now + 7); s.start(now); s.stop(now + 7.1); } // قطار بعيد بخط ثاني
  }
  function enter(train) {
    here = true; coach = train;
    if (!ctx) { unlock(); return; }
    glide(air.gain, 1, 0.4); glide(idle.gain, train ? 0.55 : 0, 0.3);
  }
  return {
    unlock, enter,
    climb: live(k => { glide(air.gain, 0.02 + 0.98 * Math.max(0, 1 - k * 4) ** 2, 0.5); high = k > 0.12; }), // المحطة تبقى جوّه، والدرج ساكت
    leave: () => { here = false; if (ctx) glide(master.gain, 0, 0.3); },
    near: live(open => { if (!here) { glide(air.gain, open * 0.5); glide(idle.gain, open * 0.22); } }),
    creak: live(() => { slide(0, 1.1, 460, 0.05); tone(110, 0, 0.3, 0.12); }),
    chime: live(() => { tone(740, 0, 0.9, 0.16); tone(587, 0.42, 1.2, 0.16); tone(1480, 0, 0.4, 0.03); }),
    doors: live(() => { slide(0, 1.45, 620, 0.10); burst(0, 0.5, 3200, 0.6, 0.12); tone(82, 1.45, 0.25, 0.4); burst(1.45, 0.12, 800, 0.7, 0.4); }),
    depart: live(() => { burst(0, 0.9, 2600, 0.5, 0.18); tone(48, 0.1, 0.6, 0.5); }), // هواء البريكات
    move: live((v, tail) => {                  // v سرعة ٠-١، tail مكان الذيل: بعده يخفت الصوت بالنفق
      const far = tail > 0 ? 1 : Math.max(0, 1 + tail / 62) ** 1.7;
      glide(idle.gain, 0.5 * (1 - v) * far, 0.1); glide(roll.gain, (0.25 + v) * 1.25 * far, 0.1); glide(motor.gain, Math.min(1, v * 6) * (1 - v * 0.45) * far, 0.1);
      glide(whine[0].frequency, 60 + v * 430, 0.05); glide(whine[1].frequency, 120 + v * 860, 0.05); glide(whine[2].frequency, 0.6 + v * 5, 0.05);
      glide(squeal.gain, (v > 0.25 && v < 0.85 ? 0.05 : 0) * far * (0.6 + 0.4 * Math.sin(tail * 0.7)), 0.15);
    }),
    gone: () => { coach = false; if (ctx) for (const g of [idle, roll, motor, squeal]) glide(g.gain, 0, 0.6); },
    click: live(() => { for (const t of [0, 0.07, 0.16]) burst(t, 0.05, 1900, 1.2, 0.5); tone(150, 0.16, 0.12, 0.25); }),
    rattle: live(() => { for (const t of [0, 0.11, 0.24, 0.33]) { burst(t, 0.09, 420, 1, 0.6); tone(96, t, 0.12, 0.3); burst(t, 0.05, 2600, 2, 0.12); } }),
    dial: live(() => { for (const f of [350, 440]) { const g = gain(0, room), o = ctx.createOscillator(), now = ctx.currentTime; o.frequency.value = f; o.connect(g); g.gain.linearRampToValueAtTime(0.03, now + 0.05); g.gain.setValueAtTime(0.03, now + 3.2); g.gain.linearRampToValueAtTime(0, now + 3.25); o.start(); o.stop(now + 3.3); } burst(0, 0.06, 1200, 1, 0.3); }),
    get state() { return { context: ctx?.state, here, air: air?.gain.value, roll: roll?.gain.value }; },
    dispose() { disposed = true; clearInterval(drips); document.removeEventListener('visibilitychange', hush); ctx?.close(); },
  };
}

/* المدرسة: هوا، وعصافير، ومولّدة بعيدة، وحبل السارية. والغريب الوحيد بيها ضحكات البنات (تسجيل حقيقي، CREDITS.md) */
export function createSchoolSound(volume) {
  let ctx, master, out, hall, noise, air, engine, rope, muffle, pan, girls, giggle = null, clips = null, pack = null, timers = [], here = false, wall = 1, disposed = false, last = -1;
  const hush = () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); };
  document.addEventListener('visibilitychange', hush);
  const gain = (value, ...to) => { const g = ctx.createGain(); g.gain.value = value; to.forEach(t => g.connect(t)); return g; };
  const filter = (type, f, q, to) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const loop = to => { const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; s.connect(to); s.start(0, Math.random() * 2); return s; };
  const wave = (type, f, to) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(); return o; };
  const glide = (param, value, time = 0.2) => param.setTargetAtTime(value, ctx.currentTime, time);
  const live = play => (...args) => (ctx ? play(...args) : undefined);
  function unlock() {
    if (disposed) return;
    if (ctx) { if (ctx.state === 'suspended' && !document.hidden) ctx.resume(); return; }
    const Context = window.AudioContext ?? window.webkitAudioContext;
    if (!Context) return;
    ctx = new Context();
    master = gain(volume, ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    hall = ctx.createConvolver(); const echo = ctx.createBuffer(2, ctx.sampleRate * 1.3, ctx.sampleRate); // صدى صفوف وطرمة: قصير وناشف
    for (let c = 0; c < 2; c++) { const e = echo.getChannelData(c); for (let i = 0; i < e.length; i++) e[i] = (Math.random() * 2 - 1) * (1 - i / e.length) ** 5; }
    hall.buffer = echo; hall.connect(gain(0.35, master));
    out = gain(1, master, hall);
    muffle = filter('lowpass', 9000, 0.3, master); air = gain(0, muffle);
    const gust = gain(0.10, air); loop(filter('bandpass', 420, 0.5, gust)); loop(filter('lowpass', 170, 0.4, gain(0.22, air)));
    const slow = gain(0.06, gust.gain); wave('sine', 0.09, slow); wave('sine', 0.053, slow);
    engine = gain(0.05, filter('lowpass', 210, 0.6, air)); const beat = gain(0.5, engine); wave('sawtooth', 47, beat); wave('square', 11.7, gain(0.25, beat.gain)); // مولّدة ورا البيوت
    rope = gain(0, air);
    pan = ctx.createStereoPanner?.() ?? gain(1); girls = filter('lowpass', 1500, 0.4, gain(1, pan)); pan.connect(master); pan.connect(hall);
    later(birds, 2600); later(tapping, 1700);
    if (pack) decode();
    if (here) enter();
  }
  const later = (play, every) => { const again = () => { timers[play.name === 'birds' ? 0 : 1] = setTimeout(() => { if (here && !document.hidden && ctx.state === 'running') play(); again(); }, every * (0.5 + Math.random() * 1.6)); }; again(); };
  const tone = (f, at, length, loud, type = 'sine', to = out) => { const g = gain(0, to), o = ctx.createOscillator(), now = ctx.currentTime + at; o.type = type; o.frequency.value = f; o.connect(g); g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(loud, now + 0.006); g.gain.exponentialRampToValueAtTime(1e-4, now + length); o.start(now); o.stop(now + length + 0.02); return o; };
  const burst = (at, length, f, q, loud, to = out) => { const g = gain(0, to), s = ctx.createBufferSource(), now = ctx.currentTime + at; s.buffer = noise; s.loop = true; s.connect(filter('bandpass', f, q, g)); g.gain.setValueAtTime(loud, now); g.gain.exponentialRampToValueAtTime(1e-4, now + length); s.start(now, Math.random() * 2); s.stop(now + length + 0.02); };
  function birds() { const n = 1 + Math.floor(Math.random() * 4), f = 3200 + Math.random() * 1400, loud = 0.006 + Math.random() * 0.012; for (let i = 0; i < n; i++) { const t = i * (0.13 + Math.random() * 0.06), o = tone(f, t, 0.09, loud, 'sine', air), now = ctx.currentTime + t; o.frequency.setValueAtTime(f * 1.25, now); o.frequency.exponentialRampToValueAtTime(f * 0.8, now + 0.08); } }
  function tapping() { const n = 1 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) { const t = i * (0.4 + Math.random() * 0.3); tone(1730, t, 0.5, 0.10, 'sine', rope); tone(2890, t, 0.25, 0.06, 'sine', rope); burst(t, 0.03, 3000, 1, 0.15, rope); } } // حبل السارية يدگ بالحديد
  function enter() { here = true; if (!ctx) { unlock(); return; } glide(air.gain, 1, 0.5); }
  function decode() { const [bytes, times] = pack; pack = null; ctx.decodeAudioData(bytes).then(buffer => { clips = { buffer, times }; }, () => {}); }
  const aim = live((side, front, far) => { pan.pan && glide(pan.pan, side * 0.85, 0.1); glide(girls.frequency, (front < 0 ? 0.75 : 1) * (900 + 9000 / Math.max(4, far)), 0.1); });
  return {
    unlock, enter, aim,
    voices(got) { pack = got; if (ctx && pack) decode(); },
    near: live(open => { glide(air.gain, open * 0.55, 0.3); }),
    place: live((open, pole) => { if (wall !== open) { wall = open; glide(muffle.frequency, open < 1 ? 1300 : 9000, 0.4); } glide(rope.gain, 1 / (1 + (pole / 7) ** 2), 0.3); }),
    laugh: live((side, front, far, loud) => {   // يرجع طولها بالثواني
      if (!clips || ctx.state !== 'running') return 0;
      let i; do i = Math.floor(Math.random() * clips.times.length); while (i === last); last = i;
      const [at, long] = clips.times[i], s = ctx.createBufferSource(), now = ctx.currentTime; giggle = { s, g: gain(loud * 5 / Math.max(6, far), girls) };
      s.buffer = clips.buffer; s.connect(giggle.g); s.start(now, at, long); aim(side, front, far);
      return long;
    }),
    quiet: live(() => { if (giggle) { glide(giggle.g.gain, 0, 0.12); giggle.s.stop(ctx.currentTime + 0.8); giggle = null; } }),
    latch: live(() => { burst(0, 0.05, 1700, 1.5, 0.5); tone(190, 0.02, 0.12, 0.25); for (let i = 0; i < 7; i++) burst(0.15 + i * 0.16, 0.14, 380 + i * 22, 5, 0.05); }),
    shut: live(() => { burst(0, 0.16, 300, 0.8, 0.8); tone(74, 0, 0.3, 0.5); burst(0.05, 0.05, 1900, 1.6, 0.35); }),
    rattle: live(() => { for (const t of [0, 0.12, 0.21]) { burst(t, 0.07, 700, 1, 0.5); tone(140, t, 0.1, 0.2); } }),
    chain: live(() => { for (let i = 0; i < 9; i++) burst(i * 0.045 + Math.random() * 0.02, 0.05, 3200 + Math.random() * 2400, 3, 0.22); tone(118, 0, 0.4, 0.2); }),
    bell: live(() => { for (let i = 0; i < 46; i++) { const t = i * 0.062; tone(1244, t, 0.5, 0.045, 'sine'); tone(2090, t, 0.3, 0.03); tone(3420, t, 0.12, 0.02); } }), // جرس كهرباء، ثلاث ثواني
    get state() { return { context: ctx?.state, here, clips: !!clips }; },
    dispose() { disposed = true; timers.forEach(clearTimeout); document.removeEventListener('visibilitychange', hush); ctx?.close(); },
  };
}
