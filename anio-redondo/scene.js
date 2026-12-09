/* scene.js — cinco objetos 3D procedurales con estilo "grabado / riso": toon shading + contorno de tinta (inverted hull). */
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const INK = 0x16143a;
const TAU = Math.PI * 2;

/* ---------- materiales ---------- */
const grad = new THREE.DataTexture(new Uint8Array([90, 150, 210, 255]), 4, 1, THREE.RedFormat);
grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true;

const toon = (color, extra = {}) => new THREE.MeshToonMaterial({ color, gradientMap: grad, ...extra });

const outlineMat = (t, c = INK) => new THREE.ShaderMaterial({
  side: THREE.BackSide, uniforms: { t: { value: t }, c: { value: new THREE.Color(c) } },
  vertexShader: 'uniform float t; void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normalize(normal) * t, 1.0); }',
  fragmentShader: 'uniform vec3 c;\nvoid main(){\n gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n}'
});

function withOutline(mesh, t = .035) {
  const g = mesh.geometry.clone(); g.deleteAttribute('normal'); g.deleteAttribute('uv');
  const m = mergeVertices(g, 1e-3); m.computeVertexNormals();
  const o = new THREE.Mesh(m, outlineMat(t)); o.name = 'outline'; mesh.add(o);
  return mesh;
}
function part(geo, color, t = .035, extra) {
  const m = new THREE.Mesh(geo, color && color.isMaterial ? color : toon(color, extra));
  return t ? withOutline(m, t) : m;
}
const star = (R = .22, r = .09, depth = .08, color = 0xffd23f, t = .02) => {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r : R; i ? s.lineTo(Math.cos(a) * rad, Math.sin(a) * rad) : s.moveTo(Math.cos(a) * rad, Math.sin(a) * rad); }
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: R * .08, bevelThickness: R * .08, bevelSegments: 2 }); g.center();
  return part(g, color, t);
};

/* ---------- texturas ---------- */
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; return t;
}
const ink = '#16143a';

function eggTexture(base, c1, c2, c3, face) {
  return canvasTex(1024, 512, (x, W, H) => {
    x.fillStyle = base; x.fillRect(0, 0, W, H);
    // franja en zigzag
    x.fillStyle = c1; x.beginPath(); x.moveTo(0, H * .27);
    for (let i = 0; i <= 32; i++) x.lineTo(i * W / 32, H * (i % 2 ? .27 : .34));
    x.lineTo(W, H * .1); x.lineTo(0, H * .1); x.fill();
    x.fillStyle = c2; x.fillRect(0, H * .72, W, H * .06);
    x.fillStyle = c3; for (let i = 0; i < 16; i++) { x.beginPath(); x.arc(i * W / 16 + 32, H * .86, 14, 0, TAU); x.fill(); }
    x.fillStyle = c1; for (let i = 0; i < 16; i++) { x.beginPath(); x.arc(i * W / 16 + 32, H * .62, 10, 0, TAU); x.fill(); }
    if (face) {
      x.fillStyle = ink;
      [-62, 62].forEach(dx => { x.beginPath(); x.ellipse(W / 2 + dx, H * .47, 11, 16, 0, 0, TAU); x.fill(); });
      x.fillStyle = '#ff8fb1';
      [-110, 110].forEach(dx => { x.beginPath(); x.ellipse(W / 2 + dx, H * .56, 22, 14, 0, 0, TAU); x.fill(); });
      x.beginPath(); x.moveTo(W / 2 - 11, H * .52); x.lineTo(W / 2 + 11, H * .52); x.lineTo(W / 2, H * .565); x.fill();
      x.strokeStyle = ink; x.lineWidth = 5; x.lineCap = 'round'; x.beginPath();
      x.arc(W / 2 - 14, H * .575, 14, 0, Math.PI); x.arc(W / 2 + 14, H * .575, 14, 0, Math.PI); x.stroke();
    }
  });
}

function pumpkinTextures() {
  const face = (x, W, H, mode) => {
    const cx = W * .25, fill = mode === 'map' ? '#ffe45e' : '#fff';
    x.fillStyle = fill; x.strokeStyle = ink; x.lineWidth = mode === 'map' ? 7 : 0; x.lineJoin = 'round';
    const tri = (px, py, s, flip) => { x.beginPath(); x.moveTo(px - s, py + (flip ? -s : s)); x.lineTo(px + s, py + (flip ? -s : s)); x.lineTo(px, py + (flip ? s : -s)); x.closePath(); x.fill(); mode === 'map' && x.stroke(); };
    tri(cx - 74, H * .4, 36); tri(cx + 74, H * .4, 36); tri(cx, H * .53, 17);
    x.beginPath(); x.moveTo(cx - 118, H * .6);
    const n = 8; for (let i = 0; i <= n; i++) x.lineTo(cx - 118 + i * 236 / n, H * (.6 + (i % 2 ? .13 : .035) * (1 - Math.abs(i - n / 2) / (n * .9))));
    for (let i = n; i >= 0; i--) x.lineTo(cx - 118 + i * 236 / n, H * .6 - 4 + (i % 2 ? 0 : 0));
    x.closePath(); x.fill(); mode === 'map' && x.stroke();
  };
  const map = canvasTex(1024, 512, (x, W, H) => {
    x.fillStyle = '#ff7a1a'; x.fillRect(0, 0, W, H);
    x.strokeStyle = '#d65a00'; x.lineWidth = 16;
    for (let k = 0; k < 8; k++) { x.beginPath(); x.moveTo((k + .5) / 8 * W, 0); x.lineTo((k + .5) / 8 * W, H); x.stroke(); }
    face(x, W, H, 'map');
  });
  const emi = canvasTex(1024, 512, (x, W, H) => { x.fillStyle = '#000'; x.fillRect(0, 0, W, H); face(x, W, H, 'emi'); });
  return { map, emi };
}

/* ---------- objetos ---------- */
function sunglasses(scale = 1) {
  const g = new THREE.Group();
  [-1, 1].forEach(s => {
    const lens = part(new THREE.SphereGeometry(.3, 24, 16), INK, 0); lens.scale.set(1.05, .78, .3); lens.position.set(s * .36, 0, 0); g.add(lens);
    const hi = new THREE.Mesh(new THREE.BoxGeometry(.13, .035, .02), new THREE.MeshBasicMaterial({ color: 0xffffff })); hi.position.set(s * .36 - .08, .08, .1); hi.rotation.z = .5; g.add(hi);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(.5, .05, .05), new THREE.MeshBasicMaterial({ color: INK })); arm.position.set(s * .88, 0, -.2); arm.rotation.y = s * -.95; g.add(arm);
  });
  const br = new THREE.Mesh(new THREE.BoxGeometry(.2, .055, .05), new THREE.MeshBasicMaterial({ color: INK })); br.position.y = .06; g.add(br);
  g.scale.setScalar(scale); return g;
}

function makeSun() {
  const g = new THREE.Group();
  const rays = new THREE.Group(); rays.name = 'rays';
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * TAU, c = part(new THREE.ConeGeometry(.2, .62, 4), i % 2 ? 0xff5a3c : 0xffd23f, .03);
    c.position.set(Math.cos(a) * 1.32, Math.sin(a) * 1.32, 0); c.rotation.z = a - Math.PI / 2; rays.add(c);
  }
  g.add(rays);
  g.add(part(new THREE.SphereGeometry(.92, 48, 32), 0xffb703, .04));
  const sg = sunglasses(.98); sg.position.set(0, .16, .8); g.add(sg);
  const smile = part(new THREE.TorusGeometry(.34, .05, 10, 32, Math.PI), INK, 0); smile.rotation.z = Math.PI; smile.position.set(0, -.2, .84); g.add(smile);
  [-1, 1].forEach(s => { const ch = new THREE.Mesh(new THREE.SphereGeometry(.14, 16, 12), toon(0xff7a59)); ch.scale.set(1.2, .8, .3); ch.position.set(s * .6, -.12, .72); g.add(ch); });
  return g;
}

function makeEgg() {
  const g = new THREE.Group();
  const pts = []; for (let i = 0; i <= 48; i++) { const t = Math.PI - i / 48 * Math.PI; pts.push(new THREE.Vector2(Math.max(.001, .7 * Math.sin(t) * (1 - .16 * Math.cos(t))), .98 * Math.cos(t))); }
  const eggGeo = new THREE.LatheGeometry(pts, 64);
  const uv = eggGeo.attributes.uv, pos = eggGeo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setY(i, (pos.getY(i) + .98) / 1.96);
  const egg = part(eggGeo, toon(0xffffff, { map: eggTexture('#ffb3d1', '#6c63ff', '#fff4e0', '#2ec4b6', true) }), .04); egg.rotation.y = Math.PI; egg.position.y = -.25; g.add(egg);
  [-1, 1].forEach(s => {
    const ear = new THREE.Group();
    const o = part(new THREE.CapsuleGeometry(.17, .75, 8, 16), 0xfff4e0, .035); ear.add(o);
    const inn = new THREE.Mesh(new THREE.CapsuleGeometry(.08, .55, 6, 12), toon(0xff8fb1)); inn.position.z = .12; inn.scale.z = .5; ear.add(inn);
    ear.position.set(s * .3, .98, 0); ear.rotation.z = -s * .22; ear.rotation.x = s * .06; ear.name = 'ear'; ear.userData.s = s; g.add(ear);
  });
  const orb = new THREE.Group(); orb.name = 'orbit';
  [[0xffd23f, '#fff4e0', '#ff5a3c', '#6c63ff'], [0x2ec4b6, '#ffd23f', '#fff4e0', '#ff5a3c'], [0xb79cff, '#fff4e0', '#ffd23f', '#2ec4b6']].forEach((c, i) => {
    const m = part(eggGeo.clone(), toon(0xffffff, { map: eggTexture(`#${c[0].toString(16).padStart(6, '0')}`, c[1], c[2], c[3], false) }), .05);
    m.scale.setScalar(.3); const a = i / 3 * TAU; m.position.set(Math.cos(a) * 1.6, -.5 + i * .35, Math.sin(a) * 1.6); m.rotation.z = .35 * (i - 1); orb.add(m);
  });
  g.add(orb);
  return g;
}

function makeMoon() {
  const g = new THREE.Group();
  const d = .5, R0 = 1, R1 = .78;
  const ix = (d * d + R0 * R0 - R1 * R1) / (2 * d), iy = Math.sqrt(R0 * R0 - ix * ix);
  const a0 = Math.atan2(iy, ix), b = Math.atan2(iy, ix - d);
  const s = new THREE.Shape(); s.absarc(0, 0, R0, a0, TAU - a0, false); s.absarc(d, 0, R1, TAU - b, b, true);
  const geo = new THREE.ExtrudeGeometry(s, { depth: .32, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 3, curveSegments: 48 });
  geo.center();
  const moon = part(geo, 0xffe9a3, .04); moon.rotation.z = -.35; moon.name = 'moon'; g.add(moon);
  const eye = part(new THREE.TorusGeometry(.1, .025, 8, 20, Math.PI), INK, 0); eye.rotation.z = Math.PI; eye.position.set(-.62, .2, .28); moon.add(eye);
  const ch = new THREE.Mesh(new THREE.SphereGeometry(.09, 12, 10), toon(0xff9aa2)); ch.scale.set(1.3, .8, .3); ch.position.set(-.6, -.03, .26); moon.add(ch);
  const st = new THREE.Group(); st.name = 'stars';
  for (let i = 0; i < 9; i++) {
    const m = i % 3 === 2 ? part(new THREE.IcosahedronGeometry(.07, 0), 0x9fd8ff, .02) : star(i % 2 ? .24 : .17, .08, .06, i % 2 ? 0xffd23f : 0xfff4e0);
    const a = i / 9 * TAU + .4, r = 1.55 + (i % 3) * .35; m.position.set(Math.cos(a) * r, Math.sin(a) * r * .8, (i % 2 ? .3 : -.3)); m.userData = { ph: i, base: m.position.clone() }; st.add(m);
  }
  g.add(st);
  return g;
}

function makePumpkin() {
  const g = new THREE.Group();
  const geo = new THREE.SphereGeometry(1, 96, 64), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    let phi = Math.atan2(z, -x); if (phi < 0) phi += TAU;
    const side = Math.sqrt(1 - y * y), k = 1 + .085 * Math.cos(8 * phi) * side;
    const dimple = y > .8 ? (y - .8) * -.6 * ((y - .8) / .2) : 0;
    p.setXYZ(i, x * k * 1.12, (y * .84) + dimple * .5 + (y < -.9 ? (y + .9) * .6 : 0), z * k * 1.04);
  }
  geo.computeVertexNormals();
  const { map, emi } = pumpkinTextures();
  const body = part(geo, toon(0xffffff, { map, emissive: new THREE.Color(0xffc233), emissiveMap: emi, emissiveIntensity: 1 }), .04); body.name = 'pumpkin'; g.add(body);
  const stem = new THREE.CatmullRomCurve3([new THREE.Vector3(0, .78, 0), new THREE.Vector3(.04, .98, 0), new THREE.Vector3(.2, 1.14, 0)]);
  const sm = part(new THREE.TubeGeometry(stem, 12, .12, 10, false), 0x4f7a2a, .03); g.add(sm);
  const cap = part(new THREE.SphereGeometry(.14, 12, 10), 0x4f7a2a, .03); cap.position.copy(stem.getPoint(1)); g.add(cap);
  const vine = new THREE.CatmullRomCurve3(Array.from({ length: 14 }, (_, i) => { const t = i / 13; return new THREE.Vector3(.15 + Math.cos(t * 9) * .12 * (1 - t * .3), .9 + t * .2 + Math.sin(t * 9) * .02, Math.sin(t * 9) * .12); }));
  g.add(part(new THREE.TubeGeometry(vine, 40, .03, 6, false), 0x7bb03a, .02));
  const leaf = part(new THREE.SphereGeometry(.28, 12, 10), 0x6aa334, .03); leaf.scale.set(1, .1, .6); leaf.position.set(-.35, .92, .1); leaf.rotation.z = .5; g.add(leaf);
  g.userData.shake = body;
  return g;
}

function makeTree() {
  const g = new THREE.Group();
  const sand = part(new THREE.CylinderGeometry(1.25, 1.4, .18, 36), 0xffd9a0, .035); sand.position.y = -1.05; g.add(sand);
  const trunk = part(new THREE.CylinderGeometry(.14, .18, .4, 10), 0x7a4a2b, .03); trunk.position.y = -.82; g.add(trunk);
  const tiers = [[1.0, .95, -.45], [.82, .85, .05], [.64, .75, .5], [.44, .65, .9]];
  tiers.forEach(([r, h, y], i) => {
    const c = part(new THREE.ConeGeometry(r, h, 14), i % 2 ? 0x2aa35a : 0x1f8a4c, .035); c.position.y = y; g.add(c);
    const ring = part(new THREE.TorusGeometry(r * .78, .035, 8, 40), 0xffd23f, 0); ring.rotation.x = Math.PI / 2; ring.position.y = y - h * .33; g.add(ring);
    const n = 3 + (3 - i);
    for (let k = 0; k < n; k++) {
      const a = (k + i * .5) / n * TAU + i, rr = r * .78 + .02;
      const o = part(new THREE.SphereGeometry(.1 + (k % 2) * .03, 14, 12), [0xff3b3b, 0xffd23f, 0x2ec4b6, 0xff8fb1][(k + i) % 4], .02);
      o.position.set(Math.cos(a) * rr, y - h * .33, Math.sin(a) * rr); o.userData.ph = k + i; g.add(o);
    }
  });
  const st = star(.34, .14, .1, 0xffd23f, .025); st.position.y = 1.45; st.name = 'star'; g.add(st);
  const sg = sunglasses(.42); sg.position.set(0, 1.47, .15); sg.name = 'shades'; g.add(sg);
  [[-.85, -.82, 0xff3b3b, 0xffd23f], [.8, -.84, 0x6c63ff, 0xff8fb1]].forEach(([x, y, c1, c2], i) => {
    const b = part(new THREE.BoxGeometry(.42, .36, .42), c1, .03); b.position.set(x, y, .35); b.rotation.y = i ? -.5 : .4; g.add(b);
    const r1 = new THREE.Mesh(new THREE.BoxGeometry(.44, .38, .09), toon(c2)); r1.position.copy(b.position); r1.rotation.copy(b.rotation); g.add(r1);
    const r2 = new THREE.Mesh(new THREE.BoxGeometry(.09, .38, .44), toon(c2)); r2.position.copy(b.position); r2.rotation.copy(b.rotation); g.add(r2);
  });
  g.position.y = .05;
  return g;
}

/* ---------- escenario ---------- */
export const WORLD_SIZE = [2.9, 2.8, 3.2, 2.5, 3.1];   // ancho aproximado para encajar en móvil

export function createStage(canvas) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { return { ok: false }; }
  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, 1, .1, 50); cam.position.set(0, 0, 8);
  scene.add(new THREE.AmbientLight(0xffffff, 1.6));
  const key = new THREE.DirectionalLight(0xffffff, 2.6); key.position.set(-3, 4, 5); scene.add(key);
  const worlds = [makeSun(), makeEgg(), makeMoon(), makePumpkin(), makeTree()];
  const holders = worlds.map(w => { const h = new THREE.Group(); h.add(w); h.visible = false; scene.add(h); return h; });
  const state = worlds.map(() => ({ s: 0, yaw: 0, y: 0, roll: 0 }));
  const api = { ok: true, renderer, worlds, state, px: 0, py: 0, fit: 1 };

  api.resize = (w, h, dpr) => {
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    cam.aspect = w / h; cam.updateProjectionMatrix();
    const visW = 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.position.z * cam.aspect;
    api.fit = Math.min(1, visW / 3.6);
  };

  api.render = (t) => {
    worlds.forEach((w, i) => {
      const s = state[i], h = holders[i];
      h.visible = s.s > .005;
      if (!h.visible) return;
      h.scale.setScalar(Math.max(.0001, s.s) * api.fit);
      h.rotation.set(api.py * .25, s.yaw + api.px * .5, s.roll);
      h.position.y = s.y;
      if (i === 0) { w.getObjectByName('rays').rotation.z = t * .25; w.rotation.z = Math.sin(t * .8) * .04; }
      if (i === 1) { w.getObjectByName('orbit').rotation.y = t * .7; w.children.filter(c => c.name === 'ear').forEach(e => e.rotation.z = -e.userData.s * (.22 + Math.sin(t * 1.6 + e.userData.s) * .07)); w.position.y = Math.sin(t * 1.4) * .06; }
      if (i === 2) { w.getObjectByName('moon').position.y = Math.sin(t) * .06; w.getObjectByName('stars').children.forEach(c => { const u = c.userData; c.scale.setScalar(.8 + Math.sin(t * 2 + u.ph * 2) * .25); c.position.y = u.base.y + Math.sin(t + u.ph) * .08; c.rotation.z = t * .4; }); }
      if (i === 3) { w.userData.shake.scale.setScalar(1 + Math.sin(t * 2.2) * .012); }
      if (i === 4) { w.getObjectByName('star').rotation.y = t * 1.2; }
    });
    renderer.render(scene, cam);
  };

  // miniaturas para pegatinas (render único con un segundo renderer)
  api.thumbs = (size = 420) => {
    const c2 = document.createElement('canvas'); c2.width = c2.height = size;
    let r2; try { r2 = new THREE.WebGLRenderer({ canvas: c2, antialias: true, alpha: true, preserveDrawingBuffer: true }); } catch (e) { return []; }
    r2.setClearColor(0, 0); r2.outputColorSpace = THREE.SRGBColorSpace; r2.setSize(size, size, false);
    const s2 = new THREE.Scene(); s2.add(new THREE.AmbientLight(0xffffff, 1.6)); const l = new THREE.DirectionalLight(0xffffff, 2.6); l.position.set(-3, 4, 5); s2.add(l);
    const cm = new THREE.PerspectiveCamera(30, 1, .1, 50); cm.position.set(0, 0, 8.5);
    const out = [];
    worlds.forEach((w, i) => {
      const h = new THREE.Group(); h.add(w); h.rotation.y = -.5; h.scale.setScalar(1); s2.add(h);
      r2.render(s2, cm);
      const o = document.createElement('canvas'); o.width = o.height = size; o.getContext('2d').drawImage(c2, 0, 0); out.push(o);
      s2.remove(h); holders[i].add(w);
    });
    r2.dispose(); r2.forceContextLoss();
    return out;
  };
  return api;
}
