// Experience section: one small NYC block per role, drawn in the hero's language (same camera, tones and parts).
// Each block has one dark element that carries the story:
//   cvs        a pharmacy depot: boxes ride a conveyor in from a truck; a dark gate routes a few into a dark annex
//   ask2ai     twin brownstone rows built from one plan; the treated row has dark doors and 15% more lit windows
//   juliusbaer a private bank with columns; a dark clock in the pediment
//   coop       eleven mismatched rooftop water tanks piped into one big dark tank
//   tdbank     a toll plaza: traffic streams through, one dark car is pulled into the inspection bay
//   columbia   a domed library on its steps, a lawn of students in front; the dome is dark
// Left-column blocks are drawn as the true mirror (x and y swapped, so light and depth stay right), facing the text.
// Run: node diagrams/blocks/build.mjs   (writes docs/figures/role-<key>.svg and preview.html beside this file)
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "../nyc/iso-kit.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..");
const W = 480, H = 300;
const FLIP = new Set();                                       // mirrored scenes (none now; every figure sits right of its text)

const ringRect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const norm = ([x, y]) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const centroid = (poly) => [poly.reduce((s, p) => s + p[0], 0) / poly.length, poly.reduce((s, p) => s + p[1], 0) / poly.length];
function insetPoly(poly, by) {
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

// ---------------------------------------------------------------- one scene: camera, helpers, units, paint order
const BASE = -7;                                              // every scene is a square tile of city, BASE units thick
function scene({ fit, tile, flip, pad = 14, seed = 7, w = W, h = H }) {
  const T = tile;
  fit = [...fit, ...[BASE, 0].flatMap((z) => [[T[0], T[1], z], [T[2], T[1], z], [T[2], T[3], z], [T[0], T[3], z]])];
  let s0 = seed >>> 0;
  const rnd = () => ((s0 = (s0 * 1664525 + 1013904223) >>> 0) / 4294967296);
  const range = (a, b) => a + (b - a) * rnd();
  const sw = (p) => (flip ? [p[1], p[0], ...p.slice(2)] : p);
  const P = k.fitProjection(fit.map(sw), w, h, { pad, azimuth: 45 });
  const at = (p) => k.iso(sw(p), P);
  const ring = (poly) => (flip ? poly.map(([x, y]) => [y, x]).reverse() : poly);
  const [VX, VY] = k.towardViewer(P);              // (cos45, sin45): symmetric, so world-side tests hold when flipped
  const S = (paths, o) => k.solidSvg(paths, o);
  const L = (d, o) => k.lineSvg(d, o);
  const prism = (poly, z, h, bevel = 0) => k.extrude(ring(poly), z, h, P, { convex: true, bevel });
  const box = (x0, y0, x1, y1, z, h, o = {}) => S(prism(ringRect(x0, y0, x1, y1), z, h, o.bevel ?? 0), o);
  const cylP = (cx, cy, r, z, h, steps = 20) => { const [a, b] = sw([cx, cy]); return k.cylinder(a, b, r, z, h, P, steps); };
  const arc = (cx, cy, r, z, steps = 14) => { const [a, b] = sw([cx, cy]); return k.sideArc(a, b, r, z, P, steps); };
  const seg = (p, q) => k.pathOf([at(p), at(q)]);
  const path = (pts, closed = false) => k.pathOf(pts.map(at), closed);
  const dots = (pts, o) => k.dotsSvg(pts.map(at), o);
  const vec = (v) => { const a = at([0, 0, 0]), b = at(v); return [b[0] - a[0], b[1] - a[1]]; };
  const mark = (p, q, w) => {                       // a painted mark: a thin filled quad, not a stroke
    const d = norm([q[0] - p[0], q[1] - p[1]]), n = [-d[1] * w / 2, d[0] * w / 2], z = p[2];
    return path([[p[0] + n[0], p[1] + n[1], z], [q[0] + n[0], q[1] + n[1], z], [q[0] - n[0], q[1] - n[1], z], [p[0] - n[0], p[1] - n[1], z]], true);
  };
  function visibleEdges(poly) {
    const c = centroid(poly), out = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      let n = norm([b[1] - a[1], a[0] - b[0]]);
      const m = [(a[0] + b[0]) / 2 - c[0], (a[1] + b[1]) / 2 - c[1]];
      if (n[0] * m[0] + n[1] * m[1] < 0) n = [-n[0], -n[1]];
      if (n[0] * VX + n[1] * VY > 1e-6) out.push([a, b, n]);
    }
    return out;
  }
  const floorLines = (poly, z0, z1, step) => { let d = ""; for (const [a, b] of visibleEdges(poly)) for (let z = z0 + step; z < z1 - 0.5; z += step) d += seg([...a, z], [...b, z]); return d; };
  const mullions = (poly, z0, z1, every) => {
    let d = "";
    for (const [a, b] of visibleEdges(poly)) {
      const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / every));
      for (let i = 1; i < n; i++) { const p = lerp2(a, b, i / n); d += seg([...p, z0], [...p, z1]); }
    }
    return d;
  };
  const windowTicks = (poly, z0, z1, floor) => {
    let d = "";
    for (const [a, b] of visibleEdges(poly)) {
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 6) continue;
      const p = lerp2(a, b, 2 / len), q = lerp2(a, b, 1 - 2 / len);
      for (let z = z0 + floor * 0.55; z < z1 - 2; z += floor) d += seg([...p, z], [...q, z]);
    }
    return d ? `<path class="nyc-winrow" d="${d}"/>` : "";
  };
  // window parallelograms on one face [a, b], rows x cols; returns [{r, c, d}]
  const cellsOn = (a, b, z0, z1, rows, cols, padZ = 2, w = 0.56, hgt = 0.55) => {
    const out = [], fh = (z1 - z0 - padZ * 2) / rows;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const t0 = (c + 0.5 - w / 2) / cols, t1 = (c + 0.5 + w / 2) / cols;
      const zA = z0 + padZ + r * fh + fh * (1 - hgt) / 2, zB = zA + fh * hgt;
      const p0 = lerp2(a, b, t0), p1 = lerp2(a, b, t1);
      out.push({ r, c, d: path([[...p0, zA], [...p1, zA], [...p1, zB], [...p0, zB]], true) });
    }
    return out;
  };
  const parapet = (poly, z) => L(path(insetPoly(poly, 1.1).map(([x, y]) => [x, y, z]), true), { tone: "faint" });
  function waterTank(cx, cy, z, r = 3, leg = 5, h = 7, o = {}) {
    const q = r * 0.72, legs = [[-q, -q], [q, -q], [q, q], [-q, q]];
    let s = L(legs.map(([dx, dy]) => seg([cx + dx, cy + dy, z], [cx + dx, cy + dy, z + leg])).join(""), { tone: "mid" });
    s += dots(legs.map(([dx, dy]) => [cx + dx, cy + dy, z]), { size: 0.45, tone: "hi" });
    s += S(cylP(cx, cy, r, z + leg, h, 16), { tone: "hi", crease: "none", className: o.cls, inner: L(arc(cx, cy, r, z + leg + h * 0.45), { tone: o.cls ? "lo" : "faint", className: o.cls ? "nyc-model-trim" : undefined }) });
    const [tx, ty] = at([cx, cy, z + leg + h + r * (o.cone ?? 0.95)]), [lx, ly] = at([cx - r * 0.707, cy + r * 0.707, z + leg + h]), [rx, ry] = at([cx + r * 0.707, cy - r * 0.707, z + leg + h]);
    const [L0, R0] = flip ? [[rx, ry], [lx, ly]] : [[lx, ly], [rx, ry]];
    s += `<path class="nyc-cone${o.cls ? " nyc-cone-dark" : ""}" d="M${(L0[0] - 0.6).toFixed(1)} ${(L0[1] + 0.4).toFixed(1)}L${tx.toFixed(1)} ${ty.toFixed(1)}L${(R0[0] + 0.6).toFixed(1)} ${(R0[1] + 0.4).toFixed(1)}Z"/>`;
    return s;
  }
  const hvac = (x, y, w, d, z, h = 3) => {
    let g = ""; for (let xx = x + 1.2; xx < x + w - 0.8; xx += 1.4) g += seg([xx, y, z + h], [xx, y + d, z + h]);
    return box(x, y, x + w, y + d, z, h, { tone: "mid", bevel: 0.3, inner: L(g, { tone: "faint" }) });
  };
  const skylight = (x, y, z, w = 6, d = 4) => box(x, y, x + w, y + d, z, 0.7, { tone: "lo", crease: "faint", inner: L(seg([x + w / 2, y, z + 0.7], [x + w / 2, y + d, z + 0.7]), { tone: "faint" }) });
  function midrise(poly, h, { mat = "nyc-brick", tank = true, floor = 5.2 } = {}) {
    let s = S(prism(poly, 0.8, h, 0.4), { tone: "mid", className: mat });
    s += windowTicks(poly, 0.8, 0.8 + h, floor);
    s += L(floorLines(poly, h - 2.2, h + 0.8, 3), { tone: "faint" });
    s += parapet(poly, h + 0.8);
    const [cx, cy] = centroid(poly);
    if (tank) s += waterTank(cx + 3, cy - 2, h + 0.8);
    else s += hvac(cx - 5, cy - 2, 7, 4, h + 0.8);
    return s;
  }
  function tower(poly, h, glass = false) {
    let s = "", z = 0.8, cur = poly;
    for (const part of [0.62, 0.26, 0.12]) {
      const hh = h * part;
      s += S(prism(cur, z, hh, 0.4), { tone: "mid", className: glass ? "nyc-glass" : undefined });
      s += L(floorLines(cur, z, z + hh, glass ? 3.2 : 4.2), { tone: "faint" });
      if (!glass) s += L(mullions(cur, z, z + hh, 4.6), { tone: "faint" });
      s += parapet(cur, z + hh);
      z += hh; cur = insetPoly(cur, 5);
    }
    const [cx, cy] = centroid(cur);
    return s + hvac(cx - 4, cy - 2, 6, 4, z);
  }
  function tree(x, y, r, z = 0.8) {
    const [cx, cy] = at([x, y, z + 5.2 + r * 0.45]);
    const rr = r * 0.62 * P.scale * Math.sqrt(1.6) * 0.95;
    const sgn = flip ? -1 : 1;
    const s = L(seg([x, y, z], [x, y, z + 5.2]), { tone: "mid" }) + dots([[x, y, z]], { size: 0.5, tone: "hi" }) +
      `<circle class="nyc-tree" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${rr.toFixed(1)}"/>` +
      `<path class="nyc-tree-shade" d="M${(cx - sgn * rr * 0.2).toFixed(1)} ${(cy + rr * 0.98).toFixed(1)}A${rr.toFixed(1)} ${rr.toFixed(1)} 0 0 ${flip ? 1 : 0} ${(cx + sgn * rr * 0.98).toFixed(1)} ${(cy + rr * 0.2).toFixed(1)}A${(rr * 0.9).toFixed(1)} ${(rr * 0.9).toFixed(1)} 0 0 ${flip ? 0 : 1} ${(cx - sgn * rr * 0.2).toFixed(1)} ${(cy + rr * 0.98).toFixed(1)}Z"/>`;
    unit(ringRect(x - r * 0.6, y - r * 0.6, x + r * 0.6, y + r * 0.6), s, z + 8 + r * 1.6);
  }
  function lamp(x, y, z = 0.8) {
    unit(ringRect(x - 0.5, y - 0.5, x + 0.5, y + 0.5),
      L(seg([x, y, z], [x, y, z + 9]), { tone: "mid" }) + dots([[x, y, z]], { size: 0.45, tone: "hi" }) + dots([[x, y, z + 9]], { size: 0.85, tone: "hi" }), z + 10);
  }
  // a car along x (dir "x") or y; returns svg, and registers nothing (callers decide where it paints)
  function carSvg(cx, cy, dir = "x", o = {}) {
    const l = o.len ?? 7, w = o.w ?? 3.3;
    const plan = dir === "x" ? ringRect(cx - l / 2, cy - w / 2, cx + l / 2, cy + w / 2) : ringRect(cx - w / 2, cy - l / 2, cx + w / 2, cy + l / 2);
    const cab = dir === "x" ? ringRect(cx - l * 0.22, cy - w * 0.4, cx + l * 0.2, cy + w * 0.4) : ringRect(cx - w * 0.4, cy - l * 0.22, cx + w * 0.4, cy + l * 0.2);
    return { plan, svg: S(prism(plan, 0.3, 1.6, 0), { tone: "mid", crease: "none", className: o.cls }) + S(prism(cab, 1.9, 1.1, 0), { tone: "mid", crease: "none", className: o.cls }) };
  }

  const inT = ([x, y], tol = 0.5) => x >= T[0] - tol && x <= T[2] + tol && y >= T[1] - tol && y <= T[3] + tol;
  const clipR = ([x0, y0, x1, y1]) => { const r = [Math.max(x0, T[0]), Math.max(y0, T[1]), Math.min(x1, T[2]), Math.min(y1, T[3])]; return r[0] < r[2] && r[1] < r[3] ? r : null; };
  const markT = (p, q, w) => (inT(p, -w) && inT(q, -w) ? mark(p, q, w) : "");
  // a slab clipped to the tile, from the tile's underside up to z1 (its cut sides show the model's thickness)
  const slabT = (r, z1, cls) => { const c = clipR(r); return c ? S(prism(ringRect(...c), BASE, z1 - BASE), { tone: "mid", crease: "none", className: cls }) : ""; };
  const units = [];
  function unit(poly, svg, top = 0) { units.push({ poly, svg, top }); }
  function nearer(A, B) {
    let best = null;
    for (const poly of [A, B]) for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], ax = norm([b[1] - a[1], a[0] - b[0]]);
      const pa = A.map((p) => p[0] * ax[0] + p[1] * ax[1]), pb = B.map((p) => p[0] * ax[0] + p[1] * ax[1]);
      const gap = Math.max(Math.min(...pb) - Math.max(...pa), Math.min(...pa) - Math.max(...pb));
      if (gap >= -0.01) {
        const dot = ax[0] * VX + ax[1] * VY;
        if (!best || Math.abs(dot) > Math.abs(best.dot)) best = { dot, aFirst: Math.max(...pa) <= Math.min(...pb) + 0.01 };
      }
    }
    if (!best || Math.abs(best.dot) < 1e-6) return 0;
    return (best.dot > 0) === best.aFirst ? -1 : 1;
  }
  function screenBox(u) {
    const pts = []; for (const [x, y] of u.poly) { pts.push(at([x, y, 0])); pts.push(at([x, y, u.top || 0])); }
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  }
  function painted() {
    const list = units.filter((u) => u.poly.every((p) => inT(p))), boxes = list.map(screenBox), n = list.length;
    const next = Array.from({ length: n }, () => []), indeg = new Array(n).fill(0);
    const key = (u) => k.depthOf([...centroid(u.poly), 0], { ...P, azimuth: 45 });
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = boxes[i], b = boxes[j];
      if (!(a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3])) continue;
      const o = nearer(list[i].poly, list[j].poly);
      if (o < 0) { next[i].push(j); indeg[j]++; } else if (o > 0) { next[j].push(i); indeg[i]++; }
    }
    const byKey = (a, b) => key(list[a]) - key(list[b]);
    const ready = list.map((_, i) => i).filter((i) => !indeg[i]).sort(byKey), out = [];
    while (ready.length) {
      const i = ready.shift(); out.push(list[i].svg);
      for (const j of next[i]) if (--indeg[j] === 0) { ready.push(j); ready.sort(byKey); }
    }
    if (out.length !== n) throw new Error("paint order cycle");
    return out.join("");
  }
  // streets and sidewalks: a street slab, raised sidewalk blocks, lane dashes along the given street centres
  function ground(ext, blocks, alongX = [], alongY = []) {
    let g = slabT(T, 0, "nyc-street");
    for (const b of blocks) { const c = clipR(b); if (c) g += S(prism(ringRect(...c), 0, 0.8), { tone: "lo", crease: "none", className: "nyc-walk" }); }
    let dash = "";
    for (const [y, x0, x1] of alongX) for (let x = x0; x < x1 - 4; x += 9) dash += markT([x, y, 0.02], [x + 4, y, 0.02], 0.6);
    for (const [x, y0, y1] of alongY) for (let y = y0; y < y1 - 4; y += 9) dash += markT([x, y, 0.02], [x, y + 4, 0.02], 0.6);
    return g + (dash ? `<path class="nyc-paint" d="${dash}"/>` : "");
  }
  // a stream of things sliding one spacing per cycle, so the flow looks continuous (first fades in, last fades out)
  function stream(items, step, t) {
    const v = vec(step);
    return items.map((svg, i) => `<g class="conv${i === 0 ? " fi" : i === items.length - 1 ? " fo" : ""}" style="--dx:${v[0].toFixed(2)}px;--dy:${v[1].toFixed(2)}px;--t:${t}s">${svg}</g>`).join("");
  }
  // a numbered marker: a leader from a dot on the part up to a small engraved disc
  function badge(n, p, [ox, oy]) {
    const [ax, ay] = at(p), bx = ax + ox, by = ay + oy, r = 9, len = Math.hypot(ox, oy), ex = bx - (ox / len) * r, ey = by - (oy / len) * r;
    return `<path class="iso-line" data-tone="hi" d="M${ax.toFixed(1)} ${ay.toFixed(1)}L${ex.toFixed(1)} ${ey.toFixed(1)}"/>` +
      `<g class="iso-dots" data-tone="hi"><circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="1.4"/></g>` +
      `<circle class="nyc-badge" cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="${r}"/><text class="nyc-badge-n" x="${bx.toFixed(1)}" y="${(by + 3.9).toFixed(1)}">${n}</text>`;
  }
  return { T, inT, clipR, markT, slabT, w, h, badge, P, at, flip, rnd, range, S, L, prism, box, cylP, arc, seg, path, dots, vec, mark, visibleEdges, floorLines, mullions, windowTicks, cellsOn,
    parapet, waterTank, hvac, skylight, midrise, tower, tree, lamp, carSvg, unit, painted, ground, stream };
}

// ---------------------------------------------------------------- styles (the hero's, plus the motion used here)
const css = (sc) => `${k.ISO_CSS}
.nyc{--anatomy-paper:#ffffff;--anatomy-face:#ffffff;--anatomy-top:#ffffff;--anatomy-card:#ffffff;
  --anatomy-shade-0:#d9d8d4;--anatomy-shade-1:#e4e3df;--anatomy-shade-2:#eeede9;--anatomy-shade-3:#f6f5f2;
  --anatomy-hi:#1c1c1e;--anatomy-mid:#77777c;--anatomy-lo:#b2b2b6;--anatomy-faint:#d6d6d8;--anatomy-weight:.55px}
.nyc .nyc-street .iso-top,.nyc .nyc-street .iso-fill{fill:#f4f4f1}.nyc .nyc-street>.iso-shade[data-shade="0"],.nyc .nyc-street>.iso-shade[data-shade="1"]{fill:#d4d3ce}.nyc .nyc-street>.iso-shade[data-shade="2"],.nyc .nyc-street>.iso-shade[data-shade="3"]{fill:#e4e3de}
.nyc .nyc-waterblk>.iso-top{fill:#dcdbd6}.nyc .nyc-waterblk>.iso-shade{fill:#cbcac5}.nyc .nyc-waterblk>.iso-fill{fill:#cbcac5}
.nyc .nyc-walk .iso-top{fill:#ffffff}.nyc .nyc-walk .iso-shade{fill:#e2e1dd}
.nyc .nyc-paint{fill:#d3d2ce;stroke:none}
.nyc .nyc-grass .iso-top{fill:#f6f6f3}
.nyc .nyc-tree{fill:#ffffff;stroke:var(--anatomy-mid);stroke-width:.55px;vector-effect:non-scaling-stroke}
.nyc .nyc-tree-shade{fill:#e7e6e2;stroke:none}
.nyc .nyc-cone{fill:#e4e3df;stroke:var(--anatomy-mid);stroke-width:.55px;vector-effect:non-scaling-stroke;stroke-linejoin:round}
.nyc .nyc-cone-dark{fill:#2a2a2c;stroke:#000}
.nyc .nyc-brick>.iso-top{fill:#f1f0ec}.nyc .nyc-brick>.iso-shade[data-shade="0"]{fill:#cfcdc8}.nyc .nyc-brick>.iso-shade[data-shade="1"]{fill:#d9d7d2}.nyc .nyc-brick>.iso-shade[data-shade="2"]{fill:#e3e1dc}.nyc .nyc-brick>.iso-shade[data-shade="3"]{fill:#ebe9e5}
.nyc .nyc-granite>.iso-top{fill:#e6e5e1}.nyc .nyc-granite>.iso-shade[data-shade="0"]{fill:#b6b5b1}.nyc .nyc-granite>.iso-shade[data-shade="1"]{fill:#c2c1bd}.nyc .nyc-granite>.iso-shade[data-shade="2"]{fill:#cecdc9}.nyc .nyc-granite>.iso-shade[data-shade="3"]{fill:#d9d8d4}.nyc .nyc-granite>.iso-fill{fill:#d9d8d4}
.nyc .nyc-glass>.iso-shade[data-shade="0"]{fill:#d2d3d6}.nyc .nyc-glass>.iso-shade[data-shade="1"]{fill:#dcdde0}.nyc .nyc-glass>.iso-shade[data-shade="2"]{fill:#e6e7e9}.nyc .nyc-glass>.iso-shade[data-shade="3"]{fill:#eff0f1}
.nyc .nyc-model>.iso-fill{fill:#1d1d1f}.nyc .nyc-model>.iso-top{fill:#3a3a3d}
.nyc .nyc-model>.iso-shade[data-shade="0"]{fill:#111112}.nyc .nyc-model>.iso-shade[data-shade="1"]{fill:#18181a}
.nyc .nyc-model>.iso-shade[data-shade="2"]{fill:#202022}.nyc .nyc-model>.iso-shade[data-shade="3"]{fill:#2a2a2c}
.nyc .nyc-model>.iso-edge{stroke:#000}.nyc .nyc-model>.iso-crease,.nyc .nyc-model>.iso-bevel{stroke:#4a4a4e}
.nyc .nyc-model-trim{stroke:#5a5a5e}
.nyc .nyc-cab>.iso-top{fill:#bdbcb8}
.nyc .nyc-winrow{fill:none;stroke:#bdbdc0;stroke-width:${(1.5 * sc).toFixed(2)};stroke-dasharray:${(1.5 * sc).toFixed(2)} ${(2.1 * sc).toFixed(2)};vector-effect:none}
.nyc .nyc-pane{fill:#e6e5e1;stroke:none}.nyc .nyc-door{fill:#9a9a9c;stroke:none}
.nyc .nyc-on{fill:#2a2a2c;stroke:none}
.nyc .nyc-roof-a{fill:#f6f5f2}.nyc .nyc-roof-b{fill:#e4e3df}.nyc .nyc-tymp{fill:#d9d8d4}
.nyc .nyc-face{fill:#1d1d1f;stroke:#000;stroke-width:.55px;vector-effect:non-scaling-stroke}
.nyc .nyc-hand{fill:none;stroke:#f4f3ef;stroke-width:${(0.9 * sc).toFixed(2)};stroke-linecap:round;vector-effect:none}
.nyc .nyc-hatch{fill:#dddcd8;stroke:none}
.nyc .conv{animation:conv var(--t) linear infinite}
.nyc .conv.fi{animation:conv var(--t) linear infinite,fi var(--t) linear infinite}
.nyc .conv.fo{animation:conv var(--t) linear infinite,fo var(--t) linear infinite}
@keyframes conv{from{transform:translate(0,0)}to{transform:translate(var(--dx),var(--dy))}}
@keyframes fi{from{opacity:0}to{opacity:1}}@keyframes fo{from{opacity:1}to{opacity:0}}
.nyc .once{animation:once var(--t) ease-in-out infinite var(--delay,0s)}
@keyframes once{0%{transform:translate(0,0);opacity:0}12%{opacity:1}78%{transform:translate(var(--dx),var(--dy));opacity:1}90%,100%{transform:translate(var(--dx),var(--dy));opacity:0}}
.nyc .nyc-river{fill:#dcdbd6;stroke:none}.nyc .nyc-swell{fill:#eceae6;stroke:none}
.nyc .nyc-quay>.iso-top{fill:#ffffff}.nyc .nyc-quay>.iso-shade{fill:#bfbdb8}.nyc .nyc-quay>.iso-fill{fill:#bfbdb8}
.nyc .nyc-cut>.iso-top{fill:#d9d7d2}
.nyc .nyc-badge{fill:#ffffff;stroke:#1c1c1e;stroke-width:1px}.nyc .nyc-badge-n{font:600 11px Inter,'Helvetica Neue',Arial,sans-serif;fill:#1c1c1e;text-anchor:middle}
.nyc .mv{animation:mv var(--t,6s) cubic-bezier(.45,0,.55,1) infinite var(--delay,0s)}
@keyframes mv{0%,15%{transform:translate(0,0)}45%,65%{transform:translate(var(--dx),var(--dy))}95%,100%{transform:translate(0,0)}}
.nyc .blink{animation:blink var(--t,2.4s) steps(1,end) infinite var(--delay,0s)}
@keyframes blink{0%,50%{opacity:1}51%,100%{opacity:.12}}
.nyc .swap{opacity:0;animation:swap var(--t,4s) steps(1,end) infinite var(--delay,0s)}
@keyframes swap{0%,55%{opacity:0}56%,100%{opacity:1}}
.nyc .hand{opacity:0;animation:hand 12s steps(1,end) infinite var(--delay)}
@keyframes hand{0%{opacity:1}8.333%,100%{opacity:0}}
@media (prefers-reduced-motion:reduce){.nyc .conv,.nyc .once,.nyc .mv,.nyc .blink,.nyc .swap,.nyc .hand{animation:none}.nyc .swap,.nyc .hand.rest{opacity:1}.nyc .once,.nyc .conv.fi,.nyc .conv.fo{opacity:1}}
`;

const figs = [];
function render(key, title, desc, sc, body, over = "") {
  const s = sc.P.scale / 1.3;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" class="iso-svg iso nyc" data-theme="light" viewBox="0 0 ${sc.w} ${sc.h}" role="img" aria-labelledby="${key}-t ${key}-d">` +
    `<title id="${key}-t">${title}</title><desc id="${key}-d">${desc}</desc><style>${css(s)}</style>` +
    `${body}${over}</svg>`;
  writeFileSync(join(ROOT, "docs", "figures", `${/^(proj|case)-/.test(key) ? key : `role-${key}`}.svg`), svg);
  figs.push({ key, svg });
}

// ================================================================ CVS: pharmacy depot, conveyor, dark annex
{
  const key = "cvs";
  const sc = scene({ fit: [[10, 0, 46], [118, 6, 22]], tile: [-14, -20, 140, 84], flip: FLIP.has(key), seed: 11 });
  const { S, L, box, prism, seg, dots, unit, stream } = sc;
  const g = sc.ground([-80, -120, 220, 150], [[-80, -120, 120, -40], [-80, -26, 120, 60], [138, -120, 220, -40], [138, -26, 220, 60], [-80, 80, 120, 150], [138, 80, 220, 150]],
    [[70, -80, 220], [-33, -80, 220]], [[129, -120, 150]]);
  // the pharmacy: brick, a glazed shop floor, an awning on the street side, roof plant
  {
    const poly = ringRect(0, 0, 62, 46);
    let s = S(prism(poly, 0.8, 28, 0.4), { tone: "mid", className: "nyc-brick" });
    for (const [a, b] of sc.visibleEdges(poly)) s += `<path class="nyc-pane" d="${sc.cellsOn(a, b, 0.8, 10, 1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 7), 1.2, 0.78, 0.8).map((c) => c.d).join("")}"/>`;
    s += sc.windowTicks(poly, 11, 28.8, 5.4);
    s += L(sc.floorLines(poly, 10, 12, 2) + sc.floorLines(poly, 26, 28.8, 2.8), { tone: "faint" });
    s += `<path class="nyc-door" d="${sc.path([[62, 21, 8.2], [62, 29, 8.2], [62, 29, 15], [62, 21, 15]], true)}"/>`;
    s += sc.parapet(poly, 28.8);
    s += sc.hvac(10, 10, 9, 6, 28.8) + sc.hvac(24, 8, 6, 5, 28.8, 2.4) + sc.skylight(36, 26, 28.8) + sc.waterTank(48, 14, 28.8);
    s += box(6, 46, 56, 51, 10, 0.8, { tone: "mid", crease: "none" });                         // awning
    s += L([12, 26, 40, 54].map((x) => seg([x, 50.6, 0.8], [x, 50.6, 10])).join(""), { tone: "mid" });
    s += dots([12, 26, 40, 54].map((x) => [x, 50.6, 0.8]), { size: 0.4, tone: "hi" });
    unit(ringRect(0, 0, 62, 51), s, 46);
  }
  // the annex: dark, low, where diverted boxes go
  {
    const poly = ringRect(96, 6, 118, 42);
    let s = S(prism(poly, 0.8, 17, 0.4), { tone: "hi", className: "nyc-model" });
    s += L(sc.floorLines(poly, 0.8, 17.8, 5.6), { tone: "lo", className: "nyc-model-trim" });
    s += box(102, 14, 109, 19, 17.8, 2.6, { tone: "hi", className: "nyc-model" });
    unit(poly, s, 22);
  }
  // conveyor: legs, deck, rollers; the main line from the curb, a branch into the pharmacy and a spur to the annex
  {
    const deck = (x0, y0, x1, y1) => {
      let s = "";
      const legs = [];
      for (let y = y0 + 3; y < y1 - 1; y += 9) legs.push([x0 + 0.6, y], [x1 - 1.6, y]);
      if (x1 - x0 > y1 - y0) { legs.length = 0; for (let x = x0 + 3; x < x1 - 1; x += 7) legs.push([x, y0 + 0.6], [x, y1 - 1.6]); }
      for (const [x, y] of legs) s += box(x, y, x + 1, y + 1, 0.8, 6.4, { tone: "mid", crease: "none" });
      let r = "";
      if (x1 - x0 > y1 - y0) for (let x = x0 + 1.5; x < x1 - 0.5; x += 1.8) r += seg([x, y0, 8.4], [x, y1, 8.4]);
      else for (let y = y0 + 1.5; y < y1 - 0.5; y += 1.8) r += seg([x0, y, 8.4], [x1, y, 8.4]);
      return s + box(x0, y0, x1, y1, 7.2, 1.2, { tone: "hi", crease: "faint", inner: L(r, { tone: "faint" }) });
    };
    const bx = (cx, cy, dark) => box(cx - 2, cy - 2, cx + 2, cy + 2, 8.4, 3, { tone: "hi", className: dark ? "nyc-model" : undefined });
    // main line: boxes ride from the curb (y 62) toward the junction (y 25)
    let main = deck(77, 20, 84, 64);
    main += stream([60.5, 53.5, 46.5, 39.5, 32.5].map((y) => bx(80.5, y)), [0, -7, 0], 1.6);
    main += box(84, 21, 85.2, 29, 8.4, 4.4, { tone: "hi", className: "nyc-model" });             // the gate
    unit(ringRect(77, 20, 85.2, 64), main, 14);
    let branch = deck(62, 21.5, 77, 28.5);
    branch += stream([73, 67].map((x) => bx(x, 25)), [-6, 0, 0], 1.6);
    unit(ringRect(62, 21.5, 77, 28.5), branch, 13);
    const v = sc.vec([12, 0, 0]);
    let spur = deck(85.2, 21.5, 96, 28.5);
    spur += `<g class="once" style="--dx:${v[0].toFixed(2)}px;--dy:${v[1].toFixed(2)}px;--t:4.8s">${bx(86, 25, true)}</g>`;
    unit(ringRect(85.2, 21.5, 96, 28.5), spur, 13);
  }
  // the delivery truck at the curb, trees and lamps on the sidewalk, a car in the far lane
  {
    let s = box(66, 63, 96, 72, 1.6, 12, { tone: "mid", bevel: 0.3, inner: L(sc.mullions(ringRect(66, 63, 96, 72), 1.6, 13.6, 1.8), { tone: "faint" }) });
    unit(ringRect(66, 63, 96, 72), s, 14);
    let c = box(96.5, 63.5, 104, 71.5, 1.6, 6.5, { tone: "mid", bevel: 0.3 });
    c += box(96.5, 63.5, 101, 71.5, 8.1, 3, { tone: "mid", bevel: 0.2 });
    c += `<path class="nyc-pane" d="${sc.path([[101, 64.2, 8.6], [101, 70.8, 8.6], [101, 70.8, 10.6], [101, 64.2, 10.6]], true)}"/>`;
    unit(ringRect(96.5, 63.5, 104, 71.5), c, 12);
    for (const x of [6, 30]) sc.tree(x, 56, 3.4);
    sc.lamp(110, 58); sc.lamp(-6, 58);
    const car = sc.carSvg(28, 75.5); unit(car.plan, car.svg, 4);
  }
  // the neighbourhood around it, fading out
  unit(ringRect(140, -20, 190, 40), sc.midrise(ringRect(140, -20, 190, 40), 30), 46);
  unit(ringRect(0, -110, 56, -48), sc.tower(ringRect(0, -110, 56, -48), 96), 100);
  unit(ringRect(66, -110, 118, -50), sc.midrise(ringRect(66, -110, 118, -50), 40, { mat: "nyc-granite", tank: false }), 46);
  unit(ringRect(-70, -20, -12, 40), sc.midrise(ringRect(-70, -20, -12, 40), 34), 50);
  render(key, "A pharmacy depot",
    "A small city block: a delivery truck feeds a conveyor of boxes into a pharmacy, while a dark gate routes a few of them into a dark annex next door.",
    sc, g + sc.painted());
}

// ================================================================ Ask2AI: twin brownstone rows, one treated
{
  const key = "ask2ai";
  const sc = scene({ fit: [[0, 0, 40], [150, 0, 36]], tile: [-10, -16, 160, 66], flip: FLIP.has(key), seed: 21, pad: 10 });
  const { S, L, box, prism, seg, dots, unit } = sc;
  const g = sc.ground([-90, -120, 240, 150], [[-90, -120, 66, 44], [82, -120, 240, 44], [-90, 64, 66, 150], [82, 64, 240, 150]], [[54, -90, 240]], [[74, -120, 150]]);
  // one plan, built twice. Window pattern: the same 20 of 36 lit in both rows; the treated row lights 3 more (+15%).
  const LIT = new Set([0, 2, 3, 5, 7, 8, 11, 12, 14, 15, 17, 19, 21, 22, 24, 27, 28, 31, 33, 34]);
  const EXTRA = [4, 18, 29];
  function row(x0, treated) {
    for (let i = 0; i < 4; i++) {
      const xa = x0 + i * 16, poly = ringRect(xa, 0, xa + 16, 34);
      let s = S(prism(poly, 0.8, 26, 0), { tone: "mid", className: "nyc-brick", crease: "faint" });
      const front = [[xa, 34], [xa + 16, 34]];
      const cells = sc.cellsOn(front[0], front[1], 0.8, 26.8, 3, 3, 2, 0.5, 0.62);
      const idx = (c) => i * 9 + c.r * 3 + c.c;
      s += `<path class="nyc-pane" d="${cells.filter((c) => !(c.r === 0 && c.c === 1)).map((c) => c.d).join("")}"/>`;
      s += `<path class="nyc-on" d="${cells.filter((c) => LIT.has(idx(c)) && !(c.r === 0 && c.c === 1)).map((c) => c.d).join("")}"/>`;
      if (treated) s += `<path class="nyc-on swap" style="--t:4.8s" d="${cells.filter((c) => EXTRA.includes(idx(c))).map((c) => c.d).join("")}"/>`;
      if (i === 3) s += `<path class="nyc-pane" d="${sc.cellsOn([xa + 16, 34], [xa + 16, 0], 0.8, 26.8, 3, 5, 2, 0.4, 0.6).map((c) => c.d).join("")}"/>`;
      s += L(sc.floorLines(poly, 0.8, 26.8, 26), { tone: "faint" });
      s += box(xa - 0.6, -0.6, xa + 16.6, 34.9, 26.8, 1.2, { tone: "mid", crease: "none" });       // cornice
      s += sc.parapet(poly, 28);
      // door and stoop on the street face; the treated row's doors are dark
      const door = [[xa + 6, 34.05, 5.2], [xa + 10, 34.05, 5.2], [xa + 10, 34.05, 11], [xa + 6, 34.05, 11]];
      s += `<path class="${treated ? "nyc-on" : "nyc-door"}" d="${sc.path(door, true)}"/>`;
      for (let st = 0; st < 3; st++) s += box(xa + 5.4, 34, xa + 10.6, 34 + 6 - st * 2, 0.8, 1.5 + st * 1.5, { tone: "mid", crease: "none" });
      s += L(seg([xa + 5.2, 40, 2.3], [xa + 5.2, 34, 6.8]) + seg([xa + 10.8, 40, 2.3], [xa + 10.8, 34, 6.8]), { tone: "mid" });
      s += dots([[xa + 5.2, 40, 2.3], [xa + 10.8, 40, 2.3], [xa + 5.2, 34, 6.8], [xa + 10.8, 34, 6.8]], { size: 0.35, tone: "hi" });
      if (i % 2 === 0) s += sc.waterTank(xa + 8, 12, 28, 2.6, 4, 6);
      else s += sc.hvac(xa + 4, 8, 7, 4, 28);
      unit(ringRect(xa, 0, xa + 16, 40), s, 36);
    }
    for (let i = 0; i < 4; i++) sc.tree(x0 + 13.5 + i * 16, 42, 3.2);
    sc.lamp(x0 + 1.5, 42.5);
  }
  row(0, false);
  row(84, true);
  // behind them, the rest of the city
  unit(ringRect(4, -100, 60, -40), sc.tower(ringRect(4, -100, 60, -40), 88, true), 92);
  unit(ringRect(90, -96, 146, -44), sc.midrise(ringRect(90, -96, 146, -44), 48), 64);
  unit(ringRect(-70, -40, -14, 30), sc.midrise(ringRect(-70, -40, -14, 30), 36, { mat: "nyc-granite" }), 52);
  unit(ringRect(166, -40, 220, 30), sc.midrise(ringRect(166, -40, 220, 30), 30), 46);
  for (const [x, dir] of [[20, 58], [120, 50]]) { const c = sc.carSvg(x, dir); unit(c.plan, c.svg, 4); }
  render(key, "Twin brownstone rows",
    "Two identical rows of brownstones on one street. The row on the right has dark front doors and a few more lit windows than its twin.",
    sc, g + sc.painted());
}

// ================================================================ Julius Baer: a private bank with a dark clock
{
  const key = "juliusbaer";
  const flip = FLIP.has(key);
  const sc = scene({ fit: [[45, 54, 54], [45, 10, 66], [84, 4, 50]], tile: [-12, -14, 112, 92], flip, seed: 31, pad: 12 });
  const { S, L, box, prism, seg, dots, path, unit } = sc;
  const g = sc.ground([-100, -130, 220, 160], [[-100, -130, 92, 70], [110, -130, 220, 70], [-100, 90, 92, 160], [110, 90, 220, 160]], [[80, -100, 220]], [[101, -130, 160]]);
  let s = box(0, 0, 90, 58, 0, 4, { tone: "mid", className: "nyc-granite", bevel: 0.3 });           // podium
  for (let i = 0; i < 3; i++) s += box(24, 58 + i * 2.4, 66, 60.4 + i * 2.4, 0, 3 - i, { tone: "mid", className: "nyc-granite", crease: "faint" });
  const body = ringRect(6, 4, 84, 44);
  s += S(prism(body, 4, 29, 0.4), { tone: "mid", className: "nyc-granite" });
  s += sc.windowTicks([[84, 4], [84, 44], [6, 44], [6, 4]], 4, 33, 7);
  // behind the columns: tall windows and the door
  const front = [[6, 44], [84, 44]];
  s += `<path class="nyc-pane" d="${sc.cellsOn(front[0], front[1], 4, 31, 2, 6, 2, 0.34, 0.7).filter((c) => !(c.r === 0 && (c.c === 2 || c.c === 3))).map((c) => c.d).join("")}"/>`;
  s += `<path class="nyc-door" d="${path([[40, 44.05, 4], [50, 44.05, 4], [50, 44.05, 15], [40, 44.05, 15]], true)}"/>`;
  // columns, back to front
  for (let j = 0; j < 6; j++) {
    const x = 13 + j * 12.8;
    s += S(sc.cylP(x, 50, 2.9, 4, 1.2, 16), { tone: "mid", crease: "none" });
    s += S(sc.cylP(x, 50, 2.1, 5.2, 26.4, 16), { tone: "mid", crease: "none", inner: L(sc.arc(x, 50, 2.1, 7) + sc.arc(x, 50, 2.1, 29), { tone: "faint" }) });
    s += box(x - 3, 47, x + 3, 53, 31.6, 1.4, { tone: "mid", crease: "none" });
  }
  s += box(4, 44, 86, 55, 33, 5, { tone: "mid", className: "nyc-granite", bevel: 0.3, inner: L(sc.floorLines(ringRect(4, 44, 86, 55), 33, 38, 2.5), { tone: "faint" }) });
  // the gable roof and the pediment
  const ridge = 51;
  const solid = (pts, cls) => S({ fill: path(pts, true), top: path(pts, true), outline: path(pts, true), crease: "", shades: [] }, { tone: "hi", crease: "none", className: cls });
  s += solid([[4, 4, 38], [4, 55, 38], [45, 55, ridge], [45, 4, ridge]], "nyc-roof-a");
  s += solid([[86, 4, 38], [86, 55, 38], [45, 55, ridge], [45, 4, ridge]], "nyc-roof-b");
  s += solid([[4, 55, 38], [86, 55, 38], [45, 55, ridge]], "nyc-tymp");
  s += L(path([[12, 55.05, 39.4], [78, 55.05, 39.4], [45, 55.05, ridge - 2.2]], true), { tone: "mid" });
  // the clock: a dark face in the pediment, twelve hour ticks, a minute hand that steps round once every 12 s
  const C = [45, 55.1, 43.2], R = 4.1, sgn = flip ? -1 : 1;
  const on = (r, t) => [C[0] + sgn * r * Math.sin(t), C[1], C[2] + r * Math.cos(t)];
  s += `<path class="nyc-face" d="${path(Array.from({ length: 36 }, (_, i) => on(R, (i / 36) * Math.PI * 2)), true)}"/>`;
  s += `<path class="nyc-hand" d="${Array.from({ length: 12 }, (_, i) => path([on(R * 0.78, i * Math.PI / 6), on(R * 0.92, i * Math.PI / 6)])).join("")}"/>`;
  s += `<path class="nyc-hand" d="${path([C, on(R * 0.5, Math.PI * 2 * (10 / 12))])}"/>`;
  for (let i = 0; i < 12; i++) s += `<path class="nyc-hand hand${i === 2 ? " rest" : ""}" style="--delay:${i - 12}s" d="${path([C, on(R * 0.8, i * Math.PI / 6)])}"/>`;
  // flag pole on the ridge
  s += L(seg([45, 10, ridge], [45, 10, ridge + 14]), { tone: "hi" }) + dots([[45, 10, ridge], [45, 10, ridge + 14]], { size: 0.6, tone: "hi" });
  s += box(45, 10.2, 45.2, 16, ridge + 9.5, 4.2, { tone: "mid", crease: "none" });
  unit(ringRect(0, 0, 90, 66), s, 66);
  sc.lamp(20, 66); sc.lamp(70, 66);
  for (const x of [-4, 94]) sc.tree(x, 72, 3.4);
  { const c = sc.carSvg(118, 85); unit(c.plan, c.svg, 4); const d = sc.carSvg(-20, 76, "x", { cls: "nyc-cab" }); unit(d.plan, d.svg, 4); }
  unit(ringRect(-70, -110, -12, -50), sc.tower(ringRect(-70, -110, -12, -50), 104, true), 110);
  unit(ringRect(0, -110, 60, -40), sc.midrise(ringRect(0, -110, 60, -40), 52, { mat: "nyc-granite" }), 70);
  unit(ringRect(116, -60, 176, 0), sc.midrise(ringRect(116, -60, 176, 0), 44), 60);
  unit(ringRect(116, 10, 176, 66), sc.midrise(ringRect(116, 10, 176, 66), 28, { tank: false }), 34);
  unit(ringRect(-80, -30, -14, 60), sc.midrise(ringRect(-80, -30, -14, 60), 36), 50);
  render(key, "A private bank with a clock",
    "A classical bank on a podium, with six columns and a gable roof. A dark clock sits in the pediment, its minute hand stepping round.",
    sc, g + sc.painted());
}

// ================================================================ Co-op: eleven rooftop tanks piped into one
{
  const key = "coop";
  const sc = scene({ fit: [[72, 46, 46], [24, 7, 32], [100, 11, 32]], tile: [-10, -12, 132, 98], flip: FLIP.has(key), seed: 41, pad: 10 });
  const { S, L, box, prism, seg, dots, path, unit } = sc;
  const g = sc.ground([-100, -130, 240, 160], [[-100, -130, 114, -14], [-100, -2, 114, 78], [130, -130, 240, 78], [-100, 96, 114, 160], [130, 96, 240, 160]], [[87, -100, 240], [-8, -100, 240]], [[122, -130, 160]]);
  const Z = 18.8;
  const bld = ringRect(0, 0, 112, 74);
  let s = S(prism(bld, 0.8, 18, 0.4), { tone: "mid", className: "nyc-brick" });
  s += sc.windowTicks(bld, 7, Z, 5.4);
  for (const [a, b] of sc.visibleEdges(bld)) s += `<path class="nyc-door" d="${sc.cellsOn(a, b, 0.8, 7, 1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 22), 0.2, 0.42, 0.92).map((c) => c.d).join("")}"/>`;
  s += L(sc.floorLines(bld, Z - 2.4, Z, 2.4), { tone: "faint" });
  s += sc.parapet(bld, Z);
  for (let x = 24; x < 100; x += 12) s += sc.skylight(x, 67, Z, 7, 3.6);
  // pipes on the roof: two headers into the big tank, a branch from every small tank
  const TANKS = [[10, 9, 2.8, 4], [24, 7, 3.6, 6], [38, 11, 2.4, 3], [52, 7, 4, 7], [67, 11, 3.2, 5], [84, 7, 2.8, 4], [100, 11, 3.8, 6], [10, 34, 3.4, 6], [12, 58, 2.6, 3], [30, 62, 3.6, 5], [102, 36, 3, 5]];
  const BIG = [72, 46, 8.5];
  const zp = Z + 0.15;
  const HY = 22, HY2 = BIG[1];
  const branch = ([x, y, r]) => (y < HY ? [[x, y + r, zp], [x, HY, zp]] : [[x, y + (y < HY2 ? r : -r), zp], [x, HY2, zp]]);
  const headers = [[[10, HY, zp], [BIG[0], HY, zp], [BIG[0], BIG[1] - BIG[2], zp]], [[100, HY, zp], [BIG[0], HY, zp]], [[10, HY2, zp], [BIG[0] - BIG[2], HY2, zp]], [[102, HY2, zp], [BIG[0] + BIG[2], HY2, zp]]];
  const pipeD = [...TANKS.map(branch), ...headers].map((pts) => path(pts)).join("");
  s += L(pipeD, { tone: "mid" });
  s += L([...TANKS.map(branch), ...headers].map((pts) => path(pts)).join(""), { tone: "hi", flow: true });
  const tees = TANKS.map(branch).flatMap((p) => p).concat([[10, HY, zp], [100, HY, zp], [10, HY2, zp], [102, HY2, zp], [BIG[0], HY, zp]]);
  s += dots(tees, { size: 0.55, tone: "hi" });
  // tanks stand on this roof, so they paint inside its unit, back to front
  const depth = ([x, y]) => x + y;
  for (const t of [...TANKS.map((q) => ({ q, big: false })), { q: BIG, big: true }].sort((a, b) => depth(a.q) - depth(b.q))) {
    const [x, y, r, leg] = t.q;
    if (!t.big) { s += dots([[x, y, zp]], { size: 0.55, tone: "hi" }) + sc.waterTank(x, y, Z, r, leg, r * 2.1); continue; }
    s += sc.waterTank(x, y, Z, r, 8, 14, { cls: "nyc-model", cone: 0.42 });
    s += L(sc.arc(x, y, r, Z + 8 + 3.5) + sc.arc(x, y, r, Z + 8 + 10), { tone: "lo", className: "nyc-model-trim" });
  }
  unit(bld, s, Z + 40);
  for (const x of [14, 44, 74, 104]) sc.tree(x, 84, 3);
  sc.lamp(118, 84);
  { const c = sc.carSvg(40, 90); unit(c.plan, c.svg, 4); const d = sc.carSvg(126, 30, "y", { cls: "nyc-cab" }); unit(d.plan, d.svg, 4); }
  unit(ringRect(0, -100, 56, -30), sc.tower(ringRect(0, -100, 56, -30), 92), 96);
  unit(ringRect(66, -100, 114, -30), sc.midrise(ringRect(66, -100, 114, -30), 44, { mat: "nyc-granite" }), 60);
  unit(ringRect(136, -10, 190, 74), sc.midrise(ringRect(136, -10, 190, 74), 32), 48);
  unit(ringRect(-80, -10, -20, 90), sc.midrise(ringRect(-80, -10, -20, 90), 26, { tank: false }), 34);
  render(key, "Eleven tanks into one",
    "A warehouse roof with eleven mismatched water tanks. Pipes run across the roof from every one of them into a single large dark tank.",
    sc, g + sc.painted());
}

// ================================================================ TD Bank: toll plaza, one dark car in the inspection bay
{
  const key = "tdbank";
  const sc = scene({ fit: [[65, 30, 22]], tile: [30, -24, 172, 98], flip: FLIP.has(key), seed: 51, pad: 8 });
  const { S, L, box, prism, seg, dots, path, unit, mark } = sc;
  const LANE = (i) => [i * 12, i * 12 + 8];
  // road: five lanes along x; the plaza between x 44 and 88; the inspection bay in front, past the plaza
  let g = sc.ground(null, [[-140, -60, 300, -12], [-140, 82, 96, 140], [166, 82, 300, 140]]);
  let paint = "";
  for (let i = 0; i < 4; i++) { const y = i * 12 + 10; for (let x = -140; x < 296; x += 10) if (x + 5 < 44 || x > 90) paint += sc.markT([x, y, 0.02], [x + 5, y, 0.02], 0.6); }
  for (const y of [-4, 60]) paint += sc.markT([sc.T[0] + 0.5, y, 0.02], [sc.T[2] - 0.5, y, 0.02], 0.5);
  for (let x = 100; x < 164; x += 5) paint += sc.markT([x, 66, 0.02], [x + 6, 78, 0.02], 1.1);   // bay hatching
  g += `<path class="nyc-paint" d="${paint}"/>` + L(sc.path([[96, 64, 0.03], [166, 64, 0.03], [166, 80, 0.03], [96, 80, 0.03]], true), { tone: "lo" });
  // islands with booths and canopy columns, interleaved with the lanes' traffic (back lane first)
  const island = (y0, y1, booth) => {
    let s = box(44, y0, 90, y1, 0, 0.9, { tone: "mid", crease: "none" });
    for (const x of [50, 82]) s += box(x - 0.8, (y0 + y1) / 2 - 0.8, x + 0.8, (y0 + y1) / 2 + 0.8, 0.9, 16, { tone: "mid", crease: "none" });
    if (booth) {
      const p = ringRect(60, y0 + 0.4, 70, y1 - 0.4);
      s += S(prism(p, 0.9, 7.4, 0.2), { tone: "mid", inner: `<path class="nyc-pane" d="${sc.visibleEdges(p).map(([a, b]) => sc.cellsOn(a, b, 0.9, 8.3, 1, Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4)), 2.4, 0.7, 0.85).map((c) => c.d).join("")).join("")}"/>` });
      s += box(59, y0, 71, y1, 8.3, 0.8, { tone: "mid", crease: "none" });
      s += dots([[65, y1, 6]], { size: 0.6, tone: "hi" });
    }
    return s;
  };
  const traffic = (i) => {
    const [y0, y1] = LANE(i), y = (y0 + y1) / 2, sp = 44, off = (i * 17) % sp;
    const cars = [];
    for (let x = sc.T[0] + 5 + off; x + sp < sc.T[2] - 4; x += sp) cars.push(sc.carSvg(x, y, "x", { cls: (i + Math.round(x)) % 3 === 0 ? "nyc-cab" : undefined }).svg);
    return sc.stream(cars, [sp, 0, 0], 3.2 + (i % 3) * 0.5);
  };
  let plaza = island(-4, 0, false);
  for (let i = 0; i < 5; i++) { plaza += traffic(i); if (i < 4) plaza += island(i * 12 + 8, i * 12 + 12, true); }
  plaza += island(56, 60, false);
  // canopy over the booths
  plaza += box(46, -6, 86, 62, 16.9, 2.6, { tone: "hi", bevel: 0.4, inner: L(sc.floorLines(ringRect(46, -6, 86, 62), 16.9, 19.5, 1.3), { tone: "faint" }) });
  plaza += L(sc.path([[48, -4, 19.5], [84, -4, 19.5], [84, 60, 19.5], [48, 60, 19.5]], true), { tone: "faint" });
  unit(ringRect(sc.T[0], -6, sc.T[2], 62), plaza, 20);
  // the inspection bay: a shelter with a warning light, cones, and the dark car
  {
    let s = "";
    for (let x = 98; x <= 110; x += 4) s += S(sc.cylP(x, 62.5, 0.9, 0.1, 2.4, 10), { tone: "mid", crease: "none" });
    const car = sc.carSvg(124, 72, "x", { cls: "nyc-model", len: 8.4, w: 3.8 });
    s += car.svg;
    s += box(148, 67, 160, 77, 0.8, 9, { tone: "mid", bevel: 0.3, inner: `<path class="nyc-pane" d="${sc.cellsOn([148, 77], [160, 77], 0.8, 9.8, 1, 3, 2.6, 0.7, 0.8).map((c) => c.d).join("")}"/>` });
    s += box(147, 66, 161, 78, 9.8, 0.8, { tone: "mid", crease: "none" });
    s += `<g class="blink" style="--t:1.4s">${dots([[154, 72, 11.6]], { size: 1.2, tone: "hi" })}</g>` + L(seg([154, 72, 10.6], [154, 72, 11.6]), { tone: "hi" });
    unit(ringRect(96, 62.5, 166, 80), s, 13);
  }
  for (let x = -130; x < 296; x += 26) sc.tree(x, -18, 3.2);
  for (const x of [-100, -60, -20, 20, 60, 180, 220]) sc.tree(x, 90, 3.2);
  sc.lamp(30, 84); sc.lamp(176, 84);
  unit(ringRect(-60, -120, 10, -70), sc.midrise(ringRect(-60, -120, 10, -70), 34), 50);
  unit(ringRect(110, -120, 170, -70), sc.tower(ringRect(110, -120, 170, -70), 70, true), 74);
  render(key, "A toll plaza with an inspection bay",
    "Five lanes of traffic stream through a toll plaza under a canopy. Past the booths, one dark car has been pulled into an inspection bay beside a shelter with a blinking light.",
    sc, g + sc.painted());
}

// ================================================================ Columbia: the domed library, its steps, a lawn of students
{
  const key = "columbia";
  const sc = scene({ fit: [[50, 34, 66]], tile: [-18, -14, 118, 154], flip: FLIP.has(key), seed: 61, pad: 6 });
  const { S, L, box, prism, seg, dots, path, unit } = sc;
  const g = sc.ground([-120, -130, 240, 200], [[-120, -130, 116, -16], [-120, -2, 116, 160], [132, -130, 240, 160]], [[-9, -120, 240]], [[124, -130, 200]]);
  let lawn = "";
  for (const [x0, x1] of [[-6, 44], [56, 106]]) lawn += box(x0, 98, x1, 150, 0.8, 0.5, { tone: "lo", crease: "none", className: "nyc-grass" });
  lawn += L(sc.path([[-4, 100, 1.3], [42, 100, 1.3], [42, 148, 1.3], [-4, 148, 1.3]], true) + sc.path([[58, 100, 1.3], [104, 100, 1.3], [104, 148, 1.3], [58, 148, 1.3]], true), { tone: "faint" });
  // the library on its plinth
  let s = box(-2, -2, 102, 72, 0.8, 5, { tone: "mid", className: "nyc-granite", bevel: 0.3 });
  for (let i = 0; i < 8; i++) s += box(18, 72 + i * 2.6, 82, 74.6 + i * 2.6, 0.8, 5 - (i + 1) * 0.62, { tone: "mid", className: "nyc-granite", crease: "faint" });
  const body = ringRect(12, 10, 88, 58);
  s += S(prism(body, 5.8, 24, 0.4), { tone: "mid", className: "nyc-granite" });
  s += sc.windowTicks(body, 5.8, 29.8, 8);
  s += L(sc.floorLines(body, 26, 29.8, 1.9), { tone: "faint" });
  s += `<path class="nyc-door" d="${path([[44, 58.05, 5.8], [56, 58.05, 5.8], [56, 58.05, 17], [44, 58.05, 17]], true)}"/>`;
  for (let j = 0; j < 8; j++) {
    const x = 29 + j * 6;
    s += S(sc.cylP(x, 63, 1.5, 5.8, 20, 14), { tone: "mid", crease: "none" });
    s += box(x - 2, 61, x + 2, 65, 25.8, 1, { tone: "mid", crease: "none" });
  }
  s += box(25, 58, 75, 67, 26.8, 4, { tone: "mid", className: "nyc-granite", bevel: 0.3 });
  s += box(25, 10, 75, 58, 29.8, 4, { tone: "mid", className: "nyc-granite", crease: "faint" });
  s += sc.parapet(body, 29.8);
  // drum and the dark dome (stacked rings), a lantern on top
  const D = [50, 34], R = 17, zd = 33.8;
  s += S(prism(k.circleRing(D[0], D[1], R + 1.5, 16), zd, 2, 0), { tone: "mid", className: "nyc-granite" });
  const drum = k.circleRing(D[0], D[1], R, 16);
  s += S(prism(drum, zd + 2, 7, 0), { tone: "mid", className: "nyc-granite", inner: L(sc.mullions(drum, zd + 2, zd + 9, 3.4), { tone: "faint" }) });
  let z = zd + 9;
  const N = 16;
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * Math.PI / 2, a1 = ((i + 1) / N) * Math.PI / 2;
    const r = R * Math.cos((a0 + a1) / 2) * 0.98, h = R * (Math.sin(a1) - Math.sin(a0)) * 0.86;
    s += S(sc.cylP(D[0], D[1], r, z, h, 28), { tone: "hi", className: "nyc-model" });
    z += h;
  }
  s += S(sc.cylP(D[0], D[1], 2.6, z, 4, 14), { tone: "hi", className: "nyc-model" });
  s += L(seg([D[0], D[1], z + 4], [D[0], D[1], z + 9]), { tone: "hi" }) + dots([[D[0], D[1], z + 9]], { size: 0.8, tone: "hi" }) + dots([[D[0], D[1], z + 4]], { size: 0.5, tone: "hi" });
  unit(ringRect(-2, -2, 102, 93), s, z + 10);
  // students: small figures on the steps and lawns, gathering toward the library; a few climbing the steps
  const fig = (x, y, z0) => S(sc.cylP(x, y, 0.75, z0, 2.6, 8), { tone: "mid", crease: "none" }) + dots([[x, y, z0 + 3.3]], { size: 0.7, tone: "hi" });
  const spots = [];
  for (let i = 0; i < 46; i++) {
    const side = i % 2 ? 1 : 0, x = side ? sc.range(60, 102) : sc.range(-2, 40), y = sc.range(102, 146);
    spots.push([x, y, 1.3]);
  }
  for (let i = 0; i < 9; i++) spots.push([sc.range(20, 80), 98 - sc.range(0, 4), 0.8]);
  for (const [x, y, z0] of spots) unit(ringRect(x - 0.8, y - 0.8, x + 0.8, y + 0.8), fig(x, y, z0), z0 + 4);
  const climb = sc.vec([0, -18, 3.9]);
  for (const [x, d] of [[38, 0], [47, 1.6], [62, 3.2]]) {
    unit(ringRect(x - 0.8, 92.4, x + 0.8, 94), `<g class="once" style="--dx:${climb[0].toFixed(2)}px;--dy:${climb[1].toFixed(2)}px;--t:6s;--delay:${d}s">${fig(x, 93.2, 0.8)}</g>`, 6);
  }
  unit(ringRect(-6, 98, 106, 150), lawn, 2);
  for (const y of [104, 120, 136]) { sc.tree(50, y, 3.4); }
  for (const x of [-12, 112]) for (const y of [100, 124, 148]) sc.tree(x, y, 3.4);
  // flanking halls and the campus behind
  unit(ringRect(-90, 0, -24, 70), sc.midrise(ringRect(-90, 0, -24, 70), 30, { mat: "nyc-brick", tank: false, floor: 6 }), 40);
  unit(ringRect(140, 0, 206, 70), sc.midrise(ringRect(140, 0, 206, 70), 30, { mat: "nyc-brick", tank: false, floor: 6 }), 40);
  unit(ringRect(-40, -110, 30, -40), sc.midrise(ringRect(-40, -110, 30, -40), 40, { mat: "nyc-granite", tank: false }), 50);
  unit(ringRect(60, -110, 130, -40), sc.midrise(ringRect(60, -110, 130, -40), 40, { mat: "nyc-granite", tank: false }), 50);
  render(key, "A domed library and its lawn",
    "A domed library on a granite plinth, with a wide flight of steps and a portico. Small figures gather on the lawns and climb the steps. The dome is dark.",
    sc, g + sc.painted());
}

// ================================================================ PROJECTS (homepage thumbnails, same language)
// Benefits RAG copilot: a library with its roof cut away. Shelves of plan documents, reading tables,
// a cart fetching from the stacks, and a dark card catalog for exact code lookups (one drawer slides out).
// big = the case-study figure: a wider frame, the parts for every step, and numbered markers.
function library(big) {
  const key = big ? "case-benefits-copilot" : "proj-benefits-copilot";
  const sc = big ? scene({ fit: [[0, 0, 28], [100, 0, 28]], tile: [-10, -14, 116, 92], flip: false, seed: 71, pad: 26, w: 960, h: 540 })
    : scene({ fit: [[0, 0, 28], [100, 0, 28]], tile: [-10, -14, 116, 92], flip: false, seed: 71, pad: 8 });
  const { S, L, box, seg, dots, path, unit } = sc;
  const ZF = 2, HW = 26;
  let g = sc.ground([-120, -140, 240, 180], [[-120, -140, 108, -12], [-120, -2, 108, 72], [124, -140, 240, 72], [-120, 92, 108, 180], [124, 92, 240, 180]], [[82, -120, 240], [-7, -120, 240]], [[116, -140, 180]]);
  let tiles = "";
  for (let x = 8; x < 100; x += 8) tiles += seg([x, 0, ZF], [x, 64, ZF]);
  for (let y = 8; y < 64; y += 8) tiles += seg([0, y, ZF], [100, y, ZF]);
  g += box(0, 0, 100, 64, 0.8, 1.2, { tone: "mid", className: "nyc-granite", crease: "none", inner: L(tiles, { tone: "faint" }) });
  // the two far walls at full height, tall windows on their inner faces
  unit(ringRect(0, 0, 100, 2.4), box(0, 0, 100, 2.4, ZF, HW, { tone: "mid", className: "nyc-brick" }) +
    `<path class="nyc-pane" d="${sc.cellsOn([2.4, 2.4], [100, 2.4], ZF, ZF + HW, 2, 9, 3, 0.42, 0.72).map((c) => c.d).join("")}"/>`, ZF + HW);
  unit(ringRect(0, 2.4, 2.4, 64), box(0, 2.4, 2.4, 64, ZF, HW, { tone: "mid", className: "nyc-brick" }) +
    `<path class="nyc-pane" d="${sc.cellsOn([2.4, 64], [2.4, 2.4], ZF, ZF + HW, 2, 6, 3, 0.42, 0.72).map((c) => c.d).join("")}"/>`, ZF + HW);
  // the near walls, cut low so we can see in
  for (const [x0, y0, x1, y1] of [[2.4, 61.6, 44, 64], [56, 61.6, 97.6, 64], [97.6, 2.4, 100, 64]]) unit(ringRect(x0, y0, x1, y1), box(x0, y0, x1, y1, ZF, 5, { tone: "mid", className: "nyc-brick nyc-cut" }), ZF + 5);
  // the stacks: shelf boards and book spines
  for (let i = 0; i < 4; i++) {
    const y0 = 10 + i * 10, poly = ringRect(8, y0, 54, y0 + 3.2);
    let sh = box(8, y0, 54, y0 + 3.2, ZF, 15, { tone: "mid", bevel: 0.2, inner: L(sc.floorLines(poly, ZF, ZF + 15, 3.7), { tone: "mid" }) + L(sc.mullions(poly, ZF, ZF + 15, 1.15), { tone: "faint" }) });
    if (big) for (const x of [23, 38]) sh += box(x, y0 - 0.3, x + 1.2, y0 + 3.5, ZF, 15.6, { tone: "mid", crease: "none" });   // one section per plan
    unit(poly, sh, ZF + 16);
  }
  // the card catalog (dark), one drawer sliding out and back
  {
    const poly = ringRect(64, 8, 82, 13);
    let s = box(64, 8, 82, 13, ZF, 10, { tone: "hi", className: "nyc-model", inner: L(sc.floorLines(poly, ZF, ZF + 10, 2.5) + sc.mullions(poly, ZF, ZF + 10, 3), { tone: "lo", className: "nyc-model-trim" }) });
    const v = sc.vec([0, 4.5, 0]);
    s += `<g class="mv" style="--dx:${v[0].toFixed(2)}px;--dy:${v[1].toFixed(2)}px;--t:5s">${box(70.4, 11, 72.6, 14, ZF + 5.2, 2, { tone: "hi", className: "nyc-model" })}</g>`;
    unit(ringRect(64, 8, 82, 19), s, ZF + 10);
  }
  // reading tables with lamps and readers
  const reader = (x, y) => S(sc.cylP(x, y, 0.9, ZF, 4.2, 10), { tone: "mid", crease: "none" }) + dots([[x, y, ZF + 5]], { size: 0.85, tone: "hi" });
  for (let j = 0; j < 3; j++) {
    const y0 = 24 + j * 11;
    let s = "";
    for (const [x, y] of [[65, y0 + 0.5], [85, y0 + 0.5], [65, y0 + 4.5], [85, y0 + 4.5]]) s += box(x, y, x + 1, y + 1, ZF, 3, { tone: "mid", crease: "none" });
    s += box(64, y0, 87, y0 + 6, ZF + 3, 0.8, { tone: "mid", crease: "none" });
    s += L(seg([70, y0 + 3, ZF + 3.8], [70, y0 + 3, ZF + 6]) + seg([81, y0 + 3, ZF + 3.8], [81, y0 + 3, ZF + 6]), { tone: "mid" }) + dots([[70, y0 + 3, ZF + 6], [81, y0 + 3, ZF + 6]], { size: 0.7, tone: "hi" }) + dots([[70, y0 + 3, ZF + 3.8], [81, y0 + 3, ZF + 3.8]], { size: 0.4, tone: "hi" });
    s += reader(72, y0 + 8) + reader(80, y0 + 8);
    unit(ringRect(64, y0, 87, y0 + 9), s, ZF + 8);
  }
  // a cart fetching from the stacks
  {
    const v = sc.vec([34, 0, 0]);
    const cart = box(12, 47, 18, 50, ZF + 0.8, 3, { tone: "mid", crease: "none", inner: L(sc.floorLines(ringRect(12, 47, 18, 50), ZF + 0.8, ZF + 3.8, 1.5), { tone: "faint" }) }) + dots([[12.5, 50, ZF + 0.4], [17.5, 50, ZF + 0.4]], { size: 0.5, tone: "hi" });
    unit(ringRect(12, 47, 52, 50), `<g class="mv" style="--dx:${v[0].toFixed(2)}px;--dy:${v[1].toFixed(2)}px;--t:7s;--delay:1s">${cart}</g>`, ZF + 4);
  }
  // reference desk by the door, a librarian behind it
  let desk = reader(33, 53.8) + box(24, 55, 42, 57.6, ZF, 3.8, { tone: "mid", bevel: 0.2 });
  if (big) for (const x of [26, 31.5, 37]) desk += box(x, 55.4, x + 4, 57.2, ZF + 3.8, 0.9, { tone: "mid", crease: "none" }) + box(x + 0.6, 55.8, x + 3.4, 56.8, ZF + 4.7, 0.4, { tone: "lo", crease: "none" });
  unit(ringRect(24, 53, 42, 58), desk, ZF + 6);
  if (big) {                                                                                    // the answer cubbies by the wall
    const p = ringRect(2.4, 42, 7, 58);
    unit(p, box(2.4, 42, 7, 58, ZF, 12, { tone: "mid", bevel: 0.2, inner: L(sc.floorLines(p, ZF, ZF + 12, 3) + sc.mullions(p, ZF, ZF + 12, 2.7), { tone: "mid" }) }), ZF + 12);
  }
  for (let i = 0; i < 2; i++) unit(ringRect(44, 64 + i * 2.4, 56, 66.4 + i * 2.4), box(44, 64 + i * 2.4, 56, 66.4 + i * 2.4, 0.8, 1.2 - i * 0.5, { tone: "mid", className: "nyc-granite", crease: "none" }), 2);
  for (const x of [12, 30, 70, 90]) sc.tree(x, 76, 3);
  sc.lamp(104, 76); sc.lamp(-6, 76);
  { const c = sc.carSvg(60, 86); unit(c.plan, c.svg, 4); const d = sc.carSvg(116, 30, "y", { cls: "nyc-cab" }); unit(d.plan, d.svg, 4); }
  unit(ringRect(0, -110, 56, -40), sc.tower(ringRect(0, -110, 56, -40), 92, true), 96);
  unit(ringRect(66, -100, 108, -40), sc.midrise(ringRect(66, -100, 108, -40), 46), 62);
  unit(ringRect(126, -10, 184, 66), sc.midrise(ringRect(126, -10, 184, 66), 34, { mat: "nyc-granite" }), 50);
  unit(ringRect(-80, -10, -20, 66), sc.midrise(ringRect(-80, -10, -20, 66), 30), 46);
  const marks = big ? [sc.badge(1, [33, 56.2, ZF + 4.8], [-46, -78]), sc.badge(2, [73, 10.5, ZF + 10], [44, -64]), sc.badge(3, [30.5, 10, ZF + 15.6], [-34, -84]),
    sc.badge(4, [86.5, 37, ZF + 3.8], [70, 34]), sc.badge(5, [4.7, 50, ZF + 12], [-64, -46])].join("") : "";
  render(key, "A library with its roof cut away",
    "A library seen from above with its roof removed: rows of shelves, reading tables with lamps, a cart fetching from the stacks, and a dark card catalog with one drawer sliding out.",
    sc, g + sc.painted(), marks);
}
library(false); library(true);

// Gated support agent: a canal. Small boats pass freely in the open channel; the loaded barge waits in the lock
// until the keeper opens the dark gate. A staff gauge on the lock wall marks the limit.
function canal(big) {
  const key = big ? "case-gated-agent" : "proj-gated-agent";
  const sc = big ? scene({ fit: [[118, 24, 14]], tile: [-74, -14, 152, 68], flip: false, seed: 81, pad: 22, w: 960, h: 540 })
    : scene({ fit: [[118, 24, 14]], tile: [-6, -14, 146, 68], flip: false, seed: 81, pad: 8 });
  const X0 = big ? -14 : sc.T[0];                                         // where the island starts (big: the fork is in view)
  const { S, L, box, prism, seg, dots, path, unit, mark } = sc;
  const [T0, , T2] = sc.T;
  let g = sc.slabT([-160, -2, 300, 56], -3, "nyc-waterblk");
  let sw = "";
  for (let i = 0; i < 260; i++) { const x = sc.range(-150, 280), y = sc.rnd() < 0.45 ? sc.range(1, 16) : sc.range(31, 53); sw += sc.markT([x, y, -3], [x + sc.range(1.5, 4), y + sc.range(-0.4, 0.4), -3], sc.range(0.4, 0.8)); }
  g += `<path class="nyc-swell" d="${sw}"/>`;
  g += sc.slabT([-160, -160, 300, 0], 0.8, "nyc-quay") + sc.slabT([-160, 54, 300, 180], 0.8, "nyc-quay");
  g += dots([-120, -90, -60, -30, 0, 30, 60, 90, 120, 150, 180, 210].filter((x) => x > T0 + 1 && x < T2 - 1).map((x) => [x, -0.8, 0.8]), { size: 0.8, tone: "mid" });
  // the open channel: small boats stream through on their own
  {
    const boat = (x) => S(prism([[x, 7], [x + 7, 7], [x + 10, 9.2], [x + 7, 11.4], [x, 11.4]], -3, 2.4, 0.2), { tone: "mid" }) + box(x + 1, 7.8, x + 4.4, 10.6, -0.6, 2, { tone: "mid", crease: "none", inner: `<path class="nyc-pane" d="${sc.cellsOn([x + 4.4, 10.6], [x + 4.4, 7.8], -0.6, 1.4, 1, 2, 0.5, 0.5, 0.7).map((c) => c.d).join("")}"/>` });
    const items = []; for (let x = T0 + 2; x + 50 < T2; x += 40) items.push(boat(x));
    unit(ringRect(T0, 6, T2, 12), sc.stream(items, [40, 0, 0], 4.2), 2);
  }
  // the lock island: keeper's house, the gate control with its light, the staff gauge, bollards and lamps
  {
    const isle = big ? [[X0, 18], [T2, 18], [T2, 30], [X0, 30], [X0 - 8, 24]] : ringRect(X0, 18, T2, 30);
    let s = S(prism(isle, -7, 7.8), { tone: "mid", crease: "none", className: "nyc-quay" });
    s += dots([-100, -70, -40, -10, 20, 50, 80, 140, 170, 200].filter((x) => x > X0 + 2 && x < T2 - 1).flatMap((x) => [[x, 18.8, 0.8], [x, 29.2, 0.8]]), { size: 0.8, tone: "mid" });
    if (big) {                                                                                  // a beacon on the island tip, a fence round the gate control
      s += L(seg([X0 - 3, 24, 0.8], [X0 - 3, 24, 8]), { tone: "hi" }) + dots([[X0 - 3, 24, 0.8]], { size: 0.5, tone: "hi" }) + `<g class="blink" style="--t:2.2s">${dots([[X0 - 3, 24, 8]], { size: 1.2, tone: "hi" })}</g>`;
      const posts = [[101.5, 22.4], [109.4, 22.4], [109.4, 29], [101.5, 29]];
      let f = posts.map(([x, y]) => seg([x, y, 0.8], [x, y, 3.6])).join("");
      for (let i = 0; i < 3; i++) { const [p0, p1] = [posts[i], posts[i + 1]]; f += seg([...p0, 3.6], [...p1, 3.6]) + seg([...p0, 2.2], [...p1, 2.2]); }
      s += L(f, { tone: "mid" }) + dots(posts.map(([x, y]) => [x, y, 0.8]), { size: 0.4, tone: "hi" });
    }
    // staff gauge on the chamber wall: ticks every unit, a long dark limit mark
    let ticks = "";
    for (let z = -2.6; z < 8; z += 0.8) { const w = Math.round((z + 2.6) / 0.8) % 5 === 0 ? 1.8 : 1.1; ticks += path([[86.2, 30.75, z], [86.2 + w, 30.75, z], [86.2 + w, 30.75, z + 0.22], [86.2, 30.75, z + 0.22]], true); }
    s += box(86, 30, 89, 30.7, -3, 11, { tone: "mid", crease: "none" }) + `<path class="nyc-on" d="${ticks}${path([[86, 30.76, 5.2], [89, 30.76, 5.2], [89, 30.76, 5.7], [86, 30.76, 5.7]], true)}"/>`;
    s += L(seg([60, 24, 0.8], [60, 24, 9.8]), { tone: "mid" }) + dots([[60, 24, 0.8]], { size: 0.45, tone: "hi" }) + dots([[60, 24, 9.8]], { size: 0.85, tone: "hi" });
    s += box(104, 25, 106.6, 27.6, 0.8, 3.6, { tone: "mid", bevel: 0.2 }) + `<g class="blink" style="--t:1.6s">${dots([[105.3, 26.3, 5.6]], { size: 1.1, tone: "hi" })}</g>` + L(seg([105.3, 26.3, 4.4], [105.3, 26.3, 5.6]), { tone: "hi" });
    const house = ringRect(112, 20, 124, 27.6);
    s += box(112, 20, 124, 27.6, 0.8, 9, { tone: "mid", className: "nyc-brick", inner: `<path class="nyc-pane" d="${sc.cellsOn([112, 27.6], [124, 27.6], 0.8, 9.8, 1, 3, 2.4, 0.5, 0.7).map((c) => c.d).join("")}${sc.cellsOn([124, 27.6], [124, 20], 0.8, 9.8, 1, 2, 2.4, 0.5, 0.7).map((c) => c.d).join("")}"/>` });
    s += box(111, 19.2, 125, 28.4, 9.8, 1, { tone: "mid", crease: "none" }) + sc.parapet(house, 10.8);
    s += box(113, 28.6, 128, 30, 0.8, 1.6, { tone: "hi", className: "nyc-model" });                  // the gate's balance beam
    s += L(seg([140, 24, 0.8], [140, 24, 9.8]), { tone: "mid" }) + dots([[140, 24, 0.8]], { size: 0.45, tone: "hi" }) + dots([[140, 24, 9.8]], { size: 0.85, tone: "hi" });
    unit(ringRect(big ? X0 - 8 : X0, 18, T2, 30), s, 12);
  }
  // the lock chamber: open upstream gate leaves folded back, the barge waiting, the dark gate shut
  unit(ringRect(30, 30, 40, 31.2), box(30, 30, 40, 31.2, -3, 4, { tone: "mid", crease: "none" }), 2);
  {
    let s = S(prism([[46, 34], [86, 34], [94, 38.8], [86, 43.6], [46, 43.6]], -3, 3.8, 0.3), { tone: "mid" });
    s += box(47, 35.2, 55, 42.4, 0.8, 5, { tone: "mid", bevel: 0.2, inner: `<path class="nyc-pane" d="${sc.cellsOn([55, 42.4], [55, 35.2], 0.8, 5.8, 1, 2, 1.6, 0.5, 0.6).map((c) => c.d).join("")}"/>` });
    const crates = [];
    for (let c = 0; c < 5; c++) for (let r = 0; r < 2; r++) crates.push([58 + c * 6.4, 35.4 + r * 4, r === 0 && c % 2 === 0 ? 2 : 1]);
    for (const [x, y, n] of crates) for (let l = 0; l < n; l++) s += box(x, y, x + 5.6, y + 3.6, 0.8 + l * 3, 3, { tone: "mid", crease: "faint" });
    unit(ringRect(46, 34, 92, 43.6), s, 8);
  }
  unit(ringRect(30, 52.8, 40, 54), box(30, 52.8, 40, 54, -3, 4, { tone: "mid", crease: "none" }), 2);
  unit(ringRect(110, 30, 113, 54), box(110, 30, 113, 54, -3, 4.4, { tone: "hi", className: "nyc-model", inner: L(sc.floorLines(ringRect(110, 30, 113, 54), -3, 1.4, 1.5), { tone: "lo", className: "nyc-model-trim" }) }), 2);
  unit(ringRect(113, 54, 128, 55.4), box(113, 54, 128, 55.4, 0.8, 1.6, { tone: "hi", className: "nyc-model" }), 3);
  for (const x of [-60, -20, 20, 60, 100, 160, 200]) sc.tree(x, -8, 3);
  for (const x of [0, 50, 150, 190]) sc.tree(x, 62, 3);
  sc.lamp(80, 60); sc.lamp(130, 60);
  unit(ringRect(-40, -110, 20, -40), sc.tower(ringRect(-40, -110, 20, -40), 90), 94);
  unit(ringRect(40, -100, 100, -30), sc.midrise(ringRect(40, -100, 100, -30), 44, { mat: "nyc-granite" }), 60);
  unit(ringRect(120, -90, 176, -24), sc.midrise(ringRect(120, -90, 176, -24), 36), 52);
  let marks = "";
  if (big) {                                                                                    // the pilot boat at the fork
    const tug = S(prism([[-56, 21.6], [-48, 21.6], [-45, 24], [-48, 26.4], [-56, 26.4]], -3, 2.6, 0.2), { tone: "mid" }) +
      box(-54.6, 22.4, -50.6, 25.6, -0.4, 3.2, { tone: "mid", crease: "none", inner: `<path class="nyc-pane" d="${sc.cellsOn([-50.6, 25.6], [-50.6, 22.4], -0.4, 2.8, 1, 2, 0.6, 0.5, 0.7).map((c) => c.d).join("")}"/>` }) +
      S(sc.cylP(-53.6, 24, 0.8, 2.8, 2.6, 10), { tone: "mid", crease: "none" });
    unit(ringRect(-56, 21.6, -45, 26.4), tug, 6);
    marks = [sc.badge(1, [-52.6, 24, 6], [-40, -70]), sc.badge(2, [8, 9.2, -0.6], [-26, -96]), sc.badge(3, [111.5, 44, 1.4], [56, 54]), sc.badge(4, [87.5, 30.7, 8], [-8, -96])].join("");
  }
  render(key, "A canal lock with a keeper",
    "A canal with two channels. Small boats pass freely through the open one; in the lock, a loaded barge waits at a dark gate beside the keeper's house, and a staff gauge on the wall marks the limit.",
    sc, g + sc.painted(), marks);
}
canal(false); canal(true);

// LLM insights engine: a container yard (no water: the tile is all yard). A mixed, unsorted pile on the left; a gantry crane moving them;
// sorted rows on the right whose stack heights over time form a 3D bar chart. The dark row is the emerging topic.
function yard(big) {
  const key = big ? "case-insights-engine" : "proj-insights-engine";
  const sc = big ? scene({ fit: [[58, 35, 38]], tile: [-40, -12, 198, 92], flip: false, seed: 91, pad: 22, w: 960, h: 540 })
    : scene({ fit: [[58, 35, 34]], tile: [-6, -12, 140, 92], flip: false, seed: 91, pad: 8 });
  const { S, L, box, prism, seg, dots, path, unit, mark } = sc;
  const [T0, , T2] = sc.T;
  let g = sc.slabT([-160, -160, 300, 240], 0.8, "nyc-walk");
  let paint = "";
  for (const y of [-3, 73]) paint += sc.markT([T0 + 0.5, y - 0.6, 0.82], [T2 - 0.5, y - 0.6, 0.82], 0.35) + sc.markT([T0 + 0.5, y + 0.6, 0.82], [T2 - 0.5, y + 0.6, 0.82], 0.35);   // crane rails
  for (let x = T0 + 2; x < T2 - 5; x += 9) paint += sc.markT([x, 79, 0.82], [x + 4, 79, 0.82], 0.6);
  g += `<path class="nyc-paint" d="${paint}"/>`;
  const can = (x, y, z, dark, along = "y") => {
    const [x1, y1] = along === "y" ? [x + 4.4, y + 10] : [x + 10, y + 4.4];
    const p = ringRect(x, y, x1, y1);
    return box(x, y, x1, y1, z, 4, { tone: "mid", bevel: 0.15, className: dark ? "nyc-model" : undefined, inner: L(sc.mullions(p, z, z + 4, 1.5), dark ? { tone: "lo", className: "nyc-model-trim" } : { tone: "faint" }) });
  };
  // the raw pile: uneven, unsorted
  {
    const stacks = [];
    for (let c = 0; c < 7; c++) for (let r = 0; r < 5; r++) {
      const n = [0, 1, 1, 2, 2, 3][Math.floor(sc.rnd() * 6)];
      const jx = sc.range(-0.5, 0.5), jy = sc.range(-1, 1);
      for (let l = 0; l < n; l++) stacks.push([4 + c * 5.4 + jx, 6 + r * 12 + jy, l]);
    }
    stacks.sort((a, b) => a[2] - b[2] || (a[0] + a[1]) - (b[0] + b[1]));
    unit(ringRect(3, 4, 43, 66), stacks.map(([x, y, l]) => can(x, y, 0.8 + l * 4, false)).join(""), 14);
  }
  // sorted rows: columns are topics, slots along y are months; heights are counts. Topic 4 is emerging.
  {
    const HTS = [[3, 3, 2, 2, 2], [2, 2, 2, 2, 2], [1, 1, 2, 2, 3], [2, 2, 1, 1, 1], [0, 1, 1, 2, 4], [1, 1, 1, 1, 1]];
    const parts = [];
    for (let j = 0; j < 6; j++) for (let i = 0; i < 5; i++) for (let l = 0; l < HTS[j][i]; l++) parts.push([76 + j * 9.4, 6 + i * 12, l, j === 4]);
    parts.sort((a, b) => a[2] - b[2] || (a[0] + a[1]) - (b[0] + b[1]));
    unit(ringRect(75, 4, 130, 66), parts.map(([x, y, l, d]) => can(x, y, 0.8 + l * 4, d)).join(""), 18);
  }
  // the gantry crane: back legs paint behind the stacks, the rest in front; all of it travels together
  const cx = 58, ty = 33, v = sc.vec([12, 0, 0]);
  const travel = (inner) => `<g class="mv" style="--dx:${v[0].toFixed(2)}px;--dy:${v[1].toFixed(2)}px;--t:9s">${inner}</g>`;
  const leg = (x, y) => box(x - 1, y - 1, x + 1, y + 1, 0.8, 29.2, { tone: "mid", crease: "none" }) + box(x - 2, y - 1.6, x + 2, y + 1.6, 0.8, 1.6, { tone: "mid", crease: "none" });
  unit(ringRect(cx - 9, -5, cx + 9, -1), travel(leg(cx - 6, -3) + leg(cx + 6, -3)), 30);
  let top = box(cx - 7, -5, cx + 7, -1.4, 30, 3, { tone: "mid", bevel: 0.2 });
  top += box(cx - 7, -1.4, cx - 4.6, 71.4, 30, 3, { tone: "mid", bevel: 0.2, inner: L(sc.mullions(ringRect(cx - 7, -1.4, cx - 4.6, 71.4), 30, 33, 4), { tone: "faint" }) });
  top += box(cx + 4.6, -1.4, cx + 7, 71.4, 30, 3, { tone: "mid", bevel: 0.2, inner: L(sc.mullions(ringRect(cx + 4.6, -1.4, cx + 7, 71.4), 30, 33, 4), { tone: "faint" }) });
  top += box(cx - 5.4, ty - 3, cx + 5.4, ty + 3, 33, 3.2, { tone: "mid", bevel: 0.2 }) + box(cx - 2, ty - 2, cx + 2, ty + 2, 36.2, 2.2, { tone: "mid", crease: "none" });
  top += L([[-1.8, -4.2], [1.8, -4.2], [-1.8, 4.2], [1.8, 4.2]].map(([dx, dy]) => seg([cx + dx, ty + dy, 21.4], [cx + dx, ty + dy, 33])).join(""), { tone: "mid" });
  top += dots([[-1.8, -4.2], [1.8, -4.2], [-1.8, 4.2], [1.8, 4.2]].map(([dx, dy]) => [cx + dx, ty + dy, 33]), { size: 0.4, tone: "hi" });
  top += box(cx - 2.6, ty - 5.4, cx + 2.6, ty + 5.4, 20.4, 1, { tone: "mid", crease: "none" }) + can(cx - 2.2, ty - 5, 16.4, false);
  top += dots([[-1.8, -4.2], [1.8, -4.2], [-1.8, 4.2], [1.8, 4.2]].map(([dx, dy]) => [cx + dx, ty + dy, 21.4]), { size: 0.4, tone: "hi" });
  top += box(cx - 7, 71.4, cx + 7, 75, 30, 3, { tone: "mid", bevel: 0.2 });
  top += leg(cx - 6, 73) + leg(cx + 6, 73);
  // a truck at the gate, light masts, the city behind
  { const c = sc.carSvg(110, 79, "x", { len: 16, w: 4 }); unit(c.plan, c.svg, 6); }
  for (const x of big ? [-36, 176] : [-2, 136]) sc.lamp(x, 70);
  let marks = "";
  if (big) {
    // the weighbridge: a truck weighed the plain way (the baseline)
    let wb = box(-28, 28, -8, 52, 0.8, 0.3, { tone: "mid", crease: "none", inner: L(sc.floorLines(ringRect(-28, 28, -8, 52), 0.8, 1.1, 0.3) + [33, 38, 43, 48].map((y) => seg([-28, y, 1.1], [-8, y, 1.1])).join(""), { tone: "faint" }) });
    unit(ringRect(-28, 28, -8, 52), wb, 1.2);
    { const c = sc.carSvg(-18, 40, "y", { len: 16, w: 4 }); unit(c.plan, c.svg, 6); }
    const hut = ringRect(-34, 54, -26, 62);
    unit(hut, box(-34, 54, -26, 62, 0.8, 7, { tone: "mid", className: "nyc-brick", inner: `<path class="nyc-pane" d="${sc.cellsOn([-34, 62], [-26, 62], 0.8, 7.8, 1, 2, 2, 0.5, 0.7).map((c) => c.d).join("")}"/>` }) + box(-35, 53, -25, 63, 7.8, 0.8, { tone: "mid", crease: "none" }), 9);
    // the ladder: five rungs, each holding one more block than the last
    for (let j = 0; j < 5; j++) {
      const x = 140 + j * 8.2, n = j + 1;
      let st = ""; for (let l = 0; l < n; l++) st += can(x, 24, 0.8 + l * 4, false);
      unit(ringRect(x, 24, x + 4.4, 34), st, 0.8 + n * 4);
    }
    // the yard office with its tally board: bars filled in from the stacks, never by hand
    const off = ringRect(146, 50, 170, 66);
    let o = box(146, 50, 170, 66, 0.8, 14, { tone: "mid", className: "nyc-brick" }) + sc.windowTicks(off, 0.8, 14.8, 4.6) + sc.parapet(off, 14.8) + sc.hvac(152, 54, 6, 4, 14.8);
    let bars = "";
    [9, 13, 6, 15, 11].forEach((len, i) => { const z = 9.6 - i * 1.5; bars += sc.path([[149, 66.06, z], [149 + len, 66.06, z], [149 + len, 66.06, z + 0.8], [149, 66.06, z + 0.8]], true); });
    o += `<path class="nyc-pane" d="${sc.path([[148, 66.04, 2.6], [166, 66.04, 2.6], [166, 66.04, 11.4], [148, 66.04, 11.4]], true)}"/><path class="nyc-on" d="${bars}"/>`;
    unit(off, o, 16);
    marks = [sc.badge(1, [22, 20, 12.8], [-30, -86]), sc.badge(2, [-18, 40, 2.4], [-60, -40]), sc.badge(3, [58, 33, 38.4], [-10, -60]),
      sc.badge(4, [175, 29, 20.8], [30, -64]), sc.badge(5, [164, 66.06, 11.4], [70, 26])].join("");
  }
  unit(ringRect(-60, -110, 0, -40), sc.tower(ringRect(-60, -110, 0, -40), 96, true), 100);
  unit(ringRect(20, -100, 80, -30), sc.midrise(ringRect(20, -100, 80, -30), 40), 56);
  unit(ringRect(100, -96, 160, -30), sc.midrise(ringRect(100, -96, 160, -30), 52, { mat: "nyc-granite" }), 68);
  render(key, "A container yard with a gantry crane",
    "A container yard: an uneven pile of mixed containers on the left, a gantry crane moving them, and neat rows on the right whose stack heights rise and fall like a bar chart. One dark row grows fast.",
    sc, g + sc.painted() + travel(top), marks);
}
yard(false); yard(true);

const preview = `<!doctype html><html><head><meta charset="utf-8"><title>role blocks</title><style>body{margin:24px;background:#fff;font:13px system-ui}div{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px}</style></head><body><div>${figs.map((f) => `<section style="max-width:${f.key.startsWith("case-") ? 960 : 480}px">${f.svg}<p>${f.key}</p></section>`).join("")}</div></body></html>`;
writeFileSync(join(HERE, "preview.html"), preview);
console.log(figs.map((f) => `${f.key} ${(f.svg.length / 1024).toFixed(0)}KB`).join("  "));
