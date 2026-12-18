/* ---------- the clock down the side: London time, whoever is looking ---------- */
(() => {
  const el = document.getElementById('clock'); if (!el) return;
  const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit', hour12: false });
  let shown = '';
  const tick = () => {
    const [h, m] = fmt.format(new Date()).split(':');
    if (h + m !== shown) { shown = h + m; el.innerHTML = `${h}<span class="tick">:</span>${m}`; el.setAttribute('aria-label', `local time in London, ${h}:${m}`); }
  };
  tick(); setInterval(tick, 1000);
})();

(() => {
/* ---------- ink ---------- */
const BLUE = '#1537b8', DEEP = '#0b2287', CYAN = '#4fd0f5', SKY = '#2f74ec', SHADOW = 'rgba(6,14,70,.3)';
const INKS = [
  { bell: '#ffe014', glow: '#fff6b0', dots: '#ff8a12', heart: '#e3321b', arms: '#ff9416', hair: '#ffd60a' },   // yellow
  { bell: '#ff9a1a', glow: '#ffd27a', dots: '#e3321b', heart: '#b81f0f', arms: '#e3321b', hair: '#ffb020' },   // orange
  { bell: '#f3eedb', glow: '#ffffff', dots: '#ffb020', heart: '#ef4326', arms: '#ffd60a', hair: '#f3eedb' }    // cream, from the old site
];

const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = (a, b) => a + Math.random() * (b - a);
const ease = u => u * u * (3 - 2 * u);
const cv = document.getElementById('c'), g = cv.getContext('2d');
const pool = document.createElement('canvas'), Wc = pool.getContext('2d');   // the water, redrawn a few times a second
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

let W = 1, H = 1, D = 1, M = 1, t = 0, last = 0, poolAge = 1, rings = [], jellies = [], quiet = { l: 0, r: 0, t: 1e9 };

/* ---------- size ---------- */
function measure() { const r = document.querySelector('.links').getBoundingClientRect(); quiet = { l: r.left - 10, r: r.right + 10, t: r.top }; }
document.fonts?.ready.then(() => { measure(); poolAge = 1; });

const SIZES = [.105, .08, .065, .05];
function size() {
  W = innerWidth; H = innerHeight; M = Math.min(W, H);
  // big screens get 1.5x pixels, not 2x: halftone looks the same and it uses far less memory
  D = Math.min(devicePixelRatio || 1, W * H > 1.2e6 ? 1.5 : 2);
  for (const c of [cv, pool]) { c.width = Math.round(W * D); c.height = Math.round(H * D); }
  measure(); poolAge = 1;
  for (const k of INKS) { k.pattern = dotPattern(k.dots, 6); k.heartPattern = dotPattern(k.heart, 5); }
  const s = M * (W > H ? 1.25 : 1.3);
  if (!jellies.length) jellies = [jelly(s * SIZES[0], 0, .4, .62), jelly(s * SIZES[1], 1, .72, .38), jelly(s * SIZES[2], 2, .18, .3), jelly(s * SIZES[3], 0, .85, .85)];
  else jellies.forEach((j, i) => { j.R = s * SIZES[i]; settle(j); });
}

/* a little halftone tile, used for shading */
function dotPattern(ink, step) {
  const sp = Math.round(step * D), c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = c.height = sp; x.fillStyle = ink;
  for (const [a, b] of [[0, 0], [sp, 0], [0, sp], [sp, sp], [sp / 2, sp / 2]]) { x.beginPath(); x.arc(a, b, sp * .27, 0, TAU); x.fill(); }
  const p = g.createPattern(c, 'repeat'); p.setTransform(new DOMMatrix().scale(1 / D)); return p;
}

/* ---------- jellyfish ---------- */
const HAIRS = 9, ARMS = 4, LINKS = 14;
function jelly(R, ink, fx, fy) {
  const j = { goal: null, R, ink, x: fx * W, y: fy * H, a: 0, spin: 0, speed: 0, vx: 0, vy: 0, pulse: rnd(0, 1), period: rnd(2, 2.8), ph: rnd(0, 9), strands: [] };
  for (let k = 0; k < HAIRS + ARMS; k++) j.strands.push({ arm: k >= HAIRS, pts: Array.from({ length: LINKS }, () => ({ x: j.x, y: j.y })) });
  settle(j);
  return j;
}
function settle(j) { for (const s of j.strands) s.pts.forEach((p, i) => { p.x = j.x; p.y = j.y + i * j.R * .2; }); }

/* how squeezed the bell is: a quick squeeze, then a slow relax */
const squeeze = u => u < .22 ? ease(u / .22) : 1 - ease((u - .22) / .78);

function swim(j, dt) {
  const u0 = j.pulse; j.pulse = (j.pulse + dt / j.period) % 1;
  const chase = j.goal && t < j.goal.until;
  if (!chase) j.goal = null;
  if (j.pulse < u0) j.period = chase ? rnd(1.1, 1.4) : rnd(2, 2.8);
  if (j.pulse < .22) j.speed += j.R * (chase ? 12 : 7.5) * dt;          // the squeeze pushes it up...
  j.speed *= Math.exp(-dt * 1.6);                          // ...then it glides to a stop
  j.vy += j.R * .35 * dt;                                  // ...and sinks a little before the next one: the bob
  j.vx *= Math.exp(-dt * 1.2); j.vy *= Math.exp(-dt * 1.2);

  // lean gently from side to side, and away from the edges
  let lean = Math.sin(t * .23 + j.ph) * .28, grip = 3;
  if (j.x < W * .12) lean = .35; if (j.x > W * .88) lean = -.35;
  if (chase) {                                             // head for the spot that was clicked
    const dx = j.goal.x - j.x, dy = j.goal.y - (j.y - j.R * .5);
    if (Math.hypot(dx, dy) < j.R * 1.1) j.goal = null;
    else { lean = clamp(Math.atan2(dx, -dy), -2.5, 2.5); grip = 7; }
  }
  for (const o of jellies) if (o !== j) {
    const dx = j.x - o.x, dy = j.y - o.y, d = Math.hypot(dx, dy) || 1, min = (j.R + o.R) * 1.6;
    if (d < min) { const k = (1 - d / min) * M * .5 * dt; j.vx += dx / d * k; j.vy += dy / d * k; }
  }
  j.spin += (Math.atan2(Math.sin(lean - j.a), Math.cos(lean - j.a)) * grip - j.spin * (grip * .6 + .7)) * dt; j.a += j.spin * dt;

  const ux = Math.sin(j.a), uy = -Math.cos(j.a);
  const cap = M * .5, v = Math.hypot(j.vx, j.vy); if (v > cap) { j.vx *= cap / v; j.vy *= cap / v; }
  j.x = clamp(j.x + (ux * j.speed + j.vx) * dt, j.R, W - j.R);
  j.y += (uy * j.speed + j.vy) * dt;
  if (j.y > H + j.R) j.vy -= M * .4 * dt;                // pushed off the bottom: come back up
  if (j.y < -j.R * 4.5) { j.y = H + j.R * 1.5; j.x = rnd(.15, .85) * W; j.vx = j.vy = 0; settle(j); }   // off the top: back in at the bottom

  // tentacles trail behind, each link pulled after the one before it
  const c = squeeze(j.pulse), wd = j.R * (1 - .2 * c), nx = Math.cos(j.a), ny = Math.sin(j.a);
  j.strands.forEach((s, k) => {
    const f = s.arm ? (k - HAIRS - 1.5) / 1.5 * .28 : (k / (HAIRS - 1) - .5) * 1.8, p0 = s.pts[0];
    p0.x = j.x + nx * wd * f; p0.y = j.y + ny * wd * f;
    const seg = j.R * (s.arm ? .17 : .25);
    for (let i = 1; i < LINKS; i++) {
      const p = s.pts[i], q = s.pts[i - 1];
      const sway = Math.sin(t * 2.2 - i * .55 + k * 1.3 + j.ph) * j.R * (s.arm ? .08 : .09);
      p.x += (q.x - ux * seg + nx * sway - p.x) * Math.min(1, dt * 6);
      p.y += (q.y - uy * seg + ny * sway - p.y) * Math.min(1, dt * 6);
      const dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy) || 1;
      if (d > seg) { p.x = q.x + dx / d * seg; p.y = q.y + dy / d * seg; }
    }
  });
}

function bellPath(j) {
  const c = squeeze(j.pulse), wd = j.R * (1 - .2 * c), ht = j.R * (.82 + .22 * c), P = new Path2D(), n = 8;
  P.moveTo(-wd, 0);
  P.bezierCurveTo(-wd, -ht * .75, -wd * .55, -ht, 0, -ht);
  P.bezierCurveTo(wd * .55, -ht, wd, -ht * .75, wd, 0);
  for (let i = 0; i < n; i++) {                            // scalloped rim
    const x0 = wd - i * 2 * wd / n, x1 = x0 - 2 * wd / n, sag = j.R * (.07 + .04 * c);
    P.quadraticCurveTo((x0 + x1) / 2, sag + Math.sin(i * 2.1 + j.ph) * j.R * .015, x1, 0);
  }
  P.closePath();
  return { P, wd, ht };
}

function strand(s, w0) {
  const p = s.pts;
  g.beginPath(); g.moveTo(p[0].x, p[0].y);
  for (let i = 1; i < p.length - 1; i++) g.quadraticCurveTo(p[i].x, p[i].y, (p[i].x + p[i + 1].x) / 2, (p[i].y + p[i + 1].y) / 2);
  g.lineTo(p.at(-1).x, p.at(-1).y);
  g.lineWidth = w0; g.stroke();
}

function drawJelly(j) {
  const K = INKS[j.ink], { P, wd, ht } = bellPath(j), c = squeeze(j.pulse);
  g.lineCap = 'round'; g.lineJoin = 'round';

  // shadow on the pond floor
  g.save(); g.translate(j.x + j.R * .5, j.y + j.R * .9); g.rotate(j.a); g.fillStyle = SHADOW; g.fill(P); g.restore();

  // fine hair tentacles, then the frilly mouth arms on top
  g.strokeStyle = K.hair; g.globalAlpha = .85;
  for (const s of j.strands) if (!s.arm) strand(s, Math.max(1, j.R * .028));
  g.globalAlpha = 1; g.strokeStyle = K.arms;
  for (const s of j.strands) if (s.arm) { strand(s, j.R * .14); }
  g.strokeStyle = K.heart; g.setLineDash([j.R * .05, j.R * .07]);
  for (const s of j.strands) if (s.arm) strand(s, j.R * .06);
  g.setLineDash([]);

  // the bell
  g.save(); g.translate(j.x, j.y); g.rotate(j.a);
  g.globalAlpha = .96; g.fillStyle = K.bell; g.fill(P); g.globalAlpha = 1;
  g.save(); g.clip(P);
  g.fillStyle = K.pattern; g.fillRect(-wd * 1.1, -ht * .42, wd * 2.2, ht * .6);                  // halftone shade toward the rim
  g.fillStyle = K.glow; g.beginPath(); g.ellipse(-wd * .3, -ht * .68, wd * .3, ht * .17, -.5, 0, TAU); g.fill();   // highlight
  // the inner dome you can see through the bell
  g.fillStyle = K.heartPattern; g.strokeStyle = K.heart; g.lineWidth = j.R * .03;
  g.beginPath(); g.moveTo(-wd * .5, 0); g.bezierCurveTo(-wd * .5, -ht * .5, -wd * .25, -ht * .62, 0, -ht * .62);
  g.bezierCurveTo(wd * .25, -ht * .62, wd * .5, -ht * .5, wd * .5, 0); g.closePath(); g.fill(); g.stroke();
  g.restore();
  g.strokeStyle = K.dots; g.lineWidth = Math.max(1, j.R * .03); g.stroke(P);
  g.restore();
}

/* ---------- water: light caustics printed as halftone ---------- */
function caustic(x, y) {
  const px = x / M * 8 - 250, py = y / M * 8 - 250, tt0 = t * .28;
  let ix = px, iy = py, c = 1;
  for (let n = 0; n < 3; n++) {
    const tt = tt0 * (1 - 3.5 / (n + 1)), nx = px + Math.cos(tt - ix) + Math.sin(tt + iy), ny = py + Math.sin(tt - iy) + Math.cos(tt + ix);
    ix = nx; iy = ny;
    c += 1 / Math.hypot(px / (Math.sin(ix + tt) / .005), py / (Math.cos(iy + tt) / .005));
  }
  c = 1.17 - Math.pow(c / 3, 1.4);
  return Math.pow(Math.abs(c), 6);
}

function water() {
  Wc.setTransform(D, 0, 0, D, 0, 0);
  Wc.fillStyle = BLUE; Wc.fillRect(0, 0, W, H);
  const sp = clamp(M / 80, 9, 13), h = sp / 2, deep = new Path2D(), sky = new Path2D(), lit = new Path2D();
  for (const r of rings) r.R = r.a * r.max;
  for (let y = 0, j = 0; y < H + sp; y += h, j++) for (let x = (j & 1) * h; x < W + sp; x += sp) {
    let v = caustic(x, y);
    for (const r of rings) {
      const dx = x - r.x, dy = y - r.y; if (Math.abs(dx) > r.R + 40 || Math.abs(dy) > r.R + 40) continue;
      const d = Math.abs(Math.hypot(dx, dy) - r.R); if (d < 40) v += (1 - d / 40) * (1 - r.a) * r.k;
    }
    const nx = Math.max(quiet.l - x, x - quiet.r, 0), ny = Math.max(quiet.t - y, 0);   // keep the links readable
    v *= clamp(Math.hypot(nx, ny) / 50, .15, 1);
    v = clamp(v, 0, 1.2);
    const shade = .5 + .5 * Math.sin(x / M * 3.1 + t * .12) * Math.cos(y / M * 2.6 - t * .09);
    const rl = clamp((v - .14) * 2.2, 0, 1) * sp * .55, rs = clamp(shade * .8 - .35 + v * .5, 0, 1) * sp * .34, rd = clamp(.55 - shade * .7 - v, 0, 1) * sp * .42;
    if (rd > .5) { deep.moveTo(x + rd, y); deep.arc(x, y, rd, 0, TAU); }
    if (rs > .5 && rl < sp * .3) { sky.moveTo(x + h * .5 + rs, y + h * .5); sky.arc(x + h * .5, y + h * .5, rs, 0, TAU); }
    if (rl > .6) { lit.moveTo(x + rl, y); lit.arc(x, y, rl, 0, TAU); }
  }
  Wc.fillStyle = DEEP; Wc.fill(deep); Wc.fillStyle = SKY; Wc.fill(sky); Wc.fillStyle = CYAN; Wc.fill(lit);
}

/* ---------- input ---------- */
function ring(x, y, max = M * .45, k = 1) { rings.push({ x, y, a: 0, max, k }); if (rings.length > 10) rings.shift(); }
let ac;
function plip(f) {
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  try {
    ac = ac || new A(); if (ac.state !== 'running') ac.resume().catch(() => {});
    const n = ac.currentTime, o = ac.createOscillator(), v = ac.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(f * 2.2, n + .09);
    v.gain.setValueAtTime(.0001, n); v.gain.exponentialRampToValueAtTime(.16, n + .01); v.gain.exponentialRampToValueAtTime(.0001, n + .18);
    o.connect(v).connect(ac.destination); o.start(n); o.stop(n + .2);
  } catch (e) {}
}
function call(x, y) { for (const j of jellies) { j.goal = { x, y, until: t + 7 }; if (j.pulse > .5) j.pulse = 0; } }
let held = false;
cv.addEventListener('pointermove', e => { if (held) for (const j of jellies) if (j.goal) { j.goal.x = e.clientX; j.goal.y = e.clientY; j.goal.until = t + 7; } });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => held = false);
cv.addEventListener('pointerdown', e => {
  held = true;
  const x = e.clientX, y = e.clientY;
  const hit = jellies.find(j => Math.hypot(x - j.x, y - (j.y - j.R * .4)) < j.R * 1.15);
  if (hit) {                                                   // tap a jellyfish: a big pulse that shoots it upward
    hit.pulse = 0; hit.speed += hit.R * 4; hit.spin += (x < hit.x ? 1 : -1) * 1.5; ring(hit.x, hit.y, hit.R * 4, .8); plip(rnd(420, 560));
  } else {                                                     // tap the water: they all swim over to see
    ring(x, y); plip(rnd(700, 1100)); call(x, y);
  }
  if (calm) frame(0, true);
});

/* ---------- loop ---------- */
function frame(dt, force) {
  t += dt;
  for (const j of jellies) swim(j, dt);
  for (const r of rings) r.a += dt * .55; rings = rings.filter(r => r.a < 1);
  poolAge += dt;
  if (force || poolAge > 1 / 20) { poolAge = 0; water(); }   // the water moves slowly, so 20 updates a second is plenty
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(pool, 0, 0);
  g.setTransform(D, 0, 0, D, 0, 0);
  for (const j of [...jellies].sort((a, b) => a.R - b.R)) drawJelly(j);   // small ones look further away, so draw them first
}
let running = false;
function loop(n) {
  if (document.hidden) { running = false; return; }            // stop completely in a background tab
  const dt = Math.min(.033, (n - last) / 1000 || 0); last = n; frame(dt); requestAnimationFrame(loop);
}
function start() { if (calm || running || document.hidden) return; running = true; last = performance.now(); requestAnimationFrame(loop); }
document.addEventListener('visibilitychange', start);

let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { size(); if (calm) frame(0, true); }, 120); });
size();
if (calm) { for (let i = 0; i < 120; i++) for (const j of jellies) swim(j, 1 / 30); frame(0, true); }
else start();
})();
