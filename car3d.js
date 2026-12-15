/* The technical specification's car, in 3D. Every mesh belongs to one of the six skill groups (userData.part),
   the same names as [data-part] in index.html. script.js owns which group is lit and says so with a "part" event;
   this file lights the meshes, lifts them out, and plays the team-radio message.
   Built from code, so there is no model file to load or license. Without WebGL the flat drawing stays.
   Axes in metres: x forward, y up, z to the driver's right. */
import * as THREE from './assets/vendor/three.module.min.js';

const RED = 0xd7301a, CREAM = 0xedeae0, CARBON = 0x282b31, STEEL = 0xb4b9c0;

function buildCar() {
  const car = new THREE.Group();
  const groups = {};
  const paint = (color, roughness = 0.35, metalness = 0.15, extra) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  const add = (part, geometry, material, x = 0, y = 0, z = 0) => {
    const g = groups[part] || (groups[part] = new THREE.Group());
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.userData.part = part;
    g.add(mesh);
    return mesh;
  };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const rod = (part, a, b, r, material) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const mesh = add(part, new THREE.CylinderGeometry(r, r, A.distanceTo(B), 10), material);
    mesh.position.copy(A).lerp(B, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize());
    return mesh;
  };
  const pipe = (part, points, r, material) => add(part, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), 40, r, 12), material);
  const sides = f => { f(1); f(-1); };

  // A body skin through rounded-rectangle ribs: [x, centre y, centre z, width, height, squareness]
  const loft = ribs => {
    const N = 36, pos = [], idx = [];
    ribs.forEach(([x, y, z, w, h, n = 3]) => {
      for (let i = 0; i < N; i++) {
        const a = i / N * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        pos.push(x, y + Math.sign(s) * Math.abs(s) ** (2 / n) * h / 2, z + Math.sign(c) * Math.abs(c) ** (2 / n) * w / 2);
      }
    });
    for (let r = 0; r < ribs.length - 1; r++) for (let i = 0; i < N; i++) {
      const a = r * N + i, b = r * N + (i + 1) % N;
      idx.push(a, a + N, b, b, a + N, b + N);
    }
    [0, ribs.length - 1].forEach((r, end) => {
      const c = pos.length / 3;
      pos.push(ribs[r][0], ribs[r][1], ribs[r][2]);
      for (let i = 0; i < N; i++) { const a = r * N + i, b = r * N + (i + 1) % N; idx.push(c, end ? b : a, end ? a : b); }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  // A wing element: an airfoil drawn across the span; sweep pulls the tips back, lift raises them
  const wing = (span, chord, thick, angle, sweep = 0, lift = 0) => {
    const S = 18, P = 18, pos = [], idx = [];
    for (let s = 0; s <= S; s++) {
      const k = s / S * 2 - 1, e = Math.abs(k);
      for (let p = 0; p < P; p++) {
        const a = p / P * Math.PI * 2, cx = (Math.cos(a) + 1) / 2;                   // 1 leading edge, 0 trailing
        const x = cx * chord, y = Math.sin(a) * thick * (0.25 + 0.75 * cx) - Math.sin(cx * Math.PI) * chord * 0.1;
        pos.push(x * Math.cos(angle) + y * Math.sin(angle) - sweep * e * e, y * Math.cos(angle) - x * Math.sin(angle) + lift * e * e, k * span / 2);
      }
    }
    for (let s = 0; s < S; s++) for (let p = 0; p < P; p++) {
      const a = s * P + p, b = s * P + (p + 1) % P;
      idx.push(a, b, a + P, b, b + P, a + P);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  const plate = (points, depth) => {                   // a flat panel drawn in x,y
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(points.map(p => new THREE.Vector2(...p))), { depth, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.004, bevelSegments: 2 });
    return g.translate(0, 0, -depth / 2);
  };

  const red = paint(RED, 0.28, 0.1), cream = paint(CREAM, 0.35, 0.05), steel = paint(STEEL, 0.3, 0.9);
  const carbon = () => paint(CARBON, 0.5, 0.35);

  /* chassis: nose, survival cell, engine cover, suspension, mirrors */
  add('web', loft([[2.72, 0.27, 0, 0.1, 0.06, 2.2], [2.66, 0.28, 0, 0.2, 0.11, 2.4], [2.3, 0.34, 0, 0.27, 0.17, 2.6], [1.8, 0.43, 0, 0.36, 0.26, 2.8], [1.3, 0.49, 0, 0.46, 0.36, 3.2], [0.85, 0.5, 0, 0.6, 0.44, 3.6], [0.5, 0.48, 0, 0.72, 0.48, 4], [-0.5, 0.45, 0, 0.74, 0.46, 4]]), red);
  add('web', loft([[2.55, 0.365, 0, 0.1, 0.035, 2.4], [2.3, 0.415, 0, 0.11, 0.04, 2.4], [1.8, 0.55, 0, 0.12, 0.05, 2.4], [1.3, 0.665, 0, 0.13, 0.04, 2.4], [0.85, 0.715, 0, 0.13, 0.03, 2.4]]), cream);
  const cover = [
    add('web', loft([[-0.34, 0.9, 0, 0.3, 0.26, 2.3], [-0.55, 0.84, 0, 0.36, 0.4, 2.4], [-0.95, 0.74, 0, 0.36, 0.5, 2.4], [-1.45, 0.62, 0, 0.26, 0.44, 2.4], [-2.0, 0.5, 0, 0.14, 0.26, 2.4], [-2.3, 0.45, 0, 0.08, 0.14, 2.4]]), red),
    add('web', new THREE.TorusGeometry(0.115, 0.022, 10, 28).rotateY(Math.PI / 2), cream, -0.335, 0.9, 0),
    add('web', new THREE.CircleGeometry(0.11, 24).rotateY(Math.PI / 2), paint(0x08090a, 0.9), -0.332, 0.9, 0),
    add('web', plate([[-0.95, 0.96], [-1.3, 0.93], [-2.16, 0.74], [-2.24, 0.48], [-1.7, 0.6], [-1.0, 0.85]], 0.012), cream)
  ];
  sides(s => {
    rod('web', [0.62, 0.66, s * 0.3], [0.56, 0.73, s * 0.56], 0.012, steel);
    add('web', loft([[0.63, 0.76, s * 0.62, 0.2, 0.075, 3], [0.55, 0.76, s * 0.62, 0.17, 0.06, 3]]), red);
    const arm = carbon();
    for (const [a, b, y] of [[1.98, 1.78, 0.56], [1.42, 1.66, 0.56], [1.95, 1.8, 0.28], [1.4, 1.64, 0.28]]) rod('web', [a, y === 0.28 ? 0.36 : 0.56, s * 0.17], [b, y, s * 0.7], 0.017, arm);
    rod('web', [1.55, 0.6, s * 0.18], [1.72, 0.26, s * 0.68], 0.014, steel);
    for (const [a, b, y] of [[-1.5, -1.8, 0.52], [-2.15, -1.96, 0.52], [-1.5, -1.82, 0.27], [-2.2, -1.96, 0.27]]) rod('web', [a, y + 0.04, s * 0.1], [b, y, s * 0.6], 0.018, arm);
  });

  /* aerodynamics: front wing, floor, bargeboards, rear wing, beam wing, diffuser */
  for (let i = 0; i < 4; i++) add('ml', wing(1.84 - i * 0.02, 0.2 - i * 0.02, 0.016, 0.08 + i * 0.2, 0.22, i * 0.02), [cream, carbon(), cream, red][i], 2.52 - i * 0.19, 0.11 + i * 0.062, 0);
  sides(s => {
    add('ml', plate([[2.76, 0.06], [2.62, 0.3], [2.02, 0.33], [1.9, 0.06]], 0.016), carbon(), 0, 0, s * 0.94);
    rod('ml', [2.52, 0.12, s * 0.09], [2.46, 0.29, s * 0.07], 0.016, carbon());
    add('ml', plate([[-2.4, 0.3], [-2.32, 0.95], [-2.78, 0.97], [-2.84, 0.5], [-2.66, 0.3]], 0.018), red, 0, 0, s * 0.5);
    add('ml', plate([[0.55, 0.1], [0.5, 0.36], [0.05, 0.33], [-0.1, 0.1]], 0.012), carbon(), 0, 0, s * 0.72);
    for (const z of [0.16, 0.34, 0.52]) add('ml', plate([[-1.95, 0.07], [-2.5, 0.07], [-2.56, 0.24], [-2.3, 0.2]], 0.01), carbon(), 0, 0, s * z);
  });
  const floor = new THREE.Shape();
  [[0.75, 0.3], [0.55, 0.66], [0.1, 0.78], [-1.2, 0.8], [-1.5, 0.68], [-1.62, 0.46], [-2.3, 0.46], [-2.5, 0.6]].forEach(([x, z], i) => i ? floor.lineTo(x, z) : floor.moveTo(x, z));
  [[-2.5, -0.6], [-2.3, -0.46], [-1.62, -0.46], [-1.5, -0.68], [-1.2, -0.8], [0.1, -0.78], [0.55, -0.66], [0.75, -0.3]].forEach(p => floor.lineTo(...p));
  add('ml', new THREE.ExtrudeGeometry(floor, { depth: 0.03, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.006, bevelSegments: 2 }).rotateX(Math.PI / 2), carbon(), 0, 0.1, 0);
  add('ml', wing(0.98, 0.34, 0.024, 0.2, 0, 0.02), cream, -2.72, 0.83, 0);
  add('ml', wing(0.98, 0.22, 0.016, 0.62, 0, 0.01), red, -2.8, 0.94, 0);
  add('ml', wing(0.9, 0.2, 0.014, 0.35), carbon(), -2.58, 0.42, 0);
  rod('ml', [-2.4, 0.42, 0], [-2.52, 0.84, 0], 0.02, carbon());

  /* telemetry: the sidepods with their sensors, antennas and on-board camera */
  const trace = new THREE.MeshBasicMaterial({ color: 0x5fd3e6 });
  sides(s => {
    add('bi', loft([[0.34, 0.5, s * 0.56, 0.38, 0.3, 4], [0.2, 0.47, s * 0.57, 0.44, 0.38, 4], [-0.4, 0.43, s * 0.56, 0.46, 0.42, 3.6], [-1.0, 0.36, s * 0.48, 0.38, 0.36, 3], [-1.55, 0.27, s * 0.34, 0.24, 0.22, 2.6], [-1.95, 0.22, s * 0.24, 0.1, 0.1, 2.4]]), paint(0x2b3038, 0.3, 0.3));
    add('bi', loft([[0.35, 0.5, s * 0.56, 0.33, 0.25, 4], [0.3, 0.5, s * 0.56, 0.32, 0.24, 4]]), paint(0x050607, 0.9));
    for (const z of [0.46, 0.56, 0.66]) pipe('bi', [[0.18, 0.665, s * z], [-0.4, 0.645, s * z], [-0.95, 0.54, s * (0.46 + (z - 0.56) * 0.7)], [-1.45, 0.385, s * (0.36 + (z - 0.56) * 0.4)]], 0.006, trace);
    add('bi', new THREE.SphereGeometry(0.022, 12, 10), trace, -0.4, 0.65, s * 0.56);
  });
  rod('bi', [1.5, 0.64, 0], [1.46, 0.86, 0], 0.006, trace);
  rod('bi', [2.0, 0.5, 0], [2.1, 0.62, 0], 0.007, steel);
  cover.push(add('bi', loft([[-0.42, 1.09, 0, 0.12, 0.05, 3], [-0.6, 1.08, 0, 0.1, 0.05, 3]]), paint(0x5fd3e6, 0.4)));

  /* tyres: rubber, coloured sidewall band, wheel cover, nut */
  const wheel = (x, z, width) => {
    const r = 0.36, w = width / 2, s = Math.sign(z);
    const rubber = new THREE.LatheGeometry([[0.22, -w * 0.86], [0.3, -w], [0.345, -w * 0.9], [r, -w * 0.62], [r, w * 0.62], [0.345, w * 0.9], [0.3, w], [0.22, w * 0.86]].map(p => new THREE.Vector2(...p)), 56).rotateX(Math.PI / 2);
    add('tools', rubber, paint(0x121316, 0.85, 0), x, r, z);
    add('tools', new THREE.TorusGeometry(0.3, 0.011, 8, 56), new THREE.MeshStandardMaterial({ color: RED, roughness: 0.6 }), x, r, z + s * (w - 0.004));
    add('tools', new THREE.CylinderGeometry(0.225, 0.225, width * 0.8, 40).rotateX(Math.PI / 2), paint(0x2a2d32, 0.35, 0.8), x, r, z);
    for (let i = 0; i < 10; i++) {
      const spoke = add('tools', box(0.17, 0.018, 0.012), steel, x, r, z + s * width * 0.405);
      spoke.rotation.z = i / 10 * Math.PI * 2;
      spoke.translateX(0.125);
    }
    add('tools', new THREE.CylinderGeometry(0.035, 0.045, 0.05, 6).rotateX(Math.PI / 2), paint(RED, 0.3, 0.6), x, r, z + s * width * 0.43);
  };
  sides(s => { wheel(1.74, s * 0.83, 0.3); wheel(-1.86, s * 0.79, 0.4); });

  /* cockpit: halo, headrest, steering wheel, driver */
  add('soft', loft([[0.52, 0.695, 0, 0.3, 0.06, 3], [0.2, 0.7, 0, 0.5, 0.07, 4], [-0.3, 0.69, 0, 0.5, 0.08, 4]]), paint(0x0b0c0e, 0.9));
  pipe('soft', [[-0.42, 0.78, 0.27], [-0.1, 0.9, 0.29], [0.2, 0.95, 0.2], [0.34, 0.965, 0], [0.2, 0.95, -0.2], [-0.1, 0.9, -0.29], [-0.42, 0.78, -0.27]], 0.032, carbon());
  rod('soft', [0.34, 0.96, 0], [0.66, 0.68, 0], 0.026, carbon());
  add('soft', new THREE.SphereGeometry(0.135, 32, 24).scale(1.12, 1.05, 0.95), cream, -0.1, 0.86, 0);
  add('soft', new THREE.SphereGeometry(0.138, 32, 12, 0, Math.PI * 2, 1.25, 0.62).scale(1.14, 1.05, 0.96), paint(0x0c0d10, 0.08, 0.6), -0.092, 0.865, 0);
  add('soft', new THREE.TorusGeometry(0.137, 0.016, 8, 40).scale(1.1, 1.06, 1), red, -0.1, 0.862, 0);
  add('soft', loft([[-0.22, 0.79, 0, 0.44, 0.13, 4], [-0.4, 0.8, 0, 0.4, 0.15, 4]]), paint(0x24272c, 0.8));
  add('soft', box(0.03, 0.12, 0.25), carbon(), 0.28, 0.79, 0).rotation.z = 0.35;
  add('soft', box(0.012, 0.05, 0.09), trace, 0.262, 0.8, 0).rotation.z = 0.35;

  /* power unit: battery, V6 block, exhausts, turbo, gearbox */
  const gold = paint(0xc99a3f, 0.35, 0.9), heat = paint(0x9a6a4a, 0.35, 0.9);
  add('languages', box(0.5, 0.16, 0.46), paint(0xe0a51c, 0.45, 0.2), -0.78, 0.24, 0);
  add('languages', box(0.62, 0.2, 0.3), steel, -0.95, 0.42, 0);
  sides(s => {
    const bank = add('languages', box(0.6, 0.2, 0.15), paint(0x3a3e45, 0.4, 0.8), -0.95, 0.56, s * 0.15);
    bank.rotation.x = s * 0.6;
    add('languages', box(0.52, 0.04, 0.11), paint(RED, 0.35, 0.3), -0.95, 0.66, s * 0.21).rotation.x = s * 0.6;
    for (const x of [-0.75, -0.95, -1.15]) pipe('languages', [[x, 0.54, s * 0.23], [x - 0.06, 0.48, s * 0.34], [x - 0.25, 0.46, s * 0.3], [-1.42, 0.56, s * 0.12]], 0.026, heat);
  });
  add('languages', loft([[-0.62, 0.74, 0, 0.14, 0.1, 3], [-1.22, 0.74, 0, 0.14, 0.1, 3]]), carbon());
  for (const x of [-0.75, -0.95, -1.15]) sides(s => rod('languages', [x, 0.72, s * 0.04], [x, 0.63, s * 0.17], 0.022, steel));
  add('languages', new THREE.TorusGeometry(0.1, 0.045, 14, 32).rotateY(Math.PI / 2), gold, -1.42, 0.6, 0);
  add('languages', new THREE.CylinderGeometry(0.06, 0.075, 0.16, 24).rotateZ(Math.PI / 2), steel, -1.44, 0.6, 0);
  pipe('languages', [[-1.5, 0.6, 0], [-1.8, 0.58, 0], [-2.25, 0.56, 0]], 0.045, heat);
  add('languages', loft([[-1.28, 0.4, 0, 0.3, 0.28, 4], [-1.7, 0.38, 0, 0.22, 0.24, 4], [-2.3, 0.36, 0, 0.14, 0.18, 4]]), paint(0x50555d, 0.4, 0.85));

  // where each group goes when it is called, and where its number floats
  const move = { web: [0, 0.16, 0], ml: [0, -0.02, 0], bi: [0, 0.1, 0], tools: [0, 0, 0], soft: [0, 0.22, 0], languages: [0, 0.36, 0] };
  const pin = { web: [1.55, 0.72, 0], ml: [-2.62, 1.06, 0.3], bi: [-0.45, 0.72, 0.72], tools: [1.74, 0.8, 0.83], soft: [0.16, 1.14, 0], languages: [-1.1, 0.95, 0] };
  const parts = Object.entries(groups).map(([name, group]) => {
    car.add(group);
    const meshes = group.children;
    meshes.forEach(m => { m.material = m.material.clone(); m.material.transparent = true; m.userData.home = m.position.clone(); });
    return { name, group, meshes, move: new THREE.Vector3(...move[name]), pin: new THREE.Vector3(...pin[name]), out: 0, shown: 1, lit: 0 };
  });
  car.position.x = 0.05;
  return { car, parts, cover };
}

/* The team-radio graphic: name, part, sound bars, and the message typed out. */
function radioPanel(stage, reduce) {
  const el = document.createElement('div');
  el.className = 'radio';
  el.setAttribute('aria-hidden', 'true');              // the rows below say the same thing to screen readers
  el.innerHTML = '<div class="radio__head"><b></b><span>Radio</span></div><div class="radio__bars">' +
    Array.from({ length: 26 }, (_, i) => '<i style="--d:' + (-(i * 137 % 100) / 100) + 's;--h:' + (0.35 + (i * 53 % 65) / 100) + '"></i>').join('') +
    '</div><p class="radio__text"></p><p class="radio__skill"></p>';
  stage.append(el);
  const [title, text, skill] = ['.radio__head b', '.radio__text', '.radio__skill'].map(s => el.querySelector(s));
  let timer = 0, current = null;
  return name => {
    if (name === current) return;
    current = name;
    clearInterval(timer);
    el.classList.toggle('is-on', !!name);
    el.classList.remove('is-talking');
    if (!name) return;
    const row = document.querySelector('.tech__row[data-part="' + name + '"]');
    const label = row.querySelector('.tech__skill').textContent;
    title.textContent = row.querySelector('.tech__part').firstChild.textContent;
    skill.textContent = label;
    const message = '“' + row.querySelector('.tech__note').textContent.trim() + ' ' + row.querySelector('.tech__items').textContent.replace(/\s+\/\s+/g, ', ').trim() + '.”';
    if (reduce) { text.textContent = message; return; }
    el.classList.add('is-talking');
    let n = 0;
    text.textContent = '';
    timer = setInterval(() => {
      n += 2;
      text.textContent = message.slice(0, n);
      if (n >= message.length) { clearInterval(timer); el.classList.remove('is-talking'); }
    }, 22);
  };
}

function start(fig, tech) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch (e) { return; }                              // no WebGL: the flat drawing stays
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.debug.checkShaderErrors = false;            // asking for errors makes the page wait for the compiler

  const stage = document.createElement('div');
  stage.className = 'stage';
  stage.append(renderer.domElement);
  fig.prepend(stage);
  fig.classList.add('has-3d');
  const say = radioPanel(stage, reduce);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 60);
  const { car, parts, cover } = buildCar();
  const turn = new THREE.Group();
  turn.add(car);
  scene.add(turn);

  // studio light: a few bright panels seen only as reflections, plus three lamps
  const room = new THREE.Scene();
  room.background = new THREE.Color(0x3b4048);
  for (const [x, y, z, w, h, v] of [[0, 6, 0, 7, 3, 9], [6, 3, 4, 2, 4, 5], [-6, 3, -4, 2, 4, 5], [0, 2, -7, 8, 1, 3]]) {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(v, v, v), side: THREE.DoubleSide }));
    panel.position.set(x, y, z);
    panel.lookAt(0, 0, 0);
    room.add(panel);
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(room, 0.03).texture;
  pmrem.dispose();
  const lamp = (color, power, ...at) => { const l = new THREE.DirectionalLight(color, power); l.position.set(...at); scene.add(l); };
  scene.add(new THREE.HemisphereLight(0xdfe6ff, 0x3a2a26, 1.1));
  lamp(0xffffff, 1.6, 3, 6, 4);
  lamp(0xff5a3c, 2.2, -5, 2, -4);
  lamp(0x6f9bff, 1.4, 5, 1.5, -5);

  // the floor: a soft shadow and a turntable ring
  const spot = document.createElement('canvas');
  spot.width = spot.height = 128;
  const g = spot.getContext('2d'), fade = g.createRadialGradient(64, 64, 8, 64, 64, 64);
  fade.addColorStop(0, 'rgba(0,0,0,0.85)');
  fade.addColorStop(0.6, 'rgba(0,0,0,0.45)');
  fade.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = fade;
  g.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 3).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(spot), transparent: true, depthWrite: false }));
  shadow.position.y = 0.002;
  turn.add(shadow);
  const ring = (r, w, color, opacity, arc = Math.PI * 2) => {
    const m = new THREE.Mesh(new THREE.RingGeometry(r, r + w, 120, 1, 0, arc).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide }));
    scene.add(m);
    return m;
  };
  ring(2.95, 0.012, 0xffffff, 0.22);
  const sweep = ring(3.03, 0.03, RED, 0.9, 0.9);

  // numbered pins; the numbers match the rows
  const pins = parts.map(part => {
    const b = document.createElement('span');
    b.className = 'stage__pin';
    b.dataset.part = part.name;
    b.textContent = tech.querySelector('.tech__row[data-part="' + part.name + '"] .tech__n').textContent;
    stage.append(b);
    return b;
  });

  let width = 1, height = 1, lit = null, visible = false, ready = false, raf = 0, last = 0;
  let yaw = -0.75, pitch = stage.clientWidth < stage.clientHeight ? 0.62 : 0.36, spin = 0, drag = null, open = 0;
  const ask = name => stage.dispatchEvent(new CustomEvent('ask', { bubbles: true, detail: name }));
  tech.addEventListener('part', e => {
    lit = e.detail;
    pins.forEach(b => b.classList.toggle('is-hot', b.dataset.part === lit));
    say(lit);
    wake();
  });

  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(), all = parts.flatMap(p => p.meshes);
  const under = e => {
    const r = stage.getBoundingClientRect();
    mouse.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2);
    ray.setFromCamera(mouse, camera);
    const hits = ray.intersectObjects(all, false);
    // while a group is lit the rest is see-through, so let the pointer stay on it
    const hit = hits.find(h => h.object.userData.part === lit) || hits[0];
    return hit ? hit.object.userData.part : null;
  };
  stage.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, far: 0 }; });
  stage.addEventListener('pointermove', e => {
    if (drag && (e.buttons || e.pointerType !== 'mouse')) {
      const dx = e.clientX - drag.x;
      drag.far += Math.abs(dx) + Math.abs(e.clientY - drag.y);
      yaw += dx * 0.008;
      if (e.pointerType === 'mouse') pitch = Math.min(1.2, Math.max(0.08, pitch + (e.clientY - drag.y) * 0.005));
      drag.x = e.clientX;
      drag.y = e.clientY;
      wake();
    } else if (e.pointerType === 'mouse') {
      const pin = e.target.closest('.stage__pin');
      ask(pin ? pin.dataset.part : under(e));
    }
  });
  stage.addEventListener('pointerup', e => {           // a tap, not a drag: touch has no hover
    const tap = drag && drag.far < 8 && e.pointerType !== 'mouse';
    drag = null;
    if (!tap) return;
    const pin = e.target.closest('.stage__pin');
    const name = pin ? pin.dataset.part : under(e);
    ask(name === lit ? null : name);
  });
  stage.addEventListener('pointercancel', () => { drag = null; });
  stage.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { drag = null; ask(null); } });

  const v = new THREE.Vector3(), glow = new THREE.Color(RED);
  function frame(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const ease = reduce ? 1 : 1 - Math.exp(-7 * dt);
    spin += ((lit || drag || reduce ? 0 : 0.22) - spin) * ease;
    yaw += spin * dt;
    turn.rotation.y = yaw;
    sweep.rotation.y -= reduce ? 0 : dt * 0.9;

    // the engine cover floats above the power unit, and clears it fully when that is called
    open += ((lit === 'languages' ? 0.95 : 0.3) - open) * ease;
    cover.forEach(m => { m.position.y = m.userData.home.y + open; });
    parts.forEach(p => {
      const on = p.name === lit;
      p.out += ((on ? 1 : 0) - p.out) * ease;
      p.shown += ((!lit || on ? 1 : 0.13) - p.shown) * ease;
      p.lit += ((on ? 1 : 0) - p.lit) * ease;
      p.group.position.copy(p.move).multiplyScalar(p.out);
      p.meshes.forEach(m => {
        if (p.name === 'tools') m.position.z = m.userData.home.z + Math.sign(m.userData.home.z) * 0.22 * p.out;
        m.material.opacity = p.shown;
        m.material.depthWrite = p.shown > 0.6;
        if (m.material.emissive) m.material.emissive.copy(glow).multiplyScalar(p.lit * 0.13);
      });
    });

    const far = Math.max(8.5, 12.6 / camera.aspect);   // narrow stages step back so the whole car fits
    camera.position.set(0, 0.45 + Math.sin(pitch) * far, Math.cos(pitch) * far);
    camera.lookAt(0, camera.aspect < 1 ? -0.5 : 0.2, 0);      // on phones the radio sits below the car
    camera.updateMatrixWorld();
    turn.updateMatrixWorld();
    renderer.render(scene, camera);
    parts.forEach((p, i) => {
      v.copy(p.pin).addScaledVector(p.move, p.out);
      if (p.name === 'languages') v.y -= 0.2 * (1 - p.out);
      car.localToWorld(v).project(camera);
      pins[i].style.transform = 'translate(' + ((v.x + 1) / 2 * width).toFixed(1) + 'px,' + ((1 - v.y) / 2 * height).toFixed(1) + 'px) translate(-50%,-50%)';
    });
    if (visible && !reduce) wake();
  }
  function wake() { if (!raf && visible && ready) raf = requestAnimationFrame(frame); }

  new ResizeObserver(() => {
    width = stage.clientWidth;
    height = stage.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    wake();
  }).observe(stage);
  new IntersectionObserver(entries => {
    visible = entries[entries.length - 1].isIntersecting;
    if (visible) { last = performance.now(); wake(); }
  }).observe(stage);
  renderer.compileAsync(scene, camera).then(() => {    // then one frame out of sight, so arriving here costs nothing
    ready = true;
    last = performance.now();
    if (!raf) raf = requestAnimationFrame(frame);
  });
}

const tech = document.querySelector('.tech');
const fig = tech && tech.querySelector('.tech__fig');
if (fig) {                                             // built while the visitor reads the cover: mid-scroll it would freeze the page
  const soon = () => setTimeout(() => start(fig, tech), 1200);
  if (document.documentElement.classList.contains('go')) soon();
  else document.addEventListener('go', soon, { once: true });
}
