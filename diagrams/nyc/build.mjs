// Homepage hero: an isometric slice of Manhattan, drawn with the anatomy kit (light theme, black and white).
// No labels. The data-science layer hides in plain sight:
//   raw data   = uneven container stacks on the Hudson piers
//   pipeline   = the High Line, carrying cubes into the city
//   model      = the dark Art Deco tower, whose windows light floor by floor as cubes arrive
//   a curve    = one avenue's towers rise in a smooth, sorted progression
//   a scatter  = park trees placed as data points around a winding fitted path
//   a matrix   = one facade's windows form a 2x2 grid with a dark diagonal
// Run: node diagrams/nyc/build.mjs   (writes docs/figures/nyc-hero.svg, and nyc-hero.html beside this file for review)
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "./iso-kit.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..");

// ---------------------------------------------------------------- camera + frame
const FRAME_W = 1600, FRAME_H = 700;
const SCALE = 1.3;
const MODEL = { x: 214, y: 160, w: 72, d: 44 };              // the Art Deco tower base (block i=1, j=2)
const P0 = { origin: [0, 0], scale: SCALE, azimuth: 45, elevation: 30 };
const focus = k.iso([MODEL.x + MODEL.w / 2, MODEL.y + MODEL.d / 2, 150], P0);
const P = { ...P0, origin: [FRAME_W * 0.56 - focus[0], FRAME_H * 0.52 - focus[1]] };
const at = (p) => k.iso(p, P);
const [VX, VY] = k.towardViewer(P);

// ground point under a frame pixel (z = 0), to size the world to what the frame shows
function groundAt(sx, sy) {
  const kk = SCALE * Math.sqrt(1.6), c = Math.SQRT1_2, sinE = 0.5;
  const u = (sx - P.origin[0]) / (kk * c), w = (sy - P.origin[1]) / (kk * c * sinE);
  return [(u + w) / 2, (w - u) / 2];
}
const corners = [[0, 0], [FRAME_W, 0], [0, FRAME_H + 420], [FRAME_W, FRAME_H + 420]].map(([x, y]) => groundAt(x, y));
const WORLD = {
  x0: Math.min(...corners.map((p) => p[0])) - 40, x1: Math.max(...corners.map((p) => p[0])) + 40,
  y0: Math.min(...corners.map((p) => p[1])) - 40, y1: Math.max(...corners.map((p) => p[1])) + 40,
};

// ---------------------------------------------------------------- world plan (Manhattan grid)
const AVE_W = 24, ST_W = 14, AVE_GAP = 160, ST_GAP = 70;
const AVES = [], STS = [], XB = [], YB = [];
for (let i = Math.floor(WORLD.x0 / AVE_GAP); i * AVE_GAP < WORLD.x1; i++) { AVES.push([i * AVE_GAP, i * AVE_GAP + AVE_W]); XB.push([i * AVE_GAP + AVE_W, (i + 1) * AVE_GAP]); }
for (let j = Math.floor(WORLD.y0 / ST_GAP); j * ST_GAP < WORLD.y1; j++) { STS.push([j * ST_GAP, j * ST_GAP + ST_W]); YB.push([j * ST_GAP + ST_W, (j + 1) * ST_GAP]); }
const RIVER_X = -30;                     // Hudson: everything west of this is water
const HL = { y0: 176, y1: 188, z: 20, x0: -150, x1: 214 };  // High Line deck, from the piers into the model tower
const PARK = { x0: 24, y0: 294, x1: 320, y1: 420 };           // the park: front left, among the low brownstones
// Broadway: a diagonal band crossing the grid at a shallow angle to the avenues
const BW = { p: [470, 300], d: norm([0.36, 0.93]), half: 9 };

function norm([x, y]) { const l = Math.hypot(x, y); return [x / l, y / l]; }

// seeded random so every build is identical
let seed = 20261122;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const range = (a, b) => a + (b - a) * rnd();

// ---------------------------------------------------------------- geometry helpers
const ringRect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
function clipHalf(poly, n, c) {        // keep points with n·p >= c (Sutherland-Hodgman, one plane)
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const da = n[0] * a[0] + n[1] * a[1] - c, db = n[0] * b[0] + n[1] * b[1] - c;
    if (da >= 0) out.push(a);
    if ((da >= 0) !== (db >= 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
}
function area(poly) { let s = 0; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; }
function centroid(poly) { const n = poly.length; return [poly.reduce((s, p) => s + p[0], 0) / n, poly.reduce((s, p) => s + p[1], 0) / n]; }
function insetPoly(poly, by) {         // shrink a convex polygon toward its centroid along edge normals
  const c = centroid(poly);
  const lines = poly.map((a, i) => {
    const b = poly[(i + 1) % poly.length];
    let n = norm([b[1] - a[1], a[0] - b[0]]);
    const m = [(a[0] + b[0]) / 2 - c[0], (a[1] + b[1]) / 2 - c[1]];
    if (n[0] * m[0] + n[1] * m[1] < 0) n = [-n[0], -n[1]];
    return { n, d: n[0] * a[0] + n[1] * a[1] - by };
  });
  return lines.map((L1, i) => {
    const L0 = lines[(i + lines.length - 1) % lines.length];
    const det = L0.n[0] * L1.n[1] - L0.n[1] * L1.n[0];
    if (Math.abs(det) < 1e-9) return poly[i];
    return [(L0.d * L1.n[1] - L1.d * L0.n[1]) / det, (L0.n[0] * L1.d - L1.n[0] * L0.d) / det];
  });
}
// drop duplicate and nearly collinear corners that clipping leaves behind (they would start lines on a bare face)
function cleanPoly(poly) {
  let pts = poly.filter((p, i) => { const q = poly[(i + 1) % poly.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 4; });
  let changed = true;
  while (changed && pts.length > 3) {
    changed = false;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[(i + pts.length - 1) % pts.length], b = pts[i], c = pts[(i + 1) % pts.length];
      const u = norm([b[0] - a[0], b[1] - a[1]]), v = norm([c[0] - b[0], c[1] - b[1]]);
      if (Math.abs(u[0] * v[1] - u[1] * v[0]) < 0.06) { pts.splice(i, 1); changed = true; break; }
    }
  }
  return pts;
}
// Broadway split: the parts of a polygon on either side of the band
function outsideBroadway(poly) {
  const n = [-BW.d[1], BW.d[0]];
  const c0 = n[0] * BW.p[0] + n[1] * BW.p[1];
  const a = clipHalf(poly, n, c0 + BW.half);
  const b = clipHalf(poly, [-n[0], -n[1]], -(c0 - BW.half));
  return [a, b].map(cleanPoly).filter((p) => p.length >= 3 && area(p) > 90);
}
// the faces of a convex prism that face the viewer, as [a, b] edges
function visibleEdges(poly) {
  const c = centroid(poly);
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    let n = norm([b[1] - a[1], a[0] - b[0]]);
    const m = [(a[0] + b[0]) / 2 - c[0], (a[1] + b[1]) / 2 - c[1]];
    if (n[0] * m[0] + n[1] * m[1] < 0) n = [-n[0], -n[1]];
    if (n[0] * VX + n[1] * VY > 1e-6) out.push([a, b, n]);
  }
  return out;
}
const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const seg = (p, q) => k.pathOf([at(p), at(q)]);
// a painted mark on a flat surface (lane dash, crosswalk stripe, swell): a thin filled quad, not a stroke
function mark(p, q, w) {
  const d = norm([q[0] - p[0], q[1] - p[1]]), n = [-d[1] * w / 2, d[0] * w / 2], z = p[2];
  return k.pathOf([at([p[0] + n[0], p[1] + n[1], z]), at([q[0] + n[0], q[1] + n[1], z]), at([q[0] - n[0], q[1] - n[1], z]), at([p[0] - n[0], p[1] - n[1], z])], true);
}

// ---------------------------------------------------------------- facade textures (lines end on edges)
function floorLines(poly, z0, z1, step) {
  let d = "";
  for (const [a, b] of visibleEdges(poly)) for (let z = z0 + step; z < z1 - 0.5; z += step) d += seg([...a, z], [...b, z]);
  return d;
}
function mullions(poly, z0, z1, every) {
  let d = "";
  for (const [a, b] of visibleEdges(poly)) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.round(len / every));
    for (let i = 1; i < n; i++) { const p = lerp2(a, b, i / n); d += seg([...p, z0], [...p, z1]); }
  }
  return d;
}
function windowTicks(poly, z0, z1, floor) {   // punched windows: one dashed row per floor per face (CSS dashes)
  let d = "";
  for (const [a, b] of visibleEdges(poly)) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 6) continue;
    const p = lerp2(a, b, 2 / len), q = lerp2(a, b, 1 - 2 / len);
    for (let z = z0 + floor * 0.55; z < z1 - 2; z += floor) d += seg([...p, z], [...q, z]);
  }
  return d;
}
const winRows = (d) => (d ? `<path class="nyc-winrow" d="${d}"/>` : "");
function windowCells(poly, z0, z1, rows, cols, padZ = 3, filter = () => true) {  // window parallelograms, per face
  const cells = [];
  for (const [a, b] of visibleEdges(poly)) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const c = Math.max(1, Math.round(len / (len > 50 ? 6 : 5.5)) || cols);
    const fh = (z1 - z0 - padZ * 2) / rows;
    for (let r = 0; r < rows; r++) for (let i = 0; i < c; i++) {
      const t0 = (i + 0.22) / c, t1 = (i + 0.78) / c;
      const zA = z0 + padZ + r * fh + fh * 0.2, zB = zA + fh * 0.55;
      const p0 = lerp2(a, b, t0), p1 = lerp2(a, b, t1);
      if (!filter(r, i, rows, c, a, b)) continue;
      cells.push({ r, d: k.pathOf([at([...p0, zA]), at([...p1, zA]), at([...p1, zB]), at([...p0, zB])], true) });
    }
  }
  return cells;
}

// ---------------------------------------------------------------- units (things painted as one) and depth order
const units = [];
function unit(poly, svg, extra = {}) { units.push({ poly, svg, ...extra }); }

// For two disjoint convex footprints, find a separating axis; the polygon further along it (when the axis points
// toward the viewer) is nearer. Units paint far to near with a topological sort over screen-overlapping pairs.
function nearer(A, B) {
  const axes = [];
  for (const poly of [A, B]) for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    axes.push(norm([b[1] - a[1], a[0] - b[0]]));
  }
  let best = null;
  for (let ax of axes) {
    const pa = A.map((p) => p[0] * ax[0] + p[1] * ax[1]), pb = B.map((p) => p[0] * ax[0] + p[1] * ax[1]);
    const gap = Math.max(Math.min(...pb) - Math.max(...pa), Math.min(...pa) - Math.max(...pb));
    if (gap >= -0.01) {
      const dot = ax[0] * VX + ax[1] * VY;
      if (!best || Math.abs(dot) > Math.abs(best.dot)) best = { ax, dot, aFirst: Math.max(...pa) <= Math.min(...pb) + 0.01 };
    }
  }
  if (!best || Math.abs(best.dot) < 1e-6) return 0;
  // B is further along ax than A when aFirst; nearer = further along an axis that points at the viewer
  const bFurther = best.aFirst;
  return (best.dot > 0) === bFurther ? -1 : 1;   // -1: A paints first
}
function screenBox(u) {
  const pts = [];
  for (const [x, y] of u.poly) { pts.push(at([x, y, 0])); pts.push(at([x, y, u.top || 0])); }
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}
function paintOrder(list) {
  const boxes = list.map(screenBox);
  const n = list.length, next = Array.from({ length: n }, () => []), indeg = new Array(n).fill(0);
  const key = (u) => k.depthOf([...centroid(u.poly), 0], P);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const a = boxes[i], b = boxes[j];
    if (!(a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3])) continue;
    const o = nearer(list[i].poly, list[j].poly);
    if (o < 0) { next[i].push(j); indeg[j]++; } else if (o > 0) { next[j].push(i); indeg[i]++; }
  }
  const ready = list.map((_, i) => i).filter((i) => !indeg[i]).sort((a, b) => key(list[a]) - key(list[b]));
  const out = [];
  while (ready.length) {
    const i = ready.shift(); out.push(list[i]);
    for (const j of next[i]) if (--indeg[j] === 0) { ready.push(j); ready.sort((a, b) => key(list[a]) - key(list[b])); }
  }
  if (out.length !== n) {   // a cycle (only possible with touching slivers): append the rest by depth
    const seen = new Set(out); list.filter((u) => !seen.has(u)).sort((a, b) => key(a) - key(b)).forEach((u) => out.push(u));
  }
  return out;
}

const S = (paths, o) => k.solidSvg(paths, o);
const L = (d, o) => k.lineSvg(d, o);
const prism = (poly, z, h, bevel = 0) => k.extrude(poly, z, h, P, { convex: true, bevel: h > 30 ? bevel : 0 });

// ---------------------------------------------------------------- roof props
function waterTank(cx, cy, z) {
  const legs = [[-2.2, -2.2], [2.2, -2.2], [2.2, 2.2], [-2.2, 2.2]];
  let s = L(legs.map(([dx, dy]) => seg([cx + dx, cy + dy, z], [cx + dx, cy + dy, z + 5])).join(""), { tone: "mid" });
  s += k.dotsSvg(legs.map(([dx, dy]) => at([cx + dx, cy + dy, z])), { size: 0.45, tone: "hi" });
  s += S(k.cylinder(cx, cy, 3, z + 5, 7, P, 14), { tone: "hi", crease: "none", inner: L(k.sideArc(cx, cy, 3, z + 8.4, P, 10), { tone: "faint" }) });
  const [tx, ty] = at([cx, cy, z + 15]), [lx, ly] = at([cx - 3, cy, z + 12]), [rx, ry] = at([cx + 3, cy, z + 12]);
  s += `<path class="nyc-cone" d="M${(lx - 1).toFixed(1)} ${(ly + 1.2).toFixed(1)}L${tx.toFixed(1)} ${ty.toFixed(1)}L${(rx + 1).toFixed(1)} ${(ry + 1.2).toFixed(1)}Z"/>`;
  return s;
}
function hvac(x, y, w, d, z, h = 3) {
  const plan = ringRect(x, y, x + w, y + d);
  return S(prism(plan, z, h, 0.3), { tone: "mid", inner: L(mullionsOnTop(plan, z + h), { tone: "faint" }) });
}
function mullionsOnTop(plan, z) {      // grille slats on a rooftop unit
  const [x0, y0] = plan[0], [x1, y1] = plan[2];
  let d = "";
  for (let x = x0 + 1.2; x < x1 - 0.8; x += 1.4) d += seg([x, y0, z], [x, y1, z]);
  return d;
}
function parapet(poly, z) { return L(k.pathOf(insetPoly(poly, 1.1).map(([x, y]) => at([x, y, z])), true), { tone: "faint" }); }
function skylight(poly, z) {        // a flat glazed hatch, drawn on the roof (its lines end on its own frame)
  const [cx, cy] = centroid(poly);
  const r = ringRect(cx + 2, cy + 2, cx + 7, cy + 5);
  return S(prism(r, z, 0.6), { tone: "lo", crease: "faint", inner: L(seg([cx + 4.5, cy + 2, z + 0.6], [cx + 4.5, cy + 5, z + 0.6]), { tone: "faint" }) });
}
function bulkhead(poly, z) {
  const [cx, cy] = centroid(poly);
  return S(prism(ringRect(cx - 4, cy - 3, cx + 3, cy + 3), z, 5, 0.3), { tone: "mid" });
}

// ---------------------------------------------------------------- building kinds
function brownstone(poly, h, front) {
  const z = 0.8;
  let s = S(prism(poly, z, h), { tone: "mid", crease: "faint", className: "nyc-brick" });
  s += winRows(windowTicks(poly, z, z + h, 6.2));
  s += L(floorLines(poly, z, z + h, h), { tone: "faint" });
  const corn = insetPoly(poly, -0.9);
  s += S(prism(corn, z + h, 1.1), { tone: "mid", crease: "none" });
  s += parapet(poly, z + h + 1.1);
  if (front) {                                     // stoop: three steps on the visible street face
    for (const [a, b, n] of visibleEdges(poly)) {
      if (Math.abs(n[1]) < 0.9) continue;
      const mid = lerp2(a, b, 0.32);
      s += S(prism(normalizeRect(ringRect(mid[0] - 1.6, mid[1], mid[0] + 1.6, mid[1] + 3.6 * Math.sign(n[1]))), z, 3), { tone: "mid", crease: "none" });
    }
  }
  if (rnd() < 0.18) { const [cx, cy] = centroid(poly); s += waterTank(cx, cy, z + h + 1.1); }
  return { svg: s, top: z + h + (s.includes("iso-solid") ? 16 : 2) };
}
function normalizeRect(p) {
  const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
  return ringRect(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys));
}
function midrise(poly, h, low = false) {
  const z = 0.8;
  const m = rnd();
  const material = m < 0.1 ? "nyc-granite" : m < 0.55 ? "nyc-brick" : undefined;
  let s = S(prism(poly, z, h, 0.4), { tone: "mid", className: material });
  s += winRows(windowTicks(poly, z, z + h, 5.2));
  s += L(floorLines(poly, z + h - 3, z + h, 3), { tone: "faint" });        // cornice band
  s += parapet(poly, z + h);
  const [cx, cy] = centroid(poly);
  let top = z + h;
  if (!low && rnd() < 0.55) { s += waterTank(cx + range(-4, 4), cy + range(-3, 3), z + h); top += 15; }
  else if (!low) { s += hvac(cx - 6, cy - 2, 7, 4, z + h); if (rnd() < 0.7) s += bulkhead(poly, z + h); s += skylight(poly, z + h); top += 6; }
  else s += skylight(poly, z + h);
  return { svg: s, top };
}
function tower(poly, h, { tiers = 2, glass = false, antenna = false } = {}) {
  let s = "", z = 0.8, cur = poly, top = 0;
  const tierGranite = rnd() < 0.12;
  const parts = [h * 0.58, h * 0.27, h * 0.15].slice(0, tiers);
  const total = parts.reduce((a, b) => a + b, 0);
  for (let t = 0; t < parts.length; t++) {
    const hh = (parts[t] / total) * h;
    s += S(prism(cur, z, hh, 0.4), { tone: "mid", className: glass ? "nyc-glass" : (t === 0 && tierGranite ? "nyc-granite" : undefined) });
    if (glass) s += L(floorLines(cur, z, z + hh, 3.2), { tone: "faint" });
    else { s += L(floorLines(cur, z, z + hh, 4.2), { tone: "faint" }); s += L(mullions(cur, z, z + hh, 4.6), { tone: "faint" }); }
    s += parapet(cur, z + hh);
    z += hh;
    const nxt = insetPoly(cur, 5);
    const minSide = Math.min(...nxt.map((q, i) => { const r = nxt[(i + 1) % nxt.length]; return Math.hypot(r[0] - q[0], r[1] - q[1]); }));
    if (t < parts.length - 1 && area(nxt) > 160 && minSide >= 10) cur = nxt; else break;
  }
  const [cx, cy] = centroid(cur);
  s += hvac(cx - 5, cy - 3, 6, 4, z);
  s += hvac(cx + 1, cy - 1, 4, 5, z, 2.4);
  top = z + 4;
  if (antenna) { s += L(seg([cx, cy, z], [cx, cy, z + 36]), { tone: "hi" }); s += k.dotsSvg([at([cx, cy, z + 36])], { size: 0.9, tone: "hi" }); top = z + 37; }
  return { svg: s, top };
}

// ---------------------------------------------------------------- landmarks
function modelTower() {
  // the dark Art Deco tower: setback tiers, a stepped crown with sunburst arcs, a needle spire
  const base = ringRect(MODEL.x, MODEL.y, MODEL.x + MODEL.w, MODEL.y + MODEL.d);
  const tiers = [[0, 104], [5, 52], [10, 36], [14, 22]];
  let s = "", z = 0.8, poly = base;
  const lit = [];
  let floorIndex = 0;
  for (const [inset, h] of tiers) {
    poly = insetPoly(base, inset);
    s += S(prism(poly, z, h, 0.6), { tone: "hi", className: "nyc-model" });
    const rows = Math.round(h / 4.4);
    const cells = windowCells(poly, z, z + h, rows, 0, 2.2);
    for (const c of cells) lit.push({ f: floorIndex + c.r, d: c.d });
    s += L(floorLines(poly, z + h - 2.2, z + h, 2.2), { tone: "lo", className: "nyc-model-trim" });
    floorIndex += rows;
    z += h;
  }
  // crown: five narrowing steps with sunburst triangles on the visible faces
  let crown = poly;
  for (let i = 0; i < 5; i++) {
    crown = insetPoly(crown, 1.8);
    s += S(prism(crown, z, 6.5, 0.3), { tone: "hi", className: "nyc-model" });
    let rays = "";
    for (const [a, b] of visibleEdges(crown)) {
      const n = 4;
      for (let j = 0; j < n; j++) {
        const p0 = lerp2(a, b, (j + 0.15) / n), p1 = lerp2(a, b, (j + 0.5) / n), p2 = lerp2(a, b, (j + 0.85) / n);
        rays += k.pathOf([at([...p0, z]), at([...p1, z + 5.6]), at([...p2, z])]);
      }
    }
    s += L(rays, { tone: "lo", className: "nyc-model-trim" });
    z += 6.5;
  }
  const [cx, cy] = centroid(crown);
  s += S(k.cylinder(cx, cy, 1.4, z, 10, P, 12), { tone: "hi", className: "nyc-model" });
  s += L(seg([cx, cy, z + 10], [cx, cy, z + 40]), { tone: "hi" });
  s += k.dotsSvg([at([cx, cy, z + 10])], { size: 0.6, tone: "hi" });
  s += k.dotsSvg([at([cx, cy, z + 40])], { size: 1.1, tone: "hi" });
  // windows grouped by floor; CSS lights them floor by floor
  const floors = new Map();
  for (const c of lit) floors.set(c.f, (floors.get(c.f) || "") + c.d);
  const win = [...floors].map(([f, d]) => `<path class="nyc-win" style="--f:${f}" d="${d}"/>`).join("");
  s += `<g class="nyc-windows" style="--floors:${floorIndex}">${win}</g>`;
  return { poly: base, svg: s, top: z + 54 };
}
function flatiron(poly) {
  let s = S(prism(poly, 0.8, 92, 0.5), { tone: "hi" });
  s += L(floorLines(poly, 0.8, 92.8, 4.1), { tone: "lo" });
  s += L(mullions(poly, 0.8, 92.8, 4.2), { tone: "faint" });
  s += S(prism(insetPoly(poly, -0.8), 92.8, 2.2), { tone: "hi", crease: "none" });
  s += parapet(poly, 95);
  return { svg: s, top: 96 };
}
function heatmapTower(poly, h) {
  let s = S(prism(poly, 0.8, h, 0.5), { tone: "hi" });
  const rows = 24;
  const cells = windowCells(poly, 0.8, 0.8 + h, rows, 0, 3);
  // 2x2 confusion matrix on the long visible face: top-left and bottom-right quadrants dark
  const [a, b] = visibleEdges(poly).sort((p, q) => Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) - Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]))[0];
  const dark = windowCells([a, b, ...poly.filter((p) => p !== a && p !== b)], 0.8, 0.8 + h, rows, 0, 3, (r, i, R, C, ea, eb) => ea === a && eb === b && ((r >= R / 2 && i < C / 2) || (r < R / 2 && i >= C / 2)));
  s += `<path class="nyc-cell" d="${cells.map((c) => c.d).join("")}"/>`;
  s += `<path class="nyc-cell nyc-cell-on" d="${dark.map((c) => c.d).join("")}"/>`;
  s += parapet(poly, 0.8 + h);
  const [cx, cy] = centroid(poly);
  s += hvac(cx - 6, cy - 3, 8, 5, 0.8 + h);
  return { svg: s, top: h + 6 };
}

// ---------------------------------------------------------------- lots and buildings
function inPark(c) { return c[0] > PARK.x0 && c[0] < PARK.x1 && c[1] > PARK.y0 && c[1] < PARK.y1; }
function minAngle(poly) {
  let m = 180;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[(i + poly.length - 1) % poly.length], b = poly[i], c = poly[(i + 1) % poly.length];
    const u = norm([a[0] - b[0], a[1] - b[1]]), v = norm([c[0] - b[0], c[1] - b[1]]);
    m = Math.min(m, Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1]))) * 180 / Math.PI);
  }
  return m;
}
function blockLots(bx, by) {
  const [x0, x1] = bx, [y0, y1] = by;
  const lots = [];
  const corridor = y0 < HL.y1 && y1 > HL.y0 && x1 <= HL.x1 + 1;   // the High Line passes mid-block
  const frontRow = y0 >= 294 || (x0 < 170 && y0 >= 224);
  if (frontRow) {                                       // brownstone rows on both street frontages
    for (const [ya, yb, front] of [[y0 + 1, y0 + 19, false], [y1 - 19, y1 - 1, true]]) {
      let x = x0 + 1;
      while (x < x1 - 8) { const w = Math.min(x1 - 1 - x, pick([11, 12, 13, 14, 16])); lots.push({ poly: ringRect(x, ya, x + w - 0.6, yb), kind: "brown", front }); x += w; }
    }
    return lots;
  }
  const bands = corridor ? [[y0 + 1, HL.y0 - 4], [HL.y1 + 4, y1 - 1]] : (y1 - y0 > 46 && rnd() < 0.6 ? [[y0 + 1, (y0 + y1) / 2 - 0.5], [(y0 + y1) / 2 + 0.5, y1 - 1]] : [[y0 + 1, y1 - 1]]);
  for (const [ya, yb] of bands) {
    if (yb - ya < 8) continue;
    const n = pick([2, 3, 3, 4]);
    const cuts = [x0 + 1, ...Array.from({ length: n - 1 }, (_, i) => x0 + ((i + 1) / n) * (x1 - x0) + range(-8, 8)), x1 - 1];
    for (let i = 0; i < cuts.length - 1; i++) lots.push({ poly: ringRect(cuts[i] + 0.5, ya, cuts[i + 1] - 0.5, yb), kind: corridor ? "low" : "mid" });
  }
  return lots;
}

function buildCity() {
  // model tower block keeps its own lot; the rest of that block gets narrow lots front and back
  units.push({ ...modelTower(), kind: "model" });
  let flatDone = false;
  for (const bx of XB) for (const by of YB) {
    const blockPoly = ringRect(bx[0], by[0], bx[1], by[1]);
    const c = centroid(blockPoly);
    if (inPark(c) || bx[0] < 0) continue;            // west of the first avenue is the Hudson
    const modelBlock = bx[0] === 184 && by[0] === 154;
    let lots = modelBlock
      ? [{ poly: ringRect(185, 155, 212, 170), kind: "low" }, { poly: ringRect(185, 192, 212, 209), kind: "low" }, { poly: ringRect(288, 155, 319, 209), kind: "mid" }]
      : blockLots(bx, by);
    for (const lot of lots) {
      for (const poly of outsideBroadway(lot.poly)) {
        const cc = centroid(poly);
        if (inPark(cc)) continue;
        // Flatiron: the sharp wedge where Broadway meets the avenue
        if (!flatDone && minAngle(poly) < 34 && area(poly) > 500 && area(poly) < 3200 && cc[1] > 200 && cc[1] < 360) {
          flatDone = true; units.push({ poly, ...flatiron(poly) }); continue;
        }
        units.push({ poly, ...makeBuilding(poly, lot, bx, by) });
      }
    }
  }
}
function makeBuilding(poly, lot, bx, by) {
  const [cx, cy] = centroid(poly);
  if (lot.kind === "brown") return brownstone(poly, range(15, 24), lot.front);
  if (lot.kind === "low") return midrise(poly, range(22, 40));
  // sorted skyline: the lots facing the avenue at x=344 rise smoothly toward the back
  if (bx[0] === 504 && cx < 552 && cy > 140 && cy < 300) { const h = 46 + 170 / (1 + Math.exp((cy - 220) / 30)); return tower(poly, h, { tiers: h > 140 ? 3 : 2 }); }
  // the confusion-matrix facade
  if (bx[0] === 664 && by[0] === 224 && !buildCity.heat && area(poly) > 1400) { buildCity.heat = true; return heatmapTower(poly, 132); }
  if (cx < 344 && cy > 188 && cy < 300) return midrise(poly, range(12, 22), true);     // keep the rail and the model's base in view
  const back = 1 - Math.min(1, Math.max(0, (cy - WORLD.y0) / 520));    // further back = taller
  const r = rnd();
  if (r < 0.2 + back * 0.3) { const h = range(80, 140) + back * 110; return tower(poly, h, { tiers: pick([1, 2, 3]), glass: rnd() < 0.35, antenna: h > 225 && rnd() < 0.5 }); }
  return midrise(poly, range(28, 62) + back * 30);
}

// ---------------------------------------------------------------- the High Line (pipeline) and its cubes
function highLine() {
  const { y0, y1, z, x0, x1 } = HL;
  let s = "";
  for (let x = x0 + 6; x < x1 - 4; x += 22) {          // steel columns
    s += S(prism(ringRect(x, y0 + 1, x + 2, y0 + 3), 0, z - 2), { tone: "mid", crease: "none" });
    s += S(prism(ringRect(x, y1 - 3, x + 2, y1 - 1), 0, z - 2), { tone: "mid", crease: "none" });
  }
  s += S(prism(ringRect(x0, y0, x1, y1), z - 2, 2.4, 0.3), { tone: "hi" });
  s += L(seg([x0, y0 + 4, z + 0.4], [x1, y0 + 4, z + 0.4]) + seg([x0, y1 - 4, z + 0.4], [x1, y1 - 4, z + 0.4]), { tone: "mid" });
  let ties = "";
  for (let x = x0 + 3; x < x1 - 1; x += 3) ties += seg([x, y0 + 4, z + 0.4], [x, y1 - 4, z + 0.4]);
  s += L(ties, { tone: "faint" });
  // railings along both edges
  s += L(seg([x0, y0 + 0.3, z + 2.8], [x1, y0 + 0.3, z + 2.8]) + seg([x0, y1 - 0.3, z + 2.8], [x1, y1 - 0.3, z + 2.8]), { tone: "lo" });
  let posts = "";
  for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / Math.round((x1 - x0) / 6)) posts += seg([x, y1 - 0.3, z + 0.4], [x, y1 - 0.3, z + 2.8]) + seg([x, y0 + 0.3, z + 0.4], [x, y0 + 0.3, z + 2.8]);
  s += L(posts, { tone: "lo" });
  s += k.dotsSvg([[x0, y0 + 0.3], [x0, y1 - 0.3]].map(([x, y]) => at([x, y, z + 0.4])), { size: 0.35, tone: "lo" });
  // cubes: a conveyor of data. Each cube slides one spacing per cycle, so the stream looks continuous.
  const n = 10, spacing = (x1 - x0 - 8) / n;
  const step = [at([spacing, 0, 0])[0] - at([0, 0, 0])[0], at([spacing, 0, 0])[1] - at([0, 0, 0])[1]];
  let cubes = "";
  for (let i = 0; i < n; i++) {
    const cx = x0 + 4 + i * spacing, cy = (y0 + y1) / 2;
    const cube = S(prism(ringRect(cx - 2.6, cy - 2.6, cx + 2.6, cy + 2.6), z + 0.4, 5.2, 0.3), { tone: "hi", className: "nyc-cube-solid" });
    cubes += `<g class="nyc-cube${i === 0 ? " nyc-cube-first" : ""}">${cube}</g>`;
  }
  s += `<g class="nyc-conveyor" style="--sx:${step[0].toFixed(2)}px;--sy:${step[1].toFixed(2)}px">${cubes}</g>`;
  units.push({ poly: ringRect(x0, y0, x1, y1), svg: s, top: z + 6, kind: "highline" });
}

// ---------------------------------------------------------------- piers and the raw-data containers
function piers() {
  for (const [py, w] of [[-20, 26], [90, 28], [176, 26], [262, 30], [350, 26], [440, 28]]) {
    if (py > WORLD.y1) continue;
    const pier = ringRect(-150, py, RIVER_X, py + w);
    let s = S(prism(pier, -2.5, 2.5, 0.3), { tone: "mid", inner: "" });
    s += L(Array.from({ length: 11 }, (_, i) => seg([-150 + 10 + i * 10, py, 0], [-150 + 10 + i * 10, py + w, 0])).join(""), { tone: "faint" });
    // containers: uneven stacks, unsorted, like raw data
    const stacks = [];
    for (let x = -144; x < RIVER_X - 14; x += 13) for (const yy of [py + 3, py + w - 8.5]) {
      const levels = pick([0, 1, 1, 2, 2, 3]);
      for (let l = 0; l < levels; l++) stacks.push([x + range(-1, 1), yy, l]);
    }
    let boxes = "";
    stacks.sort((a, b) => a[2] - b[2] || (k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P)));
    for (const [x, y, l] of stacks) {
      const plan = ringRect(x, y, x + 11, y + 5.2);
      boxes += S(prism(plan, l * 5.2, 5.2, 0.2), { tone: "mid", inner: L(ribs(plan, l * 5.2, 5.2), { tone: "faint" }) });
    }
    s += boxes;
    // bollards
    s += k.dotsSvg([0.2, 0.5, 0.8].map((t) => at([-150 + t * 110, py + w, 0])), { size: 0.7, tone: "mid" });
    units.push({ poly: pier, svg: s, top: 16 });
  }
}
function ribs(plan, z, h) {           // corrugation on the container's visible long face
  let d = "";
  for (const [a, b] of visibleEdges(plan)) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.floor(len / 1.4);
    for (let i = 1; i < n; i++) { const p = lerp2(a, b, i / n); d += seg([...p, z], [...p, z + h]); }
  }
  return d;
}

// ---------------------------------------------------------------- the park: trees as a scatter, the path as the fit
function park() {
  const g = [];
  const outline = ringRect(PARK.x0, PARK.y0, PARK.x1, PARK.y1);
  g.push(S(prism(outline, 0, 0.8), { tone: "lo", crease: "none", className: "nyc-grass" }));
  g.push(L(k.pathOf(insetPoly(outline, 2).map(([x, y]) => at([x, y, 0.8])), true), { tone: "faint" }));
  // fitted path: y = a + b*x through the park (the regression line), drawn as a two-edged footpath
  const f = (x) => PARK.y0 + 96 - 0.22 * (x - PARK.x0) + 10 * Math.sin((x - PARK.x0) / 46);
  const edge = (off) => k.pathOf(Array.from({ length: 40 }, (_, i) => { const x = PARK.x0 + (i / 39) * (PARK.x1 - PARK.x0); return at([x, f(x) + off, 0.8]); }));
  g.push(L(edge(-3) + edge(3), { tone: "mid" }));
  // pond
  g.push(S(k.extrude(k.circleRing(PARK.x1 - 46, PARK.y0 + 30, 20, 40).map(([x, y]) => [x, (y - (PARK.y0 + 30)) * 0.7 + PARK.y0 + 30]), 0.2, 0.6, P), { tone: "lo", crease: "none", className: "nyc-water" }));
  units.push({ poly: outline, svg: g.join(""), top: 1, ground: true });
  // trees scattered around the fitted line: residuals drawn from a normal-ish spread
  for (let i = 0; i < 64; i++) {
    const x = range(PARK.x0 + 16, PARK.x1 - 6);
    const res = (rnd() + rnd() + rnd() - 1.5) * 26;
    const y = f(x) + (Math.abs(res) < 6 ? res + Math.sign(res || 1) * 7 : res);
    if (y < PARK.y0 + 4 || y > PARK.y1 - 10) continue;
    tree(x, y, range(4, 6.2));
  }
}
function tree(x, y, r) {
  const [cx, cy] = at([x, y, 7 + r * 0.6]);
  const rr = r * SCALE * Math.sqrt(1.6) * 0.95;
  const s = L(seg([x, y, 0.8], [x, y, 6]), { tone: "mid" }) + k.dotsSvg([at([x, y, 0.8])], { size: 0.5, tone: "hi" }) +
    `<circle class="nyc-tree" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${rr.toFixed(1)}"/>` +
    `<path class="nyc-tree-shade" d="M${(cx - rr * 0.2).toFixed(1)} ${(cy + rr * 0.98).toFixed(1)}A${rr.toFixed(1)} ${rr.toFixed(1)} 0 0 0 ${(cx + rr * 0.98).toFixed(1)} ${(cy + rr * 0.2).toFixed(1)}A${(rr * 0.9).toFixed(1)} ${(rr * 0.9).toFixed(1)} 0 0 1 ${(cx - rr * 0.2).toFixed(1)} ${(cy + rr * 0.98).toFixed(1)}Z"/>`;
  units.push({ poly: ringRect(x - r * 0.6, y - r * 0.6, x + r * 0.6, y + r * 0.6), svg: s, top: 8 + r * 1.6 });
}

// ---------------------------------------------------------------- streets, cars, street trees
const onFrame = (pts, m = 30) => pts.some(([sx, sy]) => sx > -m && sx < FRAME_W + m && sy > -m && sy < FRAME_H + m);
const segOn = (p, q) => (onFrame([at(p), at(q)]) ? seg(p, q) : "");
const markOn = (p, q, w) => (onFrame([at(p), at(q)]) ? mark(p, q, w) : "");
function ground() {
  const g = [];
  // river with a few faded swell marks, then the city slab
  const river = ringRect(WORLD.x0, WORLD.y0, RIVER_X, WORLD.y1);
  g.push(`<path class="nyc-river" d="${k.pathOf(river.map(([x, y]) => at([x, y, -2.5])), true)}"/>`);
  const swells = [];
  for (let i = 0; i < 320; i++) {
    const x = range(WORLD.x0 + 10, RIVER_X - 20), y = range(WORLD.y0, WORLD.y1), l = range(5, 12);
    swells.push(markOn([x, y, -2.5], [x, y + l, -2.5], 0.7));
  }
  g.push(`<path class="nyc-swell" d="${swells.join("")}"/>`);
  const city = ringRect(RIVER_X, WORLD.y0, WORLD.x1, WORLD.y1);
  g.push(S(prism(city, -2.5, 2.5), { tone: "lo", crease: "none", className: "nyc-street" }));
  // Broadway band
  const n = [-BW.d[1], BW.d[0]];
  const along = (t, off) => [BW.p[0] + BW.d[0] * t + n[0] * off, BW.p[1] + BW.d[1] * t + n[1] * off];
  // sidewalk blocks (raised a little, with a curb), clipped by Broadway and the park
  for (const bx of XB) for (const by of YB) {
    for (const poly of outsideBroadway(ringRect(bx[0], by[0], bx[1], by[1]))) {
      if (inPark(centroid(poly)) || bx[0] < 0 || !onFrame(poly.map(([x, y]) => at([x, y, 0])), 60)) continue;
      g.push(S(prism(poly, 0, 0.8), { tone: "lo", crease: "none", className: "nyc-walk" }));
    }
  }
  // the waterfront road's river wall
  g.push(L(seg([RIVER_X, WORLD.y0, 0], [RIVER_X, WORLD.y1, 0]), { tone: "mid" }));
  // lane dashes and crosswalks
  let dash = "", zebra = "";
  for (const [a, b] of AVES) { const x = (a + b) / 2; for (let y = WORLD.y0; y < WORLD.y1; y += 9) dash += markOn([x, y, 0.05], [x, y + 4, 0.05], 0.6); }
  for (const [a, b] of STS) { const y = (a + b) / 2; for (let x = RIVER_X + 4; x < WORLD.x1; x += 9) if (!inPark([x, y])) dash += markOn([x, y, 0.05], [x + 4, y, 0.05], 0.6); }
  for (const [a, b] of AVES) for (const [c, d] of STS) {
    if (inPark([a, c]) || inPark([b, d])) continue;
    if (!onFrame([at([a, c, 0])])) continue;
    for (let i = 0; i < 5; i++) { const y = c + 1.8 + i * 2.4; zebra += mark([a - 6, y, 0.05], [a - 1, y, 0.05], 1) + mark([b + 1, y, 0.05], [b + 6, y, 0.05], 1); }
  }
  g.push(`<path class="nyc-paint" d="${dash}${zebra}"/>`);
  return g.join("");
}
function cars() {
  const spots = [];
  for (const [a, b] of AVES) { if (a < 0) continue; for (let i = 0; i < 6; i++) spots.push(["y", (a + b) / 2 + pick([-5, 5]), range(WORLD.y0 + 20, WORLD.y1 - 20)]); }
  for (let i = 0; i < 14; i++) spots.push(["y", -15 + pick([-6, 6]), range(WORLD.y0 + 20, WORLD.y1 - 20)]);   // West Side Highway
  for (const [a, b] of STS) for (let i = 0; i < 4; i++) spots.push(["x", (a + b) / 2 + pick([-3, 3]), range(30, WORLD.x1 - 20)]);
  for (const [dir, lane, pos] of spots) {
    const bus = rnd() < 0.12;
    const L1 = bus ? 15 : 6.4, W1 = bus ? 3.4 : 3;
    const plan = dir === "y" ? ringRect(lane - W1 / 2, pos, lane + W1 / 2, pos + L1) : ringRect(pos, lane - W1 / 2, pos + L1, lane + W1 / 2);
    const c = centroid(plan);
    if (inPark(c)) continue;
    const s = S(prism(plan, 0.2, bus ? 3.2 : 2.2), { tone: "mid", crease: "none", className: rnd() < 0.45 ? "nyc-cab" : undefined });
    units.push({ poly: plan, svg: s, top: 4 });
  }
}
function streetTrees() {
  for (let y = WORLD.y0 + 10; y < WORLD.y1; y += range(11, 17)) if (y < HL.y0 - 3 || y > HL.y1 + 3) tree(-25, y, range(2.6, 3.4));
  for (const bx of XB) for (const by of YB) {
    const [x0, x1] = bx, [y0, y1] = by;
    if (x0 < 0 || inPark([(x0 + x1) / 2, (y0 + y1) / 2]) || !(y0 >= 294 || (x0 < 170 && y0 >= 224))) continue;
    for (let x = x0 + 8; x < x1 - 6; x += range(10, 18)) if (rnd() < 0.6) tree(x, (y0 + y1) / 2 + range(-4, 4), range(2.4, 3.6));
  }
  for (const [a] of STS.slice(1)) for (let x = RIVER_X + 30; x < PARK.x0; x += range(16, 30)) {
    if (AVES.some(([p, q]) => x > p - 4 && x < q + 4)) continue;
    if (a === 140 || a === 210) { if (x < HL.x1 + 2) continue; }
    tree(x, a - 2.5, range(2.6, 3.6));
  }
}

// ---------------------------------------------------------------- assemble
function build() {
  buildCity();
  highLine();
  piers();
  park();
  cars();
  streetTrees();
  const groundSvg = ground();
  const visible = (u) => { const b = screenBox(u); return b[2] > -20 && b[0] < FRAME_W + 20 && b[3] > -20 && b[1] < FRAME_H + 20; };
  const ordered = paintOrder(units.filter((u) => !u.ground && visible(u))).map((u) => u.svg);
  const parkGround = units.filter((u) => u.ground).map((u) => u.svg);
  const body = [groundSvg, ...parkGround, ...ordered].join("");
  const css = HERO_CSS;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" class="iso-svg iso nyc" data-theme="light" viewBox="0 0 ${FRAME_W} ${FRAME_H}" preserveAspectRatio="xMidYMid slice" role="img" aria-labelledby="nyc-title nyc-desc">` +
    `<title id="nyc-title">An illustrated block of Manhattan</title>` +
    `<desc id="nyc-desc">An isometric drawing of Manhattan in black and white: brownstones, setback towers with water tanks, a Flatiron wedge on Broadway, Hudson piers stacked with containers, an elevated rail carrying cubes into a dark Art Deco tower whose windows light up floor by floor, and a corner of a park.</desc>` +
    `<style>${css}</style>${body}</svg>`;
  return svg;
}

const HERO_CSS = `${k.ISO_CSS}
.nyc{--anatomy-paper:#ffffff;--anatomy-face:#ffffff;--anatomy-top:#ffffff;--anatomy-card:#ffffff;
  --anatomy-shade-0:#d9d8d4;--anatomy-shade-1:#e4e3df;--anatomy-shade-2:#eeede9;--anatomy-shade-3:#f6f5f2;
  --anatomy-hi:#1c1c1e;--anatomy-mid:#77777c;--anatomy-lo:#b2b2b6;--anatomy-faint:#d6d6d8;--anatomy-weight:.55px}
.nyc .nyc-street .iso-top,.nyc .nyc-street .iso-fill{fill:#f4f4f1}
.nyc .nyc-walk .iso-top{fill:#ffffff}.nyc .nyc-walk .iso-shade{fill:#e2e1dd}
.nyc .nyc-river{fill:#e4e3df;stroke:none}
.nyc .nyc-swell{fill:#cfceca;stroke:none}
.nyc .nyc-paint{fill:#d3d2ce;stroke:none}
.nyc .nyc-grass .iso-top{fill:#f6f6f3}
.nyc .nyc-water .iso-top{fill:#e9e8e4}
.nyc .nyc-tree{fill:#ffffff;stroke:var(--anatomy-mid);stroke-width:.55px;vector-effect:non-scaling-stroke}
.nyc .nyc-tree-shade{fill:#e7e6e2;stroke:none}
.nyc .nyc-cab>.iso-top{fill:#bdbcb8}
.nyc .nyc-cone{fill:#e4e3df;stroke:var(--anatomy-mid);stroke-width:.55px;vector-effect:non-scaling-stroke;stroke-linejoin:round}
.nyc .nyc-brick>.iso-top{fill:#f1f0ec}.nyc .nyc-brick>.iso-shade[data-shade="0"]{fill:#cfcdc8}.nyc .nyc-brick>.iso-shade[data-shade="1"]{fill:#d9d7d2}.nyc .nyc-brick>.iso-shade[data-shade="2"]{fill:#e3e1dc}.nyc .nyc-brick>.iso-shade[data-shade="3"]{fill:#ebe9e5}
.nyc .nyc-granite>.iso-top{fill:#e6e5e1}.nyc .nyc-granite>.iso-shade[data-shade="0"]{fill:#b6b5b1}.nyc .nyc-granite>.iso-shade[data-shade="1"]{fill:#c2c1bd}.nyc .nyc-granite>.iso-shade[data-shade="2"]{fill:#cecdc9}.nyc .nyc-granite>.iso-shade[data-shade="3"]{fill:#d9d8d4}.nyc .nyc-granite>.iso-fill{fill:#d9d8d4}
.nyc .nyc-glass>.iso-shade[data-shade="0"]{fill:#d2d3d6}.nyc .nyc-glass>.iso-shade[data-shade="1"]{fill:#dcdde0}.nyc .nyc-glass>.iso-shade[data-shade="2"]{fill:#e6e7e9}.nyc .nyc-glass>.iso-shade[data-shade="3"]{fill:#eff0f1}
.nyc .nyc-model>.iso-fill{fill:#1d1d1f}
.nyc .nyc-model>.iso-top{fill:#3a3a3d}
.nyc .nyc-model>.iso-shade[data-shade="0"]{fill:#111112}
.nyc .nyc-model>.iso-shade[data-shade="1"]{fill:#18181a}
.nyc .nyc-model>.iso-shade[data-shade="2"]{fill:#202022}
.nyc .nyc-model>.iso-shade[data-shade="3"]{fill:#2a2a2c}
.nyc .nyc-model>.iso-edge{stroke:#000}
.nyc .nyc-model-trim{stroke:#5a5a5e}
.nyc .nyc-win{fill:#3b3b3e;stroke:none;animation:nyc-light 10s linear infinite;animation-delay:calc(var(--f) * 0.16s)}
@keyframes nyc-light{0%,4%{fill:#3b3b3e}9%,78%{fill:#f4f3ef}88%,100%{fill:#3b3b3e}}
.nyc .nyc-winrow{fill:none;stroke:#bdbdc0;stroke-width:1.5;stroke-dasharray:1.5 2.1;vector-effect:none}
.nyc .nyc-cell{fill:none;stroke:var(--anatomy-faint);stroke-width:.5px;vector-effect:non-scaling-stroke}
.nyc .nyc-cell-on{fill:#2a2a2c;stroke:none}
.nyc .nyc-cube{animation:nyc-conveyor 1.6s linear infinite}
.nyc .nyc-cube-first{animation:nyc-conveyor 1.6s linear infinite,nyc-fade 1.6s linear infinite}
@keyframes nyc-conveyor{from{transform:translate(0,0)}to{transform:translate(var(--sx),var(--sy))}}
@keyframes nyc-fade{from{opacity:0}to{opacity:1}}
.nyc .nyc-cube-solid>.iso-fill{fill:#1d1d1f}.nyc .nyc-cube-solid>.iso-top{fill:#4a4a4d}.nyc .nyc-cube-solid>.iso-shade{fill:#232325}.nyc .nyc-cube-solid>.iso-edge{stroke:#000}
@media (prefers-reduced-motion:reduce){.nyc .nyc-win{animation:none;fill:#f4f3ef}.nyc .nyc-cube{animation:none}}
`;

const svg = build();
const page = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>NYC hero</title>
<style>html,body{margin:0;background:#fff}.wrap{width:100vw;height:min(62vw,760px)}.wrap svg{width:100%;height:100%;display:block}</style></head>
<body><div class="wrap">${svg}</div></body></html>`;
writeFileSync(join(HERE, "nyc-hero.html"), page);
writeFileSync(join(ROOT, "docs", "figures", "nyc-hero.svg"), svg);
console.log(`visible ${(svg.match(/class="iso-solid/g) || []).length} solids, units ${units.length}, svg ${(svg.length / 1024).toFixed(0)} KB, paths ${(svg.match(/<path/g) || []).length}`);
