// Loads the rebuilt Rev F model (one glTF file, used unmodified) and draws every part of it as an instanced mesh.
// Parts are recognised by the names of the file's nodes and meshes; see README.md for the contract.
// The exploded views are driven entirely by per-instance matrices, so pulling the model apart costs nothing to draw.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/GLTFLoader.js';
import { SHELL } from './shell.js';
import { buildGlazing, faceMatrix, edgeMatrix } from './geom.js';
import { woodTexture, pvTexture, boxUV } from './textures.js';

const V3 = THREE.Vector3, M4 = THREE.Matrix4;
// The Rev F model travels packed: the .glb, gzipped and then written as base64 inside a JSON file (tools/pack_model.mjs
// makes it). That is about a third of the size of the .glb, and a file type that every static host serves. The address
// of a plain .glb works here too.
export const MODEL_URL = 'models/hcsa_revF_facility.glb.json';
export const SHELL_TRAVEL = 3.2, JOINT_TRAVEL = 0.36;
export const ACCENT = 0xff4d14;
const GLASS_KEYS = ['L7', 'L6', 'L5', 'L4', 'L1'];          // inside to outside

// ---------------------------------------------------------------- how each class of part is drawn
// part: the card it opens.  mat: material.  layer: travel along the panel normal when a panel is opened, in metres,
// outward positive ([outer, inner] where a mesh holds an outer and an inner piece).  lod: the detail level from
// which it is drawn.  grp: classes highlighted together.  side: which frame of a seam it stays with.
const PANEL = [
  [/^Frame/, { part: 'frame', mat: 'frame', lod: 0, cast: 1 }],
  [/^CornerBlocks/, { part: 'block', mat: 'block', lod: 0, cast: 1 }],
  [/^MainRibs/, { part: 'mainrib', mat: 'mainrib', lod: 0, cast: 1 }],
  [/^CapAngles/, { part: 'mainrib', mat: 'cap', layer: -1.2, lod: 0 }],          // bolted on after the glass is in
  [/^RibBraces/, { part: 'brace', mat: 'node', layer: -1.2, lod: 1.5 }],
  [/^HubStarPlates/, { part: 'hub', mat: 'hub', split: 'depth', layer: [0.24, -0.24], lod: 0 }],
  [/^HatchRing/, { part: 'dock', mat: 'aluDark', lod: 0, cast: 1 }],
  [/^Hub/, { part: 'hub', mat: 'hub', lod: 0, cast: 1 }],
  [/^NodeStarPlatesInner/, { part: 'node', mat: 'node', layer: 0.2, lod: 2 }],
  [/^NodeStarPlates/, { part: 'node', mat: 'node', layer: 1.1, lod: 1 }],
  [/^NodeCores/, { part: 'node', mat: 'node', layer: 0.8, lod: 3 }],
  [/^SecondaryRibs/, { part: 'secrib', mat: 'secrib', layer: 0.46, lod: 0, cast: 1 }],
  [/^ShearTabs/, { part: 'secrib', mat: 'secrib', layer: 0.46, lod: 3 }],
  [/^PaneClamps/, { part: 'clamp', mat: 'clamp', layer: -0.84, lod: 1.5 }],
  [/^Panes/, { part: 'L7', mat: 'L7', layer: -0.5, lod: 0, glass: 'L7' }],
  [/^ClosurePlates/, { part: 'pentplate', mat: 'pentplate', layer: -0.5, lod: 0, cast: 1 }],
  [/^Blanket/, { part: 'solar', mat: 'mli', layer: 1.45, lod: 0 }],
  [/^ShieldPack/, { part: 'shield', mat: 'shield', layer: 1.65, lod: 0 }],
  [/^Standoffs/, { part: 'solar', mat: 'aluDark', layer: 1.85, lod: 1 }],
  [/^SolarSubstrate/, { part: 'solar', mat: 'alu', layer: 2.05, lod: 0, cast: 1 }],
  [/^SolarArray/, { part: 'solar', mat: 'pv', layer: 2.2, lod: 0, uv: [1.6, 1.6] }],
  [/^TransferLock/, { part: 'dock', mat: 'paint', layer: 1.0, lod: 0, cast: 1 }],
  [/^DockingRing/, { part: 'dock', mat: 'aluDark', layer: 2.0, lod: 0 }],
  [/^Hatches/, { part: 'dock', mat: 'paint', split: 'depth', layer: [1.5, -0.6], lod: 0 }]
];
const SEAM = [
  [/SeamBolts/, { part: 'bolt', mat: 'bolt', side: 'A', lod: 3 }],
  [/SeamNuts/, { part: 'bolt', mat: 'bolt', side: 'B', lod: 3 }],
  [/Seal_Butyl/, { part: 'seal', mat: 'seal', side: 'B', lod: 3, grp: 'seal' }],
  [/RTV/, { part: 'seal', mat: 'rtv', side: 'B', lod: 3, grp: 'seal' }],
  [/Lug/, { part: 'hardpoint', mat: 'hardpoint', side: 'A', lod: 2, grp: 'hp' }],
  [/Clevis/, { part: 'hardpoint', mat: 'hardpoint', side: 'B', lod: 2, grp: 'hp' }],
  [/Pins/, { part: 'hardpoint', mat: 'bolt', side: 'B', lod: 3, grp: 'hp' }]
];
const NODE = [
  [/^TieNut/, { part: 'tie', mat: 'nut', split: 'side', lod: 3, grp: 'tie' }],
  [/^TieWasher/, { part: 'tie', mat: 'nut', split: 'side', lod: 3, grp: 'tie' }],
  [/^Tie/, { part: 'tie', mat: 'tie', split: 'plane', lod: 2, grp: 'tie' }],
  [/^Dowel/, { part: 'block', mat: 'bolt', split: 'plane', lod: 3 }]
];
// interior and other fittings, by mesh name; their materials come from the file's material names
const FITTING = [
  [/^Mast_/, { part: 'mast', grp: 'mast' }],
  [/^DrinksRing_/, { part: 'drinks', grp: 'ring' }],
  [/^Pod/, { part: 'pod', grp: 'pod' }],
  [/^Greenhouse_/, { part: 'greenhouse', grp: 'gh', layer: -1.75 }],
  [/^ServicePanel_/, { part: 'service', grp: 'svc', layer: -1.75 }],
  [/^WindowPerch_/, { part: 'perch', grp: 'perch', layer: -1.7 }],
  [/^HatchSurround_/, { part: 'dock', grp: 'surround', layer: -1.0 }],
  [/^Handrails_/, { part: 'rail', grp: 'rail' }]
];
const FITTING_FINE = /Stems|GrabHandles|GripSleeves|TubeCaps|Fittings|Pod_Plants|ReadingLight|DrinkPouch|TastingCups|_Stand|FootLoop/;
const FITTING_CAST = /Mast_Wood|Pod_Shell|Planters|ServicePanel_Panels|DrinksRing_Shelf/;
const SRC_MAT = {
  Al6061_T6_satin: 'alu', Al2219_T852_block: 'block', Al7075_T7351_plate: 'node', Glass_BOROFLOAT33: 'L7', Concept_blanket: 'mli', Concept_shield_pack: 'shield', Concept_solar_cells: 'pv',
  A286_fastener: 'bolt', Inconel718_tie: 'tie', Steel_nut_washer: 'nut', Ti6Al4V_placeholder: 'hardpoint', Seal_butyl: 'seal', Seal_RTV566: 'rtv',
  Int_aluminium: 'trim', Int_wood: 'wood', Int_fabric_cream: 'cream', Int_fabric_sage: 'sage', Int_fabric_terracotta: 'terra', Int_plant_leaf: 'leafDark', Int_plant_leaf_light: 'leafLight',
  Int_soil: 'soil', Int_ceramic_cup: 'cup', Int_service_panel: 'panel', Int_service_door: 'door', Int_grip_rubber: 'rubber', Int_algae_tube: 'algae',
  Light_strip_white: 'glowWhite', Light_strip_amber: 'glowAmber', Light_strip_green: 'glowGreen', Light_strip_blue: 'glowBlue', Light_grow: 'glowGrow', Light_reading: 'glowWarm'
};
const find = (table, name) => { for (const [re, def] of table) if (re.test(name)) return def; return null; };
// "HEX_NodeStarPlatesInner" -> "Node star plates inner", "SEAM_P-14_SeamBolts" -> "Seam bolts"
function nice(name) {
  let s = name.replace(/^(HEX|PENT|DOCK|SEAM|NODE)_/, '').replace(/_(concept|placeholder|class)$/i, '').replace(/^(?:[A-Z]{1,3}-?\d+[A-Z]?|KFN\d+)_/, '');
  s = s.replace(/_/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/\s+/g, ' ').trim();
  return s.charAt(0).toUpperCase() + s.slice(1).replace(/\b([A-Z])([a-z])/g, (m, a, b) => a.toLowerCase() + b);
}

// ---------------------------------------------------------------- materials
function glassify(m, f0) {
  m.transparent = true; m.depthWrite = false;
  m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation;
  m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.OneFactor; m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
  const a = f0.toFixed(3), b = (1 - f0).toFixed(3);
  m.onBeforeCompile = (sh) => {
    // the cabin lamps are left out of the glass, so the windows do not carry lamp reflections
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace(/NUM_POINT_LIGHTS/g, '0'));
    // clear glass: the body colour fades with opacity but reflections stay at full strength
    sh.fragmentShader = sh.fragmentShader.replace('vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;',
      `float gA = diffuseColor.a;
       float gF = ${a} + ${b} * pow(1.0 - clamp(abs(dot(geometryNormal, geometryViewDir)), 0.0, 1.0), 5.0);
       vec3 outgoingLight = totalDiffuse * gA + totalSpecular + totalEmissiveRadiance;
       diffuseColor.a = 1.0 - (1.0 - gA) * (1.0 - gF);`);
  };
  m.customProgramCacheKey = () => 'glass' + a;
  return m;
}

// Two touches to the standard shader, shared by the metal and by the cabin's contents.
// satin: the mirror-like part of the light that comes straight from the sun or a lamp is capped. Sunlight that skims
//   along a rib then lands as a patch of light, not as a white streak with the grain of the shadow map in it.
// cabin: sunlight that has come in through the window stack is weaker than sunlight outside. The share is set by the
//   app and is a drawing choice, not the stack's transmission: the life support report (updated 25 Dec 2026) estimates about
//   13 % of visible light with the solar layer on, the tint clear and both pressure panes. 'depth' is for the parts of a panel, whose
//   own frame has +Y toward the cabin and the pressure pane at 0.18 to 0.20 m; 'all' is for the cabin's contents.
const SUN_INSIDE = { value: 0.45 };
const SATIN_FROM = 'reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );';
const SATIN_TO = 'reflectedLight.directSpecular += irradiance * min( BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material ), vec3( 0.3 ) );';
const SUN_FROM = 'getDirectionalLightInfo( directionalLight, directLight );';
function tune(m, o) {
  m.onBeforeCompile = (sh) => {
    const C = THREE.ShaderChunk; let f = sh.fragmentShader;
    if (o.satin) f = f.replace('#include <lights_physical_pars_fragment>', C.lights_physical_pars_fragment.replace(SATIN_FROM, SATIN_TO));
    if (o.cabin) {
      sh.uniforms.sunInside = SUN_INSIDE;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vCabin;').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvCabin = ' + (o.cabin === 'all' ? '1.0' : 'position.y') + ';');
      f = f.replace('#include <common>', '#include <common>\nuniform float sunInside;\nvarying float vCabin;')
        .replace('#include <lights_fragment_begin>', C.lights_fragment_begin.replace(SUN_FROM, SUN_FROM + '\n\t\tdirectLight.color *= mix( 1.0, sunInside, smoothstep( 0.17, 0.2, vCabin ) );'));
    }
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'hcsa' + (o.satin ? 'S' : '') + (o.cabin || '');
  return m;
}

function makeMaterials() {
  const S = (o) => new THREE.MeshStandardMaterial(o), P = (o) => new THREE.MeshPhysicalMaterial(o), B = (c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
  const D = THREE.DoubleSide;
  // soft parts of the interior: the file's own colours, lifted a little so the cabin does not go black in eclipse
  const soft = (r, g, b, rough, lift = 0.1) => S({ color: new THREE.Color().setRGB(r, g, b), metalness: 0, roughness: rough, side: D, emissive: new THREE.Color().setRGB(r * lift, g * lift, b * lift) });
  const M = {
    // structure: satin aluminium, close to the finish the model file gives it. A little diffuse response keeps the
    // sunlit patches inside the cabin from clipping to white and the shaded faces from going black.
    frame: S({ color: 0xb2b8bf, metalness: 0.62, roughness: 0.58 }),
    block: S({ color: 0x8b9199, metalness: 0.64, roughness: 0.6 }),
    mainrib: S({ color: 0xc3c8ce, metalness: 0.62, roughness: 0.58 }),
    cap: S({ color: 0xcbd0d5, metalness: 0.62, roughness: 0.55 }),
    secrib: S({ color: 0xb7bdc5, metalness: 0.62, roughness: 0.58 }),
    hub: S({ color: 0x7c838b, metalness: 0.66, roughness: 0.58 }),
    node: S({ color: 0x959da6, metalness: 0.66, roughness: 0.58, side: D }),
    clamp: S({ color: 0xcbd0d5, metalness: 0.62, roughness: 0.54 }),
    pentplate: S({ color: 0xd0d3d6, metalness: 0.5, roughness: 0.58, side: D }),
    alu: S({ color: 0xbfc5cb, metalness: 0.62, roughness: 0.46 }),
    aluDark: S({ color: 0x626870, metalness: 0.64, roughness: 0.52 }),
    paint: S({ color: 0xe2e4e6, metalness: 0.1, roughness: 0.6, side: D }),
    // joint hardware
    hardpoint: S({ color: 0x86878f, metalness: 0.9, roughness: 0.46 }),
    bolt: S({ color: 0xc3c7cc, metalness: 1, roughness: 0.3 }),
    nut: S({ color: 0x70757c, metalness: 1, roughness: 0.38 }),
    tie: S({ color: 0x9a8f7c, metalness: 1, roughness: 0.36 }),
    seal: S({ color: 0x17181a, metalness: 0, roughness: 0.82 }),
    rtv: S({ color: 0xa8402f, metalness: 0, roughness: 0.62 }),
    // pentagon exterior kit
    mli: S({ color: 0xd2a548, metalness: 0.75, roughness: 0.5, side: D }),
    shield: S({ color: 0xe4e2da, metalness: 0, roughness: 0.92, side: D }),
    pv: S({ map: pvTexture(), metalness: 0.45, roughness: 0.26, side: D }),
    // interior
    trim: S({ color: 0xc9ccd0, metalness: 0.6, roughness: 0.42, side: D }),
    wood: S({ map: woodTexture(), metalness: 0, roughness: 0.6, side: D, emissive: 0x1c130b }),
    cream: soft(0.86, 0.81, 0.72, 0.9, 0.06), sage: soft(0.42, 0.52, 0.4, 0.88, 0.06), terra: soft(0.7, 0.33, 0.2, 0.88, 0.06),
    leafDark: soft(0.1, 0.33, 0.08, 0.7, 0.12), leafLight: soft(0.26, 0.5, 0.12, 0.7, 0.12),
    soil: soft(0.1, 0.07, 0.05, 1, 0), cup: soft(0.92, 0.9, 0.85, 0.4, 0.06), panel: soft(0.88, 0.86, 0.8, 0.7, 0.06), door: soft(0.5, 0.5, 0.48, 0.7, 0.06), rubber: soft(0.05, 0.05, 0.06, 0.85, 0),
    algae: S({ color: 0x1f6b3c, emissive: 0x1d7a3f, emissiveIntensity: 0.42, metalness: 0, roughness: 0.2, side: D }),
    glowWarm: B(0xffdfae), glowGrow: B(0xf8d2e6), glowWhite: B(0xf2f1ea), glowAmber: B(0xf2a646), glowGreen: B(0x62c97a), glowBlue: B(0x5c9fe2),
    // glass: L1 fused silica outside, L7 borosilicate pressure pane; L4 to L6 are thin functional layers
    // the outer pane stands in for the reflections of the whole stack in the far views, hence its higher index
    L1: glassify(P({ color: 0xdfeaf2, metalness: 0, roughness: 0.06, opacity: 0.05, ior: 1.95, envMapIntensity: 1.2 }), 0.104),
    L4: glassify(S({ color: 0x5265d4, metalness: 0, roughness: 0.12, opacity: 0.24 }), 0.05),
    L5: glassify(S({ color: 0x70869a, metalness: 0, roughness: 0.12, opacity: 0.22 }), 0.05),
    L6: glassify(S({ color: 0xd6d1c5, metalness: 0, roughness: 0.6, opacity: 0.32 }), 0.04),
    L7: glassify(P({ color: 0xd6ead9, metalness: 0, roughness: 0.05, opacity: 0.06, ior: 1.6 }), 0.053)
  };
  for (const k of ['glowWarm', 'glowGrow', 'glowWhite', 'glowAmber', 'glowGreen', 'glowBlue']) M[k].side = D;
  for (const k of ['frame', 'block', 'mainrib', 'cap', 'secrib', 'hub', 'node', 'clamp', 'pentplate', 'alu', 'aluDark']) tune(M[k], { satin: 1, cabin: 'depth' });
  tune(M.paint, { cabin: 'depth' }); tune(M.hardpoint, { satin: 1 }); tune(M.trim, { satin: 1, cabin: 'all' });
  for (const k of ['wood', 'cream', 'sage', 'terra', 'leafDark', 'leafLight', 'soil', 'cup', 'panel', 'door', 'rubber', 'algae']) tune(M[k], { cabin: 'all' });
  M.hl = new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false, side: D });
  M.hlSoft = M.hl.clone(); M.hlSoft.opacity = 0.36;
  return M;
}

// ---------------------------------------------------------------- geometry helpers
// the separate solids of an indexed mesh: triangles joined through corners at the same position
function solids(geo) {
  const p = geo.attributes.position, idx = geo.index.array, id = new Int32Array(p.count), seen = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = Math.round(p.getX(i) * 2e4) + ',' + Math.round(p.getY(i) * 2e4) + ',' + Math.round(p.getZ(i) * 2e4);
    let w = seen.get(k); if (w === undefined) { w = seen.size; seen.set(k, w); } id[i] = w;
  }
  const par = new Int32Array(seen.size); for (let i = 0; i < par.length; i++) par[i] = i;
  const root = (x) => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
  for (let t = 0; t < idx.length; t += 3) { const a = root(id[idx[t]]); par[root(id[idx[t + 1]])] = a; par[root(id[idx[t + 2]])] = a; }
  const out = new Map();
  for (let t = 0; t < idx.length; t += 3) {
    const r = root(id[idx[t]]); let s = out.get(r); if (!s) out.set(r, s = { tris: [], c: new V3(), n: 0 });
    s.tris.push(t); for (let j = 0; j < 3; j++) { const i = idx[t + j]; s.c.x += p.getX(i); s.c.y += p.getY(i); s.c.z += p.getZ(i); s.n++; }
  }
  for (const s of out.values()) s.c.multiplyScalar(1 / s.n);
  return [...out.values()];
}
// part of a mesh as a geometry of its own: the same vertex data, its own triangle list and bounds
function subGeometry(geo, list) {
  const src = geo.index.array, n = list.reduce((s, x) => s + x.tris.length * 3, 0), idx = new (geo.attributes.position.count > 65535 ? Uint32Array : Uint16Array)(n);
  let o = 0; for (const s of list) for (const t of s.tris) { idx[o++] = src[t]; idx[o++] = src[t + 1]; idx[o++] = src[t + 2]; }
  const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(new THREE.BufferAttribute(idx, 1));
  const p = geo.attributes.position, box = new THREE.Box3(), v = new V3(); for (let i = 0; i < n; i++) box.expandByPoint(v.fromBufferAttribute(p, idx[i]));
  g.boundingBox = box; g.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
  return g;
}

// ---------------------------------------------------------------- loading
export async function fetchModel(url = MODEL_URL, onProgress) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('the model file did not load (' + url + ', status ' + res.status + ')');
  const total = +res.headers.get('content-length') || 0; let bytes;
  if (!res.body || !res.body.getReader) bytes = new Uint8Array(await res.arrayBuffer());
  else {
    const reader = res.body.getReader(), chunks = []; let got = 0;
    for (;;) { const { done, value } = await reader.read(); if (done) break; chunks.push(value); got += value.length; if (onProgress) onProgress(got, total); }
    bytes = new Uint8Array(got); let o = 0; for (const c of chunks) { bytes.set(c, o); o += c.length; }
  }
  if (!/\.json(?:[?#]|$)/i.test(url)) return bytes.buffer;          // a plain .glb
  let pack; try { pack = JSON.parse(new TextDecoder().decode(bytes)); } catch { pack = null; }
  if (!pack || pack.format !== 'glb' || pack.encoding !== 'gzip+base64' || typeof pack.data !== 'string') throw new Error('the model file is not packed as expected (' + url + ')');
  if (typeof DecompressionStream !== 'function') throw new Error('this browser is too old to unpack the model file');
  const zipped = unBase64(pack.data);
  const glb = await new Response(new Blob([zipped]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  if (pack.bytes && glb.byteLength !== pack.bytes) throw new Error('the model file did not unpack to its full size (' + glb.byteLength + ' of ' + pack.bytes + ' bytes)');
  return glb;
}
function unBase64(text) {
  if (typeof Uint8Array.fromBase64 === 'function') return Uint8Array.fromBase64(text);
  const bin = atob(text), out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

// ---------------------------------------------------------------- the model
export async function createModel(buffer) {
  const gltf = await new GLTFLoader().parseAsync(buffer, '');
  const meshDefs = gltf.parser.json.meshes || [], assoc = gltf.parser.associations;
  gltf.scene.updateMatrixWorld(true);

  const root = new THREE.Group(); root.name = 'facility';
  const interior = new THREE.Group(); interior.name = 'interior'; interior.matrixAutoUpdate = false; root.add(interior);
  const MAT = makeMaterials();
  const about = { ...(gltf.scene.children[0] ? gltf.scene.children[0].userData : {}), generator: (gltf.asset && gltf.asset.generator) || '' };

  // ---- topology (D-SHELL Rev B; the model file uses the same panel, seam and corner numbers)
  const faces = SHELL.F.map((f, i) => ({ i, id: f.id, kind: f.kind === 'HEX' ? 'hex' : 'pent', dock: false, c: new V3(...f.c), n: new V3(...f.n).normalize(), v: f.v, M0: faceMatrix(SHELL, f), edges: [] }));
  const fid = new Map(faces.map((f) => [f.id, f.i]));
  const edges = SHELL.E.map((e, i) => ({ i, v: e.v, f: e.f.map((id) => fid.get(id)), M0: edgeMatrix(SHELL, e), mid: new V3(...SHELL.V[e.v[0]]).add(new V3(...SHELL.V[e.v[1]])).multiplyScalar(0.5) }));
  const verts = SHELL.V.map((p, i) => ({ i, p: new V3(...p), faces: [], edges: [] }));
  for (const e of edges) { for (const fi of e.f) faces[fi].edges.push(e.i); for (const vi of e.v) verts[vi].edges.push(e.i); }
  for (const f of faces) for (const vi of f.v) verts[vi].faces.push(f.i);
  const F = (id) => fid.get(id);

  // ---- read the file: every use of every mesh, with the node it hangs from
  const uses = new Map(), pods = [], perches = [], warn = [];
  const t = new V3(), m = new M4(), inv = new M4();
  gltf.scene.traverse((o) => {
    const name = o.userData.name || o.name;
    if (!o.isMesh) {
      if (/^Pod-/.test(name) && o.children.length) pods.push({ name, M: o.matrixWorld.clone(), c: new V3().setFromMatrixPosition(o.matrixWorld), out: new V3().setFromMatrixColumn(o.matrixWorld, 0).normalize() });
      if (/^WindowPerch_/.test(name)) { const mm = /((?:HEX|PENT)-\d+)/.exec(name); if (mm && fid.has(mm[1])) perches.push({ face: fid.get(mm[1]), facing: o.userData.facing || '' }); }
      if (o.userData.proto === 'DOCK' && fid.has(name)) faces[fid.get(name)].dock = true;
      return;
    }
    const a = assoc.get(o), mi = a ? a.meshes : undefined; if (mi === undefined) return;
    const pud = o.parent ? o.parent.userData : {}, pname = pud.name || (o.parent ? o.parent.name : '') || '';
    let inside = false; for (let q = o.parent; q; q = q.parent) if (/^Interior/i.test(q.userData.name || q.name)) inside = true;
    let own, mm;
    if (fid.has(pname)) own = { kind: 'panel', face: fid.get(pname) };
    else if ((mm = /^SEAM-(\d+)$/.exec(pname)) && +mm[1] < edges.length) own = { kind: 'seam', edge: +mm[1] };
    else if ((mm = /^NODE-(\d+)$/.exec(pname)) && +mm[1] < verts.length) own = { kind: 'node', vert: +mm[1] };
    else if ((mm = /((?:HEX|PENT)-\d+)/.exec(pname)) && fid.has(mm[1])) own = { kind: 'fit', face: fid.get(mm[1]) };
    else own = { kind: 'world', pod: (mm = /^(Pod-[A-Za-z]*\d+)/.exec(pname) || /^(Pod-[A-Za-z]*\d+)_/.exec(name)) ? mm[1] : '' };
    const key = mi + ':' + own.kind; let u = uses.get(key);
    if (!u) uses.set(key, u = { name: (meshDefs[mi] && meshDefs[mi].name) || name, kind: own.kind, geo: o.geometry, src: o.material, inside, list: [] });
    u.list.push({ W: o.matrixWorld.clone(), ud: o.userData, pud, own });
  });
  if (!faces.some((f) => f.dock)) faces[F('PENT-01')].dock = true;
  pods.sort((a, b) => (a.name < b.name ? -1 : 1));
  // the file and the topology table must describe the same shell
  for (const u of uses.values()) if (u.kind === 'panel') for (const x of u.list) if (t.setFromMatrixPosition(x.W).distanceTo(faces[x.own.face].c) > 0.005) { warn.push('panel ' + faces[x.own.face].id + ' is not where the shell table puts it'); break; }
  if (warn.length) console.warn('HCSA explorer: the model file and the shell table disagree:', [...new Set(warn)].join('; '));

  // ---- items: one instanced mesh per part and material
  const items = [];
  function matFor(key, src) {
    if (key && MAT[key]) return MAT[key];
    const k = src && SRC_MAT[src.name]; if (k) return MAT[k];
    const c = src && src.color ? src.color : new THREE.Color(0.7, 0.7, 0.7);   // a material this explorer has no rule for: drawn as the file has it
    return new THREE.MeshStandardMaterial({ color: c.clone(), metalness: src && src.metalness !== undefined ? src.metalness : 0.2, roughness: src && src.roughness !== undefined ? src.roughness : 0.6, side: THREE.DoubleSide });
  }
  // inst: [{ W, face | edge | vert, A, B, okey }]
  function add(geo, mat, o, inst) {
    const n = inst.length, mesh = new THREE.InstancedMesh(geo, mat, n);
    mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.name = o.cls;
    mesh.castShadow = !!o.cast; mesh.receiveShadow = !o.glass;
    const it = { mesh, cls: o.cls, part: o.part, key: o.glass || o.cls, kind: o.kind, n, base: inst.map((x) => x.W), own: Int16Array.from(inst, (x) => x.own), A: Int16Array.from(inst, (x) => (x.A === undefined ? x.own : x.A)), B: Int16Array.from(inst, (x) => (x.B === undefined ? x.own : x.B)),
      okey: Int32Array.from(inst, (x) => (x.okey === undefined ? x.own : x.okey)), vert: o.kind === 'node' ? Int16Array.from(inst, (x) => x.vert) : null, wa: o.wa === undefined ? 1 : o.wa, wb: o.wb || 0,
      layer: o.layer || 0, lod: o.lod || 0, glass: !!o.glass, panelOnly: !!o.panelOnly, fitting: !!o.fitting, inside: !!o.inside, grp: o.grp || null, info: o.info || null,
      slots: Array.from({ length: n }, (_, k) => k), slotOf: Array.from({ length: n }, (_, k) => k), zr: null };
    mesh.userData.item = it; items.push(it);
    inst.forEach((x, k) => mesh.setMatrixAt(k, x.W)); mesh.instanceMatrix.needsUpdate = true;
    (o.kind === 'world' && o.inside ? interior : root).add(mesh);
    return it;
  }
  const infoOf = (u, x, fallback) => {
    const ud = x.ud || {}, pud = x.pud || {};
    return { name: nice(u.name), file: u.name, status: ud.status || pud.status || fallback || '', part_no: ud.part_no || '', material: ud.material || '', note: ud.note || pud.note || '', count: u.kind === 'panel' && ud.count > 1 ? ud.count : 0 };
  };

  // corner hardware: the three joint planes of the node mesh, in the node's own frame. The frame is the same at
  // all 60 corners (local Y along the vertex line), so the planes are found once and matched to seams per corner.
  const seamsOf = (W, vi) => { inv.copy(W).invert(); return verts[vi].edges.map((ei) => { const e = edges[ei], o = e.v[0] === vi ? e.v[1] : e.v[0]; t.copy(verts[o].p).sub(verts[vi].p).transformDirection(inv); return { e: ei, phi: Math.atan2(t.z, t.x) }; }); };
  const angDiff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  let planes = null;

  for (const u of uses.values()) {
    const cls = u.name.replace(/^(HEX|PENT|DOCK|SEAM|NODE)_/, '');
    if (u.kind === 'panel') {
      const d = find(PANEL, cls) || { part: 'other', lod: 0 }, info = infoOf(u, u.list[0]);
      const inst = u.list.map((x) => ({ W: x.W, own: x.own.face })).sort((a, b) => a.own - b.own);
      const geo = d.uv ? boxUV(u.geo, d.uv) : u.geo, mat = matFor(d.mat, u.src);
      if (d.split === 'depth') {       // an outer and an inner piece in one mesh: local +Y is toward the cabin
        const list = solids(geo); if (!geo.boundingBox) geo.computeBoundingBox();
        const mid = (geo.boundingBox.min.y + geo.boundingBox.max.y) / 2, parts = [list.filter((s) => s.c.y < mid), list.filter((s) => s.c.y >= mid)];
        parts.forEach((p, k) => { if (p.length) add(subGeometry(geo, p), mat, { ...d, cls: u.name + (k ? ':inner' : ':outer'), kind: 'face', layer: d.layer[k], info }, inst); });
      } else add(geo, mat, { ...d, cls: u.name, kind: 'face', info }, inst);
    } else if (u.kind === 'fit') {
      const d = find(FITTING, u.name) || { part: 'other' }, info = infoOf(u, u.list[0], 'concept');
      add(u.geo, matFor(null, u.src), { ...d, cls: u.name, kind: 'face', fitting: true, lod: FITTING_FINE.test(u.name) ? 1 : 0, cast: FITTING_CAST.test(u.name), info }, u.list.map((x) => ({ W: x.W, own: x.own.face })).sort((a, b) => a.own - b.own));
    } else if (u.kind === 'world') {
      const d = find(FITTING, u.name) || { part: 'other' }, info = infoOf(u, u.list[0], u.inside ? 'concept' : '');
      const geo = u.src && u.src.name === 'Int_wood' ? boxUV(u.geo, [1.45, 0.33]) : u.geo;
      add(geo, matFor(null, u.src), { ...d, cls: u.name, kind: 'world', inside: u.inside, lod: FITTING_FINE.test(u.name) ? 1 : 0, cast: FITTING_CAST.test(u.name), info },
        u.list.map((x) => ({ W: x.W, own: 0, okey: Math.max(0, pods.findIndex((p) => p.name === x.own.pod)) })));
    } else if (u.kind === 'seam') {
      const d = find(SEAM, cls) || { part: 'other', side: 'mid', lod: 2 }, info = infoOf(u, u.list[0]);
      // local +Z of a seam points to the frame that carries the seal glands (frame B); the bolt heads and the lug are on frame A
      const inst = u.list.map((x) => { const e = edges[x.own.edge]; t.setFromMatrixColumn(x.W, 2); const b = t.dot(faces[e.f[1]].c.clone().sub(e.mid)) > 0 ? 1 : 0, fB = e.f[b], fA = e.f[1 - b];
        return d.side === 'A' ? { W: x.W, own: e.i, A: fA, B: fA } : d.side === 'B' ? { W: x.W, own: e.i, A: fB, B: fB } : { W: x.W, own: e.i, A: fA, B: fB }; }).sort((a, b) => a.own - b.own);
      add(u.geo, matFor(d.mat, u.src), { ...d, cls: u.name, kind: 'edge', wa: d.side === 'mid' ? 0.5 : 1, wb: d.side === 'mid' ? 0.5 : 0, info }, inst);
    } else if (u.kind === 'node') {
      const d = find(NODE, cls) || { part: 'other', lod: 2 }, info = infoOf(u, u.list[0]), mat = matFor(d.mat, u.src);
      if (!planes) { const first = u.list[0]; planes = seamsOf(first.W, first.own.vert).map((s) => s.phi); if (planes.length !== 3 || angDiff(planes[0], planes[1]) < 1 || angDiff(planes[1], planes[2]) < 1 || angDiff(planes[0], planes[2]) < 1) planes = []; }
      const groups = new Map();
      if (planes.length === 3 && d.split) for (const s of solids(u.geo)) {
        let bp = 0, bd = Infinity, side = 0;
        planes.forEach((phi, p) => { const al = s.c.x * Math.cos(phi) + s.c.z * Math.sin(phi), pe = -s.c.x * Math.sin(phi) + s.c.z * Math.cos(phi), dist = al > 0 ? Math.abs(pe) : Math.hypot(s.c.x, s.c.z); if (dist < bd) { bd = dist; bp = p; side = pe > 0.005 ? 1 : pe < -0.005 ? -1 : 0; } });
        const k = bp + ':' + (d.split === 'side' ? side : 0); if (!groups.has(k)) groups.set(k, { p: bp, side: d.split === 'side' ? side : 0, list: [] }); groups.get(k).list.push(s);
      }
      if (!groups.size) {       // not split: the whole set floats between the three panels
        add(u.geo, mat, { ...d, cls: u.name, kind: 'node', wa: 0.5, wb: 0.5, info }, u.list.map((x) => { const v = verts[x.own.vert]; return { W: x.W, own: v.edges[0], vert: v.i, A: edges[v.edges[0]].f[0], B: edges[v.edges[0]].f[1], okey: v.i * 3 }; }));
        continue;
      }
      for (const g of groups.values()) {
        const phi = planes[g.p], inst = u.list.map((x) => {
          const vi = x.own.vert, ss = seamsOf(x.W, vi), s = ss.reduce((a, b) => (angDiff(b.phi, phi) < angDiff(a.phi, phi) ? b : a)), e = edges[s.e];
          let A = e.f[0], B = e.f[1];
          if (g.side) { t.set(-Math.sin(phi), 0, Math.cos(phi)).transformDirection(x.W); const plus = t.dot(faces[e.f[0]].c.clone().sub(verts[vi].p)) > 0 ? e.f[0] : e.f[1]; A = B = g.side > 0 ? plus : (plus === e.f[0] ? e.f[1] : e.f[0]); }
          return { W: x.W, own: e.i, vert: vi, A, B, okey: vi * 3 + g.p };
        });
        add(subGeometry(u.geo, g.list), mat, { ...d, cls: u.name + ':' + g.p + (g.side ? (g.side > 0 ? '+' : '-') : ''), kind: 'node', wa: g.side ? 1 : 0.5, wb: g.side ? 0 : 0.5, info }, inst);
      }
    }
  }

  // ---- the outer window layers, which the model file does not hold
  const hexIdx = faces.filter((f) => f.kind === 'hex').map((f) => f.i), pentIdx = faces.filter((f) => f.kind === 'pent' && !f.dock).map((f) => f.i), dockIdx = faces.filter((f) => f.dock).map((f) => f.i);
  { const glz = buildGlazing(), travel = { L1: 2.6, L4: 2.25, L5: 1.9, L6: 1.55 }, inst = hexIdx.map((fi) => ({ W: faces[fi].M0, own: fi }));
    for (const k in glz) add(glz[k], MAT[k], { cls: 'Window_' + k, part: k, kind: 'face', glass: k, layer: travel[k], lod: 0, panelOnly: k !== 'L1',
      info: { name: 'Window layer ' + k, file: '', status: 'explorer', part_no: '', material: '', note: k === 'L6' ? 'Drawn at the size that fits between the star plates, because the plates stand through its plane.' : 'Drawn at the 531 mm cell size.', count: 96 } }, inst); }

  const has = (re) => { const s = new Set(); for (const it of items) if (it.kind === 'face' && re.test(it.cls)) for (const fi of it.own) s.add(fi); return [...s].sort((a, b) => a - b); };
  const ghIdx = has(/^Greenhouse_/), svcIdx = has(/^ServicePanel_/), perchIdx = has(/^WindowPerch_/);

  // each part's extent along its panel normal, for framing an opened panel
  { const box = new THREE.Box3(), c = new V3();
    for (const it of items) { if (it.kind !== 'face') continue; const g = it.mesh.geometry; if (!g.boundingBox) g.computeBoundingBox();
      m.copy(faces[it.own[0]].M0).invert().multiply(it.base[0]); box.makeEmpty();
      for (let k = 0; k < 8; k++) box.expandByPoint(c.set(k & 1 ? g.boundingBox.max.x : g.boundingBox.min.x, k & 2 ? g.boundingBox.max.y : g.boundingBox.min.y, k & 4 ? g.boundingBox.max.z : g.boundingBox.min.z).applyMatrix4(m));
      it.zr = [box.min.z, box.max.z]; } }
  function stackRange(fi, lx) {
    let lo = -0.4, hi = 0;
    for (const it of items) { if (it.kind !== 'face' || !it.zr) continue; let on = false; for (let k = 0; k < it.n; k++) if (it.own[k] === fi) { on = true; break; } if (!on) continue;
      lo = Math.min(lo, it.zr[0] + it.layer * lx); hi = Math.max(hi, it.zr[1] + it.layer * lx); }
    return [lo, hi];
  }

  // ---- state and matrices
  const st = { shellEx: 0, layerEx: 0, jointEx: 0, focusVert: -1, fp: new Float32Array(faces.length).fill(1), ep: new Float32Array(edges.length).fill(1), ip: 1, fit: 1 };
  const fOff = faces.map(() => new V3()), v = new V3(), sc = new V3();
  const ease = (x) => x * x * (3 - 2 * x);
  const overlays = [];
  function update() {
    const sx = ease(st.shellEx) * SHELL_TRAVEL, jx = ease(st.jointEx) * JOINT_TRAVEL, lx = ease(st.layerEx), fit = ease(st.fit);
    for (const f of faces) fOff[f.i].copy(f.n).multiplyScalar(sx);
    if (st.focusVert >= 0 && jx > 0) { const vv = verts[st.focusVert]; for (const fi of vv.faces) { v.copy(faces[fi].c).sub(vv.p).normalize(); fOff[fi].addScaledVector(v, jx); } }
    for (const it of items) {
      if (it.kind === 'world') continue;
      const im = it.mesh; let slot = 0;
      for (let k = 0; k < it.n; k++) {
        let p;
        if (it.kind === 'face') { const fi = it.own[k]; p = ease(st.fp[fi]) * (it.fitting ? fit : 1); if (p >= 0.002) v.copy(fOff[fi]).addScaledVector(faces[fi].n, it.layer * lx); }
        else { p = ease(st.ep[it.own[k]]); if (p >= 0.002) { v.copy(fOff[it.A[k]]).multiplyScalar(it.wa); if (it.wb) v.addScaledVector(fOff[it.B[k]], it.wb); } }
        if (p < 0.002) { it.slotOf[k] = -1; continue; }
        m.copy(it.base[k]); if (p < 0.9995) m.scale(sc.set(p, p, p));
        const el = m.elements; el[12] += v.x; el[13] += v.y; el[14] += v.z;
        it.slots[slot] = k; it.slotOf[k] = slot; im.setMatrixAt(slot++, m);
      }
      im.count = slot; im.instanceMatrix.needsUpdate = true; im.boundingSphere = null;
    }
    const ip = ease(st.ip); interior.scale.setScalar(Math.max(ip, 1e-4)); interior.visible = st.ip > 0.002; interior.updateMatrix(); interior.updateMatrixWorld(true);
    for (const o of overlays) { const sl = o.src.slotOf[o.k]; o.mesh.visible = sl >= 0; if (sl >= 0) { o.src.mesh.getMatrixAt(sl, m); o.mesh.setMatrixAt(0, m); o.mesh.instanceMatrix.needsUpdate = true; } }
  }

  // world position of a point given in a panel's own frame (z outward), following the exploded state
  function facePoint(fi, x, y, z, travel, out = new V3()) {
    const f = faces[fi]; out.set(x, y, z).applyMatrix4(f.M0).add(fOff[fi]);
    if (travel) out.addScaledVector(f.n, travel * ease(st.layerEx));
    return out;
  }
  function edgePoint(ei, x, y, z, out = new V3()) { const e = edges[ei]; return out.set(x, y, z).applyMatrix4(e.M0).add(v.copy(fOff[e.f[0]]).add(fOff[e.f[1]]).multiplyScalar(0.5)); }

  // A point on a real part, for a label: the corner of the part nearest to a guessed position (world, model at rest).
  // `okey` names the instance: a panel number, a seam number, corner * 3 + joint plane, or a pod number.
  // Returns functions giving the current world position, which follow the part as the model is pulled apart.
  const m2 = new M4(), g2 = new V3();
  function nearest(it, k, guess) {
    inv.copy(it.base[k]).invert(); g2.copy(guess).applyMatrix4(inv);
    const p = it.mesh.geometry.attributes.position, idx = it.mesh.geometry.index ? it.mesh.geometry.index.array : null, n = idx ? idx.length : p.count; let bi = -1, bd = Infinity;
    for (let j = 0; j < n; j++) { const i = idx ? idx[j] : j, dx = p.getX(i) - g2.x, dy = p.getY(i) - g2.y, dz = p.getZ(i) - g2.z, d = dx * dx + dy * dy + dz * dz; if (d < bd) { bd = d; bi = i; } }
    return bi < 0 ? null : { d: bd, local: new V3().fromBufferAttribute(p, bi) };
  }
  // the function also says which piece it sits on (item, inst), so a label can select that very piece
  const follow = (it, k, local) => { const fn = (out) => { const s = it.slotOf[k]; if (s >= 0) { it.mesh.getMatrixAt(s, m2); out.copy(local).applyMatrix4(m2); } else out.copy(local).applyMatrix4(it.base[k]); if (it.kind === 'world' && it.inside) out.applyMatrix4(interior.matrix); return out; }; fn.item = it; fn.inst = k; return fn; };
  function anchor(re, okey, guess) {
    let best = null;
    for (const it of items) { if (!re.test(it.cls)) continue;
      for (let k = 0; k < it.n; k++) { if (it.okey[k] !== okey) continue; const r = nearest(it, k, guess); if (r && (!best || r.d < best.d)) best = { ...r, it, k }; } }
    return best ? follow(best.it, best.k, best.local) : null;
  }
  // the same point on every instance of a part, found on the instance `okey`
  function anchorEach(re, okey, guess) {
    let best = null;
    for (const it of items) { if (!re.test(it.cls)) continue; const k = it.okey.indexOf(okey); if (k < 0) continue; const r = nearest(it, k, guess); if (r && (!best || r.d < best.d)) best = { ...r, it }; }
    return best ? Array.from({ length: best.it.n }, (_, k) => follow(best.it, k, best.local)) : [];
  }

  // the middle of a part (world, model at rest), or null when the model file has no such part
  function center(re, okey) {
    for (const it of items) { if (!re.test(it.cls)) continue; const k = it.okey.indexOf(okey); if (k < 0) continue;
      const g = it.mesh.geometry; if (!g.boundingBox) g.computeBoundingBox(); return g.boundingBox.getCenter(new V3()).applyMatrix4(it.base[k]); }
    return null;
  }

  // ---- what is drawn: a detail level, and the thin outer layers only when a panel is opened
  const view = { detail: -1, panel: null, inside: null };
  function setView(detail, panel, inside) {
    if (detail !== view.detail || panel !== view.panel) { view.detail = detail; view.panel = panel;
      for (const it of items) it.mesh.visible = it.lod <= detail && (!it.panelOnly || panel); }
    if (inside !== view.inside) { view.inside = inside;
      for (const it of items) if (it.glass) { const k = GLASS_KEYS.indexOf(it.key); it.mesh.renderOrder = 2 + (inside ? 4 - k : k); } }
  }

  // ---- picking and highlight
  function pick(raycaster) {
    if (!root.visible) return [];
    const list = []; for (const it of items) if (it.mesh.visible && it.mesh.count > 0 && (!(it.kind === 'world' && it.inside) || interior.visible)) list.push(it.mesh);
    const hits = raycaster.intersectObjects(list, false), out = [], seen = new Set();
    for (const h of hits) { const it = h.object.userData.item, k = it.slots[h.instanceId], key = (it.grp || it.cls) + '/' + it.okey[k]; if (seen.has(key)) continue; seen.add(key);
      out.push(hitOf(it, k, h.point, h.distance)); }
    return out;
  }
  // a selection of one piece, as `pick` returns it
  function hitOf(it, k, point, distance = 0) {
    return { item: it, inst: k, point, distance, part: it.part, glass: it.glass, info: it.info, face: it.kind === 'face' ? it.own[k] : -1, edge: it.kind === 'edge' || it.kind === 'node' ? it.own[k] : -1, vert: it.kind === 'node' ? it.vert[k] : -1 };
  }
  function highlight(hit) {
    for (const o of overlays) { o.mesh.parent.remove(o.mesh); o.mesh.dispose(); } overlays.length = 0;
    if (!hit) return;
    const key = hit.item.okey[hit.inst], group = hit.item.grp ? items.filter((it) => it.grp === hit.item.grp) : [hit.item], soft = group.length > 2;
    for (const it of group) for (let k = 0; k < it.n; k++) {
      if (it.okey[k] !== key || (it === hit.item ? false : !it.mesh.visible)) continue;
      const om = new THREE.InstancedMesh(it.mesh.geometry, soft ? MAT.hlSoft : MAT.hl, 1);
      om.frustumCulled = false; om.matrixAutoUpdate = false; om.renderOrder = 40; om.raycast = () => {};
      const sl = it.slotOf[k]; om.visible = sl >= 0; if (sl >= 0) { it.mesh.getMatrixAt(sl, m); om.setMatrixAt(0, m); } it.mesh.parent.add(om);
      overlays.push({ mesh: om, src: it, k });
    }
  }

  update(); setView(0, false, false);
  const tris = (detail) => items.reduce((s, it) => s + (it.lod <= detail ? ((it.mesh.geometry.index ? it.mesh.geometry.index.count : it.mesh.geometry.attributes.position.count) / 3) * it.n : 0), 0);
  // the materials of the cabin's contents and of the glass, so the app can give them their share of the light from outside
  const inner = ['trim', 'wood', 'cream', 'sage', 'terra', 'leafDark', 'leafLight', 'soil', 'cup', 'panel', 'door', 'rubber', 'algae'].map((k) => MAT[k]), glass = GLASS_KEYS.map((k) => MAT[k]);
  return { root, interior, items, faces, edges, verts, state: st, update, setView, pick, hitOf, highlight, facePoint, edgePoint, anchor, anchorEach, center, stackRange, MAT, inner, glass, sunInside: SUN_INSIDE, F, fOff, about, tris,
    pods, podM: pods.map((p) => p.M), perches, ghIdx, svcIdx, perchIdx, dockIdx, hexIdx, pentIdx };
}
