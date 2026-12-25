// Draws the pendant frames for the screen. These are display shapes, not the CAD files.
import * as THREE from "three";

const TAU = Math.PI * 2;

// Point and outward normal at distance s along a rounded rectangle, measured at offset d0.
function outline(hw, hh, r, d0) {
  const R = r + d0, q = (Math.PI / 2) * R, a = 2 * (hw - r), b = 2 * (hh - r);
  const L = 2 * (a + b) + 4 * q, cx = hw - r, cy = hh - r;
  const parts = [
    [a / 2, s => [s, hh, 0, 1]],
    [q, s => arc(cx, cy, Math.PI / 2 - s / R)],
    [b, s => [hw, cy - s, 1, 0]],
    [q, s => arc(cx, -cy, -s / R)],
    [a, s => [cx - s, -hh, 0, -1]],
    [q, s => arc(-cx, -cy, -Math.PI / 2 - s / R)],
    [b, s => [-hw, -cy + s, -1, 0]],
    [q, s => arc(-cx, cy, Math.PI - s / R)],
    [a / 2 + 1e-6, s => [-cx + s, hh, 0, 1]],
  ];
  function arc(x, y, t) { const c = Math.cos(t), n = Math.sin(t); return [x + r * c, y + r * n, c, n]; }
  const at = s => { s = ((s % L) + L) % L; for (const [len, f] of parts) { if (s <= len) return f(s); s -= len; } return [0, hh, 0, 1]; };
  return { L, at };
}

// Joins rows of points into a closed skin, and picks out a few lines of it for the drawing.
function skin(rows, { flat = false, every = 8, cols = 5, closed = true, caps = false } = {}) {
  const n = rows.length, m = rows[0].length, pos = [], idx = [], line = [];
  for (const r of rows) for (const p of r) pos.push(p[0], p[1], p[2]);
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) for (let j = 0; j < m; j++) {
    const a = i * m + j, b = ((i + 1) % n) * m + j, c = i * m + (j + 1) % m, d = ((i + 1) % n) * m + (j + 1) % m;
    idx.push(a, c, b, b, c, d);
  }
  for (let i = 0; i < n; i += every) for (let j = 0; j < m; j++) line.push(...rows[i][j], ...rows[i][(j + 1) % m]);
  for (let k = 0; k < cols; k++) { const j = Math.floor(k * m / cols); for (let i = 0; i < last; i++) line.push(...rows[i][j], ...rows[(i + 1) % n][j]); }
  if (caps) for (const e of [0, n - 1]) { // flat ends, with their own corners so the edge stays sharp
    const row = rows[e];
    const tri = THREE.ShapeUtils.triangulateShape(row.map(v => new THREE.Vector2(Math.hypot(v[0], 0) * Math.sign(v[0] || 1), v[2])), []), v0 = pos.length / 3; for (const v of row) pos.push(...v); for (const [a, b, d] of tri) idx.push(...(e ? [v0 + a, v0 + b, v0 + d] : [v0 + a, v0 + d, v0 + b]));
  }
  let g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  if (flat) g = g.toNonIndexed();
  g.computeVertexNormals();
  return { g, line };
}

const lerp = (a, b, t) => a + (b - a) * t;
function dome(d0, d1, z0, z1, n) { const o = []; for (let i = 0; i <= n; i++) { const t = i / n, c = 2 * t - 1; o.push([lerp(d0, d1, t), z0 + (z1 - z0) * Math.sqrt(Math.max(0, 1 - c * c))]); } return o; }
// Rounds off a polyline a little by doubling points near each corner, so edges catch light.
function soften(pts, e) {
  const o = [], n = pts.length;
  for (let i = 0; i < n; i++) { const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
    for (const q of [a, b]) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, k = Math.min(e / l, .45); o.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); } }
  return o;
}

const BORDER = { plain: .125, rope: .15, diamond: .16, halo: .17, coin: .15, greek: .29, pillow: .255 };

// How each design holds its bar unless another way is chosen.
export const LOCKS = { plain: "slide", diamond: "slide", halo: "prongs" };
export function frameSpec(style, size, lock = LOCKS[style] || "tabs") {
  const b = size.w * (BORDER[style] ?? .15), hw = size.w / 2 - size.w * .03, hh = size.h / 2 - size.w * .03;
  const back = lock === "slide" ? .34 + size.w * .012 : 0, T = size.t / 2 + size.w * .035 + .25 + back / 2; // the slide-in type has a thin wall behind the bar
  // The bar sits in a step cut into the back: p is how far the front lip covers it, zs the depth it stops at.
  const p = size.w * .03 + .15, zs = -T + size.t + .1 + back;
  return { lock, back, b, hw, hh, r: size.w * .1, T, p, zs, seat: zs - .05 - size.t / 2, W: 2 * (hw + b), H: 2 * (hh + b), bail: size.w * .62 };
}

// Returns { gold:[geometry], satin:[geometry], stones:{geometry,matrices}|null, lines:geometry, spec }
export function buildFrame(style, size, lock) {
  const S = frameSpec(style, size, lock), { b, hw, hh, r, T, p, zs } = S;
  const slide = S.lock === "slide", zb = zs - size.t - .14, step = slide ? [[0, -T], [0, zb], [p, zb], [p, zs], [0, zs]] : [[p, -T], [p, zs], [0, zs]]; // the pocket for the bar
  const lid = { gold: [], satin: [], stones: [] }, yCut = hh - r - size.w * .02, sc = (hw - r) + Math.PI / 2 * (r + b / 2) + (hh - r - yCut); // the slide-in type parts at height yCut
  const gold = [], satin = [], lines = []; let stones = null;
  const P = outline(hw, hh, r, b / 2), L = P.L;
  const profiles = [];
  const sweep = (N, prof, opt = {}) => {
    profiles.push(at => prof(at, Math.round(at / L * N) % N));
    const rows = [];
    for (let i = 0; i < N; i++) { const s = i / N * L, [x, y, nx, ny] = P.at(s); rows.push(prof(s, i).map(([d, z]) => [x + nx * d, y + ny * d, z])); }
    if (slide) { // a lower U and a separate top, each closed with flat ends
      const top = i => { const s = i / N * L; return s < sc || s > L - sc; }, A = [], B = []; let i0 = 0; while (top(i0)) i0++; let i1 = i0; while (!top(i1)) i1++;
      for (let i = i0; i < i1; i++) A.push(rows[i]); for (let i = i1 - 1; i <= N + i0; i++) B.push(rows[(i + N) % N]);
      for (const [part, list] of [[A, opt.satin ? satin : gold], [B, opt.satin ? lid.satin : lid.gold]]) { const k = skin(part, { every: Math.max(1, Math.round(N / 18)), cols: 0, closed: false, flat: opt.flat, caps: true }); list.push(k.g); if (!opt.flat) lines.push(...k.line); }
      return;
    }
    const k = skin(rows, { every: Math.max(1, Math.round(N / 18)), cols: 0, ...opt, ...(opt.flat ? {} : { cols: 0, every: Math.max(1, Math.round(N / 18)) }) });
    (opt.satin ? satin : gold).push(k.g); lines.push(...k.line);
  };
  const e = b * .06;

  if (style === "rope") {
    const R = b * .47, turns = Math.max(8, Math.round(L / (b * 2.1)));
    sweep(turns * 27, s => { const o = []; for (let j = 0; j < 22; j++) { const a = j / 22 * TAU, q = Math.abs(Math.cos((3 * a + turns * TAU * s / L * 1) / 2)); const k = R * (.72 + .34 * Math.sqrt(q)); o.push([b * .52 + Math.cos(a) * k, Math.sin(a) * k]); } return o; }, { every: 9, cols: 3 });
    const c = soften([[-e, zs], [-e, T * .75], [b * .14, T * .75], [b * .5, 0], [b * .55, -T], [p, -T], [p, zs]], e);
    sweep(160, () => c, { cols: 3 });
  } else if (style === "diamond") {
    const n = 2 * Math.round(L / (b * .62));
    sweep(n, (s, i) => { const u = i % 2; return [...step, [0, T * .55], [b * (u ? .22 : .42), T * (u ? .8 : 1.35)], [b * (u ? .62 : .8), T * (u ? 1.35 : .75)], [b, T * .35], [b, -T * .6], [b * .85, -T]]; }, { flat: true, every: 1e9, cols: 0 });
    const c = soften([[-b * .12, zs], [-b * .12, T * .7], [b * .06, T * .7], [b * .06, zs]], e);
    sweep(160, () => c, { cols: 2 });
  } else if (style === "coin") {
    const n = Math.round(L / (b * .3));
    sweep(n * 8, s => { const c = .5 + .5 * Math.cos(n * TAU * s / L), d = b * (1 - .11 * c * c); return [...step, [0, T * .4], [b * .2, T * .45], [b * .28, T], [b * .5, T * 1.12], [b * .74, T], [b * .82, T * .86], [d, T * .62], [d, 0], [d, -T * .62], [b * .82, -T * .9], [b * .7, -T]]; }, { every: 8, cols: 6 });
  } else if (style === "halo") {
    const c = soften([...step, [0, T * .95], [b * .13, T * .95], [b * .15, T * .55], [b * .85, T * .55], [b * .87, T * .95], [b, T * .95], [b, -T]], e * .6);
    sweep(200, () => c, { cols: 8 });
    const D = b * .7, n = Math.round(L / (D * 1.06)), mats = [], pr = [];
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), z = new THREE.Vector3(0, 0, 1);
    for (let i = 0; i < n; i++) { const [x, y, nx, ny] = P.at(i / n * L), px = x + nx * b / 2, py = y + ny * b / 2;
      q.setFromAxisAngle(z, i * .7); mats.push(m.clone().compose(new THREE.Vector3(px, py, T * .62), q, new THREE.Vector3(D, D, D)));
      const seg = 10; for (let k = 0; k < seg; k++) { const a = k / seg * TAU, a2 = (k + 1) / seg * TAU; pr.push(px + Math.cos(a) * D / 2, py + Math.sin(a) * D / 2, T * .7, px + Math.cos(a2) * D / 2, py + Math.sin(a2) * D / 2, T * .7); } }
    const isTop = x => slide && x.elements[13] > yCut; stones = { geometry: brilliant(), matrices: mats.filter(x => !isTop(x)) }; lid.stones = mats.filter(isTop);
    // grains between the stones
    const bead = new THREE.SphereGeometry(b * .085, 8, 6), all = [], allTop = [];
    for (let i = 0; i < n; i++) for (const o of [.18, .82]) { const [x, y, nx, ny] = P.at((i + .5) / n * L); (slide && y + ny * b * o > yCut ? allTop : all).push(bead.clone().translate(x + nx * b * o, y + ny * b * o, T * .85)); }
    gold.push(merge(all)); if (allTop.length) lid.gold.push(merge(allTop));
  } else if (style === "greek") {
    const base = soften([...step, [0, T * .9], [b * .2, T * .9], [b * .23, T * .55], [b * .97, T * .55], [b, T * .42], [b, -T]], e * .5);
    sweep(200, () => base, { satin: true, cols: 5 });
    const inner = soften([[-b * .02, zs], [-b * .02, T * 1.05], [b * .19, T * 1.05], [b * .19, zs]], e * .7);
    sweep(200, () => inner, { cols: 2 });
    const z0 = T * .5, z1 = T * .9; let pos = [], idx = []; const low = [pos, idx], up = [[], []];
    const band = (s0, s1, d0, d1) => { if (slide) { for (const c of [sc, L - sc]) if (s0 < c - 1e-4 && s1 > c + 1e-4) { band(s0, c, d0, d1); band(c, s1, d0, d1); return; } const m = (s0 + s1) / 2; [pos, idx] = m < sc || m > L - sc ? up : low; } const n = Math.max(1, Math.ceil((s1 - s0) / (L / 260))), v0 = pos.length / 3;
      for (let i = 0; i <= n; i++) { const [x, y, nx, ny] = P.at(lerp(s0, s1, i / n)); for (const [d, z] of [[d0, z0], [d0, z1], [d1, z1], [d1, z0]]) pos.push(x + nx * d, y + ny * d, z); }
      for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const a = v0 + i * 4 + j, c = v0 + i * 4 + (j + 1) % 4; idx.push(a, c, a + 4, a + 4, c, c + 4); }
      const e0 = v0, e1 = v0 + n * 4; idx.push(e0, e0 + 2, e0 + 1, e0, e0 + 3, e0 + 2, e1, e1 + 1, e1 + 2, e1, e1 + 2, e1 + 3);
      const K = i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
       };
    const lo = b * .3, hi = b * .9, h = (hi - lo) / 5, n = Math.round(L / (h * 6.2)), c = L / n, u = c / 6.2, w = h * .82;
    band(0, L, lo - h * .55, lo - h * .2); band(0, L, hi + h * .1, hi + h * .45);
    for (let i = 0; i < n; i++) { const s = i * c, H = k => lo + k * h;
      band(s, s + c + .001, H(0), H(0) + w);                 // running base line
      band(s + u * .4, s + u * 1.2, H(0), H(4) + w);         // up
      band(s + u * .4, s + u * 5.2, H(4), H(4) + w);         // across
      band(s + u * 4.4, s + u * 5.2, H(1.9), H(4) + w);      // down
      band(s + u * 2.4, s + u * 5.2, H(1.9), H(1.9) + w); }  // and back in
    for (const [[P0, I0], list] of [[low, gold], [up, lid.gold]]) if (I0.length) { let g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P0, 3)); g.setIndex(I0); g = g.toNonIndexed(); g.computeVertexNormals(); list.push(g); }
  } else if (style === "pillow") {
    const o = [], Z = T * 1.35, f = v => Math.sign(v) * Math.pow(Math.abs(v), .8);
    for (let j = 0; j < 30; j++) { const a = -j / 30 * TAU; const d = b / 2 + f(Math.cos(a)) * b / 2, z = f(Math.sin(a)) * Z; o.push([z < zs ? Math.max(d, p) : d, z]); }
    sweep(240, () => o, { cols: 10 });
  } else { // plain
    const o = [...step, [0, T * .5], [b * .24, T * .5], [b * .27, T * .62], ...dome(b * .3, b, T * .55, T * 1.25, 10), [b, -T * .8], [b * .9, -T]];
    sweep(220, () => o, { cols: 8 });
  }

  // what holds the bar at the back: fold-over tabs, corner prongs, or a top piece with a small screw
  const prong = S.lock === "prongs", tw = size.w * (prong ? .07 : .1), tl = size.w * (prong ? .2 : .14), tt = size.w * (prong ? .04 : .022) + .1, tabs = [];
  if (prong) { const cx = hw - r, cy = hh - r, d = (r + p) + tt * .5; for (const [i, j] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) tabs.push({ x: i * (cx + d * .7071), y: j * (cy + d * .7071), z: -T + .02, ang: Math.atan2(j, i) }); }
  else if (!slide) for (const x of [-1, 1]) for (const y of [-.5, .5]) tabs.push({ x: x * (hw + p + tt / 2), y: y * hh, z: -T + .02, ang: x > 0 ? 0 : Math.PI });
  let screw = null;
  if (slide) { // two tongues that drop into the lower part, one of them locked by the screw
    const tx = hw + p + (b - p) * .5, w = (b - p) * .42, h = size.w * .13, d = T * .8; for (const x of [-1, 1]) lid.gold.push(new THREE.BoxGeometry(w, h + .3, d).translate(x * tx, yCut - h / 2 + .1, -T * .15));
    const rs = Math.min((b - p) * .42, size.w * .055), head = new THREE.CylinderGeometry(rs, rs, rs * .5, 24).rotateX(Math.PI / 2).translate(0, 0, -rs * .25), pin = new THREE.CylinderGeometry(rs * .45, rs * .45, T * 1.1, 16).rotateX(Math.PI / 2).translate(0, 0, T * .55), slot = new THREE.BoxGeometry(rs * 1.7, rs * .3, rs * .12).translate(0, 0, -rs * .53);
    screw = { x: tx, y: yCut - h * .55, z: -T, r: rs, metal: merge([head, pin]), slot: merge([slot]) };
  }
  // rounded at the tip and rooted inside the rim, so it reads as one piece with the frame
  const ts = new THREE.Shape(), root = Math.min(.45, T * .4); ts.moveTo(-tw / 2, -root); ts.lineTo(-tw / 2, tl - tw / 2); ts.absarc(0, tl - tw / 2, tw / 2, Math.PI, 0, true); ts.lineTo(tw / 2, -root); ts.closePath();
  const tab = new THREE.ExtrudeGeometry(ts, { depth: tt, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -tt / 2).applyMatrix4(new THREE.Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 1));

  // ring and fluted bail
  const rr = size.w * .085, tube = size.w * .026, top = hh + b, ry = top + rr * .82;
  const ring = new THREE.TorusGeometry(rr, tube, 12, 36).translate(0, ry, 0); lid.gold.push(ring);
  const A = size.w * .205, B = size.w * .115, yc = ry + rr + A - tube * 2.6, wd = size.w * .165, th = size.w * .02, rows = [];
  for (let i = 0; i < 44; i++) { const a = i / 44 * TAU, k = (1 + Math.cos(a)) / 2, W = wd * (.3 + .7 * Math.pow(k, .75)), pinch = .45 + .55 * Math.pow(k, .5);
    const y0 = yc + A * Math.cos(a), z = B * pinch * Math.sin(a), l = Math.hypot(Math.cos(a) * B, Math.sin(a) * A), ny = Math.cos(a) * B / l, nz = Math.sin(a) * A / l, row = [];
    for (let j = 0; j <= 18; j++) { const u = j / 9 - 1, o = th * (.5 + 1.9 * Math.pow(Math.abs(Math.cos(1.5 * Math.PI * u)), .7) * (u * u < .12 ? 1.35 : 1)) * (1 - .25 * u * u); row.push([u * W, y0 + ny * o, z + nz * o]); }
    for (let j = 0; j <= 4; j++) { const u = 1 - j / 2; row.push([u * W * .97, y0 - ny * th * .6, z - nz * th * .6]); }
    rows.push(row); }
  const bail = skin(rows, { every: 11, cols: 0 }); lines.push(...bail.line);
  S.top = yc + A + th * 3; S.bottom = -(hh + b);

  const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.Float32BufferAttribute(lines, 3));
  // The metal you would see if you sawed across at height y: closed outlines in x and z.
  const q0 = Math.PI / 2 * (r + b / 2), a0 = 2 * (hw - r), b0 = 2 * (hh - r);
  const section = y => profiles.flatMap(f => [f(a0 / 2 + q0 + (hh - r - y)).map(([d, z]) => [hw + d, z]), f(a0 * 1.5 + 3 * q0 + b0 + (y + hh - r)).map(([d, z]) => [-hw - d, z])]);
  const L2 = { gold: merge(lid.gold), satin: lid.satin.length ? merge(lid.satin) : null, stones: lid.stones };
  const out = { lid: L2, screw, yCut, skins: null, tab: merge([tab]), tabs, section, bail: merge([bail.g]), gold: merge(gold), satin: satin.length ? merge(satin) : null, stones, ribs: lg, spec: S };
  out.skins = [out.gold, out.satin, out.bail, L2.gold, L2.satin].filter(Boolean);
  return out;
}

// Makes every solid face outwards, so a cut through it can be filled in.
function wound(g) {
  const p = g.attributes.position.array, n = g.attributes.normal.array; let v = 0;
  for (let i = 0; i < p.length; i += 9) v += p[i] * (p[i + 4] * p[i + 8] - p[i + 5] * p[i + 7]) - p[i + 1] * (p[i + 3] * p[i + 8] - p[i + 5] * p[i + 6]) + p[i + 2] * (p[i + 3] * p[i + 7] - p[i + 4] * p[i + 6]);
  if (v < 0) { for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) for (const a of [p, n]) { const t = a[i + 3 + k]; a[i + 3 + k] = a[i + 6 + k]; a[i + 6 + k] = t; } for (let i = 0; i < n.length; i++) n[i] = -n[i]; }
  return g;
}

export function merge(list) {
  const flat = list.map(g => wound(g.index ? g.toNonIndexed() : g)), n = flat.reduce((a, g) => a + g.attributes.position.count, 0);
  const p = new Float32Array(n * 3), q = new Float32Array(n * 3); let o = 0;
  for (const g of flat) { p.set(g.attributes.position.array, o); q.set(g.attributes.normal.array, o); o += g.attributes.position.array.length; }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.BufferAttribute(q, 3)); return g;
}

// A simple round brilliant, one unit across, facing +Z.
let cut; function brilliant() {
  if (cut) return cut;
  const v = [], tri = (...p) => p.forEach(q => v.push(...q)), c = (r, a, z) => [r * Math.cos(a), r * Math.sin(a), z], n = 8, s = TAU / n;
  for (let i = 0; i < n; i++) { const a = i * s, m = a + s / 2, t0 = c(.28, a, .17), t1 = c(.28, a + s, .17), k = c(.41, m, .1), g0 = c(.5, a, .01), g1 = c(.5, a + s, .01), gm = c(.5, m, .01);
    tri([0, 0, .17], t0, t1); tri(t0, k, t1); tri(t0, g0, k); tri(t1, k, g1); tri(g0, gm, k); tri(gm, g1, k); tri(g0, [0, 0, -.42], gm); tri(gm, [0, 0, -.42], g1); }
  cut = new THREE.BufferGeometry(); cut.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); cut.computeVertexNormals(); return cut;
}

// A plain gold bar with softened corners, only used to show how the frame holds it.
export function buildBar({ w, h, t }) {
  const r = w * .09, x = w / 2, y = h / 2, s = new THREE.Shape(), e = Math.min(.18, t * .2);
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  return new THREE.ExtrudeGeometry(s, { depth: t - 2 * e, bevelEnabled: true, bevelThickness: e, bevelSize: e, bevelOffset: -e, bevelSegments: 2, curveSegments: 6 }).translate(0, 0, -t / 2 + e);
}

// The drawing: only real edges (steps, facets, keys), worked out once for each frame when it is first drawn.
export function edgesOf(f) {
  return f.edges ||= f.skins.map(g => new THREE.EdgesGeometry(g, 24));
}
