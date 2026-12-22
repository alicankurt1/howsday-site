(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };

/* ---------- Gökyüzü: Samanyolu durur, yıldızlar akar, dağlar yerinde ---------- */
const sky = $('#sky');
const FRAG = `#version 300 es
precision highp float;
uniform sampler2D glow, stars, ridge;
uniform vec2 res, tilt; uniform float t, look;
out vec4 o;
const float A = 2688./1512., Z = 1.2;
// Yıldızlar ekranın üstündeki bir kutbun çevresinde döner. Görsel sonlu olduğu için iki evre
// dönüşümlü belirip söner; biri aynalı, böylece aynı yıldız iki kez görünmez.
vec3 flow(vec2 p, float k){
  float T = 46., f = fract(t/T + k);
  float a = (f - .5) * T * .0075;
  vec2 c = vec2(.72*A, -.4), d = p - c;
  vec2 q = c + mat2(cos(a), sin(a), -sin(a), cos(a)) * d;
  float w = 1. - abs(2.*f - 1.); w = w*w*(3. - 2.*w);
  vec2 uv = vec2(q.x/A, q.y);
  if (k > .25) uv.x = 1.09 - uv.x;
  vec3 s = texture(stars, uv).rgb;
  float tw = .82 + .32 * sin(t*1.9 + 7.*sin(uv.x*97.) + 7.*cos(uv.y*83.));
  return s * w * tw;
}
void main(){
  vec2 v = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y) / res;
  float a = res.x / res.y;
  // görseli ekranı kaplayacak şekilde yerleştir
  vec2 span = a < A ? vec2(a/A, 1.) / Z : vec2(1., A/a) / Z;
  float fx = mix(.3, .5, smoothstep(.6, 1.5, a));
  float x0 = clamp(fx - span.x*.5, .02, .98 - span.x);
  float y0 = mix(1. - span.y, .0, look);
  vec2 uv = vec2(x0, y0) + v*span;
  vec2 s = uv + tilt*vec2(.004, .003);
  vec3 col = texture(glow, s).rgb;
  col *= 1.12 + .05*sin(t*.23);
  float air = 1. - smoothstep(.62, .84, uv.y)*.75;
  vec2 p = vec2(s.x*A, s.y);
  col += (flow(p, 0.) + flow(p, .5)) * air * 1.12;
  // dağlar: yakında oldukları için bakış yukarı kalkınca daha hızlı iner
  vec2 r = uv + tilt*vec2(.014, .006) + vec2(0., -look*.16);
  float ry = (r.y - 1200./1512.) / (312./1512.);
  if (ry > 0.) { vec4 m = texture(ridge, vec2(r.x, min(ry, .985))); col = mix(col, m.rgb, m.a); }
  col *= 1. - .24*look;   // aşağıda yazılar okunsun
  o = vec4(col, 1.);
}`;
let gl, u = {}, ready = false;
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
async function initSky() {
  gl = sky.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position = vec4(p*2.-1., 0., 1.); }`));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(p); gl.useProgram(p); gl.bindVertexArray(gl.createVertexArray());
  for (const n of ['glow', 'stars', 'ridge', 'res', 'tilt', 't', 'look']) u[n] = gl.getUniformLocation(p, n);
  const imgs = await Promise.all(['sky-glow.jpg', 'sky-stars.jpg', 'ridge.png'].map(f => load('/assets/' + f)));
  imgs.forEach((im, i) => {
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    const wrap = i === 2 ? gl.CLAMP_TO_EDGE : gl.MIRRORED_REPEAT;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  });
  gl.uniform1i(u.glow, 0); gl.uniform1i(u.stars, 1); gl.uniform1i(u.ridge, 2);
  ready = true; resize();
}
sky.addEventListener('webglcontextlost', e => { e.preventDefault(); ready = false; });
sky.addEventListener('webglcontextrestored', () => initSky().catch(() => {}));

/* ---------- Işıklar ---------- */
function drawStar(c, x, y, r, color, a = 1) {
  if (a <= 0) return;
  c.save(); c.globalAlpha = a; c.globalCompositeOperation = 'lighter'; c.translate(x, y);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r * 3.4);
  g.addColorStop(0, color); g.addColorStop(.18, color + '88'); g.addColorStop(.5, color + '22'); g.addColorStop(1, color + '00');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 3.4, 0, 7); c.fill();
  c.fillStyle = '#fffaf0';
  for (const [w, h] of [[r * .17, r * 2.3], [r * 1.7, r * .14]]) {
    c.beginPath(); c.moveTo(0, -h); c.quadraticCurveTo(0, 0, w, 0); c.quadraticCurveTo(0, 0, 0, h);
    c.quadraticCurveTo(0, 0, -w, 0); c.quadraticCurveTo(0, 0, 0, -h); c.fill();
  }
  c.beginPath(); c.arc(0, 0, r * .36, 0, 7); c.fill(); c.restore();
}
function drawMoon(c, x, y, r, phase, a = 1) {
  if (a <= 0) return;
  c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(-.35);
  const g = c.createRadialGradient(0, 0, r * .6, 0, 0, r * 2.4);
  g.addColorStop(0, 'rgba(165,190,255,.28)'); g.addColorStop(1, 'rgba(165,190,255,0)');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 2.4, 0, 7); c.fill();
  c.fillStyle = '#1b2746'; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
  const l = c.createLinearGradient(-r, -r, r, r); l.addColorStop(0, '#f1f3fb'); l.addColorStop(1, '#a9b6d6');
  c.fillStyle = l; c.beginPath(); c.arc(0, 0, r, Math.PI / 2, Math.PI * 1.5);
  c.ellipse(0, 0, Math.abs(1 - 2 * phase) * r, r, 0, -Math.PI / 2, Math.PI / 2, phase < .5); c.fill();
  c.restore();
}
const draw = (c, l, x, y, r, a) => l.phase == null ? drawStar(c, x, y, r, l.color, a) : drawMoon(c, x, y, r * .95, l.phase, a);

/* ---------- Telefonun içi: dokun → duygu → ışık göğe → ay takımyıldızı olur ---------- */
const feelings = JSON.parse($('#feelings').textContent);
const phone = $('#phone'), steps = {}, sent = [];
for (const k of ['ask', 'feel', 'done', 'month']) steps[k] = $('.step.' + k, phone);
const film = $('video', steps.month);
let later = 0;
const show = name => { for (const k in steps) steps[k].hidden = k !== name; phone.dataset.step = name; };
// Işıkların göğe yerleşeceği yerler (ekran oranı); telefonun ve yazının üstüne gelmez.
const WIDE = [[.54,.15],[.93,.2],[.47,.1],[.9,.52],[.55,.4],[.95,.36],[.5,.27],[.91,.09],[.56,.6]];
const TALL = [[.9,.3],[.1,.36],[.92,.46],[.08,.52],[.11,.27],[.91,.6],[.09,.66],[.93,.38],[.07,.44]];
for (const b of steps.ask.querySelectorAll('button')) b.addEventListener('click', () => {
  const kind = b.dataset.kind, h = $('h2', steps.feel), box = $('.choices', steps.feel);
  h.textContent = h.dataset[kind]; box.textContent = '';
  for (const f of feelings[kind]) {
    const k = document.createElement('button'), c = document.createElement('canvas');
    c.width = c.height = 192; const x = c.getContext('2d'); x.scale(3, 3);
    draw(x, f, 32, 32, f.phase == null ? 9 : 14, 1);
    k.append(c, f.name); box.append(k);
    k.addEventListener('click', () => {
      const r = c.getBoundingClientRect();
      if (sent.length >= WIDE.length) sent.shift();
      const used = sent.map(l => l.spot), spot = WIDE.findIndex((_, i) => !used.includes(i));
      sent.push({ ...f, spot, x0: (r.left + r.width / 2) / innerWidth, y0: (r.top + r.height / 2 + scrollY) / innerHeight, born: now() });
      $('.line', steps.done).textContent = f.line; show('done'); redrawStill();
      clearTimeout(later); later = setTimeout(() => {
        if (!film.src) film.src = film.dataset.src;
        film.currentTime = 0; show('month'); if (calm) film.controls = true; else film.play().catch(() => {});
      }, 5200);
    });
  }
  show('feel'); $('button', box).focus({ preventScroll: true, focusVisible: false });
});
$('.again', phone).addEventListener('click', () => { film.pause(); show('ask'); $('button', steps.ask).focus({ preventScroll: true, focusVisible: false }); });

/* ---------- Üst katman: ziyaretçinin ışığı ve ara sıra kayan bir yıldız ---------- */
const top2 = $('#lights'), tc = top2.getContext('2d');
let nextMeteor = 7, meteor = null;
function drawLights(t) {
  const w = top2.clientWidth, h = top2.clientHeight;
  tc.setTransform(dpr, 0, 0, dpr, 0, 0); tc.clearRect(0, 0, w, h);
  for (const l of sent) {
    const u = calm ? 1 : ease((t - l.born) / 3.4), [x1, y1] = (w <= 820 ? TALL : WIDE)[l.spot], arc = Math.sin(Math.PI * u);
    const x = (l.x0 + (x1 - l.x0) * u) * w, y = (l.y0 + (y1 - l.y0) * u - .1 * arc) * h - scrollY;
    if (y < -60) continue;
    const r = (w <= 820 ? 8 : 12) * (1 + .7 * arc) * (calm ? 1 : 1 + .06 * Math.sin(t * 1.7 + l.spot));
    if (u < 1) for (let k = 1; k < 9; k++) {                        // kuyruk
      const v = ease(clamp((t - l.born) / 3.4 - k * .016)), q = Math.sin(Math.PI * v);
      tc.globalAlpha = .3 * (1 - k / 9) * arc; tc.fillStyle = l.color || '#c9d6ff'; tc.beginPath();
      tc.arc((l.x0 + (x1 - l.x0) * v) * w, (l.y0 + (y1 - l.y0) * v - .1 * q) * h - scrollY, r * .42 * (1 - k / 11), 0, 7); tc.fill(); tc.globalAlpha = 1;
    }
    draw(tc, l, x, y, r, 1);
  }
  if (calm) return;
  if (!meteor && t > nextMeteor) meteor = { t0: t, x: .15 + .6 * Math.random(), y: .06 + .22 * Math.random(), a: .32 + .3 * Math.random() };
  if (meteor) {
    const k = (t - meteor.t0) / 1.1;
    if (k >= 1) { meteor = null; nextMeteor = t + 11 + 14 * Math.random(); return; }
    const L = Math.max(w, 700) * .3, d = L * k, x = meteor.x * w + Math.cos(meteor.a) * d, y = meteor.y * h + Math.sin(meteor.a) * d;
    const tail = 130 * Math.sin(Math.PI * k), bx = x - Math.cos(meteor.a) * tail, by = y - Math.sin(meteor.a) * tail;
    const g = tc.createLinearGradient(x, y, bx, by); g.addColorStop(0, `rgba(255,250,238,${.85 * Math.sin(Math.PI * k)})`); g.addColorStop(1, 'rgba(255,250,238,0)');
    tc.strokeStyle = g; tc.lineWidth = 1.6; tc.lineCap = 'round'; tc.beginPath(); tc.moveTo(x, y); tc.lineTo(bx, by); tc.stroke();
  }
}

/* ---------- Döngü ---------- */
let dpr = 1, look = 0, tx = 0, ty = 0, gx = 0, gy = 0;
const now = () => performance.now() / 1000;
function resize() {
  dpr = Math.min(devicePixelRatio || 1, 2);
  const sd = Math.min(dpr, 2600 / Math.max(sky.clientWidth, sky.clientHeight));   // büyük ekranda GPU'yu yorma
  for (const [c, d] of [[sky, sd], [top2, dpr]]) {
    const w = Math.round(c.clientWidth * d), h = Math.round(c.clientHeight * d);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  }
  redrawStill();
}
function frame(t, snap) {
  const vh = innerHeight, max = document.documentElement.scrollHeight - vh;
  const want = ease(scrollY / (vh * .9)) * ease((max - scrollY) / (vh * .9));   // aşağı indikçe göğe bak, sonda ufka dön
  look = snap ? want : look + (want - look) * .08;
  tx += (gx - tx) * .04; ty += (gy - ty) * .04;
  if (ready) {
    gl.viewport(0, 0, sky.width, sky.height);
    gl.uniform2f(u.res, sky.width, sky.height); gl.uniform2f(u.tilt, tx, ty);
    gl.uniform1f(u.t, calm ? 11.5 : t); gl.uniform1f(u.look, look); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  drawLights(t);
}
// Hareketi azalt seçiliyse döngü yok, yalnızca gerektiğinde tek kare.
function redrawStill() { if (calm) requestAnimationFrame(() => frame(now(), true)); }
function loop() { frame(now()); requestAnimationFrame(loop); }
addEventListener('resize', resize);
if (calm) $('.bg').pause();
if (calm) addEventListener('scroll', redrawStill, { passive: true });
else if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', e => { gx = e.clientX / innerWidth * 2 - 1; gy = e.clientY / innerHeight * 2 - 1; }, { passive: true });
initSky().catch(e => console.warn('Gökyüzü durağan kaldı:', e.message))
  .finally(() => { document.documentElement.dataset.sky = 'ready'; });   // açılış bunu bekler
resize();
if (!calm) requestAnimationFrame(loop);

/* ---------- Telefon videoları: yalnızca görünürken ---------- */
const io = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting }) => {
  if (!isIntersecting) return v.pause();
  if (!v.src) v.src = v.dataset.src;
  if (calm) v.controls = true; else v.play().catch(() => {});
}), { rootMargin: '120px', threshold: .15 });
document.querySelectorAll('.row video').forEach(v => io.observe(v));
})();
