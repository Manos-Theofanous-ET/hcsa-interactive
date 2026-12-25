// HCSA facility explorer: renderer, orbit lighting, the five views, controls, selection and the data cards.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { createModel, fetchModel, MODEL_URL, SHELL_TRAVEL } from './model.js';
import { createSpace } from './space.js';
import { PARTS, DECISIONS, OPEN_ITEMS, STATUS, DRAWN } from './parts.js';
import { initXR } from './xr.js';

const $ = (s) => document.querySelector(s);
const V3 = THREE.Vector3, TAU = Math.PI * 2, clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, rad = THREE.MathUtils.degToRad;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const mobile = /Android|iPhone|iPad|iPod|Mobile|Quest|Pico/i.test(navigator.userAgent) || (coarse && Math.min(screen.width, screen.height) < 900);
const ui = { load: $('#load'), msg: $('#loadMsg'), bar: $('#loadBar'), card: $('#card'), cardIn: $('#cardIn'), drawer: $('#drawer'), ctx: $('#ctx'), tabs: $('#tabs'), labels: $('#labels'), hint: $('#hint'), stick: $('#stick'), tex: $('#tex'), tip: $('#tip'), bDec: $('#bDec'), bLab: $('#bLab'), bVR: $('#bVR'), canvas: $('#view') };
const step = (msg, f) => { ui.msg.textContent = msg; ui.bar.style.width = Math.round(f * 100) + '%'; return new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))); };

const MODES = ['exterior', 'exploded', 'panel', 'joint', 'interior'];
const PANEL_PARTS = new Set(['L1', 'L4', 'L5', 'L6', 'L7', 'clamp', 'frame', 'mainrib', 'brace', 'secrib', 'node', 'hub', 'pentplate', 'solar', 'shield', 'hardpoint', 'dock', 'greenhouse', 'service', 'perch', 'block']);
const JOINT_PARTS = new Set(['seal', 'bolt', 'tie', 'block', 'hardpoint', 'frame']);
const INSIDE_STOP = { mast: 'Mast', drinks: 'Mast', pod: 'Pod', greenhouse: 'Greenhouse', service: 'Mast', rail: 'Hatch', perch: 'Earth window' };
const MATERIAL = { Al6061: '6061 aluminium', Al2219: '2219 aluminium', Al7075: '7075 aluminium', Glass: 'BOROFLOAT 33 glass', A286: 'A286 steel', IN718: 'Inconel 718', Steel: 'steel', Ti64: 'Ti-6Al-4V', Butyl: 'butyl', RTV: 'RTV566 silicone', MLI: 'insulating blanket', Fabric: 'fabric', Solar: 'solar cells' };
const ease = (x) => x * x * (3 - 2 * x);
const ICON = { play: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5v11l9-5.5z"/></svg>', pause: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 2.5h3v11h-3zM9.5 2.5h3v11h-3z"/></svg>', x: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13"/></svg>' };

main().catch((e) => { console.error(e); ui.msg.textContent = 'The model could not start: ' + (e && e.message ? e.message : e); ui.bar.parentElement.hidden = true; });

async function main() {
  // the model file is asked for first, so that it travels while the renderer starts
  let building = false;
  const pending = fetchModel(MODEL_URL, (got, total) => { if (!building) ui.bar.style.width = (6 + 46 * (total ? Math.min(1, got / total) : 0.5)).toFixed(1) + '%'; });
  pending.catch((e) => console.error('HCSA explorer: ' + (e && e.message ? e.message : e)));

  // ------------------------------------------------------------ renderer
  let qPref = store.get('hcsa-quality'); if (!['auto', 'high', 'low'].includes(qPref)) qPref = 'auto';
  const tier = () => (qPref === 'auto' ? (mobile ? 'low' : 'high') : qPref);
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: ui.canvas, antialias: true, powerPreference: 'high-performance', stencil: false }); }
  catch (e) { throw new Error('this browser did not provide 3D graphics (WebGL)'); }
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  const basePR = () => Math.min(window.devicePixelRatio || 1, tier() === 'low' ? 1.6 : 2);
  let prScale = 1, fixedPR = 0;
  const applyPR = () => { renderer.setPixelRatio(fixedPR || Math.max(0.6, basePR() * prScale)); needs = true; };

  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x000000);
  const rig = new THREE.Group(); rig.name = 'rig'; scene.add(rig);
  const camera = new THREE.PerspectiveCamera(46, innerWidth / innerHeight, 0.1, 60000); rig.add(camera);
  camera.position.set(14, 6, 18);
  const controls = new OrbitControls(camera, ui.canvas);
  Object.assign(controls, { enableDamping: true, dampingFactor: 0.09, rotateSpeed: 0.62, zoomSpeed: 0.9, enablePan: false, minDistance: 7.6, maxDistance: 90, autoRotateSpeed: 0.32 });
  controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };

  let needs = true, XR = null;
  const raycaster = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const camPos = new V3(), fwd = new V3(), t1 = new V3(), t2 = new V3(), t3 = new V3();

  // ------------------------------------------------------------ build
  await step('Loading the Rev F model', 0.06);
  const buffer = await pending; building = true;
  await step('Assembling the parts', 0.54);
  const model = await createModel(buffer); scene.add(model.root);
  const F = model.F, faces = model.faces, edges = model.edges, verts = model.verts;
  await step('Lighting the scene from orbit', 0.66);

  const sun = new THREE.DirectionalLight(0xffffff, 3.4); scene.add(sun, sun.target);
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { near: 5, far: 80 });
  const hemi = new THREE.HemisphereLight(0x080b12, 0x6a98e0, 0.4); scene.add(hemi);
  const head = new THREE.DirectionalLight(0xffffff, 0.2); head.position.set(0.6, 0.25, 1); camera.add(head, head.target); head.target.position.set(0, 0, -4);      // a fill from beside the lens
  const cabin = (tier() === 'low' ? [[0.9, 0.4, 0.9, 9]] : [[0.95, 2.7, 0.7, 7], [-0.9, -2.7, -0.7, 7], [-0.6, 0.2, 1.0, 5]]).map(([x, y, z, b]) => { const l = new THREE.PointLight(0xffe2bd, b, 0, 2); l.position.set(x, y, z); l.userData.base = b; scene.add(l); return l; });
  // Light that has come in through the glass and bounced round the cabin. A light at the centre with no fall-off
  // reaches exactly the faces that look into the cabin, and leaves the outside of the shell alone.
  const bounce = new THREE.PointLight(0xe6ecf5, 0, 0, 0); scene.add(bounce);

  let texLeft = true;
  const space = createSpace(renderer, { low: tier() === 'low', onReady: () => { texLeft = false; ui.tex.style.width = '100%'; ui.tex.style.opacity = '0'; needs = true; } });
  scene.add(space.root); scene.environment = space.makeEnvironment();
  hemi.position.copy(space.earthDir).negate();                    // the blue light comes from the Earth's side
  // The light of the sky reaches the cabin only through the glass, about two fifths of the shell, and the image-based
  // light has no notion of that. So the cabin's contents and the glass carry the sky map themselves, at a share set
  // in applyLight, in place of the scene's own.
  for (const m of [...model.inner, ...model.glass]) m.envMap = scene.environment;
  // These shares are drawing choices that keep the cabin readable. They are not the window stack's transmission, which the
  // life support report (updated 25 Dec 2026, both pressure panes) estimates at about 13 % of visible light (solar layer on, tint clear).
  const CABIN_SHARE = 0.4, GLASS_INSIDE = 0.3, GLASS_BENCH = 0.3, SUN_THROUGH_GLASS = 0.45;
  ui.tex.style.width = '55%';

  // ------------------------------------------------------------ state
  const S = { mode: null, face: F('HEX-09'), vert: 13, stop: 0, panelKind: 'hex', labels: store.get('hcsa-labels') !== '0', playing: !reduced, phase: 0.42, sliders: { exploded: 0.7, panel: 0.8, joint: 0.62 }, sel: null };
  const T = { shellEx: 0, layerEx: 0, jointEx: 0, fp: new Float32Array(faces.length).fill(1), ep: new Float32Array(edges.length).fill(1), ip: 1, fit: 1 };
  let camKind = 'orbit', flight = null, yaw = 0, pitch = 0, auto = !reduced, lastPhase = -1, shadowOn = false, xrOn = false;
  const vel = new V3(), keys = {}, stick = { x: 0, y: 0 };
  const shift = { x: 0, y: 0, tx: 0, ty: 0 };

  // places to stand inside, read from the model so that a new model file moves them with it
  const earthDir = space.earthDir, skyDir = earthDir.clone().negate();
  const most = (list, f) => list.reduce((a, b) => (f(b) > f(a) ? b : a));
  const dockF = faces[model.dockIdx[0]], ghF = model.ghIdx.length ? faces[model.ghIdx.includes(F('PENT-06')) ? F('PENT-06') : model.ghIdx[0]] : null;
  const perchFaces = model.perchIdx.length ? model.perchIdx : model.hexIdx;
  const earthF = faces[most(perchFaces, (i) => faces[i].n.dot(earthDir))], skyF = faces[most(perchFaces, (i) => faces[i].n.dot(skyDir))];
  // "up" and "across" in the plane of a panel, and a point given as: metres in from the outer face, up, across
  const upOf = (f) => { const u = new V3(0, 1, 0).addScaledVector(f.n, -f.n.y); return u.lengthSq() < 0.01 ? new V3(1, 0, 0) : u.normalize(); };
  const inFrom = (f, depth, up = 0, across = 0) => { const u = upOf(f); return f.c.clone().addScaledVector(f.n, -depth).addScaledVector(u, up).addScaledVector(new V3().crossVectors(u, f.n), across); };
  // At a window perch the visitor lies across the ring with the chest on the padded rail: the eye is beyond the pad,
  // close to the glass, over the middle of a pane.
  const perchStop = (name, f) => {
    const pad = model.center(/WindowPerch_Pad/, f.i), d = pad ? pad.sub(f.c).addScaledVector(f.n, -pad.dot(f.n)) : upOf(f); if (d.lengthSq() < 1e-4) d.copy(upOf(f)); d.normalize();
    const at = (depth, out) => f.c.clone().addScaledVector(f.n, -depth).addScaledVector(d, out);
    return { name, pos: at(0.78, 0.65), look: at(-10, 1.5) };
  };
  const pods = model.pods, seatPod = pods.length ? most(pods, (p) => p.out.dot(earthDir)) : null, showPod = pods.length ? most(pods, (p) => p.out.dot(skyDir)) : null;
  const podPt = (p, x, y, z) => new V3(x, y, z).applyMatrix4(p.M);          // a point in a pod's own frame: +x out of its mouth, y up
  const STOPS = [
    { name: 'Hatch', pos: dockF.c.clone().addScaledVector(dockF.n, -1.6).add(new V3(0, -0.1, 0.25)), look: new V3(0, 1.0, 0) },
    { name: 'Mast', pos: skyDir.clone().multiplyScalar(1.9).add(new V3(0, 0.45, 1.6)), look: new V3(0, 0.1, 0) },
    showPod && { name: 'Pod', pos: podPt(showPod, 2.15, 0.22, 0.6), look: podPt(showPod, -0.2, 0, 0) },
    seatPod && { name: 'Seat in a pod', pos: podPt(seatPod, -0.44, 0.12, 0), look: podPt(seatPod, 4, 0.05, 0), wide: 1 },
    ghF && { name: 'Greenhouse', pos: inFrom(ghF, 2.6, 0.7, 1.05), look: inFrom(ghF, 0.5) },
    perchStop('Earth window', earthF), perchStop('Sky window', skyF)
  ].filter(Boolean);
  const stopIndex = (name) => Math.max(0, STOPS.findIndex((q) => q.name === name));

  // ------------------------------------------------------------ views
  const fovFor = (mode) => (mode === 'interior' ? (camera.aspect >= 1 ? 66 : 84) + (STOPS[S.stop] && STOPS[S.stop].wide ? 12 : 0) : (camera.aspect >= 1 ? 46 : 56));
  const fitDist = (radius, fov) => { const v = rad(fov) / 2, h = Math.atan(Math.tan(v) * camera.aspect); return radius / Math.sin(Math.min(v, h)); };
  function viewFor(mode) {
    const Y = new V3(0, 1, 0), fov = fovFor(mode);
    if (mode === 'exterior' || mode === 'exploded') {
      const r = mode === 'exploded' ? 7.9 + SHELL_TRAVEL * S.sliders.exploded : 8.1;
      return { pos: new V3(-0.22, 0.27, 0.94).normalize().multiplyScalar(fitDist(r, fov) * 1.03), tgt: new V3(), fov, min: 7.6, max: 95, pan: false };
    }
    if (mode === 'panel') {
      const f = faces[S.face], side = new V3().crossVectors(Y, f.n); if (side.lengthSq() < 0.01) side.set(1, 0, 0); side.normalize();
      const up = new V3().crossVectors(f.n, side).normalize();
      const dir = f.n.clone().multiplyScalar(0.44).addScaledVector(side, 0.84).addScaledVector(up, 0.31).normalize();
      // framed on the whole stack as it stands opened: from the innermost fitting to the outermost layer
      const [lo, hi] = model.stackRange(S.face, ease(S.sliders.panel)), tgt = f.c.clone().addScaledVector(f.n, (lo + hi) / 2);
      return { pos: tgt.clone().addScaledVector(dir, fitDist(Math.hypot(f.kind === 'hex' ? 2.3 : 1.95, (hi - lo) / 2) + 0.1, fov)), tgt, fov, min: 0.7, max: 36, pan: true };
    }
    if (mode === 'joint') {
      const p = verts[S.vert].p, r = p.clone().normalize(), side = new V3().crossVectors(Y, r); if (side.lengthSq() < 0.01) side.set(1, 0, 0); side.normalize();
      const up = new V3().crossVectors(r, side).normalize();
      const dir = r.clone().multiplyScalar(0.80).addScaledVector(side, 0.50).addScaledVector(up, 0.33).normalize();
      const tgt = p.clone().multiplyScalar(0.972);
      return { pos: tgt.clone().addScaledVector(dir, fitDist(1.3, fov)), tgt, fov, min: 0.25, max: 14, pan: true };
    }
    const s = STOPS[S.stop]; return { pos: s.pos.clone(), tgt: s.look.clone(), fov };
  }
  const flightLook = new V3();
  function lookTarget(out) { if (flight) return out.copy(flightLook); if (camKind === 'orbit') return out.copy(controls.target); camera.getWorldDirection(out); return out.multiplyScalar(3).add(camera.position); }
  function fly(to, dur = 1.2) {
    const from = { pos: camera.position.clone(), tgt: lookTarget(new V3()), fov: camera.fov };
    const arc = from.pos.length() > 6.6 && to.pos.length() > 6.6 && from.pos.angleTo(to.pos) > 0.15;
    flight = { from, to, t: 0, dur: reduced ? 0.001 : dur, arc, q: new THREE.Quaternion().setFromUnitVectors(from.pos.clone().normalize(), to.pos.clone().normalize()) };
    controls.enabled = false; needs = true;
  }
  const qI = new THREE.Quaternion(), qK = new THREE.Quaternion();
  function stepFlight(dt) {
    const f = flight; f.t = Math.min(1, f.t + dt / f.dur);
    const k = f.t < 0.5 ? 4 * f.t ** 3 : 1 - Math.pow(-2 * f.t + 2, 3) / 2;
    if (f.arc) camera.position.copy(f.from.pos).normalize().applyQuaternion(qK.copy(qI).slerp(f.q, k)).multiplyScalar(lerp(f.from.pos.length(), f.to.pos.length(), k));
    else camera.position.lerpVectors(f.from.pos, f.to.pos, k);
    camera.fov = lerp(f.from.fov, f.to.fov, k); camera.updateProjectionMatrix();
    camera.up.set(0, 1, 0); camera.lookAt(flightLook.lerpVectors(f.from.tgt, f.to.tgt, k));
    if (f.t >= 1) { flight = null; settle(f.to); }
  }
  function settle(to) {
    if (S.mode === 'interior') { camKind = 'fly'; const d = to.tgt.clone().sub(to.pos).normalize(); yaw = Math.atan2(-d.x, -d.z); pitch = Math.asin(clamp(d.y, -1, 1)); vel.set(0, 0, 0); controls.enabled = false; }
    else { camKind = 'orbit'; controls.target.copy(to.tgt); controls.minDistance = to.min; controls.maxDistance = to.max; controls.enablePan = !!to.pan; controls.enabled = !xrOn; controls.update(); }
  }

  function applyTargets() {
    const m = S.mode;
    T.shellEx = m === 'exploded' ? S.sliders.exploded : 0; T.layerEx = m === 'panel' ? S.sliders.panel : 0; T.jointEx = m === 'joint' ? S.sliders.joint : 0;
    T.ip = m === 'panel' || m === 'joint' ? 0 : 1; T.fit = m === 'joint' ? 0 : 1;      // the corner view shows the structure alone
    if (m === 'panel') { T.fp.fill(0); T.fp[S.face] = 1; T.ep.fill(0); for (const e of faces[S.face].edges) T.ep[e] = 1; }
    else if (m === 'joint') { T.fp.fill(0); T.ep.fill(0); const v = verts[S.vert]; for (const f of v.faces) T.fp[f] = 1; for (const e of v.edges) T.ep[e] = 1; model.state.focusVert = S.vert; }
    else { T.fp.fill(1); T.ep.fill(1); }
    needs = true;
  }
  function stepState(dt) {
    const st = model.state, r = reduced ? 2 : dt / 0.75; let ch = false;
    const go = (cur, tgt, rate) => { if (cur === tgt) return cur; ch = true; const d = tgt - cur; return Math.abs(d) <= rate ? tgt : cur + Math.sign(d) * rate; };
    st.shellEx = go(st.shellEx, T.shellEx, r * 1.25); st.layerEx = go(st.layerEx, T.layerEx, r * 1.25); st.jointEx = go(st.jointEx, T.jointEx, r * 1.25);
    for (let i = 0; i < st.fp.length; i++) st.fp[i] = go(st.fp[i], T.fp[i], r * 1.5);
    for (let i = 0; i < st.ep.length; i++) st.ep[i] = go(st.ep[i], T.ep[i], r * 1.5);
    st.ip = go(st.ip, T.ip, r * 1.5); st.fit = go(st.fit, T.fit, r * 1.5);
    return ch;
  }

  // the face of a kind that the camera sees best (the poles are left out: they turn awkwardly)
  function bestFace(kind) {
    const d = camera.getWorldPosition(new V3()).normalize(); let best = -1, bs = -9;
    for (const f of faces) { if (Math.abs(f.n.y) > 0.9) continue; const k = f.dock ? 'dock' : f.kind; if (k !== kind) continue; const s = f.n.dot(d); if (s > bs) { bs = s; best = f.i; } }
    return best;
  }
  function bestVert(list) { if (!list.length) return 13; const d = camera.getWorldPosition(new V3()).normalize(); let best = list[0], bs = -9; for (const vi of list) { const s = t1.copy(verts[vi].p).normalize().dot(d); if (s > bs) { bs = s; best = vi; } } return best; }

  function setMode(mode, o = {}) {
    if (!MODES.includes(mode)) mode = 'exterior';
    const same = S.mode === mode;
    if (mode === 'panel') { S.face = o.face ?? (same ? S.face : bestFace(S.panelKind)); const f = faces[S.face]; S.panelKind = f.dock ? 'dock' : f.kind; }
    if (mode === 'joint') S.vert = o.vert ?? (same ? S.vert : bestVert((S.mode === 'panel' ? faces[S.face].v : verts.map((v) => v.i)).filter((vi) => !verts[vi].faces.some((fi) => faces[fi].dock || Math.abs(faces[fi].n.y) > 0.9))));
    if (mode === 'interior') S.stop = o.stop ?? (same ? S.stop : 0);
    S.mode = mode; applyTargets();
    if (!o.keep) select(null);
    for (const b of ui.tabs.children) b.setAttribute('aria-selected', b.dataset.mode === mode ? 'true' : 'false');
    buildCtx(); buildLabels();
    const view = viewFor(mode); fly(view, same ? 0.9 : 1.25);
    ui.stick.hidden = !(mode === 'interior' && coarse);
    hint({ exterior: coarse ? 'Drag to turn, pinch to zoom, tap any part' : 'Drag to turn, scroll to zoom, select any part', exploded: 'Slide to pull the 32 panels apart', panel: 'Slide to separate the layers, then select one', joint: 'Slide to open the joint between the three panels', interior: coarse ? 'Drag to look around, use the stick to move' : 'Drag to look around, W A S D or the arrow keys to move' }[mode]);
    try { if (location.hash !== '#' + mode) history.replaceState(null, '', '#' + mode); } catch { /* sandboxed frame */ }
    if (XR) XR.modeChanged(mode, view);
  }

  // ------------------------------------------------------------ selection
  const camStamp = () => camera.position.x.toFixed(2) + camera.position.y.toFixed(2) + camera.position.z.toFixed(2) + model.state.layerEx.toFixed(2);
  function setRay(x, y) { ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1); camera.updateMatrixWorld(); raycaster.setFromCamera(ndc, camera); }
  // through clear glass, the structure just behind it is what was meant
  function choose(hits) {
    if (hits[0].glass && model.state.layerEx < 0.05) for (let j = 1; j < hits.length; j++) { if (hits[j].distance - hits[0].distance > 0.45) break; if (!hits[j].glass) return j; }
    return 0;
  }
  function click(x, y) {
    setRay(x, y); const hits = model.pick(raycaster);
    if (!hits.length) { select(null); return; }
    const s = S.sel;
    if (s && s.list && s.list.length > 1 && Math.hypot(x - s.x, y - s.y) < 9 && s.stamp === camStamp()) { s.i = (s.i + 1) % s.list.length; applySel(s.list[s.i], true); return; }
    const k = choose(hits), list = [hits[k], ...hits.filter((_, i) => i !== k)].slice(0, 8);
    S.sel = { list, i: 0, x, y, stamp: camStamp() }; applySel(list[0], list.length > 1);
  }
  function applySel(hit, more) { model.highlight(hit); S.sel = S.sel || { list: [hit], i: 0, x: -99, y: -99, stamp: '' }; S.sel.hit = hit; S.sel.part = hit.part; showCard(hit.part, hit, more); needs = true; }
  function select(hit, part) {
    if (!hit && !part) { S.sel = null; model.highlight(null); hideCard(); needs = true; return; }
    S.sel = null; if (hit) applySel(hit, false); else { model.highlight(null); S.sel = { part }; showCard(part, null, false); needs = true; }
  }
  function nearestVert(hit) { if (hit.vert >= 0) return hit.vert; const list = hit.edge >= 0 ? edges[hit.edge].v : hit.face >= 0 ? faces[hit.face].v : [S.vert]; let best = list[0], bd = 1e9; for (const vi of list) { const d = verts[vi].p.distanceToSquared(hit.point); if (d < bd) { bd = d; best = vi; } } return best; }

  // ------------------------------------------------------------ cards
  let cardActs = [];
  function showCard(key, hit, more) {
    const known = key in PARTS && key !== 'other', p = known ? PARTS[key] : PARTS.other; if (!p) return;
    const info = hit && hit.info ? hit.info : null, drawn = info ? DRAWN[info.status] : null;
    const m = S.mode, face = hit ? (hit.face >= 0 ? hit.face : hit.edge >= 0 ? edges[hit.edge].f[0] : -1) : -1;
    cardActs = [];
    if (PANEL_PARTS.has(key) && face >= 0 && !(m === 'panel' && S.face === face)) cardActs.push(['Open this panel', () => setMode('panel', { face, keep: true })]);
    if (JOINT_PARTS.has(key) && hit && m !== 'joint' && (hit.face >= 0 || hit.edge >= 0)) cardActs.push(['Open a corner joint', () => setMode('joint', { vert: nearestVert(hit), keep: true })]);
    if (key in INSIDE_STOP && m !== 'interior') cardActs.push(['Go inside', () => setMode('interior', { stop: stopIndex(INSIDE_STOP[key]) })]);
    if (key === 'shell' && m !== 'exploded') cardActs.push(['Pull the shell apart', () => setMode('exploded', { keep: true })]);
    // what the model file says about the very piece that was selected
    const rows = info ? [['Piece', info.name + (info.part_no ? ' (' + info.part_no + ')' : '')], info.material ? ['Drawn in', MATERIAL[info.material] || info.material] : null, info.count ? ['In this panel', String(info.count)] : null].filter(Boolean) : [];
    const piece = info ? `<div class="sec mdl"><h3>${info.status === 'explorer' ? 'How this layer is drawn' : 'In the Rev F model'}</h3>
        <dl class="facts">${rows.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>
        ${drawn ? `<p class="dr"><b class="tag ${esc(info.status)}">${esc(drawn[0])}</b>${esc(drawn[1])}</p>` : ''}
        ${info.note ? `<p class="note${info.status === 'explorer' ? ' own' : ''}">${esc(info.note)}</p>` : ''}</div>` : '';
    ui.cardIn.innerHTML = `<div class="ch"><div class="grp">${esc(p.group)}</div><button class="x" data-act="x" aria-label="Close">${ICON.x}</button><h2>${esc(known ? p.name : (info && info.name) || p.name)}</h2><div><b class="chip ${p.status}">${STATUS[p.status]}</b></div></div>
      <p class="what">${esc(p.what)}</p>
      ${p.facts.length ? `<dl class="facts">${p.facts.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>` : ''}
      ${p.decision ? `<div class="sec"><h3>Why it is this way</h3><p>${esc(p.decision)}</p>${p.date ? `<p class="when">${esc(p.date)}</p>` : ''}</div>` : ''}
      ${p.open ? `<div class="sec op"><h3>Still open</h3><ul>${p.open.map((o) => `<li>${esc(o)}</li>`).join('')}</ul></div>` : ''}
      ${piece}
      <p class="src">Source: ${esc(p.source)}</p>
      ${cardActs.length ? `<div class="acts">${cardActs.map((a, i) => `<button data-act="${i}"${i ? ' class="alt"' : ''}>${esc(a[0])}</button>`).join('')}</div>` : ''}
      ${more ? '<p class="behind">Select the same spot again to step through what lies behind it.</p>' : ''}`;
    ui.card.hidden = false; ui.cardIn.scrollTop = 0; if (innerWidth <= 820) hintOff();
    if (innerWidth <= 820) closeDrawer();
    setShift();
  }
  function hideCard() { ui.card.hidden = true; setShift(); }
  ui.cardIn.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (!b) return; if (b.dataset.act === 'x') select(null); else { const a = cardActs[+b.dataset.act]; if (a) { a[1](); if (S.sel && S.sel.part) showCard(S.sel.part, S.sel.hit || null, false); } } });
  function setShift() {
    const wide = innerWidth > 820, c = !ui.card.hidden, d = !ui.drawer.hidden;
    shift.tx = wide ? (c ? 190 : 0) - (d ? 210 : 0) : 0; shift.ty = !wide && (c || d) ? innerHeight * 0.2 : 0; needs = true;
  }
  function openDrawer() { ui.drawer.hidden = false; if (innerWidth <= 820) hintOff(); ui.bDec.setAttribute('aria-pressed', 'true'); if (innerWidth <= 820) select(null); setShift(); }
  function closeDrawer() { ui.drawer.hidden = true; ui.bDec.setAttribute('aria-pressed', 'false'); setShift(); }
  ui.bDec.addEventListener('click', () => (ui.drawer.hidden ? openDrawer() : closeDrawer()));
  $('#xDec').addEventListener('click', closeDrawer);
  $('#decList').innerHTML = DECISIONS.map(([d, text, who, st]) => `<li><time>${esc(d)}</time><span>${esc(text)}</span><span class="who"><b class="${st}">${STATUS[st]}</b> · ${esc(who)}</span></li>`).join('');
  $('#openList').innerHTML = OPEN_ITEMS.map((o) => `<li>${esc(o)}</li>`).join('');
  const qual = $('#qual'); const markQ = () => { for (const b of qual.children) b.classList.toggle('on', b.dataset.q === qPref); }; markQ();
  qual.addEventListener('click', (e) => { const b = e.target.closest('[data-q]'); if (!b) return; qPref = b.dataset.q; store.set('hcsa-quality', qPref); markQ(); prScale = 1; detailCap = 3; applyPR(); setShadows(tier() === 'high'); });
  ui.bLab.setAttribute('aria-pressed', S.labels ? 'true' : 'false');
  ui.bLab.addEventListener('click', () => { S.labels = !S.labels; store.set('hcsa-labels', S.labels ? '1' : '0'); ui.bLab.setAttribute('aria-pressed', S.labels ? 'true' : 'false'); needs = true; });
  let hintT = 0; function hint(text) { if (!text) return; ui.hint.textContent = text; ui.hint.classList.remove('off'); clearTimeout(hintT); hintT = setTimeout(() => ui.hint.classList.add('off'), 5200); }
  const hintOff = () => { clearTimeout(hintT); ui.hint.classList.add('off'); };
  { // the sheets, the hint and the joystick sit clear of the bottom bar, whatever height it wraps to
    const dockEl = $('.dock'), setDock = () => document.documentElement.style.setProperty('--dock', dockEl.offsetHeight + 'px');
    setDock(); if (window.ResizeObserver) new ResizeObserver(setDock).observe(dockEl); }

  // ------------------------------------------------------------ the bar above the tabs
  let ctxSun = null;
  const setRange = (el, v) => { el.value = Math.round(v * 1000); el.style.setProperty('--v', v * 100 + '%'); };
  function buildCtx() {
    const m = S.mode; ctxSun = null;
    if (m === 'exterior') {
      ui.ctx.innerHTML = `<button class="ib" id="cPlay"></button><span class="what">Orbit</span><input type="range" id="cR" min="0" max="1000" aria-label="Position round the orbit"><span class="sub" id="cSun"></span>`;
      const play = $('#cPlay'), r = $('#cR'); ctxSun = $('#cSun');
      const mark = () => { play.innerHTML = S.playing ? ICON.pause : ICON.play; play.setAttribute('aria-label', S.playing ? 'Pause the orbit' : 'Play the orbit'); };
      mark(); setRange(r, S.phase / TAU);
      play.addEventListener('click', () => { S.playing = !S.playing; mark(); needs = true; });
      r.addEventListener('input', () => { S.phase = (r.value / 1000) * TAU; r.style.setProperty('--v', r.value / 10 + '%'); S.playing = false; mark(); stopAuto(); needs = true; });
      ui.ctx._r = r;
    } else if (m === 'exploded' || m === 'joint') {
      ui.ctx.innerHTML = `<span class="what">${m === 'exploded' ? 'Pull apart' : 'Open the joint'}</span><input type="range" id="cR" min="0" max="1000" aria-label="${m === 'exploded' ? 'How far the panels are pulled apart' : 'How far the joint is opened'}"><span class="sub long">${m === 'exploded' ? '20 hexagons, 12 pentagons, 90 seams' : 'Two hexagons and a pentagon meet at each of the 60 corners'}</span>`;
      const r = $('#cR'); setRange(r, S.sliders[m]);
      r.addEventListener('input', () => { S.sliders[m] = r.value / 1000; r.style.setProperty('--v', r.value / 10 + '%'); applyTargets(); });
    } else if (m === 'panel') {
      ui.ctx.innerHTML = `<div class="chips" role="group" aria-label="Which panel">${[['hex', 'Hexagon'], ['pent', 'Pentagon'], ['dock', 'Docking']].map(([k, n]) => `<button data-k="${k}" class="${S.panelKind === k ? 'on' : ''}">${n}</button>`).join('')}</div><span class="what">Layers</span><input type="range" id="cR" min="0" max="1000" aria-label="How far the layers are separated">`;
      const r = $('#cR'); setRange(r, S.sliders.panel);
      r.addEventListener('input', () => { S.sliders.panel = r.value / 1000; r.style.setProperty('--v', r.value / 10 + '%'); applyTargets(); });
      ui.ctx.firstChild.addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (!b || b.dataset.k === S.panelKind) return; S.panelKind = b.dataset.k; setMode('panel', { face: bestFace(S.panelKind) }); });
    } else {
      ui.ctx.innerHTML = `<div class="chips" role="group" aria-label="Places to stand">${STOPS.map((s, i) => `<button data-s="${i}" class="${S.stop === i ? 'on' : ''}">${esc(s.name)}</button>`).join('')}</div>`;
      ui.ctx.firstChild.addEventListener('click', (e) => { const b = e.target.closest('[data-s]'); if (!b) return; S.stop = +b.dataset.s; for (const c of ui.ctx.firstChild.children) c.classList.toggle('on', c === b); fly(viewFor('interior'), 1.4); });
    }
  }
  ui.tabs.addEventListener('click', (e) => { const b = e.target.closest('[data-mode]'); if (b) { stopAuto(); setMode(b.dataset.mode); } });
  addEventListener('hashchange', () => { const m = location.hash.slice(1); if (MODES.includes(m) && m !== S.mode) setMode(m); });

  // ------------------------------------------------------------ labels
  // A label sits on a point of a real part: the model finds the corner of the part nearest to a guessed position and
  // follows it as the model is pulled apart. So the labels stay on their parts whatever model file is loaded.
  let labels = [];
  const fp = (fi, x, y, z, travel) => (o) => model.facePoint(fi, x, y, z, travel || 0, o);
  const ep = (ei, x, y, z) => (o) => model.edgePoint(ei, x, y, z, o);
  const rest = (fi, x, y, z) => new V3(x, y, z).applyMatrix4(faces[fi].M0);          // a point in a panel's own frame, model at rest
  function labelDefs() {
    const m = S.mode, d = [];
    const on = (def, re, key, guess) => { const a = model.anchor(re, key, guess); if (a) d.push({ ...def, cls: re, cands: [a] }); };
    const each = (def, re, key, guess) => { const a = model.anchorEach(re, key, guess); if (a.length) d.push({ ...def, cls: re, cands: a }); };
    if (m === 'exterior' || m === 'exploded') {
      d.push({ part: 'shell', facing: 1, cands: verts.filter((v) => v.p.y > 2).map((v) => (o) => o.copy(v.p).add(model.fOff[v.faces[0]])) });
      d.push({ part: 'L1', text: 'Glass hexagon', facing: 1, cands: model.hexIdx.map((fi) => fp(fi, 1.125, 0.65, 0.037)) });
      if (model.pentIdx.length) each({ part: 'solar', text: 'Solar pentagon', facing: 1 }, /SolarArray/, model.pentIdx[0], rest(model.pentIdx[0], 0.5, 0.36, 0.3));
      on({ part: 'dock', text: 'Transfer lock' }, /TransferLock/, model.dockIdx[0], rest(model.dockIdx[0], 0.57, 0.57, 1.1));
      if (m === 'exploded') {
        d.push({ part: 'mast', cands: [(o) => o.set(0, 2.6, 0), (o) => o.set(0, -2.6, 0)], minor: 1 });
        if (pods.length) each({ part: 'pod', minor: 1 }, /^Pod_Shell/, 0, podPt(pods[0], -0.2, 0.8, 0));
      } else {
        d.push({ part: 'bolt', text: 'Bolted seam', facing: 1, cands: edges.map((e) => ep(e.i, 0.3, 0, 0.012)), minor: 1 });
        d.push({ part: 'block', text: 'Corner joint', facing: 1, cands: verts.filter((v) => v.p.y <= 2).map((v) => (o) => o.copy(v.p)), minor: 1 });
      }
    } else if (m === 'panel') {
      const f = faces[S.face], fi = f.i, hex = f.kind === 'hex', R = hex ? 2.0 : 1.6;
      const sd = new V3().crossVectors(new V3(0, 1, 0), f.n); if (sd.lengthSq() < 0.01) sd.set(1, 0, 0); sd.normalize(); const upv = new V3().crossVectors(f.n, sd).normalize();
      // a guess given as the view shows the panel: up the screen, toward the camera's side, and outward from the panel centre
      const at = (a, b, z) => f.c.clone().addScaledVector(upv, a).addScaledVector(sd, b).addScaledVector(f.n, z);
      if (hex) {
        on({ part: 'L1', col: -1 }, /^Window_L1/, fi, at(0.9, 1.35, 0.034)); on({ part: 'L4', col: -1, minor: 1 }, /^Window_L4/, fi, at(0.3, 1.35, 0.018));
        on({ part: 'L5', col: -1, minor: 1 }, /^Window_L5/, fi, at(-0.3, 1.35, 0.014)); on({ part: 'L6', col: -1, minor: 1 }, /^Window_L6/, fi, at(-0.9, 1.35, 0.004));
        on({ part: 'L7' }, /Panes_L7/, fi, at(-1.2, 0.6, -0.19)); on({ part: 'clamp', minor: 1 }, /PaneClamps/, fi, at(0.5, 0.85, -0.215));
      } else if (f.dock) {
        on({ part: 'dock', text: 'Transfer lock', col: -1 }, /TransferLock/, fi, at(0.6, 0.5, 1.0)); on({ part: 'dock', text: 'Docking ring', col: -1, minor: 1 }, /DockingRing/, fi, at(-0.3, 0.6, 1.7));
        on({ part: 'dock', text: 'Hatch ring', minor: 1 }, /HatchRing/, fi, at(0.5, 0.4, -0.2)); on({ part: 'dock', text: 'Inner hatch', minor: 1 }, /Hatches.*:inner/, fi, at(-0.2, 0.3, -0.36));
      } else {
        on({ part: 'solar', col: -1 }, /SolarArray/, fi, at(0.7, 0.9, 0.3)); on({ part: 'shield', col: -1 }, /ShieldPack/, fi, at(0.0, 0.9, 0.2)); on({ part: 'solar', text: 'Blanket', col: -1, minor: 1 }, /Blanket/, fi, at(-0.7, 0.9, 0.1));
      }
      if (!hex) on({ part: 'pentplate', text: 'Closure plate' }, /ClosurePlates/, fi, at(-0.9, 0.5, -0.18));
      on({ part: 'node', col: -1, minor: !hex }, /_NodeStarPlates$/, fi, at(0.1, 0.55 * R, 0.012));
      on({ part: 'frame' }, /_Frame$/, fi, at(-0.35 * R, 0.95 * R, -0.09)); on({ part: 'block' }, /CornerBlocks/, fi, at(0.6 * R, 0.8 * R, -0.2));
      on({ part: 'mainrib' }, /MainRibs/, fi, at(0.25 * R, 0.5 * R, -0.4)); on({ part: 'secrib' }, /SecondaryRibs/, fi, at(-0.45 * R, 0.5 * R, -0.18));
      on({ part: 'brace', minor: 1 }, /RibBraces/, fi, at(0.2 * R, 0.3 * R, -0.3)); on({ part: 'hub', minor: 1 }, /_Hub$/, fi, at(0, 0.2, -0.4));
      if (model.perchIdx.includes(fi)) on({ part: 'perch' }, /WindowPerch_Ring/, fi, at(0.3, 0.4, -0.54));
      if (model.ghIdx.includes(fi)) on({ part: 'greenhouse' }, /Greenhouse_Planters/, fi, at(0.3, 0.6, -0.5));
      if (model.svcIdx.includes(fi)) on({ part: 'service' }, /ServicePanel_Panels/, fi, at(0.3, 0.6, -0.42));
      // the seams of this panel, the two nearest the camera's side
      const near = [...f.edges].sort((a, b) => t1.copy(edges[b].mid).sub(f.c).dot(sd) - t2.copy(edges[a].mid).sub(f.c).dot(sd));
      on({ part: 'bolt' }, /SeamBolts/, near[0], edges[near[0]].mid); on({ part: 'seal', minor: 1 }, /Seal_Butyl/, near[1], edges[near[1]].mid);
      on({ part: 'hardpoint', minor: 1 }, /Lug|Clevis/, near[1], t3.copy(verts[edges[near[1]].v[0]].p).lerp(verts[edges[near[1]].v[1]].p, 0.25).clone());
    } else if (m === 'joint') {
      const v = verts[S.vert], vi = v.i, [e0, e1, e2] = v.edges, pent = v.faces.find((q) => faces[q].kind === 'pent'), hex = v.faces.find((q) => faces[q].kind === 'hex'), rad0 = v.p.clone().normalize();
      const along = (ei, dist, depth) => { const e = edges[ei], o = verts[e.v[0] === vi ? e.v[1] : e.v[0]].p; return o.clone().sub(v.p).normalize().multiplyScalar(dist).add(v.p).addScaledVector(rad0, -depth); };
      const into = (fi, dist, depth) => faces[fi].c.clone().sub(v.p).normalize().multiplyScalar(dist).add(v.p).addScaledVector(faces[fi].n, -depth);
      on({ part: 'block' }, /CornerBlocks/, hex, into(hex, 0.2, 0.05));
      on({ part: 'tie' }, /^NODE_Tie_/, vi * 3, v.p.clone().addScaledVector(rad0, -0.13));
      on({ part: 'bolt' }, /SeamBolts/, e1, along(e1, 0.55, 0.058)); on({ part: 'seal' }, /Seal_Butyl/, e2, along(e2, 0.6, 0.025));
      on({ part: 'hardpoint', minor: 1 }, /Lug|Clevis/, e0, along(e0, 0.5625, 0.076));
      on({ part: 'frame', minor: 1 }, /_Frame$/, hex, along(e0, 0.75, 0.0)); on({ part: 'mainrib', minor: 1 }, /MainRibs/, hex, into(hex, 0.75, 0.0));
      on({ part: 'node', minor: 1 }, /_NodeStarPlates$/, hex, into(hex, 1.0, 0));
      if (pent !== undefined && !faces[pent].dock) on({ part: 'solar', minor: 1 }, /SolarArray/, pent, into(pent, 0.9, -0.3));
    } else {
      // rings of candidate points on every hexagon, so that one of them is in view wherever the visitor looks
      const ring = (def, re, r, a0, z) => { const fi0 = model.hexIdx[0], cands = []; for (let k = 0; k < 6; k++) cands.push(...model.anchorEach(re, fi0, rest(fi0, r * Math.cos(a0 + (k * TAU) / 6), r * Math.sin(a0 + (k * TAU) / 6), z))); if (cands.length) d.push({ ...def, cls: re, cands }); };
      d.push({ part: 'mast', front: 1, cands: [0.95, -0.95, 2.3, -2.3, 3.5, -3.5].map((y) => (o) => { const l = Math.hypot(camPos.x, camPos.z) || 1; return o.set((0.3 * camPos.x) / l, y, (0.3 * camPos.z) / l); }) });
      d.push({ part: 'drinks', front: 1, cands: [0, 1, 2, 3, 4, 5].map((k) => (o) => o.set(0.66 * Math.cos((k * TAU) / 6), 0.3, 0.66 * Math.sin((k * TAU) / 6))) });
      // five points round each pod's shell, so that one of them faces the visitor
      if (pods.length) { const cands = [[-0.2, 0.81, 0], [-0.2, -0.81, 0], [-0.2, 0, 0.75], [-0.2, 0, -0.75], [-0.72, 0, 0]].flatMap((q) => model.anchorEach(/^Pod_Shell/, 0, podPt(pods[0], q[0], q[1], q[2]))); if (cands.length) d.push({ part: 'pod', front: 1, cls: /^Pod_Shell/, cands }); }
      if (model.ghIdx.length) each({ part: 'greenhouse', front: 1 }, /Greenhouse_Planters/, model.ghIdx[0], rest(model.ghIdx[0], 0, 0, -0.6));
      if (model.svcIdx.length) each({ part: 'service', front: 1, minor: 1 }, /ServicePanel_Panels/, model.svcIdx[0], rest(model.svcIdx[0], 0.3, 0.2, -0.42));
      if (model.perchIdx.length) each({ part: 'perch', front: 1, near: 0.45 }, /WindowPerch_Ring/, model.perchIdx[0], rest(model.perchIdx[0], 0, 0.466, -0.54));
      on({ part: 'dock', text: 'Hatch to the transfer lock', front: 1 }, /Hatches.*:inner/, model.dockIdx[0], rest(model.dockIdx[0], 0, 0.3, -0.4));
      ring({ part: 'L7', front: 1, far: 5.5, minor: 1 }, /^HEX_Panes_L7/, 1.0, TAU / 12, -0.2);
      ring({ part: 'mainrib', front: 1, far: 5.5, minor: 1 }, /^HEX_MainRibs/, 1.0, 0, -0.4);
      ring({ part: 'secrib', front: 1, far: 5.5, minor: 1 }, /^HEX_SecondaryRibs/, 0.974, TAU / 12, -0.19);
      ring({ part: 'clamp', front: 1, far: 3.2, minor: 1 }, /^HEX_PaneClamps/, 0.974, TAU / 12 + 0.3, -0.215);
      on({ part: 'rail', front: 1, minor: 1 }, /Handrails_white/, 0, dockF.c.clone().multiplyScalar(0.5));
    }
    return d;
  }
  function buildLabels() {
    ui.labels.textContent = '';
    labels = labelDefs().map((d) => { const el = document.createElement('div'); el.className = 'lab'; el.innerHTML = '<s></s><i></i><button type="button"></button>';
      const [line, dot, btn] = el.children, L = { ...d, el, line, dot, btn, cur: new V3(), k: -1, w: 120, sx: 0, sy: 0, ly: 0, vis: true }; btn.textContent = d.text || (PARTS[d.part] || PARTS.other).name;
      // a label on a piece of the model selects that very piece; a label on a bare point looks along the line of sight
      btn.addEventListener('click', () => { stopAuto(); const c = L.cands[L.k]; let hit = c && c.item && c.item.part === L.part ? model.hitOf(c.item, c.inst, L.cur.clone()) : null;
        if (!hit) { camera.getWorldPosition(camPos); raycaster.set(camPos, t1.copy(L.cur).sub(camPos).normalize()); const hits = model.pick(raycaster); hit = (L.cls && hits.find((h) => h.part === L.part && L.cls.test(h.item.cls))) || hits.find((h) => h.part === L.part); }
        select(hit || null, L.part); });
      ui.labels.appendChild(el); return L; });
    measureLabels();
  }
  function measureLabels() { for (const L of labels) { L.el.style.display = ''; } for (const L of labels) L.w = L.btn.offsetWidth || 120; for (const L of labels) { L.el.style.display = 'none'; L.vis = false; } needs = true; }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureLabels);
  // inside, a label is dropped when a pod or the mast stands between the eye and its anchor
  function hidden(p) {
    t2.copy(p).sub(camPos); const len = t2.length() - 0.25; if (len <= 0) return false; t2.normalize();
    for (const pd of pods) { const c = t3.set(-0.21, 0, 0).applyMatrix4(pd.M); if (c.distanceToSquared(camPos) < 0.6) continue;
      const t = clamp(c.sub(camPos).dot(t2), 0, len); if (c.addScaledVector(t2, -t).lengthSq() < 0.74) return true; }
    const a = t2.x * t2.x + t2.z * t2.z;
    if (a > 1e-6) { const t = clamp(-(camPos.x * t2.x + camPos.z * t2.z) / a, 0, len), x = camPos.x + t2.x * t, z = camPos.z + t2.z * t, y = camPos.y + t2.y * t; if (x * x + z * z < 0.11 && Math.abs(y) < 4.85) return true; }
    return false;
  }
  function putLabel(L, bx, ly, ex) {
    L.dot.style.transform = `translate(${L.sx.toFixed(1)}px,${L.sy.toFixed(1)}px)`;
    const dx = ex - L.sx, dy = ly - L.sy;
    L.line.style.width = Math.hypot(dx, dy).toFixed(1) + 'px'; L.line.style.transform = `translate(${L.sx.toFixed(1)}px,${L.sy.toFixed(1)}px) rotate(${Math.atan2(dy, dx).toFixed(4)}rad)`;
    L.btn.style.transform = `translate(${bx.toFixed(1)}px,${ly.toFixed(1)}px) translate(0,-50%)`;
    const on = !!(S.sel && S.sel.part === L.part); if (L.on !== on) { L.el.classList.toggle('on', on); L.on = on; }
    if (L.vis !== true) { L.el.style.display = ''; L.vis = true; }
  }
  function updateLabels() {
    const show = S.labels && !flight && !xrOn && model.state.ip === T.ip, W = innerWidth, H = innerHeight, narrow = W < 700, inside = S.mode === 'interior', vis = [];
    for (const L of labels) {
      let best = -1, bs = -9;
      if (show && !(narrow && L.minor)) for (let k = 0; k < L.cands.length; k++) {
        L.cands[k](t1); let s = 1;
        if (L.facing) s = t2.copy(t1).normalize().dot(t3.copy(camPos).sub(t1).normalize());
        else if (L.front) {
          t2.copy(t1).sub(camPos); const dist = t2.length(), a = t2.dot(fwd) / (dist || 1); s = -9;
          if (dist > (L.near || 0.7) && dist < (L.far || 9) && a > 0.5) { t3.copy(t1).project(camera); if (Math.abs(t3.x) < 0.8 && t3.y < 0.62 && t3.y > -0.5 && !hidden(t1)) s = 2 - dist * 0.16 + a * 0.5 + (k === L.k ? 0.12 : 0); }
        }
        if (k === L.k) s += 0.07; if (s > bs) { bs = s; best = k; }
      }
      const ok = best >= 0 && bs > (L.facing ? 0.3 : L.front ? 0 : -9);
      if (ok) { L.k = best; L.cands[best](L.cur); t1.copy(L.cur).project(camera); }
      if (!ok || t1.z > 1 || Math.abs(t1.x) > 0.97 || t1.y > 0.86 || t1.y < -0.7) { if (L.vis !== false) { L.el.style.display = 'none'; L.vis = false; } continue; }
      L.sx = (t1.x * 0.5 + 0.5) * W; L.sy = (-t1.y * 0.5 + 0.5) * H; vis.push(L);
    }
    if (!vis.length) return;
    if (inside) {      // tags beside their anchors, pushed apart where they would collide
      const placed = []; vis.sort((a, b) => a.sy - b.sy);
      for (const L of vis) { const left = L.sx > W * 0.64; let bx = left ? L.sx - 26 - L.w : L.sx + 26, by = L.sy - 46;
        for (let n = 0; n < 8; n++) { const hit = placed.find((r) => bx < r.x + r.w + 6 && bx + L.w + 6 > r.x && by < r.y + 32 && by + 32 > r.y); if (!hit) break; by = hit.y + 35; }
        placed.push({ x: bx, y: by, w: L.w }); putLabel(L, bx, by + 15, left ? bx + L.w : bx); }
      return;
    }
    // callouts in a column each side of the object, in the order of their anchors
    const wide = W > 820, regL = wide && !ui.drawer.hidden ? 468 : 8, regR = wide && !ui.card.hidden ? W - 420 : W - 8;
    t1.copy(controls.target).project(camera); const cx = (t1.x * 0.5 + 0.5) * W;
    const objR = { exterior: 6.4, exploded: 6.4 + SHELL_TRAVEL * model.state.shellEx * 0.85, panel: 2.6, joint: 0.8 }[S.mode] || 6;
    const rho = (objR / Math.max(0.1, camPos.distanceTo(controls.target)) / Math.tan(rad(camera.fov) / 2)) * (H / 2);
    const top = 84, bot = H - (narrow ? 200 : 180), gap = 37;
    for (const leftSide of [true, false]) {
      const list = vis.filter((L) => (L.col ? L.col < 0 : L.sx < cx) === leftSide).sort((a, b) => a.sy - b.sy);
      let y = top; for (const L of list) { L.ly = Math.max(L.sy - 18, y); y = L.ly + gap; }
      let lim = bot; for (let i = list.length - 1; i >= 0; i--) { if (list[i].ly > lim) list[i].ly = lim; lim = list[i].ly - gap; }
      for (const L of list) {
        if (leftSide) { const edge = Math.max(regL + L.w, Math.min(cx - rho - 22, L.sx - 44)); putLabel(L, edge - L.w, L.ly, edge); }
        else { const edge = Math.min(regR - L.w, Math.max(cx + rho + 22, L.sx + 44)); putLabel(L, edge, L.ly, edge); }
      }
    }
  }

  // ------------------------------------------------------------ pointer, keys, stick
  const ptr = new Map(); let down = null, hover = null, pinch = 0;
  function stopAuto() { if (auto) { auto = false; controls.autoRotate = false; } }
  const cv = ui.canvas;
  cv.addEventListener('pointerdown', (e) => { stopAuto(); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); down = ptr.size === 1 ? { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId } : null; pinch = 0;
    if (camKind === 'fly') { try { cv.setPointerCapture(e.pointerId); } catch { /* gone */ } } cv.classList.add('drag'); ui.tip.style.transform = 'translate(-999px,-999px)'; hover = null; });
  cv.addEventListener('pointermove', (e) => {
    const p = ptr.get(e.pointerId);
    if (!p) { if (e.pointerType === 'mouse') hover = { x: e.clientX, y: e.clientY }; return; }
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (camKind !== 'fly' || flight) return;
    if (ptr.size === 1) { const k = e.pointerType === 'mouse' ? 0.0030 : 0.0042; yaw += dx * k; pitch = clamp(pitch + dy * k, -1.45, 1.45); needs = true; }
    else if (ptr.size === 2) { const [a, b] = [...ptr.values()], dd = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) { camera.getWorldDirection(t1); vel.addScaledVector(t1, (dd - pinch) * 0.03); } pinch = dd; needs = true; }
  });
  const up = (e) => { const had = ptr.delete(e.pointerId); if (!ptr.size) cv.classList.remove('drag'); pinch = 0;
    if (had && e.type === 'pointerup' && down && down.id === e.pointerId && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 7 && performance.now() - down.t < 700) click(e.clientX, e.clientY); down = null; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('pointerleave', () => { hover = null; ui.tip.style.transform = 'translate(-999px,-999px)'; cv.classList.remove('hot'); });
  cv.addEventListener('wheel', (e) => { stopAuto(); if (camKind !== 'fly' || flight) return; e.preventDefault(); camera.getWorldDirection(t1); vel.addScaledVector(t1, -Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY), 120) * 0.012); needs = true; }, { passive: false });
  addEventListener('keydown', (e) => { if (e.target.closest && e.target.closest('input,textarea')) return; if (e.key === 'Escape') { if (S.sel) select(null); else if (!ui.drawer.hidden) closeDrawer(); return; } keys[e.code] = true; if (camKind === 'fly') needs = true; });
  addEventListener('keyup', (e) => { keys[e.code] = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  { const knob = ui.stick.firstElementChild; let id = null;
    const set = (e) => { const r = ui.stick.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2), l = Math.max(1, Math.hypot(x, y)); stick.x = x / l; stick.y = -y / l; knob.style.transform = `translate(${stick.x * 35}px,${-stick.y * 35}px)`; needs = true; };
    ui.stick.addEventListener('pointerdown', (e) => { id = e.pointerId; ui.stick.setPointerCapture(id); set(e); e.preventDefault(); });
    ui.stick.addEventListener('pointermove', (e) => { if (e.pointerId === id) set(e); });
    const end = (e) => { if (e.pointerId !== id) return; id = null; stick.x = stick.y = 0; knob.style.transform = ''; };
    ui.stick.addEventListener('pointerup', end); ui.stick.addEventListener('pointercancel', end); }

  const right = new V3(), want = new V3();
  function stepFly(dt) {
    const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) + stick.y, r = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x, u = (keys.KeyE || keys.Space ? 1 : 0) - (keys.KeyQ ? 1 : 0);
    camera.rotation.set(pitch, yaw, 0, 'YXZ'); camera.updateMatrixWorld();
    camera.getWorldDirection(fwd); right.crossVectors(fwd, camera.up).normalize();
    const sp = keys.ShiftLeft || keys.ShiftRight ? 3.2 : 1.6;
    want.set(0, 0, 0).addScaledVector(fwd, f * sp).addScaledVector(right, r * sp); want.y += u * sp;
    const moving = f || r || u;
    if (moving) vel.lerp(want, 1 - Math.exp(-dt * 7)); else vel.multiplyScalar(Math.exp(-dt * 4.5));
    if (vel.lengthSq() < 1e-5) { vel.set(0, 0, 0); return moving; }
    const p = camera.position; p.addScaledVector(vel, dt);
    if (p.length() > 4.45) p.setLength(4.45);
    const rr = Math.hypot(p.x, p.z), lim = p.y > -0.4 && p.y < 0.7 ? 0.95 : 0.7;
    if (rr < lim && Math.abs(p.y) < 4.9) { const k = lim / Math.max(rr, 1e-3); p.x = rr < 1e-3 ? lim : p.x * k; p.z *= k; }
    return true;
  }

  // ------------------------------------------------------------ light, shadows, quality
  function setShadows(on) {
    on = on && !xrOn; if (on === shadowOn) return; shadowOn = on;
    renderer.shadowMap.enabled = on; sun.castShadow = on; renderer.shadowMap.needsUpdate = true;
    scene.traverse((o) => { if (o.material) for (const m of Array.isArray(o.material) ? o.material : [o.material]) m.needsUpdate = true; });
    needs = true;
  }
  let shadowHalf = 0, shadowPhase = -9;
  function applyLight(stateChanged) {
    const phaseCh = S.phase !== lastPhase; if (phaseCh) { space.setPhase(S.phase); lastPhase = S.phase; }
    const s = space.state, studio = S.mode === 'panel' || S.mode === 'joint';
    if (studio) {
      // An opened panel or corner is lit like an object on a bench, whatever the orbit is doing: a key light over the
      // viewer's left shoulder and a weak fill from the camera. The backdrop keeps the orbit's light.
      t1.setFromMatrixColumn(camera.matrixWorld, 2).multiplyScalar(0.7).addScaledVector(t2.setFromMatrixColumn(camera.matrixWorld, 0), -0.45).addScaledVector(t3.setFromMatrixColumn(camera.matrixWorld, 1), 0.56).normalize();
      lookTarget(sun.target.position); sun.position.copy(sun.target.position).addScaledVector(t1, 40); sun.intensity = 2.3; sun.color.setRGB(1, 0.985, 0.96);
      hemi.intensity = 0.15; scene.environmentIntensity = 0.5; head.intensity = 0.3; model.sunInside.value = 1;
    } else {
      model.sunInside.value = SUN_THROUGH_GLASS;
      sun.target.position.set(0, 0, 0); sun.position.copy(space.sunDir).multiplyScalar(40); sun.intensity = 3.4 * s.sun; sun.color.setRGB(1, 1 - s.warm * 0.3, 1 - s.warm * 0.62);
      hemi.intensity = 0.06 + 0.5 * s.day; scene.environmentIntensity = 0.05 + 1.0 * s.day;
      head.intensity = (0.1 + 0.5 * (1 - s.sun)) * clamp((camPos.length() - 4.9) / 1.2, 0, 1);
    }
    sun.target.updateMatrixWorld();
    for (const m of model.inner) m.envMapIntensity = scene.environmentIntensity * CABIN_SHARE;
    const ip = model.state.ip, night = 0.55 + 1.15 * (1 - s.sun); for (const l of cabin) l.intensity = l.userData.base * ip * night;
    bounce.intensity = ip * (0.2 + 0.55 * s.sun);
    if (shadowOn) {
      // the shadows are drawn again when the sun has moved by a ninth of a degree, when the model moves, and with the bench light
      const h = studio ? 4.6 : 7.5 + SHELL_TRAVEL * model.state.shellEx; let redo = stateChanged || studio || Math.abs(S.phase - shadowPhase) > 0.002;
      if (h !== shadowHalf) { shadowHalf = h; const c = sun.shadow.camera; c.left = -h; c.right = h; c.top = h; c.bottom = -h; c.updateProjectionMatrix(); redo = true; }
      if (redo) { renderer.shadowMap.needsUpdate = true; shadowPhase = S.phase; }
    }
    if (ctxSun) { const txt = s.sun > 0.5 ? 'In sunlight' : 'In Earth’s shadow'; if (ctxSun.textContent !== txt) ctxSun.textContent = txt; if (S.playing && ui.ctx._r && document.activeElement !== ui.ctx._r) setRange(ui.ctx._r, S.phase / TAU); }
  }
  // How much of the model is drawn: 0 is the main structure, 3 is every bolt, nut and washer. An opened panel or corner
  // is always drawn in full, because only one or three panels are on screen. `detailCap` steps down on a slow device.
  const DETAILS = [0, 1, 1.5, 2, 3]; let detailCap = 3;
  function detailLevel(r) {
    if (S.mode === 'panel' || S.mode === 'joint') return 3;
    const d = xrOn ? (r < 5.3 ? 1 : 0) : tier() === 'low' ? (r < 5.3 ? 1.5 : r < 9 ? 1 : 0) : r < 6.6 ? 3 : r < 14 ? 2 : 1;
    return Math.min(d, detailCap);
  }
  function nearFor(r) {
    if (flight) return 0.05;
    if (S.mode === 'panel' || S.mode === 'joint') return clamp(camPos.distanceTo(controls.target) * 0.03, 0.01, 0.3);
    if (r < 6.2) return 0.03;
    return clamp(r - 8.4 - SHELL_TRAVEL * model.state.shellEx, 0.05, 6);
  }

  // ------------------------------------------------------------ frame loop
  let last = 0, lastRender = 0, ema = 16, slow = 0, fast = 0, frames = 0;
  function resize() { const w = innerWidth, h = innerHeight; if (!xrOn) renderer.setSize(w, h, false); camera.aspect = w / h; if (!flight) camera.fov = fovFor(S.mode); camera.updateProjectionMatrix(); setShift(); needs = true; }
  addEventListener('resize', resize);
  function frame(ms) {
    const now = ms / 1000, dt = Math.min(0.05, Math.max(0, now - last)); last = now;
    let dirty = needs || xrOn; needs = false;
    if (S.playing && S.mode !== 'panel' && S.mode !== 'joint') { S.phase = (S.phase + (dt * TAU) / 150) % TAU; dirty = true; }
    const ch = stepState(dt); if (ch) { model.update(); dirty = true; }
    if (!xrOn) {
      if (flight) { stepFlight(dt); dirty = true; }
      else if (camKind === 'fly') { if (stepFly(dt) || dirty) dirty = true; }
      else if (controls.enabled && controls.update()) dirty = true;
      if (Math.abs(shift.tx - shift.x) + Math.abs(shift.ty - shift.y) > 0.5) { const k = reduced ? 1 : 1 - Math.exp(-dt * 9); shift.x += (shift.tx - shift.x) * k; shift.y += (shift.ty - shift.y) * k; dirty = true; }
      else if (shift.x !== shift.tx || shift.y !== shift.ty) { shift.x = shift.tx; shift.y = shift.ty; dirty = true; }
    } else XR.update(dt);
    if (hover && !ptr.size && !flight && !xrOn) doHover();
    if (!dirty) return;
    camera.updateMatrixWorld(); camera.getWorldPosition(camPos); camera.getWorldDirection(fwd);
    const r = camPos.length();
    applyLight(ch);
    space.root.position.copy(camPos);
    if (!xrOn) {
      const n = nearFor(r); if (Math.abs(n - camera.near) > 1e-4) camera.near = n;
      const w = innerWidth, h = innerHeight; if (shift.x || shift.y) camera.setViewOffset(w, h, shift.x, shift.y, w, h); else if (camera.view) camera.clearViewOffset(); camera.updateProjectionMatrix();
    }
    const inside = S.mode === 'panel' ? t1.copy(camPos).sub(faces[S.face].c).dot(faces[S.face].n) < 0 : r < 5.0;
    model.setView(detailLevel(r), S.mode === 'panel' || model.state.layerEx > 0, inside);
    { const g = scene.environmentIntensity * (S.mode === 'panel' || S.mode === 'joint' ? GLASS_BENCH : inside ? GLASS_INSIDE : 1); for (const m of model.glass) m.envMapIntensity = g; }   // seen from the cabin, a pane mirrors the cabin, not the open sky
    updateLabels();
    renderer.render(scene, camera);
    frames++;
    if (!xrOn && !fixedPR) { const d = ms - lastRender; if (d < 120) { ema += (d - ema) * 0.1; if (ema > 27) { slow++; fast = 0; } else if (ema < 13.5) { fast++; slow = 0; } else slow = fast = 0;
      if (slow > 45 && prScale > 0.5) { prScale *= 0.84; slow = 0; applyPR(); }
      else if (slow > 45 && detailCap > 0) { detailCap = DETAILS[Math.max(0, DETAILS.indexOf(detailCap) - 1)]; slow = 0; needs = true; }
      else if (fast > 300 && prScale < 1) { prScale = Math.min(1, prScale * 1.1); fast = 0; applyPR(); } } }
    lastRender = ms;
  }
  let hoverKey = '';
  function doHover() {
    const h = hover; hover = null; setRay(h.x, h.y); const hits = model.pick(raycaster), hit = hits.length ? hits[choose(hits)] : null;
    cv.classList.toggle('hot', !!hit);
    if (!hit) { ui.tip.style.transform = 'translate(-999px,-999px)'; hoverKey = ''; return; }
    const tipKey = hit.part + '/' + (hit.info ? hit.info.name : '');
    if (hoverKey !== tipKey) { hoverKey = tipKey; ui.tip.textContent = hit.part in PARTS && hit.part !== 'other' ? PARTS[hit.part].name : (hit.info && hit.info.name) || PARTS.other.name; }
    ui.tip.style.transform = `translate(${Math.min(h.x + 14, innerWidth - ui.tip.offsetWidth - 8)}px,${h.y + 18}px)`;
  }

  // ------------------------------------------------------------ VR
  XR = initXR({ renderer, scene, camera, rig, model, button: ui.bVR, PARTS, STATUS, DRAWN, STOPS, getMode: () => S.mode, getStop: () => S.stop, setMode, sliders: S.sliders, applyTargets,
    pick: (ray) => { const hits = model.pick(ray); return hits.length ? hits[choose(hits)] : null; }, select: (hit) => (hit ? select(hit) : select(null)),
    onSession: (on) => { xrOn = on; document.body.classList.toggle('xr', on); if (on) { flight = null; controls.enabled = false; camera.clearViewOffset(); setShadows(false); } else { rig.position.set(0, 0, 0); rig.quaternion.identity(); rig.updateMatrixWorld(true); camera.fov = fovFor(S.mode); applyPR(); resize(); camKind = 'orbit'; setMode(S.mode === 'interior' ? 'exterior' : S.mode); setShadows(tier() === 'high'); } needs = true; } });

  // ------------------------------------------------------------ go
  applyPR(); renderer.setSize(innerWidth, innerHeight, false);
  await step('Preparing the materials', 0.8);
  setShadows(tier() === 'high');
  { // compile every material once, with everything shown, so no view hitches when first opened
    const vis = model.items.map((it) => it.mesh.visible); for (const it of model.items) it.mesh.visible = true;
    try { await renderer.compileAsync(scene, camera); } catch { /* compile on first use instead */ }
    model.items.forEach((it, i) => { it.mesh.visible = vis[i]; });
  }
  const startMode = MODES.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'exterior';
  { const v = viewFor('exterior'); camera.position.copy(v.pos).multiplyScalar(1.22); controls.target.set(0, 0, 0); camera.lookAt(0, 0, 0); camKind = 'orbit'; }
  setMode(startMode);
  controls.autoRotate = auto;
  await step('Ready', 1);
  renderer.setAnimationLoop(frame);
  ui.load.classList.add('off'); setTimeout(() => { ui.load.hidden = true; }, 700);
  document.addEventListener('visibilitychange', () => { last = performance.now() / 1000; needs = true; });

  // a small handle for testing and for the host page
  window.hcsa = { setMode, select, state: S, model, camera, controls, renderer, scene, space, fixPixelRatio: (v) => { fixedPR = v; applyPR(); }, frames: () => frames, flying: () => !!flight, settled: () => !flight && !stepStatePending(), click, render: () => { needs = true; }, stops: STOPS, detail: () => [detailLevel(camPos.length()), detailCap], xr: XR };
  function stepStatePending() { const st = model.state; if (st.shellEx !== T.shellEx || st.layerEx !== T.layerEx || st.jointEx !== T.jointEx || st.ip !== T.ip || st.fit !== T.fit) return true; for (let i = 0; i < st.fp.length; i++) if (st.fp[i] !== T.fp[i]) return true; return false; }
}
