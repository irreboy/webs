import { MUG3D } from './mug3d.js';
import { Vector3 } from 'three';
/* Tazas — orquestación de motion. GSAP + ScrollTrigger + SplitText + DrawSVG + Scramble + Draggable/Inertia + MotionPath + Lenis */
gsap.registerPlugin(ScrollTrigger, SplitText, DrawSVGPlugin, ScrambleTextPlugin, Draggable, InertiaPlugin, MotionPathPlugin);

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE = matchMedia('(hover:hover) and (pointer:fine)').matches;
const { TYPES, PALETTE, LIQUIDS, render, mount } = MUGS;

/* ---------- utilidades ---------- */
// Cambia el esmalte de una taza interpolando colores (las variables CSS no se interpolan solas).
function glaze(svg, g, g2, dur = .6) {
  const f1 = svg._g || getComputedStyle(svg).getPropertyValue('--glaze').trim() || g;
  const f2 = svg._g2 || getComputedStyle(svg).getPropertyValue('--glaze2').trim() || g2;
  const i1 = gsap.utils.interpolate(f1, g), i2 = gsap.utils.interpolate(f2, g2);
  const p = { t: 0 };
  svg._g = g; svg._g2 = g2;
  gsap.to(p, { t: 1, duration: dur, ease: 'power2.out', overwrite: 'auto', onUpdate() {
    svg.style.setProperty('--glaze', i1(p.t)); svg.style.setProperty('--glaze2', i2(p.t));
  } });
}

// Vapor: tres hilos que se dibujan, suben y se disuelven + turbulencia viva.
function steam(svg) {
  if (RM) { gsap.set($$('.steam', svg), { opacity: .5 }); return []; }
  const tls = $$('.steam', svg).map((p, i) => {
    const tl = gsap.timeline({ repeat: -1, delay: i * .85 });
    tl.fromTo(p, { drawSVG: '0% 0%', opacity: 0, y: 8 }, { drawSVG: '0% 100%', opacity: .8, y: 0, duration: 1.5, ease: 'sine.out' })
      .to(p, { drawSVG: '100% 100%', opacity: 0, y: -22, duration: 1.7, ease: 'sine.in' });
    return tl;
  });
  const turb = $('.turb', svg);
  if (turb) tls.push(gsap.to(turb, { attr: { baseFrequency: '0.02 0.05' }, duration: 4.5, yoyo: true, repeat: -1, ease: 'sine.inOut' }));
  return tls;
}

/* ---------- Adaptador: tazas 3D (WebGL) con respaldo SVG ---------- */
const GL = MUG3D.ok;
GL && MUG3D.preload();
function mugView(el, kind, o = {}) {
  if (GL) return MUG3D.mount(el, { kind, ...o });
  const k = kind === 'gingerbread' ? 'clasica' : kind;
  const v = { el, o: { kind: k, g: '#e8502c', g2: '#f1e8d8', ...o }, state: { yaw: 0, pitch: 0, roll: 0, scale: 1, y: 0, steam: 1 }, fallback: true, frameCbs: [] };
  const draw = () => {
    v.svg = mount(el, v.o.kind, { g: v.o.g, g2: v.o.g2, pattern: v.o.pattern, text: v.o.text, liquid: v.o.liquid, steam: !!o.steam });
    v.canvas = v.svg; v.svg._g = v.o.g; v.svg._g2 = v.o.g2; o.steam && steam(v.svg);
  };
  draw();
  v.build = kind => { v.o.kind = kind === 'gingerbread' ? 'clasica' : kind; draw(); };
  v.setOptions = p => { const old = JSON.stringify([v.o.pattern, v.o.text]); Object.assign(v.o, p); if (JSON.stringify([v.o.pattern, v.o.text]) !== old) draw(); else { v.svg.style.setProperty('--liquid', v.o.liquid); } };
  v.tweenColors = (g, g2, d) => { v.o.g = g; v.o.g2 = g2; glaze(v.svg, g, g2, d); };
  v.project = () => null; v.onFrame = () => {};
  gsap.ticker.add(() => gsap.set(v.svg, { rotation: v.state.roll * 57.3, scale: v.state.scale, y: v.state.y * 60 }));
  return v;
}

/* ---------- Lenis (scroll suave) ---------- */
let lenis = null;
if (!RM) {
  lenis = new Lenis({ lerp: .09 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const t = $(a.getAttribute('href')); if (!t) return;
  e.preventDefault();
  lenis ? lenis.scrollTo(t, { duration: 1.8, easing: x => 1 - Math.pow(1 - x, 4) }) : t.scrollIntoView();
}));

/* ---------- cursor ---------- */
if (FINE) {
  const cur = $('.cursor'), lab = $('span', cur);
  const qx = gsap.quickTo(cur, 'x', { duration: .25, ease: 'power3' }), qy = gsap.quickTo(cur, 'y', { duration: .25, ease: 'power3' });
  addEventListener('pointermove', e => { qx(e.clientX); qy(e.clientY); });
  document.addEventListener('pointerover', e => {
    const t = e.target.closest('[data-cursor]');
    cur.classList.toggle('big', !!t);
    lab.textContent = t ? t.dataset.cursor : '';
  });
}

/* ---------- construcción de DOM dinámico ---------- */
// Hero
const hero = mugView($('#heroMug'), 'gingerbread', { steam: 1, steamColor: '#a8978a', steamOpacity: .13, elev: 11, yaw: -.35, yShift: -.1 });
const hy = { m: -.35, s: 0 };
hero.onFrame && hero.onFrame(v => { v.state.yaw = hy.m + hy.s + Math.sin(performance.now() / 1800) * .07; });
$('.hero').style.setProperty('--blob', PALETTE[0].g);
const heroSw = $('#heroSwatches');
PALETTE.forEach((c, i) => {
  const b = document.createElement('button');
  b.className = 'sw'; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', c.name);
  b.setAttribute('aria-checked', i === 0); b.style.background = c.g; b.style.color = '#1d130e';
  b.addEventListener('click', () => {
    $$('.sw', heroSw).forEach(x => x.setAttribute('aria-checked', x === b));
    $('.hero').style.setProperty('--blob', c.g);
    gsap.fromTo('.hero-blob', { scale: .86 }, { scale: 1, duration: 1.1, ease: 'elastic.out(1,.45)' });
  });
  heroSw.append(b);
});

// Marquee
$$('.marq-track').forEach(tr => {
  const w = tr.dataset.words.split('✺').map(s => s.trim()).filter(Boolean);
  const html = (w.join(' ✺ ') + ' ✺ ').split(' ').map(s => `<span>${s}</span>`).join('');
  tr.innerHTML = html + html;
  tr.parentNode.append(tr.cloneNode(true));
});

// Anatomía
const anatView = mugView($('#anatMug'), 'gingerbread', { elev: 9, yaw: -.5, yShift: -.02 });
// puntos 3D en coordenadas del modelo original de Meshy
const STEPS = [
  { t: 'Labio',   p: 'Donde empieza todo. El borde rojo, de grosor generoso, conserva el calor y se siente amable al primer sorbo.', pt: [.2, .78, .6],   a: [870, 70],  side: 'r' },
  { t: 'Asa',     p: 'La invención que separa tus dedos del fuego. Aquí es un anillo ancho con lunares blancos: cabe un dedo, o cuatro.', pt: [.93, .3, 0],     a: [870, 280], side: 'r' },
  { t: 'Cuerpo',  p: 'Un barril redondeado, pensado para abrazarlo con las dos manos. Las paredes gruesas guardan el calor más tiempo.', pt: [-.7, .1, .45],  a: [130, 130], side: 'l' },
  { t: 'Relieve', p: 'La galleta está modelada en alto relieve: la silueta se siente con el dedo antes de verse.',                       pt: [-.22, .12, .76], a: [130, 300], side: 'l' },
  { t: 'Pie',     p: 'La base roja con puntos: el ancla visual de la taza y la zona que toca la mesa cuando la dejas.',                   pt: [-.52, -.68, .5], a: [130, 470], side: 'l' }
];
const aSvg = $('.anat-lines'), aLab = $('.anat-labels'), aStage = $('#anatStage');
STEPS.forEach((s, i) => {
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('pathLength', 1); path.setAttribute('d', `M${s.a[0]} ${s.a[1]}L${s.a[0]} ${s.a[1]}`);
  const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  dot.setAttribute('r', 0); dot.setAttribute('cx', 500); dot.setAttribute('cy', 270);
  aSvg.append(path, dot);
  const l = document.createElement('span');
  l.className = 'anat-label ' + s.side; l.innerHTML = `<i>0${i + 1}</i>${s.t}`;
  l.style.top = (s.a[1] / 540 * 100) + '%';
  aLab.append(l);
  s.path = path; s.dot = dot; s.label = l;
});
// cada frame, los puntos siguen a la taza en 3D
anatView.onFrame && anatView.onFrame(() => {
  if (!anatView.project) return;
  const sr = aStage.getBoundingClientRect();
  STEPS.forEach(s => {
    const P = anatView.project(new Vector3(...s.pt));
    if (!P) return;
    const x = (P.x - sr.left) / sr.width * 1000, y = (P.y - sr.top) / sr.height * 540;
    s.path.setAttribute('d', `M${x.toFixed(1)} ${y.toFixed(1)}L${s.a[0]} ${s.a[1]}`);
    s.dot.setAttribute('cx', x.toFixed(1)); s.dot.setAttribute('cy', y.toFixed(1));
  });
});
let curStep = -1;
function setStep(n) {
  if (n === curStep) return; curStep = n;
  STEPS.forEach((s, i) => {
    const on = i <= n;
    gsap.to(s.path, { strokeDashoffset: on ? 0 : 1, duration: .7, ease: 'power2.inOut', overwrite: 'auto' });
    gsap.to(s.dot, { attr: { r: on ? (i === n ? 10 : 6) : 0 }, duration: .5, ease: 'back.out(3)', overwrite: 'auto' });
    gsap.to(s.label, { opacity: on ? (i === n ? 1 : .45) : 0, x: on ? 0 : (s.side === 'r' ? -12 : 12), duration: .5, overwrite: 'auto' });
  });
  $('#anatN').textContent = `0${n + 1} / 05`;
  gsap.to('#anatT', { duration: .6, scrambleText: { text: STEPS[n].t, chars: 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ', speed: .7 } });
  gsap.to('#anatP', { duration: .9, scrambleText: { text: STEPS[n].p, chars: 'lowerCase', speed: 1.4, revealDelay: .1 } });
}

// Tipos
const CARDS = [
  { k: 'clasica',  bg: '#e8502c', fg: '#1d130e', g: '#f1e8d8', g2: '#2b3a9f', pat: 'rayas' },
  { k: 'espresso', bg: '#2b3a9f', fg: '#f1e8d8', g: '#f0b429', g2: '#1d130e', pat: 'none' },
  { k: 'tazon',    bg: '#f4b5a4', fg: '#1d130e', g: '#1f5a45', g2: '#f0b429', pat: 'lunares' },
  { k: 'jarro',    bg: '#f0b429', fg: '#1d130e', g: '#2a2a2e', g2: '#f0b429', pat: 'ondas' },
  { k: 'te',       bg: '#1f5a45', fg: '#f1e8d8', g: '#f4a6b4', g2: '#8a1c3a', pat: 'lunares', liq: '#b5651d' },
  { k: 'camping',  bg: '#cfd8c4', fg: '#1d130e', g: '#2b3a9f', g2: '#f1e8d8', pat: 'none' },
  { k: 'gingerbread', bg: '#8f1d24', fg: '#f1e8d8', label: 'La Navideña', ml: 'Pieza única', origin: 'Taller de invierno', best: 'Chocolate caliente' }
];
const track = $('#typesTrack');
const cardViews = [];
CARDS.forEach((c, i) => {
  const t = TYPES[c.k] || { label: c.label, ml: c.ml, origin: c.origin, best: c.best };
  const el = document.createElement('article');
  el.className = 'type-card'; el.style.background = c.bg; el.style.color = c.fg;
  const cap = typeof t.ml === 'number' ? t.ml + ' ml' : t.ml;
  el.innerHTML = `<span class="tag">N.º 0${i + 1}</span><span class="big display" aria-hidden="true">${i + 1}</span><div class="tm"></div>
    <div class="info"><h3 class="display">${t.label}</h3><dl><div><dt>Capacidad</dt><dd>${cap}</dd></div><div><dt>Origen</dt><dd>${t.origin}</dd></div><div><dt>Ideal para</dt><dd>${t.best}</dd></div></dl></div>`;
  track.append(el);
  cardViews.push(mugView($('.tm', el), c.k, { g: c.g, g2: c.g2, pattern: c.pat, liquid: c.liq, elev: 15, yaw: -.8, texW: 1024 }));
});

// Tiempo
const tempView = mugView($('#tempMug'), 'clasica', { steam: 1, steamColor: '#ffffff', steamOpacity: .3, g: '#f1e8d8', g2: '#2b3a9f', pattern: 'rayas', elev: 26, liquid: '#2a140a', yaw: -.5 });

// Taller
const S = { type: 'clasica', glaze: 1, pat: 'none', liq: 'cafe', text: '' };
const BASE = { espresso: 16, te: 22, clasica: 24, camping: 26, tazon: 28, jarro: 32 };
function chips(host, items, key, cur) {
  items.forEach(([v, label]) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'chip';
    b.setAttribute('role', 'radio'); b.textContent = label; b.dataset.v = v; b.setAttribute('aria-checked', v === cur);
    b.addEventListener('click', () => { S[key] = v; $$('.chip', host).forEach(x => x.setAttribute('aria-checked', x === b)); draw(true); });
    host.append(b);
  });
}
chips($('#ctrlType'), Object.entries(TYPES).map(([k, t]) => [k, t.label.replace(/^(La de |La |El )/, '')]), 'type', S.type);
chips($('#ctrlPat'), [['none', 'Lisa'], ['rayas', 'Rayas'], ['lunares', 'Lunares'], ['ondas', 'Ondas']], 'pat', S.pat);
chips($('#ctrlLiq'), [['cafe', 'Café'], ['te', 'Té'], ['chocolate', 'Cacao'], ['matcha', 'Matcha'], ['leche', 'Leche']], 'liq', S.liq);
PALETTE.forEach((c, i) => {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'sw'; b.setAttribute('role', 'radio');
  b.setAttribute('aria-label', c.name); b.setAttribute('aria-checked', i === S.glaze); b.style.background = c.g; b.style.color = '#1d130e';
  b.addEventListener('click', () => { S.glaze = i; $$('.sw', $('#ctrlGlaze')).forEach(x => x.setAttribute('aria-checked', x === b)); draw(false); });
  $('#ctrlGlaze').append(b);
});
$('#ctrlText').addEventListener('input', e => { S.text = e.target.value.trim(); draw(false, true); });

let shopView = null, builtType = null;
const shopEl = $('#shopMug');
function draw(pop) {
  const c = PALETTE[S.glaze];
  const o = { g: c.g, g2: c.g2, pattern: S.pat, text: S.text, liquid: LIQUIDS[S.liq] };
  if (!shopView) {
    shopView = mugView(shopEl, S.type, { ...o, steam: 1, steamColor: '#ffffff', steamOpacity: .28, elev: 18, yaw: -.5 });
    builtType = S.type; shopView.curG = c.g;
  } else {
    const prev = { g: shopView.o.g, g2: shopView.o.g2 };
    if (builtType !== S.type) {
      shopView.setOptions(o); shopView.build(S.type); builtType = S.type;
      if (pop && !RM) gsap.fromTo(shopView.state, { scale: .78, y: -.25 }, { scale: 1, y: 0, duration: 1, ease: 'elastic.out(1,.5)' });
    } else {
      shopView.setOptions({ pattern: S.pat, text: S.text, liquid: o.liquid });
      if (prev.g !== c.g || prev.g2 !== c.g2) shopView.tweenColors(c.g, c.g2, .5);
    }
  }
  $('.shop-stage').style.setProperty('--tint', c.g === '#f1e8d8' ? '#e8502c' : c.g);
  gsap.to('.shop-disc', { scale: 1.08, duration: .15, yoyo: true, repeat: 1 });
  $('#shopName').textContent = S.text ? `“${S.text}”` : TYPES[S.type].label;
  const price = BASE[S.type] + (S.pat !== 'none' ? 3 : 0) + (S.text ? 4 : 0);
  $('#price').textContent = price + ' €';
}
draw(false);
// arrastrar para girar + giro lento de reposo
{
  let drag = false, lx = 0, vel = 0, hold = 0;
  shopEl.addEventListener('pointerdown', e => { drag = true; lx = e.clientX; shopEl.setPointerCapture(e.pointerId); shopEl.style.cursor = 'grabbing'; });
  shopEl.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - lx; lx = e.clientX; vel = dx * .012; shopView.state.yaw += vel; hold = 1.2; });
  const up = () => { drag = false; shopEl.style.cursor = 'grab'; };
  shopEl.addEventListener('pointerup', up); shopEl.addEventListener('pointercancel', up);
  gsap.ticker.add((t, dt) => {
    if (drag) return;
    hold = Math.max(0, hold - dt / 1000);
    vel *= .94; shopView.state.yaw += vel + (hold > 0 || RM ? 0 : dt / 1000 * .45);
  });
}

$('#buy').addEventListener('click', () => {
  const src = shopView.canvas, r = src.getBoundingClientRect(), bag = $('#bag b').getBoundingClientRect();
  const fly = document.createElement('div');
  fly.className = 'fly';
  if (src instanceof HTMLCanvasElement) { const cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height; cv.style.cssText = 'width:100%;display:block'; cv.getContext('2d').drawImage(src, 0, 0); fly.append(cv); }
  else { fly.innerHTML = src.outerHTML; $$('.steam-wrap', fly).forEach(n => n.remove()); }
  Object.assign(fly.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px' });
  document.body.append(fly);
  const dx = bag.left + bag.width / 2 - (r.left + r.width / 2), dy = bag.top + bag.height / 2 - (r.top + r.height / 2);
  gsap.timeline({ onComplete() {
    fly.remove();
    const n = $('#bagN'); n.textContent = +n.textContent + 1;
    gsap.fromTo(n, { scale: 2 }, { scale: 1, duration: .8, ease: 'elastic.out(1,.4)' });
  } }).to(fly, { duration: 1.2, ease: 'power2.inOut', scale: .12, rotation: 340,
    motionPath: { path: [{ x: dx * .35, y: -Math.max(160, r.top * .6) }, { x: dx, y: dy }], curviness: 1.4 } });
  gsap.fromTo(shopView.state, { y: 0 }, { y: .25, duration: .2, yoyo: true, repeat: 1, ease: 'power2.out' });
  gsap.to(shopView.state, { yaw: '+=6.2832', duration: 1.2, ease: 'power3.out' });
});

// Mesa
const table = $('#table');
const mugsOnTable = [];
const order = Object.keys(TYPES);
for (let i = 0; i < 14; i++) {
  const c = PALETTE[i % PALETTE.length];
  const el = document.createElement('div'); el.className = 'tmug';
  const k = order[i % order.length];
  table.append(el); mugsOnTable.push(el);
  const ginger = i === 3 || i === 10;
  mugView(el, ginger ? 'gingerbread' : k, { g: PALETTE[(i * 3) % PALETTE.length].g, g2: PALETTE[(i * 3) % PALETTE.length].g2, pattern: ['none', 'rayas', 'lunares', 'ondas'][i % 4], liquid: Object.values(LIQUIDS)[i % 5], dynamic: false, shadow: false, elev: 16, yaw: gsap.utils.random(-1.2, 1.2), texW: 1024 });
}
function scatter() {
  const W = table.clientWidth, H = table.clientHeight;
  mugsOnTable.forEach((el, i) => {
    const s = el.offsetWidth;
    gsap.set(el, { x: gsap.utils.random(0, Math.max(0, W - s)), y: gsap.utils.random(0, Math.max(0, H - s * 1.1)), rotation: gsap.utils.random(-20, 20) });
  });
}
scatter();
mugsOnTable.forEach(el => Draggable.create(el, {
  type: 'x,y', bounds: table, inertia: true, edgeResistance: .8, zIndexBoost: true,
  onPress() { gsap.to(el, { scale: 1.12, duration: .25, ease: 'back.out(3)' }); },
  onDrag() { gsap.to(el, { rotation: gsap.utils.clamp(-35, 35, this.deltaX * 2.2), duration: .3, overwrite: 'auto' }); },
  onThrowUpdate() { gsap.to(el, { rotation: gsap.utils.clamp(-35, 35, this.getVelocity('x') / 40), duration: .3, overwrite: 'auto' }); },
  onRelease() { gsap.to(el, { scale: 1, duration: .5, ease: 'back.out(2)' }); },
  onThrowComplete() { gsap.to(el, { rotation: gsap.utils.random(-12, 12), duration: .6, ease: 'elastic.out(1,.4)' }); }
}));
const tidy = document.createElement('button');
tidy.className = 'cta'; tidy.style.marginTop = '1.4rem'; tidy.dataset.cursor = 'Ordenar'; tidy.textContent = 'Ordenar la mesa';
$('.mesa-head').append(tidy);
let tidied = false;
tidy.addEventListener('click', () => {
  tidied = !tidied;
  tidy.textContent = tidied ? 'Desordenar' : 'Ordenar la mesa';
  const W = table.clientWidth, H = table.clientHeight, cols = W > 700 ? 7 : 4, rows = Math.ceil(mugsOnTable.length / cols);
  const s = mugsOnTable[0].offsetWidth, gx = (W - cols * s) / (cols + 1), gy = (H - rows * s) / (rows + 1);
  if (tidied) mugsOnTable.forEach((el, i) => gsap.to(el, { x: gx + (i % cols) * (s + gx), y: Math.max(0, gy + Math.floor(i / cols) * (s + gy) * .9), rotation: 0, duration: 1.1, ease: 'back.out(1.4)', delay: i * .03, onComplete: () => Draggable.get(el).update() }));
  else scatter();
});

/* ---------- ScrollTriggers (en orden de página) ---------- */
gsap.to('.progress i', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: .2 } });

// Tema de fondo por sección
$$('[data-bg]').forEach(sec => ScrollTrigger.create({
  trigger: sec, start: 'top 55%', end: 'bottom 55%',
  onToggle: s => s.isActive && gsap.to('body', { backgroundColor: sec.dataset.bg, color: sec.dataset.fg, duration: .7, ease: 'power2.out', overwrite: 'auto' })
}));
ScrollTrigger.create({ trigger: '.hero', start: 'top 55%', end: 'bottom 55%', onToggle: s => s.isActive && gsap.to('body', { backgroundColor: '#f1e8d8', color: '#1d130e', duration: .7, overwrite: 'auto' }) });

// Hero: parallax de salida
gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
  .to('#heroMug', { y: -60, scale: 1.06, ease: 'none' }, 0)
  .to('.hero-word', { yPercent: 18, ease: 'none' }, 0)
  .to('.hero-blob', { scale: 1.7, ease: 'none' }, 0)
  .to(['.hero-left', '.hero-right'], { opacity: 0, y: -30, ease: 'none' }, 0);

// Marquee: dirección y velocidad ligadas al scroll
$$('.marq-row').forEach((row, ri) => {
  const trs = $$('.marq-track', row);
  const tw = RM ? null : gsap.fromTo(trs, { xPercent: ri ? -100 : 0 }, { xPercent: ri ? 0 : -100, duration: 26, ease: 'none', repeat: -1 });
  if (!tw) return;
  ScrollTrigger.create({ trigger: '.marq', start: 'top bottom', end: 'bottom top',
    onUpdate: s => { const d = s.direction * (ri ? -1 : 1); gsap.to(tw, { timeScale: d * (1 + Math.min(8, Math.abs(s.getVelocity()) / 350)), duration: .3, overwrite: true, onComplete: () => gsap.to(tw, { timeScale: d, duration: 1.2 }) }); } });
});

// Anatomía: pin + pasos
gsap.timeline({ scrollTrigger: { trigger: '.anat-pin', start: 'top top', end: '+=260%', pin: true, scrub: .6,
  onUpdate: s => setStep(Math.min(4, Math.floor(s.progress * 5))) } })
  .fromTo(anatView.state, { yaw: -.55 }, { yaw: .45, ease: 'none' });
gsap.from('.anat-head h2', { yPercent: 40, opacity: 0, duration: 1.1, ease: 'power4.out', scrollTrigger: { trigger: '.anat', start: 'top 70%' } });
setStep(0);

// Tipos: scroll horizontal
const typesDist = () => Math.max(0, track.scrollWidth - innerWidth);
const hTween = gsap.to(track, { x: () => -typesDist(), ease: 'none', scrollTrigger: {
  trigger: '.types-pin', start: 'top top', end: () => '+=' + typesDist(), pin: true, scrub: .8, invalidateOnRefresh: true, anticipatePin: 1,
  onUpdate: s => { gsap.set('.types-bar i', { scaleX: s.progress }); $('#typesCount').textContent = `0${Math.min(7, Math.round(s.progress * 6) + 1)} / 07`; }
} });
$$('.type-card').forEach((card, i) => {
  const cv = cardViews[i];
  gsap.fromTo(cv.state, { yaw: -1.3, y: -.08 }, { yaw: 1.3, y: .08, ease: 'none', scrollTrigger: { trigger: card, containerAnimation: hTween, start: 'left right', end: 'right left', scrub: true } });
  gsap.fromTo($('.big', card), { xPercent: 30 }, { xPercent: -30, ease: 'none', scrollTrigger: { trigger: card, containerAnimation: hTween, start: 'left right', end: 'right left', scrub: true } });
  card.addEventListener('pointerenter', () => gsap.to(cv.state, { scale: 1.1, duration: .7, ease: 'elastic.out(1,.4)' }));
  card.addEventListener('pointerleave', () => gsap.to(cv.state, { scale: 1, duration: .6, ease: 'power3.out' }));
});

// Tiempo: pin + termómetro
const TEMP = [
  ['Quema.', 'Ni lo intentes todavía. El vapor aún escribe en el aire.'],
  ['Ahora sí.', 'Entre 60 y 70 °C: aromas abiertos, lengua a salvo. Esta es la ventana de oro.'],
  ['Tibio.', 'Se apagó el vapor y la conversación se alargó. Sigue siendo café, pero ya es otro.'],
  ['Ya es tarde.', 'Frío en la taza, olvidado en la mesa. Lo calentarás igual. Todos lo hacemos.']
];
const bgA = gsap.utils.interpolate(['#e8502c', '#f4b5a4', '#bcd2de', '#8fb0c8']), fgA = () => '#1d130e';
let tState = -1;
ScrollTrigger.create({ trigger: '#tempPin', start: 'top top', end: '+=240%', pin: true, scrub: true, onUpdate: s => {
  const p = s.progress, deg = Math.round(92 - p * 58);
  $('#deg').textContent = deg; $('#min').textContent = Math.round(p * 25);
  const pin = $('#tempPin'); pin.style.backgroundColor = bgA(p); pin.style.color = '#1d130e';
  $('.thermo').style.background = `color-mix(in srgb, currentColor 22%, transparent)`;
  $('#thermoFill').style.transform = `scaleX(${(deg - 34) / 58})`; $('#thermoFill').style.background = 'currentColor';
  tempView.state.steam = gsap.utils.clamp(0, 1, (deg - 48) / 40);
  tempView.state.yaw = -.5 + p * 4.4; if (tempView.fallback && tempView.svg) tempView.svg.querySelectorAll('.steam-wrap').forEach(n => n.style.opacity = tempView.state.steam);
  const st = p < .22 ? 0 : p < .5 ? 1 : p < .78 ? 2 : 3;
  if (st !== tState) {
    tState = st;
    gsap.to('#tempTitle', { duration: .6, scrambleText: { text: TEMP[st][0], chars: 'upperCase', speed: .8 } });
    gsap.to('#tempText', { duration: .9, scrambleText: { text: TEMP[st][1], chars: 'lowerCase', speed: 1.5 } });
  }
} });

// Manifiesto: palabra a palabra
const man = new SplitText('#manifesto', { type: 'words', wordsClass: 'w' });
gsap.fromTo(man.words, { opacity: .14 }, { opacity: 1, stagger: .12, ease: 'none', scrollTrigger: { trigger: '#manifesto', start: 'top 80%', end: 'bottom 45%', scrub: true } });
$$('.num b').forEach(b => {
  const o = { v: 0 }, to = +b.dataset.to;
  gsap.to(o, { v: to, duration: 2.4, ease: 'power3.out', scrollTrigger: { trigger: b, start: 'top 88%', once: true }, onUpdate: () => b.textContent = Math.round(o.v).toLocaleString('de-DE') });
});

// Taller / mesa: entradas
gsap.from('.shop-head h2, .mesa-head h2', { yPercent: 35, opacity: 0, duration: 1.1, ease: 'power4.out', stagger: .1, scrollTrigger: { trigger: '.shop-head', start: 'top 80%' } });
gsap.from('.shop-ctrl fieldset, .buy', { y: 40, opacity: 0, duration: .8, stagger: .08, ease: 'power3.out', scrollTrigger: { trigger: '.shop-ctrl', start: 'top 80%' } });
gsap.from('.mesa-head h2', { yPercent: 35, opacity: 0, duration: 1.1, ease: 'power4.out', scrollTrigger: { trigger: '.mesa-head', start: 'top 80%' } });
gsap.from(mugsOnTable, { y: '-=420', opacity: 0, rotation: '+=60', duration: 1.2, ease: 'bounce.out', stagger: .06, scrollTrigger: { trigger: table, start: 'top 70%', once: true }, immediateRender: false, clearProps: 'opacity' });

// Footer
const fs = new SplitText('#footBig', { type: 'chars', charsClass: 'ch' });
gsap.from(fs.chars, { yPercent: 110, rotation: 10, duration: 1, ease: 'power4.out', stagger: .04, scrollTrigger: { trigger: '.foot', start: 'top 70%' } });
fs.chars.forEach(c => c.addEventListener('pointerenter', () => gsap.fromTo(c, { yPercent: 0, rotation: 0 }, { yPercent: -14, rotation: gsap.utils.random(-8, 8), duration: .25, yoyo: true, repeat: 1, ease: 'power2.out', overwrite: true })));
$('#up').addEventListener('click', () => lenis ? lenis.scrollTo(0, { duration: 2.4 }) : scrollTo(0, 0));
if (FINE) {
  const up = $('#up'), mx = gsap.quickTo(up, 'x', { duration: .5, ease: 'power3' }), my = gsap.quickTo(up, 'y', { duration: .5, ease: 'power3' });
  addEventListener('pointermove', e => {
    const r = up.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    if (Math.hypot(dx, dy) < 140) { mx(dx * .35); my(dy * .35); } else { mx(0); my(0); }
  });
}

/* ---------- Hero: sonido, clic, inclinación ---------- */
const heroEl = $('#heroMug');
let actx;
function clink() {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    [2093, 3136, 4699].forEach((f, i) => {
      const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
      o.type = 'sine'; o.frequency.value = f * (1 + Math.random() * .01);
      g.gain.setValueAtTime(.12 / (i + 1), t); g.gain.exponentialRampToValueAtTime(.0001, t + 1.1 - i * .2);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + 1.2);
    });
  } catch (e) {}
}
heroEl.addEventListener('click', e => {
  clink();
  gsap.to(hy, { s: '+=6.2832', duration: 1.8, ease: 'power4.out', overwrite: 'auto' });
  const hr = $('.hero');
  for (let i = 0; i < 14; i++) {
    const sp = document.createElement('span');
    sp.textContent = '✺'; Object.assign(sp.style, { position: 'absolute', left: (e.clientX) + 'px', top: (e.clientY - hr.getBoundingClientRect().top) + 'px', zIndex: 6, pointerEvents: 'none', color: i % 2 ? '#e8502c' : '#1d130e', fontSize: gsap.utils.random(14, 30) + 'px' });
    hr.append(sp);
    gsap.to(sp, { x: gsap.utils.random(-220, 220), y: gsap.utils.random(-220, 80), rotation: gsap.utils.random(-200, 200), opacity: 0, scale: 0, duration: gsap.utils.random(.8, 1.4), ease: 'power3.out', onComplete: () => sp.remove() });
  }
});
if (FINE && !RM) {
  const qy = gsap.quickTo(hy, 'm', { duration: 1, ease: 'power3' }), qp = gsap.quickTo(hero.state, 'pitch', { duration: 1, ease: 'power3' });
  const bx = gsap.quickTo('.hero-blob', 'x', { duration: 1.4, ease: 'power3' }), by = gsap.quickTo('.hero-blob', 'y', { duration: 1.4, ease: 'power3' });
  addEventListener('pointermove', e => {
    const nx = e.clientX / innerWidth - .5, ny = e.clientY / innerHeight - .5;
    qy(-.35 + nx * 1.5); qp(ny * .2); bx(-nx * 60); by(-ny * 40);
  });
}

/* ---------- Loader + intro ---------- */
const heroSplit = new SplitText('#heroWord', { type: 'chars', charsClass: 'ch' });
function intro() {
  document.documentElement.classList.remove('loading');
  if (RM) return;
  const tl = gsap.timeline();
  tl.from('.hero-blob', { scale: 0, duration: 1.4, ease: 'elastic.out(1,.5)' }, 0)
    .from(heroSplit.chars, { yPercent: 125, rotation: 14, duration: 1.1, ease: 'power4.out', stagger: .07 }, 0.05)
    .from('#heroMug', { y: '-105vh', duration: 1.5, ease: 'bounce.out' }, .15)
    .from(hy, { s: -6.2832, duration: 2.2, ease: 'power3.out' }, .15)
    .from('.hero-eyebrow, .hero-left > *, .hero-right > *, .nav > *', { opacity: 0, y: 18, duration: .9, stagger: .06, ease: 'power3.out' }, .9);
}
const loader = $('.loader');
if (RM) { loader.classList.add('done'); intro(); }
else {
  lenis && lenis.stop();
  const o = { v: 0 };
  gsap.timeline()
    .to(o, { v: 100, duration: 1.6, ease: 'power2.inOut', onUpdate() {
      $('#loadNum').textContent = String(Math.round(o.v)).padStart(2, '0');
      $('.loader-liq').style.height = o.v + '%';
    } })
    .to('.loader > *', { opacity: 0, y: -30, duration: .4, stagger: .05 }, '+=.15')
    .to(loader, { yPercent: -100, duration: .9, ease: 'power4.inOut', onStart: intro, onComplete() { loader.classList.add('done'); lenis && lenis.start(); } }, '-=.1');
}

document.fonts.ready.then(() => ScrollTrigger.refresh());
addEventListener('load', () => ScrollTrigger.refresh());
