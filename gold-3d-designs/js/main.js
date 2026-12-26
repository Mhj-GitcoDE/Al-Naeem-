import * as THREE from "three";
import { collections, sizes } from "./designs.js?v=261226115019";
import { LOCKS, buildFrame, buildBar, edgesOf, merge } from "./frames.js?v=261226115019";
import { LOGO } from "./logo.js?v=261226115019";
import { specs } from "./specs.js?v=261226115019";
import { tests } from "./tests.js?v=261226115019";
import { cad } from "./cad.js?v=261226115019";
import { unlockFile } from "./lock.js?v=261226115019";
import { results, mesh, YIELD } from "./results.js?v=261226115019";

const $ = (q, r = document) => r.querySelector(q);
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const calm = matchMedia("(prefers-reduced-motion:reduce)");
const all = collections.flatMap(c => c.designs.map(d => ({ ...d, collection: c })));
const frames = all.filter(d => d.style);
const state = { design: all[0], size: sizes[3], split: 55, spinX: .1, spinY: -.45, drag: false, hold: 0, goal: 0, zoom: "real", lock: LOCKS[all[0].style] || "tabs" };

/* ---------- page content from designs.js ---------- */
const stages = [];
const stage = (node, make, opt = {}) => { const s = { node, make, item: null, ...opt }; stages.push(s); return s; };

const tabs = $("#styles"), sizeBox = $("#sizes");
for (const d of all) { const b = el("button", "chip", d.name); b.type = "button"; b.dataset.id = d.id; b.onclick = () => pick(d); tabs.append(b); }
for (const s of sizes) { const b = el("button", "key", s.name); b.type = "button"; b.dataset.id = s.id; b.onclick = () => { state.size = s; refresh(); }; sizeBox.append(b); }

const wall = $("#wall");
for (const c of collections) {
  const sec = el("div", "group"), head = el("h3", null, c.name), grid = el("div", "grid");
  if (collections.length > 1) sec.append(head);
  for (const d of c.designs) {
    const card = el("button", "card"), slab = el("span", "slab"), pod = el("span", "pod"), name = el("strong", null, d.name), text = el("span", "say", d.text || "");
    card.type = "button"; card.append(slab, pod, name, text);
    card.onclick = () => { pick(d); $("#showroom").scrollIntoView({ behavior: calm.matches ? "auto" : "smooth" }); };
    const s = stage(pod, () => make(d, sizes[3]), { tilt: [0, 0], fit: .9 });
    card.onpointermove = e => { if (e.pointerType === "touch") return; const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; s.tilt = [x, y]; slab.style.transform = `perspective(700px) rotateY(${x * 12}deg) rotateX(${-y * 10}deg)`; };
    card.onpointerleave = () => { s.tilt = [0, 0]; slab.style.transform = ""; };
    grid.append(card);
  }
  sec.append(grid); wall.append(sec);
}

const row = $("#lineup"), lineup = [];
for (const s of sizes) {
  const b = el("button", "stand"), pod = el("span", "pod"), base = el("span", "base"), name = el("strong", null, s.name), dim = el("span", "dim", `${s.w} × ${s.h} mm`);
  b.type = "button"; b.dataset.id = s.id; b.style.setProperty("--w", s.w); b.append(pod, base, name, dim);
  b.onclick = () => { state.size = s; refresh(); $("#showroom").scrollIntoView({ behavior: calm.matches ? "auto" : "smooth" }); };
  row.append(b); lineup.push(stage(pod, () => make(rowDesign(), s), { scale: true, kind: "lineup" }));
}
const rowDesign = () => state.design.style ? state.design : frames[0];

const main = stage($("#stage"), () => make(state.design, state.size, "split", state.lock), { main: true, fit: .84 });
stage($("#orbit"), makeOrbit, { orbit: true });
stage($("#labStage"), () => makeLab(), { lab: true, fit: .74 });
document.querySelectorAll("[data-hold]").forEach(n => stage(n, () => make(state.design.style ? state.design : frames[0], sizes[3], { hold: +n.dataset.hold }, "tabs"), { fit: .92, back: true }));
document.querySelectorAll("[data-step]").forEach(n => stage(n, () => make(frames[frames.length - 1], sizes[3], n.dataset.step === "held" ? { hold: 1 } : n.dataset.step), { fit: .9 }));

function pick(d) { state.design = d; state.lock = LOCKS[d.style] || "tabs"; refresh(true); }
function refresh(newDesign) {
  for (const b of tabs.children) b.setAttribute("aria-pressed", b.dataset.id === state.design.id);
  for (const b of sizeBox.children) b.setAttribute("aria-pressed", b.dataset.id === state.size.id);
  for (const b of row.children) b.setAttribute("aria-pressed", b.dataset.id === state.size.id);
  const f = !!state.design.style, s = state.size;
  $("#name").textContent = state.design.name; $("#text").textContent = state.design.text || "";
  $("#sizeBlock").hidden = !f; $("#spec").textContent = f ? `For a ${s.name} bar, ${s.w} × ${s.h} × ${s.t.toFixed(2)} mm` : state.design.collection.name;
  $("#lockBlock").hidden = !f; for (const b of document.querySelectorAll("[data-lock]")) b.setAttribute("aria-pressed", b.dataset.lock === state.lock);
  $("#rowName").textContent = rowDesign().name;
  showSpecs();
  drop(main); if (newDesign) for (const s of stages) if (s.kind === "lineup" || s.back) drop(s);
}

/* the measured sizes of every frame, from specs.js */
const COLS = [["Bar", r => sizes.find(s => s.id === r.size)?.name], ["Overall with bail", r => pair(r.w, r.hBail)], ["Frame only", r => pair(r.w, r.h)], ["Depth", r => num(r.depth)], ["Border", r => num(r.border)], ["Window", r => pair(r.winW, r.winH)], ["Bar pocket", r => pair(r.pocketW, r.pocketH, r.pocketD)], ["Gap each side", r => num(r.gap)], ["Thinnest metal", r => num(r.thin)], ["Ring wire", r => num(r.wire)], ["Chain opening", r => num(r.chain)], ["22K weight", r => r.grams == null ? "–" : r.grams.toFixed(2) + " g"]];
const num = v => v == null ? "–" : (+v).toFixed(2), pair = (...v) => v.some(x => x == null) ? "–" : v.map(x => (+x).toFixed(1)).join(" × ");
function showSpecs() {
  const list = specs.filter(r => r.design === state.design.id), box = $("#specs"); box.hidden = !list.length; for (const n of document.querySelectorAll(".toSpecs")) n.hidden = !list.length;
  if (!list.length) return;
  $("#specName").textContent = state.design.name; const t = $("#specTable"); t.textContent = "";
  const hr = t.createTHead().insertRow(); for (const [n] of COLS) { const c = el("th", null, n); c.scope = "col"; hr.append(c); }
  const tb = t.createTBody(); for (const r of list) { const tr = tb.insertRow(); if (r.size === state.size.id) tr.className = "on"; COLS.forEach(([, f], i) => { const c = el(i ? "td" : "th", null, f(r)); if (!i) c.scope = "row"; tr.append(c); }); }
}

/* ---------- 3D ---------- */
let renderer, scene, camera, env, clock = 0;
const canvas = $("#scene");
const goldCut = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0), lineCut = new THREE.Plane(new THREE.Vector3(1, 0, 0), 0);
const M = {};
try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, stencil: true, powerPreference: "high-performance" }); }
catch { document.body.classList.add("flat"); }

function lights() {
  // A small photo studio: long soft boxes in a dark blue room, so polished gold has something to reflect.
  const s = new THREE.Scene(); s.background = new THREE.Color(0x3a3230);
  const box = (w, h, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  box(5, 9, -7, 3, 4, 0xfff1d6, 5); box(1.6, 12, 6.5, 1, 5, 0xffffff, 9); box(12, 3, 0, 8, 2, 0xfff6e4, 5);
  box(9, 1.2, 0, -6, 5, 0xffb760, 3); box(14, 7, 0, -9, 6, 0xffd9a0, .9); box(4, 6, 6, -2, -6, 0x5f86ff, 3); box(16, 9, -3, 3, 11, 0xfff0d0, .95); box(16, 4, 3, -5, 11, 0xffcf8a, .3); box(3, 8, -8, -1, -4, 0xffd08a, 2);
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, .025).texture; p.dispose(); return t;
}

function materials() {
  const gold = o => new THREE.MeshStandardMaterial({ color: 0xffcd5c, metalness: 1, roughness: .17, envMapIntensity: 1.15, side: THREE.DoubleSide, ...o });
  M.gold = gold(); M.satin = gold({ roughness: .46, color: 0xc48a2c });
  M.logo = new THREE.MeshBasicMaterial({ color: 0xf2c14a, toneMapped: false }); // one flat shade on every side
  M.bar = gold({ color: 0xffe597, roughness: .4, envMapIntensity: 1.7 });
  const pic = n => { const t = new THREE.TextureLoader().load("assets/" + n); t.anisotropy = 8; return t; };
const lady = pic("lady.jpg"); lady.colorSpace = THREE.SRGBColorSpace;
  M.figure = gold({ color: 0xffffff, map: lady, metalness: .35, roughness: .38, envMapIntensity: 1.25, normalMap: pic("lady-relief.jpg"), emissive: 0xffffff, emissiveMap: lady, emissiveIntensity: .42 });
  M.tab = gold({ roughness: .34, envMapIntensity: 1.5 });
  M.stone = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: .25, roughness: .02, envMapIntensity: 2.4, ior: 2.3, iridescence: .7, iridescenceIOR: 1.6, flatShading: true, side: THREE.DoubleSide });
  M.wax = new THREE.MeshPhysicalMaterial({ color: 0x2f7fe0, roughness: .42, clearcoat: .35, clearcoatRoughness: .4, side: THREE.DoubleSide });
  M.raw = gold({ roughness: .68, color: 0xc9954a, envMapIntensity: .85 });
  M.line = new THREE.LineBasicMaterial({ color: 0xffc83d, transparent: true, opacity: .7, depthWrite: false });
  for (const k of ["gold", "satin", "stone", "tab"]) { M[k + "Cut"] = M[k].clone(); M[k + "Cut"].clippingPlanes = [goldCut]; }
  // the drawing side: dark solid faces hide what is behind, then edges and an outline on top
  M.face = new THREE.MeshBasicMaterial({ color: 0x12276b, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 1.5 });
  M.rib = new THREE.LineBasicMaterial({ color: 0xffc83d, transparent: true, opacity: .24 }); M.line.opacity = .95;
  M.rim = new THREE.MeshBasicMaterial({ color: 0xffc83d, side: THREE.BackSide });
  M.rim.onBeforeCompile = c => { c.uniforms.grow = { value: .009 }; c.vertexShader = "uniform float grow;\n" + c.vertexShader.replace("#include <project_vertex>", "vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.); vec3 away = normalize(normalMatrix * normal); mvPosition.xyz += away * grow; gl_Position = projectionMatrix * mvPosition;").replace("#include <begin_vertex>", "vec3 transformed = position;"); };
  for (const k of ["line", "face", "rib", "rim"]) { M[k + "Cut"] = M[k].clone(); M[k + "Cut"].onBeforeCompile = M[k].onBeforeCompile; M[k + "Cut"].clippingPlanes = [lineCut]; }
  // counts how many skins lie behind each point of the cut, so the solid metal there can be filled
  const count = (side, op) => new THREE.MeshBasicMaterial({ side, colorWrite: false, depthWrite: false, depthTest: false, clippingPlanes: [goldCut], stencilWrite: true, stencilFunc: THREE.AlwaysStencilFunc, stencilFail: op, stencilZFail: op, stencilZPass: op });
  M.countBack = count(THREE.BackSide, THREE.IncrementWrapStencilOp); M.countFront = count(THREE.FrontSide, THREE.DecrementWrapStencilOp);
  M.cap = new THREE.MeshBasicMaterial({ map: hatching(), side: THREE.DoubleSide, stencilWrite: true, stencilRef: 0, stencilFunc: THREE.NotEqualStencilFunc, stencilFail: THREE.ReplaceStencilOp, stencilZFail: THREE.ReplaceStencilOp, stencilZPass: THREE.ReplaceStencilOp });
  M.sheet = new THREE.MeshBasicMaterial({ color: 0xffdf8a, transparent: true, opacity: .1, side: THREE.DoubleSide, depthWrite: false });
  M.sheetLine = new THREE.LineBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: .85 });
}

let hatch;
function hatching() {
  if (hatch) return hatch;
  const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"); g.fillStyle = "#ffd56b"; g.fillRect(0, 0, 64, 64); g.strokeStyle = "#7a4a08"; g.lineWidth = 9;
  for (const o of [-64, 0, 64]) { g.beginPath(); g.moveTo(o - 8, 72); g.lineTo(o + 72, -8); g.stroke(); }
  hatch = new THREE.CanvasTexture(c); hatch.wrapS = hatch.wrapT = THREE.RepeatWrapping; hatch.repeat.set(1.3, 1.3); hatch.colorSpace = THREE.SRGBColorSpace; hatch.anisotropy = 8; return hatch;
}
// adds the line-drawing version of a frame to a body; c is "Cut" when only one side is drawn
function draw(body, f, pivots, c = "", mat = k => M[k + c]) {
  for (const g of f.skins) body.add(new THREE.Mesh(g, mat("face")), new THREE.Mesh(g, mat("rim")));
  for (const g of edgesOf(f)) body.add(new THREE.LineSegments(g, mat("line")));
  body.add(new THREE.LineSegments(f.ribs, mat("rib")));
  const te = f.tabEdges ||= new THREE.EdgesGeometry(f.tab, 24);
  for (const p of pivots) p.add(new THREE.Mesh(f.tab, mat("face")), new THREE.LineSegments(te, mat("line")));
  if (f.stones) { const e = f.stoneEdges ||= new THREE.TorusGeometry(.5, .035, 4, 20), m = new THREE.InstancedMesh(e, mat("rim").clone(), (f.stones.all ||= [...f.stones.matrices, ...f.lid.stones]).length); m.material.side = THREE.DoubleSide; m.material.onBeforeCompile = () => {}; m.material.clippingPlanes = mat("rim").clippingPlanes; f.stones.all.forEach((x, i) => m.setMatrixAt(i, x)); m.frustumCulled = false; body.add(m); }
}

const store = new Map();
function shape(style, size, lock = LOCKS[style] || "tabs") { const k = style + size.id + lock; if (!store.has(k)) store.set(k, buildFrame(style, size, lock)); return store.get(k); }

function make(design, size, look = "", lock) {
  const spin = new THREE.Group(), body = new THREE.Group(), root = new THREE.Group(); root.add(spin); spin.add(body);
  if (!design.style) { loadModel(design, root, body); return root; }
  const f = shape(design.style, size, lock), S = f.spec, lid = new THREE.Group(), cut = look === "split" ? "Cut" : "";
  const metal = look === "wax" ? M.wax : look === "raw" ? M.raw : M["gold" + cut], satin = look === "wax" ? M.wax : look === "raw" ? M.raw : M["satin" + cut];
  if (look !== "lines") {
    body.add(new THREE.Mesh(f.gold, metal)); body.add(lid); const bail = new THREE.Mesh(f.bail, metal); bail.name = "bail"; lid.add(bail, new THREE.Mesh(f.lid.gold, metal)); if (f.lid.satin) lid.add(new THREE.Mesh(f.lid.satin, satin));
    if (f.lid.stones.length) { const m = new THREE.InstancedMesh(f.stones.geometry, M["stone" + cut], f.lid.stones.length); f.lid.stones.forEach((x, i) => m.setMatrixAt(i, x)); m.frustumCulled = false; lid.add(m); } if (f.satin) body.add(new THREE.Mesh(f.satin, satin));
    if (f.stones) { const m = new THREE.InstancedMesh(f.stones.geometry, M["stone" + cut], f.stones.matrices.length); f.stones.matrices.forEach((x, i) => m.setMatrixAt(i, x)); m.frustumCulled = false; m.name = "stones"; body.add(m); }
  }
  const pivots = []; // the four tabs, each on its own bend line
  const steel = metal === M.gold ? M.tab : metal === M.goldCut ? M.tabCut : metal; let screw = null;
  if (f.screw && look !== "lines") { screw = new THREE.Group(); screw.add(new THREE.Mesh(f.screw.metal, steel), new THREE.Mesh(f.screw.slot, M.face)); screw.position.set(f.screw.x, f.screw.y, f.screw.z); body.add(screw); }
  for (const q of f.tabs) { const h = new THREE.Group(), g = new THREE.Group(); h.position.set(q.x, q.y, q.z); h.rotation.z = q.ang; h.add(g); g.userData.side = 1; if (look !== "lines") g.add(new THREE.Mesh(f.tab, steel)); body.add(h); pivots.push(g); }
  let bar = null; if (look === "split" || look.hold != null) { bar = new THREE.Mesh(buildBar(size), M.bar); body.add(bar);
    // the lady of plenty on the front, our logo on the back
    const face = new THREE.Mesh(new THREE.PlaneGeometry(size.w * .97, size.h * .97), M.figure); face.position.z = size.t / 2 + .012; bar.add(face);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(size.w * .97, size.h * .97), stampOf(size)); back.rotation.y = Math.PI; back.position.z = -size.t / 2 - .012; bar.add(back); }
  let sheet = null;
  let half = null; // when cut, the drawing side is moved away so the sawn face can be seen
  if (look === "lines") draw(body, f, pivots);
  else if (cut) { half = new THREE.Group(); body.add(half); draw(half, f, f.tabs.map(q => { const g = new THREE.Group(); g.position.set(q.x, q.y, q.z); g.rotation.z = q.ang; half.add(g); return g; }), cut); }
  if (cut) {
    // fill the cut: count skins, then paint the hatch only where the saw meets metal
    for (const g of f.skins) for (const m of [M.countBack, M.countFront]) { const x = new THREE.Mesh(g, m); x.renderOrder = -3; body.add(x); }
    sheet = new THREE.Group(); const hh = S.top - S.bottom, d = size.w * .62, pg = new THREE.PlaneGeometry(d, hh * 1.04).rotateY(Math.PI / 2);
    const uv = pg.attributes.uv, pp = pg.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pp.getZ(i) * 14 / size.w * .8, pp.getY(i) * 14 / size.w * .8);
    const cap = new THREE.Mesh(pg, M.cap); cap.renderOrder = -2; const film = new THREE.Mesh(pg, M.sheet); film.renderOrder = 5; const edge = new THREE.LineSegments(new THREE.EdgesGeometry(pg), M.sheetLine); edge.renderOrder = 6; sheet.add(cap, film, edge); sheet.position.y = (S.top + S.bottom) / 2; body.add(sheet);
  }
  if (look === "raw") { const g = new THREE.CylinderGeometry(1.5, 1.1, 7, 20).translate(0, S.bottom - 2.6, 0), h = new THREE.CylinderGeometry(3.2, 2.4, 2.4, 28).translate(0, S.bottom - 7, 0); body.add(new THREE.Mesh(merge([g, h]), M.raw)); }
  const lo = look === "raw" ? S.bottom - 8.2 : S.bottom;
  body.position.y = -(S.top + lo) / 2;
  root.userData = { h: S.top - lo, w: S.W, S, lo, mid: (S.top + lo) / 2, sheet, half, body, lid, screw, lock: S.lock, bar, pivots, size };
  hold(root, look.hold ?? (cut ? state.hold : 0));
  return root;
}

// k runs from 0 (empty, tabs open) through .6 (bar seated) to 1 (tabs folded over its back)
function hold(root, k) {
  const { bar, pivots, S, size } = root.userData; if (!pivots) return;
  const ease = x => x * x * (3 - 2 * x), a = ease(Math.min(1, k / .6)), b = ease(Math.max(0, (k - .6) / .4));
  if (root.userData.lock === "slide") { // lift the top, slide the bar down its slot, close the top, turn the screw in
    const { lid, screw } = root.userData, at = (p, q) => ease(Math.max(0, Math.min(1, (k - p) / (q - p)))), up = at(.02, .22) - at(.66, .88), out = k <= 0 || k >= 1 ? 0 : at(0, .08) - at(.88, 1), h = size.h;
    lid.position.set(up * S.W * .95, up * h * .22, 0); lid.rotation.z = -up * .3; if (screw) { screw.position.z = -S.T - out * size.w * .55; screw.rotation.z = out * 9; screw.position.x += 0; }
    if (bar) { bar.visible = k > .2; bar.position.set(0, (1 - at(.24, .64)) * h * 1.08, S.seat); } return;
  }
  if (bar) { bar.visible = k > 0; bar.position.z = S.seat - (1 - a) * size.w * 1.1; }
  for (const p of pivots) p.rotation.y = p.userData.side * b * Math.PI / 2 * .98;
}

async function loadModel(d, root, body) {
  root.userData = { h: 1, w: 1 };
  try {
    const { GLTFLoader } = await import("../vendor/loaders/GLTFLoader.js"), g = (await new GLTFLoader().loadAsync(d.model)).scene;
    const b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
    g.traverse(o => { if (!o.isMesh) return; if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals(); if (!d.ownColours) o.material = M.gold; });
    g.position.sub(c); body.add(g); root.userData = { h: Math.max(s.y, s.z), w: Math.max(s.x, s.z) };
  } catch { if (d === state.design) $("#text").textContent = `This model could not be loaded. Check that ${d.model} is in the repository.`; }
}

// our raised diamond logo for the back of the show bar
// The back of the bar, struck like a minted one: everything stands up from a satin field. A height picture is drawn
// first (border, logo, weight, fineness, serial number), and the light and shade are worked out from it.
const stampStore = new Map();
function stampOf(size) {
  if (stampStore.has(size.id)) return stampStore.get(size.id);
  const n = 1024, k = Math.round(n * size.h / size.w), cv = () => { const c = document.createElement("canvas"); c.width = n; c.height = k; return c; };
  const shade = cv(), bump = cv(), rough = cv(), tex = c => { const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; }, T = [tex(shade), tex(bump), tex(rough)]; T[0].colorSpace = THREE.SRGBColorSpace;
  const serial = "ANJ " + String(sizes.indexOf(size) + 1).padStart(6, "0"), [num, unit] = size.stamp.split(" ");
  const strike = () => {
    const c = cv(), x = c.getContext("2d", { willReadFrequently: true }); x.fillStyle = "#000"; x.fillRect(0, 0, n, k); x.strokeStyle = x.fillStyle = "#fff";
    for (const [q, w] of [[62, 9], [84, 3]]) { x.lineWidth = w; x.beginPath(); x.roundRect(q, q, n - 2 * q, k - 2 * q, 104 - q * .55); x.stroke(); }
    const s = 6.5, y0 = k * .235; x.beginPath(); for (const [o, holes] of LOGO) for (const a of [o, ...holes]) { for (let i = 0; i < a.length; i += 2) x[i ? "lineTo" : "moveTo"](n / 2 + a[i] * s, y0 - a[i + 1] * s); x.closePath(); } x.fill("evenodd");
    x.textAlign = "center"; x.textBaseline = "alphabetic";
    const line = (t, y, px, gap) => { x.font = `600 ${px}px Cinzel, "Times New Roman", serif`; x.letterSpacing = gap + "px"; x.fillText(t, n / 2 + gap / 2, y); return x.measureText(t).width - gap; };
    line(num, k * .56, 236, 4); line(unit, k * .627, 84, 24);
    const w = line("FINE GOLD", k * .733, 66, 12), r = (n - 250 - w) / 2 - 26; for (const a of [125, n - 125 - r]) x.fillRect(a, k * .733 - 25, r, 5);
    line("999.9", k * .818, 142, 8); line(serial, k * .893, 62, 10);
    const soft = (f) => { const d = cv(), g = d.getContext("2d", { willReadFrequently: true }); g.filter = `blur(${f}px)`; g.drawImage(c, 0, 0); return g.getImageData(0, 0, n, k).data; };
    const H = soft(1.8), W = soft(9), out = [shade, bump, rough].map(e => e.getContext("2d")), D = out.map(g => g.createImageData(n, k)), at = (a, b) => H[(Math.max(0, Math.min(k - 1, b)) * n + Math.max(0, Math.min(n - 1, a))) * 4] / 255;
    for (let b = 0; b < k; b++) for (let a = 0; a < n; a++) {
      const i = (b * n + a) * 4, h = H[i] / 255, near = Math.max(0, W[i] / 255 - h), dx = (at(a - 1, b) - at(a + 1, b)) * 3.4, dy = (at(a, b + 1) - at(a, b - 1)) * 3.4, m = 1 / Math.hypot(dx, dy, 1);
      const lit = (at(a + 2, b + 2) - at(a - 2, b - 2)) * .30, grain = (((a * 7919 ^ b * 104729) * 31 >>> 3) % 97 / 97 - .5) * .035 * (1 - h), v = Math.max(.25, .69 + h * .32 - near * .5 + lit + grain);
      D[0].data[i] = Math.min(255, 252 * v); D[0].data[i + 1] = Math.min(255, (172 + 26 * h) * v); D[0].data[i + 2] = Math.min(255, (48 + 44 * h) * v);
      D[1].data[i] = 127.5 + dx * m * 127.5; D[1].data[i + 1] = 127.5 - dy * m * 127.5; D[1].data[i + 2] = 127.5 + m * 127.5;
      D[2].data[i] = D[2].data[i + 2] = 255; D[2].data[i + 1] = 255 * (.56 - h * .3); for (const d of D) d.data[i + 3] = 255;
    }
    out.forEach((g, i) => g.putImageData(D[i], 0, 0)); T.forEach(t => { t.needsUpdate = true; });
  };
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, map: T[0], normalMap: T[1], roughnessMap: T[2], roughness: 1, metalness: .5, envMapIntensity: 1.25, emissive: 0xffffff, emissiveMap: T[0], emissiveIntensity: .48 });
  strike(); document.fonts?.load("600 100px Cinzel").then(strike); stampStore.set(size.id, m); return m;
}

function makeLogo() {
  const root = new THREE.Group(), spin = new THREE.Group(); root.add(spin);
  const pts = a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push(new THREE.Vector2(a[i], a[i + 1])); return o; };
  const shapes = LOGO.map(([o, h]) => { const s = new THREE.Shape(pts(o)); s.holes = h.map(x => new THREE.Path(pts(x))); return s; });
  const g = new THREE.ExtrudeGeometry(shapes, { depth: 1.2, bevelEnabled: false, curveSegments: 1 }).translate(0, 0, -.6);
  spin.add(new THREE.Mesh(g, M.logo)); root.userData = { h: 66, w: 98 }; return root;
}

/* ---------- the opening: seven frames circling the logo, in drifting gold dust ---------- */
let opened = 0;
function makeOrbit() {
  const root = new THREE.Group(), all = new THREE.Group(); root.add(all); const logo = makeLogo(); all.add(logo);
  const plate = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([[-23.5, 34], [23.5, 34], [49, 14.8], [49, 10.5], [0, -34], [-49, 10.5], [-49, 14.8]].map(q => new THREE.Vector2(...q)))), new THREE.MeshBasicMaterial({ color: 0x0c1c55, side: THREE.DoubleSide })); plate.position.z = -1.4; logo.children[0].add(plate);
  // one frame for every bar size, big and small taking turns, each in a different design and all at one scale
  const ring = [8, 0, 6, 2, 7, 1, 5, 3, 4].filter(i => sizes[i]).map((i, j) => { const g = make(frames[(j * 3 + 6) % frames.length], sizes[i], { hold: 1 }), tag = plaque(sizes[i].name); g.userData.tag = tag; all.add(g, tag); return g; });
  const n = 420, p = new Float32Array(n * 3), seed = []; for (let i = 0; i < n; i++) { seed.push([(Math.random() - .5) * 30, Math.random() * 14, (Math.random() - .7) * 18, .15 + Math.random() * .5, Math.random() * 6]); }
  const c = document.createElement("canvas"); c.width = c.height = 32; const x = c.getContext("2d"), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, "#fff"); gr.addColorStop(.25, "rgba(255,220,130,.9)"); gr.addColorStop(1, "rgba(255,190,60,0)"); x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); const dust = new THREE.Points(g, new THREE.PointsMaterial({ size: .11, map: new THREE.CanvasTexture(c), color: 0xffcf66, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); dust.frustumCulled = false; all.add(dust);
  // light rays like a cut stone, behind everything
  const v = []; for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2, r0 = 3.1 + (i % 2) * .5, r1 = i % 4 ? 7 : 12; v.push(Math.cos(a) * r0 * 1.35, Math.sin(a) * r0, -3, Math.cos(a) * r1 * 1.35, Math.sin(a) * r1, -5); }
  const rg = new THREE.BufferGeometry(); rg.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); const rays = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xffc83d, transparent: true, opacity: .22 })); all.add(rays);
  root.userData = { h: 1, w: 1, logo, ring, dust, seed, rays }; return root;
}
function plaque(text) {
  const c = document.createElement("canvas"); c.width = 256; c.height = 80; const x = c.getContext("2d"), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const ink = () => { x.clearRect(0, 0, 256, 80); x.font = "600 46px Saira, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.lineWidth = 9; x.strokeStyle = "rgba(6,14,48,.85)"; x.strokeText(text, 128, 42); x.fillStyle = "#ffe9b0"; x.fillText(text, 128, 42); t.needsUpdate = true; };
  ink(); document.fonts?.load("600 46px Saira").then(ink); return new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
}
function placeOrbit(r, I, t) {
  const U = I.userData, W = r.width * k, H = r.height * k, wide = vw > 860; if (!document.body.classList.contains("locked")) opened = Math.min(1, opened + (calm.matches ? 1 : .0075));
  const e = 1 - Math.pow(1 - opened, 3), R = Math.min(W * (wide ? .37 : .42), 7.4) * e, ls = Math.min(W * (wide ? .29 : .56), H * .52) / 98 * (1.5 - .5 * e);
  U.logo.scale.setScalar(ls); U.logo.position.set(0, H * .10, 0); U.logo.children[0].rotation.set(look.y * .16, Math.sin(t * .5) * .16 + look.x * .18, 0);
  const n = U.ring.length, tilt = (wide ? .41 : 1.12) + look.y * .06, fs = Math.min(H * (wide ? .36 : .27), W * .30) / 70;
  U.ring.forEach((g, i) => { const a = i / n * Math.PI * 2 + t * .16 + look.x * .25 + (1 - e) * 4, x = Math.cos(a) * R, z = Math.sin(a) * R * .34, half = g.userData.h * fs / 2, ry = H * (wide ? .27 : .33); g.position.set(x, Math.max(-H / 2 + half + H * .07, H * (wide ? .03 : .05) - Math.sin(a) * ry * e) + Math.sin(t * .8 + i) * .06, z); g.scale.setScalar(fs * (.35 + .65 * e)); g.children[0].rotation.set(.06, -.5 * Math.cos(a) + Math.sin(t * .7 + i * 2) * .22 + (1 - e) * 6, 0);
    const T = g.userData.tag, s = g.scale.x, w = Math.max(.95, Math.min(1.5, W * .1)); T.scale.set(w, w * .3125, 1); T.position.set(g.position.x, g.position.y - g.userData.h * s / 2 - w * .17, z + .1); T.material.opacity = Math.max(0, e * 2 - 1); });
  const p = U.dust.geometry.attributes.position; U.seed.forEach((s, i) => p.setXYZ(i, s[0] + Math.sin(t * .3 + s[4]) * .5, (s[1] + t * s[3]) % 14 - 7, s[2])); p.needsUpdate = true;
  U.rays.rotation.z = t * .02; U.rays.material.opacity = .22 * e;
}

/* ---------- the simulation lab ---------- */
const TESTS = { tug: ["Pull", "The bottom of the frame is held and the ring is pulled up with 20 N, like a chain that catches on something."], bend: ["Bend", "The frame rests on its two ends, face up, and both long sides are pressed down with 10 N in all."], squeeze: ["Squeeze", "One long side is held and the other is pushed in with 20 N, like a hard grip on an empty frame."], shake: ["Vibrate", "The frame floats free and rings at its first natural note. The colours show which parts move most."], heat: ["Torch", "The ring is held at 650 °C, as when a jeweller solders it. The picture shows the heat after two seconds."] };
const lab = { test: "tug", design: "pillow", x: .12, y: -.6, drag: false }, BANDS = ["#1a2bd8", "#1f7fe8", "#25c3e6", "#2fd99a", "#6fdc3c", "#c9e02c", "#f7c51f", "#f5801b", "#e0241c"];
const packs = {}; let bandTex;
function unpack(m) {
  const b = Uint8Array.from(atob(m.data), c => c.charCodeAt(0)).buffer; let o = 0; const n = m.points, q = new Uint16Array(b, 0, n * 3); o = n * 6; if (o % 4) o += 4 - o % 4;
  const tri = n > 65535 ? new Uint32Array(b, o, m.tris * 3) : new Uint16Array(b.slice(o, o + m.tris * 6)); o += m.tris * (n > 65535 ? 12 : 6);
  const rest = new Float32Array(n * 3); for (let i = 0; i < n; i++) { rest[i * 3] = q[i * 3] * m.scale + m.origin[0]; rest[i * 3 + 1] = q[i * 3 + 2] * m.scale + m.origin[2]; rest[i * 3 + 2] = -(q[i * 3 + 1] * m.scale + m.origin[1]); }
  const T = {}; for (const t of m.tests) { const val = new Uint8Array(b, o, n); o += n; const d = new Int8Array(b, o, n * 3); o += n * 3; const mv = new Float32Array(n * 3); for (let i = 0; i < n; i++) { mv[i * 3] = d[i * 3] / 127; mv[i * 3 + 1] = d[i * 3 + 2] / 127; mv[i * 3 + 2] = -d[i * 3 + 1] / 127; } T[t.id] = { ...t, val, mv }; }
  return { n, tri, rest, T };
}
function makeLab() {
  const root = new THREE.Group(), spin = new THREE.Group(), body = new THREE.Group(); root.add(spin); spin.add(body); root.userData = { h: 40, w: 26, body };
  const want = lab.design; (packs[want] ||= import(`../fea/${want}.js`).then(x => unpack(x.default))).then(P => {
    if (root.userData.off || want !== lab.design) return;
    if (!bandTex) { const c = document.createElement("canvas"); c.width = 9; c.height = 1; const x = c.getContext("2d"); BANDS.forEach((b, i) => { x.fillStyle = b; x.fillRect(i, 0, 1, 1); }); bandTex = new THREE.CanvasTexture(c); bandTex.magFilter = bandTex.minFilter = THREE.NearestFilter; bandTex.generateMipmaps = false; bandTex.colorSpace = THREE.SRGBColorSpace; }
    const g = new THREE.BufferGeometry(), R = P.T[lab.test]; g.setAttribute("position", new THREE.BufferAttribute(P.rest.slice(), 3)); g.setIndex(new THREE.BufferAttribute(P.tri, 1));
    const uv = new Float32Array(P.n * 2); for (let i = 0; i < P.n; i++) { uv[i * 2] = .001 + R.val[i] / 255 * .998; uv[i * 2 + 1] = .5; } g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    const f = g.toNonIndexed(); f.computeVertexNormals(); g.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ map: bandTex, metalness: 0, roughness: .75, envMapIntensity: .62, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: bandTex, emissiveIntensity: .3, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    const seen = new Set(), ed = []; for (let i = 0; i < P.tri.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const u = P.tri[i + a], v = P.tri[i + b], q = u < v ? u * 70000 + v : v * 70000 + u; if (!seen.has(q)) { seen.add(q); ed.push(u, v); } }
    const lg = new THREE.BufferGeometry(); lg.setAttribute("position", g.attributes.position); lg.setIndex(ed); const wire = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x06102e, transparent: true, opacity: .5 }));
    const m = new THREE.Mesh(g, mat); m.frustumCulled = wire.frustumCulled = false; body.add(m, wire);
    g.computeBoundingBox(); const B = g.boundingBox, mid = (B.min.y + B.max.y) / 2; body.position.y = -mid;
    const arrow = (x, y, z, dx, dy, dz, len) => body.add(new THREE.ArrowHelper(new THREE.Vector3(dx, dy, dz), new THREE.Vector3(x, y, z), len, 0xffffff, 2.2, 1.5)), X = B.max.x;
    if (lab.test === "tug") arrow(0, B.max.y + .4, 0, 0, 1, 0, 6); if (lab.test === "bend") for (const s of [-1, 1]) arrow(s * (X - 1.2), 0, 9.5, 0, 0, -1, 6.5); if (lab.test === "squeeze") arrow(X + 7, 0, 0, -1, 0, 0, 6.4);
    Object.assign(root.userData, { h: B.max.y - B.min.y + (lab.test === "tug" ? 8 : 2), w: X * 2 + (lab.test === "squeeze" ? 12 : 3), P, R, g, wire });
  }).catch(() => { $("#labNote").textContent = "This result could not be loaded. Refresh the page to try again."; });
  return root;
}
function placeLab(I, t) {
  const U = I.userData; I.children[0].rotation.set(lab.x, lab.y + (lab.drag ? 0 : Math.sin(t * .35) * .12), 0); if (!U.g) return; U.wire.visible = $("#labMesh").checked;
  if (lab.test === "heat") return; const s = lab.test === "shake" ? Math.sin(t * 7) * 2 : (calm.matches ? 1 : .5 - .5 * Math.cos(t * 1.6)) * 2.4, p = U.g.attributes.position, a = p.array, r = U.P.rest, m = U.R.mv; for (let i = 0; i < a.length; i++) a[i] = r[i] + m[i] * s; p.needsUpdate = true;
}
function showLab(rebuild = true) {
  const R = results[lab.design], fixed = !!R.tug; if (lab.test === "tug" && !fixed) lab.test = "bend";
  for (const b of $("#labTests").children) { b.setAttribute("aria-pressed", b.dataset.id === lab.test); b.disabled = b.dataset.id === "tug" && !fixed; } for (const b of $("#labDesigns").children) b.setAttribute("aria-pressed", b.dataset.id === lab.design);
  $("#labText").textContent = TESTS[lab.test][1]; const name = all.find(d => d.id === lab.design).name, nums = [], T = lab.test; let hi, lo = 0, unit = "MPa", note;
  if (R[T] && T !== "heat") { const [F, s, u] = R[T], lim = F * YIELD / s; hi = null; nums.push(["Load", F + " N"], ["Highest stress", s + " MPa"], ["Moves", u < 1000 ? (u / 1000).toFixed(3) + " mm" : u], ["Starts to bend at", lim.toFixed(0) + " N"], ["Verdict", lim >= F ? "Holds" : "Bends early"]); note = `${name}: ${lim >= F ? "the highest stress stays under" : "the highest stress goes over"} the 90 MPa yield assumed for soft 22K. ${lim.toFixed(0)} N is about ${(lim / 9.81).toFixed(1)} kg.`; if (T === "tug") note += ` Hanging still, this frame and a 10 g bar weigh about ${((R.grams + 10 + 1.05) / 1000 * 9.81).toFixed(2)} N.`; if (T === "squeeze") note += ` The bar pocket narrows by ${(R.pocket / 1000).toFixed(3)} mm.`; }
  else if (T === "shake") { nums.push(["First note", R.modes[0] + " Hz"], ["Second", R.modes[1] + " Hz"], ["Third", R.modes[2] + " Hz"]); unit = "movement"; note = `${name} rings at ${R.modes[0]} Hz. Walking shakes a pendant only a few times a second, so it should not set the frame ringing.`; }
  else { const at = s => R.heat.find(h => h[0] === s); nums.push(["Middle, after 2 s", at(2)[1] + " °C"], ["Bottom, after 2 s", at(2)[2] + " °C"], ["Middle, after 10 s", at(10)[1] + " °C"], ["Bottom, after 10 s", at(10)[2] + " °C"]); unit = "°C"; note = `${name}: gold carries heat quickly, so the whole frame gets hot within seconds. Bars and stones must go in after soldering.`; }
  $("#labNums").replaceChildren(...nums.flatMap(([a, b]) => { const d = el("dd", b === "Bends early" ? "bad" : b === "Holds" ? "ok" : null, b); return [el("dt", null, a), d]; }));
  $("#labNote").textContent = note + (T === "heat" ? "" : T === "shake" ? " The movement is enlarged." : " Colours show the average around each point, so the scale tops out below the highest stress. The movement is enlarged.");
  const paint = () => { packs[lab.design]?.then?.(P => { const r = P.T[lab.test]; if (!r || T !== lab.test) return; const box = $("#labScale"); box.replaceChildren(el("b", null, unit)); for (let i = 8; i >= 0; i--) { const row = el("span"), sw = el("i"); sw.style.background = BANDS[i]; const top = r.lo + (r.hi - r.lo) * (i + 1) / 9; row.append(sw, document.createTextNode(T === "shake" ? (i === 8 ? "most" : i === 0 ? "least" : "") : top.toFixed(top < 10 ? 1 : 0))); box.append(row); } }); };
  packs[lab.design] ||= import(`../fea/${lab.design}.js`).then(x => unpack(x.default)); paint();
  const st = stages.find(s => s.lab); if (rebuild && st.item) { st.item.userData.off = true; drop(st); }
}
for (const id in TESTS) { const b = el("button", "chip", TESTS[id][0]); b.type = "button"; b.dataset.id = id; b.onclick = () => { lab.test = id; if (id === "bend") { lab.x = .5; lab.y = -.7; } else { lab.x = .12; lab.y = id === "squeeze" ? -.25 : -.6; } showLab(); }; $("#labTests").append(b); }
for (const id in results) { const b = el("button", "key", all.find(d => d.id === id).name); b.type = "button"; b.dataset.id = id; b.onclick = () => { lab.design = id; showLab(); }; $("#labDesigns").append(b); }
{ const L = $("#labStage"); let px, py; L.onpointerdown = e => { lab.drag = true; px = e.clientX; py = e.clientY; L.setPointerCapture(e.pointerId); }; L.onpointermove = e => { if (!lab.drag) return; lab.y += (e.clientX - px) * .009; lab.x = Math.max(-1.3, Math.min(1.45, lab.x + (e.clientY - py) * .007)); px = e.clientX; py = e.clientY; }; L.onpointerup = L.onpointercancel = () => { lab.drag = false; }; L.onkeydown = e => { const m = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, -.1], ArrowDown: [0, .1] }[e.key]; if (m) { e.preventDefault(); lab.y += m[0]; lab.x += m[1]; } }; }

/* the study opens on its own; every other link leads back to the designs */
function view() {
  const id = location.hash.slice(1), study = id === "making", was = document.body.classList.contains("study"); document.body.classList.toggle("study", study);
  if (study !== was) { const to = !study && id && document.getElementById(id); if (to && id !== "top") to.scrollIntoView({ behavior: "instant" }); else scrollTo({ top: 0, behavior: "instant" }); }
}
addEventListener("hashchange", view); view();

/* figures and tables of the study */
{ const t = $("#resT"), h = t.createTHead().insertRow(), kg = n => n.toFixed(0) + " N"; for (const x of ["Design", "22K weight", "Outer size", "Pull", "Bend", "Squeeze", "First note", "Finding"]) { const c = el("th", null, x); c.scope = "col"; h.append(c); }
  const b = t.createTBody(); for (const d of frames) { const R = results[d.id]; if (!R) continue; const lim = q => R[q] ? R[q][0] * YIELD / R[q][1] : null, p = lim("tug") ?? lim("top"), s = lim("squeeze"), row = b.insertRow(), c = el("th", null, d.name); c.scope = "row"; row.append(c);
    const find = p != null && p < 20 ? "Thicken the ring" + (s < 20 ? " and sides" : "") : s < 20 ? "Thicken the sides" : p == null ? "Pull test to do" : Math.min(p, s) < 25 ? "Meets the targets, just" : "Meets the targets"; for (const v of [R.grams.toFixed(1) + " g", R.size.map(x => x.toFixed(1)).join(" × ") + " mm", p == null ? "Not tested" : kg(p), kg(lim("bend")), kg(s), R.modes[0] + " Hz", find]) row.append(el("td", /^Meets/.test(v) ? "ok" : /Thicken/.test(v) ? "bad" : null, v)); } }
{ const W = 700, n = frames.length, scale = 17; let o = ""; frames.forEach((d, i) => { const f = shape(d.style, sizes[3], "tabs"), S = f.spec, cx = (i % 4 + .5) * W / 4 + (i > 3 ? W / 8 : 0), cy = i > 3 ? 235 : 75, x0 = S.hw - 1.6, sh = S.b / 2 - .8; const P = p => p.map((q, j) => (j ? "L" : "M") + (cx + (q[0] - S.hw - sh) * scale).toFixed(1) + " " + (cy - q[1] * scale).toFixed(1)).join("") + "Z", z0 = S.seat - .625, z1 = S.seat + .625, e = 7.9; o += `<path d="${P([[x0, z0], [e, z0], [e, z1], [x0, z1]])}" fill="#fff0b8" stroke="#2c1a02"/>` + f.section(0).filter(p => p[0][0] > 0).map(p => `<path d="${P(p)}" fill="#f2c14a" stroke="#2c1a02"/>`).join("") + `<text x="${cx}" y="${cy + 68}">${d.name}</text>`; }); $("#secs").innerHTML = o; }
{ const X = i => 60 + (mesh[i][0] - 30000) / 90000 * 390, Y = v => 262 - v / 100 * 232, names = ["Pull", "Squeeze", "Bend"], ix = [1, 3, 2], col = ["#f7c51f", "#7fd0ff", "#ffffff"]; let o = ""; for (const v of [0, 25, 50, 75, 100]) o += `<path d="M60 ${Y(v)}H450" stroke="rgba(195,203,232,.2)"/><text x="50" y="${Y(v) + 5}" style="text-anchor:end">${v}</text>`; o += `<path d="M60 ${Y(90)}H450" stroke="#ff8f6b" stroke-dasharray="6 5"/><text x="66" y="${Y(90) - 7}" style="text-anchor:start;fill:#ffb199">Yield, 90 MPa</text>`; ix.forEach((k, j) => { o += `<path d="${mesh.map((m, i) => (i ? "L" : "M") + X(i) + " " + Y(m[k])).join("")}" fill="none" stroke="${col[j]}" stroke-width="2.5"/>` + mesh.map((m, i) => `<circle cx="${X(i)}" cy="${Y(m[k])}" r="4.5" fill="${col[j]}"/>`).join("") + `<text x="${X(3) + 10}" y="${Y(mesh[3][k]) + 5}" style="text-anchor:start;fill:${col[j]}">${names[j]}</text>`; }); mesh.forEach((m, i) => { if (i !== 2) o += `<text x="${X(i)}" y="284" text-anchor="middle">${Math.round(m[0] / 1000)}k</text>`; }); o += `<text x="255" y="306" text-anchor="middle">Unknowns solved</text>`; $("#conv").innerHTML = o; }

function drop(s) { if (s.item) { scene.remove(s.item); s.item.traverse(o => o.isInstancedMesh && o.dispose()); s.item = null; } }

/* ---------- the workbench: cut the frame open, or pull it apart ---------- */
const bench = { mode: "cut", v: 50, drag: false, x: .82, y: -.5 }, benchPlane = new THREE.Plane(), benchTop = new THREE.Plane();
function makeBench() {
  hatching();
  const d = rowDesign(), size = sizes.find(s => s.id === "10g") || sizes[0], root = make(d, size, { hold: 1 }, state.lock), U = root.userData, body = U.bar.parent, f = shape(d.style, size, state.lock);
  const own = new Map(), clip = m => { if (!own.has(m)) { const c = m.clone(); c.clippingPlanes = [benchPlane]; own.set(m, c); } return own.get(m); };
  body.traverse(o => { if (o.isMesh) o.material = clip(o.material); });
  const lines = new THREE.Group(), mine = {}, tops = U.pivots.map(p => { const h = new THREE.Group(), g = new THREE.Group(); h.position.copy(p.parent.position); h.rotation.copy(p.parent.rotation); g.rotation.copy(p.rotation); h.add(g); lines.add(h); return g; });
  draw(lines, f, tops, "", k => { if (!mine[k]) { mine[k] = M[k].clone(); mine[k].onBeforeCompile = M[k].onBeforeCompile; mine[k].clippingPlanes = [benchTop]; } return mine[k]; }); body.add(lines);
  const cap = new THREE.Group(); body.add(cap); Object.assign(U, { f, cap, lines, body, bail: body.getObjectByName("bail"), stones: body.getObjectByName("stones"), size, barMat: new THREE.MeshBasicMaterial({ color: 0xffedb0, side: THREE.DoubleSide }), capMat: new THREE.MeshBasicMaterial({ map: hatch, side: THREE.DoubleSide }), at: null });
  return root;
}
function poly(pts, y, mat) { const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])))), a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i), y, a.getY(i)); return new THREE.Mesh(g, mat); }
const tags = $("#tags"), wires = $("#wires");
function placeBench(r, root) {
  const U = root.userData, S = U.S, s = U.size, cut = bench.mode === "cut", v = bench.v / 100, spin = root.children[0];
  spin.rotation.set(bench.x, bench.y, 0); U.cap.visible = U.lines.visible = cut;
  const lim = S.hh - S.r - .6, y = lerp(-lim, lim, v), e = cut ? 0 : v;
  U.bail.position.y = e * s.w * (U.lock === "slide" ? .22 : .55); if (U.lock === "slide") { U.lid.position.y = e * s.h * .3; U.bar.position.set(0, Math.max(0, e - .1) * s.h * .42, S.seat); if (U.screw) U.screw.position.z = -S.T - e * s.w * .5; } else U.bar.position.z = S.seat - Math.max(0, e - .25) * s.w * 1.1; if (U.stones) U.stones.position.z = e * s.w * .4;
  // the tabs are part of the frame: they stay on it and open first, then the bar can leave
  U.pivots.forEach(p => { p.rotation.y = p.userData.side * Math.PI / 2 * .98 * (1 - Math.min(1, e / .25)); });
  root.updateMatrixWorld(true);
  if (cut) {
    benchPlane.set(new THREE.Vector3(0, -1, 0), y).applyMatrix4(U.body.matrixWorld); const lift = s.w * .42; U.lines.position.y = lift; benchTop.set(new THREE.Vector3(0, 1, 0), -y - lift).applyMatrix4(U.body.matrixWorld);
    if (U.at !== y) { U.at = y; for (const c of [...U.cap.children]) { c.geometry.dispose(); U.cap.remove(c); }
      for (const p of U.f.section(y)) U.cap.add(poly(p, y + .01, U.capMat)); magnify(U, y); const a = s.w / 2, z0 = S.seat - s.t / 2, z1 = S.seat + s.t / 2; U.cap.add(poly([[-a, z0], [a, z0], [a, z1], [-a, z1]], y + .02, U.barMat)); }
  } else benchPlane.set(new THREE.Vector3(0, 1, 0), 1e4);
  // name each part, with a line to the spot it belongs to
  const b = S.b, pv = U.pivots[2]?.parent.position, held = U.lock === "slide" ? [["Top piece", [-S.hw * .8, U.lid.position.y + S.hh + b * .5, S.T * .6], -1], ["Screw", [U.screw?.position.x || 0, U.screw?.position.y || 0, U.screw?.position.z || 0], 1]] : [[U.lock === "prongs" ? "Corner prongs, part of the frame" : "Holding tabs, part of the frame", [pv.x, pv.y, pv.z - s.w * .1], 1]], list = cut
    ? [["Front lip", [-S.hw - S.p * .4, y, S.zs + .3], -1], [U.lock === "slide" ? "Slot for the bar" : "Step for the bar", [-S.hw - S.p, y, S.seat], -1], ["Gold bar, " + s.t + " mm", [s.w * .2, y, S.seat], 1], ["22K border", [S.hw + b * .6, y, 0], 1]]
    : [["Bail", [s.w * .1, S.top - s.w * .2 + U.bail.position.y, 0], 1], U.stones ? ["Stones", [-S.hw - b / 2, S.hh * .3, S.T + U.stones.position.z], -1] : null, ["22K frame", [-S.hw - b * .6, -S.hh * .45, S.T * .6], -1], ["Gold bar", [s.w * .3, s.h * .1, U.bar.position.z], 1], ...held].filter(Boolean);
  while (tags.children.length < list.length) tags.append(el("span", "tag")); while (tags.children.length > list.length) tags.lastChild.remove();
  const pts = list.map(([n, p, side]) => { v3.set(...p); U.body.localToWorld(v3).project(camera); return { n, side, x: (v3.x + 1) / 2 * vw - r.left, y: (1 - v3.y) / 2 * vh - r.top }; });
  let d = ""; for (const side of [-1, 1]) { let ly = -99; for (const q of pts.filter(q => q.side === side).sort((a, b) => a.y - b.y)) { q.ly = Math.max(ly + 34, Math.min(r.height - 20, q.y - 26)); ly = q.ly; } }
  pts.forEach((q, i) => { const t = tags.children[i]; if (t.textContent !== q.n) t.textContent = q.n; t.style.cssText = `top:${q.ly - 14}px;${q.side < 0 ? "left" : "right"}:0`; const w = t.offsetWidth + 6, x0 = q.side < 0 ? w : r.width - w; d += `M${x0} ${q.ly}L${q.x} ${q.y}m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0`; });
  wires.firstElementChild.setAttribute("d", d);
}
// the sawn edge, enlarged and drawn flat: front of the pendant at the top
function magnify(U, y) {
  const S = U.S, s = U.size, x0 = S.hw - 3.2, w = S.b + 4.1, top = S.T * 1.75, h = S.T * 3.5, P = p => p.map((q, i) => (i ? "L" : "M") + q[0].toFixed(3) + " " + (-q[1]).toFixed(3)).join("") + "Z";
  const svg = $("#lens svg"), z1 = S.seat + s.t / 2, z0 = S.seat - s.t / 2, tt = s.w * .022 + .1, tl = s.w * .14, hx = S.hw + S.p; svg.setAttribute("viewBox", `${x0} ${-top} ${w} ${h}`);
  svg.querySelector(".metal").setAttribute("d", U.f.section(y).filter(p => p[0][0] > 0).map(P).join(""));
  svg.querySelector(".barcut").setAttribute("d", P([[x0 - 1, z0], [s.w / 2, z0], [s.w / 2, z1], [x0 - 1, z1]]));
  svg.querySelector(".tabcut").style.display = U.lock === "tabs" ? "" : "none"; svg.querySelector(".tabcut").setAttribute("d", P([[hx + tt, -S.T], [hx + tt, -S.T - tt / 2], [hx + tt - tl, -S.T - tt / 2], [hx + tt - tl, -S.T + tt / 2 - .02], [hx, -S.T + tt / 2 - .02]]));
}
const benchStage = $("#benchStage"); stage(benchStage, makeBench, { bench: true, back: true, fit: .66 });
for (const b of document.querySelectorAll("[data-mode]")) b.onclick = () => { bench.mode = b.dataset.mode; bench.v = bench.mode === "cut" ? 50 : 70; $("#benchRange").value = bench.v; bench.x = bench.mode === "cut" ? .82 : .3; bench.y = bench.mode === "cut" ? -.5 : -.95; benchText(); };
$("#benchRange").oninput = e => { bench.v = +e.target.value; };
function benchText() { const c = bench.mode === "cut"; for (const b of document.querySelectorAll("[data-mode]")) b.setAttribute("aria-pressed", b.dataset.mode === bench.mode); $("#lens").hidden = !c; $("#lo").textContent = c ? "Bottom" : "Together"; $("#hi").textContent = c ? "Top" : "Apart"; $("#benchRange").setAttribute("aria-label", c ? "Move the cut up or down" : "Pull the parts apart"); $("#benchNote").textContent = c ? "Move the cut up and down. Below it is gold; the drawing above it is the part that was lifted off. The striped face is the sawn metal, with the bar sitting in its step." : "Slide to take it apart. The part that holds the bar opens first, then the bar comes out. Nothing is glued or soldered to it."; }
benchText();
{ let px, py; benchStage.onpointerdown = e => { bench.drag = true; px = e.clientX; py = e.clientY; benchStage.setPointerCapture(e.pointerId); }; benchStage.onpointermove = e => { if (!bench.drag) return; bench.y += (e.clientX - px) * .009; bench.x = Math.max(-.5, Math.min(1.45, bench.x + (e.clientY - py) * .007)); px = e.clientX; py = e.clientY; }; benchStage.onpointerup = benchStage.onpointercancel = () => { bench.drag = false; };
  benchStage.onkeydown = e => { const m = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, -.1], ArrowDown: [0, .1] }[e.key]; if (m) { e.preventDefault(); bench.y += m[0]; bench.x += m[1]; } }; }

/* does each listed size really weigh what the bar says? volume × 19.32 g/cm³ */
{ const box = $("#weigh"), stated = { "1g": 1, "2-5g": 2.5, "5g": 5, "10g": 10, "half-oz": 15.55, "20g": 20, "1oz": 31.1, "50g": 50, "100g": 100 };
  for (const s of sizes) { const g = s.w * s.h * s.t * .01932, w = stated[s.id]; if (!w) continue; const q = g / w, li = el("li"), bar = el("span", "gauge"), fill = el("i"); fill.style.width = q / 1.2 * 100 + "%"; bar.append(fill); li.append(el("b", null, s.name), bar, el("span", null, g.toFixed(2) + " g")); box.append(li); } }

/* the locked CAD files */
if (cad.length) {
  for (const d of all) { const mine = cad.filter(c => c.design === d.id); if (!mine.length) continue; const set = el("div", "set"); $("#cadList").append(el("h3", null, d.name), set);
    for (const c of mine) { const n = sizes.find(s => s.id === c.size)?.name || c.size, b = el("button", "key", n); b.type = "button"; b.setAttribute("aria-label", `Download ${d.name}, ${n}`); set.append(b);
      b.onclick = async () => { b.textContent = "Opening…"; try { const a = el("a"); a.href = URL.createObjectURL(new Blob([await unlockFile("cad/" + c.file)], { type: "application/zip" })); a.download = c.file.replace(/\.locked$/, ""); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); b.textContent = n; } catch { b.textContent = n + ": failed, try again"; } }; } }
}

/* the test board */
{ const t = $("#tests"); for (const x of tests) { const li = el("li"), a = el("div"); a.append(el("strong", null, x.name), el("p", null, x.how)); li.append(a, el("span", "res" + (x.result ? " done" : ""), x.result || "Not finished yet")); t.append(li); } }

/* a blueprint floor and ceiling that run into the distance */
let floor;
function room() {
  const v = [], n = 26, w = 60, z0 = 6, z1 = -70;
  for (let i = -n; i <= n; i++) { const x = i * w / n; v.push(x, 0, z0, x, 0, z1); }
  for (let i = 0; i <= 33; i++) { const z = z0 + (z1 - z0) * i / 33; v.push(-w, 0, z, w, 0, z); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  floor = new THREE.Group(); const m = new THREE.LineBasicMaterial({ color: 0xe3b34a, transparent: true, opacity: .2, fog: true });
  for (const y of [-5.2, 6.4]) { const l = new THREE.LineSegments(g, m); l.position.y = y; floor.add(l); } scene.add(floor);
}

const FOV = 28, DIST = 20; let vw = 0, vh = 0, k = 1;
function size() { vw = innerWidth; vh = canvas.clientHeight || innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, vw < 700 ? 1.75 : 2)); renderer.setSize(vw, vh, false); camera.aspect = vw / vh; camera.updateProjectionMatrix(); k = 2 * Math.tan(FOV * Math.PI / 360) * DIST / vh; }

const wLine = $("#dimW"), hLine = $("#dimH"), v3 = new THREE.Vector3();
function place(s, r, t) {
  const I = s.item, U = I.userData; let z;
  if (s.orbit) z = 1; else if (s.scale) z = Math.min(r.height / shape(rowDesign().style, sizes[sizes.length - 1]).spec.top / 1.62, r.width / (U.w * 1.06)) , z *= k;
  else z = Math.min(r.height / U.h, r.width / U.w) * (s.main && vw < 860 ? .74 : s.bench && bench.mode === "cut" ? .98 : s.fit || .9) * k;
  let base = null;
  if (s.main && state.zoom === "real" && U.S) { // one scale for every size, standing on the same line
    const big = shape(state.design.style, sizes[sizes.length - 1]).spec, z1 = Math.min((r.height - 76) / (big.top - big.bottom), r.width / (big.W * 1.42)) * k; z = z1; base = r.bottom - 56;
  }
  if (s.main && U.lock === "slide" && state.hold > 0 && state.hold < 1) z *= .6;
  if (s.main) { s.z = s.z && !calm.matches && Math.abs(s.z / z - 1) > .002 ? lerp(s.z, z, .12) : z; z = s.z; }
  I.scale.setScalar(z);
  const cx = r.left + r.width / 2 - vw / 2, cy = r.top + r.height / 2 - vh / 2;
  I.position.set((cx - (s.main && r.width < 620 ? 28 : 0)) * k, -cy * k, 0);
  s.b = s.b == null || calm.matches ? +(base != null) : lerp(s.b, +(base != null), .12);
  if (s.main && s.b > .001) I.position.y = lerp(I.position.y, -((base ?? r.bottom - 56) - vh / 2) * k + U.h * z / 2, s.b), I.position.x += s.b * (r.width > 620 ? r.width * .07 : 0) * k;
  if (s.scale) I.position.y = -(r.bottom - vh / 2) * k + U.h * z / 2;
  const spin = I.children[0], off = cy / vh;
  if (s.main) { spin.rotation.set(state.spinX, state.spinY, 0); }
  else if (s.orbit) placeOrbit(r, I, t);
  else if (s.lab) placeLab(I, t);
  else if (s.bench) placeBench(r, I);
  else if (s.back) spin.rotation.set(.34 + off * .3, Math.PI - .55 + Math.sin(t * .5) * .1 + look.x * .1, 0);
  else { const T = s.tilt || [0, 0]; s.rx = lerp(s.rx || 0, T[1] * .7, .12); s.ry = lerp(s.ry || 0, T[0] * 1.6, .12); spin.rotation.set(.08 + off * .5 + s.rx, -.42 + cx / vw * .7 + Math.sin(t * .6 + cx * .004) * .12 + s.ry, 0); }
}
const lerp = (a, b, t) => a + (b - a) * t, look = { x: 0, y: 0, tx: 0, ty: 0 };
addEventListener("pointermove", e => { if (e.pointerType !== "touch") { look.tx = e.clientX / innerWidth * 2 - 1; look.ty = e.clientY / innerHeight * 2 - 1; } }, { passive: true });

function measure(r) {
  const I = main.item, S = I.userData.S; for (const n of [wLine, hLine]) n.hidden = !S; if (!S) { $("#ghost").hidden = true; goldCut.constant = 1e3; return; }
  const U = I.userData, z = I.scale.x, px = z / k, cx = I.position.x / k + vw / 2, half = U.w * px / 2, x = (state.split / 100 - .5) * U.w * 1.12, show = state.split > 1 && state.split < 99;
  I.updateMatrixWorld(true); const cut = state.split >= 99 ? 1e3 : state.split <= 1 ? -1e3 : x;
  goldCut.set(new THREE.Vector3(-1, 0, 0), cut).applyMatrix4(U.body.matrixWorld); const gap = show ? state.size.w * .3 : 0; if (U.half) U.half.position.x = gap;
  lineCut.set(new THREE.Vector3(1, 0, 0), -cut - gap).applyMatrix4(U.body.matrixWorld);
  if (U.sheet) { U.sheet.position.x = x; U.sheet.visible = show; }
  // the bar's own width and height, drawn like a workshop drawing
  const s = state.size, y0 = -I.userData.mid * px, midY = vh / 2 - I.position.y / k - y0, bw = s.w * px, bh = s.h * px, R = $("#stage").getBoundingClientRect();
  const low = midY + -S.bottom * px + 16; 
  wLine.style.cssText = `left:${cx - bw / 2 - R.left}px;top:${low - R.top}px;width:${bw}px`; wLine.firstChild.textContent = s.w + " mm";
  const real = state.zoom === "real" && main.b > .97, big = shape(state.design.style, sizes[sizes.length - 1]).spec, gh = $("#ghost"), bottom = midY - S.bottom * px - R.top;
  gh.hidden = !real || state.size.id === "100g"; if (!gh.hidden) { gh.style.cssText = `left:${cx - big.W * px / 2 - R.left}px;top:${bottom - big.H * px}px;width:${big.W * px}px;height:${big.H * px}px;border-radius:${(big.r + big.b) * px}px`; gh.firstChild.textContent = "100 g frame, for comparison"; }
  wLine.hidden = show; hLine.style.cssText = `left:${cx + half + gap * px + 18 - R.left}px;top:${midY - bh / 2 - R.top}px;height:${bh}px`; hLine.firstChild.textContent = s.h + " mm";
}

let last = 0, dirty = 3;
function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (!calm.matches) clock += dt;
  look.x = lerp(look.x, calm.matches ? 0 : look.tx, .06); look.y = lerp(look.y, calm.matches ? 0 : look.ty, .06);
  if (state.hold !== state.goal) {   // the bar going in or coming out, seen from the back
    const d = state.goal - state.hold, slide = state.lock === "slide", turn = slide ? -.5 : Math.PI - .6; state.split = 100; $("#split").value = 100;
    if (Math.abs(state.spinY - turn) > .12 && !calm.matches) { state.spinY = lerp(state.spinY < -.9 && !slide ? state.spinY + 2 * Math.PI : state.spinY, turn, .09); state.spinX = lerp(state.spinX, slide ? .12 : .3, .09); }
    else { state.hold = calm.matches ? state.goal : Math.abs(d) < dt * (slide ? .2 : .34) ? state.goal : state.hold + Math.sign(d) * dt * (slide ? .2 : .34); if (calm.matches) { state.spinY = turn; state.spinX = .3; } state.rest = .9; }
    if (main.item) hold(main.item, state.hold); say();
  } else if (state.rest > 0) state.rest -= dt;
  else if (state.flip && state.hold && !state.drag) { const to = Math.PI - .28, from = state.spinY < -.9 ? state.spinY + 2 * Math.PI : state.spinY; state.spinY = calm.matches ? to : lerp(from, to, .08); state.spinX = calm.matches ? .06 : lerp(state.spinX, .06, .08); }
  else if (state.back && !state.drag && !calm.matches) { state.spinY = lerp(state.spinY, -.4, .05); state.spinX = lerp(state.spinX, .06, .05); if (Math.abs(state.spinY + .4) < .03) state.back = false; }
  else if (!state.drag && !calm.matches) { state.spinY += dt * .22 * (state.dir || 1); if (Math.abs(state.spinY) > .75) state.dir = -Math.sign(state.spinY); state.spinX = lerp(state.spinX, .1, .03); }
  let built = 0;
  for (const s of stages) {
    const r = s.node.getBoundingClientRect(), q = s.bench ? s.node.parentNode.getBoundingClientRect() : r, on = r.width > 0 && q.bottom > -60 && q.top < vh + 60 && r.right > -40 && r.left < vw + 40;
    if (on && !s.item && !built++) { s.item = s.make(); scene.add(s.item); }
    if (!s.item) continue; s.item.visible = on; if (on) { place(s, r, clock); if (s.main) measure(r); }
  }
  floor.position.z = (scrollY * .006) % (76 / 33); floor.rotation.y = look.x * .03; floor.position.y = -look.y * .15;
  renderer.render(scene, camera);
}

if (renderer) {
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1; renderer.localClippingEnabled = true;
  scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x0c1a4a, 24, 70); camera = new THREE.PerspectiveCamera(FOV, 1, .1, 200); camera.position.z = DIST;
  scene.environment = lights(); materials(); for (const n in M) M[n].fog = false; room(); size(); addEventListener("resize", size);
  const S = $("#stage"); let px = 0, py = 0;
  S.addEventListener("pointerdown", e => { state.drag = true; px = e.clientX; py = e.clientY; S.setPointerCapture(e.pointerId); });
  S.addEventListener("pointermove", e => { if (!state.drag) return; state.spinY += (e.clientX - px) * .009; state.spinX = Math.max(-1.1, Math.min(1.1, state.spinX + (e.clientY - py) * .007)); px = e.clientX; py = e.clientY; });
  for (const n of ["pointerup", "pointercancel"]) S.addEventListener(n, () => { state.drag = false; state.spinY = ((state.spinY + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; if (Math.abs(state.spinY) > .75) state.dir = -Math.sign(state.spinY); });
  S.addEventListener("keydown", e => { const m = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, -.12], ArrowDown: [0, .12] }[e.key]; if (m) { e.preventDefault(); state.spinY += m[0]; state.spinX += m[1]; } });
  requestAnimationFrame(tick);
}
for (const b of document.querySelectorAll("[data-lock]")) b.onclick = () => { state.lock = b.dataset.lock; state.hold = state.goal = 0; turn(false); $("#fit").textContent = "Put the bar in"; refresh(); drop(stages.find(s => s.bench)); say(); };
for (const b of document.querySelectorAll("[data-zoom]")) b.onclick = () => { state.zoom = b.dataset.zoom; for (const c of document.querySelectorAll("[data-zoom]")) c.setAttribute("aria-pressed", c === b); };
const fit = $("#fit"), note = $("#note");
function say() { const k = state.hold, W = { tabs: ["Held: the front lip stops it and four tabs close over its back.", "The bar drops into the step from the back.", "The four tabs fold over its back."], prongs: ["Held: the front lip stops it and four prongs grip its corners.", "The bar drops into the step from the back.", "The four prongs bend over its corners."] }[state.lock];
  const t = state.lock === "slide" ? (k === state.goal ? (k ? "Held: the slot grips its edges and the screwed top closes it in." : "") : k < .24 ? "The screw comes out and the top lifts off." : k < .66 ? "The bar slides down the slot." : k < .88 ? "The top goes back on." : "The screw goes in from the back.") : k === state.goal ? (k ? W[0] : "") : k < .6 ? W[1] : W[2]; if (note.textContent !== t) note.textContent = t; }
const flip = $("#flip"), turn = on => { state.flip = on; state.back = true; state.rest = 0; flip.textContent = on ? "See the front" : "See the back"; };
flip.onclick = () => { turn(!state.flip); if (state.flip && !state.goal) { state.goal = 1; fit.textContent = "Take the bar out"; } if (!state.flip && calm.matches) state.spinY = -.4; };
fit.addEventListener("click", () => { state.goal = state.goal ? 0 : 1; turn(false); fit.textContent = state.goal ? "Take the bar out" : "Put the bar in"; });
$("#split").addEventListener("input", e => { state.split = +e.target.value; });
state.split = +$("#split").value;
showLab(false);
if (renderer) refresh(); else { drop.off = 1; scene = { remove() {} }; refresh(); }
