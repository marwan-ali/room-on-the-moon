/* البوسترات: الحقيقية الحرة صور من posters/، والباقي تصميم من عندنا (اسم الفيلم والمخرج والسنة حقائق، والرسم أصلي).
   لا شعارات أصلية ولا وجوه ممثلين ولا نسخ من البوستر الرسمي. كل بوستر ٥١٢×٧٦٨. */
const W = 512, H = 768;
let g, seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const sky = (...stops) => { const f = g.createLinearGradient(0, 0, 0, H); stops.forEach(([t, c]) => f.addColorStop(t, c)); R(0, 0, W, H, f); };
const glow = (x, y, r, c, a = 1) => { const f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, c); f.addColorStop(1, c.slice(0, 7) + '00'); g.globalAlpha = a; R(x - r, y - r, r * 2, r * 2, f); g.globalAlpha = 1; };
const poly = (c, ...p) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };
const disc = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const ring = (x, y, r, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); };
const line = (c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
const T = (s, x, y, size, font, c, o = {}) => {
  g.font = `${o.weight ?? 400} ${size}px "${font}"`;
  g.letterSpacing = `${o.gap ?? 0}px`;
  g.textAlign = o.align ?? 'center'; g.textBaseline = 'middle'; g.fillStyle = c;
  if (o.shadow) { g.shadowColor = o.shadow; g.shadowBlur = o.blur ?? 18; }
  const wide = g.measureText(s).width, k = Math.min(1, (o.max ?? 450) / wide);
  g.save(); g.translate(x + (o.align ? 0 : (o.gap ?? 0) / 2), y); g.scale(k, o.tall ?? 1); g.fillText(s, 0, 0); g.restore();
  g.shadowBlur = 0; g.letterSpacing = '0px';
};
const bill = (director, year, c) => { T(`A FILM BY ${director.toUpperCase()}`, W / 2, 716, 25, 'League Gothic', c, { gap: 2.5 }); T(String(year), W / 2, 743, 19, 'League Gothic', c, { gap: 5 }); };
const dust = (n, c, size = 1.5) => { for (let i = 0; i < n; i++) { g.globalAlpha = rnd(); R(rnd() * W, rnd() * H, rnd() * size, rnd() * size, c); } g.globalAlpha = 1; };
const age = a => { for (let i = 0; i < 5000; i++) R(rnd() * W, rnd() * H, 1.3, 1.3, `rgba(${rnd() < 0.5 ? '0,0,0' : '255,255,255'},${rnd() * a})`); };
const ridge = (y, amp, c, step = 16) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, H); let v = y; for (let x = 0; x <= W; x += step) { v += (rnd() - 0.5) * amp; v += (y - v) * 0.12; g.lineTo(x, v); } g.lineTo(W, H); g.fill(); };
const man = (x, y, h, c) => { disc(x, y - h * 0.9, h * 0.085, c); poly(c, x - h * 0.12, y - h * 0.79, x + h * 0.12, y - h * 0.79, x + h * 0.1, y - h * 0.42, x + h * 0.085, y, x + h * 0.015, y, x, y - h * 0.38, x - h * 0.015, y, x - h * 0.085, y, x - h * 0.1, y - h * 0.42); };

export const DESIGNS = {
  // ============ ٢٠١٠ ============
  inception() {
    sky([0, '#dfe6ea'], [0.5, '#8fa3af'], [1, '#16222b']);
    for (const flip of [0, 1]) { g.save(); if (flip) { g.translate(0, 470); g.scale(1, -1); } // مدينة تنطوي فوق نفسها
      for (let i = 0; i < 26; i++) { const w = 14 + rnd() * 34, x = rnd() * W, h = 70 + rnd() * 150; R(x, 0, w, h, `rgba(${30 + rnd() * 40 | 0},${48 + rnd() * 40 | 0},${60 + rnd() * 40 | 0},.75)`); for (let y = 8; y < h - 6; y += 9) for (let q = 4; q < w - 4; q += 7) if (rnd() < 0.4) R(x + q, y, 3, 4, 'rgba(240,235,210,.6)'); } g.restore(); }
    R(0, 470, W, 298, '#0e171d'); glow(256, 500, 190, '#e8c98a', 0.5);
    poly('#d8dde0', 256, 420, 322, 468, 268, 520, 256, 556, 244, 520, 190, 468); poly('#8d979d', 256, 420, 322, 468, 268, 520, 256, 556); R(253, 392, 6, 34, '#d8dde0');
    T('INCEPTION', 256, 640, 86, 'Bebas Neue', '#f2f2ee', { gap: 10 }); bill('Christopher Nolan', 2010, '#a9b6bd');
  },
  interstellar() {
    sky([0, '#020309'], [0.7, '#0a1524'], [1, '#02040a']); dust(700, '#fff', 2);
    glow(256, 300, 250, '#ffb765', 0.55); g.save(); g.translate(256, 300); g.scale(1, 0.13); for (let i = 0; i < 40; i++) ring(0, 0, 135 + i * 2.6, `rgba(255,${190 + i},${120 + i * 2},${0.55 - i * 0.012})`, 3); g.restore();
    ring(256, 300, 104, '#ffdca4', 9); ring(256, 300, 113, 'rgba(255,190,110,.4)', 14); disc(256, 300, 99, '#000'); R(110, 292, 292, 10, '#ffe7bd');
    ridge(610, 16, '#0b1118', 12); man(256, 616, 46, '#e9eef2'); T('INTERSTELLAR', 256, 662, 58, 'Cinzel', '#eef3f6', { gap: 9 }); bill('Christopher Nolan', 2014, '#8da0ae');
  },
  madmax() {
    sky([0, '#1f6f86'], [0.32, '#e6b25a'], [0.55, '#e2701e'], [1, '#5b1c08']); disc(256, 300, 92, '#ffe3a0'); glow(256, 300, 260, '#ffcf70', 0.7);
    for (let i = 0; i < 70; i++) glow(rnd() * W, 380 + rnd() * 160, 40 + rnd() * 80, '#c9571a', 0.25);
    ridge(560, 10, '#3a1206'); g.save(); g.translate(256, 545); poly('#160603', -120, 10, -104, -26, -52, -34, -34, -66, 34, -66, 58, -34, 108, -26, 122, 10); for (const x of [-78, 80]) { disc(x, 14, 30, '#0d0302'); disc(x, 14, 12, '#6b2a10'); } for (const x of [-22, 0, 22]) { R(x - 5, -98, 10, 34, '#160603'); glow(x, -108, 26, '#ffd070'); } g.restore();
    T('MAD MAX', 256, 88, 110, 'Anton', '#1b0a05', { gap: 3 }); T('FURY ROAD', 256, 660, 78, 'Anton', '#ffd98c', { gap: 6 }); bill('George Miller', 2015, '#f0a35a'); age(0.1);
  },
  lalaland() {
    sky([0, '#1b1450'], [0.45, '#5b2a86'], [0.72, '#e0607e'], [0.86, '#ffb27a'], [0.861, '#120d2e'], [1, '#120d2e']); dust(160, '#fff', 2.4);
    for (let i = 0; i < 260; i++) R(rnd() * W, 610 + rnd() * 48, 2, 2, ['#ffe08a', '#ff9c6a', '#9fd8ff'][i % 3]);
    R(364, 250, 9, 412, '#0b0820'); line('#0b0820', 8, 368, 262, 368, 226, 336, 214); disc(330, 228, 17, '#fff2c4'); glow(330, 232, 130, '#ffe9a0', 0.7);
    const a = '#ffd21f', b = '#101030'; disc(214, 452, 15, b); poly(b, 200, 470, 230, 470, 240, 560, 262, 650, 246, 652, 216, 574, 196, 652, 180, 650, 200, 560); line(b, 12, 226, 480, 268, 452, 290, 418); // هو
    disc(288, 480, 14, '#5a2418'); poly(a, 276, 496, 300, 496, 330, 604, 236, 596); line('#e2a97f', 8, 270, 602, 262, 652); line('#e2a97f', 8, 300, 604, 334, 638); line('#e2a97f', 9, 284, 500, 288, 440, 292, 418);
    T('La La Land', 256, 130, 104, 'Pacifico', '#fff3c2', { shadow: '#ff5f8f' }); bill('Damien Chazelle', 2016, '#cdb6ff');
  },
  parasite() {
    R(0, 0, W, H, '#c9d2c4'); R(0, 0, W, 384, '#e8ebe0'); R(70, 150, 372, 190, '#8b9a86'); R(84, 164, 344, 162, '#dfe9ef'); for (const x of [198, 312]) R(x, 164, 6, 162, '#5b675a'); R(0, 340, W, 44, '#5f8a3e');
    for (let i = 0; i < 9; i++) R(236 + i * 10, 384 + i * 24, 120, 24, `rgb(${120 - i * 11},${124 - i * 11},${112 - i * 11})`); poly('#2d332c', 0, 384, 236, 384, 316, 600, 0, 600); poly('#232822', 356, 384, 512, 384, 512, 600, 436, 600);
    R(0, 600, W, 168, '#141714'); R(120, 470, 92, 34, '#e7c65a'); glow(166, 487, 90, '#e7c65a', 0.5); man(180, 340, 118, '#20241f'); man(330, 340, 128, '#20241f'); R(168, 236, 24, 7, '#111'); R(317, 226, 26, 7, '#111'); man(398, 588, 74, '#0b0d0b');
    T('PARASITE', 256, 78, 88, 'Oswald', '#141714', { gap: 14, weight: 400 }); T('A FILM BY BONG JOON HO', 256, 668, 28, 'League Gothic', '#c9d2c4', { gap: 4 }); T('2019', 256, 704, 22, 'League Gothic', '#c9d2c4', { gap: 5 });
  },
  // ============ ٢٠٠٠ ============
  fellowship() {
    sky([0, '#0f1a14'], [0.5, '#3c4a2c'], [1, '#0a0f0a']); glow(256, 330, 270, '#f0c050', 0.55); ridge(500, 70, '#1d2a1c', 26); ridge(570, 40, '#0d140d', 20);
    g.save(); g.translate(256, 320); for (let i = 0; i < 24; i++) { g.strokeStyle = `hsl(${40 + i * 0.4} 85% ${28 + 44 * Math.sin(i / 24 * Math.PI)}%)`; g.lineWidth = 2.4; g.beginPath(); g.ellipse(0, 0, 118 + i * 1.3, 128 + i * 1.3, 0.3, 0, 7); g.stroke(); } g.restore();
    for (let i = 0; i < 9; i++) man(120 + i * 34, 590 - Math.abs(i - 4) * 3, [44, 30, 30, 52, 60, 50, 38, 30, 30][i], '#050805');
    T('THE LORD OF THE RINGS', 256, 70, 34, 'Cinzel', '#e8cf8a', { gap: 4 }); T('The Fellowship', 256, 634, 52, 'Cinzel', '#f3dea0', {}); T('of the Ring', 256, 678, 34, 'Cinzel', '#f3dea0', {}); bill('Peter Jackson', 2001, '#a99c6a');
  },
  darkknight() {
    sky([0, '#05080d'], [0.6, '#1b3346'], [1, '#04070b']); glow(256, 470, 300, '#4e87a8', 0.6);
    for (let i = 0; i < 24; i++) { const w = 26 + rnd() * 40, h = 130 + rnd() * 320, x = i * 23 - 20; R(x, H - 160 - h, w, h + 160, `rgb(${6 + rnd() * 12 | 0},${13 + rnd() * 14 | 0},${20 + rnd() * 16 | 0})`); for (let y = 0; y < h; y += 13) for (let q = 5; q < w - 6; q += 9) if (rnd() < 0.18) R(x + q, H - 160 - h + y + 6, 4, 6, 'rgba(180,215,230,.75)'); }
    g.save(); g.translate(256, 250); g.rotate(-0.16); R(-80, -114, 160, 228, '#e8e4d8'); R(-72, -106, 144, 212, '#f4f1e6'); T('J', -52, -78, 38, 'Playfair Display', '#16161a', { weight: 700 }); T('J', 52, 78, 38, 'Playfair Display', '#16161a', { weight: 700 }); line('#8f1a1f', 11, -42, 6, -20, 34, 18, 38, 46, 0); for (const x of [-26, 26]) { line('#16161a', 9, x - 12, -36, x + 12, -14); line('#16161a', 9, x + 12, -36, x - 12, -14); } g.restore(); // ورقة لعب محروقة
    for (let i = 0; i < 26; i++) glow(300 + rnd() * 70, 130 + rnd() * 60, 10 + rnd() * 20, '#ff8a30', 0.5);
    T('THE DARK KNIGHT', 256, 654, 78, 'Bebas Neue', '#dbe8ee', { gap: 6 }); bill('Christopher Nolan', 2008, '#8fb0c0');
  },
  eternal() {
    R(0, 0, W, H, '#dfeaf0'); for (let i = 0; i < 26; i++) glow(rnd() * W, rnd() * H, 60 + rnd() * 90, '#b7cfdb', 0.4);
    const crack = (x, y, a, n) => { for (let i = 0; i < n; i++) { const l = 14 + rnd() * 26, q = a + (rnd() - 0.5) * 0.7, X = x + Math.cos(q) * l, Y = y + Math.sin(q) * l; line('rgba(90,130,150,.75)', 3 - i * 0.15, x, y, X, Y); if (rnd() < 0.3) crack(X, Y, q + (rnd() < 0.5 ? 1 : -1), n - i - 2); x = X; y = Y; } };
    for (let i = 0; i < 11; i++) crack(262, 392, i * 0.571, 13);
    const lie = (x, y, a, coat, hair) => { g.save(); g.translate(x, y); g.rotate(a); R(-19, -28, 38, 74, coat); line('#2c3440', 15, -9, 48, -13, 112); line('#2c3440', 15, 9, 48, 13, 112); line(coat, 12, -18, -20, -52, 14); line(coat, 12, 18, -20, 52, 14); disc(0, -48, 21, hair); disc(0, -43, 13, '#e9c3a3'); g.restore(); };
    lie(204, 380, -0.25, '#2a3550', '#33241a'); lie(312, 392, 0.22, '#e8722a', '#3f7fd6');
    T('Eternal Sunshine', 256, 92, 60, 'Special Elite', '#24333c'); T('of the Spotless Mind', 256, 146, 38, 'Special Elite', '#24333c'); bill('Michel Gondry', 2004, '#4b626e');
  },
  nocountry() {
    sky([0, '#f0d9a0'], [0.6, '#d98f45'], [0.62, '#5b3418'], [1, '#1e1008']); disc(256, 262, 118, '#a9a194'); ring(256, 262, 112, '#6f685c', 5); for (let i = 0; i < 90; i++) { const a = i / 90 * 6.283; line('#7d766a', 2, 256 + Math.cos(a) * 113, 262 + Math.sin(a) * 113, 256 + Math.cos(a) * 118, 262 + Math.sin(a) * 118); }
    T('CALL IT', 256, 242, 44, 'Abril Fatface', '#544d42'); T('· 1958 ·', 256, 298, 26, 'Abril Fatface', '#544d42'); glow(210, 212, 70, '#fff8e0', 0.6);
    line('#2a170b', 3, 0, 498, 512, 486); for (let x = 20; x < 512; x += 82) R(x, 462, 5, 66, '#2a170b'); man(394, 540, 92, '#120a05'); R(376, 450, 36, 5, '#120a05'); poly('rgba(18,10,5,.5)', 388, 540, 402, 540, 250, 660, 210, 660);
    T('NO COUNTRY', 256, 604, 72, 'Anton', '#f3dcae', { gap: 4 }); T('FOR OLD MEN', 256, 668, 48, 'Anton', '#d9a463', { gap: 5 }); bill('Joel and Ethan Coen', 2007, '#a8764a');
  },
  spirited() {
    sky([0, '#0f2b57'], [0.42, '#4f8fc0'], [0.56, '#f7d9b0'], [0.561, '#7fb6cf'], [1, '#143a63']); for (let i = 0; i < 18; i++) glow(rnd() * W, 110 + rnd() * 200, 40 + rnd() * 70, '#ffffff', 0.35);
    for (let i = 0; i < 70; i++) line(`rgba(255,255,255,${rnd() * 0.45})`, 1.5, rnd() * W, 440 + rnd() * 300, rnd() * W * 0.05 + rnd() * W, 440 + rnd() * 300); R(0, 500, W, 4, '#3f6076');
    for (const x of [70, 214]) { R(x, 416, 136, 78, '#c8492f'); R(x, 448, 136, 9, '#f0e0b8'); for (let i = 0; i < 4; i++) { R(x + 12 + i * 31, 424, 20, 20, '#ffe9a6'); glow(x + 22 + i * 31, 434, 24, '#ffe08a', 0.6); } R(x + 6, 494, 124, 7, '#30211c'); } glow(210, 540, 170, '#ffd58a', 0.3); g.globalAlpha = 0.25; R(70, 508, 280, 60, '#c8492f'); g.globalAlpha = 1; // قطار يمشي فوق البحر
    R(404, 366, 7, 130, '#2b3d4c'); disc(407, 366, 12, '#ffeab0'); glow(407, 366, 50, '#ffeab0'); T('Spirited', 256, 110, 96, 'Shrikhand', '#fff6df'); T('Away', 256, 196, 96, 'Shrikhand', '#ffcf5e'); bill('Hayao Miyazaki', 2001, '#cfe4f2');
  },
  walle() {
    sky([0, '#0a1030'], [0.55, '#a45b2c'], [1, '#5a2c14']); dust(260, '#fff', 2); for (let i = 0; i < 5; i++) { const x = [10, 96, 330, 410, 470][i], w = 72, h = [330, 210, 250, 390, 280][i]; for (let y = 0; y < h; y += 13) for (let q = 0; q < w; q += 13) R(x + q, 620 - y, 12, 12, `hsl(24 ${30 + rnd() * 25}% ${14 + rnd() * 16}%)`); } // أبراج قمامة مكعبة
    ridge(626, 6, '#38190b'); glow(256, 470, 160, '#c8ffa0', 0.55); poly('#6e4a30', 216, 640, 226, 548, 268, 548, 270, 606, 318, 616, 318, 640); R(218, 540, 54, 12, '#8a6040'); line('#5fbf3a', 7, 246, 546, 248, 480); for (const [a, b] of [[-34, 468], [36, 452]]) { g.fillStyle = '#79d84a'; g.beginPath(); g.ellipse(248 + a * 0.6, b, 25, 12, a < 0 ? 0.5 : -0.5, 0, 7); g.fill(); }
    T('WALL·E', 256, 140, 124, 'Righteous', '#ffd24a', { gap: 4 }); bill('Andrew Stanton', 2008, '#eab68a');
  },
  // ============ ١٩٩٠ ============
  titanic() {
    sky([0, '#02050f'], [0.6, '#123256'], [0.61, '#071729'], [1, '#02060d']); dust(420, '#fff', 2); poly('#c8dcea', 372, 470, 402, 372, 432, 338, 470, 392, 512, 412, 512, 470); poly('#7fa3bf', 432, 338, 470, 392, 452, 470, 420, 470); poly('rgba(120,170,200,.35)', 350, 470, 512, 470, 512, 640, 440, 620);
    poly('#0c0d12', 256, 196, 344, 250, 304, 560, 256, 640, 208, 560, 168, 250); poly('#191b23', 256, 196, 344, 250, 304, 560, 256, 640); poly('#6d1a1a', 208, 548, 304, 548, 256, 640); line('#cfc8b0', 4, 168, 250, 256, 196, 344, 250); line('#cfc8b0', 2, 170, 236, 256, 180, 342, 236); for (let y = 0; y < 4; y++) for (const s of [-1, 1]) for (let i = 0; i < 6; i++) disc(256 + s * (18 + i * 10 - y), 300 + y * 34 - i * 5, 2.4, '#ffd98a');
    T('TITANIC', 256, 108, 104, 'Cinzel', '#e9eef4', { gap: 8 }); bill('James Cameron', 1997, '#8fb0cc'); age(0.06);
  },
  matrix() {
    R(0, 0, W, H, '#020603'); for (let i = 0; i < 9; i++) { R(i * 64 - 20, 0, 2, H, 'rgba(60,160,90,.12)'); R(0, i * 96, W, 2, 'rgba(60,160,90,.12)'); } glow(256, 380, 300, '#1f7a40', 0.5);
    for (const [x, c, d, a] of [[176, '#e02424', '#7a0808', -0.4], [336, '#2f6df0', '#0b2470', 0.4]]) { g.save(); g.translate(x, 350); g.rotate(a); g.fillStyle = c; g.beginPath(); g.roundRect(-34, -84, 68, 168, 34); g.fill(); g.fillStyle = d; g.beginPath(); g.roundRect(-34, 0, 68, 84, [0, 0, 34, 34]); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.roundRect(-20, -66, 11, 92, 6); g.fill(); g.restore(); }
    T('THE MATRIX', 256, 596, 58, 'Orbitron', '#b6ffca', { gap: 8, weight: 700, shadow: '#24ff6a' }); T('CHOOSE.', 256, 118, 34, 'VT323', '#6fe08d', { gap: 12 }); bill('The Wachowskis', 1999, '#5fa874');
  },
  jurassic() {
    sky([0, '#1a0d02'], [0.5, '#7a3e06'], [1, '#120801']); glow(256, 350, 260, '#ffb52e', 0.9); g.save(); g.beginPath(); g.ellipse(256, 350, 134, 172, 0.12, 0, 7); g.clip(); R(0, 0, W, H, '#d98412'); glow(214, 280, 170, '#ffe28a'); for (let i = 0; i < 30; i++) disc(130 + rnd() * 250, 200 + rnd() * 300, 2 + rnd() * 5, 'rgba(255,240,180,.4)');
    const k = '#2b1204'; g.fillStyle = k; g.beginPath(); g.ellipse(256, 356, 13, 44, 0.5, 0, 7); g.fill(); disc(280, 306, 12, k); line(k, 3, 286, 298, 324, 262); for (const [x, y, X, Y] of [[250, 340, 196, 300], [246, 356, 184, 372], [252, 372, 202, 436], [266, 344, 322, 372], [262, 362, 312, 424]]) line(k, 4, x, y, (x + X) / 2 + 9, (y + Y) / 2 - 24, X, Y); g.globalAlpha = 0.4; g.beginPath(); g.ellipse(218, 330, 15, 62, 1.1, 0, 7); g.fill(); g.beginPath(); g.ellipse(282, 372, 15, 60, 0.1, 0, 7); g.fill(); g.globalAlpha = 1; g.restore(); // بعوضة بالكهرمان
    T('JURASSIC', 256, 92, 96, 'Anton', '#ffcf4a', { gap: 4 }); T('PARK', 256, 612, 104, 'Anton', '#e0361c', { gap: 14 }); bill('Steven Spielberg', 1993, '#d9a050'); age(0.08);
  },
  pulp() {
    R(0, 0, W, H, '#f2d11b'); R(20, 20, 472, 728, '#b3191c'); R(32, 32, 448, 704, '#f0dfae'); glow(256, 420, 250, '#ffb52e', 0.9); poly('#17110d', 112, 452, 400, 452, 400, 582, 112, 582); poly('#2a1f17', 112, 452, 400, 452, 366, 336, 146, 336); poly('#ffe27a', 126, 450, 386, 450, 356, 348, 156, 348); glow(256, 410, 150, '#fff4b0'); R(226, 500, 60, 12, '#c9a24a'); for (const x of [140, 352]) R(x, 446, 20, 16, '#c9a24a');
    for (let i = 0; i < 17; i++) { const a = -Math.PI * (0.12 + i * 0.0475); line('rgba(255,190,40,.55)', 5, 256 + Math.cos(a) * 170, 420 + Math.sin(a) * 120, 256 + Math.cos(a) * 250, 420 + Math.sin(a) * 200); }
    T('PULP', 256, 106, 118, 'Anton', '#b3191c', { gap: 8 }); T('FICTION', 256, 206, 84, 'Anton', '#17110d', { gap: 8 }); T('10¢', 80, 652, 40, 'Abril Fatface', '#b3191c'); T('A FILM BY QUENTIN TARANTINO', 272, 640, 27, 'League Gothic', '#17110d', { gap: 2 }); T('1994', 272, 676, 22, 'League Gothic', '#17110d', { gap: 6 }); age(0.16);
  },
  silence() {
    R(0, 0, W, H, '#0d0a09'); glow(256, 330, 290, '#8a4a22', 0.65); const wing = s => { g.save(); g.translate(256, 330); g.scale(s, 1); poly('#c98a45', 8, -30, 170, -118, 196, -84, 150, -10, 40, 22); poly('#7a4a22', 30, -34, 168, -104, 184, -84, 120, -44); poly('#a8672e', 10, 0, 120, 14, 104, 86, 46, 96, 8, 44); disc(112, -62, 13, '#2a160b'); disc(112, -62, 5, '#f0c98a'); for (let i = 0; i < 5; i++) line('#5d3517', 2, 12, -20 + i * 8, 150 - i * 12, -84 + i * 32); g.restore(); }; wing(1); wing(-1);
    g.fillStyle = '#3b2212'; g.beginPath(); g.ellipse(256, 340, 21, 76, 0, 0, 7); g.fill(); disc(256, 266, 17, '#4a2c18'); line('#4a2c18', 4, 250, 254, 220, 210); line('#4a2c18', 4, 262, 254, 292, 210); disc(256, 300, 12, '#e6cf9f'); disc(251, 298, 3, '#1c0f07'); disc(261, 298, 3, '#1c0f07');
    T('the silence', 256, 570, 66, 'Playfair Display', '#efe3d2', { gap: 3 }); T('of the lambs', 256, 636, 66, 'Playfair Display', '#efe3d2', { gap: 3 }); bill('Jonathan Demme', 1991, '#a58668');
  },
  shawshank() {
    sky([0, '#060b14'], [1, '#1b2c42']); disc(256, 300, 176, '#24374e'); disc(256, 300, 166, '#6d93b8'); glow(256, 260, 230, '#dcefff', 0.7); for (let i = 0; i < 200; i++) { const x = rnd() * W, y = rnd() * H; line('rgba(205,228,248,.3)', 1.3, x, y, x - 5, y + 26); }
    man(256, 462, 196, '#0b121c'); line('#0b121c', 17, 238, 316, 174, 240, 160, 194); line('#0b121c', 17, 274, 316, 338, 240, 352, 194); R(0, 474, W, 294, 'rgba(6,11,20,.82)'); ring(256, 300, 171, '#101a28', 13);
    T('THE', 256, 520, 32, 'Cinzel', '#c7d6e4', { gap: 10 }); T('SHAWSHANK', 256, 570, 64, 'Cinzel', '#f0f5fa', { gap: 4 }); T('REDEMPTION', 256, 632, 58, 'Cinzel', '#f0f5fa', { gap: 4 }); bill('Frank Darabont', 1994, '#8ba6c0');
  },
  seven() {
    R(0, 0, W, H, '#161410'); for (let i = 0; i < 240; i++) line(`rgba(${190 + rnd() * 50 | 0},${170 + rnd() * 40 | 0},130,${rnd() * 0.18})`, 0.6 + rnd() * 2, rnd() * W, rnd() * H, rnd() * W, rnd() * H); ['gluttony', 'greed', 'sloth', 'lust', 'pride', 'envy', 'wrath'].forEach((s, i) => { T(s, 60, 200 + i * 54, 40, 'Special Elite', '#d8c9a4', { align: 'left' }); if (i < 5) line('#a31a14', 5, 50, 200 + i * 54 + rnd() * 6, 70 + s.length * 24, 196 + i * 54); });
    R(330, 420, 126, 108, '#8f6f45'); poly('#a98654', 330, 420, 352, 392, 478, 392, 456, 420); poly('#6f5433', 456, 420, 478, 392, 478, 500, 456, 528); R(384, 420, 18, 108, '#c4ac7c'); T('SE7EN', 256, 108, 126, 'Permanent Marker', '#efe6cd', { gap: 2 }); bill('David Fincher', 1995, '#998c70'); age(0.2);
  },
  fightclub() {
    sky([0, '#0c1210'], [1, '#1d2a22']); glow(256, 340, 260, '#5a7a4a', 0.5); g.save(); g.translate(256, 350); g.rotate(-0.12); g.fillStyle = '#b1386a'; g.beginPath(); g.roundRect(-150, -84, 300, 190, 38); g.fill(); g.fillStyle = '#ec6fa0'; g.beginPath(); g.roundRect(-150, -98, 300, 184, 38); g.fill(); g.strokeStyle = '#c84a80'; g.lineWidth = 5; g.beginPath(); g.roundRect(-128, -78, 256, 144, 26); g.stroke(); T('FIGHT', 0, -34, 78, 'Anton', '#a82b5e', { gap: 4 }); T('CLUB', 0, 36, 70, 'Anton', '#a82b5e', { gap: 4 }); g.restore();
    for (let i = 0; i < 26; i++) { const x = 70 + rnd() * 380, y = 470 + rnd() * 110, r = 6 + rnd() * 24; ring(x, y, r, 'rgba(255,215,232,.6)', 1.6); disc(x - r * 0.35, y - r * 0.35, r * 0.18, 'rgba(255,255,255,.8)'); } T('RULE No. 1', 256, 120, 46, 'Special Elite', '#dfe8d8'); T('▇▇▇▇▇▇▇▇▇▇▇▇', 256, 172, 24, 'Special Elite', '#0a0e0b'); bill('David Fincher', 1999, '#92a88c'); age(0.13);
  },
  truman() {
    sky([0, '#5fa9dd'], [0.7, '#cfe9f7'], [0.71, '#3d88b5'], [1, '#1d5880']); for (let i = 0; i < 26; i++) glow(rnd() * W, 90 + rnd() * 330, 40 + rnd() * 70, '#ffffff', 0.55); for (let i = 0; i < 11; i++) R(190 + i * 13, 560 - i * 17, 150 - i * 7, 17, `rgb(${200 - i * 4},${222 - i * 4},${236 - i * 4})`); // درج مرسوم على السما
    R(322, 284, 66, 108, '#06080b'); R(322, 284, 66, 108, 'rgba(0,0,0,.4)'); poly('#a8cfe6', 388, 284, 420, 296, 420, 404, 388, 392); man(312, 396, 82, '#20303c'); T('THE TRUMAN', 256, 92, 76, 'Righteous', '#ffffff', { gap: 3 }); T('SHOW', 256, 172, 92, 'Righteous', '#ffe14a', { gap: 10 }); T('● LIVE', 74, 640, 28, 'Oswald', '#e8291f', { weight: 700 }); bill('Peter Weir', 1998, '#d8ecf7');
  },
  terminator() {
    sky([0, '#02060c'], [0.6, '#123a5e'], [1, '#02050a']); glow(256, 420, 280, '#3b9be0', 0.5); const metal = g.createLinearGradient(150, 200, 360, 600); [[0, '#f4fbff'], [0.3, '#5f7f98'], [0.5, '#dff1fb'], [0.7, '#2c4459'], [1, '#c8e2f0']].forEach(s => metal.addColorStop(...s)); g.fillStyle = metal; for (const [x, y, r, k] of [[256, 560, 170, 0.22], [230, 520, 60, 0.6], [290, 470, 34, 1.2], [250, 400, 26, 1.5], [268, 330, 17, 1.5], [246, 274, 10, 1.5]]) { g.beginPath(); g.ellipse(x, y, r, r * k, 0, 0, 7); g.fill(); } disc(262, 218, 6, '#ff2a1a'); glow(262, 218, 70, '#ff2a1a'); // زئبق يتجمع
    T('TERMINATOR 2', 256, 86, 64, 'Orbitron', '#e4f3fb', { gap: 3, weight: 700 }); T('JUDGMENT DAY', 256, 652, 50, 'Orbitron', '#e4f3fb', { gap: 4, weight: 700 }); bill('James Cameron', 1991, '#7fa9c6'); age(0.07);
  },
  // ============ ١٩٨٠ ============
  bladerunner() {
    sky([0, '#0a0618'], [0.5, '#4a1550'], [0.8, '#d8562a'], [1, '#0b0510']); for (let i = 0; i < 30; i++) { const w = 22 + rnd() * 46, h = 180 + rnd() * 330, x = rnd() * W - 20; R(x, 650 - h, w, h, `rgba(${12 + rnd() * 20 | 0},8,${26 + rnd() * 22 | 0},.88)`); for (let y = 6; y < h; y += 10) for (let q = 4; q < w - 4; q += 7) if (rnd() < 0.22) R(x + q, 650 - h + y, 3, 3, ['#ffb35a', '#6fe0ff', '#ff5fa0'][rnd() * 3 | 0]); }
    R(364, 220, 34, 190, '#ff2f7d'); glow(381, 315, 150, '#ff2f7d', 0.6); T('酒', 381, 262, 30, 'DejaVu Sans', '#fff'); for (let i = 0; i < 4; i++) R(372, 296 + i * 26, 18, 12, '#fff'); for (let i = 0; i < 260; i++) { const x = rnd() * W, y = rnd() * H; line('rgba(170,205,255,.22)', 1.2, x, y, x - 7, y + 32); }
    man(214, 654, 190, '#040208'); g.fillStyle = '#08050f'; g.beginPath(); g.arc(214, 474, 92, Math.PI, 0); g.fill(); R(212, 470, 4, 100, '#c8f4ff'); glow(214, 520, 110, '#8fe8ff', 0.45); T('BLADE', 256, 96, 116, 'Bebas Neue', '#ffe3c2', { gap: 12, shadow: '#ff5a2a' }); T('RUNNER', 256, 182, 84, 'Bebas Neue', '#ffe3c2', { gap: 14, shadow: '#ff5a2a' }); bill('Ridley Scott', 1982, '#c79ac0');
  },
  future() {
    sky([0, '#070a2a'], [0.6, '#2b2f8f'], [1, '#0b0716']); glow(256, 250, 230, '#5fa8ff', 0.6); disc(256, 262, 112, '#e9dfc0'); ring(256, 262, 112, '#5b4a2a', 10); ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((s, i) => { const a = i / 12 * 6.283 - 1.571; T(s, 256 + Math.cos(a) * 86, 262 + Math.sin(a) * 86, 20, 'Playfair Display', '#2a2012', { weight: 700 }); }); line('#1b140a', 8, 256, 262, 214, 236); line('#1b140a', 5, 256, 262, 290, 196);
    line('#e9fbff', 6, 420, 0, 372, 60, 402, 92, 330, 148, 352, 172, 296, 214); glow(330, 130, 150, '#bfeaff', 0.7); for (const s of [-1, 1]) for (let i = 0; i < 44; i++) { const t = i / 44, x = 256 + s * (26 + t * 120), y = 440 + t * 190; glow(x, y - 8 * rnd(), 10 + t * 26, i % 2 ? '#ff7a1a' : '#ffd24a', 0.8); } // أثر نار على الأسفلت
    T('BACK TO THE', 256, 66, 58, 'Righteous', '#ffd24a', { gap: 3 }); T('FUTURE', 256, 664, 96, 'Righteous', '#ff7a1a', { gap: 6, shadow: '#ffe08a' }); bill('Robert Zemeckis', 1985, '#b7b9ff'); age(0.08);
  },
  et() {
    sky([0, '#02040f'], [0.7, '#14255e'], [1, '#05070f']); dust(520, '#fff', 2.2); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) poly('#04060c', 256 + s * (150 + i * 14), 640, 256 + s * (186 + i * 14), 640, 256 + s * (168 + i * 14), 300 + rnd() * 150); poly('rgba(255,236,170,.30)', 214, 230, 298, 230, 390, 640, 122, 640); glow(256, 210, 130, '#ffe9a0'); g.fillStyle = '#c9d2e6'; g.beginPath(); g.ellipse(256, 206, 82, 26, 0, 0, 7); g.fill(); for (let i = 0; i < 7; i++) disc(192 + i * 21, 216, 6, ['#ff5a5a', '#ffd24a', '#6fe08d', '#6fb8ff'][i % 4]);
    ridge(636, 5, '#030509'); poly('#a5532f', 232, 636, 236, 596, 276, 596, 280, 636); line('#4d9a3c', 5, 256, 596, 256, 548); for (let i = 0; i < 6; i++) disc(256 + Math.cos(i) * 14, 536 + Math.sin(i) * 14, 9, '#ff8fb0'); disc(256, 536, 8, '#ffe14a'); glow(256, 540, 70, '#ffb0c8', 0.7); // زهرية ترجع تعيش
    T('E.T.', 256, 96, 116, 'Shrikhand', '#eaf2ff', { gap: 6, shadow: '#5f9bff' }); T('THE EXTRA-TERRESTRIAL', 256, 676, 36, 'Oswald', '#eaf2ff', { gap: 3 }); bill('Steven Spielberg', 1982, '#90a8dc');
  },
  shining() {
    R(0, 0, W, H, '#f2b40c'); const m = 17, c = 25, ox = 44, oy = 214; const maze = Array.from({ length: m }, () => Array(m).fill(1)); const dig = (x, y) => { maze[y][x] = 0; [[2, 0], [-2, 0], [0, 2], [0, -2]].sort(() => rnd() - 0.5).forEach(([a, b]) => { const X = x + a, Y = y + b; if (X > 0 && Y > 0 && X < m - 1 && Y < m - 1 && maze[Y][X]) { maze[y + b / 2][x + a / 2] = 0; dig(X, Y); } }); }; dig(1, 1); maze.forEach((r, y) => r.forEach((v, x) => v && R(ox + x * c, oy + y * c, c + 0.5, c + 0.5, '#161008'))); disc(ox + 8.5 * c, oy + 8.5 * c, 54, '#f2b40c'); R(ox + 8.5 * c - 23, oy + 8.5 * c - 38, 46, 76, '#8c1410'); T('237', ox + 8.5 * c, oy + 8.5 * c - 16, 24, 'Oswald', '#f2d98a'); disc(ox + 8.5 * c + 14, oy + 8.5 * c + 8, 4, '#f2d98a');
    T('THE', 256, 58, 44, 'Oswald', '#161008', { gap: 14 }); T('SHINING', 256, 136, 118, 'Anton', '#161008', { gap: 6 }); bill('Stanley Kubrick', 1980, '#161008'); age(0.12);
  },
  ghost() {
    sky([0, '#0b0f1a'], [0.6, '#1f3b3a'], [1, '#060806']); R(96, 250, 320, 400, '#5e2a20'); for (let y = 250; y < 650; y += 14) for (let x = 96 + (y / 14 % 2) * 14; x < 416; x += 28) R(x, y, 26, 12, `hsl(12 ${40 + rnd() * 14}% ${17 + rnd() * 9}%)`); R(82, 232, 348, 24, '#8a7a5e'); for (const x of [130, 226, 322]) { R(x, 290, 60, 92, '#0c1512'); R(x + 4, 294, 52, 84, '#7dffb0'); glow(x + 30, 336, 90, '#6fffa8', 0.6); R(x + 28, 294, 4, 84, '#0c1512'); } R(172, 440, 168, 210, '#7c1a14'); for (let i = 1; i < 6; i++) R(172, 440 + i * 35, 168, 3, '#430b08'); glow(256, 660, 200, '#6fffa8', 0.4);
    for (let i = 0; i < 5; i++) { g.strokeStyle = 'rgba(190,255,215,.4)'; g.lineWidth = 16 - i * 2; g.beginPath(); for (let y = 0; y < 170; y += 6) g.lineTo(160 + i * 48 + Math.sin(y / 24 + i) * 18, 246 - y); g.stroke(); } T('GHOSTBUSTERS', 256, 90, 82, 'Anton', '#eafff2', { gap: 3, shadow: '#4affa0' }); T('OPEN 24 HOURS', 256, 412, 24, 'Oswald', '#e8dcb8', { gap: 5 }); bill('Ivan Reitman', 1984, '#8fc7a6');
  },
  raiders() {
    sky([0, '#3a1206'], [0.45, '#e0862a'], [0.75, '#f7c65a'], [1, '#6b2c0c']); disc(256, 330, 130, '#ffe49a'); glow(256, 330, 270, '#ffd060', 0.8); poly('#a14f16', 40, 560, 170, 330, 300, 560); poly('#7a360d', 170, 330, 300, 560, 206, 560); poly('#8d4311', 300, 560, 404, 384, 512, 560); ridge(560, 8, '#4b1f08'); g.strokeStyle = '#1c0b03'; g.lineWidth = 8; g.beginPath(); for (let i = 0; i < 90; i++) { const a = i * 0.16; g.lineTo(256 + Math.cos(a) * (150 - i * 1.3), 470 - i * 2.6 + Math.sin(a) * 34); } g.stroke(); man(256, 612, 128, '#170902'); R(226, 492, 60, 8, '#170902'); g.fillStyle = '#170902'; g.beginPath(); g.ellipse(256, 488, 18, 14, 0, 0, 7); g.fill();
    T('RAIDERS', 256, 82, 110, 'Shrikhand', '#ffdf8a', { shadow: '#2a0d03' }); T('OF THE LOST ARK', 256, 162, 46, 'Righteous', '#ffdf8a', { gap: 4 }); bill('Steven Spielberg', 1981, '#ffcf80'); age(0.13);
  },
  scarface() {
    R(0, 0, 256, H, '#0c0c0e'); R(256, 0, 256, H, '#efece4'); disc(256, 380, 126, '#ff4f7d'); g.save(); g.beginPath(); g.arc(256, 380, 126, 0, 7); g.clip(); for (let i = 0; i < 7; i++) R(120, 400 + i * 16, 280, 3 + i * 1.6, i % 2 ? '#ffb35a' : '#ffd98a'); g.restore();
    const palm = (x, y, h, c) => { line(c, 11, x, y, x + 8, y - h / 2, x + 24, y - h); for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.2; g.strokeStyle = c; g.lineWidth = 9; g.beginPath(); g.moveTo(x + 24, y - h); g.quadraticCurveTo(x + 24 + Math.cos(a) * 60, y - h + Math.sin(a) * 40 - 32, x + 24 + Math.cos(a) * 90, y - h + Math.sin(a) * 50 + 20); g.stroke(); } }; palm(110, 640, 300, '#efece4'); palm(380, 640, 250, '#0c0c0e'); T('SCAR', 240, 96, 118, 'Anton', '#d8182a', { align: 'right', max: 220 }); T('FACE', 272, 96, 118, 'Anton', '#d8182a', { align: 'left', max: 220 }); T('A FILM BY', 240, 716, 25, 'League Gothic', '#efece4', { align: 'right', gap: 2 }); T('BRIAN DE PALMA · 1983', 272, 716, 25, 'League Gothic', '#0c0c0e', { align: 'left', gap: 2 }); age(0.08);
  },
};

// ترتيب البوسترات بكل ممر: أول اثنين هم أبطال الانعطافة، والباقي على طول الجدران
export const WALLS = [
  ['tears', 'inception', 'sintel', 'interstellar', 'cosmos', 'madmax', 'seder', 'lalaland', 'monsters', 'parasite'],
  ['darkknight', 'bunny', 'fellowship', 'elephants', 'eternal', 'dancer', 'spirited', 'sita', 'nocountry', 'walle'],
  ['matrix', 'titanic', 'jurassic', 'pulp', 'silence', 'shawshank', 'terminator', 'truman', 'fightclub', 'seven'],
  ['bladerunner', 'koyaanisqatsi', 'future', 'buffalo', 'et', 'shining', 'burden', 'ghost', 'raiders', 'scarface'],
  ['jaws', 'zabriskie', 'sting', 'star', 'mash', 'wicker', 'eraserhead', 'nashville', 'python', 'influence'],
  ['westside', 'psycho', 'lawrence', 'birds', 'tiffany', 'seven60', 'mockingbird', 'spartacus', 'apartment', 'cleopatra'],
  ['marooned'],
];

export function posterAtlas(list, images) {     // ٤ أعمدة، كل خلية ٥١٢×٧٦٨
  const rows = Math.ceil(list.length / 4), cv = Object.assign(document.createElement('canvas'), { width: list.length === 1 ? W : W * 4, height: H * rows });
  const out = cv.getContext('2d', { willReadFrequently: true }), rects = {};
  list.forEach((name, i) => {
    const x = i % 4 * W, y = Math.floor(i / 4) * H, one = Object.assign(document.createElement('canvas'), { width: W, height: H });
    g = one.getContext('2d');
    const real = images[name === 'seven60' ? 'seven' : name];
    if (real && !(name in DESIGNS)) {
      const k = Math.max(W / real.width, H / real.height), wide = real.width / real.height;
      g.imageSmoothingQuality = 'high';
      if (wide > 0.56 && wide < 0.79) g.drawImage(real, (W - real.width * k) / 2, (H - real.height * k) / 2, real.width * k, real.height * k); // نسبته قريبة: قص طفيف
      else { g.filter = 'blur(26px) brightness(.55)'; g.drawImage(real, (W - real.width * k) / 2, (H - real.height * k) / 2, real.width * k, real.height * k); g.filter = 'none'; const q = Math.min(W / real.width, H / real.height); g.drawImage(real, (W - real.width * q) / 2, (H - real.height * q) / 2, real.width * q, real.height * q); }
    } else {
      seed = 11 + i * 77;
      if (name in DESIGNS) DESIGNS[name](); else { console.log('ناقص البوستر', name); R(0, 0, W, H, '#8a7f70'); T(name, W / 2, H / 2, 60, 'Oswald', '#222'); }
    }
    out.drawImage(one, x, y);
    rects[name] = [x, y, W, H];
  });
  return { cv, rects };
}
