// Açılış: uygulamadakinin aynısı. Yıldızlı gökte ikonun güneş ve ay yarısı birleşir, ad yazılır,
// yıldızlar kayar ve sayfa renkli dalgalarla açılır. Oturumda bir kez oynar (kararı <head> verir).
(() => {
'use strict';
const root = document.documentElement;
if (!root.classList.contains('launch')) return;
const box = document.getElementById('launch'), cv = box.querySelector('canvas'), c = cv.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NAME = 350, EARLIEST = 1000, LATEST = 3500, LEAD = 300, REVEAL = 750, FADE = 250;   // ms
const BG = '#171436', BANDS = ['#4A3490', '#E07B55', '#FFD08A'], COUNT = BANDS.length + 1, LAG = .13;
const ANGLE = Math.PI / 3.4, dx = -Math.cos(ANGLE), dy = Math.sin(ANGLE);
const clamp = x => Math.min(1, Math.max(0, x));
const inOut = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const drift = x => Math.pow(clamp(x), 1.5);
let seed = 0x57A2;
const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const mix = (a, b, k) => Math.round(a + (b - a) * k);

const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2), reach = Math.min(w, 1000);
cv.width = w * dpr; cv.height = h * dpr; c.scale(dpr, dpr);
// Büyük ekranda gök seyrek kalmasın diye yıldız sayısı alanla artar.
const stars = Array.from({ length: Math.round(300 * Math.min(2.4, Math.max(1, w * h / 330000))) }, () => {
  const size = Math.pow(rnd(), 5), warm = rnd();
  return { x: rnd() * 1.7, y: 1 - rnd() * 1.45, r: .55 + 1.2 * size, light: .4 + .35 * rnd() + .25 * size,
    depth: .25 + .45 * rnd() + .3 * size, rgb: [mix(220, 255, warm), mix(230, 240, warm), mix(255, 218, warm)].join() };
});
const meteors = [[.86, .1, .02, .42, 1, .46], [1.12, .26, .08, .4, .9, .38], [.6, .04, .16, .4, .7, .3], [1.18, .02, .26, .42, .9, .42], [1.05, .4, .34, .36, .6, .28]];

// Sol alttan sağ üste ilerleyen dalgalı kenarın önünde kalan alan.
function sweep(reveal, i) {
  const p = clamp((reveal - LAG * i) / (1 - LAG * (COUNT - 1)));
  c.beginPath();
  if (p >= 1) return false;
  if (p <= 0) { c.rect(0, 0, w, h); return true; }
  const half = Math.hypot(w, h) / 2, amp = Math.min(w, h * 1.2) * .16, front = -half - amp + (2 * half + 2 * amp) * p;
  c.save(); c.translate(w / 2, h / 2); c.rotate(-ANGLE);
  for (let k = 0; k <= 28; k++) {
    const u = k / 28; c.lineTo(front + Math.sin(u * 1.8 * Math.PI + i * .55 + p * 1.4) * amp, -half + 2 * half * u);
  }
  c.lineTo(half * 2, half); c.lineTo(half * 2, -half); c.closePath(); c.restore();
  return true;
}
function halo(x, y, r, rgb, a) {
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
}
function sky(fall) {
  const g = c.createRadialGradient(w / 2, h * 1.05, 0, w / 2, h * 1.05, h * .85);
  g.addColorStop(0, 'rgba(58,47,120,.45)'); g.addColorStop(1, 'rgba(58,47,120,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.lineCap = 'round';
  for (const s of stars) {
    const way = reach * .95 * s.depth, moved = way * drift(fall), tail = moved - way * drift(fall - .09);
    const x = s.x * w + dx * moved, y = s.y * h + dy * moved;
    if (x - dx * tail < -8 || x > w + 8 || y - dy * tail > h + 8 || y < -8) continue;
    if (s.r > 1) halo(x, y, s.r * 5, s.rgb, .32 * s.light);
    if (tail > s.r) {
      const l = c.createLinearGradient(x, y, x - dx * tail, y - dy * tail); l.addColorStop(0, `rgba(${s.rgb},${.7 * s.light})`); l.addColorStop(1, `rgba(${s.rgb},0)`);
      c.strokeStyle = l; c.lineWidth = s.r * 1.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x - dx * tail, y - dy * tail); c.stroke();
    }
    c.fillStyle = `rgba(${s.rgb},${s.light})`; c.beginPath(); c.arc(x, y, s.r, 0, 7); c.fill();
  }
  for (const [mx, my, start, span, travel, len] of meteors) {
    const t = (fall - start) / span; if (t <= 0 || t >= 1) continue;
    const moved = reach * travel * t, tail = Math.min(reach * len, moved), a = Math.sin(Math.PI * Math.pow(t, .7)), b = 1.5;
    const x = mx * w + dx * moved, y = my * h + dy * moved, ex = x - dx * tail, ey = y - dy * tail;
    const l = c.createLinearGradient(x, y, ex, ey); l.addColorStop(0, `rgba(220,230,255,${a})`); l.addColorStop(.5, `rgba(220,230,255,${.35 * a})`); l.addColorStop(1, 'rgba(220,230,255,0)');
    c.fillStyle = l; c.beginPath(); c.moveTo(ex, ey); c.lineTo(x - dy * b, y + dx * b); c.lineTo(x + dy * b, y - dx * b); c.fill();
    halo(x, y, b * 7, '220,230,255', .55 * a); c.fillStyle = `rgba(255,255,255,${a})`; c.beginPath(); c.arc(x, y, b, 0, 7); c.fill();
  }
}
function paint(fall, reveal) {
  c.clearRect(0, 0, w, h);
  for (let i = BANDS.length; i > 0; i--) if (sweep(reveal, i)) { c.fillStyle = BANDS[i - 1]; c.fill(); }
  if (sweep(reveal, 0)) { c.save(); c.clip(); c.fillStyle = BG; c.fillRect(0, 0, w, h); sky(fall); c.restore(); }
}

const wait = ms => new Promise(ok => setTimeout(ok, ms)), t0 = performance.now(), since = () => performance.now() - t0;
// Güneş ve ay dairesi, adın "o" harfi olarak yerine uçar.
function landing(disc, target) {
  const icon = document.querySelector(target).getBoundingClientRect(), d = disc.getBoundingClientRect();
  if (icon.bottom > innerHeight) return { x: 0, y: 0, k: 1.5, gone: true };   // harf ekranda değilse logo yerinde söner
  return { x: icon.left + icon.width / 2 - (d.left + d.width / 2), y: icon.top + icon.height / 2 - (d.top + d.height / 2), k: icon.width / d.width };
}
const done = () => { root.classList.remove('launch'); box.remove(); };
(async () => {
  // İkonun görselleri gelmeden başlamaz; gelmezse sayfa bekletilmez.
  await Promise.race([Promise.all([...box.querySelectorAll('img')].map(i => i.decode().catch(() => {}))), wait(1200)]);
  const begun = since();
  paint(0, 0); box.classList.add('on');
  await wait(calm ? 0 : NAME); box.classList.add('named');
  // Arkadaki gök hazır olana kadar logo durur; açılış takılmadan oynasın.
  while (since() < LATEST && (root.dataset.sky !== 'ready' || since() - begun < EARLIEST)) await wait(30);
  if (calm) { box.classList.add('fade'); await wait(FADE); return done(); }
  box.classList.add('open');
  const disc = box.querySelector('.launch-disc'), star = box.querySelector('.star'), name = box.querySelector('.launch-name'), to = landing(disc, '.o'), dot = landing(star, '.o .dot'), start = performance.now();
  requestAnimationFrame(function step(now) {
    const t = Math.max(0, now - start), reveal = inOut(clamp((t - LEAD) / REVEAL));
    paint(clamp(t / (LEAD + REVEAL)), reveal);
    disc.style.transform = `translate(${to.x * reveal}px,${to.y * reveal}px) scale(${1 + (to.k - 1) * reveal})`;
    if (to.gone) disc.style.opacity = clamp(1 - reveal * 1.8);
    star.style.transform = `translate(${dot.x * reveal}px,${dot.y * reveal}px) scale(${1 + (dot.k - 1) * reveal})`;
    if (dot.gone) star.style.opacity = clamp(1 - reveal * 1.8);
    name.style.opacity = clamp(1 - reveal * 2.2);
    if (t < LEAD + REVEAL) return requestAnimationFrame(step);
    // Yerine oturdu: altında gerçek ikon belirir.
    root.classList.add('landed'); setTimeout(() => { done(); root.classList.remove('landed'); }, 380);
  });
})();
})();
