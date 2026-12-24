// Broke to $10K, day 2 "The Chicken". renderAt(t, n) is a pure function of t (seconds). Sets: set.js. Characters: cast.js. Voice timing: audio/words_day02.json.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { W, H, clamp, lerp, seg, smooth, easeOut, easeInOut, backOut, spring, halton, hash } from './lib.js';
import * as S from './set.js';
import * as S2 from './set2.js';
import * as C from './cast.js';
import * as D from './cast2.js';
const { V, renderer, scene, SETS, tex, add, lam } = S;
const WORDS = await (await fetch('./audio/words_day02.json')).json(), ENV = await (await fetch('./audio/env_day02.json')).json();
export const total = 69.6;
const FPS = 60, SHUTTER = 0.5 / 60;
const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType }), accum = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false });
const talkAt = (t) => clamp((ENV[Math.round(t * 60)] ?? 0) * 1.25);

// ---------- actors: a flat drawing standing in the 3D world ----------
const A = {}; const actor = (id, w, h, ht, draw, k = 0.8, emis = 0.16) => { const cv = Object.assign(document.createElement('canvas'), { width: Math.round(w * k), height: Math.round(h * k) }), g = cv.getContext('2d'); g.K = k; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 2;
  const m = add(new THREE.PlaneGeometry(ht * w / h, ht), lam({ map: tx, alphaTest: 0.5, roughness: 1, side: THREE.DoubleSide, emissiveMap: tx, emissive: 0xffffff, emissiveIntensity: emis }), 0, 0, 0, scene); m.visible = false; return (A[id] = { m, g, tx, ht, draw, o: null, on: false, key: '' }); };
const HB = 1.98, HR = 1.74, HM = 0.56;
actor('B', C.BW, C.BH, HB, C.drawBenny); actor('R', C.RW, C.RH, HR, C.drawRita); actor('M', C.MW, C.MH, HM, C.drawMoth, 0.7, 0.2); actor('G', C.GW, C.GH, 1.9, C.drawGuy, 0.7); actor('K', C.CW, C.CH, 0.44, C.drawCard, 0.8, 0.22);
for (let i = 0; i < 3; i++) actor('D' + i, C.DW, C.DH, 0.62, (g, o) => C.drawDog(g, i, o.t), 0.8, 0.12);
const HT = HB * 2800 / 2400; actor('T', C.BW, 2800, HT, (g, o) => C.drawBenny(g, { suit: true, up: 400, ...o }));   // Benny in the suit, with room above the comb for the egg
actor('L', D.LW, D.LH, 1.86, D.drawLady, 0.7); actor('W', D.LW, D.LH, 1.8, D.drawBride, 0.6); actor('P', D.LW, D.LH, 1.8, D.drawPriest, 0.7); actor('Q', D.PW, D.PH, 1.0, D.drawGuests, 0.5); actor('E', D.EW, D.EH, 0.36, D.drawEgg, 1.2, 0.2); actor('Y', D.EW, D.EH, 0.36, D.drawChick, 1.2, 0.22); actor('H', D.HW, D.HH, 0.36, D.drawTen, 0.8); actor('H2', D.HW, D.HH, 0.36, D.drawTen, 0.8);
for (let i = 0; i < 9; i++) actor('F' + i, D.FW, D.FH, 0.8, (g, o) => D.drawDogF(g, i % 3, o), 0.6, 0.14);
actor('X', 1200, 1900, 1.8, (g) => { g.setTransform(g.K, 0, 0, g.K, 0, 0); g.clearRect(0, 0, 1200, 1900); C.drawChicken(g); }, 0.8);
const dogs = Array.from({ length: 9 }, (_, i) => { const a = A['D' + (i % 3)], m = add(a.m.geometry, a.m.material, 0, 0, 0, scene); m.visible = false; return m; }), leash = Array.from({ length: 9 }, () => { const m = add(new THREE.CylinderGeometry(0.008, 0.008, 1, 6), lam({ color: 0xd6352b }), 0, 0, 0, scene); m.visible = false; return m; }); S.leash.forEach((m) => { m.visible = false; });
const shTex = tex(256, 256, (c) => { const g = c.createRadialGradient(128, 128, 5, 128, 128, 126); g.addColorStop(0, 'rgba(5,0,5,.8)'); g.addColorStop(1, 'rgba(5,0,5,0)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); });
const blobs = Array.from({ length: 12 }, () => { const m = add(new THREE.PlaneGeometry(1, 0.42), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: shTex }), 0, 0.012, 0, scene, false); m.rotation.x = -Math.PI / 2; m.visible = false; return m; }); let bi = 0;
const blob = (x, z, w) => { const m = blobs[bi++ % 12]; m.visible = true; m.position.set(x, 0.012 + 0.0004 * bi, z); m.scale.setScalar(w); };
// place an actor: x, z = where it stands; y = lift; s = size; rz = lean; sx = turn (-1..1); flat = lying on the floor
const put = (id, x, y, z, o = {}, { s = 1, rz = 0, sx = 1, flat = false, spin = 0, shadow = true, base = 0.045 } = {}) => { const a = A[id]; a.on = true; a.o = o; a.m.visible = true; const h = a.ht * s; a.flat = flat; a.rz = rz; a.m.scale.set(s * (Math.abs(sx) < 0.04 ? 0.04 : sx), s, 1); if (flat) { a.m.position.set(x, 0.04 + y, z); a.m.rotation.set(-Math.PI / 2, 0, spin); } else { a.m.position.set(x, h / 2 - base * s + y, z); if (shadow) blob(x, z + 0.01, 0.78 * s * (1 - clamp(y, 0, 0.7))); } };
const ben = (x, z, o, p) => put('B', x, p?.y ?? 0, z, o, p), rita = (x, z, o, p) => put('R', x, p?.y ?? 0, z, o, p), moth = (x, y, z, o = {}, s = 0.7, p = {}) => put('M', x, y, z, o, { s, shadow: false, base: HM / 2, ...p });
// ---------- small things in the air ----------
const pool = (n, w, h, map, basic) => Array.from({ length: n }, () => { const m = add(new THREE.PlaneGeometry(w, h), basic ? new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: THREE.DoubleSide }) : lam({ map, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.2 }), 0, 0, 0, scene, false); m.visible = false; return m; });
const drawT = (w, h, f) => tex(w, h, (c) => f(c));
const bills = pool(20, 0.2, 0.1, drawT(256, 128, (c) => { c.translate(128, 64); c.scale(1.4, 1.4); C.PROPS.bill(c, '$'); })), fives = pool(1, 0.2, 0.1, drawT(256, 128, (c) => { c.translate(128, 64); c.scale(1.4, 1.4); C.PROPS.bill(c, '$5'); })), ones = pool(3, 0.2, 0.1, drawT(256, 128, (c) => { c.translate(128, 64); c.scale(1.4, 1.4); C.PROPS.bill(c, '$1'); }));
const conf = [0, 1, 2, 3].flatMap((i) => pool(14, 0.045, 0.028, drawT(16, 16, (c) => { c.fillStyle = ['#ffd23f', '#e8486a', '#49b6e8', '#6cc46a'][i]; c.fillRect(0, 0, 16, 16); })));
const stars = pool(12, 0.12, 0.12, drawT(128, 128, (c) => { c.translate(64, 64); c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 16 : 60; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fillStyle = '#fff2b0'; c.fill(); }), true);
const puffs = pool(10, 0.34, 0.34, drawT(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(240,225,200,.9)'); g.addColorStop(1, 'rgba(240,225,200,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }), true);
const silv = pool(10, 0.016, 0.012, drawT(16, 16, (c) => { c.fillStyle = '#b9bcc4'; c.fillRect(0, 0, 16, 16); }));
const crumbs = pool(12, 0.024, 0.02, drawT(16, 16, (c) => { c.fillStyle = '#d63a62'; c.fillRect(0, 0, 16, 16); }));
const flies = pool(9, 0.05, 0.05, drawT(64, 64, (c) => { c.fillStyle = 'rgba(220,235,255,.8)'; for (const d of [-1, 1]) { c.beginPath(); c.ellipse(32 + d * 14, 22, 15, 8, d * -0.5, 0, 7); c.fill(); } c.fillStyle = '#18121c'; c.beginPath(); c.ellipse(32, 34, 13, 17, 0, 0, 7); c.fill(); }));
const stink = pool(5, 0.16, 0.5, drawT(128, 400, (c) => { c.strokeStyle = 'rgba(150,190,60,.9)'; c.lineWidth = 20; c.lineCap = 'round'; c.beginPath(); for (let y = 20; y < 380; y += 8) c[y > 20 ? 'lineTo' : 'moveTo'](64 + 34 * Math.sin(y * 0.034), y); c.stroke(); }), true);
const notes = pool(4, 0.2, 0.2, drawT(128, 128, (c) => { c.font = '900 120px Montserrat'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 18; c.strokeStyle = '#26141a'; c.fillStyle = '#ffd23f'; c.strokeText('!', 64, 70); c.fillText('!', 64, 70); }));
const rays = add(new THREE.PlaneGeometry(4.4, 4.4), new THREE.MeshBasicMaterial({ color: 0x9a8a70, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: tex(1024, 1024, (c) => { c.translate(512, 512); for (let i = 0; i < 16; i++) { const g = c.createRadialGradient(0, 0, 40, 0, 0, 510); g.addColorStop(0, 'rgba(255,220,120,.95)'); g.addColorStop(1, 'rgba(255,170,40,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 510, i / 16 * 6.2832, (i + 0.5) / 16 * 6.2832); c.fill(); } }) }), 0, 0, 0, scene, false);
const PO = [bills, conf, stars, puffs, crumbs, silv, flies, stink, notes];
const rain = (P, t, t0, x, y, z, w, v = 0.8) => P.forEach((m, i) => { const q = t - t0 - 1.4 * hash(i * 3.3); if (q < 0) return; m.visible = true; m.position.set(x + (hash(i * 7.1) - 0.5) * w + 0.08 * Math.sin(q * 3 + i), y - q * v * (0.8 + 0.4 * hash(i)), z + (hash(i * 2.9) - 0.5) * 0.9); m.rotation.set(q * 3 + i, q * 2.2 + i * 2, i); if (m.position.y < 0.02) m.visible = false; });
const burst = (t, t0, x, y, z) => conf.forEach((m, i) => { const q = t - t0 - 0.12 * hash(i * 9); if (q <= 0) return; m.visible = true; const a = 6.283 * hash(i * 5), v = 0.35 + 0.75 * hash(i * 3); m.position.set(x + Math.cos(a) * v * (1 - Math.exp(-q * 3)), Math.max(0.03, y + (0.4 + 1.2 * hash(i * 7)) * (1 - Math.exp(-q * 3)) - 0.7 * q * q), z + Math.sin(a) * v * 0.6); m.rotation.set(q * 9 + i, q * 7 + i * 2, i); });
const twinkle = (t, x, y, z, r = 0.2, n = 6, t0 = 0) => stars.slice(0, n).forEach((m, i) => { const q = ((t - t0) * 1.1 + i / n) % 1; if (t < t0) return; const a = i / n * 6.283 + 0.5; m.visible = true; m.position.set(x + Math.cos(a) * r * (0.7 + 0.5 * q), y + Math.sin(a) * r * (0.7 + 0.5 * q), z); m.scale.setScalar(Math.max(0.01, Math.sin(Math.PI * q) * 0.9)); m.rotation.z = q * 2; });
const popS = (t, a, d = 0.22) => (t < a ? 0.001 : Math.max(0.001, backOut(seg(t, a, a + d), 2.4)));
const tags = { fifty: S.mkTag('$50', 0.46, 1.62, 0.3, 0.46, 'stage') };
const tag = (k, t, a) => { const m = tags[k]; if (t < a) return; m.visible = true; m.scale.setScalar(popS(t, a)); m.rotation.z = 0.12 * Math.sin(t * 5 + a) + 0.5 * spring(t, a, 2.4, 4); };
const board = (k) => { const c = S.boardCv.getContext('2d'); c.clearRect(0, 0, 900, 760); c.beginPath(); c.roundRect(14, 14, 872, 732, 26); c.fillStyle = '#c9975c'; c.fill(); for (let i = 0; i < 110; i++) { c.fillStyle = 'rgba(80,40,10,.06)'; c.fillRect(20 + i * 8, 20, 3, 720); } c.lineWidth = 16; c.strokeStyle = '#26141a'; c.stroke(); c.textAlign = 'center'; c.fillStyle = '#26141a'; c.font = '900 104px Montserrat'; c.fillText('DAY 2', 450, 142); c.font = '900 84px Montserrat'; c.textAlign = 'left'; c.fillText('START', 74, 350); c.fillText('NOW', 74, 590); c.textAlign = 'right'; c.font = '900 200px Montserrat'; c.fillText('$8', 830, 388); if (k > 0) { c.save(); c.translate(650, 590); const s = 1 + 1.4 * (1 - easeOut(k)); c.scale(s, s); c.rotate(-0.06); c.textAlign = 'center'; c.fillStyle = '#c4271f'; c.font = '900 250px Montserrat'; c.fillText('$8', 0, 68); c.restore(); } S.boardTex.needsUpdate = true; };
let noteKey = -1; const noteAt = (k) => { const q = Math.round(k * 60); if (q === noteKey) return; noteKey = q; const c = S.noteCv.getContext('2d'); S.noteDraw(c, 700, 900); c.strokeStyle = 'rgba(224,30,30,.95)'; c.fillStyle = '#e01e1e'; c.lineWidth = 20; c.lineCap = 'round'; const u = seg(k, 0, 0.3), v = seg(k, 0.35, 0.6), w = seg(k, 0.65, 1); if (u > 0) { c.beginPath(); c.moveTo(150, 640); c.lineTo(lerp(150, 290, u), lerp(640, 575, u)); c.stroke(); } if (v > 0) { c.save(); c.translate(225, 745); c.rotate(-0.08); const z = 1 + 1.2 * (1 - easeOut(v)); c.scale(z, z); c.font = '900 170px Montserrat'; c.textAlign = 'center'; c.fillText('14', 0, 55); c.restore(); } if (w > 0) { c.beginPath(); for (let i = 0; i <= 50 * w; i++) { const q2 = -2.6 + i / 50 * 6.9; c.lineTo(350 + Math.cos(q2) * (290 + i * 0.4), 440 + Math.sin(q2) * 92 * (1 + i * 0.003)); } c.stroke(); } S.noteTex.needsUpdate = true; };

// ---------- shots ----------
const c3 = (ea, la, eb = ea, lb = la, fov = 38, ap = 0.012) => ({ a: V(...ea), la: V(...la), b: V(...eb), lb: V(...lb), fov, ap });
const cu = (x, z, y = 1.36, d = 1.5, dx = 0.12, push = 0.88, ap = 0.014) => c3([x + dx, y + 0.12, z + d], [x, y, z], [x + dx * 0.4, y + 0.06, z + d * push], [x, y, z], 38, ap);
const yB = (cy) => (2400 - cy) / 2400 * HB - 0.045, xB = (cx) => (cx - 750) / 2400 * HB;
