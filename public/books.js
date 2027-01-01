// Kitaplık bölümündeki kitaplar: uygulamadaki satın alma kutlamasının aynısı (BookCelebration.swift).
// Kapak açılır, sayfalardan ışık yükselir: Tasavvuf'ta sarmal, Felsefe'de ampul, Motivasyon'da adımlar.
// Yalnızca görünen sahne çizilir; hareketi azalt seçiliyse tek durağan kare kalır.
(() => {
'use strict';
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, TAU = Math.PI * 2;
const PEAK = .9, STILL = 4.2, TALL = 2.05, TOP = .01;   // sanal ekran: boy = en × 2,05; sahne üstten bu orandan başlar
const SIDE_PAD = .28, TOP_PAD = .42;                     // tuval sahneden bu kadar (en oranı) taşar, hale kesilmesin; style.css ile aynı
const BLUE = [148, 199, 255], WARM = [255, 213, 138], AMBER = [255, 168, 77], GOLD = [255, 204, 115], ROSE = [255, 158, 140], SUN = [255, 209, 107], LEAF = [199, 242, 128];
const css = (c, a) => `rgba(${c},${Math.max(0, a)})`, WHITE = [255, 255, 255];
const step = (e, from, over) => { const t = Math.min(Math.max((e - from) / over, 0), 1); return t * t * (3 - 2 * t); };
const noise = (i, salt) => { const v = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453; return v - Math.floor(v); };

// Parlak çekirdek ve yumuşak hale; her renk bir kez çizilip saklanır.
const sprites = new Map();
function sprite(color) {
  const key = color.join(); if (sprites.has(key)) return sprites.get(key);
  const s = document.createElement('canvas'); s.width = s.height = 96;
  const c = s.getContext('2d'), g = c.createRadialGradient(48, 48, 0, 48, 48, 48);
  g.addColorStop(0, '#fff'); g.addColorStop(.2, css(color, .7)); g.addColorStop(.45, css(color, .18)); g.addColorStop(1, css(color, 0));
  c.fillStyle = g; c.fillRect(0, 0, 96, 96); sprites.set(key, s); return s;
}
function light(c, x, y, r, color, a) {
  if (a <= .01 || r <= .1) return;
  c.globalAlpha = Math.min(a, 1); c.drawImage(sprite(color), x - r * 4, y - r * 4, r * 8, r * 8); c.globalAlpha = 1;
}
function radial(c, x, y, r0, r1, stops) {
  const g = c.createRadialGradient(x, y, r0, x, y, Math.max(r1, r0 + .01)); for (const [at, col] of stops) g.addColorStop(at, col); return g;
}

/* ---------- Tasavvuf: genişleyen sarmalda dönerek yükselen ışıklar ---------- */
function whirl(c, W, H, mid, bw, e) {
  const at = (angle, age, radius) => [mid.x + Math.cos(angle) * radius, mid.y - bw * .2 - H * .4 * age + Math.sin(angle) * radius * .26];
  const grown = step(e, 0, 1.8);
  c.lineCap = 'round';
  for (let arm = 0; arm < 3; arm++) for (let s = 0; s < 64; s++) {
    const ang = a => arm * TAU / 3 + a * 2.1 * TAU - e * 1.5, rad = a => W * .36 * (.1 + .9 * a);
    const from = s / 64 * grown, to = (s + 1) / 64 * grown, near = .35 + .65 * (Math.sin(ang(from)) + 1) / 2;
    c.strokeStyle = css(arm === 1 ? ROSE : GOLD, Math.sin(Math.PI * from) * near * .5); c.lineWidth = 1 + 2.2 * near;
    c.beginPath(); c.moveTo(...at(ang(from), from, rad(from))); c.lineTo(...at(ang(to), to, rad(to))); c.stroke();
  }
  for (let i = 0; i < 170; i++) {
    const born = i / 170 * 3.6; if (e <= born) continue;
    const age = (e - born) % 3.6 / 3.6, angle = i % 3 * TAU / 3 + age * 2.1 * TAU + (noise(i, 1) - .5) * .5;
    const [x, y] = at(angle, age, W * .36 * (.1 + .9 * age) * (.86 + .28 * noise(i, 2))), near = .55 + .45 * (Math.sin(angle) + 1) / 2;
    light(c, x, y, (2 + 2.8 * noise(i, 3)) * near, i % 4 ? GOLD : ROSE, Math.sin(Math.PI * age) * near);
  }
}

/* ---------- Felsefe: ışıktan çizilip yanan ampul ---------- */
const bez = (p, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t;
  return [0, 1].map(k => u * u * u * p[0][k] + 3 * u * u * t * p[1][k] + 3 * u * t * t * p[2][k] + t * t * t * p[3][k]); });
const SIDE = [...bez([[-.3, .76], [-.32, .38], [-.8, .26], [-.8, -.2]]), ...bez([[-.8, -.2], [-.8, -.64], [-.44, -1], [0, -1]]).slice(1)];
const WHOLE = [...SIDE, ...SIDE.map(([x, y]) => [-x, y]).reverse()];
const WIRE = [[-.13, .72], ...Array.from({ length: 61 }, (_, i) => { const t = i / 60, a = t * 4 * TAU; return [-.3 + .6 * t + .045 * Math.sin(a), .02 - .075 * (1 - Math.cos(a))]; }), [.13, .72]];
const CAP = [[.3, .8], [.29, .91], [.25, 1.02], [.13, 1.12]];
// Çizginin baştan verilen oranı kadarı.
function part(points, share) {
  const len = [0]; for (let i = 1; i < points.length; i++) len.push(len[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  const want = len.at(-1) * share, out = [points[0]];
  for (let i = 1; i < points.length; i++) {
    if (len[i] <= want) { out.push(points[i]); continue; }
    const k = (want - len[i - 1]) / (len[i] - len[i - 1]); out.push([0, 1].map(j => points[i - 1][j] + (points[i][j] - points[i - 1][j]) * k)); break;
  }
  return out;
}
function bulb(c, W, H, mid, bw, e) {
  const S = Math.min(W * .27, H * .122), m = { x: mid.x, y: H * .185 }, heart = { x: m.x, y: m.y - S * .16 };
  const lit = step(e, 2.1, .5), flash = lit * (1 - step(e, 2.45, .9)), breath = lit * (.94 + .06 * Math.sin(e * 2.2));
  const put = (pts, sx = 1) => pts.map(([x, y]) => [m.x + x * S * sx, m.y + y * S]);
  const trace = pts => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); };
  const glow = (pts, col, w, a) => { trace(pts); for (const [k, s] of [[5.5, .1], [3, .2], [1.5, .6]]) { c.lineWidth = w * k; c.strokeStyle = css(col, a * s); c.stroke(); } c.lineWidth = w * .6; c.strokeStyle = css(WHITE, a * .85); c.stroke(); };
  const edge = (pts, w, a, hot) => { if (lit < 1) glow(pts, BLUE, w, a * (1 - lit)); if (lit > 0) glow(pts, hot, w, a * lit); };
  c.lineCap = c.lineJoin = 'round';
  for (let i = 0; i < 36; i++) {
    const rise = step(e, noise(i, 7) * .8, 1.4), x = W * noise(i, 4), y = H * .4 * noise(i, 5);
    light(c, mid.x + (x - mid.x) * rise, mid.y + (y - mid.y) * rise, .8 + noise(i, 6), BLUE, rise * (.35 + .25 * Math.sin(e * 2 + i)));
  }
  if (lit > 0) {
    const reach = S * (2.5 + .5 * flash);
    c.fillStyle = radial(c, heart.x, heart.y, 0, reach, [[0, css(WARM, .55 * breath)], [.4, css(AMBER, .22 * breath)], [1, css(AMBER, 0)]]);
    c.beginPath(); c.arc(heart.x, heart.y, reach, 0, TAU); c.fill();
    for (let r = 0; r < 14; r++) {
      const a = r / 14 * TAU + e * .07, inner = S * 1.02, outer = S * (r % 2 ? 1.42 : 1.72) * (.75 + .25 * lit), down = Math.max(0, Math.sin(a)), k = (.5 + .3 * flash) * breath * (1 - down * down);
      c.strokeStyle = radial(c, heart.x, heart.y, inner, outer, [[0, css(WARM, k)], [1, css(WARM, 0)]]); c.lineWidth = 2.4;
      c.beginPath(); c.moveTo(heart.x + Math.cos(a) * inner, heart.y + Math.sin(a) * inner); c.lineTo(heart.x + Math.cos(a) * outer, heart.y + Math.sin(a) * outer); c.stroke();
    }
  }
  for (let i = 0; i < 26; i++) {
    const age = (e - i / 26 * 1.9) / .95; if (age <= 0 || age >= 1) continue;
    const y0 = mid.y - bw * .3;
    light(c, mid.x + Math.sin(age * TAU + i * 2.4) * bw * .28 * (1 - age), y0 + (m.y + S * 1.1 - y0) * age, 1.6 + 1.6 * noise(i, 3), i % 3 ? BLUE : WARM, Math.sin(Math.PI * age));
  }
  const drawn = step(e, .55, 1.1); if (drawn <= 0) return;
  const inside = put(WHOLE);
  trace(inside); c.closePath(); c.fillStyle = radial(c, heart.x, heart.y, 0, S, [[0, css(BLUE, .05 * drawn)], [1, css(BLUE, .2 * drawn)]]); c.fill();
  if (lit > 0) { c.fillStyle = radial(c, heart.x, heart.y, 0, S * 1.05, [[0, css(WHITE, (.55 + .35 * flash) * breath)], [.35, css(WARM, .6 * breath)], [1, css(AMBER, .28 * breath)]]); c.fill(); }
  for (const sx of [1, -1]) {
    const line = part(put(SIDE, sx), drawn); edge(line, 2.2, 1, WARM);
    if (drawn < 1) light(c, ...line.at(-1), 5, BLUE, 1);
  }
  c.strokeStyle = css(WHITE, .5 * step(e, 1.5, .5)); c.lineWidth = S * .055;
  c.beginPath(); c.arc(m.x, m.y - .2 * S, .62 * S, 196 * Math.PI / 180, 238 * Math.PI / 180); c.stroke();
  CAP.forEach(([half, y], i) => {
    const k = step(e, 1.35 + i * .1, .3); if (k <= 0) return;
    edge(put(Array.from({ length: 13 }, (_, j) => { const t = j / 12; return [half * k * (2 * t - 1), y + .12 * t * (1 - t)]; })), 3.2, .9 * k, WARM);
  });
  const wire = step(e, 1.5, .6);
  if (wire > 0) { edge(part(put(WIRE), wire), 1.8 + 1.2 * lit, .8 + .2 * lit, AMBER); light(c, m.x, m.y - S * .02, S * .13 * (1 + .8 * flash), WARM, breath); }
  if (lit > 0) for (let i = 0; i < 30; i++) {
    const even = i % 2 === 0, tilt = even ? .42 : -.42, a = i / 30 * TAU + e * (even ? .75 : -.6), r = S * (1.42 + .16 * noise(i, 8)) * (.6 + .4 * lit);
    const x = Math.cos(a) * r, y = Math.sin(a) * r * .34, near = (Math.sin(a) + 1) / 2;
    light(c, heart.x + x * Math.cos(tilt) - y * Math.sin(tilt), heart.y + x * Math.sin(tilt) + y * Math.cos(tilt), (1 + 1.5 * noise(i, 9)) * (.6 + .6 * near), i % 3 ? WARM : BLUE, lit * (.3 + .6 * near));
  }
}

/* ---------- Motivasyon: kıvrılan yolda tek tek yanan adımlar ve yukarıdaki ışık ---------- */
function path(c, W, H, mid, bw, e) {
  const bottom = mid.y - bw * .5, top = H * .15, N = 15;
  for (let i = 0; i < N; i++) {
    const lit = step(e, .3 + i * .085, .3), d = i / N; if (lit <= 0) continue;
    light(c, mid.x + Math.sin(d * 2.5 * Math.PI) * W * .2 * (1 - d), bottom + (top - bottom) * (1 - (1 - d) ** 1.35), (6.2 - 4.2 * d) * (1 + .5 * (1 - lit)), i % 3 ? SUN : LEAF, lit);
  }
  const arrival = .3 + N * .085, bloom = step(e, arrival, .7); if (bloom <= 0) return;
  for (let r = 0; r < 16; r++) {
    const a = r / 16 * TAU + e * .12, L = W * (r % 2 ? .28 : .42) * bloom;
    c.fillStyle = radial(c, mid.x, top, 0, L, [[0, css(SUN, .5)], [1, css(SUN, 0)]]);
    c.beginPath(); c.moveTo(mid.x, top); for (const s of [-.035, .035]) c.lineTo(mid.x + Math.cos(a + s) * L, top + Math.sin(a + s) * L); c.fill();
  }
  light(c, mid.x, top, 24 * bloom, SUN, 1);
  for (let i = 0; i < 42; i++) {
    const life = 2.2 + noise(i, 1), age = e - arrival - noise(i, 2) * .9; if (age <= 0) continue;
    const p = age % life / life, a = noise(i, 3) * TAU, reach = W * (.16 + .34 * noise(i, 4)) * (1 - (1 - p) ** 2);
    light(c, mid.x + Math.cos(a) * reach, top + Math.sin(a) * reach * .7 + H * .16 * p * p, 1.2 + 1.6 * noise(i, 5), i % 3 ? SUN : LEAF, Math.sin(Math.PI * p) * .9);
  }
}

const SCENES = { sufism: whirl, philosophy: bulb, motivation: path };
function draw(s, e) {
  const W = s.el.clientWidth, h = s.el.clientHeight, H = W * TALL, d = Math.min(devicePixelRatio || 1, 2), c = s.c;
  const cw = Math.round(W * (1 + 2 * SIDE_PAD) * d), ch = Math.round((h + W * TOP_PAD) * d);
  if (s.cv.width !== cw || s.cv.height !== ch) { s.cv.width = cw; s.cv.height = ch; }
  const open = step(e, PEAK, 1), enter = step(e, 0, .55);
  s.el.style.setProperty('--open', open); s.el.style.setProperty('--enter', .7 + .3 * enter); s.el.classList.toggle('turned', open * 158 > 90);
  c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, cw, ch);
  if (e <= PEAK) return;
  c.translate(W * SIDE_PAD, W * TOP_PAD - H * TOP); c.globalCompositeOperation = 'lighter';
  SCENES[s.el.dataset.book](c, W, H, { x: W / 2, y: H * .47 }, W * .33, e - PEAK);
  c.globalCompositeOperation = 'source-over';
}

const scenes = [...document.querySelectorAll('.tome')].map((el, i) => ({ el, i, cv: el.querySelector('canvas'), start: 0, on: false }));
for (const s of scenes) s.c = s.cv.getContext('2d');
if (calm) { const still = () => scenes.forEach(s => draw(s, STILL)); still(); addEventListener('resize', still); return; }
let running = false;
function frame(ms) {
  const live = scenes.filter(s => s.on); if (!live.length) { running = false; return; }
  for (const s of live) draw(s, Math.max(0, ms / 1000 - s.start));
  requestAnimationFrame(frame);
}
// Sahne ekrana girince başlar, çıkınca durur; yeniden girince baştan açılır. Yan yana olanlar sırayla açılır.
const io = new IntersectionObserver(es => es.forEach(({ target, intersectionRatio: r }) => {
  const s = scenes.find(s => s.el === target);
  if (r >= .45 && !s.on) { s.on = true; s.start = performance.now() / 1000 + (innerWidth > 820 ? s.i * .45 : 0); if (!running) { running = true; requestAnimationFrame(frame); } }
  else if (r === 0 && s.on) { s.on = false; draw(s, 0); }
}), { threshold: [0, .45] });
for (const s of scenes) { draw(s, 0); io.observe(s.el); }
})();
