// VR mode (WebXR). The same model and views, with the visitor placed in the scene at true scale,
// a menu and a data card drawn in the world, and controllers or pinch to point and select.
import * as THREE from 'three';

const V3 = THREE.Vector3, Y = new V3(0, 1, 0);
const FONT = '"Inter Tight", Inter, system-ui, sans-serif', BODY = 'Inter, system-ui, sans-serif';
const PAPER = '#f5f3ee', INK = '#0f1114', MUTE = '#5a6068', ACCENT = '#ff4d14';

function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
// the lines a text takes within maxW, at most maxLines of them
function split(g, text, maxW, maxLines = 2) {
  const out = []; let line = '';
  for (const word of String(text).split(/\s+/)) { const t = line ? line + ' ' + word : word; if (g.measureText(t).width > maxW && line) { out.push(line); line = word; } else line = t; }
  if (line) out.push(line);
  if (out.length > maxLines) { out.length = maxLines; out[maxLines - 1] = out[maxLines - 1].replace(/[,;:.]?$/, '') + ' …'; }
  return out;
}
function panel(w, h, mw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(mw, (mw * h) / w), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: true, depthTest: false, depthWrite: false }));
  mesh.renderOrder = 60;
  return { cv, g: cv.getContext('2d'), tex, mesh, w, h };
}

export function initXR(api) {
  const { renderer, camera, rig, button, PARTS, STATUS, DRAWN, STOPS } = api;
  const X = { active: false, update() {}, modeChanged() {} };
  if (!('xr' in navigator) || !navigator.xr.isSessionSupported) return X;
  navigator.xr.isSessionSupported('immersive-vr').then((ok) => { if (ok) button.hidden = false; }).catch(() => {});

  let session = null, hud = null, menu = null, info = null, hover = -1, view = null, placed = false, turnArmed = true, stop = 0, selKey = null, age = 0;
  const ctrls = [], ray = new THREE.Raycaster(), m4 = new THREE.Matrix4(), a = new V3(), b = new V3(), c = new V3(), headL = new V3();
  const VR_DIST = { exterior: 17, exploded: 23, panel: 5.4, joint: 1.6 };

  const buttons = [
    { id: 'exterior', label: () => 'Outside', on: () => api.getMode() === 'exterior' },
    { id: 'exploded', label: () => 'Pull apart', on: () => api.getMode() === 'exploded' },
    { id: 'panel', label: () => 'Panel', on: () => api.getMode() === 'panel' },
    { id: 'joint', label: () => 'Corner joint', on: () => api.getMode() === 'joint' },
    { id: 'interior', label: () => (api.getMode() === 'interior' ? 'Next place' : 'Inside'), on: () => api.getMode() === 'interior' },
    { id: 'exit', label: () => 'Leave VR', on: () => false }
  ];
  function drawMenu() {
    const { g, w, h } = menu; g.clearRect(0, 0, w, h);
    g.fillStyle = 'rgba(13,15,19,0.93)'; rr(g, 0, 0, w, h, 20); g.fill();
    const bw = (w - 28 * 2 - 14 * (buttons.length - 1)) / buttons.length;
    buttons.forEach((bt, i) => {
      bt.x = 28 + i * (bw + 14); bt.y = 26; bt.w = bw; bt.h = h - 52;
      const on = bt.on(); g.fillStyle = on ? PAPER : i === hover ? 'rgba(255,255,255,0.26)' : 'rgba(255,255,255,0.11)'; rr(g, bt.x, bt.y, bt.w, bt.h, 10); g.fill();
      if (i === hover && !on) { g.strokeStyle = ACCENT; g.lineWidth = 4; g.stroke(); }
      g.fillStyle = on ? INK : '#f6f7f8'; g.font = `600 36px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(bt.label(), bt.x + bt.w / 2, bt.y + bt.h / 2 + 2);
    });
    menu.tex.needsUpdate = true;
  }
  // ---- the data card ----
  // Its text is laid out as a column of rows (a line of text, a fact, a heading) and cut into pages that fit
  // the card, so everything the page's card says can be read in the headset. A press on the card turns the page.
  // `inf` is what the model file says about the piece that was selected: its name and how firmly it is drawn
  const CX = 48;
  function cardHead(on, p, name, inf, page, draw) {
    const { g, w } = on, mw = w - CX * 2; let y = 66;
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    if (draw) { g.fillStyle = MUTE; g.font = `500 27px ${BODY}`; g.fillText(p.group, CX, y); }
    if (page > 0) {            // later pages: the name in one smaller line
      g.font = `600 40px ${FONT}`; if (draw) { g.fillStyle = INK; g.fillText(split(g, name, mw, 1)[0], CX, y + 52); } y += 76;
    } else {
      g.font = `600 58px ${FONT}`; const nl = split(g, name, mw, 2); if (draw) { g.fillStyle = INK; nl.forEach((t, i) => g.fillText(t, CX, y + 66 + i * 62)); } y += 66 + nl.length * 62;
      if (draw) {              // status chip, and how firmly the selected piece is drawn in the model file
        g.font = `600 26px ${BODY}`; const label = STATUS[p.status], tw = g.measureText(label).width + 28;
        if (p.status === 'decided') { g.fillStyle = INK; g.fillRect(CX, y - 30, tw, 44); g.fillStyle = PAPER; }
        else if (p.status === 'open') { g.fillStyle = ACCENT; g.fillRect(CX, y - 30, tw, 44); g.fillStyle = '#fff'; }
        else { g.strokeStyle = INK; g.lineWidth = 3; g.setLineDash(p.status === 'concept' ? [8, 6] : []); g.strokeRect(CX + 1.5, y - 28.5, tw - 3, 41); g.setLineDash([]); g.fillStyle = INK; }
        g.fillText(label, CX + 14, y + 1);
        const dr = inf && DRAWN ? DRAWN[inf.status] : null;
        if (dr) { g.fillStyle = MUTE; g.font = `500 25px ${BODY}`; g.textAlign = 'right'; g.fillText(inf.status === 'explorer' ? 'Not in the model file' : 'In the model file: ' + dr[0].toLowerCase(), CX + mw, y + 1); g.textAlign = 'left'; }
      }
      y += 36;
    }
    if (draw) { g.fillStyle = INK; g.fillRect(CX, y, mw, 3); }
    return y + 50;             // the baseline of the first row
  }
  // a row is { h, draw(y) } with y the baseline of its first line; `last` is how far its last baseline lies below y;
  // `keep` holds a heading on the page of the row after it; a `gap` is dropped at the top of a page
  function cardRows(on, p, inf) {
    const { g, w } = on, mw = w - CX * 2, rows = [];
    const para = (str, font, lh, color, indent = 0, mark = false) => { g.font = font; split(g, str, mw - indent, Infinity).forEach((t, i) => rows.push({ h: lh, draw(y) { g.font = font; g.fillStyle = color; g.textAlign = 'left'; g.fillText(t, CX + indent, y); if (mark && i === 0) { g.fillStyle = ACCENT; g.fillRect(CX, y - 18, 12, 12); } } })); };
    const gap = (h) => rows.push({ h, gap: true });
    const head = (label, color) => rows.push({ h: 42, keep: true, draw(y) { g.font = `600 25px ${BODY}`; g.fillStyle = color; g.textAlign = 'left'; g.fillText(label, CX, y); } });
    para(p.what, `400 31px ${BODY}`, 43, INK); gap(8);
    for (const [k, v] of p.facts || []) {
      // a long label wraps within 46 % of the width and the value takes the rest, as on the page's card
      g.font = `400 27px ${BODY}`; const kl = split(g, k, mw * 0.46, 3), kw = Math.max(...kl.map((t) => g.measureText(t).width));
      g.font = `600 28px ${FONT}`; const vl = split(g, v, mw - kw - 30, 6), n = Math.max(kl.length, vl.length);
      rows.push({ h: 50 + (n - 1) * 35, last: 6 + (n - 1) * 35, draw(y) {
        g.fillStyle = 'rgba(15,17,20,0.13)'; g.fillRect(CX, y - 30, mw, 2);
        g.font = `400 27px ${BODY}`; g.fillStyle = MUTE; g.textAlign = 'left'; kl.forEach((t, i) => g.fillText(t, CX, y + 6 + i * 35));
        g.font = `600 28px ${FONT}`; g.fillStyle = INK; g.textAlign = 'right'; vl.forEach((t, i) => g.fillText(t, CX + mw, y + 6 + i * 35)); g.textAlign = 'left';
      } });
    }
    gap(14);
    if (p.decision) { head('Why it is this way', MUTE); para(p.decision, `400 29px ${BODY}`, 40, INK); if (p.date) { gap(4); para(p.date, `600 25px ${BODY}`, 34, INK); } gap(12); }
    else if (inf && inf.note) { gap(10); para(inf.note, `400 29px ${BODY}`, 40, INK); gap(12); }
    if (p.open && p.open.length) { gap(10); head('Still open', ACCENT); p.open.forEach((t, i) => { if (i) gap(10); para(t, `400 28px ${BODY}`, 38, INK, 26, true); }); gap(12); }
    if (p.source) { gap(8); para('Source: ' + p.source, `400 23px ${BODY}`, 31, MUTE); }
    return rows;
  }
  // draws page `page` of the card for `key` on `on` and returns how many pages the card has
  function drawInfo(key, inf, on = info, page = 0) {
    const known = key in PARTS && key !== 'other', p = known ? PARTS[key] : PARTS.other, { g, w, h } = on; if (!p) return 0;
    const name = known ? p.name : (inf && inf.name) || p.name, rows = cardRows(on, p, inf);
    const cut = (yMax) => {
      const pages = []; let i = 0;
      while (i < rows.length && pages.length < 12) {
        const items = []; let y = cardHead(on, p, name, inf, pages.length, false);
        for (; i < rows.length; i++) {
          const r = rows[i]; if (r.gap) { if (items.length) y += r.h; continue; }
          let need = y + (r.last || 0); if (r.keep && i + 1 < rows.length) need = y + r.h + (rows[i + 1].last || 0);
          if (need > yMax && items.length) break;
          items.push([r, y]); y += r.h;
        }
        if (items.length) pages.push(items);
      }
      return pages.length ? pages : [[]];
    };
    let pages = cut(h - 34); if (pages.length > 1) pages = cut(h - 34 - 86);    // more than one page: room for the foot
    const n = pages.length; page = Math.min(Math.max(0, page | 0), n - 1);
    g.clearRect(0, 0, w, h); g.fillStyle = PAPER; rr(g, 0, 0, w, h, 10); g.fill();
    cardHead(on, p, name, inf, page, true);
    for (const [r, y] of pages[page]) r.draw(y);
    if (n > 1) {
      const mw = w - CX * 2, fy = h - 86;
      g.fillStyle = 'rgba(15,17,20,0.13)'; g.fillRect(CX, fy, mw, 2);
      g.font = `600 26px ${BODY}`; const label = page + 1 < n ? 'Next page' : 'First page', bw = g.measureText(label).width + 48;
      g.fillStyle = on.hot ? ACCENT : INK; rr(g, CX + mw - bw, fy + 18, bw, 50, 8); g.fill();
      g.fillStyle = on.hot ? '#fff' : PAPER; g.textAlign = 'center'; g.fillText(label, CX + mw - bw / 2, fy + 52);
      g.textAlign = 'left'; g.fillStyle = MUTE; g.font = `500 25px ${BODY}`; g.fillText(`Page ${page + 1} of ${n}`, CX, fy + 52);
    }
    on.page = page; on.pages = n; on.tex.needsUpdate = true;
    return n;
  }

  function build() {
    hud = new THREE.Group(); hud.name = 'vr-hud'; rig.add(hud);
    menu = panel(1500, 170, 1.30); menu.mesh.position.set(0, -0.70, -0.95); menu.mesh.rotation.x = -0.63; hud.add(menu.mesh);
    info = panel(900, 1180, 0.66); info.mesh.position.set(0.86, -0.02, -1.0); info.mesh.rotation.y = -0.62; info.mesh.visible = false; hud.add(info.mesh);
    for (let i = 0; i < 2; i++) {
      const ct = renderer.xr.getController(i); rig.add(ct);
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(0, 0, 0), new V3(0, 0, -1)]), new THREE.LineBasicMaterial({ color: 0xf5f3ee, transparent: true, opacity: 0.7, toneMapped: false }));
      line.scale.z = 3; line.visible = false; line.renderOrder = 65; ct.add(line);
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.008, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff4d14, toneMapped: false, transparent: true, depthTest: false, depthWrite: false })); dot.visible = false; dot.renderOrder = 70; rig.parent.add(dot);
      const st = { ct, line, dot, src: null, fire: false };
      ct.addEventListener('connected', (e) => { st.src = e.data; line.visible = e.data && e.data.targetRayMode !== 'gaze'; });
      ct.addEventListener('disconnected', () => { st.src = null; line.visible = false; dot.visible = false; });
      ct.addEventListener('selectstart', () => { st.fire = true; });
      ctrls.push(st);
    }
  }

  // put the visitor's head at `pos`, facing `look` (turning only about the vertical)
  function place(pos, look) {
    headL.copy(camera.position);
    a.set(0, 0, -1).applyQuaternion(camera.quaternion); a.y = 0; if (a.lengthSq() < 1e-4) a.set(0, 0, -1); a.normalize();
    b.copy(look).sub(pos); b.y = 0; if (b.lengthSq() < 1e-4) b.set(0, 0, -1); b.normalize();
    rig.rotation.set(0, Math.atan2(-b.x, -b.z) - Math.atan2(-a.x, -a.z), 0);
    rig.position.copy(pos).sub(headL.applyAxisAngle(Y, rig.rotation.y));
    rig.updateMatrixWorld(true); recenter(1);
  }
  function placeFor(v, mode) {
    if (!v) return;
    if (mode === 'interior') place(v.pos, v.tgt);
    else { a.copy(v.pos).sub(v.tgt); a.y = 0; if (a.lengthSq() < 1e-4) a.set(0, 0, 1); a.normalize(); place(c.copy(v.tgt).addScaledVector(a, VR_DIST[mode] || 12), v.tgt); }
    placed = true;
  }
  // keep the menu in front of the visitor: it follows when they turn away from it
  const hudYaw = { cur: 0 };
  function recenter(k) {
    a.set(0, 0, -1).applyQuaternion(camera.quaternion); const yaw = Math.atan2(-a.x, -a.z);
    let d = yaw - hudYaw.cur; d = Math.atan2(Math.sin(d), Math.cos(d));
    if (k >= 1 || Math.abs(d) > 0.9) hudYaw.target = yaw;
    if (hudYaw.target !== undefined) { let e = hudYaw.target - hudYaw.cur; e = Math.atan2(Math.sin(e), Math.cos(e)); hudYaw.cur += e * Math.min(1, k); if (Math.abs(e) < 0.01) hudYaw.target = undefined; }
    hud.rotation.set(0, hudYaw.cur, 0);
    hud.position.lerp(camera.position, Math.min(1, k >= 1 ? 1 : 0.12));
  }

  function press(id) {
    if (id === 'exit') { session && session.end(); return; }
    if (id === 'interior') { stop = api.getMode() === 'interior' ? (stop + 1) % STOPS.length : 0; api.setMode('interior', { stop }); }
    else if (id === 'exploded' && api.getMode() === 'exploded') api.setMode('exterior');
    else api.setMode(id);
    showInfo(null);
  }
  function showInfo(key, hit) { selKey = key; info.mesh.visible = !!key; info.inf = hit && hit.info ? hit.info : null; info.hot = false; if (key) drawInfo(key, info.inf, info, 0); }

  function castFrom(st) { m4.identity().extractRotation(st.ct.matrixWorld); ray.ray.origin.setFromMatrixPosition(st.ct.matrixWorld); ray.ray.direction.set(0, 0, -1).applyMatrix4(m4).normalize(); ray.near = 0; ray.far = 200; }
  function menuAt(st) {
    castFrom(st); const hit = ray.intersectObject(menu.mesh, false)[0]; if (!hit || !hit.uv) return null;
    const px = hit.uv.x * menu.w, py = (1 - hit.uv.y) * menu.h, i = buttons.findIndex((bt) => px >= bt.x && px <= bt.x + bt.w && py >= bt.y && py <= bt.y + bt.h);
    return { i, point: hit.point, distance: hit.distance };
  }
  // the card stops the ray: a press on it turns its page and never selects what lies behind it
  function infoAt(st) { if (!info.mesh.visible) return null; castFrom(st); const hit = ray.intersectObject(info.mesh, false)[0]; return hit ? { point: hit.point, distance: hit.distance } : null; }

  X.update = (dt) => {
    if (!session) return;
    if (!placed && ++age > 2) placeFor(view, api.getMode());
    recenter(dt * 3);
    // pointing
    let hv = -1, hot = false;
    for (const st of ctrls) {
      if (!st.src) continue;
      const m = menuAt(st), cd = m ? null : infoAt(st), on = m || cd;
      if (on) { st.line.scale.z = on.distance; st.dot.visible = true; st.dot.position.copy(on.point); if (m && m.i >= 0) hv = m.i; if (cd) hot = true; } else { st.line.scale.z = 3; st.dot.visible = false; }
      if (st.fire) { st.fire = false;
        if (m && m.i >= 0) press(buttons[m.i].id);
        else if (cd) { if (info.pages > 1) drawInfo(selKey, info.inf, info, (info.page + 1) % info.pages); }
        else if (!m) { castFrom(st); const hit = api.pick(ray); api.select(hit); showInfo(hit ? hit.part : null, hit); if (hit) { st.dot.visible = true; st.dot.position.copy(hit.point); } } }
    }
    if (!session) return;      // the session can end on a press of Leave VR
    if (hv !== hover) { hover = hv; drawMenu(); }
    if (info.mesh.visible && info.pages > 1 && hot !== !!info.hot) { info.hot = hot; drawInfo(selKey, info.inf, info, info.page); }
    // thumbsticks: left moves, right turns in steps and rises or sinks
    let mx = 0, mz = 0, my = 0, turn = 0;
    for (const src of session.inputSources) {
      const gp = src.gamepad; if (!gp || gp.axes.length < 2) continue;
      const ax = gp.axes.length >= 4 ? gp.axes[2] : gp.axes[0], ay = gp.axes.length >= 4 ? gp.axes[3] : gp.axes[1];
      if (src.handedness === 'right') { turn = ax; my -= ay; } else { mx += ax; mz += ay; }
    }
    const dead = (v) => (Math.abs(v) < 0.15 ? 0 : v); mx = dead(mx); mz = dead(mz); my = dead(my);
    if (mx || mz || my) {
      const sp = (api.getMode() === 'interior' || api.getMode() === 'joint' ? 1.5 : api.getMode() === 'panel' ? 2.5 : 5) * dt;
      camera.getWorldDirection(a); b.crossVectors(a, Y).normalize();
      rig.position.addScaledVector(a, -mz * sp).addScaledVector(b, mx * sp); rig.position.y += my * sp;
    }
    if (Math.abs(turn) > 0.65 && turnArmed) { turnArmed = false; const ang = -Math.sign(turn) * Math.PI / 6; camera.getWorldPosition(a); rig.position.sub(a).applyAxisAngle(Y, ang).add(a); rig.rotation.y += ang; } else if (Math.abs(turn) < 0.3) turnArmed = true;
    rig.updateMatrixWorld(true);
  };
  X.modeChanged = (mode, v) => { view = v || view; if (!session) return; if (mode === 'interior') stop = api.getStop ? api.getStop() : stop; placed = false; drawMenu(); };

  async function start() {
    if (session) { session.end(); return; }
    try {
      const s = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'hand-tracking'] });
      let type = 'local-floor'; try { await s.requestReferenceSpace('local-floor'); } catch { type = 'local'; }
      renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType(type); try { renderer.xr.setFoveation(1); } catch { /* not offered */ }
      if (!hud) build();
      await renderer.xr.setSession(s);
      session = s; X.active = true; placed = false; age = 0; hud.visible = true; hover = -1; drawMenu(); showInfo(null);
      camera.near = 0.05; camera.far = 60000; camera.updateProjectionMatrix();
      api.onSession(true); button.textContent = 'Leave VR';
      s.addEventListener('end', () => { session = null; X.active = false; hud.visible = false; for (const st of ctrls) { st.dot.visible = false; st.line.visible = false; st.src = null; } renderer.xr.enabled = false; button.textContent = 'Enter VR'; api.onSession(false); });
    } catch (e) { console.warn('VR could not start', e); button.textContent = 'VR unavailable'; setTimeout(() => { button.textContent = 'Enter VR'; }, 2500); }
  }
  button.addEventListener('click', start);
  X.start = start;
  // for checks without a headset: a card page as a canvas, the page the card in the scene is on, and a card put up by key
  X.card = (key, inf, page = 0) => { const cv = document.createElement('canvas'); cv.width = 900; cv.height = 1180; cv.pages = drawInfo(key, inf || null, { g: cv.getContext('2d'), w: 900, h: 1180, tex: {} }, page); return cv; };
  X.page = () => (info ? [info.page || 0, info.pages || 1] : null);
  X.show = (key) => { if (info) showInfo(key, null); };
  return X;
}
