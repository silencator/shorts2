// Benny: 2D cut-out drawn in code on a 1200x2400 canvas. drawBenny(ctx, pose) is a pure function of its inputs.
import { hash } from './lib.js';
export const BW = 1200, BH = 2400;
const INK = '#26141a', SKIN = '#e6ae83', SKIN_D = '#c07f62';
const curve = (c, p, closed = true) => { const n = p.length, g = (i) => closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))];
  c.beginPath(); c.moveTo(...p[0]);
  for (let i = 0; i < (closed ? n : n - 1); i++) { const a = g(i - 1), b = g(i), d = g(i + 1), e = g(i + 2);
    c.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, d[0], d[1]); }
  if (closed) c.closePath(); };
const spiky = (c, p, k = 0.1) => { c.beginPath(); c.moveTo(...p[0]); for (let i = 1; i <= p.length; i++) { const a = p[i - 1], b = p[i % p.length]; c.quadraticCurveTo((a[0] + b[0]) / 2 - (b[1] - a[1]) * k, (a[1] + b[1]) / 2 + (b[0] - a[0]) * k, b[0], b[1]); } c.closePath(); };
// fill + painted shadow on the right + grain + a line that is thick on the shadow side and thin in the light
function shape(c, path, fill, { sh = 'rgba(70,20,60,0.3)', dx = -34, dy = -20, lw = 7, seed = 1, box = [250, 50, 950, 2350], grain = 0.05 } = {}) {
  c.save(); path(); c.fillStyle = fill; c.fill(); c.clip();
  if (sh) { c.save(); c.beginPath(); c.rect(-500, -500, 2600, 3600); c.translate(dx, dy); const b = c.beginPath; c.beginPath = () => {}; const m = c.moveTo; path(); c.beginPath = b; c.restore(); c.save(); c.beginPath(); c.rect(-500, -500, 2600, 3600); addTo(c, path, dx, dy); c.fillStyle = sh; c.fill('evenodd'); c.restore(); }
  for (let i = 0; i < 260; i++) { const x = box[0] + hash(seed + i) * (box[2] - box[0]), y = box[1] + hash(seed + i * 3.7) * (box[3] - box[1]), l = 14 + 34 * hash(i * 1.9);
    c.strokeStyle = hash(i * 5.3) > 0.45 ? `rgba(40,10,30,${grain * 1.6})` : `rgba(255,255,255,${grain * 2})`; c.lineWidth = 2 + 3 * hash(i); c.beginPath(); c.moveTo(x, y); c.lineTo(x - l * 0.5, y + l); c.stroke(); }
  c.strokeStyle = INK; c.lineWidth = lw * 2.6; c.lineJoin = 'round'; c.save(); c.translate(lw * 0.55, lw * 0.4); path(); c.restore(); c.stroke(); c.restore();
  path(); c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); }
function addTo(c, path, dx, dy) { const b = c.beginPath; c.beginPath = () => {}; c.save(); c.translate(dx, dy); path(); c.restore(); delete c.beginPath; void b; }
const ell = (c, x, y, rx, ry, r = 0) => () => { c.beginPath(); c.ellipse(x, y, rx, ry, r, 0, Math.PI * 2); };
const line = (c, p, w, col = INK) => { curve(c, p, false); c.lineWidth = w; c.strokeStyle = col; c.lineCap = c.lineJoin = 'round'; c.stroke(); };
const limb = (c, p, w, col = SKIN) => { line(c, p, w + 15); line(c, p, w, col); line(c, p.map(([x, y]) => [x + w * 0.27, y + 3]), w * 0.42, SKIN_D + 'aa'); };
const taper = (c, p, w) => { for (let i = 0; i < 40; i++) { const u = i / 40, v = (i + 1.3) / 40, q = (k) => { const a = 1 - k; return [a * a * p[0][0] + 2 * a * k * p[1][0] + k * k * p[2][0], a * a * p[0][1] + 2 * a * k * p[1][1] + k * k * p[2][1]]; }; c.beginPath(); c.moveTo(...q(u)); c.lineTo(...q(Math.min(1, v))); c.lineWidth = w * (0.25 + 0.75 * Math.sin(Math.PI * Math.min(1, u * 0.85 + 0.15))); c.strokeStyle = INK; c.lineCap = 'round'; c.stroke(); } };
const finger = (c, p, w = 25) => { line(c, p, w + 12); line(c, p, w, SKIN); };

function moth(c, x, y, s, flap) { c.save(); c.translate(x, y); c.rotate(-0.25); c.scale(s, s);
  for (const d of [-1, 1]) { c.save(); c.scale(d * flap, 1);
    shape(c, () => curve(c, [[6, 0], [50, -58], [108, -62], [100, -8], [58, 14]]), '#c9b79a', { lw: 5, sh: null, box: [0, -70, 110, 20] });
    shape(c, () => curve(c, [[6, 6], [58, 12], [74, 48], [38, 62], [10, 34]]), '#a8937a', { lw: 5, sh: null, box: [0, 0, 80, 60] });
    c.fillStyle = '#5b4034'; c.beginPath(); c.arc(76, -34, 11, 0, 7); c.fill(); c.fillStyle = '#f0c65a'; c.beginPath(); c.arc(76, -34, 5, 0, 7); c.fill(); c.restore(); }
  shape(c, ell(c, 0, 8, 17, 40), '#8a7360', { lw: 5, sh: null }); shape(c, ell(c, 0, -36, 24, 22), '#9c8570', { lw: 5, sh: null });
  for (const d of [-1, 1]) { line(c, [[d * 8, -54], [d * 20, -82], [d * 40, -92]], 5); c.fillStyle = '#fff'; c.beginPath(); c.arc(d * 10, -38, 9.5, 0, 7); c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); c.fillStyle = INK; c.beginPath(); c.arc(d * 10 - 3, -35, 4.5, 0, 7); c.fill(); }
  c.restore(); }

export function drawBenny(c, { gaze = [0, 0], lid = 0.36, flap = 0.95 } = {}) {
  c.clearRect(0, 0, BW, BH);
  // legs
  limb(c, [[492, 1720], [478, 1960], [488, 2225]], 50); limb(c, [[712, 1720], [728, 1960], [716, 2225]], 50);
  for (const [x, y, d] of [[728, 1960, 1], [478, 1950, -1]]) { line(c, [[x - 17, y - 14], [x, y - 24], [x + 17, y - 14]], 5); line(c, [[x - 14, y + 18], [x, y + 25], [x + 14, y + 18]], 5); void d; }
  for (let i = 0; i < 15; i++) { const y = 1840 + i * 24, s = i % 2 ? 1 : -1; if (Math.abs(y - 1960) < 30) continue; line(c, [[722 + s * 11, y], [722 + s * 19, y + 13]], 3.5); }
  // feet, sock on the left with a hole, bare on the right, taped sandals
  const foot = (x, d, sock) => { shape(c, () => curve(c, [[x - d * 72, 2322], [x - d * 60, 2345], [x + d * 130, 2347], [x + d * 142, 2320], [x + d * 40, 2306]]), '#6b4530', { lw: 7, sh: null });
    shape(c, () => curve(c, [[x - d * 40, 2205], [x + d * 28, 2210], [x + d * 70, 2262], [x + d * 128, 2284], [x + d * 126, 2322], [x, 2326], [x - d * 56, 2318], [x - d * 52, 2260]]), sock ? '#ddd3bf' : SKIN, { lw: 7, dy: -14, dx: -10 });
    const n = sock ? 1 : 4; for (let i = 0; i < n; i++) { shape(c, ell(c, x + d * (122 - i * 24), 2306 + (i ? 4 : -2), i ? 13 : 20, i ? 13 : 18), SKIN, { lw: 5, sh: null }); }
    if (sock) { line(c, [[x + d * 103, 2282], [x + d * 98, 2300], [x + d * 104, 2322]], 6); c.fillStyle = '#fff3e2'; c.beginPath(); c.ellipse(x + d * 130, 2300, 6, 8, 0, 0, 7); c.fill(); }
    shape(c, () => curve(c, [[x - d * 6, 2322], [x + d * 6, 2236], [x + d * 52, 2244], [x + d * 74, 2322]]), '#7d5238', { lw: 6, sh: null });
    c.save(); c.translate(x + d * 32, 2282); c.rotate(d * 0.16); shape(c, () => { c.beginPath(); c.rect(-38, -20, 80, 36); }, '#b9bfc6', { lw: 5, sh: null }); line(c, [[-24, -8], [28, -10]], 3, '#eef2f5'); c.restore(); };
  shape(c, () => curve(c, [[452, 2010], [526, 2010], [522, 2120], [526, 2250], [450, 2250], [454, 2120]]), '#ddd3bf', { lw: 7, dx: -18, dy: 0 });
  for (const y of [2030, 2048]) line(c, [[458, y], [490, y + 6], [521, y]], 7, y < 2040 ? '#b8473f' : '#3f6d8c');
  foot(486, -1, true); foot(716, 1, false);
  // shorts
  shape(c, () => spiky(c, [[432, 1450], [772, 1450], [800, 1600], [822, 1790], [790, 1780], [760, 1800], [700, 1786], [628, 1800], [602, 1660], [576, 1800], [510, 1786], [450, 1802], [380, 1788], [404, 1600]], 0.02), '#56688c', { seed: 9, box: [380, 1450, 830, 1810] });
  line(c, [[602, 1560], [604, 1660]], 5); c.save(); c.translate(690, 1690); c.rotate(0.1); shape(c, () => { c.beginPath(); c.rect(-42, -38, 84, 76); }, '#b8584a', { lw: 5, sh: null }); c.setLineDash([12, 9]); c.lineWidth = 4; c.strokeStyle = '#f2dfb8'; c.strokeRect(-32, -28, 64, 56); c.setLineDash([]); c.restore();
  // empty pocket pulled out
  shape(c, () => curve(c, [[402, 1575], [452, 1590], [440, 1660], [400, 1712], [352, 1690], [356, 1620]]), '#efe6d2', { lw: 6 }); line(c, [[398, 1610], [392, 1680]], 4);
  // phone-cable belt
  line(c, [[424, 1530], [520, 1548], [640, 1548], [786, 1528]], 22); line(c, [[424, 1530], [520, 1548], [640, 1548], [786, 1528]], 12, '#f4f4f0');
  for (const p of [[[600, 1548], [540, 1500], [520, 1560], [600, 1552]], [[606, 1548], [668, 1502], [684, 1562], [606, 1552]], [[600, 1550], [584, 1610], [602, 1650]], [[608, 1550], [640, 1600], [634, 1690]]]) { line(c, p, 20); line(c, p, 11, '#f4f4f0'); }
  shape(c, () => { c.beginPath(); c.roundRect(617, 1688, 34, 46, 7); }, '#f4f4f0', { lw: 5, sh: null }); shape(c, () => { c.beginPath(); c.rect(624, 1734, 20, 22); }, '#aab0b8', { lw: 4, sh: null });
  // chest and collarbones behind the wide collar, then the neck
  shape(c, () => curve(c, [[540, 960], [660, 960], [720, 1000], [712, 1080], [600, 1130], [488, 1080], [480, 1000]]), SKIN, { lw: 5, sh: null });
  limb(c, [[600, 780], [596, 900], [602, 1040]], 84); c.fillStyle = SKIN; c.beginPath(); c.ellipse(601, 1050, 58, 46, 0, 0, 7); c.fill(); line(c, [[588, 885], [612, 905], [592, 922]], 5); line(c, [[512, 1010], [550, 1022], [582, 1046]], 5); line(c, [[690, 1010], [654, 1022], [622, 1046]], 5); line(c, [[602, 1052], [602, 1068]], 4);
  // shirt
  shape(c, () => curve(c, [[506, 990], [452, 1016], [440, 1120], [446, 1280], [420, 1440], [404, 1512], [500, 1530], [566, 1508], [650, 1534], [730, 1512], [806, 1522], [782, 1420], [758, 1270], [764, 1120], [750, 1016], [694, 990], [668, 1060], [600, 1092], [534, 1060]]), '#e9b92f', { seed: 4, box: [400, 980, 810, 1540], dx: -40, dy: -8 });
  line(c, [[494, 1002], [524, 1074], [600, 1112], [678, 1074], [706, 1002]], 5);
  c.save(); c.beginPath(); c.rect(430, 1130, 340, 400); c.clip(); c.textAlign = 'center'; c.fillStyle = 'rgba(125,45,30,0.82)'; c.font = '900 50px Montserrat'; c.save(); c.translate(602, 1210); c.rotate(-0.03); c.fillText('FUTURE', 0, 0); c.font = '900 37px Montserrat'; c.fillText('MILLIONAIRE', 0, 44); c.restore();
  c.globalAlpha = 0.9; for (let i = 0; i < 70; i++) { c.fillStyle = '#e9b92f'; c.beginPath(); c.arc(460 + 290 * hash(i * 2.2), 1165 + 95 * hash(i * 4.1), 1.5 + 4 * hash(i), 0, 7); c.fill(); } c.restore();
  for (const [x, y, rx, ry] of [[530, 1360, 44, 30], [560, 1395, 16, 13], [700, 1330, 20, 26]]) { c.fillStyle = 'rgba(130,70,20,0.38)'; c.beginPath(); c.ellipse(x, y, rx, ry, 0.4, 0, 7); c.fill(); }
  shape(c, () => curve(c, [[660, 1420], [704, 1408], [716, 1444], [682, 1466], [654, 1450]]), SKIN_D, { lw: 5, sh: null });
  for (const p of [[[470, 1060], [482, 1140], [470, 1200]], [[736, 1080], [722, 1150]], [[440, 1450], [500, 1400], [520, 1290]], [[770, 1450], [730, 1400]]]) line(c, p, 5, 'rgba(90,40,20,0.7)');
  // left arm: hand at the empty pocket
  limb(c, [[440, 1110], [352, 1320], [366, 1470], [392, 1560]], 42); finger(c, [[384, 1560], [362, 1590], [366, 1622]]); finger(c, [[396, 1566], [388, 1604], [394, 1636]]); finger(c, [[408, 1562], [416, 1598], [420, 1626]]); c.fillStyle = SKIN; c.beginPath(); c.arc(392, 1560, 24, 0, 7); c.fill();
  shape(c, () => curve(c, [[470, 1010], [420, 1050], [364, 1200], [380, 1232], [452, 1246], [478, 1180], [490, 1070]]), '#e9b92f', { seed: 6, box: [360, 1000, 500, 1250], dx: -16 });
  // right arm: open wallet with nothing in it
  limb(c, [[762, 1110], [872, 1310], [952, 1240], [972, 1130]], 42);
  shape(c, () => curve(c, [[730, 1010], [786, 1050], [848, 1190], [834, 1230], [764, 1250], [730, 1180], [716, 1070]]), '#e9b92f', { seed: 7, box: [700, 1000, 860, 1260], dx: -16 });
  c.save(); c.translate(985, 1052); c.rotate(0.1);
  shape(c, () => { c.beginPath(); c.moveTo(0, -70); c.lineTo(-118, -92); c.lineTo(-124, 44); c.lineTo(0, 70); c.lineTo(124, 44); c.lineTo(118, -92); c.closePath(); }, '#7a4a30', { seed: 8, box: [-130, -100, 130, 80] });
  line(c, [[0, -68], [0, 68]], 6); for (const d of [-1, 1]) { line(c, [[d * 14, -40], [d * 108, -60]], 5); line(c, [[d * 14, -10], [d * 110, -30]], 5); } c.setLineDash([9, 8]); c.lineWidth = 3; c.strokeStyle = '#d8a878'; c.beginPath(); c.moveTo(-108, 32); c.lineTo(-8, 54); c.moveTo(8, 54); c.lineTo(108, 32); c.stroke(); c.setLineDash([]); c.restore();
  for (let i = 0; i < 4; i++) finger(c, [[940 + i * 27, 1140 - i * 2], [942 + i * 27, 1108], [946 + i * 26, 1084 + (i % 2) * 5]]); finger(c, [[930, 1150], [902, 1120], [900, 1092]], 27); c.fillStyle = SKIN; c.beginPath(); c.ellipse(975, 1150, 46, 26, 0, 0, 7); c.fill(); line(c, [[934, 1168], [975, 1182], [1022, 1160]], 7);
  moth(c, 1015, 850, 1.0, flap); c.setLineDash([4, 15]); line(c, [[1000, 960], [965, 935], [1010, 915]], 5, 'rgba(255,240,210,0.8)'); c.setLineDash([]);
  // ears
  for (const d of [-1, 1]) { shape(c, () => curve(c, [[600 + d * 222, 470], [600 + d * 300, 440], [600 + d * 322, 510], [600 + d * 285, 590], [600 + d * 218, 590]]), SKIN, { dx: -14 }); line(c, [[600 + d * 250, 495], [600 + d * 288, 490], [600 + d * 280, 545], [600 + d * 254, 560]], 5); }
  // head
  shape(c, () => curve(c, [[600, 210], [748, 245], [834, 380], [832, 520], [806, 640], [730, 770], [600, 815], [470, 770], [394, 640], [368, 520], [366, 380], [452, 245]]), SKIN, { seed: 2, box: [360, 210, 840, 820], dx: -46, dy: -26 });
  c.save(); curve(c, [[394, 640], [470, 690], [600, 668], [730, 690], [806, 640], [730, 768], [600, 812], [470, 768]]); c.fillStyle = 'rgba(80,60,80,0.13)'; c.fill(); c.clip(); for (let i = 0; i < 210; i++) { const x = 400 + 400 * hash(i * 1.7), y = 655 + 160 * hash(i * 2.9); if (hash(Math.floor(x / 55) * 3.1 + Math.floor(y / 45)) < 0.3) continue; line(c, [[x, y], [x + 4 * (hash(i) - 0.5), y + 10]], 3.6, 'rgba(40,25,35,0.75)'); } c.restore();
  // eyes
  for (const d of [-1, 1]) { const x = 600 + d * 98, y = 505;
    c.fillStyle = 'rgba(110,55,95,0.36)'; c.beginPath(); c.ellipse(x, y + 52, 92, 64, 0, 0, 7); c.fill();
    c.save(); ell(c, x, y, 84, 88)(); c.fillStyle = '#fbf4e6'; c.fill(); c.clip(); c.strokeStyle = 'rgba(200,60,60,0.55)'; c.lineWidth = 3; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(x + d * 84, y + 5 + i * 15); c.lineTo(x + d * (58 - 6 * i), y + 12 + i * 12); c.stroke(); }
    const px = x + gaze[0] * 30, py = y + 14 + gaze[1] * 24; c.fillStyle = '#6d4a2c'; c.beginPath(); c.arc(px, py, 33, 0, 7); c.fill(); c.lineWidth = 5; c.strokeStyle = INK; c.stroke(); c.fillStyle = INK; c.beginPath(); c.arc(px, py, 18, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(px - 11, py - 12, 9, 0, 7); c.fill();
    const ly = y - 88 + 176 * lid; c.fillStyle = '#c98b70'; c.beginPath(); c.moveTo(x - 100, y - 100); c.lineTo(x + 100, y - 100); c.lineTo(x + 100, ly + d * 14); c.quadraticCurveTo(x, ly - 14, x - 100, ly - d * 14); c.fill(); c.strokeStyle = INK; c.lineWidth = 11; c.beginPath(); c.moveTo(x + 100, ly + d * 14); c.quadraticCurveTo(x, ly - 14, x - 100, ly - d * 14); c.stroke(); c.restore();
    ell(c, x, y, 84, 88)(); c.lineWidth = 7; c.strokeStyle = INK; c.stroke();
    line(c, [[x - 62, y + 104], [x, y + 122], [x + 62, y + 102]], 5, 'rgba(90,35,70,0.85)'); line(c, [[x - 40, y + 128], [x, y + 138], [x + 36, y + 128]], 4, 'rgba(90,35,70,0.5)');
    taper(c, [[x - d * 72, y - 142], [x + d * 10, y - 142], [x + d * 92, y - 96]], 27); }
  // nose
  shape(c, () => curve(c, [[588, 530], [614, 530], [634, 600], [660, 646], [630, 682], [590, 678], [562, 648], [576, 604]]), '#e29a7a', { lw: 6, dx: -14, dy: -8 }); c.fillStyle = 'rgba(255,255,255,0.45)'; c.beginPath(); c.ellipse(598, 634, 9, 13, 0.4, 0, 7); c.fill();
  // hopeful grin with a missing tooth
  const mouth = () => curve(c, [[484, 706], [540, 722], [610, 724], [680, 714], [724, 690], [704, 748], [640, 780], [560, 778], [504, 748]]);
  c.save(); mouth(); c.fillStyle = '#4a1420'; c.fill(); c.clip(); c.fillStyle = '#c8525a'; c.beginPath(); c.ellipse(610, 788, 62, 26, 0, 0, 7); c.fill();
  for (const [x, w, h] of [[500, 40, 34], [542, 42, 40], [630, 42, 40], [674, 40, 32]]) { c.beginPath(); c.roundRect(x, 694, w, h + 18, 6); c.fillStyle = '#f3e6bd'; c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke(); } c.restore(); mouth(); c.lineWidth = 7; c.strokeStyle = INK; c.stroke();
  line(c, [[470, 690], [480, 708], [476, 726]], 6); line(c, [[730, 672], [728, 692], [738, 708]], 6);
  // plaster
  c.save(); c.translate(752, 632); c.rotate(-0.5); shape(c, () => { c.beginPath(); c.roundRect(-44, -15, 88, 30, 14); }, '#f0cf9f', { lw: 5, sh: null }); c.strokeStyle = 'rgba(120,70,40,.6)'; c.lineWidth = 3; c.strokeRect(-14, -13, 28, 26); c.restore();
  // hair: greasy mop that falls to one side, a few loose strands
  shape(c, () => curve(c, [[378, 556], [352, 486], [318, 470], [336, 420], [296, 392], [334, 344], [318, 288], [372, 262], [386, 196], [452, 190], [500, 128], [566, 148], [640, 96], [700, 142], [776, 136], [806, 204], [868, 232], [862, 300], [908, 352], [868, 398], [884, 452], [846, 480], [826, 552], [812, 470], [796, 392], [742, 340], [716, 356], [690, 318], [640, 352], [604, 312], [540, 350], [500, 322], [452, 362], [424, 356], [396, 440]]), '#2b2740', { seed: 3, box: [260, 40, 940, 560], sh: 'rgba(0,0,0,0.3)' });
  for (const q of [[[600, 130], [612, 66], [668, 58]], [[700, 146], [742, 100], [792, 108]], [[470, 170], [436, 128], [398, 136]], [[334, 344], [282, 330], [262, 352]], [[862, 300], [924, 288], [946, 316]], [[604, 318], [622, 380], [604, 420]]]) line(c, q, 12, '#2b2740');
  for (const q of [[[660, 150], [540, 190], [430, 300]], [[690, 170], [600, 220], [530, 310]], [[720, 180], [690, 240], [670, 305]], [[750, 190], [800, 260], [826, 350]], [[640, 140], [480, 170], [380, 270]]]) line(c, q, 7, '#5d5a86');
}
