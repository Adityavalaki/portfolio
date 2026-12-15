/* The cover's wind tunnel: smoke streams that bend around the portrait and the pointer.
   One full-screen shader, no library. Scrolling fast, holding the pointer down and the launch all raise the wind.
   Decoration only: without WebGL the cover is plain ink, with reduced motion it is one still frame. */
const FRAG = `
precision highp float;
uniform vec2 size, body, pointer;       // body and pointer in screen heights, from the bottom left
uniform float t, radius, stir;          // t is how far the air has travelled
float hash1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { return noise(p) * .55 + noise(p * 2.1 + 7.) * .3 + noise(p * 4.3 + 19.) * .15; }
void main() {
  vec2 p = gl_FragCoord.xy / size.y, d = p - body, e = p - pointer;
  // the height each stream started at: potential flow around a cylinder, then a small push from the pointer
  float s = d.y * (1. - radius * radius / max(dot(d, d), radius * radius * .6)) + body.y;
  s -= e.y * stir * .007 / max(dot(e, e), .012);
  float wake = smoothstep(0., .9, -d.x) * smoothstep(.42, 0., abs(d.y));   // the air is rough behind the body
  s += (fbm(vec2(p.x * 3. + t * .9, p.y * 5.)) - .5) * (.012 + .10 * wake);
  float k = s * 46., id = floor(k), across = abs(fract(k) - .5);
  float puff = fbm(vec2(p.x * 1.6 + t * (.55 + .25 * hash1(id)), id * 3.7));
  float line = smoothstep(.30, .02, across) * smoothstep(.28, .72, puff) * (.35 + .65 * hash1(id + 3.));
  line *= smoothstep(radius * .80, radius * 1.06, length(d));
  float haze = fbm(vec2(p.x * 2. + t * .5, s * 9.)) * .16;
  vec3 c = vec3(.80, .86, .92) * line * .50 + vec3(.5, .56, .64) * haze;
  c += vec3(.84, .19, .10) * line * smoothstep(.5, .05, length(d) - radius) * .48;   // lit red by the glow
  gl_FragColor = vec4(c, 0.);            // light only: it adds to the ink behind it
}`;

function start(section) {
  const box = section.querySelector('.road');
  const pauseBtn = section.querySelector('.road__pause');
  const suit = section.querySelector('#suit');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false });
  if (!gl) return;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, 'attribute vec2 p; void main() { gl_Position = vec4(p, 0, 1); }'], [gl.FRAGMENT_SHADER, FRAG]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, 'p');
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(['size', 'body', 'pointer', 't', 'radius', 'stir'].map(name => [name, gl.getUniformLocation(program, name)]));
  box.appendChild(canvas);

  let air = 12, wind = 0, held = false, launchUntil = 0;
  let x = 0, y = 0, tx = 0, ty = 0, stir = 0, inside = false;
  let visible = true, paused = false, raf = 0, last = 0, lastScroll = scrollY;

  const resize = () => {
    const r = box.getBoundingClientRect(), s = suit.getBoundingClientRect();
    const scale = Math.min(devicePixelRatio || 1, 1.25);             // smoke is soft: more pixels would not show
    canvas.width = Math.max(1, r.width * scale);
    canvas.height = Math.max(1, r.height * scale);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u.size, canvas.width, canvas.height);
    // the air parts around the helmet and shoulders
    gl.uniform2f(u.body, (s.left + s.width / 2 - r.left) / r.height, 1 - (s.top + s.height * 0.46 - r.top) / r.height);
    gl.uniform1f(u.radius, s.width * 0.37 / r.height);
  };
  const frame = now => {
    raf = 0;
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    const scrolled = Math.abs(scrollY - lastScroll) / dt / (innerHeight * 3);
    lastScroll = scrollY;
    const wanted = held || now < launchUntil ? 1 : Math.min(1, scrolled);
    wind += (wanted - wind) * (1 - Math.exp(-dt / (wanted > wind ? 0.28 : 0.85)));
    air += dt * (1 + 2.6 * wind);
    const ease = 1 - Math.exp(-dt / 0.16);
    x += (tx - x) * ease;
    y += (ty - y) * ease;
    stir += ((inside ? 1 : 0) - stir) * (1 - Math.exp(-dt / 0.4));
    gl.uniform1f(u.t, air);
    gl.uniform2f(u.pointer, x, y);
    gl.uniform1f(u.stir, stir);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!reduce) wake();
  };
  const wake = () => { if (!raf && visible && !paused) raf = requestAnimationFrame(frame); };

  new ResizeObserver(() => { resize(); if (!raf) raf = requestAnimationFrame(frame); }).observe(box);
  if (reduce) return;                    // reduced motion: one still frame, redrawn only on resize

  new IntersectionObserver(entries => {
    visible = entries[entries.length - 1].isIntersecting;
    if (visible) { last = performance.now(); lastScroll = scrollY; wake(); }
  }).observe(box);
  section.addEventListener('pointerdown', e => {
    if (e.button === 0 && !e.target.closest('a, button')) held = true;
  });
  ['pointerup', 'pointercancel', 'blur'].forEach(type => addEventListener(type, () => { held = false; }));
  section.addEventListener('pointermove', e => {
    const r = box.getBoundingClientRect();
    tx = (e.clientX - r.left) / r.height;
    ty = 1 - (e.clientY - r.top) / r.height;
    if (!inside && stir < 0.05) { x = tx; y = ty; }                  // part the air where the pointer came in
    inside = true;
  });
  section.addEventListener('pointerleave', () => { inside = false; });

  pauseBtn.hidden = false;
  pauseBtn.addEventListener('click', () => {
    paused = !paused;
    section.classList.toggle('is-paused', paused);
    pauseBtn.textContent = paused ? 'Play motion' : 'Pause motion';
    last = performance.now();
    lastScroll = scrollY;
    wake();
  });

  // script.js adds .go when the intro lifts; whichever file runs second starts the launch.
  const launch = () => { launchUntil = performance.now() + 900; };
  if (document.documentElement.classList.contains('go')) launch();
  else document.addEventListener('go', launch, { once: true });
}

start(document.querySelector('.cover'));
