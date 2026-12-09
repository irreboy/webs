/* mug3d.js — tazas 3D reales para la landing.
   Un único WebGLRenderer (un solo contexto) dibuja todas las vistas y copia cada una a un <canvas> 2D propio.
   Así cada taza vive en el DOM como un elemento normal (z-index, rotaciones CSS, Draggable…) sin agotar contextos WebGL. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const MAXPX = 1280;
const DPR = Math.min(devicePixelRatio || 1, 2);
const GINGER_PIVOT_X = -0.22;     // el cuerpo de la taza de Meshy no está centrado en x (el asa desplaza el bbox)

/* ---------- renderer compartido ---------- */
let renderer = null, envTex = null, ok = false;
try {
  const c = document.createElement('canvas');
  if (!(c.getContext('webgl2') || c.getContext('webgl'))) throw new Error('no webgl');
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.setSize(MAXPX, MAXPX, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);
  renderer.setScissorTest(true);
  const pm = new THREE.PMREMGenerator(renderer);
  envTex = pm.fromScene(new RoomEnvironment(), 0.035).texture;
  ok = true;
} catch (e) { console.warn('[mug3d] WebGL no disponible, uso SVG', e); }

/* ---------- modelo Meshy ---------- */
let gingerPromise = null;
function loadGinger() {
  gingerPromise = gingerPromise || new Promise((res, rej) => new GLTFLoader().load('models/taza.glb', g => {
    g.scene.traverse(o => { if (o.isMesh) { o.material.side = THREE.FrontSide; o.material.envMapIntensity = 1.15; } });
    res(g.scene);
  }, undefined, rej));
  return gingerPromise;
}

/* ---------- tipos procedurales (cm) ---------- */
const TYPES = {
  clasica:  { rt: 4.2, rb: 3.7, h: 9.5,  t: .38, bulge: .15, hw: 2.9, ha: .78, hb: .2, hr: .55 },
  espresso: { rt: 3.1, rb: 2.2, h: 5.6,  t: .3,  bulge: 0,   hw: 1.7, ha: .72, hb: .22, hr: .36, saucer: 5.8 },
  tazon:    { rt: 6.3, rb: 3.3, h: 7.4,  t: .42, bulge: .5,  hw: 0 },
  jarro:    { rt: 4.0, rb: 4.0, h: 13,   t: .45, bulge: 0,   hw: 3.6, ha: .82, hb: .16, hr: .7 },
  te:       { rt: 5.2, rb: 2.5, h: 5.2,  t: .26, bulge: .25, hw: 2.1, ha: .8,  hb: .3, hr: .38, saucer: 8 },
  camping:  { rt: 4.3, rb: 4.3, h: 8.8,  t: .4,  bulge: 0,   hw: 2.7, ha: .8,  hb: .2, hr: .5, band: true }
};

function lathe(pts, seg = 96) { return new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg); }
function setV(geo, h) {          // v = altura real (para que los patrones horizontales sean líneas rectas)
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setY(i, THREE.MathUtils.clamp(pos.getY(i) / h, 0, 1));
}

function bodyGeometry(T) {
  const { rt, rb, h, t, bulge } = T, fr = .45;
  const r = y => rb + (rt - rb) * (y / h) + bulge * Math.sin(Math.PI * y / h);
  const pts = [[0, 0]];
  for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + (i / 8) * Math.PI / 2; pts.push([rb - fr + fr * Math.cos(a), fr + fr * Math.sin(a)]); }
  for (let i = 1; i <= 16; i++) { const y = fr + (h - fr) * i / 16; pts.push([r(y), y]); }
  const ro = r(h), cx = ro - t / 2;
  for (let i = 1; i <= 10; i++) { const a = (i / 10) * Math.PI; pts.push([cx + (t / 2) * Math.cos(a), h + (t / 2) * Math.sin(a)]); }
  for (let i = 1; i <= 12; i++) { const y = h - (h - .8) * i / 12; pts.push([r(y) - t, y]); }
  pts.push([r(.8) - t - .25, .6], [r(.8) - t - .6, .55], [0, .55]);
  const g = lathe(pts); setV(g, h); g.computeVertexNormals();
  return { geo: g, r };
}

function saucerGeometry(R) {
  const pts = [[0, 0], [R * .5, 0], [R * .62, .05], [R * .9, .32], [R, .62], [R + .12, .74], [R - .06, .78], [R * .88, .55], [R * .6, .26], [R * .5, .22], [0, .22]];
  return lathe(pts, 96);
}

/* ---------- texturas de esmalte ---------- */
const sag = (dx, w) => Math.sqrt(Math.max(0, 1 - (dx / w) * (dx / w)));
function drawGlaze(ctx, W, H, o, T) {
  ctx.fillStyle = o.g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = o.g2; ctx.strokeStyle = o.g2; ctx.lineCap = 'round';
  const u = W / 2048;
  if (T.band) ctx.fillRect(0, 0, W, H * .13);
  if (o.pattern === 'rayas') {
    [[.42, 40], [.54, 20], [.66, 40], [.78, 20]].forEach(([f, lw]) => { ctx.lineWidth = lw * u * (H / 640); ctx.beginPath(); ctx.moveTo(0, H * f); ctx.lineTo(W, H * f); ctx.stroke(); });
  } else if (o.pattern === 'lunares') {
    const gap = 78 * u, rr = 17 * u * (H / 640) * 1.1;
    [.42, .58, .74, .9].forEach((f, r) => { for (let x = (r % 2) * gap / 2; x < W; x += gap) { ctx.beginPath(); ctx.arc(x, H * f, rr, 0, 7); ctx.fill(); } });
  } else if (o.pattern === 'ondas') {
    ctx.lineWidth = 17 * u * (H / 640);
    [.5, .72].forEach(f => { ctx.beginPath(); for (let x = 0; x <= W; x += 6) { const y = H * f + Math.sin(x / (34 * u)) * 26 * (H / 640); x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); });
  }
  if (o.text) {
    const size = H * .17; ctx.font = `italic 700 ${size}px Fraunces, Georgia, serif`;
    const w = ctx.measureText(o.text).width, k = Math.min(1, (W * .3) / w);
    ctx.save(); ctx.translate(W / 2, H * .33); ctx.scale(k, k);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.lineWidth = size * .22; ctx.strokeStyle = o.g; ctx.fillStyle = o.g2;
    ctx.strokeText(o.text, 0, 0); ctx.fillText(o.text, 0, 0); ctx.restore();
  }
}

/* ---------- sprites de vapor / sombra ---------- */
function radialTex(inner, outer) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, inner); g.addColorStop(1, outer); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const steamTex = radialTex('rgba(255,255,255,.9)', 'rgba(255,255,255,0)');
const shadowTex = radialTex('rgba(20,10,5,.55)', 'rgba(20,10,5,0)');

/* ---------- Vista ---------- */
const views = new Set();
const io = new IntersectionObserver(es => es.forEach(e => { e.target._view.visible = e.isIntersecting; if (e.isIntersecting) e.target._view.dirty = true; }), { rootMargin: '120px' });

class View {
  constructor(el, o) {
    this.el = el; this.o = Object.assign({ kind: 'clasica', g: '#e8502c', g2: '#f1e8d8', pattern: 'none', text: '', liquid: '#3a1f12', steam: 0, steamColor: '#ffffff', elev: 13, fov: 24, dynamic: true, shadow: true, yShift: -.18 }, o);
    this.state = { yaw: o.yaw ?? 0, pitch: 0, roll: 0, scale: 1, y: 0, steam: this.o.steam ? 1 : 0 };
    this.canvas = document.createElement('canvas'); this.canvas.className = 'mug3d'; this.canvas.setAttribute('role', 'img'); this.canvas.setAttribute('aria-label', 'Taza en 3D');
    this.ctx = this.canvas.getContext('2d');
    el.innerHTML = ''; el.append(this.canvas); el._view = this;
    this.scene = new THREE.Scene(); this.scene.environment = envTex;
    this.camera = new THREE.PerspectiveCamera(this.o.fov, 1, .1, 50);
    const key = new THREE.DirectionalLight(0xfff2e0, 1.4); key.position.set(3, 5, 4); this.scene.add(key);
    this.root = new THREE.Group(); this.scene.add(this.root);
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: .7 }));
    this.shadow.rotation.x = -Math.PI / 2; this.scene.add(this.shadow);
    this.frameCbs = []; this.visible = false; this.dirty = true; this.ready = false;
    this.pending = Promise.resolve();
    this.sprites = null;
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(el);
    io.observe(el); views.add(this);
    this.resize(); this.build(this.o.kind);
  }
  resize() {
    const r = this.el.getBoundingClientRect(), w = Math.max(2, r.width), h = Math.max(2, r.height);
    const k = Math.min(DPR, MAXPX / Math.max(w, h));
    this.W = Math.round(w * k); this.H = Math.round(h * k);
    this.canvas.width = this.W; this.canvas.height = this.H;
    this.canvas.style.width = '100%'; this.canvas.style.height = '100%';
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.dirty = true;
  }
  placeCamera() {
    const d = 6.1, e = THREE.MathUtils.degToRad(this.o.elev);
    this.camera.position.set(0, Math.sin(e) * d, Math.cos(e) * d); this.camera.lookAt(0, 0, 0);
    this.camera.updateMatrixWorld(); this.camera.updateProjectionMatrix();
  }
  clear() {
    while (this.root.children.length) { const c = this.root.children.pop(); c.traverse?.(n => { if (n.geometry && !n.userData.shared) n.geometry.dispose(); }); }
    if (this.sprites) { this.sprites.forEach(s => this.scene.remove(s)); this.sprites = null; }
  }
  async build(kind) {
    this.o.kind = kind; this.placeCamera();
    const token = this._tok = (this._tok || 0) + 1;
    const holder = new THREE.Group();
    let size;
    if (kind === 'gingerbread') {
      const src = await loadGinger(); if (token !== this._tok) return;
      this.model = src.clone(true); this.model.position.x = -GINGER_PIVOT_X;
      holder.add(this.model);
      size = new THREE.Vector3(1.9, 1.53, 1.45); this.topY = .77; this.rimR = .62; this.mat = null;
      this.baseH = 1.53;
    } else {
      this.buildProcedural(holder, kind); size = new THREE.Box3().setFromObject(holder).getSize(new THREE.Vector3());
      this.topY = this.T.h + (this.saucerH || 0);
    }
    const k = (this.T && this.T.saucer && kind !== 'gingerbread' ? 1.28 : 1) * 1.5 / Math.max(size.x * .92, size.y, size.z);
    holder.scale.setScalar(k);
    // centrar en vertical; el eje del cuerpo queda en x=0 para que gire sin bambolearse
    const bb = new THREE.Box3().setFromObject(holder);
    holder.position.y = -(bb.min.y + bb.max.y) / 2 + this.o.yShift;
    this.clear(); this.root.add(holder); this.holder = holder; this.k = k;
    holder.updateMatrixWorld(true);
    const bb2 = new THREE.Box3().setFromObject(holder);
    this.bottomY = bb2.min.y; this.topWorld = bb2.max.y;
    this.shadow.position.y = this.bottomY + .002; this.shadow.scale.setScalar(Math.max(size.x * .8, size.z) * k * 1.55);
    this.shadow.visible = this.o.shadow;
    if (this.o.steam) this.makeSteam(kind === 'gingerbread' ? .52 : (this.T.rt * k * .6));
    this.ready = true; this.dirty = true;
    this.onBuilt && this.onBuilt(this);
  }
  buildProcedural(holder, kind) {
    const T = this.T = TYPES[kind] || TYPES.clasica;
    const { geo, r } = bodyGeometry(T);
    this.tex = document.createElement('canvas');
    const TW = this.o.texW || 2048; this.tex.width = TW; this.tex.height = Math.round(THREE.MathUtils.clamp(TW * T.h / (2 * Math.PI * (T.rt + T.rb) / 2), 160, 1024));
    this.texture = new THREE.CanvasTexture(this.tex); this.texture.colorSpace = THREE.SRGBColorSpace; this.texture.anisotropy = 8; this.texture.wrapS = THREE.RepeatWrapping;
    const common = { roughness: .16, metalness: 0, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 1.1 };
    this.bodyMat = new THREE.MeshPhysicalMaterial({ ...common, map: this.texture, side: THREE.FrontSide });
    this.solidMat = new THREE.MeshPhysicalMaterial({ ...common, color: this.o.g });
    const body = new THREE.Mesh(geo, this.bodyMat); body.rotation.y = Math.PI;   // el seam queda atrás, el grabado al frente
    const lift = T.saucer ? .22 : 0; this.saucerH = lift;
    const g = new THREE.Group(); g.add(body);
    // líquido
    const lr = r(T.h - .9) - T.t - .12;
    this.liqMat = new THREE.MeshPhysicalMaterial({ color: this.o.liquid, roughness: .55, clearcoat: .15, clearcoatRoughness: .4, envMapIntensity: .15 });
    const liq = new THREE.Mesh(new THREE.CircleGeometry(lr, 64), this.liqMat); liq.rotation.x = -Math.PI / 2; liq.position.y = T.h - .95; g.add(liq);
    // asa
    if (T.hw) {
      const y0 = T.h * T.ha, y3 = T.h * T.hb, x0 = r(y0) - T.t * .4, x3 = r(y3) - T.t * .4;
      const curve = new THREE.CubicBezierCurve3(new THREE.Vector3(x0, y0, 0), new THREE.Vector3(x0 + T.hw * 1.15, y0 + T.h * .02, 0), new THREE.Vector3(x3 + T.hw * 1.15, y3 - T.h * .02, 0), new THREE.Vector3(x3, y3, 0));
      const hm = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, T.hr, 18, false), this.solidMat); hm.scale.z = .8; g.add(hm);
    }
    if (T.saucer) {
      const s = new THREE.Mesh(saucerGeometry(T.saucer), this.solidMat); g.add(s); g.children.forEach(c => { if (c !== s) c.position.y += lift; });
    }
    holder.add(g);
    this.paint();
  }
  paint() {
    if (!this.tex) return;
    const ctx = this.tex.getContext('2d');
    drawGlaze(ctx, this.tex.width, this.tex.height, this.o, this.T);
    this.texture.needsUpdate = true; this.solidMat.color.set(this.o.g); this.dirty = true;
  }
  setOptions(p) {
    Object.assign(this.o, p);
    if (this.liqMat && p.liquid) this.liqMat.color.set(p.liquid);
    if (p.g || p.g2 || 'pattern' in p || 'text' in p) {
      const run = () => this.paint();
      if (this.o.text && document.fonts) document.fonts.load('italic 700 40px Fraunces').then(run); else run();
    }
    this.dirty = true;
  }
  tweenColors(g, g2, dur = .6) {
    const i1 = gsap.utils.interpolate(this.o.g, g), i2 = gsap.utils.interpolate(this.o.g2, g2), p = { t: 0 };
    gsap.to(p, { t: 1, duration: dur, ease: 'power2.out', overwrite: 'auto', onUpdate: () => { this.o.g = i1(p.t); this.o.g2 = i2(p.t); this.paint(); }, onComplete: () => { this.o.g = g; this.o.g2 = g2; this.paint(); } });
  }
  makeSteam(spread) {
    this.sprites = [];
    const n = 16;
    for (let i = 0; i < n; i++) {
      const m = new THREE.SpriteMaterial({ map: steamTex, transparent: true, depthWrite: false, opacity: 0, color: this.o.steamColor });
      const s = new THREE.Sprite(m); s.userData = { ph: i / n, sx: (Math.random() - .5) * spread * 1.2, fr: .6 + Math.random() * .8, sd: Math.random() * 6 };
      this.scene.add(s); this.sprites.push(s);
    }
  }
  updateSteam(t) {
    if (!this.sprites) return;
    const base = this.topWorld - .1, amt = this.state.steam;
    this.sprites.forEach(s => {
      const u = s.userData, life = (t * .16 + u.ph) % 1;
      s.position.set(u.sx * .5 + Math.sin(t * u.fr + u.sd + life * 5) * .16 * life, base + life * 1.15, .05);
      const sc = .22 + life * .62; s.scale.set(sc, sc, 1);
      s.material.opacity = Math.sin(Math.PI * life) ** 1.4 * (this.o.steamOpacity ?? .22) * amt;
    });
  }
  project(v3) {    // coordenadas locales del modelo → px relativos al elemento
    const v = v3.clone(); (this.model || this.holder).localToWorld(v); v.project(this.camera);
    const r = this.el.getBoundingClientRect();
    return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height, z: v.z };
  }
  onFrame(cb) { this.frameCbs.push(cb); }
  render(t) {
    const s = this.state;
    this.root.rotation.set(s.pitch, s.yaw, s.roll); this.root.scale.setScalar(s.scale); this.root.position.y = s.y;
    this.root.updateMatrixWorld(true);
    this.updateSteam(t);
    this.frameCbs.forEach(cb => cb(this));
    const w = this.W, h = this.H;
    renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, w, h);
    renderer.clear(); renderer.render(this.scene, this.camera);
    this.ctx.clearRect(0, 0, w, h);
    this.ctx.drawImage(renderer.domElement, 0, MAXPX - h, w, h, 0, 0, w, h);
    this.dirty = false;
  }
  destroy() { views.delete(this); io.unobserve(this.el); this.ro.disconnect(); }
}

function tick(time) {
  if (!ok) return;
  for (const v of views) if (v.ready && v.visible && (v.o.dynamic || v.dirty || v.state.steam > 0 && v.sprites)) v.render(time);
}

export const MUG3D = {
  ok, TYPES,
  mount: (el, o) => new View(el, o),
  tick,
  preload: () => ok && loadGinger()
};
window.MUG3D = MUG3D;
if (ok) gsap.ticker.add(t => tick(t));
