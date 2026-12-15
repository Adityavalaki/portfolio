/* The portrait's liquid reveal: the pointer drags a smooth stroke through the helmet and the photo shows inside it.
   A small off-screen texture holds the liquid: red and green are its velocity, blue is the ink.
   Each step the ink is carried by its own flow and thins out, so a stroke tapers to a point and closes.
   Decoration only: without WebGL 2 or with reduced motion, style.css fades the helmet out on hover instead. */
const PAD = { x: 0.08, top: 0.3 };       // of the picture, added left, right and above; must match .suit__liquid in style.css
const GRID = [150, 186];                 // cells of the liquid, same shape as the canvas
const VERT = '#version 300 es\nin vec2 p; out vec2 uv; void main() { uv = p * .5 + .5; gl_Position = vec4(p, 0, 1); }';
const FLOW = `#version 300 es
precision highp float;
in vec2 uv; out vec4 next;             // uv 0,0 is bottom left here
uniform sampler2D liquid;
uniform vec2 from, to, push;            // the pointer's last step, and its speed
uniform float size, dt;
const vec2 CELL = 1. / vec2(${GRID}), SHAPE = vec2(${(GRID[0] / GRID[1]).toFixed(4)}, 1.);
void main() {
  vec2 back = uv - texture(liquid, uv).xy * dt / SHAPE;
  vec4 s = texture(liquid, back);
  vec4 l = texture(liquid, back - vec2(CELL.x, 0)), r = texture(liquid, back + vec2(CELL.x, 0));
  vec4 d = texture(liquid, back - vec2(0, CELL.y)), u = texture(liquid, back + vec2(0, CELL.y));
  vec4 ld = texture(liquid, back - CELL), ru = texture(liquid, back + CELL);
  vec4 lu = texture(liquid, back + vec2(-CELL.x, CELL.y)), rd = texture(liquid, back + vec2(CELL.x, -CELL.y));
  // push back where the flow piles up: this is what makes it swirl like a liquid instead of smearing
  vec2 squeeze = vec2(l.x + r.x - 2. * s.x + (ld.y + ru.y - lu.y - rd.y) * .25, d.y + u.y - 2. * s.y + (ld.x + ru.x - lu.x - rd.x) * .25);
  vec2 v = (s.xy + squeeze * .22) * exp(-dt * 2.6);
  float ink = max(0., mix(s.z, (l.z + r.z + d.z + u.z) * .25, .22) - dt * .46);
  vec2 a = (uv - from) * SHAPE, b = (to - from) * SHAPE;
  float brush = max(0., 1. - length(a - b * clamp(dot(a, b) / max(dot(b, b), 1e-6), 0., 1.)) / max(size, 1e-4));
  next = vec4(mix(v, push, smoothstep(0., .8, brush) * .35), max(ink, brush), 1.);
}`;
const SHOW = `#version 300 es
precision highp float;
in vec2 uv; out vec4 color;
uniform sampler2D liquid, helmet, photo;
uniform float t;
void main() {
  vec2 cell = 1. / vec2(${GRID}), edge = min(uv, 1. - uv);
  float ink = texture(liquid, uv).z + (sin(uv.x * 21. + t * 1.7) + sin(uv.y * 25. - t * 1.3) + sin((uv.x + uv.y) * 17. + t)) * .013;
  ink *= smoothstep(0., .07, min(edge.x, edge.y));
  vec2 slope = vec2(texture(liquid, uv + vec2(cell.x, 0)).z - texture(liquid, uv - vec2(cell.x, 0)).z,
                    texture(liquid, uv + vec2(0, cell.y)).z - texture(liquid, uv - vec2(0, cell.y)).z);
  float soft = fwidth(ink) * .9 + .002;
  float open = smoothstep(.42 - soft, .42 + soft, ink);
  // the canvas is larger than the picture, and pictures count from the top
  vec2 q = vec2(uv.x * ${(1 + 2 * PAD.x).toFixed(3)} - ${PAD.x.toFixed(3)}, (1. - uv.y) * ${(1 + PAD.top).toFixed(3)} - ${PAD.top.toFixed(3)});
  vec2 inside = step(0., q) * step(q, vec2(1));
  float here = inside.x * inside.y;
  // the helmet bends a little along the edge of the stroke, as if seen through water
  vec2 bend = slope * vec2(1, -1) * smoothstep(.16, .42, ink) * .28;
  vec4 hel = texture(helmet, q + bend) * here * (1. - open);
  // and the stroke leaves a faint trace on the empty background
  float trace = smoothstep(.10, .46, ink) * .10 * (1. - texture(photo, q).a * here) * (1. - hel.a);
  color = hel + vec4(.93, .93, .92, 1.) * trace;
}`;

function start(suit, helmet, photo) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: true });
  if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return;
  const build = fragment => {
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.bindAttribLocation(program, 0, 'p');
    gl.linkProgram(program);
    return gl.getProgramParameter(program, gl.LINK_STATUS) && { program, at: name => gl.getUniformLocation(program, name) };
  };
  const flow = build(FLOW), show = build(SHOW);
  if (!flow || !show) return;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const texture = unit => {
    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, wrap, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    return tex;
  };
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.useProgram(show.program);
  Object.entries({ helmet, photo }).forEach(([name, img], i) => {
    texture(i + 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.uniform1i(show.at(name), i + 1);
  });
  const pools = [0, 1].map(() => {                     // read one, write the other, swap
    const tex = texture(0), target = gl.createFramebuffer();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, ...GRID, 0, gl.RGBA, gl.HALF_FLOAT, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, target };
  });
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) return;
  const u = Object.fromEntries(['from', 'to', 'push', 'size', 'dt'].map(name => [name, flow.at(name)])), time = show.at('t');

  const STEP = 1 / 60, SHAPE = GRID[0] / GRID[1];
  const at = { x: 0, y: 0, tx: 0, ty: 0, power: 0 };   // 0 to 1 across the canvas, from the bottom left
  let touching = false, quiet = 0, raf = 0, last = 0, owed = 0, timer = 0;

  const simulate = () => {
    const x = at.x, y = at.y;
    at.x += (at.tx - x) * 0.24;
    at.y += (at.ty - y) * 0.24;
    at.power += ((touching ? 1 : 0) - at.power) * (touching ? 0.12 : 0.3);
    const vx = (at.x - x) * SHAPE / STEP, vy = (at.y - y) / STEP;
    const calm = 0.45 / Math.max(0.45, Math.hypot(vx, vy));   // a flick must not throw the ink off the canvas
    gl.uniform2f(u.from, x, y);
    gl.uniform2f(u.to, at.x, at.y);
    gl.uniform2f(u.push, vx * calm, vy * calm);
    gl.uniform1f(u.size, at.power < 0.02 ? 0 : 0.17 * at.power);
    gl.bindTexture(gl.TEXTURE_2D, pools[0].tex);
    gl.bindFramebuffer(gl.FRAMEBUFFER, pools[1].target);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    pools.reverse();
    quiet = touching ? 0 : quiet + 1;
  };
  const frame = now => {
    owed = Math.min(owed + (now - last) / 1000, 0.1);
    last = now;
    gl.useProgram(flow.program);
    gl.uniform1f(u.dt, STEP);
    gl.viewport(0, 0, ...GRID);
    for (; owed >= STEP; owed -= STEP) simulate();
    gl.useProgram(show.program);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.bindTexture(gl.TEXTURE_2D, pools[0].tex);
    gl.uniform1f(time, now / 1000 % 600);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const out = quiet > 140;                           // 2.3 s: the last ink is gone, hand back to the still picture
    suit.classList.toggle('is-open', !out);
    raf = out ? 0 : requestAnimationFrame(frame);
  };
  const stroke = e => {
    const r = canvas.getBoundingClientRect();
    at.tx = (e.clientX - r.left) / r.width;
    at.ty = 1 - (e.clientY - r.top) / r.height;
    if (!touching && at.power < 0.05) { at.x = at.tx; at.y = at.ty; }   // start where the pointer is
    touching = true;
    clearTimeout(timer);
    if (raf) return;
    const scale = Math.min(devicePixelRatio, 1.5);
    canvas.width = r.width * scale;
    canvas.height = r.height * scale;
    quiet = 0;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };
  suit.addEventListener('pointermove', stroke);
  suit.addEventListener('pointerdown', stroke);
  suit.addEventListener('pointerleave', e => {         // a finger covers what it touches, so hold the view a moment
    timer = setTimeout(() => { touching = false; }, e.pointerType === 'mouse' ? 0 : 1500);
  });
  canvas.className = 'suit__liquid';
  canvas.setAttribute('aria-hidden', 'true');
  suit.append(canvas);
  suit.classList.add('has-liquid');
}

const suit = document.querySelector('#suit');
const [photo, helmet] = suit ? suit.querySelectorAll('img') : [];
if (helmet && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  Promise.all([photo.decode(), helmet.decode()]).then(() => start(suit, helmet, photo), () => {});
}
