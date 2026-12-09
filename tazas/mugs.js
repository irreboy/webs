/* Generador paramétrico de tazas en SVG — una sola función dibuja las 6 siluetas.
   El color se controla con variables CSS (--glaze, --glaze2, --liquid) para poder animarlo con GSAP. */
(function () {
  const cx = 150;
  let uid = 0;

  const TYPES = {
    clasica:  { label: 'La Clásica',     ml: 350, origin: 'Cualquier cocina', best: 'Café de filtro',  wt: 80,  wb: 72, h: 132, ty: 88,  ry: 17, handle: { hw: 50, sw: 16, a: .2,  b: .74 } },
    espresso: { label: 'El Espresso',    ml: 60,  origin: 'Italia',           best: 'Un solo trago',   wt: 56,  wb: 40, h: 80,  ty: 150, ry: 13, handle: { hw: 26, sw: 9,  a: .2,  b: .7 }, saucer: 84 },
    tazon:    { label: 'El Tazón',       ml: 500, origin: 'Bretaña, Francia', best: 'Café con leche',  wt: 104, wb: 56, h: 98,  ty: 128, ry: 21, handle: null },
    jarro:    { label: 'El Jarro',       ml: 500, origin: 'Baviera, Alemania',best: 'Cerveza o cacao', wt: 64,  wb: 64, h: 170, ty: 62,  ry: 15, handle: { hw: 58, sw: 19, a: .14, b: .78 } },
    te:       { label: 'La de Té',       ml: 200, origin: 'Reino Unido',      best: 'Té de las cinco', wt: 92,  wb: 46, h: 70,  ty: 150, ry: 19, handle: { hw: 32, sw: 8,  a: .12, b: .6 }, saucer: 118 },
    camping:  { label: 'La de Campamento', ml: 300, origin: 'Montañas',       best: 'Sopa al amanecer',wt: 72,  wb: 72, h: 118, ty: 100, ry: 16, handle: { hw: 44, sw: 12, a: .18, b: .76 }, band: true }
  };

  const PALETTE = [
    { id: 'tomate',  name: 'Tomate',  g: '#e8502c', g2: '#f1e8d8' },
    { id: 'cobalto', name: 'Cobalto', g: '#2b3a9f', g2: '#f4b5a4' },
    { id: 'bosque',  name: 'Bosque',  g: '#1f5a45', g2: '#f0b429' },
    { id: 'mostaza', name: 'Mostaza', g: '#f0b429', g2: '#1d130e' },
    { id: 'rosa',    name: 'Rosa',    g: '#f4a6b4', g2: '#8a1c3a' },
    { id: 'crema',   name: 'Crema',   g: '#f1e8d8', g2: '#e8502c' },
    { id: 'grafito', name: 'Grafito', g: '#2a2a2e', g2: '#f0b429' }
  ];

  const LIQUIDS = {
    cafe: '#3a1f12', te: '#b5651d', chocolate: '#5a2d1c', matcha: '#7a9a3a', leche: '#efe3cf'
  };

  const sag = (dx, w, ry) => ry * Math.sqrt(Math.max(0, 1 - (dx / w) * (dx / w)));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function pattern(kind, t, ids) {
    const { wt, wb, h, ty, ry } = t;
    const w = f => wt + (wb - wt) * f;
    const yy = f => ty + h * f;
    let out = '';
    if (kind === 'rayas') {
      [.42, .54, .66, .78].forEach(f => {
        const W = w(f), y = yy(f);
        out += `<path d="M${cx - W - 4} ${y}Q${cx} ${y + sag(0, W, ry) * 2} ${cx + W + 4} ${y}" class="pt-s" stroke-width="${f % .24 < .1 ? 7 : 4}"/>`;
      });
    } else if (kind === 'lunares') {
      [.46, .62, .78].forEach((f, r) => {
        const W = w(f);
        for (let x = -W + 14 + (r % 2) * 14; x < W - 6; x += 28) {
          out += `<circle class="pt" cx="${cx + x}" cy="${yy(f) + sag(x, W, ry)}" r="5.5"/>`;
        }
      });
    } else if (kind === 'ondas') {
      [.5, .72].forEach(f => {
        const W = w(f); let d = '';
        for (let x = -W - 6; x <= W + 6; x += 6) {
          d += `${d ? 'L' : 'M'}${cx + x} ${yy(f) + sag(x, W, ry) + Math.sin(x / 7) * 5} `;
        }
        out += `<path d="${d}" class="pt-s" stroke-width="5"/>`;
      });
    }
    return out;
  }

  function render(type = 'clasica', o = {}) {
    const t = TYPES[type] || TYPES.clasica;
    const id = ++uid;
    const { wt, wb, h, ty, ry } = t;
    const by = ty + h, bry = ry * wb / wt;
    const L = cx - wt, R = cx + wt, bl = cx - wb, br = cx + wb;
    const body = `M${L} ${ty}L${bl} ${by}A${wb} ${bry} 0 0 0 ${br} ${by}L${R} ${ty}A${wt} ${ry} 0 0 0 ${L} ${ty}Z`;
    const w = f => wt + (wb - wt) * f;
    const yy = f => ty + h * f;

    let handle = '';
    if (t.handle) {
      const { hw, sw, a, b } = t.handle;
      const xa = cx + w(a) - 4, ya = yy(a), xb = cx + w(b) - 4, yb = yy(b);
      const d = `M${xa} ${ya}C${xa + hw} ${ya - 8} ${xb + hw} ${yb + 8} ${xb} ${yb}`;
      handle = `<g class="handle"><path class="hd" d="${d}" stroke-width="${sw + 4}"/><path class="g-s" d="${d}" stroke-width="${sw}"/><path d="${d}" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="2" transform="translate(-1 -2)"/></g>`;
    }

    const saucer = t.saucer
      ? `<g class="saucer"><ellipse class="hd" cx="${cx}" cy="${by + bry * .5 + 3}" rx="${t.saucer}" ry="${t.saucer * .2}"/><ellipse class="sauc" cx="${cx}" cy="${by + bry * .5}" rx="${t.saucer}" ry="${t.saucer * .2}"/><ellipse class="sauc-in" cx="${cx}" cy="${by + bry * .5 - 1}" rx="${t.saucer * .62}" ry="${t.saucer * .11}"/></g>`
      : '';

    const sx = (f, side) => cx + side * (w(f) - 14);
    const streak = `<path d="M${sx(.1, -1)} ${yy(.1)}L${sx(.12, -1) - 1} ${yy(.12)}L${sx(.86, -1)} ${yy(.86)}L${sx(.88, -1) + 5} ${yy(.88)}Z" fill="#fff" opacity=".34"/>`;

    const liquid = o.empty ? '' :
      `<ellipse class="liq" cx="${cx}" cy="${ty + 2}" rx="${wt - 6}" ry="${ry - 5}"/><ellipse cx="${cx - wt * .3}" cy="${ty + 1}" rx="${wt * .28}" ry="${(ry - 5) * .35}" fill="#fff" opacity=".22"/>`;

    const steam = o.steam
      ? `<g class="steam-wrap" filter="url(#st${id})" transform="translate(0 ${ty - 8})">
           <path class="steam" d="M${cx - 22} 0C${cx - 40} -26 ${cx - 6} -42 ${cx - 22} -78" />
           <path class="steam" d="M${cx} 0C${cx - 18} -30 ${cx + 18} -50 ${cx} -96" />
           <path class="steam" d="M${cx + 22} 0C${cx + 6} -24 ${cx + 40} -40 ${cx + 22} -72" />
         </g>`
      : '';

    const text = o.text ? `<text class="eng" x="${cx}" y="${yy(.3)}" text-anchor="middle">${esc(o.text)}</text>` : '';
    const band = t.band ? `<rect class="band" x="${L - 4}" y="${ty - ry - 2}" width="${wt * 2 + 8}" height="${ry + 15}"/>` : '';

    return `<svg class="mug" viewBox="0 0 300 300" overflow="visible" role="img" aria-label="${t.label}" data-type="${type}">
      <defs>
        <clipPath id="cp${id}"><path d="${body}"/></clipPath>
        <linearGradient id="sh${id}" gradientUnits="userSpaceOnUse" x1="${L}" y1="0" x2="${R}" y2="0">
          <stop offset="0" stop-color="#000" stop-opacity=".34"/><stop offset=".2" stop-color="#000" stop-opacity=".04"/>
          <stop offset=".34" stop-color="#fff" stop-opacity=".16"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/>
          <stop offset=".82" stop-color="#000" stop-opacity=".12"/><stop offset="1" stop-color="#000" stop-opacity=".42"/>
        </linearGradient>
        <filter id="bl${id}" x="-30%" y="-100%" width="160%" height="300%"><feGaussianBlur stdDeviation="7"/></filter>
        <filter id="st${id}" x="-60%" y="-60%" width="220%" height="220%">
          <feTurbulence class="turb" type="fractalNoise" baseFrequency="0.012 0.035" numOctaves="2" seed="${id % 9}" result="n"/>
          <feDisplacementMap in="SourceGraphic" in2="n" scale="22"/><feGaussianBlur stdDeviation="1.6"/>
        </filter>
      </defs>
      <ellipse class="ground" cx="${cx + 6}" cy="${by + bry * .6 + (t.saucer ? 8 : 4)}" rx="${(t.saucer || wb) + 26}" ry="${(t.saucer || wb) * .17}" fill="#000" opacity=".26" filter="url(#bl${id})"/>
      ${saucer}${handle}
      <path class="g" d="${body}"/>
      <g clip-path="url(#cp${id})">${band}${pattern(o.pattern, t)}</g>
      ${text}
      <path d="${body}" fill="url(#sh${id})"/>
      ${streak}
      <ellipse class="rim" cx="${cx}" cy="${ty}" rx="${wt}" ry="${ry}"/>
      <ellipse class="inn" cx="${cx}" cy="${ty + .5}" rx="${wt - 5}" ry="${ry - 3.5}"/>
      ${liquid}${steam}
    </svg>`;
  }

  function mount(el, type, o = {}) {
    el.innerHTML = render(type, o);
    const svg = el.firstElementChild;
    if (o.g) svg.style.setProperty('--glaze', o.g);
    if (o.g2) svg.style.setProperty('--glaze2', o.g2);
    if (o.liquid) svg.style.setProperty('--liquid', o.liquid);
    return svg;
  }

  window.MUGS = { TYPES, PALETTE, LIQUIDS, render, mount };
})();
