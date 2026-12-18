// What the explorer draws itself: the outer window layers, which are not in the Rev F model file,
// and the panel and seam frames used to place labels. Metres.
// Panel frame: origin at the face centre on the outer face plane, +Z outward, vertex 0 on +X.
import * as THREE from 'three';

export const EDGE = 2.25;
export const R_SHELL = 5.575541983;

// ---------------------------------------------------------------- low-level builder
export class GB {
  constructor() { this.p = []; this.n = []; }
  tri(a, b, c, na, nb, nc) {
    if (!na) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      na = nb = nc = [nx, ny, nz];
    }
    this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    this.n.push(na[0], na[1], na[2], nb[0], nb[1], nb[2], nc[0], nc[1], nc[2]);
  }
  // planar convex polygon, oriented so its normal points away from `inside`
  poly(pts, inside) {
    const a = pts[0], b = pts[1], c = pts[2];
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const flip = inside && ((a[0] - inside[0]) * nx + (a[1] - inside[1]) * ny + (a[2] - inside[2]) * nz) < 0;
    for (let i = 1; i < pts.length - 1; i++) {
      if (flip) this.tri(pts[0], pts[i + 1], pts[i]); else this.tri(pts[0], pts[i], pts[i + 1]);
    }
  }
  // prism between two matching convex loops (top[i] over bot[i])
  prism(top, bot) {
    const m = top.length, c = [0, 0, 0];
    for (const q of top) { c[0] += q[0]; c[1] += q[1]; c[2] += q[2]; }
    for (const q of bot) { c[0] += q[0]; c[1] += q[1]; c[2] += q[2]; }
    c[0] /= 2 * m; c[1] /= 2 * m; c[2] /= 2 * m;
    this.poly(top, c); this.poly(bot, c);
    for (let i = 0; i < m; i++) { const j = (i + 1) % m; this.poly([top[i], top[j], bot[j], bot[i]], c); }
  }
  // cylinder from a to b, smooth sides
  cyl(a, b, r, seg = 12, caps = true, r2 = r) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const ax = B.clone().sub(A); const len = ax.length(); if (len < 1e-9) return; ax.divideScalar(len);
    const u = new THREE.Vector3(1, 0, 0); if (Math.abs(ax.x) > 0.9) u.set(0, 1, 0);
    u.cross(ax).normalize(); const v = ax.clone().cross(u);
    const ring = (C, rad, k) => { const t = (k / seg) * Math.PI * 2, cs = Math.cos(t), sn = Math.sin(t);
      const nx = u.x * cs + v.x * sn, ny = u.y * cs + v.y * sn, nz = u.z * cs + v.z * sn;
      return [[C.x + nx * rad, C.y + ny * rad, C.z + nz * rad], [nx, ny, nz]]; };
    for (let k = 0; k < seg; k++) {
      const [a0, n0] = ring(A, r, k), [a1, n1] = ring(A, r, k + 1), [b0] = ring(B, r2, k), [b1] = ring(B, r2, k + 1);
      this.tri(a0, a1, b1, n0, n1, n1); this.tri(a0, b1, b0, n0, n1, n0);
      if (caps) { const na = [-ax.x, -ax.y, -ax.z], nb = [ax.x, ax.y, ax.z];
        this.tri([A.x, A.y, A.z], a1, a0, na, na, na); this.tri([B.x, B.y, B.z], b0, b1, nb, nb, nb); }
    }
  }
  // axis-aligned box given a centre, half sizes and a 3x3 basis (columns ex, ey, ez)
  obox(c, ex, ey, ez, hx, hy, hz) {
    const P = (sx, sy, sz) => [c[0] + ex[0] * sx * hx + ey[0] * sy * hy + ez[0] * sz * hz, c[1] + ex[1] * sx * hx + ey[1] * sy * hy + ez[1] * sz * hz, c[2] + ex[2] * sx * hx + ey[2] * sy * hy + ez[2] * sz * hz];
    this.prism([P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1)], [P(-1, -1, -1), P(1, -1, -1), P(1, 1, -1), P(-1, 1, -1)]);
  }
  get count() { return this.p.length / 9; }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}

// ---------------------------------------------------------------- panel spec
export function panelSpec(kind) {
  const N = kind === 'hex' ? 6 : 5;
  const Rc = EDGE / (2 * Math.sin(Math.PI / N));
  const rin = Rc * Math.cos(Math.PI / N);
  const D = Math.sqrt(R_SHELL * R_SHELL - Rc * Rc);
  const V = [], E = [], Nn = [];
  for (let i = 0; i < N; i++) { const a = (i * 2 * Math.PI) / N; V.push([Rc * Math.cos(a), Rc * Math.sin(a)]); }
  for (let i = 0; i < N; i++) {
    const a = V[i], b = V[(i + 1) % N];
    E.push([(b[0] - a[0]) / EDGE, (b[1] - a[1]) / EDGE]);
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, ml = Math.hypot(mx, my);
    Nn.push([-mx / ml, -my / ml]);
  }
  return { kind, N, Rc, rin, D, V, E, Nn, leanPerp: rin / D, leanAlong: (Rc / D) * Math.sin(Math.PI / N), leanV: Rc / D, half: Math.PI / 2 - Math.PI / N };
}

// ---------------------------------------------------------------- outer window layers of a hexagon
// The Rev F model draws only the 21 mm pressure pane (L7). The layers outboard of the rib face are drawn here
// from the window stack definition: positions in metres outboard of the outer rib face.
// L6 (one shade per cell) lies in the plane of the 12 mm star plates of the rib-joint proposal, so it is drawn
// at the size that fits between their arms; the others are drawn at the 531 mm cell size.
export const GLAZING = { L1: [0.031, 0.037], L4: [0.0162, 0.0195], L5: [0.0127, 0.0160], L6: [0.002, 0.005] };
const GRID = 0.5625, CELL = 0.531, SHADE = 0.448;
export function buildGlazing() {
  const S = panelSpec('hex'), { N, V } = S, K = 4, parts = {};
  for (const key in GLAZING) parts[key] = new GB();
  for (let i = 0; i < N; i++) {
    const a = V[i], b = V[(i + 1) % N];
    const Lp = (p, q) => [(a[0] * p + b[0] * q) / K, (a[1] * p + b[1] * q) / K];
    const cells = [];
    for (let p = 0; p < K; p++) for (let q = 0; q < K - p; q++) {
      cells.push([Lp(p, q), Lp(p + 1, q), Lp(p, q + 1)]);
      if (p + q < K - 1) cells.push([Lp(p + 1, q), Lp(p + 1, q + 1), Lp(p, q + 1)]);
    }
    for (const cell of cells) {
      const cx = (cell[0][0] + cell[1][0] + cell[2][0]) / 3, cy = (cell[0][1] + cell[1][1] + cell[2][1]) / 3;
      for (const key in GLAZING) {
        const k = (key === 'L6' ? SHADE : CELL) / GRID, [z0, z1] = GLAZING[key];
        const poly = cell.map((p) => [cx + (p[0] - cx) * k, cy + (p[1] - cy) * k]);
        if ((poly[1][0] - poly[0][0]) * (poly[2][1] - poly[0][1]) - (poly[1][1] - poly[0][1]) * (poly[2][0] - poly[0][0]) < 0) poly.reverse();
        parts[key].prism(poly.map((p) => [p[0], p[1], z1]), poly.map((p) => [p[0], p[1], z0]));
      }
    }
  }
  const out = {}; for (const k in parts) out[k] = parts[k].geometry();
  return out;
}

// ---------------------------------------------------------------- shell placement helpers
export function faceMatrix(shell, f) {
  const c = new THREE.Vector3(...f.c), n = new THREE.Vector3(...f.n).normalize();
  const u = new THREE.Vector3(...shell.V[f.v[0]]).sub(c).normalize();
  const w = new THREE.Vector3().crossVectors(n, u).normalize();
  return new THREE.Matrix4().makeBasis(u, w, n).setPosition(c);
}
export function edgeMatrix(shell, e) {
  const a = new THREE.Vector3(...shell.V[e.v[0]]), b = new THREE.Vector3(...shell.V[e.v[1]]);
  const m = a.clone().add(b).multiplyScalar(0.5), x = b.clone().sub(a).normalize(), zr = m.clone().normalize();
  const y = new THREE.Vector3().crossVectors(zr, x).normalize();
  return new THREE.Matrix4().makeBasis(x, y, zr).setPosition(m);
}
