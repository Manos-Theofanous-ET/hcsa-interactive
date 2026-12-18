// Small drawn textures and the texture coordinates they need. The Rev F model file carries no texture
// coordinates, so the few parts that take a texture get box-projected ones here.
import * as THREE from 'three';

function seeded(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

// wood grain, running along v
export function woodTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 1024; const x = c.getContext('2d'), r = seeded(41);
  x.fillStyle = '#a9784b'; x.fillRect(0, 0, 256, 1024);
  for (let i = 0; i < 520; i++) { const px = r() * 256, w = 0.6 + r() * 2.2, l = 80 + r() * 600, py = r() * 1024, d = r();
    x.strokeStyle = d > 0.5 ? `rgba(70,40,18,${0.05 + r() * 0.10})` : `rgba(226,180,128,${0.05 + r() * 0.09})`; x.lineWidth = w;
    x.beginPath(); x.moveTo(px, py); x.bezierCurveTo(px + (r() - 0.5) * 7, py + l * 0.33, px + (r() - 0.5) * 7, py + l * 0.66, px + (r() - 0.5) * 5, py + l); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}

// solar cells: an 8 by 8 block of cells with fine grid lines
export function pvTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#0b1530'; x.fillRect(0, 0, 512, 512);
  const n = 8, s = 512 / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const g = x.createLinearGradient(i * s, j * s, i * s + s, j * s + s); g.addColorStop(0, '#13254f'); g.addColorStop(1, '#0c1838');
    x.fillStyle = g; x.fillRect(i * s + 2, j * s + 2, s - 4, s - 4);
    x.strokeStyle = 'rgba(190,205,235,0.22)'; x.lineWidth = 1;
    for (let k = 1; k < 4; k++) { x.beginPath(); x.moveTo(i * s + 2, j * s + (k * s) / 4); x.lineTo(i * s + s - 2, j * s + (k * s) / 4); x.stroke(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}

// A copy of a geometry with box-projected texture coordinates: each triangle is projected along the axis its
// face normal is nearest to. `scale` is repeats per metre, as [u, v]; local Y is kept as v where it can be.
export function boxUV(geo, scale = [1, 1]) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone(), p = g.attributes.position, uv = new Float32Array(p.count * 2);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    n.subVectors(b, a).cross(c.sub(a)); c.fromBufferAttribute(p, i + 2);
    const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z), k = ay >= ax && ay >= az ? 1 : ax >= az ? 0 : 2;
    for (const [j, q] of [[i, a], [i + 1, b], [i + 2, c]]) {
      uv[j * 2] = (k === 0 ? q.z : q.x) * scale[0]; uv[j * 2 + 1] = (k === 1 ? q.z : q.y) * scale[1];
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
