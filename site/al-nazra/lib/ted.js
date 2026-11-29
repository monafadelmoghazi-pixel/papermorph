/* النظرة اللي بتغيّرك, v2: the film's pieces in a TED-Ed-like look, loaded after film.js and nazra.js (whose bench
   geometry, waves, hits, bands and camera it reuses). Flat shapes with soft gradients on paper: a warm light paper and a
   deep plum ground, plum ink, coral for feeling, violet for the quantum and the cold gaze, gold for warmth.
   No hard cut anywhere: each scene ends with an outro (a jagged sweep, an iris, a rising edge) that covers the frame
   in the next scene's ground, and the next scene starts on that same ground. */
'use strict';

const TD = {
  paper: '#ece6e2', plum: '#3b2a35', ink: '#2e2029', mauve: '#8e6b82', rose: '#c9a3b5', blush: '#e7d2da',
  coral: '#ef6a4f', peach: '#ff9f73', violet: '#7b6cf0', gold: '#ffcf6a', shirt: '#f6f1ee', sand: '#c99a6b',
  slate: '#5d4a58',
};
// ink for words on each ground
const INK_ON = { light: TD.plum, dark: TD.shirt };
const SOFT_ON = { light: '#7a6472', dark: '#c9b3c1' };

function tdDefs() {
  if (document.getElementById('tdSkin')) return;
  const defs = mk('defs', {}, document.getElementById('stage'));
  const lin = (id, a, b, x2 = 1, y2 = 1) => {
    const g = mk('linearGradient', { id, x1: 0, y1: 0, x2, y2 }, defs);
    mk('stop', { offset: '0', 'stop-color': a }, g); mk('stop', { offset: '1', 'stop-color': b }, g);
  };
  const rad = (id, c, o0, o1 = 0) => {
    const g = mk('radialGradient', { id }, defs);
    mk('stop', { offset: '0', 'stop-color': c, 'stop-opacity': o0 }, g);
    mk('stop', { offset: '.55', 'stop-color': c, 'stop-opacity': o0 * .35 }, g);
    mk('stop', { offset: '1', 'stop-color': c, 'stop-opacity': o1 }, g);
  };
  lin('tdSkin', '#8a7cf5', '#f39a95');        // the reference's violet-to-pink skin
  lin('tdSkin2', '#6d79f0', '#e38fb0');
  lin('tdShirt', '#fbf8f6', '#e2d8dc', 0, 1);
  lin('tdSlab', '#9b7a90', '#6f5568', 1, 0);
  lin('tdScreen', '#d8b6c6', '#b48ea4', 0, 1);
  rad('tdWarm', TD.gold, .55); rad('tdCoral', TD.coral, .55); rad('tdCold', '#9f95ff', .4); rad('tdLamp', TD.gold, .8);
  for (const [id, f] of [['texL', 'paper-light'], ['texD', 'paper-dark']]) {
    const pt = mk('pattern', { id, patternUnits: 'userSpaceOnUse', width: SW, height: SH }, defs);
    mk('image', { href: `../img/${f}.webp`, width: SW, height: SH }, pt);
  }
}
const TEX = { light: 'url(#texL)', dark: 'url(#texD)' };

/* ---------- a scene: ground, camera, outro ---------- */
// tdShot(D, theme, keys, opts): a new panel on its ground (light or dark paper) with a camera group over it. keys as
// nzShot's ([[t, cx, cy, z], ...]); without keys a slow drift. `fade` dissolves the camera group in (the ground stays).
function tdShot(D, theme, keys, { fade = 0 } = {}) {
  tdDefs(); nzDefs();
  const p = panel(0);
  mk('rect', { x: 0, y: 0, width: SW, height: SH, fill: TEX[theme] }, p);
  const g = G(p, { x: 0, y: 0, s: 1, o: fade ? 0 : 1 });
  if (fade) tw(g, { o: 1 }, 0, fade, lin);
  if (!keys) {
    const k = Math.round(D * 10) % 4, dx = [30, -30, 24, -24][k], dy = [-10, 10, 12, -10][k];
    keys = [[0, 800 - dx, 450 - dy, 1.0], [D + 1.2, 800 + dx, 450 + dy, 1.04]];
  }
  const all = [...keys, [Math.max(D + 1.2, keys.at(-1)[0] + .01) + 4, keys.at(-1)[1], keys.at(-1)[2], keys.at(-1)[3] * 1.012]];
  const view = t => {
    if (t <= all[0][0]) return all[0];
    for (let i = 1; i < all.length; i++) if (t <= all[i][0]) {
      const a = all[i - 1], b = all[i], q = soft((t - a[0]) / (b[0] - a[0]));
      return [t, a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q, Math.exp(Math.log(a[3]) + (Math.log(b[3]) - Math.log(a[3])) * q)];
    }
    return all.at(-1);
  };
  const shakes = [];
  // The frame guard: nothing visible may be cut by the frame's edge while the camera moves. Every frame, each text and
  // each drawn object (data-obj) in the shot is measured in the shot's own coordinates and run along the camera's path:
  // if it would cross the edge within LOOK s it fades out (style opacity, over the engine's own attribute) so that it is
  // gone by then, and it fades back in FADE s after it last touched the edge. A pure function of the clock, so seeking
  // and the export draw the same frame. tools/al-nazra/frame_check.py checks the result.
  const LOOK = .7, FADE = .45, M = -8;   // M: a box must keep 8 px inside the frame (stricter than the checker's 2)
  const screenBox = ([x0, y0, x1, y1], v) => [800 + (x0 - v[1]) * v[3], 450 + (y0 - v[2]) * v[3], 800 + (x1 - v[1]) * v[3], 450 + (y1 - v[2]) * v[3]];
  const cut = b => { const inside = b[0] >= -M && b[2] <= SW + M && b[1] >= -M && b[3] <= SH + M, outside = b[2] <= 0 || b[0] >= SW || b[3] <= 0 || b[1] >= SH; return !inside && !outside; };
  const guarded = () => [...g.querySelectorAll('text, [data-obj]')].filter(e => e.tagName !== 'text' || !e.parentElement.closest('[data-obj]'));
  const worldBox = e => {
    let bb; try { bb = e.getBBox(); } catch { return null; }
    if (!bb.width && !bb.height) return null;
    const m = g.getScreenCTM().inverse().multiply(e.getScreenCTM());
    const xs = [], ys = [];
    for (const [px, py] of [[bb.x, bb.y], [bb.x + bb.width, bb.y], [bb.x, bb.y + bb.height], [bb.x + bb.width, bb.y + bb.height]]) {
      xs.push(m.a * px + m.c * py + m.e); ys.push(m.b * px + m.d * py + m.f);
    }
    // a text's ink reaches past its box (Cairo's marks above the line, a shadda, a hamza): pad it by a fifth of its height
    const pad = e.tagName === 'text' ? .2 * (Math.max(...ys) - Math.min(...ys)) : 0;
    return [Math.min(...xs) - pad / 2, Math.min(...ys) - pad, Math.max(...xs) + pad / 2, Math.max(...ys) + pad];
  };
  clockRun(t => {
    let [, cx, cy, z] = view(t);
    shakes.forEach(([t0, amp, dur]) => { const q = (t - t0) / dur; if (q > 0 && q < 1) { const a = amp * Math.sin(Math.PI * q); cx += a * Math.sin(t * 47); cy += a * Math.cos(t * 39); } });
    put(g, { x: 800 - cx * z, y: 450 - cy * z, s: z });
    for (const e of guarded()) {
      const wb = worldBox(e);
      let k = 1;
      if (wb) {
        // ahead: the first moment it would be cut; behind: the last moment it was
        for (let i = 0; i <= 7; i++) { const tau = t + LOOK * i / 7; if (cut(screenBox(wb, view(tau)))) { k = Math.min(k, (tau - t) / FADE); break; } }
        for (let i = 1; i <= 5; i++) { const tau = t - FADE * i / 5; if (tau >= 0 && cut(screenBox(wb, view(tau)))) { k = Math.min(k, (t - tau) / FADE); break; } }
      }
      k = Math.max(0, Math.min(1, k));
      const want = k >= .999 ? '' : (((e._o ?? 1) * k).toFixed(3));
      if (e._guard !== want) { e.style.opacity = want; e._guard = want; }
    }
  }, D, { tail: true });
  g.shake = (t0, amp = 6, dur = .6) => shakes.push([t0, amp, dur]);
  g.panel = p; g.theme = theme; g.D = D;
  return g;
}

// the outro: a shape grows over the whole frame in the next scene's ground, from t0 for dur s. kind:
//   'sweep' a jagged dark-paper edge sweeping across (from: 'right' or 'left'), 'iris' a circle from (x, y),
//   'rise' an uneven edge rising from the bottom, 'fall' from the top. The beat then holds on that ground and the
//   next scene starts on it: no cut shows.
function tdOut(g, t0, to, kind = 'sweep', { x = 800, y = 450, from = 'right', dur = .85 } = {}) {
  const e = path(g.panel, '', { fill: TEX[to] });
  const jag = [0, .06, -.04, .09, .02, -.06, .05, -.02, .07, 0];
  prog(q => {
    const s = io(q);
    let d = '';
    if (kind === 'iris') {
      const r = 1 + s * 1900;
      d = `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
    } else if (kind === 'sweep') {
      // a slanted, jagged edge travelling across, wide enough to clear the frame
      const span = SW + 700, edge = from === 'right' ? SW + 350 - s * span : -350 + s * span;
      const pts = jag.map((j, i) => [edge + (from === 'right' ? 1 : -1) * (i / (jag.length - 1) * 260 - 130 + j * 300), i / (jag.length - 1) * SH]);
      const far = from === 'right' ? SW + 800 : -800;
      d = `M${far} ${-20}L${pts[0][0]} ${-20}` + pts.map(([px, py]) => `L${px.toFixed(1)} ${py.toFixed(1)}`).join('') + `L${pts.at(-1)[0]} ${SH + 20}L${far} ${SH + 20}Z`;
    } else {   // rise / fall: an uneven edge crossing the height
      const yy = kind === 'rise' ? SH + 60 - s * (SH + 160) : -60 + s * (SH + 160);
      const n = 9, ps = Array.from({ length: n }, (_, i) => [i / (n - 1) * (SW + 40) - 20, yy + jag[i] * 260]);
      const farY = kind === 'rise' ? SH + 400 : -400;
      d = `M-20 ${farY}` + ps.map(([px, py]) => `L${px.toFixed(1)} ${py.toFixed(1)}`).join('') + `L${SW + 20} ${farY}Z`;
    }
    e.setAttribute('d', d);
  }, t0, dur, lin);
  return e;
}

/* ---------- people ---------- */
// a flat person, feet at (x, y), h tall, built in units of h/100. pose: stand, hug (arms wrapped round themselves),
// head (hands on the head), open (arms wide), kneel (bowed on the knees), down (head bowed, arms down). face: the way
// they look, 'r' / 'l' / 'f'. Colours: shirt, pants, hair, skin (a gradient by default).
function tdPerson(p, x, y, h, t0, { pose = 'stand', face = 'f', shirt = 'url(#tdShirt)', pants = TD.plum, hair = TD.ink,
  skin = 'url(#tdSkin)', o = 1, from = 16, dur = .7, edge = TD.ink, line = 0, dark = false } = {}) {
  if (dark && pants === TD.plum) pants = TD.mauve;
  const u = h / 100, g = G(p, { x, y: y + from, o: 0, s: 1, r: 0 }); g.dataset.obj = 'person';
  const inner = G(g, { s: u });
  const sw = line ? { stroke: edge, 'stroke-width': line / u } : {};
  const kneel = pose === 'kneel';
  const dy = kneel ? 22 : 0;   // a kneeling body sits lower
  const bow = kneel || pose === 'down' ? 1 : 0;
  // legs
  if (kneel) {
    path(inner, 'M-12 0H16Q20 0 20 -5V-12Q20 -18 13 -20L2 -25L-10 -26Q-14 -24 -13 -18Z', { fill: pants, ...sw });
    mk('ellipse', { cx: -12, cy: -2, rx: 6, ry: 3, fill: TD.ink }, inner);
  } else {
    path(inner, 'M-10 -48L-9 -2H-1L0 -40L1 -2H9L10 -48Z', { fill: pants, ...sw });
    mk('ellipse', { cx: -6, cy: -1, rx: 6, ry: 2.6, fill: TD.ink }, inner);
    mk('ellipse', { cx: 6, cy: -1, rx: 6, ry: 2.6, fill: TD.ink }, inner);
  }
  const up = G(inner, { y: dy, r: bow ? 12 : 0 });
  // torso
  path(up, 'M-15 -76Q-17 -78 -12 -80H12Q17 -78 15 -76L12 -46H-12Z', { fill: shirt, ...sw });
  // arms by pose: [shoulder -> elbow -> hand] per side
  const A = {
    stand: [[-13, -77, -17, -62, -15, -48], [13, -77, 17, -62, 15, -48]],
    down: [[-13, -77, -15, -62, -12, -49], [13, -77, 15, -62, 12, -49]],
    hug: [[-13, -77, -15, -64, 7, -64], [13, -77, 15, -66, -6, -68]],
    head: [[-13, -77, -24, -88, -8, -98], [13, -77, 24, -88, 8, -98]],
    open: [[-13, -77, -26, -84, -38, -96], [13, -77, 26, -84, 38, -96]],
    kneel: [[-13, -77, -12, -62, -4, -56], [13, -77, 12, -62, 4, -56]],
  }[pose] || [];
  const arms = A.map(([a, b, c, d, e2, f]) => {
    path(up, `M${a} ${b}Q${c} ${d} ${e2} ${f}`, { stroke: shirt === 'url(#tdShirt)' ? '#efe7ea' : shirt, 'stroke-width': 7, 'stroke-linecap': 'round', fill: 'none' });
    mk('circle', { cx: e2, cy: f, r: 3.4, fill: skin }, up);
  });
  // neck, head, hair, face
  mk('rect', { x: -3, y: -85, width: 6, height: 7, fill: skin }, up);
  const hd = G(up, { x: 0, y: -92, r: bow ? 14 : 0 });
  mk('circle', { cx: 0, cy: 0, r: 9.5, fill: skin, ...sw }, hd);
  const hs = face === 'l' ? -1 : 1;
  path(hd, face === 'f' ? 'M-10 -1Q-11 -11 0 -11Q11 -11 10 -1Q6 -6 0 -6Q-6 -6 -10 -1Z' : `M${-10 * hs} 2Q${-11 * hs} -11 ${1 * hs} -10Q${9 * hs} -9 ${8 * hs} -4Q${2 * hs} -6 ${-3 * hs} -3L${-6 * hs} 4Z`, { fill: hair });
  if (face === 'f') { mk('circle', { cx: -3.5, cy: 1, r: 1.1, fill: TD.ink }, hd); mk('circle', { cx: 3.5, cy: 1, r: 1.1, fill: TD.ink }, hd); }
  else mk('circle', { cx: 5 * hs, cy: 0, r: 1.2, fill: TD.ink }, hd);
  g._x = x; g._y = y; g._h = h; g._head = [x, y - (92 - dy) * u];
  tw(g, { y, o }, t0, dur, out);
  return g;
}
// where a person's head sits (for a mask or a glow), from tdPerson's own record
const tdHead = g => g._head;
// several people: a row or a ring, with varied shirts
const SHIRTS = ['url(#tdShirt)', TD.rose, TD.mauve, '#d9c6cf', TD.blush, '#b9a7d9'];
function tdCrowd(p, spots, h, t0, opt = {}) {
  return spots.map(([x, y, pose, face], i) => tdPerson(p, x, y, h * (1 - (i % 3) * .04), t0 + i * .1, { shirt: SHIRTS[i % SHIRTS.length], pose: pose || 'stand', face: face || 'f', hair: i % 2 ? TD.slate : TD.ink, ...opt }));
}

/* ---------- light ---------- */
// a soft glow: warm (gold), coral (feeling, pain) or cold (violet); drawn round its own centre so it can grow
function tdGlow(p, x, y, r, t0, kind = 'warm', { o = 1, dur = 1.2 } = {}) {
  const e = mk('circle', { r, fill: { warm: 'url(#tdWarm)', coral: 'url(#tdCoral)', cold: 'url(#tdCold)', lamp: 'url(#tdLamp)' }[kind] }, p);
  put(e, { x, y, s: 1, o: 0 }); tw(e, { o }, t0, dur, lin);
  return e;
}
// a cone of light from above onto (x, y): a spotlight, warm or cold
function tdSpot(p, x, y, w, t0, { warm = true, o = .55, top = -40 } = {}) {
  const id = `tdsp${Math.round(x)}${Math.round(y)}${warm ? 'w' : 'c'}`;
  if (!document.getElementById(id)) {
    const gr = mk('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 }, document.querySelector('#stage defs'));
    mk('stop', { offset: '0', 'stop-color': warm ? TD.gold : '#b8b0ff', 'stop-opacity': .05 }, gr);
    mk('stop', { offset: '1', 'stop-color': warm ? TD.gold : '#b8b0ff', 'stop-opacity': .7 }, gr);
  }
  const e = G(p, { o: 0 });
  path(e, `M${x - 26} ${top}L${x + 26} ${top}L${x + w / 2} ${y}L${x - w / 2} ${y}Z`, { fill: `url(#${id})` });
  mk('ellipse', { cx: x, cy: y, rx: w / 2, ry: w * .09, fill: warm ? TD.gold : '#b8b0ff', 'fill-opacity': .35 }, e);
  tw(e, { o }, t0, .8, lin);
  return e;
}

/* ---------- the eye, flat ---------- */
function tdEye(p, x, y, w, D, { open = () => 1, look = () => 0, cold = false, t0 = 0, o = 1 } = {}) {
  const g = G(p, { x, y, o: 0 }), h = w * .36; g.dataset.obj = 'eye';
  const id = `tdeye${++NZ_CLIP}`, cp = mk('clipPath', { id }, mk('defs', {}, g)), cpath = mk('path', {}, cp);
  const white = path(g, '', { fill: TD.shirt });
  const inner = mk('g', { 'clip-path': `url(#${id})` }, g);
  const iris = mk('circle', { r: h * .8, fill: cold ? 'url(#tdSkin2)' : TD.coral }, inner);
  const ring = mk('circle', { r: h * .8, fill: 'none', stroke: cold ? '#4d47a8' : '#c94a32', 'stroke-width': h * .08 }, inner);
  const pupil = mk('circle', { r: h * .36, fill: TD.ink }, inner);
  const glint = mk('circle', { r: h * .11, cx: -h * .2, cy: -h * .24, fill: '#fff' }, inner);
  const lid = path(g, '', { stroke: TD.ink, 'stroke-width': Math.max(3, w / 55), fill: 'none', 'stroke-linejoin': 'round' });
  let last = '';
  clockRun(t => {
    const q = Math.max(.02, Math.min(1, open(t))), k = h * q, L = look(t) * w * .2;
    const d = `M${-w / 2} 0Q0 ${-2 * k} ${w / 2} 0Q0 ${2 * k} ${-w / 2} 0Z`, key_ = d + L.toFixed(1);
    if (key_ === last) return; last = key_;
    lid.setAttribute('d', d); cpath.setAttribute('d', d); white.setAttribute('d', d);
    const tx = `translate(${L.toFixed(1)} 0)`;
    [iris, ring, pupil, glint].forEach(e => e.setAttribute('transform', tx));
  }, D, { tail: true });
  tw(g, { o }, t0, .5);
  g._x = x; g._y = y;
  return g;
}

/* ---------- the bench, flat ---------- */
// the lamp (a warm glowing housing), the barrier as a slab with two slits, the screen as a tilted panel with its face
function tdBench(p, theme, t0 = -1, { lamp = true, barrier = true, screen = true } = {}) {
  const b = {};
  const [sx, sy] = NZ.src;
  if (lamp) {
    b.lamp = G(p, { x: sx, y: sy, o: 0 });
    mk('circle', { r: 110, fill: 'url(#tdLamp)' }, b.lamp);
    path(b.lamp, 'M-40 -30H10L36 -14V14L10 30H-40Q-48 30 -48 22V-22Q-48 -30 -40 -30Z', { fill: theme === 'dark' ? TD.rose : TD.mauve });
    path(b.lamp, 'M-40 -30H10L18 -24H-34Q-42 -24 -42 -16V24Q-48 22 -48 22V-22Q-48 -30 -40 -30Z', { fill: '#fff', 'fill-opacity': .25 });
    mk('ellipse', { cx: 36, cy: 0, rx: 6, ry: 14, fill: TD.gold }, b.lamp);
    tw(b.lamp, { o: 1 }, t0, .6);
  }
  if (barrier) {
    b.bar = G(p, { o: 0 });
    const [a, c] = NZ.slits, hh = NZ.slitH / 2, X = NZ.barX, T = 14;
    for (const [y0, y1] of [[NZ.top, a - hh], [a + hh, c - hh], [c + hh, NZ.bot]]) {
      mk('rect', { x: X - T / 2, y: y0, width: T, height: y1 - y0, fill: 'url(#tdSlab)' }, b.bar);
      mk('rect', { x: X + T / 2, y: y0 + 8, width: 8, height: y1 - y0, fill: TD.ink, 'fill-opacity': theme === 'dark' ? .5 : .18 }, b.bar);
    }
    tw(b.bar, { o: 1 }, t0, .6);
  }
  if (screen) {
    b.scr = G(p, { o: 0 });
    mk('rect', { x: NZ.scrX - 5, y: NZ.top, width: 10, height: NZ.bot - NZ.top, rx: 3, fill: TD.rose }, b.scr);
    mk('rect', { x: NZ.face[0], y: NZ.top, width: NZ.face[1] - NZ.face[0], height: NZ.bot - NZ.top, rx: 8, fill: theme === 'dark' ? '#2a1e27' : '#d9cdd2' }, b.scr);
    mk('rect', { x: NZ.face[0], y: NZ.top, width: NZ.face[1] - NZ.face[0], height: NZ.bot - NZ.top, rx: 8, fill: 'none', stroke: TD.rose, 'stroke-width': 3 }, b.scr);
    tw(b.scr, { o: 1 }, t0, .6);
  }
  return b;
}

// a word or two in the film's sans, coloured for the ground
const tw2 = (p, str, x, y, t0, theme, o = {}) => key(p, str, x, y, t0, { size: 46, fill: INK_ON[theme], from: 12, ...o });
const tsoft = (p, str, x, y, t0, theme, o = {}) => key(p, str, x, y, t0, { size: 36, fill: SOFT_ON[theme], from: 10, ...o });

// a flat icon: a stroked path in a hue, optionally filled (reuses nazra's ICON shapes)
const tdIcon = (p, name, x, y, s, t0, colour, o = {}) => nzIcon(p, name, x, y, s, t0, { stroke: colour, w: 5, ...o });
