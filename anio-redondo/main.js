import { createStage } from './scene.js';
gsap.registerPlugin(ScrollTrigger, SplitText, ScrambleTextPlugin, Draggable, InertiaPlugin, MotionPathPlugin);

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE = matchMedia('(hover:hover) and (pointer:fine)').matches;
const clamp = gsap.utils.clamp;
const INK = '#16143a', PAPER = '#fff4e0';
const MESES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
const MES_L = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

/* ============ fechas ============ */
function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
    h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
    mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, mo - 1, da);
}
const today = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
const nextOf = fn => { const t = today(), y = t.getFullYear(); for (const yy of [y, y + 1, y + 2]) { const d = fn(yy); if (d >= t) return d; } };
const fmt = d => `${DIAS[d.getDay()]} ${d.getDate()} ${MES_L[d.getMonth()]}`;

/* ============ contenido ============ */
const WORLDS = [
  { key: 'verano', name: 'Verano', art: 'el verano', season: 'verano', kick: '21 dic → 20 mar', bg: '#ffcf33', acc: '#ff5a3c', fg: INK, tc: PAPER, month: 0, fx: 'sparkle', date: y => new Date(y, 11, 21), repeat: true,
    desc: 'Inicio del verano austral',
    cards: [['Se celebra', 'Las vacaciones: playa, cerros y noches largas que no terminan. El 21 de diciembre llega el día más largo del año.'], ['Se come', 'Sandía, helado, choclo asado y mote con huesillo bien frío.'], ['Dato', 'En Santiago y Buenos Aires hay más de 14 horas de luz en pleno solsticio de verano.']] },
  { key: 'pascua', name: 'Pascua', art: 'la Pascua', season: 'otoño', kick: 'fecha móvil · 22 mar – 25 abr', bg: '#cdb8ff', acc: '#ff6fa0', fg: INK, tc: '#ff8fb1', month: 3, fx: 'leaf', date: easter, repeat: false,
    desc: 'Domingo de Pascua',
    cards: [['Se celebra', 'Semana Santa cierra la cuaresma con el domingo de Resurrección. El huevo es símbolo de vida nueva.'], ['Se come', 'Huevos de chocolate escondidos por la casa, y rosca de Pascua en Argentina.'], ['Dato', 'Rapa Nui se llama Isla de Pascua porque el holandés Jacob Roggeveen llegó un domingo de Pascua de 1722.']] },
  { key: 'solsticio', name: 'Solsticio', art: 'el solsticio', season: 'invierno', kick: '21 jun · la noche más larga', bg: '#1d2a6b', acc: '#ffd23f', fg: PAPER, tc: '#9fd8ff', month: 5, fx: 'snow', date: y => new Date(y, 5, 21), repeat: true,
    desc: 'Noche más larga · We Tripantu / Inti Raymi',
    cards: [['Se celebra', 'Por esos días el pueblo mapuche celebra We Tripantu y en los Andes el Inti Raymi: el año nuevo, cuando el sol empieza a volver.'], ['Se come', 'Sopaipillas pasadas, chocolate caliente y sopas humeantes.'], ['Dato', 'En Santiago el sol sale y se pone con menos de 10 horas de luz ese día.']] },
  { key: 'halloween', name: 'Halloween', art: 'Halloween', season: 'primavera', kick: '31 oct · calabazas y flores', bg: '#ff8a1f', acc: '#7b3fe4', fg: INK, tc: '#7b3fe4', month: 9, fx: 'bat', date: y => new Date(y, 9, 31), repeat: true,
    desc: 'Noche de brujas',
    cards: [['Se celebra', 'Disfraces y “dulce o travesura”. Nació del Samhain celta, el fin de la cosecha, al otro lado del mundo y de las estaciones.'], ['Se come', 'Dulces a montones, calabaza asada y pan de calabaza.'], ['Dato', 'En Chile el 31 de octubre es feriado: Día de las Iglesias Evangélicas y Protestantes.']] },
  { key: 'navidad', name: 'Navidad', art: 'la Navidad', season: 'verano', kick: '25 dic · con calor', bg: '#e63946', acc: '#ffd23f', fg: PAPER, tc: '#ffd23f', month: 11, fx: 'confetti', date: y => new Date(y, 11, 25), repeat: true,
    desc: 'Nochebuena el 24, Navidad el 25',
    cards: [['Se celebra', 'Nochebuena el 24: mesa larga, brindis a medianoche, fuegos artificiales y un árbol con gafas de sol.'], ['Se come', 'Pan de Pascua, pan dulce, sidra, helado y ensalada rusa.'], ['Dato', 'Papá Noel se llama Viejito Pascuero en Chile y reparte regalos con 30 °C. El año se cierra donde empezó.']] }
];

/* ============ arte de fondo (SVG generativo) ============ */
function rng(seed) { return () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296; }
const SW = 'stroke="#16143a" stroke-width="4" stroke-linejoin="round"';
const wave = (y, amp, color, cls) => { let d = `M0 900L0 ${y}`; for (let x = 0; x <= 3200; x += 25) d += `L${x} ${(y + Math.sin(x / 400 * Math.PI * 2) * amp).toFixed(1)}`; return `<g class="${cls}"><path d="${d}L3200 900Z" fill="${color}" ${SW}/></g>`; };
function hills(seed, y, amp, color, extra = '') {
  const r = rng(seed); const pts = Array.from({ length: 12 }, (_, i) => [i * 150, y + (r() - .5) * 2 * amp]);
  let d = `M-50 900L-50 ${pts[0][1]}`; pts.forEach((p, i) => { const n = pts[i + 1] || [1700, p[1]]; d += `Q${p[0]} ${p[1]} ${(p[0] + n[0]) / 2} ${(p[1] + n[1]) / 2}`; });
  return `<path d="${d}L1700 900Z" fill="${color}" ${SW}/>${extra}`;
}
function mountains(seed, y, h, color, snow) {
  const r = rng(seed); const pk = []; let x = -60; while (x < 1700) { pk.push([x, y - h * (.45 + r() * .55)]); x += 120 + r() * 140; pk.push([x - 60, y - h * .12 * r()]); x += 60; }
  let d = `M-60 900L-60 ${y}`; pk.forEach(p => d += `L${p[0].toFixed(0)} ${p[1].toFixed(0)}`); d += 'L1700 900Z';
  let caps = ''; if (snow) pk.forEach((p, i) => { if (p[1] < y - h * .7 && i && pk[i + 1]) { const a = pk[i - 1], b = pk[i + 1], k = .3; caps += `<path d="M${p[0]} ${p[1]}L${(p[0] + (a[0] - p[0]) * k).toFixed(0)} ${(p[1] + (a[1] - p[1]) * k).toFixed(0)}L${p[0] - 8} ${p[1] + 34}L${p[0] + 12} ${p[1] + 24}L${(p[0] + (b[0] - p[0]) * k).toFixed(0)} ${(p[1] + (b[1] - p[1]) * k).toFixed(0)}Z" fill="#fff4e0" stroke="#16143a" stroke-width="3" stroke-linejoin="round"/>`; } });
  return `<path d="${d}" fill="${color}" ${SW}/>${caps}`;
}
const star4 = (x, y, s, c) => `<path d="M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}Z" fill="${c}"/>`;
const cloud = (x, y, s, c = PAPER) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 40Q-10 10 25 12Q35-18 75 0Q110-10 118 30Q140 40 118 58L8 58Q-14 56 0 40Z" fill="${c}" stroke="#16143a" stroke-width="${4 / s}" stroke-linejoin="round"/></g>`;
const clouds = (seed, n, y0, y1, c) => { const r = rng(seed); let s = ''; for (let i = 0; i < n; i++) { const x = r() * 1600, y = y0 + r() * (y1 - y0), sc = .8 + r() * 1.2; s += cloud(x, y, sc, c) + cloud(x + 1600, y, sc, c); } return `<g class="drift">${s}</g>`; };
function dots(seed, n, yMin, yMax, cols) { const r = rng(seed); let s = ''; for (let i = 0; i < n; i++) { const x = r() * 1600, y = yMin + r() * (yMax - yMin); s += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${4 + r() * 5}" fill="${cols[i % cols.length]}" stroke="#16143a" stroke-width="2.5"/>`; } return s; }
function palm(x, y, s = 1, lean = 1) {
  let f = ''; for (let i = 0; i < 7; i++) { const a = -160 + i * 50 + (lean * 8); f += `<path d="M0 0Q60 -50 130 -10Q60 -20 0 0Z" transform="rotate(${a}) scale(1.1)" fill="${i % 2 ? '#1f8a4c' : '#2aa35a'}" stroke="#16143a" stroke-width="3.5" stroke-linejoin="round"/>`; }
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0Q${40 * lean} -160 ${lean * 20} -300" fill="none" stroke="#16143a" stroke-width="30" stroke-linecap="round"/><path d="M0 0Q${40 * lean} -160 ${lean * 20} -300" fill="none" stroke="#9a6a35" stroke-width="20" stroke-linecap="round"/><g transform="translate(${lean * 20} -300)">${f}</g></g>`;
}
function bareTree(x, y, s = 1, flip = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s * flip} ${s})" fill="none" stroke="#16143a" stroke-linecap="round" stroke-linejoin="round"><path d="M0 0Q-8 -80 4 -150Q10 -230 -10 -290" stroke-width="26"/><path d="M2 -120Q60 -170 110 -250" stroke-width="16"/><path d="M-2 -180Q-70 -210 -110 -290" stroke-width="14"/><path d="M70 -190Q120 -200 160 -170" stroke-width="9"/><path d="M-60 -200Q-120 -190 -150 -230" stroke-width="9"/><path d="M0 -290Q30 -340 10 -380" stroke-width="10"/></g>`;
}
function house(x, y, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})" fill="#16143a"><rect x="-70" y="-120" width="140" height="120"/><path d="M-90 -118L0 -210L90 -118Z"/><rect x="60" y="-220" width="22" height="60"/><rect x="-40" y="-90" width="24" height="30" fill="#ffd23f"/><rect x="16" y="-90" width="24" height="30" fill="#ffd23f"/><rect x="-12" y="-40" width="24" height="40" fill="#ffd23f"/></g>`;
}
function lights(y = 40) {
  let d = '', b = ''; const cols = ['#ffd23f', '#2ec4b6', '#ff8fb1', '#fff4e0', '#9fd8ff'];
  for (let s = 0; s < 4; s++) { const x0 = s * 400 - 20, p = t => [x0 + 420 * t, y + 150 * 4 * t * (1 - t) * .9 + (t * 3 % 1 ? 0 : 0)]; for (let i = 0; i <= 12; i++) { const t = i / 12, [px, py] = p(t); d += (i ? 'L' : 'M') + px.toFixed(0) + ' ' + py.toFixed(0); if (i > 0 && i < 12) b += `<circle cx="${px.toFixed(0)}" cy="${(py + 16).toFixed(0)}" r="11" fill="${cols[(i + s) % 5]}" stroke="#16143a" stroke-width="3" class="bulb"/>`; } d += 'M0 0'; }
  return `<path d="${d}" fill="none" stroke="#16143a" stroke-width="4"/>${b}`;
}
function umbrella(x, y) {
  return `<g transform="translate(${x} ${y})"><path d="M0 0L-8 -190" stroke="#16143a" stroke-width="10" stroke-linecap="round"/><path d="M-170 -170Q-8 -300 160 -170Q80 -190 -8 -170Q-90 -190 -170 -170Z" fill="#ff5a3c" stroke="#16143a" stroke-width="5" stroke-linejoin="round"/><path d="M-8 -170Q-20 -250 -60 -262M-8 -170Q40 -250 110 -240" fill="none" stroke="#fff4e0" stroke-width="12" stroke-linecap="round"/></g>`;
}
const stars = (seed, n) => { const r = rng(seed); let s = ''; for (let i = 0; i < n; i++) s += `<g class="tw" style="animation-delay:${(r() * 3).toFixed(1)}s">${i % 3 ? `<circle cx="${(r() * 1600).toFixed(0)}" cy="${(r() * 520).toFixed(0)}" r="${1.5 + r() * 2.5}" fill="#fff4e0"/>` : star4(Math.round(r() * 1600), Math.round(r() * 480), 8 + r() * 10, '#ffd23f')}</g>`; return s; };

const ART = [
  () => clouds(3, 4, 120, 380, PAPER) + wave(640, 14, '#00a6a6', 'waveB') + wave(700, 18, '#007f8c', 'waveA') + `<path d="M-50 900L-50 800Q400 740 800 790T1700 770L1700 900Z" fill="#ffe3a1" ${SW}/>` + umbrella(1280, 780),
  () => clouds(7, 3, 100, 300, PAPER) + hills(2, 640, 36, '#a8e0b5') + [[210, 610, '#ff8a1f'], [1330, 600, '#e8452c'], [1470, 626, '#ffcf33']].map(([x, y, c]) => `<rect x="${x - 6}" y="${y}" width="12" height="60" fill="#16143a"/><circle cx="${x}" cy="${y - 10}" r="44" fill="${c}" ${SW}/>`).join('') + hills(5, 730, 34, '#6cc79a') + hills(9, 820, 24, '#3fae7a', dots(4, 26, 780, 880, ['#ff8fb1', '#fff4e0', '#ffd23f'])),
  () => stars(11, 36) + mountains(4, 700, 340, '#2f3f94', true) + mountains(8, 790, 250, '#4558b8', true) + hills(3, 850, 18, '#101a4a'),
  () => `<circle cx="300" cy="230" r="120" fill="#fff4e0" ${SW}/><circle cx="270" cy="200" r="22" fill="#ffe3a1"/><circle cx="340" cy="260" r="14" fill="#ffe3a1"/>` + hills(6, 700, 28, '#3b1d6e') + house(1180, 700, 1.1) + bareTree(220, 790, .9) + bareTree(1480, 800, .75, -1) + hills(10, 820, 22, '#2a1250', dots(3, 30, 800, 890, ['#ff8fb1', '#fff4e0', '#ffd23f'])),
  () => lights(30) + wave(610, 14, '#00a6a6', 'waveB') + `<path d="M-50 900L-50 740Q300 690 700 740T1700 720L1700 900Z" fill="#ffd9a0" ${SW}/>` + palm(200, 760, 1, 1) + palm(1420, 790, .9, -1) + `<path d="M-50 900L-50 830Q400 800 900 840T1700 820L1700 900Z" fill="#f2b974" ${SW}/>`
];

/* ============ audio ============ */
let actx;
function tone(f, d = .6, type = 'sine', v = .1, when = 0, slide) {
  const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + when;
  o.type = type; o.frequency.setValueAtTime(f, t); slide && o.frequency.exponentialRampToValueAtTime(slide, t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(actx.destination); o.start(t); o.stop(t + d + .05);
}
function sfx(i) {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (i === 0) [880, 1320, 1760, 2349].forEach((f, k) => tone(f, .5, 'sine', .08, k * .07));
    if (i === 1) tone(900, .16, 'sine', .22, 0, 220);
    if (i === 2) [659, 988, 1319].forEach((f, k) => tone(f, 1.4, 'triangle', .07, k * .16));
    if (i === 3) { tone(110, .9, 'sawtooth', .07, 0, 55); tone(116, .9, 'sawtooth', .05, 0, 58); }
    if (i === 4) [2093, 3136, 4699].forEach((f, k) => tone(f, 1.2 - k * .2, 'sine', .1 / (k + 1)));
  } catch (e) {}
}

/* ============ DOM del escenario ============ */
const stageEl = $('#stage'), root = document.documentElement, hudTop = $('.hud-top');
const bgsEl = $('#bgs');
WORLDS.forEach((w, i) => { const d = document.createElement('div'); d.className = 'bg'; d.style.background = w.bg; d.innerHTML = `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice">${ART[i]()}</svg>`; bgsEl.append(d); });
const bgs = $$('.bg', bgsEl);
const style = document.createElement('style'); style.textContent = '.tw{animation:tw 2.4s ease-in-out infinite}@keyframes tw{50%{opacity:.25}}.bulb{animation:bl 1.6s ease-in-out infinite}@keyframes bl{50%{opacity:.55}}@media (prefers-reduced-motion:reduce){.tw,.bulb{animation:none}}'; document.head.append(style);

const titlesEl = $('#titles');
WORLDS.forEach(w => { const h = document.createElement('div'); h.className = 'world-title display'; h.style.setProperty('--tc', w.tc); h.textContent = w.name; titlesEl.append(h); });
const titles = $$('.world-title');

const cardsEl = $('#cards');
const cardsets = WORLDS.map((w, i) => {
  const s = document.createElement('div'); s.className = 'cardset';
  s.innerHTML = w.cards.map((c, k) => `<article class="card c${k + 1}" style="--cc:${w.acc === '#ffd23f' ? '#ff5a3c' : w.acc}"><h3>${c[0]}</h3><p>${c[1]}</p></article>`).join('');
  cardsEl.append(s); return s;
});

const monthsEl = $('#months');
MESES.forEach(m => { const s = document.createElement('span'); s.textContent = m; monthsEl.append(s); });
const mk = document.createElement('span'); mk.className = 'mk'; monthsEl.append(mk);
const monthSpans = $$('span:not(.mk)', monthsEl);

const tl = $('#tl');
WORLDS.forEach((w, i) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.i = i; b.innerHTML = `<i></i><span>${w.name}</span>`; b.addEventListener('click', () => jumpTo(i)); tl.append(b); });
const tlBtns = $$('button', tl);

$('#fallback').innerHTML = WORLDS.map((w, i) => `<span style="grid-area:1/1;display:none">${['☀️', '🐰', '🌙', '🎃', '🎄'][i]}</span>`).join('');

/* ============ cursor ============ */
if (FINE) {
  const cur = $('.cursor'), dot = $('i', cur);
  const qx = gsap.quickTo(cur, 'x', { duration: .22, ease: 'power3' }), qy = gsap.quickTo(cur, 'y', { duration: .22, ease: 'power3' });
  addEventListener('pointermove', e => { qx(e.clientX); qy(e.clientY); });
  document.addEventListener('pointerover', e => {
    const t = e.target.closest('[data-label],.cal-row,.pal,.sticker,#gl');
    cur.classList.toggle('big', !!t);
    dot.textContent = t ? (t.dataset.label || (t.id === 'gl' ? 'clic' : t.classList.contains('cal-row') ? 'ir' : t.classList.contains('pal') ? 'pegar' : t.classList.contains('sticker') ? 'lanza' : '')) : '';
  });
}

/* ============ partículas 2D ============ */
const fxCv = $('#fx'), fx = fxCv.getContext('2d');
let FW = 0, FH = 0; const parts = []; let fxType = 'sparkle', spawnAcc = 0;
const rnd = gsap.utils.random;
function drawStar4(c, s) { c.beginPath(); c.moveTo(0, -s); c.quadraticCurveTo(0, 0, s, 0); c.quadraticCurveTo(0, 0, 0, s); c.quadraticCurveTo(0, 0, -s, 0); c.quadraticCurveTo(0, 0, 0, -s); c.closePath(); }
const DRAW = {
  sparkle(c, p) { drawStar4(c, p.s * (.7 + .3 * Math.sin(p.age * 6 + p.ph))); c.fillStyle = p.c; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke(); },
  leaf(c, p) { const s = p.s; c.beginPath(); c.moveTo(0, -s); c.quadraticCurveTo(s * .9, -s * .2, 0, s); c.quadraticCurveTo(-s * .9, -s * .2, 0, -s); c.fillStyle = p.c; c.fill(); c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke(); c.beginPath(); c.moveTo(0, -s * .6); c.lineTo(0, s * 1.15); c.stroke(); },
  snow(c, p) { c.beginPath(); c.arc(0, 0, p.s, 0, 7); c.fillStyle = p.c; c.fill(); },
  ember(c, p) { c.beginPath(); c.arc(0, 0, p.s, 0, 7); c.fillStyle = p.c; c.fill(); },
  bat(c, p) {
    const s = p.s, f = .35 + .65 * Math.abs(Math.sin(p.age * 11 + p.ph)); c.fillStyle = '#2a1250'; c.strokeStyle = INK; c.lineWidth = 2;
    [1, -1].forEach(d => { c.save(); c.scale(d, 1); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(s * .6, -s * .9 * f, s * 1.3, -s * .25 * f); c.quadraticCurveTo(s * 1.0, s * .1, s * .75, s * .3); c.quadraticCurveTo(s * .5, s * .1, s * .32, s * .38); c.quadraticCurveTo(s * .15, s * .12, 0, s * .3); c.closePath(); c.fill(); c.restore(); });
    c.beginPath(); c.ellipse(0, s * .1, s * .2, s * .32, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(-s * .16, -s * .15); c.lineTo(-s * .1, -s * .42); c.lineTo(-s * .02, -s * .2); c.moveTo(s * .16, -s * .15); c.lineTo(s * .1, -s * .42); c.lineTo(s * .02, -s * .2); c.fill();
  },
  confetti(c, p) {
    c.fillStyle = p.c; c.strokeStyle = INK; c.lineWidth = 2; c.scale(1, Math.cos(p.age * 5 + p.ph));
    if (p.k === 0) { c.fillRect(-p.s * .5, -p.s * .8, p.s, p.s * 1.6); c.strokeRect(-p.s * .5, -p.s * .8, p.s, p.s * 1.6); }
    else if (p.k === 1) { c.beginPath(); c.arc(0, 0, p.s * .6, 0, 7); c.fill(); c.stroke(); }
    else { drawStar4(c, p.s); c.fill(); c.stroke(); }
  }
};
const COLS = { sparkle: [PAPER, '#ff5a3c', '#ffffff'], leaf: ['#ff8a1f', '#e8452c', '#c2751a', '#ffcf33'], snow: ['#fff4e0'], ember: ['#ff8a1f', '#ffd23f'], bat: [INK], confetti: ['#ffd23f', '#2ec4b6', '#ff8fb1', PAPER, '#9fd8ff', '#7b3fe4'] };
function spawn(type, x, y, burst) {
  if (parts.length > 170) return;
  const cols = COLS[type]; const p = { type, c: cols[(Math.random() * cols.length) | 0], x, y, age: 0, ph: Math.random() * 6, rot: 0, vr: 0, vx: 0, vy: 0, life: rnd(4, 8), s: 10, k: (Math.random() * 3) | 0, sway: rnd(10, 40) };
  if (type === 'sparkle') { p.s = rnd(7, 15); p.vy = rnd(-26, -8); p.vx = rnd(-8, 8); p.life = rnd(2.5, 5); p.vr = rnd(-1, 1); }
  if (type === 'leaf') { p.s = rnd(11, 22); p.vy = rnd(50, 100); p.vr = rnd(-2.5, 2.5); p.life = 12; }
  if (type === 'snow') { p.s = rnd(2.5, 6.5); p.vy = rnd(35, 90); p.life = 14; }
  if (type === 'ember') { p.s = rnd(2, 4.5); p.vy = rnd(-70, -30); p.life = rnd(2, 4); }
  if (type === 'bat') { p.s = rnd(14, 26); p.vx = (x < 0 ? 1 : -1) * rnd(90, 170); p.vy = rnd(-20, 10); p.life = 20; }
  if (type === 'confetti') { p.s = rnd(6, 11); p.vy = rnd(70, 150); p.vr = rnd(-4, 4); p.life = 12; }
  if (burst) { const a = Math.random() * 6.283, v = rnd(160, 520); p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v - 120; p.life = rnd(1.2, 2.2); p.drag = 1.8; p.grav = 420; p.type = type === 'snow' ? 'confetti' : type === 'bat' ? 'bat' : type; p.c = (COLS[p.type] || cols)[(Math.random() * (COLS[p.type] || cols).length) | 0]; if (p.type === 'bat') p.vx = Math.cos(a) * v * .6; }
  parts.push(p);
}
function stepFx(dt) {
  if (!FW) return; fx.clearRect(0, 0, FW, FH);
  if (!RM) {
    spawnAcc += dt * ({ sparkle: 7, leaf: 5, snow: 22, bat: .7, confetti: 9 }[fxType] || 5);
    while (spawnAcc > 1) {
      spawnAcc--;
      if (fxType === 'sparkle') spawn('sparkle', rnd(0, FW), rnd(FH * .1, FH * .9));
      else if (fxType === 'bat') spawn('bat', Math.random() < .5 ? -40 : FW + 40, rnd(FH * .08, FH * .55));
      else if (fxType === 'snow' && Math.random() < .12) spawn('ember', rnd(0, FW), FH + 10);
      else spawn(fxType, rnd(0, FW), -30);
    }
  }
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.age += dt;
    if (p.age > p.life) { parts.splice(i, 1); continue; }
    if (p.drag) { p.vx *= Math.exp(-p.drag * dt); p.vy = p.vy * Math.exp(-p.drag * dt) + p.grav * dt; }
    p.x += (p.vx + (p.type === 'leaf' || p.type === 'snow' || p.type === 'confetti' ? Math.sin(p.age * 1.6 + p.ph) * p.sway : 0)) * dt; p.y += (p.vy + (p.type === 'bat' ? Math.sin(p.age * 3 + p.ph) * 40 : 0)) * dt; p.rot += p.vr * dt;
    if (p.y > FH + 60 || p.y < -80 || p.x < -90 || p.x > FW + 90) { if (p.age > .5) { parts.splice(i, 1); continue; } }
    const a = clamp(0, 1, Math.min(p.age / .35, (p.life - p.age) / .6));
    fx.save(); fx.globalAlpha = a * (p.type === 'snow' ? .9 : 1); fx.translate(p.x, p.y); fx.rotate(p.rot); (DRAW[p.type] || DRAW.snow)(fx, p); fx.restore();
  }
}

/* ============ escena 3D ============ */
const glCv = $('#gl');
const stage = createStage(glCv);
if (!stage.ok) stageEl.classList.add('nogl');
function resize() {
  const r = stageEl.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 1.75);
  if (stage.ok) stage.resize(r.width, r.height, dpr);
  FW = fxCv.width = Math.round(r.width); FH = fxCv.height = Math.round(r.height);
  fitTitles(); layout();
}
const SCALE = [.66, .78, .92, 1.0, .72], YOFF = [.28, .3, .28, .22, .5];

/* ---------- títulos ajustados al ancho ---------- */
let splits = [];
function fitTitles() {
  const W = stageEl.clientWidth, H = stageEl.clientHeight;
  titles.forEach(t => {
    t.style.fontSize = '100px'; t.style.visibility = 'hidden';
    const w = t.scrollWidth, size = Math.min(100 * (W * (W < 820 ? .84 : .86)) / w, H * (W < 820 ? .17 : .33));
    t.style.fontSize = size + 'px'; t.style.top = (W < 820 ? 52 : 67) + '%';
    if (splits.length && t._shown) t.style.visibility = 'visible';
  });
}

/* ============ conducción por scroll ============ */
let P = 0, SP = 0, T = 0, curW = -1, intro = RM ? 1 : 0;
let st;
const trans = k => { const x = clamp(0, 1, (T - (k - 1) - .5) / .4); return x * x * (3 - 2 * x); };
const easeOutBack = x => 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2);
const easeInCubic = x => x * x * x;
const MONTH_AT = WORLDS.map(w => w.month);
let diag = 1, monthF = 0, lastMonth = -1;

function layout() {
  const w = stageEl.clientWidth, h = stageEl.clientHeight; diag = Math.hypot(w, h) * 1.1;
}
function applyFrame(t) {
  T = SP * 4;
  for (let k = 1; k < 5; k++) { const R = trans(k) * diag; bgs[k].style.clipPath = R < 1 ? 'circle(0px at 50% 64%)' : R >= diag * .995 ? 'none' : `circle(${R.toFixed(0)}px at 50% 64%)`; }
  for (let j = 0; j < 4; j++) bgs[j].style.visibility = trans(j + 1) >= 1 ? 'hidden' : 'visible';
  hudTop.style.opacity = 1 - clamp(0, 1, SP * 28);
  let a = 0; for (let k = 1; k < 5; k++) if (trans(k) > .5) a = k;
  if (a !== curW) setWorld(a);
  if (stage.ok) {
    WORLDS.forEach((w, i) => {
      const en = i === 0 ? intro : trans(i), ex = i === 4 ? 0 : trans(i + 1), s = stage.state[i];
      s.s = (en < 1 ? easeOutBack(en) : 1) * (1 - easeInCubic(ex)) * SCALE[i] * (en <= 0 || ex >= 1 ? 0 : 1);
      s.yaw = (T - i) * .55 + (1 - en) * -3.2 + ex * 3.2 + (i === 2 ? -.2 : -.35) + (s.spin || 0);
      s.y = YOFF[i] + (1 - en) * -.9 + ex * .5;
    });
    stage.px += (px - stage.px) * .06; stage.py += (py - stage.py) * .06;
    stage.render(t);
  }
  // meses
  let mf = MONTH_AT[0]; for (let k = 1; k < 5; k++) mf = trans(k) > 0 ? MONTH_AT[k - 1] + (MONTH_AT[k] - MONTH_AT[k - 1]) * trans(k) : mf;
  if (trans(4) >= 1) mf = MONTH_AT[4];
  monthF = mf; const mi = Math.round(mf);
  if (mi !== lastMonth) { lastMonth = mi; monthSpans.forEach((s, i) => s.classList.toggle('on', i === mi)); }
  const y0 = monthSpans[0].offsetTop, y1 = monthSpans[11].offsetTop;
  mk.style.transform = `translateY(${(y0 + (y1 - y0) * mf / 11 + monthSpans[0].offsetHeight / 2 - 6).toFixed(1)}px)`;
  mk.style.top = '0';
}

/* ---------- cambio de mundo (texto, tarjetas, color) ---------- */
let kickBase = WORLDS.map(w => w.kick);
function setWorld(n) {
  const prev = curW; curW = n; const w = WORLDS[n];
  root.style.setProperty('--acc', w.acc); root.style.setProperty('--fg', w.fg); root.style.setProperty('--bg', w.bg);
  fxType = w.fx; parts.forEach(p => { if (p.type !== w.fx && p.type !== 'ember') p.life = Math.min(p.life, p.age + 1.4); });
  tlBtns.forEach((b, i) => b.classList.toggle('on', i === n));
  if (!splits.length) return;
  if (prev >= 0) {
    const old = splits[prev]; gsap.killTweensOf(old.chars);
    gsap.to(old.chars, { yPercent: -130, rotation: -12, duration: .4, stagger: .018, ease: 'power3.in', overwrite: true, onComplete: () => { if (curW !== prev) { titles[prev].style.visibility = 'hidden'; titles[prev]._shown = false; } } });
    const oc = cardsets[prev]; gsap.killTweensOf($$('.card', oc));
    gsap.to($$('.card', oc), { y: 60, opacity: 0, duration: .3, stagger: .04, ease: 'power2.in', overwrite: true, onComplete: () => { if (curW !== prev) oc.style.visibility = 'hidden'; } });
  }
  titles[n].style.visibility = 'visible'; titles[n]._shown = true;
  gsap.killTweensOf(splits[n].chars);
  gsap.fromTo(splits[n].chars, { yPercent: 130, rotation: 14 }, { yPercent: 0, rotation: 0, duration: .9, stagger: .05, ease: 'back.out(1.7)', delay: prev < 0 ? 0 : .25, overwrite: true });
  const cs = cardsets[n]; cs.style.visibility = 'visible'; const cc = $$('.card', cs); gsap.killTweensOf(cc);
  gsap.fromTo(cc, { y: 70, opacity: 0, rotation: (i) => [-8, 7, -6][i] }, { y: 0, opacity: 1, rotation: (i) => [-2.5, 2, -1.5][i], duration: .8, stagger: .12, ease: 'back.out(1.6)', delay: prev < 0 ? .5 : .5, overwrite: true });
  gsap.to('#hudSeason', { duration: .7, scrambleText: { text: w.season, chars: 'abcdefghijklmnopqrstuvwxyz', speed: .7 } });
  gsap.to('#hudKick', { duration: .8, scrambleText: { text: kickBase[n], chars: '0123456789→·', speed: .8 } });
  if (prev >= 0) for (let i = 0; i < 12; i++) spawn(w.fx === 'snow' ? 'confetti' : w.fx, rnd(FW * .2, FW * .8), rnd(FH * .3, FH * .6), true);
}
function jumpTo(i) {
  if (!st) return;
  const y = st.start + (i / 4) * (st.end - st.start) + (i === 0 ? 0 : 2);
  lenis ? lenis.scrollTo(y, { duration: 2.2, easing: x => 1 - Math.pow(1 - x, 4) }) : scrollTo(0, y);
}

/* ============ lenis ============ */
let lenis = null;
if (!RM) { lenis = new Lenis({ lerp: .09 }); lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => { const t = $(a.getAttribute('href')); if (!t) return; e.preventDefault(); lenis ? lenis.scrollTo(t, { duration: 1.8 }) : t.scrollIntoView(); }));

/* ============ interacción en el escenario ============ */
let px = 0, py = 0;
addEventListener('pointermove', e => { px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5; });
glCv.addEventListener('click', e => {
  const r = stageEl.getBoundingClientRect(), n = curW;
  sfx(n);
  if (stage.ok) { const s = stage.state[n]; gsap.timeline().to(s, { roll: .22, duration: .09 }).to(s, { roll: 0, duration: 1.4, ease: 'elastic.out(1,.18)' }); gsap.to(s, { spin: '+=6.283', duration: 1.4, ease: 'power4.out' }); }
  for (let i = 0; i < 30; i++) spawn(WORLDS[n].fx === 'snow' ? 'confetti' : WORLDS[n].fx === 'bat' ? 'confetti' : WORLDS[n].fx, e.clientX - r.left, e.clientY - r.top, true);
});

/* ============ ScrollTrigger principal ============ */
function buildScroll() {
  st = ScrollTrigger.create({ trigger: '#year', start: 'top top', end: () => '+=' + Math.round(innerHeight * (innerWidth < 820 ? 5 : 6.4)), pin: '#stage', scrub: true, anticipatePin: 1,
    onUpdate: s => { P = s.progress; if (P > .015) $('#hint').style.opacity = 0; else $('#hint').style.opacity = 1; } });
}
gsap.ticker.add((time, dt) => { SP += (P - SP) * (RM ? 1 : .1); applyFrame(time); stepFx(Math.min(dt / 1000, .05)); });

/* ============ cuenta atrás / calendario ============ */
const EVENTS = WORLDS.map((w, i) => ({ i, w, d: nextOf(w.date) }));
{
  const t0 = today(), upcoming = [...EVENTS].sort((a, b) => a.d - b.d)[0];
  const days = Math.round((upcoming.d - t0) / 864e5);
  $('#nextN').textContent = days; $('#nextT').textContent = days === 0 ? `¡Hoy es ${upcoming.w.art}!` : `${days === 1 ? 'día' : 'días'} para ${upcoming.w.art}`;
  $('.cal-count').style.background = upcoming.w.bg; if (['solsticio','navidad'].includes(upcoming.w.key)) $('.cal-count').style.color = PAPER; $('#calDays').textContent = days; $('#calName').textContent = upcoming.w.name; $('#calDate').textContent = `${fmt(upcoming.d)} · ${upcoming.w.desc}`;
  kickBase[1] = `${fmt(EVENTS[1].d)} · fecha móvil`;
  $('#calList').innerHTML = EVENTS.map(e => `<li class="cal-row ${['solsticio', 'navidad'].includes(e.w.key) ? 'dark' : ''}" tabindex="0" style="--rc:${e.w.bg}" data-i="${e.i}"><span class="n">0${e.i + 1}</span><span class="t">${e.w.name}</span><span class="d">${fmt(e.d)}${e.w.key === 'pascua' ? ' *' : ''}</span><span class="s">${e.w.season}</span><span class="go">↗</span></li>`).join('');
  $$('.cal-row').forEach(r => { const go = () => jumpTo(+r.dataset.i); r.addEventListener('click', go); r.addEventListener('keydown', e => { if (e.key === 'Enter') go(); }); });
}
$('#ics').addEventListener('click', () => {
  const pad = n => String(n).padStart(2, '0'), ds = d => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const ev = EVENTS.map(e => { const end = new Date(e.d); end.setDate(end.getDate() + 1); return ['BEGIN:VEVENT', `UID:${e.w.key}-${ds(e.d)}@anio-redondo`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${ds(e.d)}`, `DTEND;VALUE=DATE:${ds(end)}`, `SUMMARY:${e.w.name} (${e.w.season})`, `DESCRIPTION:${e.w.desc}`, ...(e.w.repeat ? ['RRULE:FREQ=YEARLY'] : []), 'END:VEVENT'].join('\r\n'); });
  const txt = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Anio Redondo//ES', 'CALSCALE:GREGORIAN', ...ev, 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/calendar' })); a.download = 'anio-redondo.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  gsap.fromTo('#ics i', { scale: 1.6, rotation: -8 }, { scale: 1, rotation: 0, duration: .8, ease: 'elastic.out(1,.4)' });
});
gsap.from('.cal-head h2', { yPercent: 40, opacity: 0, duration: 1, ease: 'power4.out', scrollTrigger: { trigger: '.cal', start: 'top 75%' } });
gsap.from('.cal-count', { scale: .6, rotate: -14, opacity: 0, duration: 1, ease: 'back.out(2)', scrollTrigger: { trigger: '.cal', start: 'top 65%' } });
gsap.from('.cal-row', { y: 50, opacity: 0, duration: .7, stagger: .09, ease: 'power3.out', scrollTrigger: { trigger: '.cal-list', start: 'top 85%' } });

/* ============ pegatinas ============ */
const thumbs = stage.ok ? stage.thumbs(420) : WORLDS.map((w, i) => { const c = document.createElement('canvas'); c.width = c.height = 420; const x = c.getContext('2d'); x.font = '300px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(['☀️', '🐰', '🌙', '🎃', '🎄'][i], 210, 230); return c; });
const board = $('#board'), pal = $('#stkPal'); let nStk = 0;
thumbs.forEach((c, i) => { const b = document.createElement('button'); b.className = 'pal'; b.type = 'button'; b.setAttribute('aria-label', `Pegar ${WORLDS[i].name}`); b.append(c.cloneNode()); b.firstChild.getContext('2d').drawImage(c, 0, 0); b.addEventListener('click', () => addSticker(i)); pal.append(b); });
function addSticker(i, at) {
  if (nStk > 36) return;
  const el = document.createElement('div'); el.className = 'sticker'; const cv = thumbs[i].cloneNode(); cv.getContext('2d').drawImage(thumbs[i], 0, 0); el.append(cv); board.append(el); nStk++;
  const W = board.clientWidth, H = board.clientHeight, s = el.offsetWidth;
  const x = at ? at[0] : rnd(0, Math.max(0, W - s)), y = at ? at[1] : rnd(0, Math.max(0, H - s));
  gsap.set(el, { x, y, rotation: rnd(-25, 25) });
  gsap.from(el, { scale: 0, rotation: '+=140', duration: .8, ease: 'back.out(2.2)' });
  Draggable.create(el, { type: 'x,y', bounds: board, inertia: true, edgeResistance: .8, zIndexBoost: true,
    onPress() { gsap.to(el, { scale: 1.14, duration: .25, ease: 'back.out(3)' }); },
    onDrag() { gsap.to(el, { rotation: clamp(-40, 40, this.deltaX * 2.4), duration: .3, overwrite: 'auto' }); },
    onThrowUpdate() { gsap.to(el, { rotation: clamp(-40, 40, this.getVelocity('x') / 36), duration: .3, overwrite: 'auto' }); },
    onRelease() { gsap.to(el, { scale: 1, duration: .5, ease: 'back.out(2)' }); },
    onThrowComplete() { gsap.to(el, { rotation: rnd(-14, 14), duration: .7, ease: 'elastic.out(1,.4)' }); } });
  el.addEventListener('dblclick', () => { Draggable.get(el)?.kill(); gsap.to(el, { scale: 0, rotation: '+=120', duration: .4, ease: 'back.in(2)', onComplete: () => { el.remove(); nStk--; } }); });
}
$('#stkClear').addEventListener('click', () => $$('.sticker', board).forEach((el, k) => gsap.to(el, { scale: 0, rotation: '+=160', duration: .45, delay: k * .03, ease: 'back.in(2)', onComplete: () => { Draggable.get(el)?.kill(); el.remove(); nStk--; } })));
ScrollTrigger.create({ trigger: board, start: 'top 75%', once: true, onEnter: () => [0, 3, 4, 1, 2].forEach((i, k) => gsap.delayedCall(k * .18, () => addSticker(i))) });
gsap.from('.stk-head h2', { yPercent: 40, opacity: 0, duration: 1, ease: 'power4.out', scrollTrigger: { trigger: '.stk', start: 'top 75%' } });

/* ============ footer ============ */
{
  const tr = $('.foot-track'); tr.innerHTML = [...MESES, ...MESES].map(m => `<span>${m} ✺</span>`).join('').repeat(2);
  if (!RM) gsap.to(tr, { x: () => -tr.scrollWidth / 2, duration: 40, ease: 'none', repeat: -1 });
  const fs = new SplitText('#footBig', { type: 'words,chars', wordsClass: 'wd', charsClass: 'ch' });
  gsap.from(fs.chars, { yPercent: 110, rotation: 8, duration: .9, ease: 'back.out(1.6)', stagger: .025, scrollTrigger: { trigger: '.foot', start: 'top 70%' } });
  fs.chars.forEach(c => c.addEventListener('pointerenter', () => gsap.fromTo(c, { yPercent: 0, rotation: 0 }, { yPercent: -14, rotation: rnd(-9, 9), duration: .25, yoyo: true, repeat: 1, ease: 'power2.out', overwrite: true })));
  $('#up').addEventListener('click', () => lenis ? lenis.scrollTo(0, { duration: 6, easing: x => x }) : scrollTo(0, 0));
  if (FINE) { const up = $('#up'), mx = gsap.quickTo(up, 'x', { duration: .5, ease: 'power3' }), my = gsap.quickTo(up, 'y', { duration: .5, ease: 'power3' }); addEventListener('pointermove', e => { const r = up.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2); if (Math.hypot(dx, dy) < 140) { mx(dx * .35); my(dy * .35); } else { mx(0); my(0); } }); }
}

/* ============ arranque ============ */
async function boot() {
  try { await document.fonts.load('100px Bagel'); await document.fonts.ready; } catch (e) {}
  titles.forEach(t => { t.style.visibility = 'hidden'; });
  fitTitles();
  splits = titles.map(t => new SplitText(t, { type: 'chars', charsClass: 'ch' }));
  buildScroll(); resize();
  addEventListener('resize', () => { resize(); });
  ScrollTrigger.refresh();
}
const ready = boot();
const loader = $('.loader');
function start() {
  curW = -1; setWorld(0);
  if (!RM) {
    gsap.to({}, { duration: 0 });
    const o = { v: 0 }; gsap.to(o, { v: 1, duration: 1.5, ease: 'power2.out', onUpdate: () => { intro = o.v; } });
    gsap.from('.hud-top > *, .nav > *, .tl, .months', { opacity: 0, y: 20, duration: .8, stagger: .08, ease: 'power3.out', delay: .5 });
  }
}
if (RM) { loader.classList.add('done'); ready.then(start); }
else {
  lenis && lenis.stop();
  const o = { v: 0 }; let last = -1;
  const bgc = WORLDS.map(w => w.bg);
  gsap.timeline()
    .to(o, { v: 1, duration: 1.8, ease: 'none', onUpdate() {
      const m = Math.min(11, Math.floor(o.v * 12)); if (m !== last) { last = m; $('#loadMonth').textContent = MESES[m]; loader.style.background = bgc[m % 5]; }
      $('.loader-bar i').style.transform = `scaleX(${o.v})`;
    } })
    .add(() => ready.then(() => { start(); }), '+=.05')
    .to(loader, { yPercent: -100, duration: .95, ease: 'power4.inOut', delay: .15, onComplete() { loader.classList.add('done'); lenis && lenis.start(); } });
}
