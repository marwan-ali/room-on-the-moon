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
