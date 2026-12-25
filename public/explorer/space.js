// The view from orbit: Earth (NASA Blue Marble imagery), its atmosphere, the sun and the stars.
// Everything here is drawn at 1 scene unit = 1 km and follows the camera, so it behaves as if at true distance.
// The sky is worked out in a frame of its own (Earth straight below, toward -Y) and then turned so that the Earth
// lies toward +X of the model, the side the Rev F model gives its Earth-facing windows. The mast stays upright.
import * as THREE from 'three';

const RE = 6371, ALT = 408;                    // km
export const LIMB_COS = -Math.sqrt(1 - (RE / (RE + ALT)) ** 2);   // sun.y below this is behind the Earth

function seeded(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

// tiling fractal noise, three independent channels
function detailTexture(renderer) {
  const N = 256, data = new Uint8Array(N * N * 4), rnd = seeded(90210);
  for (let ch = 0; ch < 3; ch++) {
    const acc = new Float32Array(N * N); let amp = 0.5, tot = 0;
    for (let cells = 8; cells <= 64; cells *= 2) {
      const g = new Float32Array(cells * cells); for (let i = 0; i < g.length; i++) g[i] = rnd();
      for (let y = 0; y < N; y++) { const fy = (y / N) * cells, y0 = Math.floor(fy), ty = fy - y0, sy = ty * ty * (3 - 2 * ty), ya = (y0 % cells) * cells, yb = ((y0 + 1) % cells) * cells;
        for (let x = 0; x < N; x++) { const fx = (x / N) * cells, x0 = Math.floor(fx), tx = fx - x0, sx = tx * tx * (3 - 2 * tx), xa = x0 % cells, xb = (x0 + 1) % cells;
          acc[y * N + x] += amp * ((g[ya + xa] * (1 - sx) + g[ya + xb] * sx) * (1 - sy) + (g[yb + xa] * (1 - sx) + g[yb + xb] * sx) * sy); } }
      tot += amp; amp *= 0.55;
    }
    for (let i = 0; i < N * N; i++) data[i * 4 + ch] = Math.max(0, Math.min(255, Math.round((0.5 + (acc[i] / tot - 0.5) * 2.1) * 255)));
  }
  for (let i = 0; i < N * N; i++) data[i * 4 + 3] = 255;
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true;
  t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t;
}

export function createSpace(renderer, opts) {
  const root = new THREE.Group(); root.name = 'space';
  const att = new THREE.Group(); att.rotation.z = Math.PI / 2; root.add(att);   // the sky frame's -Y is the model's +X
  const inertial = new THREE.Group(); att.add(inertial);           // rotates once per orbit
  const sunDir = new THREE.Vector3(0, 1, 0), sunSky = new THREE.Vector3(0, 1, 0);   // in the model's frame, and in the sky frame

  // ---- stars
  {
    const rnd = seeded(20261211), n = opts.low ? 2200 : 5200, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = rnd() * 2 - 1, t = rnd() * Math.PI * 2, r = Math.sqrt(1 - u * u);
      pos.set([r * Math.cos(t) * 30000, u * 30000, r * Math.sin(t) * 30000], i * 3);
      const mag = Math.pow(rnd(), 3.2), warm = rnd();
      const b = 0.22 + mag * 0.78;
      col.set([b * (0.86 + warm * 0.14), b * 0.9, b * (1.0 - warm * 0.16)], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.PointsMaterial({ size: opts.low ? 1.4 : 1.7, sizeAttenuation: false, vertexColors: true, depthWrite: false, fog: false, toneMapped: false });
    const stars = new THREE.Points(g, m); stars.renderOrder = -30; stars.frustumCulled = false; inertial.add(stars);
    root.userData.stars = m;
  }

  // ---- sun disc and glow
  const sunSprite = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.035, 'rgba(255,252,240,1)'); g.addColorStop(0.07, 'rgba(255,240,210,0.55)');
    g.addColorStop(0.2, 'rgba(255,225,180,0.16)'); g.addColorStop(0.5, 'rgba(255,210,160,0.04)'); g.addColorStop(1, 'rgba(255,200,150,0)');
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true, toneMapped: false, fog: false }));
    s.scale.setScalar(9000); s.renderOrder = -20; root.add(s); return s;
  })();

  // ---- Earth
  const U = {
    dayTex: { value: null }, auxTex: { value: null }, detailTex: { value: detailTexture(renderer) }, sunDir: { value: sunDir }, ready: { value: 0 }
  };
  const earthMat = new THREE.ShaderMaterial({
    uniforms: U, depthWrite: true, fog: false,
    vertexShader: /* glsl */`
      varying vec2 vUv; varying vec3 vN; varying vec3 vP;
      void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position,1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`
      uniform sampler2D dayTex, auxTex, detailTex; uniform vec3 sunDir; uniform float ready;
      varying vec2 vUv; varying vec3 vN; varying vec3 vP;
      void main(){
        vec3 N = normalize(vN), V = normalize(cameraPosition - vP);
        float ndl = dot(N, sunDir), lit = max(ndl, 0.0), day = smoothstep(-0.10, 0.22, ndl);
        vec3 alb = mix(vec3(0.03,0.09,0.2), texture2D(dayTex, vUv).rgb, ready);
        vec3 aux = texture2D(auxTex, vUv).rgb * ready;
        // the imagery is about 10 km a pixel; tiling noise breaks it up at the scale seen from 400 km
        vec3 n1 = texture2D(detailTex, vUv * vec2(72.0, 36.0)).rgb;
        vec3 n2 = texture2D(detailTex, vUv * vec2(460.0, 230.0) + n1.gb * 0.35).rgb;
        float dn = n1.r * 0.62 + n2.g * 0.38 - 0.5;
        float c0 = aux.g + dn * 0.9 * (0.10 + aux.g * (1.25 - aux.g));
        float cloud = smoothstep(0.04, 0.82, c0), water = aux.b;
        alb *= 0.90 + 0.22 * n2.r * (1.0 - water);
        aux.r *= 0.22 + 2.3 * smoothstep(0.50, 0.78, n2.b);
        // surface, with a soft cloud shadow cast towards the terminator
        vec3 surf = alb * (lit * 1.25 + 0.012);
        // sun glint on the water
        vec3 H = normalize(V + sunDir);
        surf += vec3(1.0,0.95,0.85) * pow(max(dot(N,H),0.0), 140.0) * water * 0.55 * day;
        surf += vec3(1.0,0.9,0.8) * pow(max(dot(N,H),0.0), 18.0) * water * 0.05 * day;
        vec3 col = mix(surf, vec3(lit * (1.02 + 0.30 * n2.r) + 0.012), cloud * 0.94);
        // city lights on the night side
        col += vec3(1.0,0.72,0.38) * aux.r * (1.0 - day) * (1.0 - cloud * 0.8) * 1.5;
        // warm light along the terminator
        float tw = smoothstep(-0.05, 0.10, ndl) * (1.0 - smoothstep(0.10, 0.36, ndl));
        col *= mix(vec3(1.0), vec3(1.25,0.82,0.6), tw * 0.8);
        // air between us and the ground: bluer and paler towards the limb
        float mu = max(dot(N,V), 0.0), haze = pow(1.0 - mu, 3.0);
        vec3 air = vec3(0.30,0.56,1.0) * (lit * 1.1 + 0.0) + vec3(0.9,0.45,0.2) * tw * 0.35;
        col = mix(col, air, clamp(haze * 0.9 + 0.07 * day, 0.0, 1.0));
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const earth = new THREE.Mesh(new THREE.SphereGeometry(RE, opts.low ? 96 : 160, opts.low ? 64 : 96), earthMat);
  earth.renderOrder = -10; earth.frustumCulled = false;
  const earthPivot = new THREE.Group(); earthPivot.position.set(0, -(RE + ALT), 0); att.add(earthPivot);
  const earthSpin = new THREE.Group(); earthPivot.add(earthSpin); earthSpin.add(earth);
  // put the eastern Mediterranean under the facility at phase 0, on an inclined track
  {
    const lat = THREE.MathUtils.degToRad(36.5), lon = THREE.MathUtils.degToRad(22);
    // SphereGeometry: u = lon/360 + 0.5 with x = -cos(phi) sin(theta); find the local point and rotate it to +Y
    const p = new THREE.Vector3(Math.cos(lat) * Math.cos(lon), Math.sin(lat), -Math.cos(lat) * Math.sin(lon));
    const q = new THREE.Quaternion().setFromUnitVectors(p.normalize(), new THREE.Vector3(0, 1, 0));
    const heading = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), THREE.MathUtils.degToRad(-52));
    earth.quaternion.copy(heading.multiply(q));
  }

  // ---- atmosphere: a thin shell seen edge-on at the limb
  const atmoMat = new THREE.ShaderMaterial({
    uniforms: { sunDir: { value: sunDir } }, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: /* glsl */`
      varying vec3 vN; varying vec3 vP;
      void main(){ vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position,1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`
      uniform vec3 sunDir; varying vec3 vN; varying vec3 vP;
      void main(){
        vec3 N = normalize(vN), V = normalize(cameraPosition - vP);
        float rim = clamp(dot(N, V), 0.0, 1.0);               // back face: 0 at the outer edge, rising inwards
        float a = smoothstep(0.0, 0.16, rim) * (1.0 - smoothstep(0.16, 0.42, rim));
        float glow = pow(a, 1.6);
        float ndl = dot(N, sunDir);
        float day = smoothstep(-0.28, 0.12, ndl);
        float tw = smoothstep(-0.30, -0.05, ndl) * (1.0 - smoothstep(-0.05, 0.25, ndl));
        vec3 col = mix(vec3(0.22,0.50,1.0), vec3(0.62,0.82,1.0), smoothstep(0.16, 0.40, rim)) * day * 1.15 + vec3(1.0,0.42,0.16) * tw * 0.8 + vec3(0.018,0.05,0.04) * (1.0 - day);
        gl_FragColor = vec4(col * glow, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(RE * 1.0165, opts.low ? 96 : 160, opts.low ? 48 : 80), atmoMat);
  atmo.renderOrder = -5; atmo.frustumCulled = false; earthPivot.add(atmo);

  // ---- textures (the page's own files); the Earth shows as plain ocean until they arrive
  const loader = new THREE.TextureLoader();
  const size = opts.low ? '2k' : '4k';
  const prep = (t, srgb) => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.wrapS = THREE.RepeatWrapping; return t; };
  let got = 0; const done = () => { if (++got === 2) { U.ready.value = 1; opts.onReady && opts.onReady(); } };
  loader.load(`tex/earth_day_${size}.jpg`, (t) => { U.dayTex.value = prep(t, true); done(); }, undefined, () => opts.onReady && opts.onReady());
  loader.load(`tex/earth_aux_${size}.jpg`, (t) => { U.auxTex.value = prep(t, false); done(); }, undefined, () => opts.onReady && opts.onReady());

  // ---- orbit state
  const s0 = new THREE.Vector3(), axis = new THREE.Vector3(0, 0, 1), state = { phase: 0, sun: 1, warm: 0, day: 1 };
  { const beta = THREE.MathUtils.degToRad(24), th = THREE.MathUtils.degToRad(38); s0.set(Math.sin(th) * Math.cos(beta), Math.cos(th) * Math.cos(beta), Math.sin(beta)); }
  function setPhase(phase) {
    state.phase = phase;
    sunSky.copy(s0).applyAxisAngle(axis, -phase); sunDir.copy(sunSky).applyQuaternion(att.quaternion);
    inertial.rotation.z = -phase; earthSpin.rotation.z = -phase;
    // the sun sets behind the limb, reddening through the air
    state.sun = THREE.MathUtils.smoothstep(sunSky.y, LIMB_COS - 0.018, LIMB_COS + 0.03);
    state.warm = 1 - THREE.MathUtils.smoothstep(sunSky.y, LIMB_COS, LIMB_COS + 0.16);
    state.day = THREE.MathUtils.clamp(sunSky.y * 1.4 + 0.25, 0, 1);     // how brightly the ground below is lit
    sunSprite.position.copy(sunDir).multiplyScalar(20000);
    sunSprite.material.opacity = state.sun; sunSprite.visible = state.sun > 0.002;
    sunSprite.material.color.setRGB(1, 1 - state.warm * 0.35, 1 - state.warm * 0.7);
    root.userData.stars.opacity = 1;
    return state;
  }
  setPhase(0);

  // ---- environment for reflections: the lit Earth filling the +X side of the sky, black everywhere else
  function makeEnvironment() {
    const W = 512, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    const img = x.createImageData(W, H), px = img.data, toward = new THREE.Vector3(0, -1, 0).applyQuaternion(att.quaternion);
    const rho = THREE.MathUtils.radToDeg(Math.asin(RE / (RE + ALT)));          // the Earth's disc is about 70 degrees in radius
    // colour against degrees inside the limb: a thin bright line of air, then paler to deeper blue toward the middle
    const ramp = [[-4.9, 0, 0, 0], [-2.3, 159, 208, 255], [0.4, 111, 164, 230], [17.7, 63, 118, 196], [rho, 47, 95, 156]];
    for (let j = 0; j < H; j++) {
      const lat = (0.5 - (j + 0.5) / H) * Math.PI, cl = Math.cos(lat), sl = Math.sin(lat);
      for (let i = 0; i < W; i++) {
        const lon = ((i + 0.5) / W - 0.5) * Math.PI * 2;                        // three.js reads an equirect as u = atan2(z, x) / 2 pi + 0.5
        const d = rho - THREE.MathUtils.radToDeg(Math.acos(THREE.MathUtils.clamp(cl * Math.cos(lon) * toward.x + sl * toward.y + cl * Math.sin(lon) * toward.z, -1, 1)));
        let r = 0, g = 0, b = 0;
        if (d > ramp[0][0]) { let k = 1; while (k < ramp.length - 1 && d > ramp[k][0]) k++; const p = ramp[k - 1], q = ramp[k], t = THREE.MathUtils.clamp((d - p[0]) / (q[0] - p[0]), 0, 1); r = p[1] + (q[1] - p[1]) * t; g = p[2] + (q[2] - p[2]) * t; b = p[3] + (q[3] - p[3]) * t; }
        const o = (j * W + i) * 4; px[o] = r; px[o + 1] = g; px[o + 2] = b; px[o + 3] = 255;
      }
    }
    x.putImageData(img, 0, 0);
    // broken cloud over the disc
    const rnd = seeded(7), v = new THREE.Vector3(), side = new THREE.Vector3(0, 0, 1), up = new THREE.Vector3().crossVectors(side, toward).normalize();
    for (let n = 0; n < 260; n++) {
      const a = THREE.MathUtils.degToRad(rho - 3) * Math.sqrt(rnd()), th = rnd() * Math.PI * 2;
      v.copy(toward).multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a) * Math.cos(th)).addScaledVector(up, Math.sin(a) * Math.sin(th));
      const cx = (Math.atan2(v.z, v.x) / (Math.PI * 2) + 0.5) * W, cy = (0.5 - Math.asin(THREE.MathUtils.clamp(v.y, -1, 1)) / Math.PI) * H, w = 8 + rnd() * 46, h = 2 + rnd() * 7;
      x.fillStyle = `rgba(255,255,255,${0.10 + rnd() * 0.32})`; x.beginPath(); x.ellipse(cx, cy, w, h, rnd() * 0.5, 0, 7); x.fill();
    }
    const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
    const pm = new THREE.PMREMGenerator(renderer); const envMap = pm.fromEquirectangular(t).texture; pm.dispose(); t.dispose();
    return envMap;
  }

  return { root, sunDir, setPhase, state, makeEnvironment, earthMat, earthDir: new THREE.Vector3(0, -1, 0).applyQuaternion(att.quaternion) };
}
