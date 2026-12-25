(() => {
'use strict';

/* =====================================================================
   CONFIGURAÇÃO — para trocar nomes, ordem ou imagens, edite aqui
   ===================================================================== */
const PEOPLE = [
  { name: 'Renata',      img: 'img/r1.jpg', mech: 'lanterna',   color: '#8fd6ff', tag: 'Elegância, viagens, forró e muito amor' },
  { name: 'Catia',       img: 'img/r2.jpg', mech: 'azulejos',   color: '#ff4b5c', tag: 'Flores, forró, cozinha e fé' },
  { name: 'Luiz Carlos', img: 'img/r3.jpg', mech: 'pixel',      color: '#4d8bff', tag: 'O pai da casa: futebol, ferramentas e abraço' },
  { name: 'Suzete',      img: 'img/r4.jpg', mech: 'zoom',       color: '#ff6a3d', tag: 'Energia, pedras, ouro e poder' },
  { name: 'Juliana',     img: 'img/r5.jpg', mech: 'embaralha',  color: '#b06bff', tag: 'Rock, vikings, justiça e chocolate' },
  { name: 'Gabriel',     img: 'img/r6.jpg', mech: 'raspadinha', color: '#ffb347', tag: 'Universo, energia, dragão e doces' },
  { name: 'Jessica',     img: 'img/r7.jpg', mech: 'persiana',   color: '#ff8ec4', tag: 'Rosa, gato, sushi e diversão' },
  { name: 'Fred',        img: 'img/r8.jpg', mech: 'flash',      color: '#4be36b', tag: 'Goleiro, festa, pizza e videogame' },
];
const DEFAULT_PLAYERS = ['Catia', 'Fred', 'Gabriel', 'Jessica', 'Juliana', 'Luiz Carlos', 'Renata', 'Suzete'];
// Rodadas: cada item é uma lista de pessoas (índices de PEOPLE). Com 3, vira a FINAL TRIPLA.
const GAME = [[0], [1], [2], [3], [4], [5, 6, 7]];
const VALUES = [100, 80, 60, 40, 20, 10];  // pontos por dica (a última é a imagem inteira)
const FULL   = VALUES.length - 1;
const GRAY   = [true, true, true, false, false, false]; // dicas em preto e branco (a cor entrega!)
const LETTERS = 'ABC';

const MECH_INFO = {
  lanterna:   { icon: '🔦', title: 'Lanterna',        desc: 'Está tudo escuro! Uma lanterna passeia pela imagem. A cada dica, a luz aumenta.' },
  azulejos:   { icon: '🧱', title: 'Azulejos',        desc: 'A imagem está atrás de um paredão. A cada dica, mais azulejos caem.' },
  pixel:      { icon: '👾', title: 'Pixelado',        desc: 'A imagem virou um videogame antigo, mas alguns quadros escapam nítidos. A cada dica, mais quadros limpos.' },
  zoom:       { icon: '🔬', title: 'Zoom Maluco',     desc: 'Você está com o nariz colado na imagem, passeando por ela. A cada dica, a câmera se afasta.' },
  embaralha:  { icon: '🌀', title: 'Liquidificador',  desc: 'A imagem foi toda embaralhada. A cada dica, mais peças voltam para o lugar.' },
  raspadinha: { icon: '🪙', title: 'Raspadinha',      desc: 'Uma moeda vai raspando a cartela. O apresentador também pode raspar com o mouse!' },
  persiana:   { icon: '🪟', title: 'Persiana',        desc: 'Espie pelas frestas! A cada dica, mais lâminas da persiana se abrem.' },
  flash:      { icon: '👁', title: 'Piscou, Perdeu!', desc: 'A imagem INTEIRA aparece… só por um instante. Não pisque!' },
};

/* ===================================================================== */
const W = 1600, H = 900;
const $ = id => document.getElementById(id);
const cv = $('cv'), ctx = cv.getContext('2d');
const now = () => performance.now() / 1000;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;

function rng(seed) {            // aleatório com semente (sempre igual a cada partida)
  let a = seed >>> 0;
  return () => {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function shuffle(arr, r) {
  for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
  return arr;
}
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function cover(c, x, y, w, h, alt) {
  c.fillStyle = alt ? '#1a1f45' : '#242b5c'; c.fillRect(x, y, w, h);
  c.strokeStyle = '#0b0d1e'; c.lineWidth = 3; c.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
  c.fillStyle = 'rgba(255,210,63,.22)';
  c.font = `900 ${Math.min(w, h) * 0.6}px "Bungee","Arial Black",sans-serif`;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('?', x + w / 2, y + h / 2 + 4);
}

/* =====================================================================
   MECÂNICAS — cada uma esconde a imagem de um jeito
   ===================================================================== */
const MECHS = {

  lanterna(img, r) {
    const dark = mkCanvas(W, H), d = dark.getContext('2d');
    const R = [95, 125, 165, 215, 290], N = [1, 1, 2, 2, 3];
    const sp = [0, 1, 2].map(() => ({ a: .18 + r() * .22, b: .23 + r() * .25, p: r() * 6.3, q: r() * 6.3 }));
    let stage = 0, rad = R[0];
    return {
      setStage(s) { stage = s; },
      draw(c, t) {
        rad = lerp(rad, R[stage], .05);
        c.drawImage(img, 0, 0, W, H);
        d.globalCompositeOperation = 'source-over';
        d.fillStyle = '#04050c'; d.fillRect(0, 0, W, H);
        d.globalCompositeOperation = 'destination-out';
        for (let i = 0; i < N[stage]; i++) {
          const s = sp[i];
          const x = W / 2 + Math.cos(t * s.a + s.p) * W * .43 + Math.sin(t * 1.3 + i) * 30;
          const y = H / 2 + Math.sin(t * s.b + s.q) * H * .4;
          const g = d.createRadialGradient(x, y, rad * .55, x, y, rad);
          g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
          d.fillStyle = g; d.beginPath(); d.arc(x, y, rad, 0, 7); d.fill();
        }
        c.drawImage(dark, 0, 0);
      }
    };
  },

  azulejos(img, r) {
    const C = 8, Rw = 5, tw = W / C, th = H / Rw;
    const late = [7, 15, 23, 6, 11, 12, 13, 19, 20, 21];   // pedaços que entregam muito ficam por último
    const order = shuffle([...Array(C * Rw).keys()].filter(i => !late.includes(i)), r).concat(late);
    const COUNT = [3, 7, 12, 19, 28];
    const open = new Map();
    return {
      setStage(s, t) { order.slice(0, COUNT[s]).forEach((i, k) => { if (!open.has(i)) open.set(i, t + k * .06); }); },
      draw(c, t) {
        c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
        for (let i = 0; i < C * Rw; i++) {
          const x = (i % C) * tw, y = Math.floor(i / C) * th;
          const p = open.has(i) ? clamp((t - open.get(i)) / .5, 0, 1) : 0;
          if (p > 0) c.drawImage(img, x / W * img.width, y / H * img.height, tw / W * img.width, th / H * img.height, x, y, tw, th);
          if (p < 1) {
            c.save();
            c.translate(x + tw / 2, y + th / 2); c.scale(1 - p, 1); c.globalAlpha = 1 - p * .5;
            cover(c, -tw / 2, -th / 2, tw, th, (i + Math.floor(i / C)) % 2);
            c.restore();
          }
        }
      }
    };
  },

  pixel(img, r) {
    const C = 6, Rw = 4, n = C * Rw, tw = W / C, th = H / Rw;
    const BASE = [34, 46, 60, 80, 110], COUNT = [2, 5, 9, 14, 19];
    const order = shuffle([...Array(n).keys()], r);
    const open = new Map();
    const small = mkCanvas(160, 90), sc = small.getContext('2d');
    let cur = BASE[0], target = BASE[0];
    return {
      setStage(s, t) { target = BASE[s]; order.slice(0, COUNT[s]).forEach((i, k) => { if (!open.has(i)) open.set(i, t + k * .2); }); },
      draw(c, t) {
        cur = lerp(cur, target, .04);
        const w = Math.max(4, Math.round(cur)), h = Math.max(3, Math.round(w * 9 / 16));
        sc.imageSmoothingEnabled = true;
        sc.clearRect(0, 0, 160, 90); sc.drawImage(img, 0, 0, w, h);
        c.imageSmoothingEnabled = false;
        c.drawImage(small, 0, 0, w, h, 0, 0, W, H);
        c.imageSmoothingEnabled = true;
        for (const [i, t0] of open) {
          const e = t - t0; if (e <= 0) continue;
          const p = clamp(e / .6, 0, 1), x = (i % C) * tw, y = Math.floor(i / C) * th;
          c.globalAlpha = p;
          c.drawImage(img, x / W * img.width, y / H * img.height, tw / W * img.width, th / H * img.height, x, y, tw, th);
          c.globalAlpha = clamp(1.6 - e / 1.5, .25, 1);
          c.strokeStyle = '#ffd23f'; c.lineWidth = 4; c.strokeRect(x + 2, y + 2, tw - 4, th - 4);
          c.globalAlpha = 1;
        }
      }
    };
  },

  zoom(img) {
    const S = [9, 6.5, 4.5, 3, 1.8];
    const P = [[.2, .88], [.77, .64], [.25, .72], [.62, .74], [.45, .42]];
    let s = S[0], x = P[0][0] * W, y = P[0][1] * H, stage = 0;
    return {
      setStage(k) { stage = k; },
      draw(c, t) {
        s = lerp(s, S[stage], .03); x = lerp(x, P[stage][0] * W, .03); y = lerp(y, P[stage][1] * H, .03);
        let cx = x + Math.sin(t * .13) * 320, cy = y + Math.sin(t * .09 + 1) * 180;
        cx = clamp(cx, W / (2 * s), W - W / (2 * s)); cy = clamp(cy, H / (2 * s), H - H / (2 * s));
        c.save();
        c.translate(W / 2, H / 2); c.scale(s, s); c.translate(-cx, -cy);
        c.drawImage(img, 0, 0, W, H);
        c.restore();
      }
    };
  },

  embaralha(img, r) {
    const C = 10, Rw = 6, n = C * Rw, tw = W / C, th = H / Rw;
    const FR = [0, .2, .42, .65, .85];
    const slotOf = shuffle([...Array(n).keys()], r);       // slotOf[peça] = posição atual
    const tileAt = []; slotOf.forEach((s, t) => tileAt[s] = t);
    const fixOrder = shuffle([...Array(n).keys()], r);
    const pos = slotOf.map(s => ({ x: (s % C) * tw, y: Math.floor(s / C) * th }));
    const solved = new Set();
    let fixed = 0;
    function solve(tile) {
      const home = tile, from = slotOf[tile];
      if (from !== home) {
        const other = tileAt[home];
        slotOf[tile] = home; tileAt[home] = tile;
        slotOf[other] = from; tileAt[from] = other;
      }
      solved.add(tile);
    }
    return {
      setStage(s) { const goal = Math.round(n * FR[s]); while (fixed < goal) solve(fixOrder[fixed++]); },
      draw(c) {
        c.fillStyle = '#05060a'; c.fillRect(0, 0, W, H);
        const moving = [];
        for (let t = 0; t < n; t++) {
          const s = slotOf[t], tx = (s % C) * tw, ty = Math.floor(s / C) * th, p = pos[t];
          p.x = lerp(p.x, tx, .08); p.y = lerp(p.y, ty, .08);
          if (Math.abs(p.x - tx) + Math.abs(p.y - ty) > 2) moving.push(t); else drawTile(c, t, tx, ty, slotOf[t] === t && solved.has(t));
        }
        moving.forEach(t => drawTile(c, t, pos[t].x, pos[t].y, false, true));
      }
    };
    function drawTile(c, t, x, y, ok, fly) {
      const sx = (t % C) * tw, sy = Math.floor(t / C) * th, g = ok ? 0 : 3;
      if (fly) { c.save(); c.shadowColor = '#000'; c.shadowBlur = 25; }
      c.drawImage(img, sx / W * img.width, sy / H * img.height, tw / W * img.width, th / H * img.height, x + g, y + g, tw - g * 2, th - g * 2);
      if (fly) c.restore();
    }
  },

  raspadinha(img, r) {
    const cov = mkCanvas(W, H), k = cov.getContext('2d');
    const g = k.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#c9a227'); g.addColorStop(.5, '#f6e27a'); g.addColorStop(1, '#a67c00');
    k.fillStyle = g; k.fillRect(0, 0, W, H);
    k.fillStyle = 'rgba(90,60,0,.28)'; k.font = '900 90px "Bungee","Arial Black",sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle';
    for (let y = 0; y < 6; y++) for (let x = 0; x < 11; x++) k.fillText('?', 80 + x * 150 + (y % 2) * 75, 80 + y * 150);
    k.globalCompositeOperation = 'destination-out'; k.lineCap = 'round'; k.lineJoin = 'round';
    const NEW = [3, 3, 4, 5, 6], WID = [46, 54, 62, 72, 86];
    const strokes = [];
    let last = null;
    function addStroke(t0, wid) {
      let x = 100 + r() * (W - 200), y = 100 + r() * (H - 200), a = r() * 6.3;
      const pts = [[x, y]];
      for (let i = 0; i < 26; i++) {
        a += (r() - .5) * 1.5; x += Math.cos(a) * 42; y += Math.sin(a) * 42;
        if (x < 40 || x > W - 40) a = Math.PI - a; if (y < 40 || y > H - 40) a = -a;
        x = clamp(x, 40, W - 40); y = clamp(y, 40, H - 40);
        // vai-e-vem de quem raspa com moeda
        pts.push([x + Math.cos(a + 1.57) * (i % 2 ? 34 : -34), y + Math.sin(a + 1.57) * (i % 2 ? 34 : -34)]);
      }
      strokes.push({ pts, t0, wid, done: 0 });
    }
    return {
      setStage(s, t) { for (let i = 0; i < NEW[s]; i++) addStroke(t + i * .45, WID[s]); },
      pointer(type, x, y) {
        if (type === 'up') { last = null; return; }
        if (type === 'down') last = [x, y];
        if (!last) return;
        k.lineWidth = 64; k.beginPath(); k.moveTo(last[0], last[1]); k.lineTo(x, y); k.stroke();
        last = [x, y];
      },
      draw(c, t) {
        let coin = null;
        for (const s of strokes) {
          const upto = Math.floor(clamp((t - s.t0) / 1.3, 0, 1) * (s.pts.length - 1));
          while (s.done < upto) {
            const a = s.pts[s.done], b = s.pts[s.done + 1];
            k.lineWidth = s.wid; k.beginPath(); k.moveTo(a[0], a[1]); k.lineTo(b[0], b[1]); k.stroke();
            s.done++; coin = b;
          }
          if (s.done > 0 && s.done < s.pts.length - 1) coin = s.pts[s.done];
        }
        c.drawImage(img, 0, 0, W, H);
        c.drawImage(cov, 0, 0);
        if (coin) {
          c.save(); c.translate(coin[0], coin[1]);
          c.fillStyle = '#ffe066'; c.strokeStyle = '#7a5a00'; c.lineWidth = 6;
          c.beginPath(); c.arc(0, 0, 38, 0, 7); c.fill(); c.stroke();
          c.fillStyle = '#7a5a00'; c.font = '900 44px "Bungee","Arial Black",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('$', 0, 3);
          c.restore();
        }
      }
    };
  },

  persiana(img, r) {
    const N = 32, sw = W / N;
    const order = shuffle([...Array(N).keys()], r);
    const COUNT = [3, 7, 12, 18, 24];
    const open = new Map();
    return {
      setStage(s, t) { order.slice(0, COUNT[s]).forEach((i, k) => { if (!open.has(i)) open.set(i, t + k * .1); }); },
      draw(c, t) {
        c.drawImage(img, 0, 0, W, H);
        for (let i = 0; i < N; i++) {
          const p = open.has(i) ? clamp((t - open.get(i)) / .6, 0, 1) : 0;
          if (p >= 1) continue;
          const e = p * p, h = H * (1 - e), x = i * sw;
          c.fillStyle = i % 2 ? '#1a1f45' : '#242b5c'; c.fillRect(x, 0, sw, h);
          c.fillStyle = 'rgba(255,210,63,.18)';
          for (let y = 20 + (i % 2) * 45; y < h - 10; y += 90) c.fillRect(x + 8, y, sw - 16, 8);
          c.fillStyle = '#0b0d1e'; c.fillRect(x, 0, 3, h);
        }
      }
    };
  },

  flash(img) {
    const DUR = [.3, .45, .65, .95, 1.5];
    const small = mkCanvas(64, 36), sc = small.getContext('2d');
    let stage = 0, t0 = Infinity, frame = 0, beeped = -1;
    const STEP = .65;
    return {
      setStage(s, t) { stage = s; t0 = t + .4; beeped = -1; },
      flash(t) { t0 = t + .2; beeped = -1; },
      draw(c, t) {
        const e = t - t0;
        if (e >= STEP * 3 && e < STEP * 3 + DUR[stage]) { c.drawImage(img, 0, 0, W, H); return; }
        if (frame++ % 3 === 0) {
          for (let y = 0; y < 36; y++) for (let x = 0; x < 64; x++) {
            const v = 20 + Math.random() * 70 | 0; sc.fillStyle = `rgb(${v},${v},${v + 12})`; sc.fillRect(x, y, 1, 1);
          }
        }
        c.imageSmoothingEnabled = false; c.drawImage(small, 0, 0, W, H); c.imageSmoothingEnabled = true;
        c.textAlign = 'center'; c.textBaseline = 'middle';
        if (e >= 0 && e < STEP * 3) {
          const n = 3 - Math.floor(e / STEP), f = (e % STEP) / STEP;
          if (beeped !== n) { beeped = n; sfx.beep(n === 1 ? 880 : 520); }
          c.fillStyle = 'rgba(0,0,0,.6)'; c.beginPath(); c.arc(W / 2, H / 2, 210, 0, 7); c.fill();
          c.fillStyle = '#ffd23f'; c.font = `900 ${300 - f * 90}px "Bungee","Arial Black",sans-serif`;
          c.fillText(n, W / 2, H / 2 + 14);
        } else {
          c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(W / 2 - 430, H / 2 - 60, 860, 120);
          c.fillStyle = '#fff'; c.font = '900 54px "Bungee","Arial Black",sans-serif';
          c.fillText(e < 0 ? 'OLHO NA TELA…' : 'PISCOU, PERDEU!', W / 2, H / 2 + 4);
        }
      }
    };
  },
};

/* =====================================================================
   SOM (sintetizado, sem arquivos)
   ===================================================================== */
const sfx = (() => {
  let ac = null, muted = false;
  const ensure = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) {} return ac; };
  function tone(f, dur = .15, type = 'square', vol = .12, when = 0) {
    if (muted || !ensure()) return;
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + when;
    o.type = type; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + .02);
  }
  function hit(when, vol = .25) {
    if (muted || !ensure()) return;
    const len = ac.sampleRate * .09 | 0, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; g.gain.value = vol;
    s.connect(g).connect(ac.destination); s.start(ac.currentTime + when);
  }
  return {
    unlock: ensure,
    toggle() { muted = !muted; return muted; },
    beep: f => tone(f, .12, 'square', .1),
    hint() { tone(660, .08); tone(990, .12, 'square', .1, .08); },
    pick() { tone(440, .06, 'triangle', .15); tone(660, .1, 'triangle', .15, .06); },
    drum(dur) { for (let t = 0, gap = .13; t < dur; t += gap, gap = Math.max(.035, gap * .93)) hit(t, .12 + .2 * t / dur); },
    fanfare() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, .28, 'sawtooth', .09, i * .11)); tone(131, .9, 'triangle', .2); },
    sad() { tone(300, .2, 'sawtooth', .08); tone(220, .4, 'sawtooth', .08, .2); },
  };
})();

/* =====================================================================
   CONFETE
   ===================================================================== */
const confetti = (() => {
  const c = $('confetti'), x = c.getContext('2d');
  let parts = [], running = false;
  function size() { c.width = innerWidth; c.height = innerHeight; }
  addEventListener('resize', size); size();
  function loop() {
    x.clearRect(0, 0, c.width, c.height);
    parts = parts.filter(p => p.y < c.height + 40 && p.life > 0);
    for (const p of parts) {
      p.vy += .25; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life--;
      x.save(); x.translate(p.x, p.y); x.rotate(p.rot); x.fillStyle = p.col; x.globalAlpha = Math.min(1, p.life / 40);
      x.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); x.restore();
    }
    if (parts.length) requestAnimationFrame(loop); else { running = false; x.clearRect(0, 0, c.width, c.height); }
  }
  return (colors, n = 260) => {
    for (let i = 0; i < n; i++) {
      const side = i % 2;
      parts.push({ x: side ? c.width + 10 : -10, y: c.height * (.35 + Math.random() * .4), vx: (side ? -1 : 1) * (5 + Math.random() * 16), vy: -8 - Math.random() * 14,
        w: 8 + Math.random() * 10, h: 5 + Math.random() * 8, rot: Math.random() * 6, vr: (Math.random() - .5) * .5, col: colors[i % colors.length], life: 170 + Math.random() * 90 });
    }
    if (!running) { running = true; loop(); }
  };
})();

/* =====================================================================
   ESTADO DO JOGO
   ===================================================================== */
const SAVE_KEY = 'quem-e-quem-v2';
const AV_COLORS = ['#ffd23f', '#ff8ec4', '#8fd6ff', '#4be36b', '#b06bff', '#ffb347', '#ff6a5c', '#7df0e0', '#c6f55b', '#f5a3ff'];
const images = [];
let players = [];           // {name, score}
let roundIdx = 0, stage = 0, phase = 'setup'; // setup | intro | play | drum | revealed | final
let items = [], mechs = [], shown = [], cur = 0, revealK = -1;
let guesses = {}, revealT = 0, queue = [], lastGain = {};
const trio = () => items.length > 1;

function save(idx) { try { localStorage.setItem(SAVE_KEY, JSON.stringify({ players, roundIdx: idx })); } catch (e) {} }
function loadSave() { try { return JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { return null; } }
function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} }

/* ---------- tela inicial ---------- */
function renderPlayerEdit(names) {
  const box = $('playerEdit'); box.innerHTML = '';
  names.forEach(n => addPlayerInput(n));
}
function addPlayerInput(name = '') {
  const d = document.createElement('div'), i = document.createElement('input'), b = document.createElement('button');
  i.value = name; i.placeholder = 'Nome'; i.maxLength = 16; b.textContent = '✕'; b.title = 'Remover';
  b.onclick = () => d.remove(); d.append(i, b); $('playerEdit').append(d);
  if (!name) i.focus();
}
$('addPlayer').onclick = () => addPlayerInput();
$('startBtn').onclick = () => {
  const names = [...$('playerEdit').querySelectorAll('input')].map(i => i.value.trim()).filter(Boolean);
  if (!names.length) { $('loadMsg').textContent = 'Adicione pelo menos um jogador.'; return; }
  players = names.map(n => ({ name: n, score: 0 }));
  roundIdx = 0; startGame();
};
$('resumeBtn').onclick = () => { const s = loadSave(); if (!s) return; players = s.players; roundIdx = s.roundIdx; startGame(); };

function startGame() {
  sfx.unlock();
  $('setup').classList.add('hidden'); $('final').classList.add('hidden'); $('game').classList.remove('hidden');
  if (roundIdx >= GAME.length) return showFinal();
  startRound();
}

/* ---------- rodada ---------- */
function startRound() {
  items = GAME[roundIdx];
  mechs = items.map(pi => MECHS[PEOPLE[pi].mech](images[pi], rng(1234 + pi * 77)));
  shown = items.map(() => -1);
  cur = 0; revealK = -1; stage = 0; guesses = {}; lastGain = {}; phase = 'intro';
  document.documentElement.style.setProperty('--theme', '#ffd23f');
  $('stageWrap').classList.remove('lit', 'shake');
  $('banner').classList.add('hidden'); $('drum').classList.add('hidden');
  $('roundLabel').textContent = `Rodada ${roundIdx + 1}/${GAME.length}`;
  $('introRound').textContent = `Rodada ${roundIdx + 1} de ${GAME.length}`;
  if (trio()) {
    $('introIcon').textContent = items.map(pi => MECH_INFO[PEOPLE[pi].mech].icon).join(' ');
    $('introTitle').textContent = 'Final Tripla';
    $('introDesc').textContent = 'Três imagens de uma vez: A, B e C. Cada dica passa pelas três. O palpite é a sequência inteira, e cada posição certa vale os pontos da dica!';
  } else {
    const info = MECH_INFO[PEOPLE[items[0]].mech];
    $('introIcon').textContent = info.icon; $('introTitle').textContent = info.title; $('introDesc').textContent = info.desc;
  }
  $('intro').classList.remove('hidden');
  cv.classList.add('gray');
  updateUI(); renderPlayers();
}
// mostra a imagem i (na tripla) e aplica as dicas que ela ainda não recebeu
function show(i) {
  cur = i;
  const t = now(), goal = Math.min(stage, FULL - 1);
  while (shown[i] < goal) mechs[i].setStage(++shown[i], t);
  updateUI();
}
function beginPlay() {
  if (phase !== 'intro') return;
  phase = 'play'; $('intro').classList.add('hidden');
  show(0); sfx.hint(); renderPlayers();
  toast('Dica 1 — vale 100 pontos!');
}
$('introGo').onclick = beginPlay;

function nextHint() {
  if (phase !== 'play' || stage >= FULL) return;
  stage++; show(trio() ? 0 : cur); sfx.hint();
  const colorIn = GRAY[stage - 1] && !GRAY[stage];
  cv.classList.toggle('gray', GRAY[stage]);
  toast(stage === FULL ? `Imagem completa — vale só ${VALUES[stage]}!` : colorIn ? `🎨 Cores liberadas! Vale ${VALUES[stage]}` : `Dica ${stage + 1} — agora vale ${VALUES[stage]}`);
  const w = $('worth'); w.classList.remove('pop'); void w.offsetWidth; w.classList.add('pop');
  renderPlayers();
}
function switchView(i) {
  if (phase !== 'play' || !trio() || i < 0 || i >= items.length) return;
  show(i); sfx.beep(600 + i * 120);
}
const pendingPlayers = () => players.map((_, i) => i).filter(i => !guesses[i]);

function reveal() {
  if (phase !== 'play') return;
  const pend = pendingPlayers();
  if (pend.length) {                       // todo mundo precisa palpitar antes
    toast('Falta palpite de: ' + pend.map(i => players[i].name).join(', '));
    openModal(pend); return;
  }
  startDrum(0, 2.4);
}
function startDrum(k, dur) {
  closeModal();
  cur = k; phase = 'drum'; revealT = now() + dur;
  $('banner').classList.add('hidden');
  $('stageWrap').classList.remove('lit'); $('stageWrap').classList.add('shake'); $('drum').classList.remove('hidden');
  cv.classList.toggle('gray', GRAY[stage]);
  sfx.drum(dur); updateUI(); renderPlayers();
}
function finishReveal() {
  revealK = cur;
  const P = PEOPLE[items[revealK]];
  phase = 'revealed';
  $('stageWrap').classList.remove('shake'); $('stageWrap').classList.add('lit'); $('drum').classList.add('hidden');
  cv.classList.remove('gray');
  document.documentElement.style.setProperty('--theme', P.color);
  $('bannerPre').textContent = trio() ? `Imagem ${LETTERS[revealK]} é…` : 'É…';
  $('bannerName').textContent = P.name; $('bannerTag').textContent = P.tag;
  const b = $('banner'); b.classList.add('hidden'); void b.offsetWidth; b.classList.remove('hidden');
  let any = false;
  players.forEach((p, i) => {
    const g = guesses[i];
    if (g && g.perm[revealK] === P.name) { p.score += g.value; lastGain[i] = g.value; any = true; } else lastGain[i] = 0;
  });
  sfx.fanfare(); if (!any) setTimeout(sfx.sad, 900);
  confetti([P.color, '#ffffff', '#ffd23f', P.color]);
  if (revealK === items.length - 1) save(roundIdx + 1);
  updateUI(); renderPlayers();
}
function nextStep() {
  if (phase !== 'revealed') return;
  if (revealK < items.length - 1) return startDrum(revealK + 1, 1.8);
  roundIdx++;
  if (roundIdx >= GAME.length) showFinal(); else startRound();
}

/* ---------- interface ---------- */
let toastTimer;
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 3200);
}
function updateUI() {
  const playing = phase === 'play', over = phase === 'revealed' || phase === 'drum';
  const info = items.length ? MECH_INFO[PEOPLE[items[cur]].mech] : null;
  if (info) $('mechLabel').textContent = trio() ? `Final Tripla · Imagem ${LETTERS[cur]} · ${info.icon} ${info.title}` : `${info.icon} ${info.title}`;
  $('worth').textContent = VALUES[stage];
  $('dots').innerHTML = VALUES.map((_, i) => `<i class="${i <= stage && phase !== 'intro' ? 'on' : ''}"></i>`).join('');
  $('hintBtn').disabled = !playing || stage >= FULL;
  $('hintBtn').innerHTML = (stage === FULL - 1 ? '🖼 Imagem completa' : '💡 Próxima dica') + ' <kbd>Espaço</kbd>';
  $('hintBtn').classList.toggle('hidden', over);
  $('guessBtn').disabled = !playing; $('guessBtn').classList.toggle('hidden', over);
  $('revealBtn').disabled = !playing; $('revealBtn').classList.toggle('hidden', over);
  $('flashBtn').classList.toggle('hidden', !(playing && stage < FULL && mechs[cur] && mechs[cur].flash));
  $('nextBtn').classList.toggle('hidden', phase !== 'revealed');
  const lbl = revealK < items.length - 1 ? `🥁 Revelar imagem ${LETTERS[revealK + 1]}` : roundIdx >= GAME.length - 1 ? '🏁 Placar final' : 'Próxima rodada ➜';
  $('nextBtn').innerHTML = lbl + ' <kbd>N</kbd>';
  // abas A/B/C
  const tabs = $('tabs'); tabs.classList.toggle('hidden', !(trio() && phase !== 'intro'));
  [...tabs.children].forEach((b, i) => {
    b.classList.toggle('on', i === (phase === 'revealed' ? revealK : cur));
    b.classList.toggle('done', i <= revealK);
    b.disabled = !playing;
  });
}
function renderPlayers() {
  const ul = $('players'); ul.innerHTML = '';
  const done = phase === 'revealed';
  const idx = players.map((_, i) => i);
  if (done) idx.sort((a, b) => players[b].score - players[a].score);
  const nGuess = players.length - pendingPlayers().length;
  $('guessCount').textContent = done ? '' : `${nGuess}/${players.length} palpites`;
  $('guessCount').classList.toggle('all', nGuess === players.length);
  idx.forEach(i => {
    const p = players[i], g = guesses[i], li = document.createElement('li');
    const av = document.createElement('span'); av.className = 'av'; av.style.background = AV_COLORS[i % AV_COLORS.length]; av.textContent = p.name[0].toUpperCase();
    const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = p.name;
    const sc = document.createElement('span'); sc.className = 'sc'; sc.textContent = p.score;
    const gs = document.createElement('span'); gs.className = 'gs';
    const bold = txt => { const b = document.createElement('b'); b.textContent = txt; return b; };
    if (done) {
      const said = g ? g.perm[revealK] : null, ok = said === PEOPLE[items[revealK]].name;
      li.className = ok ? 'right' : 'wrong';
      if (ok) gs.textContent = `✅ acertou! +${lastGain[i]}`;
      else if (said) gs.append('❌ disse ', bold(said));
      else gs.textContent = 'sem palpite';
    } else if (phase === 'intro') {
      gs.textContent = '';
    } else if (g) {
      li.className = 'guessed';
      gs.append('✔ ', bold(g.perm.join(' › ')), ` · ${g.value} pts`);
    } else {
      li.className = 'pending';
      gs.textContent = '⏳ FALTA PALPITAR';
    }
    li.append(av, nm, sc, gs);
    li.onclick = () => { if (phase === 'play') openModal([i]); };
    ul.append(li);
  });
}

/* ---------- palpites ---------- */
const ALL_NAMES = PEOPLE.map(p => p.name).sort((a, b) => a.localeCompare(b));
function perms(a) { return a.length <= 1 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p])); }
function openModal(q) { queue = q.slice(); if (!queue.length) return closeModal(); showModal(); }
function showModal() {
  const i = queue[0], g = guesses[i], key = g ? g.perm.join('|') : '';
  $('modalWho').textContent = players[i].name; $('modalWorth').textContent = VALUES[stage];
  $('modalWorthNote').textContent = trio() ? ' por posição certa' : '';
  const box = $('modalChoices'); box.innerHTML = ''; box.classList.toggle('trio', trio());
  const gone = GAME.slice(0, roundIdx).flat().map(pi => PEOPLE[pi].name);
  const options = trio()
    ? perms(items.map(pi => PEOPLE[pi].name).sort((a, b) => a.localeCompare(b)))
    : ALL_NAMES.map(n => [n]);
  options.forEach(perm => {
    const b = document.createElement('button');
    if (trio()) perm.forEach((n, k) => { const s = document.createElement('span'); const l = document.createElement('i'); l.textContent = LETTERS[k]; s.append(l, n); b.append(s); });
    else b.textContent = perm[0];
    if (perm.join('|') === key) b.classList.add('sel');
    if (!trio() && gone.includes(perm[0])) b.classList.add('done');
    b.onclick = () => {
      if (perm.join('|') !== key) guesses[i] = { perm, value: VALUES[stage] };
      sfx.pick(); renderPlayers(); advanceModal();
    };
    box.append(b);
  });
  $('modal').classList.remove('hidden');
}
function advanceModal() { queue.shift(); if (queue.length) showModal(); else closeModal(); }
function closeModal() { queue = []; $('modal').classList.add('hidden'); }
$('modalSkip').onclick = advanceModal;
$('modalClear').onclick = () => { delete guesses[queue[0]]; renderPlayers(); advanceModal(); };
$('modalClose').onclick = closeModal;
$('modal').onclick = e => { if (e.target === $('modal')) closeModal(); };
function guessRound() {
  if (phase !== 'play') return;
  const pend = pendingPlayers();
  openModal(pend.length ? pend : players.map((_, i) => i));
}

/* ---------- final ---------- */
function showFinal() {
  phase = 'final'; clearSave();
  $('game').classList.add('hidden'); $('final').classList.remove('hidden');
  const rank = [...players].sort((a, b) => b.score - a.score);
  const pod = $('podium'); pod.innerHTML = '';
  [[1, 'p2', '🥈'], [0, 'p1', '🥇'], [2, 'p3', '🥉']].forEach(([k, cls, medal]) => {
    if (!rank[k]) return;
    const d = document.createElement('div'); d.className = cls;
    const m = document.createElement('div'); m.className = 'medal'; m.textContent = medal;
    const n = document.createElement('div'); n.className = 'pn'; n.textContent = rank[k].name;
    const s = document.createElement('div'); s.className = 'ps'; s.textContent = rank[k].score;
    d.append(m, n, s); pod.append(d);
  });
  const ol = $('ranking'); ol.innerHTML = '';
  rank.forEach((p, i) => { const li = document.createElement('li'); const s = document.createElement('span'); s.textContent = `${i + 1}º  ${p.name}`; const b = document.createElement('b'); b.textContent = p.score; li.append(s, b); ol.append(li); });
  const gal = $('gallery'); gal.innerHTML = '';
  PEOPLE.forEach(r => { const f = document.createElement('figure'), im = document.createElement('img'), c = document.createElement('figcaption'); im.src = r.img; im.alt = r.name; c.textContent = r.name; c.style.color = r.color; f.append(im, c); gal.append(f); });
  sfx.fanfare(); setTimeout(() => confetti(AV_COLORS, 400), 1200);
}
$('againBtn').onclick = () => {
  $('final').classList.add('hidden'); $('setup').classList.remove('hidden'); phase = 'setup';
  renderPlayerEdit(players.map(p => p.name)); $('resumeBtn').classList.add('hidden');
};

/* ---------- controles ---------- */
$('hintBtn').onclick = nextHint;
$('revealBtn').onclick = reveal;
$('nextBtn').onclick = nextStep;
$('guessBtn').onclick = guessRound;
$('flashBtn').onclick = () => { if (phase === 'play' && stage < FULL && mechs[cur].flash) mechs[cur].flash(now()); };
$('muteBtn').onclick = () => { $('muteBtn').textContent = sfx.toggle() ? '🔇' : '🔊'; };
$('fsBtn').onclick = toggleFs;
[...$('tabs').children].forEach((b, i) => { b.onclick = () => switchView(i); });
function toggleFs() {
  const d = document, el = d.documentElement;
  if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
  else (el.requestFullscreen || el.webkitRequestFullscreen || (() => {})).call(el);
}
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  const k = e.key.toLowerCase();
  if (!$('modal').classList.contains('hidden')) { if (k === 'escape') closeModal(); return; }
  if (phase === 'setup' || phase === 'final') return;
  if (k === ' ' || k === 'enter') { e.preventDefault(); if (phase === 'intro') beginPlay(); else if (k === ' ') nextHint(); }
  else if (k === 'r') reveal();
  else if (k === 'n') nextStep();
  else if (k === 'p') guessRound();
  else if (k === 'b') $('flashBtn').click();
  else if (k === 'f') toggleFs();
  else if (k === 'm') $('muteBtn').click();
  else if (k === '1' || k === '2' || k === '3') switchView(+k - 1);
  else if (k === 'arrowright') switchView(cur + 1);
  else if (k === 'arrowleft') switchView(cur - 1);
});
// raspar com o mouse / dedo
function ptr(type) {
  return e => {
    const m = mechs[cur];
    if (phase !== 'play' || stage >= FULL || !m || !m.pointer) return;
    const r = cv.getBoundingClientRect();
    m.pointer(type, (e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H);
  };
}
cv.addEventListener('pointerdown', ptr('down')); cv.addEventListener('pointermove', ptr('move'));
addEventListener('pointerup', ptr('up'));

/* ---------- laço de desenho ---------- */
function drawFull(pi, t) {
  const z = 1.03 + Math.sin(t * .4) * .02;
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.drawImage(images[pi], -W / 2, -H / 2, W, H); ctx.restore();
}
function frame() {
  const t = now();
  if (mechs.length && phase !== 'setup' && phase !== 'final' && phase !== 'intro') {
    if (phase === 'drum' && t >= revealT) finishReveal();
    if (phase === 'revealed') drawFull(items[revealK], t);
    else if (stage >= FULL) ctx.drawImage(images[items[cur]], 0, 0, W, H);
    else { if (shown[cur] < 0) show(cur); mechs[cur].draw(ctx, t); }
  }
  requestAnimationFrame(frame);
}

/* ---------- carregar ---------- */
renderPlayerEdit(DEFAULT_PLAYERS);
$('startBtn').disabled = true;
let loaded = 0;
PEOPLE.forEach((r, i) => {
  const im = new Image();
  im.onload = () => {
    if (++loaded === PEOPLE.length) {
      $('startBtn').disabled = false; $('loadMsg').textContent = 'Dica: aperte F para tela cheia.';
      const s = loadSave();
      if (s && s.players && s.roundIdx > 0 && s.roundIdx < GAME.length) {
        $('resumeBtn').classList.remove('hidden'); $('resumeBtn').textContent = `Continuar jogo salvo (rodada ${s.roundIdx + 1})`;
      }
    }
  };
  im.onerror = () => { $('loadMsg').textContent = 'Erro ao carregar ' + r.img; };
  im.src = r.img; images[i] = im;
});
requestAnimationFrame(frame);
})();
