(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
let dpr = 1;
const now = () => performance.now() / 1000;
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

/* ---------- Telefonun içi: basılı tut → duygu → ışık göğe → ay takımyıldızı olur ---------- */
const feelings = JSON.parse($('#feelings').textContent);
const phone = $('#phone'), steps = {}, sent = [];
for (const k of ['ask', 'feel', 'done', 'month']) steps[k] = $('.step.' + k, phone);
const film = $('video', steps.month);
let later = 0;
// Kitaplık: her gün yeni bir söz. Üç kitap sırayla gelir; seçim yalnız tarihe bağlıdır, hiçbir şey kaydedilmez.
const books = JSON.parse($('#quotes').textContent), t0 = new Date();
const today = Math.floor(Date.UTC(t0.getFullYear(), t0.getMonth(), t0.getDate()) / 864e5);
function fillQuote(card, book, kind, n) {
  const [text, author] = book[kind][n % book[kind].length];
  $('strong', card).textContent = book.name; $('p', card).textContent = text; $('cite', card).textContent = author;
}
document.querySelectorAll('.books .quote').forEach((card, i) => fillQuote(card, books[i], 'plus', today));
const show = name => { for (const k in steps) steps[k].hidden = k !== name; phone.dataset.step = name; steps.ask.classList.remove('busy', 'short'); };
// Işıkların göğe yerleşeceği yerler (ekran oranı); telefonun ve yazının üstüne gelmez.
const WIDE = [[.54,.15],[.93,.2],[.47,.1],[.9,.52],[.55,.4],[.95,.36],[.5,.27],[.91,.09],[.56,.6]];
const TALL = [[.9,.3],[.1,.36],[.92,.46],[.08,.52],[.11,.27],[.91,.6],[.09,.66],[.93,.38],[.07,.44]];
function choose(kind) {
  const h = $('h2', steps.feel), box = $('.choices', steps.feel);
  h.textContent = h.dataset[kind]; box.textContent = '';
  for (const f of feelings[kind]) {
    const k = document.createElement('button'), c = document.createElement('canvas');
    c.width = c.height = 192; const x = c.getContext('2d'); x.scale(3, 3);
    draw(x, f, 32, 32, f.phase == null ? 9 : 14, 1);
    k.append(c, f.name); box.append(k);
    k.addEventListener('click', () => {
      if (now() < fingerFree) return;   // tutan parmak kalkarken altındaki duyguyu seçmesin
      const r = c.getBoundingClientRect();
      if (sent.length >= WIDE.length) sent.shift();
      const used = sent.map(l => l.spot), spot = WIDE.findIndex((_, i) => !used.includes(i));
      sent.push({ ...f, spot, x0: (r.left + r.width / 2) / innerWidth, y0: (r.top + r.height / 2 + scrollY) / innerHeight, born: now() });
      $('.line', steps.done).textContent = f.line;
      fillQuote($('.quote', steps.done), books[today % books.length], kind, Math.floor(today / books.length)); show('done'); redrawStill();
      clearTimeout(later); later = setTimeout(() => {
        if (!film.src) film.src = film.dataset.src;
        film.currentTime = 0; show('month'); if (calm) film.controls = true; else film.play().catch(() => {});
      }, 7500);
    });
  }
  show('feel'); $('button', box).focus({ preventScroll: true, focusVisible: false });
}

/* ---------- Basılı tutma: uygulamadaki halka, ışık ve patlama ---------- */
// Değerler uygulamadan: 0,8 sn tutma, 0,3 sn geri sarma, halka kürenin 1,42 katı.
const fx = $('.fx', phone), fc = fx.getContext('2d'), bg = $('.bg', phone);
// Güneşin ve ayın videodaki yeri (590×1276, saniyede 4 örnek): güneş x,y, ay x,y.
const PATH = [[171,674,430,675],[170,674,430,674],[168,673,430,673],[167,673,430,673],[166,674,429,674],[165,674,429,675],[164,673,428,675],[162,673,428,674],[161,673,427,674],[160,673,427,674],[159,673,426,673],[159,673,426,673],[158,674,426,673],[157,674,426,673],[157,674,426,674],[157,674,426,676],[157,674,426,677],[156,674,426,676],[156,674,426,677],[156,675,426,675],[158,674,426,674],[161,674,427,672],[166,674,428,671],[169,674,429,670]];
const RING = { plus: ['#ffc46b', '#ffe6b8', '#fff7e3'], minus: ['#8fa3c7', '#c3cee4', '#e6ecf7'] };
const out3 = x => 1 - Math.pow(1 - clamp(x), 3), sine = x => (1 - Math.cos(Math.PI * clamp(x))) / 2;
const holdCurve = e => { const x = clamp(e / .8); if (x < .7) return .6 * x / .7; const v = (x - .7) / .3; return .6 + .4 * (.45 * v + .55 * v * v); };
const hash = (i, s) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${Math.max(a, 0)})`; };
let fingerFree = 0;   // tutan parmak kalkana kadar sonsuz
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { if (fingerFree === Infinity) fingerFree = now() + .35; }, true);
let act = { on: 'idle', t0: now() }, seed = 0;
function place(kind) {
  const p = (bg.currentTime || 0) * 4, i = Math.floor(p) % PATH.length, j = Math.min(i + 1, PATH.length - 1), k = p % 1, o = kind === 'plus' ? 0 : 2;
  return [PATH[i][o] + (PATH[j][o] - PATH[i][o]) * k, PATH[i][o + 1] + (PATH[j][o + 1] - PATH[i][o + 1]) * k];
}
function blob(x, y, r, stops) {
  const g = fc.createRadialGradient(x, y, 0, x, y, r); for (const [o, c] of stops) g.addColorStop(o, c);
  fc.fillStyle = g; fc.beginPath(); fc.arc(x, y, r, 0, 7); fc.fill();
}
function ring(kind, x, y, p, a) {
  if (p <= .001 || a <= 0) return;
  const c = RING[kind], r = 97 * 1.42, s = -Math.PI / 2, e = s + p * 2 * Math.PI, px = 590 / 390;
  fc.save(); fc.globalAlpha = a; fc.lineCap = 'round';
  fc.lineWidth = 3 * px; fc.strokeStyle = 'rgba(255,255,255,.16)'; fc.beginPath(); fc.arc(x, y, r, 0, 7); fc.stroke();
  for (const [w, q] of [[13, .12], [8, .22], [3.5, 1]]) {
    fc.lineWidth = w * px; fc.strokeStyle = rgba(q === 1 ? c[p > .5 ? 2 : 1] : c[0], q); fc.beginPath(); fc.arc(x, y, r, s, e); fc.stroke();
  }
  const dx = x + Math.cos(e) * r, dy = y + Math.sin(e) * r;
  blob(dx, dy, 17, [[0, rgba(c[1], .8)], [1, rgba(c[1], 0)]]); fc.fillStyle = '#fff'; fc.beginPath(); fc.arc(dx, dy, 3.5 * px, 0, 7); fc.fill();
  fc.restore();
}
// Güneşin tacı büyür, ay dolunaya yaklaşır.
function charge(kind, x, y, q, t) {
  if (q <= 0) return;
  fc.save(); fc.globalCompositeOperation = 'lighter';
  if (kind === 'plus') {
    const R = 97 * (1.5 + 1.1 * q), k = 97 / R;
    blob(x, y, R, [[0, rgba('#ffdc96', .16 * q)], [k * .8, rgba('#ffd282', .2 * q)], [k, rgba('#ffc878', .62 * q)], [k + (1 - k) * .3, rgba('#ff9b3c', .26 * q)], [1, rgba('#ff7820', 0)]]);
    // Işınlar yalnızca diskin dışında; çok sayıda, ince ve saydam olduğu için tül gibi görünür.
    fc.beginPath(); fc.rect(0, 0, 590, 1276); fc.arc(x, y, 96, 0, 7, true); fc.clip('evenodd');
    for (let i = 0; i < 110; i++) {
      const a = i / 110 * 2 * Math.PI + .1 * Math.sin(t * .7 + i * 1.7), w = .05 + .09 * hash(i, 7);
      const L = 97 * (1.08 + (.12 + .62 * Math.pow(hash(i, 3), 2)) * q * (1 + .14 * Math.sin(t * 4 + i * 2.4)));
      const g = fc.createRadialGradient(x, y, 88, x, y, L); g.addColorStop(0, rgba('#ffd28c', .13 * q)); g.addColorStop(.4, rgba('#ffaa50', .06 * q)); g.addColorStop(1, rgba('#ff9632', 0));
      fc.fillStyle = g; fc.beginPath(); fc.moveTo(x, y); fc.arc(x, y, L, a - w, a + w); fc.fill();
    }
  } else {
    blob(x, y, 97 * (1.5 + .7 * q), [[0, rgba('#c3cee4', .1 * q)], [.5, rgba('#b9c8ee', .42 * q)], [1, rgba('#8fa3c7', 0)]]);
    fc.beginPath(); fc.arc(x, y, 96, 0, 7); fc.clip();
    const g = fc.createLinearGradient(x + 97 - 190 * q, y - 20, x + 130 - 60 * q, y + 20); g.addColorStop(0, rgba('#aeb9d2', .1 * q)); g.addColorStop(1, rgba('#aeb9d2', .62 * q));
    fc.fillStyle = g; fc.fillRect(x - 97, y - 97, 194, 194);
  }
  fc.restore();
}
function dimOther(kind, a) {
  if (a <= 0) return; const [x, y] = place(kind === 'plus' ? 'minus' : 'plus');
  const c = kind === 'plus' ? '#1c1730' : '#7a4150', q = kind === 'plus' ? .6 : .66;   // arkadaki göğün rengi
  blob(x, y, 97 * 1.35, [[0, rgba(c, q * a)], [.74, rgba(c, q * a)], [1, rgba(c, 0)]]);
}
function burst(kind, x, y, e) {
  const S = 194;
  if (kind === 'plus') {
    const l = e - .14; if (l <= 0) return;
    fc.save(); fc.globalCompositeOperation = 'lighter';
    if (l < .4) { const v = l / .4; blob(x, y, S * (.9 + 1.2 * out3(v)), [[0, rgba('#fff7e3', .7 * (1 - v))], [1, rgba('#fff7e3', 0)]]); }
    if (l < .7) { const v = l / .7; fc.strokeStyle = rgba('#ffe6b8', .7 * (1 - v)); fc.lineWidth = (5 * (1 - v) + .5) * 1.5; fc.beginPath(); fc.arc(x, y, S * (.55 + 1.9 * out3(v)), 0, 7); fc.stroke(); }
    for (let i = 0; i < 26; i++) {
      const fade = 1 - ease(l / (.7 + .6 * hash(i, seed + 2))); if (fade <= 0) continue;
      const a = -Math.PI / 2 + (hash(i, seed) - .5) * 2.6, d = (200 + 280 * hash(i, seed + 1)) * (1 - Math.exp(-3 * l)) / 3 * 1.5;
      const sx = x + Math.cos(a) * d, sy = y + Math.sin(a) * d - 68 * l, r = (1 + 2 * hash(i, seed + 3)) * (.6 + .4 * fade) * 1.5, c = hash(i, seed + 9) > .5 ? '#ffd98f' : '#ffe6b8';
      blob(sx, sy, r * 3.4, [[0, rgba(c, .5 * fade)], [.5, rgba(c, .18 * fade)], [1, rgba(c, 0)]]); fc.fillStyle = rgba(c, fade); fc.beginPath(); fc.arc(sx, sy, r, 0, 7); fc.fill();
    }
    fc.restore();
  } else {
    fc.fillStyle = rgba('#060912', .12 * ease((e - .2) / .5)); fc.fillRect(0, 0, 590, 1276);
    if (e > .25) { const v = clamp((e - .25) / 2.1), a = .32 * Math.sin(Math.PI * v); for (let j = 0; j < 7; j++) {
      const w = j / 7 * 2 * Math.PI + hash(j, seed) * .8, d = S * (.25 + .95 * out3(v)); blob(x + Math.cos(w) * d, y + Math.sin(w) * d * .75 - 30 * v, S * (.4 + .55 * v), [[0, rgba('#b9c5dd', a)], [1, rgba('#b9c5dd', 0)]]); } }
    for (const s of [.35, 1.3]) { const v = (e - s) / 1.5; if (v <= 0 || v >= 1) continue; const a = .16 * Math.sin(Math.PI * v);
      blob(x, y, S * (.6 + 3.2 * out3(v)), [[0, rgba('#c3cee4', 0)], [.6, rgba('#c3cee4', 0)], [.85, rgba('#c3cee4', a)], [1, rgba('#c3cee4', 0)]]); }
  }
}
function drawHold(t) {
  if (phone.dataset.step !== 'ask' && act.on !== 'burst') return;
  const w = Math.round(fx.clientWidth * dpr); if (!w) return;
  if (fx.width !== w) { fx.width = w; fx.height = Math.round(fx.clientHeight * dpr); }
  const s = w / 590; fc.setTransform(s, 0, 0, s, 0, 0); fc.clearRect(0, 0, 590, 1276);
  const e = t - act.t0;
  if (act.on === 'idle') {
    // Boştayken sırayla güneşin ve ayın halkası biraz dolup geri sarar: "basılı tut".
    if (calm || e < 1.2) return;
    const c = (e - 1.2) % 5.2, kind = c < 2.6 ? 'plus' : 'minus', k = c % 2.6, p = k < .75 ? .42 * ease(k / .75) : .42 * (1 - out3((k - .75) / .7));
    const [x, y] = place(kind); charge(kind, x, y, p * .55, t); ring(kind, x, y, p, .8 * ease(p / .08)); return;
  }
  const [x, y] = place(act.kind);
  if (act.on === 'hold') {
    const p = holdCurve(e), u = ease((p - .6) / .4), f = act.kind === 'plus' ? [34, 2.1] : [12, 1.2];
    const jx = calm ? 0 : Math.sin(t * f[0] * 2 * Math.PI) * f[1] * u;
    dimOther(act.kind, ease(e / .5) * .6); charge(act.kind, x, y, ease(p), t); ring(act.kind, x + jx, y, p, ease(p / .08));
    if (e >= .8) complete();
  } else if (act.on === 'rewind') {
    const p = act.from * (1 - out3(e / .3)); dimOther(act.kind, act.from * .6 * (1 - e / .3)); charge(act.kind, x, y, ease(p), t); ring(act.kind, x, y, p, ease(p / .08));
    if (e >= .3) act = { on: 'idle', t0: t };
  } else {
    const v = clamp(e / .35), plus = act.kind === 'plus';
    dimOther(act.kind, .6 + .4 * ease(e / .25));
    charge(act.kind, x, y, plus ? (e < .14 ? 1 + .4 * e / .14 : 1.4 * Math.exp(-(e - .14) * 2.2)) : 1 - .8 * sine(e / 1.1), t);
    if (v < 1) { fc.save(); fc.translate(x, y); const z = 1 + .35 * out3(v); fc.scale(z, z); ring(act.kind, 0, 0, 1, 1 - v); fc.restore(); }
    burst(act.kind, x, y, e);
    if (e >= (plus ? 1.3 : 2) && !act.chosen) { act.chosen = true; choose(act.kind); }
    if (e >= 3.4) act = { on: 'idle', t0: t };
  }
}
let raf = 0;
// Hareketi azalt: ana döngü yok, yalnızca tutarken halka çizilir.
const calmLoop = () => { drawHold(now()); raf = act.on === 'idle' ? 0 : requestAnimationFrame(calmLoop); if (!raf) drawHold(now()); };
const busy = on => steps.ask.classList.toggle('busy', on);
function press(kind) {
  if (act.on === 'hold' || act.on === 'burst' && !act.chosen) return;
  act = { on: 'hold', kind, t0: now() }; busy(true); steps.ask.classList.remove('short');
  if (calm && !raf) calmLoop();
}
function release(kind) {
  if (act.on !== 'hold' || act.kind !== kind) return;
  const e = now() - act.t0; act = { on: 'rewind', kind, from: holdCurve(e), t0: now() }; busy(false);
  void steps.ask.offsetWidth; steps.ask.classList.add('short');   // "basılı tut" yazısı bir kez büyür
}
function complete() {
  const kind = act.kind; seed++; try { navigator.vibrate && navigator.vibrate(kind === 'plus' ? 18 : 40); } catch (e) {}
  if (calm) { act = { on: 'idle', t0: now() }; choose(kind); } else act = { on: 'burst', kind, t0: now() };
}
for (const b of steps.ask.querySelectorAll('button')) {
  const kind = b.dataset.kind; let keyed = false, touched = 0;
  b.addEventListener('pointerdown', e => { if (e.button) return; touched = now(); fingerFree = Infinity; try { b.setPointerCapture(e.pointerId); } catch (x) {} press(kind); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => { touched = now(); release(kind); });
  b.addEventListener('contextmenu', e => e.preventDefault());
  b.addEventListener('keydown', e => { if (e.key !== ' ' && e.key !== 'Enter') return; e.preventDefault(); if (!e.repeat) { keyed = true; press(kind); } });
  b.addEventListener('keyup', e => { if (e.key !== ' ' && e.key !== 'Enter') return; e.preventDefault(); keyed = false; release(kind); });
  b.addEventListener('blur', () => { if (keyed) { keyed = false; release(kind); } });
  // Ekran okuyucu basılı tutamaz: yalnızca tıklama gelirse doğrudan seçilir.
  b.addEventListener('click', () => { if (now() - touched > .6 && (act.on === 'idle' || act.chosen)) choose(kind); });
}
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
let look = 0, tx = 0, ty = 0, gx = 0, gy = 0;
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
  drawLights(t); if (!calm) drawHold(t);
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
