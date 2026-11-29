/* النظرة اللي بتغيّرك: the film's own pieces, loaded after film.js. All drawn in chalk on the night-blue ground, all
   pure functions of the beat clock (seek and export draw the same frame).
   - the double-slit bench: source, barrier with two slits, screen; waves, fringes and particle hits on it
   - a person (a chalk silhouette), copies of them, a mask, an eye that opens, a lamp's glow, small icons */
'use strict';

const WAVE = bookSetting('--wave') || '#7fd0e8';
const BOARD = COL.board;

/* ---------- the bench ---------- */
// fixed geometry, shared by every physics beat so the cut between them shows no jump
const NZ = {
  src: [230, 380], barX: 720, slits: [320, 440], slitH: 26, top: 110, bot: 640,
  scrX: 1220, face: [1262, 1440],   // the screen's edge, and its face (where hits land), seen beside it
  yc: 380,
};
NZ.proj = y => NZ.yc + (y - NZ.src[1]) * (NZ.scrX - NZ.src[0]) / (NZ.barX - NZ.src[0]);   // a straight line from the source through a slit
NZ.bands = NZ.slits.map(NZ.proj);   // where sand lands: straight behind each slit, 255 and 505

// interference: bright and dark bands, centred, under an envelope
const fringe = y => { const u = (y - NZ.yc); return Math.cos(Math.PI * u / 62) ** 2 * Math.exp(-((u / 175) ** 2)); };
const twoBand = y => NZ.bands.reduce((a, c) => a + Math.exp(-(((y - c) / 34) ** 2)), 0) / 1.02;

function nzSource(p, t0, { o = 1 } = {}) {
  const [x, y] = NZ.src, g = G(p, { x, y, o: 0 });
  mk('circle', { r: 90, fill: 'url(#nzGlow)' }, g);
  path(g, 'M-34 -28h46l24 28-24 28h-46z', { stroke: CREAM, 'stroke-width': 3, fill: BOARD, 'stroke-linejoin': 'round' });
  mk('circle', { cx: 36, r: 7, fill: HOT }, g);
  tw(g, { o }, t0, .6);
  return g;
}
function nzBarrier(p, t0, dur = .9) {
  const [a, b] = NZ.slits, h = NZ.slitH / 2, x = NZ.barX;
  const d = `M${x} ${NZ.top}V${a - h}M${x} ${a + h}V${b - h}M${x} ${b + h}V${NZ.bot}`;
  const e = path(p, d, { stroke: CREAM, 'stroke-width': 12, 'stroke-linecap': 'round' }, { d: 0 });
  draw(e, t0, dur);
  return e;
}
function nzScreen(p, t0, dur = .9) {
  const g = G(p, { o: 0 });
  path(g, `M${NZ.scrX} ${NZ.top}V${NZ.bot}`, { stroke: CREAM, 'stroke-width': 6, 'stroke-linecap': 'round' });
  // the screen's face, turned toward us: a pale panel where the hits and bands show
  mk('rect', { x: NZ.face[0], y: NZ.top, width: NZ.face[1] - NZ.face[0], height: NZ.bot - NZ.top, rx: 6, fill: '#0a1322', stroke: SOFT, 'stroke-width': 1.5, 'stroke-dasharray': '6 6' }, g);
  tw(g, { o: 1 }, t0, dur);
  return g;
}
// the whole bench at once, already there (t0 < 0) or drawn in from t0
function nzBench(p, t0 = -1) {
  return { src: nzSource(p, t0), bar: nzBarrier(p, t0), scr: nzScreen(p, t0) };
}

// the glow behind the source and the soft lights: one radial gradient, made once per page
function nzDefs() {
  if (document.getElementById('nzGlow')) return;
  const defs = mk('defs', {}, document.getElementById('stage'));
  const gr = mk('radialGradient', { id: 'nzGlow' }, defs);
  mk('stop', { offset: '0', 'stop-color': HOT, 'stop-opacity': .55 }, gr);
  mk('stop', { offset: '1', 'stop-color': HOT, 'stop-opacity': 0 }, gr);
  const gw = mk('radialGradient', { id: 'nzWarm' }, defs);
  mk('stop', { offset: '0', 'stop-color': HOT, 'stop-opacity': .32 }, gw);
  mk('stop', { offset: '.6', 'stop-color': HOT, 'stop-opacity': .12 }, gw);
  mk('stop', { offset: '1', 'stop-color': HOT, 'stop-opacity': 0 }, gw);
  const gc = mk('radialGradient', { id: 'nzCold' }, defs);
  mk('stop', { offset: '0', 'stop-color': '#c8d4e4', 'stop-opacity': .22 }, gc);
  mk('stop', { offset: '1', 'stop-color': '#c8d4e4', 'stop-opacity': 0 }, gc);
}

// waves: rings from the source up to the barrier, then rings from each slit up to the screen, moving outward
// for ever. `amp(t)` fades the whole field. Rings are few and plain circles, clipped by two static rects.
let NZ_CLIP = 0;
function nzWaves(p, D, { from = 0, amp = () => 1, after = true, colour = WAVE } = {}) {
  const id = `nzc${++NZ_CLIP}`, defs = mk('defs', {}, p);
  const c1 = mk('clipPath', { id: id + 'a' }, defs); mk('rect', { x: NZ.src[0] + 40, y: NZ.top - 30, width: NZ.barX - NZ.src[0] - 46, height: NZ.bot - NZ.top + 60 }, c1);
  const c2 = mk('clipPath', { id: id + 'b' }, defs); mk('rect', { x: NZ.barX + 6, y: NZ.top - 30, width: NZ.scrX - NZ.barX - 10, height: NZ.bot - NZ.top + 60 }, c2);
  const gIn = mk('g', { 'clip-path': `url(#${id}a)` }, p), gOut = mk('g', { 'clip-path': `url(#${id}b)` }, p);
  const LAM = 48, V = 110, N = 11, gap = NZ.barX - NZ.src[0] - 40;
  const ring = (g) => mk('circle', { fill: 'none', stroke: colour, 'stroke-width': 2.4, r: 1, 'stroke-opacity': 0 }, g);
  const inR = Array.from({ length: N }, () => ring(gIn));
  const outR = NZ.slits.map(() => Array.from({ length: N + 3 }, () => ring(gOut)));
  inR.forEach(c => { c.setAttribute('cx', NZ.src[0] + 40); c.setAttribute('cy', NZ.src[1]); });
  outR.forEach((rs, k) => rs.forEach(c => { c.setAttribute('cx', NZ.barX); c.setAttribute('cy', NZ.slits[k]); }));
  const set = (c, r, o) => {
    const rr = r.toFixed(1), oo = o.toFixed(2);
    if (c._r !== rr) { c.setAttribute('r', rr); c._r = rr; }
    if (c._o !== oo) { c.setAttribute('stroke-opacity', oo); c._o = oo; }
  };
  clockRun(t => {
    const tt = Math.max(0, t - from), A = amp(t), front = tt * V;
    inR.forEach((c, i) => {
      const r = ((front - i * LAM) % (N * LAM) + N * LAM) % (N * LAM);
      const live = front - i * LAM > 0;
      set(c, Math.max(1, r), live ? A * .8 * (1 - r / (gap + 80)) : 0);
    });
    const front2 = front - gap;
    outR.forEach(rs => rs.forEach((c, i) => {
      const L = (N + 3) * LAM, r = ((front2 - i * LAM) % L + L) % L;
      const live = after && front2 - i * LAM > 0;
      set(c, Math.max(1, r), live ? A * .75 * Math.max(0, 1 - r / 640) : 0);
    }));
  }, D, { tail: true });
  return { gIn, gOut };
}

// fringes on the screen's face: horizontal bands whose brightness follows f(y); drawn as thin rows in one group
function nzBands(p, f, t0, { dur = 1.2, colour = HOT, o = 1, rows = 104 } = {}) {
  const g = G(p, { o: 0 }), [x0, x1] = NZ.face, h = (NZ.bot - NZ.top) / rows;
  for (let i = 0; i < rows; i++) {
    const y = NZ.top + i * h, v = f(y + h / 2);
    if (v < .03) continue;
    mk('rect', { x: x0 + 3, y, width: x1 - x0 - 6, height: h + .6, fill: colour, 'fill-opacity': (v * .85).toFixed(3) }, g);
  }
  tw(g, { o }, t0, dur, lin);
  return g;
}

// particle hits on the screen's face: n points drawn from f(y) (fixed seed), the i-th appearing at at(i); hits with a
// time below 0 are already there
function nzHits(p, f, n, at, { seed = 7, colour = CREAM, r = 3.4 } = {}) {
  const g = G(p, {}), R = rng(seed), [x0, x1] = NZ.face, hits = [];
  while (hits.length < n) {
    const y = NZ.top + 8 + R() * (NZ.bot - NZ.top - 16);
    if (R() < f(y)) hits.push([x0 + 10 + R() * (x1 - x0 - 20), y]);
  }
  hits.forEach(([x, y], i) => {
    const t = at(i), e = mk('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r, fill: colour }, g);
    if (t <= 0) put(e, { o: .9 }); else { put(e, { o: 0 }); show(e, t, .12, lin); }
  });
  g._hits = hits;
  return g;
}

// one particle flying from the source to the screen (through a slit for sand): a bright head with a glow and a tail of
// fading copies behind it. A pure function of the clock between t0 and t0 + dur
function nzFly(p, t0, dur, yEnd, { via, colour = CREAM, r = 5, faceX = NZ.face[0] + 60, D, tail = 5 } = {}) {
  const pts = via === undefined ? [[NZ.src[0] + 40, NZ.src[1]], [faceX, yEnd]] : [[NZ.src[0] + 40, NZ.src[1]], [NZ.barX, via], [faceX, yEnd]];
  const halo = mk('circle', { r: r * 3.2, fill: colour, 'fill-opacity': 0 }, p);
  const parts = Array.from({ length: tail + 1 }, (_, i) => mk('circle', { r: r * (1 - i * .13), fill: colour, 'fill-opacity': 0 }, p));
  const setO = (e, o) => { const v = o.toFixed(2); if (e._v !== v) { e.setAttribute('fill-opacity', v); e._v = v; } };
  clockRun(t => {
    const q0 = (t - t0) / dur;
    parts.forEach((e, i) => {
      const q = q0 - i * .035;
      if (q < 0 || q > 1) { setO(e, 0); return; }
      const [x, y] = along(pts, q);
      e.setAttribute('cx', x.toFixed(1)); e.setAttribute('cy', y.toFixed(1));
      setO(e, i ? .55 * (1 - i / (tail + 1)) : 1);
      if (!i) { halo.setAttribute('cx', x.toFixed(1)); halo.setAttribute('cy', y.toFixed(1)); }
    });
    setO(halo, q0 >= 0 && q0 <= 1 ? .16 : 0);
  }, D ?? t0 + dur, { tail: true });
  return parts[0];
}

/* ---------- the camera, the dust, the transitions ---------- */
// A beat's picture: a new panel, a camera group inside it that dissolves in from the ground, and a slow camera move.
// keys: [[t, cx, cy, z], ...]: the stage point shown at the centre and the zoom, eased (soft) from key to key; the last
// key keeps creeping (1.5 % more zoom by the beat's end) so no picture ever stands dead. Without keys, a gentle drift
// whose direction comes from the beat's length (deterministic, so seeking redraws the same frame).
function nzShot(D, keys, { fade = .7, dust = true } = {}) {
  const p = panel(0); nzDefs();
  if (dust) nzDust(p, D, Math.round(D * 100));
  const g = G(p, { x: 0, y: 0, s: 1, o: fade ? 0 : 1 });
  if (fade) tw(g, { o: 1 }, 0, fade, lin);
  if (!keys) {
    const k = Math.round(D * 10) % 4, dx = [40, -40, 30, -30][k], dy = [-14, 12, 16, -12][k];
    keys = [[0, 800 - dx, 450 - dy, 1.0], [D + .6, 800 + dx, 450 + dy, 1.05]];
  }
  const end = Math.max(D + .6, keys.at(-1)[0] + .01);
  const all = [...keys, [end + 4, keys.at(-1)[1], keys.at(-1)[2], keys.at(-1)[3] * 1.015]];
  const view = t => {
    if (t <= all[0][0]) return all[0];
    for (let i = 1; i < all.length; i++) if (t <= all[i][0]) {
      const a = all[i - 1], b = all[i], q = soft((t - a[0]) / (b[0] - a[0]));
      const z = Math.exp(Math.log(a[3]) + (Math.log(b[3]) - Math.log(a[3])) * q);
      return [t, a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q, z];
    }
    return all.at(-1);
  };
  let shake = [];
  clockRun(t => {
    let [, cx, cy, z] = view(t);
    shake.forEach(([t0, amp, dur]) => { const q = (t - t0) / dur; if (q > 0 && q < 1) { const a = amp * Math.sin(Math.PI * q); cx += a * Math.sin(t * 47); cy += a * Math.cos(t * 39); } });
    put(g, { x: 800 - cx * z, y: 450 - cy * z, s: z });
  }, D, { tail: true });
  g.shake = (t0, amp = 6, dur = .6) => shake.push([t0, amp, dur]);
  g.panel = p;
  return g;
}
// chalk dust floating in the light: a few soft motes drifting up and sideways, in screen space over the picture
function nzDust(p, D, seed = 1) {
  const R = rng(seed + 17), g = G(p, { o: 0 }), motes = [];
  for (let i = 0; i < 34; i++) {
    const e = mk('circle', { r: (.8 + R() * 2.2).toFixed(1), fill: CREAM }, g);
    motes.push({ e, x: R() * SW, y: R() * SH, v: 6 + R() * 14, a: 10 + R() * 30, f: .2 + R() * .5, ph: R() * 6.3, o: .08 + R() * .28 });
    e.setAttribute('fill-opacity', motes.at(-1).o.toFixed(2));
  }
  clockRun(t => motes.forEach(m => {
    const y = ((m.y - m.v * t) % SH + SH) % SH, x = m.x + m.a * Math.sin(m.f * t + m.ph);
    m.e.setAttribute('cx', x.toFixed(1)); m.e.setAttribute('cy', y.toFixed(1));
  }), D, { tail: true });
  tw(g, { o: 1 }, 0, 1.2, lin);
  return g;
}

/* ---------- people ---------- */
// a person: head and shoulders in chalk, the feet at (x, y), h tall. Filled with the ground so copies overlap cleanly
const FIG_D = h => {
  const s = h / 100;
  return `M${-24 * s} 0C${-25 * s} ${-26 * s} ${-26 * s} ${-52 * s} ${-18 * s} ${-64 * s}C${-12 * s} ${-71 * s} ${-6 * s} ${-73 * s} 0 ${-73 * s}` +
    `C${6 * s} ${-73 * s} ${12 * s} ${-71 * s} ${18 * s} ${-64 * s}C${26 * s} ${-52 * s} ${25 * s} ${-26 * s} ${24 * s} 0Z`;
};
function nzPerson(p, x, y, h, t0, { stroke = CREAM, fill = BOARD, o = 1, w = 3, from = 18, dur = .7 } = {}) {
  const g = G(p, { x, y: y + from, o: 0, s: 1, r: 0 });
  path(g, FIG_D(h), { stroke, 'stroke-width': w, fill, 'stroke-linejoin': 'round' });
  mk('circle', { cx: 0, cy: -h * .88, r: h * .12, stroke, 'stroke-width': w, fill }, g);
  g._x = x; g._y = y; g._h = h;
  tw(g, { y, o }, t0, dur, out);
  return g;
}
// copies of a person fanning out from the middle one (possible selves): returns the copies
function nzCopies(p, x, y, h, n, t0, { spread = 140, stroke = SOFT, o = .55 } = {}) {
  const res = [];
  for (let i = 0; i < n; i++) {
    const k = (i - (n - 1) / 2), g = nzPerson(p, x, y, h * (1 - Math.abs(k) * .05), -1, { stroke, o: 0, fill: 'none', w: 2 });
    put(g, { x, y, o: 0 });
    tw(g, { x: x + k * spread, o: o * (1 - Math.abs(k) * .12) }, t0 + Math.abs(k) * .12, 1.1, out);
    res.push(g);
  }
  return res;
}
// a mask held in front of a face: an oval with eye holes, its centre at (x, y)
function nzMask(p, x, y, s, t0, { fill = PAPER, o = 1 } = {}) {
  const g = G(p, { x, y: y + 20, s, o: 0 }); g.dataset.obj = 'mask';
  path(g, 'M0 -40C26 -40 34 -22 34 0C34 28 18 46 0 46C-18 46 -34 28 -34 0C-34 -22 -26 -40 0 -40Z', { fill, stroke: CREAM, 'stroke-width': 2 });
  path(g, 'M-20 -6q7 -7 14 0q-7 5 -14 0ZM6 -6q7 -7 14 0q-7 5 -14 0Z', { fill: BOARD });
  path(g, 'M-12 22q12 8 24 0', { stroke: BOARD, 'stroke-width': 3, 'stroke-linecap': 'round' });   // a fixed smile
  g._x = x; g._y = y;
  tw(g, { y, o }, t0, .6, out);
  return g;
}
// a soft circle of light around (x, y): warm (accepting) or cold (judging)
function nzLight(p, x, y, r, t0, { warm = true, o = 1, dur = 1.2 } = {}) {
  const e = mk('circle', { r, fill: warm ? 'url(#nzWarm)' : 'url(#nzCold)' }, p);   // drawn round its own origin, so it scales in place
  put(e, { x, y, s: 1, o: 0 }); tw(e, { o }, t0, dur, lin);
  return e;
}

/* ---------- the eye ---------- */
// an almond eye of width w at (x, y); its lids open as `open(t)` goes 0..1 (a function of the clock), and the iris
// can look along x with `look(t)` (-1..1). Warm (accent iris) or cold (pale, with a hard rim)
function nzEye(p, x, y, w, D, { open = () => 1, look = () => 0, warm = true, stroke = CREAM, o = 1, t0 = 0 } = {}) {
  const g = G(p, { x, y, o: 0 }), h = w * .36;
  const id = `nzeye${++NZ_CLIP}`, cp = mk('clipPath', { id }, mk('defs', {}, g)), cpath = mk('path', {}, cp);
  const inner = mk('g', { 'clip-path': `url(#${id})` }, g);
  const iris = mk('circle', { r: h * .78, fill: warm ? HOT : '#c8d4e4', 'fill-opacity': warm ? .9 : .75 }, inner);
  const pupil = mk('circle', { r: h * .34, fill: '#050a14' }, inner);
  const glint = mk('circle', { r: h * .1, cx: -h * .18, cy: -h * .22, fill: CREAM, 'fill-opacity': .9 }, inner);
  const lid = path(g, '', { stroke, 'stroke-width': Math.max(3, w / 60), fill: 'none', 'stroke-linejoin': 'round' });
  let last = '';
  clockRun(t => {
    const q = Math.max(0.02, Math.min(1, open(t))), k = h * q, L = look(t) * w * .2;
    const d = `M${-w / 2} 0Q0 ${-2 * k} ${w / 2} 0Q0 ${2 * k} ${-w / 2} 0Z`;
    const key_ = d + L.toFixed(1);
    if (key_ === last) return; last = key_;
    lid.setAttribute('d', d); cpath.setAttribute('d', d);
    const tx = `translate(${L.toFixed(1)} 0)`;
    iris.setAttribute('transform', tx); pupil.setAttribute('transform', tx); glint.setAttribute('transform', tx);
  }, D, { tail: true });
  tw(g, { o }, t0, .6);
  g._x = x; g._y = y;
  return g;
}

/* ---------- small icons, drawn on ---------- */
const ICON = {
  note: 'M-6 18a9 7 0 1 1 0 .1M3 18V-22l22 6v10l-22 -6',
  spark: 'M0 -26V26M-26 0H26M-16 -16L16 16M16 -16L-16 16',
  bubble: 'M-30 -22H30Q38 -22 38 -14V8Q38 16 30 16H-6L-20 28V16H-30Q-38 16 -38 8V-14Q-38 -22 -30 -22Z',
  smile: 'M-26 0a26 26 0 1 0 52 0a26 26 0 1 0 -52 0M-12 6q12 12 24 0M-10 -8v2M10 -8v2',
  arms: 'M0 -30a8 8 0 1 0 .1 0M0 -14V12M0 12L-14 30M0 12L14 30M-26 -22L0 -6L26 -22',
  heart: 'M0 24C-30 4 -34 -14 -22 -24C-12 -32 -2 -26 0 -18C2 -26 12 -32 22 -24C34 -14 30 4 0 24Z',
  seed: 'M0 26V-4M0 6C-18 4 -24 -8 -22 -20C-8 -18 0 -8 0 6M0 -4C14 -6 22 -18 20 -28C6 -26 -2 -16 0 -4',
  q: 'M-12 -12C-12 -30 14 -30 14 -14C14 -2 0 0 0 12M0 26v1',
  book: 'M0 -18C-12 -26 -28 -26 -36 -22V22C-28 18 -12 18 0 26C12 18 28 18 36 22V-22C28 -26 12 -26 0 -18ZM0 -18V26',
  door: 'M-26 30V-34H26V30M14 0v2',
  cross: 'M-16 -16L16 16M16 -16L-16 16',
  tick: 'M-18 2L-6 14L18 -14',
};
function nzIcon(p, name, x, y, s, t0, { stroke = CREAM, w = 3, dur = .7, fill = 'none' } = {}) {
  const g = G(p, { x, y, s }); g.dataset.obj = 'icon:' + name;
  const e = path(g, ICON[name], { stroke, 'stroke-width': w / s, fill, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, { d: 0 });
  draw(e, t0, dur);
  g._x = x; g._y = y; g._e = e;
  return g;
}

// a circle drawn round its own centre, placed at (x, y), so pop() and pulse() grow it in place
function dotAt(p, x, y, r, attrs, { s = 1, o = 1 } = {}) {
  const e = mk('circle', { r, ...attrs }, p);
  put(e, { x, y, s, o });
  return e;
}

// Arabic words set by key() but smaller, used as labels beside a picture
const lbl = (p, str, x, y, t0, o = {}) => key(p, str, x, y, t0, { size: 40, fill: SOFT, from: 10, ...o });
