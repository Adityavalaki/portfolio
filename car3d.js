/* The technical specification's car, in 3D. Every mesh belongs to one of the six skill groups (userData.part),
   the same names as [data-part] in index.html. script.js owns which group is lit and says so with a "part" event;
   this file lights the meshes, lifts them out, and plays the team-radio message.
   Built from code, so there is no model file to load or license. Without WebGL the flat drawing stays.
   Axes in metres: x forward, y up, z to the driver's right. */
import * as THREE from './assets/vendor/three.module.min.js';

const RED = 0xb50d06, CREAM = 0xf1eee4, INK = 0x0d0e11;

// A picture drawn in code, used as paint
const picture = (w, h, draw) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
const css = hex => '#' + hex.toString(16).padStart(6, '0');
const type = (g, size, weight = 'italic 900') => { g.font = weight + ' ' + size + 'px Archivo, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; };

function buildCar() {
  const all = [];
  let slot = '';                                       // pieces that move on their own: the cover, and the wheels of each side
  const add = (part, geometry, material, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.userData = { part, slot };
    all.push(mesh);
    return mesh;
  };
  const sides = f => { f(1); f(-1); };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const rod = (part, a, b, r, material, flat = 1) => { // flat: an arm shaped to cut the air
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const mesh = add(part, new THREE.CylinderGeometry(r, r, A.distanceTo(B), 14), material);
    mesh.position.copy(A).lerp(B, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize());
    mesh.scale.set(flat, 1, 1 / Math.sqrt(flat));
    return mesh;
  };
  const pipe = (part, points, r, material, steps = 48) => add(part, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), steps, r, 12), material);
  const mesh3 = (pos, uv, idx) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };

  // A body skin through rounded ribs: [x, centre y, centre z, width, height, squareness, undercut].
  // The ribs are joined by smooth curves. u runs from front to back; v runs round from the bottom, over the top at 0.5.
  const loft = (ribs, fine = 7) => {
    const N = 44, pos = [], uv = [], idx = [], rows = [];
    const at = (i, k) => ribs[i][k] ?? (k === 5 ? 3 : 0);
    const slope = (i, k) => { const a = Math.max(0, i - 1), b = Math.min(ribs.length - 1, i + 1); return (at(b, k) - at(a, k)) / (at(b, 0) - at(a, 0)); };
    for (let i = 0; i < ribs.length - 1; i++) for (let j = 0; j < fine + (i === ribs.length - 2); j++) {
      const t = j / fine, dx = at(i + 1, 0) - at(i, 0), t2 = t * t, t3 = t2 * t;
      rows.push([0, 1, 2, 3, 4, 5, 6].map(k => k ? at(i, k) * (2 * t3 - 3 * t2 + 1) + slope(i, k) * dx * (t3 - 2 * t2 + t) + at(i + 1, k) * (3 * t2 - 2 * t3) + slope(i + 1, k) * dx * (t3 - t2) : at(i, 0) + dx * t));
    }
    const x0 = rows[0][0], x1 = rows[rows.length - 1][0];
    const ring = ([x, y, z, w, h, n, under]) => {
      for (let i = 0; i <= N; i++) {
        const a = i / N * Math.PI * 2 - Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
        pos.push(x, y + Math.sign(s) * Math.abs(s) ** (2 / n) * h / 2, z + Math.sign(c) * Math.abs(c) ** (2 / n) * w / 2 - (s < 0 ? under * s * s : 0));
        uv.push((x - x0) / (x1 - x0), i / N);
      }
    };
    rows.forEach(ring);
    for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < N; i++) {
      const a = r * (N + 1) + i, b = a + 1;
      idx.push(a, b, a + N + 1, b, b + N + 1, a + N + 1);
    }
    [rows[0], rows[rows.length - 1]].forEach((r, end) => {
      const first = pos.length / 3;
      ring(r);
      const c = pos.length / 3;
      pos.push(r[0], r[1], r[2]);
      uv.push(end, 0.5);
      for (let i = 0; i < N; i++) idx.push(c, first + i + (end ? 0 : 1), first + i + (end ? 1 : 0));
    });
    return mesh3(pos, uv, idx);
  };
  // A wing: an airfoil carried along a line across the car. line(k) for k from -1 to 1 gives [x, y, z, chord, angle];
  // the airfoil always stands square to the line, so a line that bends down at the ends becomes the end plates.
  const wing = (line, thick = 0.014, camber = 0.09, S = 64) => {
    const P = 20, pos = [], uv = [], idx = [];
    for (let s = 0; s <= S; s++) {
      const k = s / S * 2 - 1, [x, y, z, chord, angle] = line(k);
      const a = line(Math.max(-1, k - 0.01)), b = line(Math.min(1, k + 0.01));
      const len = Math.hypot(b[1] - a[1], b[2] - a[2]) || 1, ny = (b[2] - a[2]) / len, nz = -(b[1] - a[1]) / len;
      for (let p = 0; p <= P; p++) {
        const t = p / P * Math.PI * 2, cx = (1 - Math.cos(t)) / 2;                    // 0 leading edge, 1 trailing
        const up = Math.sin(t) * thick * (1.15 - cx) - Math.sin(cx * Math.PI) * chord * camber;
        const back = cx * chord * Math.cos(angle) - up * Math.sin(angle), rise = cx * chord * Math.sin(angle) + up * Math.cos(angle);
        pos.push(x - back, y + rise * ny, z + rise * nz);
        uv.push(s / S, p / P);                         // upper side in the lower half of the picture, underside in the upper half
      }
    }
    for (let s = 0; s < S; s++) for (let p = 0; p < P; p++) {
      const a = s * (P + 1) + p, b = a + P + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
    return mesh3(pos, uv, idx);
  };
  const plate = (points, depth, round = 0.006) => {    // a panel drawn in x,y with softened edges
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(new THREE.SplineCurve(points.map(p => new THREE.Vector2(...p))).getPoints(points.length * 6)), { depth, bevelEnabled: true, bevelSize: round, bevelThickness: round / 2, bevelSegments: 2 });
    return g.translate(0, 0, -depth / 2);
  };

  /* materials: lacquered paint, carbon, metal, rubber */
  const lacquer = (color, extra) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.06, ...extra });
  const metal = (color, roughness = 0.28) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 1 });
  const matt = (color, roughness = 0.8) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 });
  const lamp = (color, power) => new THREE.MeshStandardMaterial({ color: 0x050505, emissive: color, emissiveIntensity: power, roughness: 0.4 });
  const red = lacquer(RED), cream = lacquer(CREAM), carbon = lacquer(0x191b1f, { roughness: 0.6, clearcoat: 0.5, clearcoatRoughness: 0.35 });
  const steel = metal(0xc3c8cf), dark = matt(INK, 0.9), rubber = matt(0x17181b, 0.78), cyan = lamp(0x4fd8ee, 1.5);

  // The paint scheme on an unrolled skin. Text is drawn twice, turned so it reads correctly on both flanks.
  const flanks = (g, w, h, u, up, draw) => {
    g.save(); g.translate(u * w, (0.75 - up) * h); g.scale(-1, 1); draw(); g.restore();
    g.save(); g.translate(u * w, (0.25 + up) * h); g.scale(1, -1); draw(); g.restore();
  };
  const skin = (g, w, h, sill) => {                    // red over carbon, with a cream line between
    g.fillStyle = css(RED); g.fillRect(0, 0, w, h);
    const edge = (a, b, color) => {
      g.fillStyle = color;
      for (const f of [v => h * (1 - v), v => h * v]) { g.beginPath(); g.moveTo(0, f(0)); g.lineTo(0, f(a)); g.bezierCurveTo(w * 0.4, f(a), w * 0.6, f(b), w, f(b)); g.lineTo(w, f(0)); g.fill(); }
    };
    edge(sill[0] + 0.014, sill[1] + 0.014, css(CREAM));
    edge(sill[0], sill[1], '#131417');
  };
  const nosePaint = picture(1024, 1024, (g, w, h) => {
    skin(g, w, h, [0.12, 0.2]);
    g.fillStyle = css(CREAM); g.beginPath(); g.moveTo(0, h * 0.465); g.lineTo(w * 0.74, h * 0.478); g.lineTo(w * 0.74, h * 0.522); g.lineTo(0, h * 0.535); g.fill();
    flanks(g, w, h, 0.535, 0.015, () => { type(g, 44); g.scale(0.5, 1); g.fillText('ADITYA VALAKI', 0, 0); });
  });
  const podPaint = picture(1024, 1024, (g, w, h) => {
    skin(g, w, h, [0.14, 0.1]);
    flanks(g, w, h, 0.36, 0.028, () => { type(g, 150); g.scale(0.82, 1); g.fillStyle = css(CREAM); g.fillText('VALAKI', 0, 0); });
  });
  const coverPaint = picture(1024, 1024, (g, w, h) => {
    skin(g, w, h, [0.02, 0.1]);
    g.fillStyle = css(CREAM); g.fillRect(0, h * 0.486, w, h * 0.028);
    flanks(g, w, h, 0.43, 0, () => {                   // the window: tinted glass over the power unit
      const path = () => { g.beginPath(); g.moveTo(-250, 96); g.lineTo(-200, -62); g.quadraticCurveTo(-192, -84, -168, -84); g.lineTo(190, -84); g.quadraticCurveTo(214, -84, 210, -60); g.lineTo(186, 96); g.quadraticCurveTo(182, 118, 160, 118); g.lineTo(-232, 118); g.quadraticCurveTo(-256, 118, -250, 96); };
      path(); g.globalCompositeOperation = 'destination-out'; g.fill();
      g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(20,26,34,0.16)'; path(); g.fill();
      g.strokeStyle = css(CREAM); g.lineWidth = 9; path(); g.stroke();
    });
  });

  /* chassis: nose, survival cell, engine cover, suspension, mirrors */
  add('web', loft([[2.7, 0.17, 0, 0.12, 0.05, 2.2], [2.6, 0.19, 0, 0.19, 0.09, 2.4], [2.3, 0.27, 0, 0.24, 0.15, 2.6], [1.9, 0.38, 0, 0.3, 0.22, 2.8], [1.5, 0.47, 0, 0.38, 0.29, 3], [1.05, 0.52, 0, 0.5, 0.36, 3.2], [0.6, 0.52, 0, 0.64, 0.4, 3.6], [0.1, 0.5, 0, 0.72, 0.42, 4], [-0.55, 0.48, 0, 0.72, 0.42, 4]]), lacquer(0xffffff, { map: nosePaint }));
  slot = 'cover';
  const coverRibs = [[-0.37, 0.87, 0, 0.25, 0.28, 2.4], [-0.5, 0.82, 0, 0.36, 0.4, 2.6], [-0.8, 0.72, 0, 0.62, 0.58, 2.8], [-1.2, 0.63, 0, 0.64, 0.56, 2.8], [-1.6, 0.53, 0, 0.44, 0.46, 2.6], [-2.0, 0.44, 0, 0.24, 0.3, 2.4], [-2.4, 0.38, 0, 0.13, 0.16, 2.2]];
  add('web', loft(coverRibs), matt(0x0b0c0e, 1)).material.side = THREE.BackSide;                  // the inside, seen through the window
  add('web', loft(coverRibs), lacquer(0xffffff, { map: coverPaint })).userData.glass = true;
  add('web', new THREE.TorusGeometry(0.1, 0.02, 14, 40).scale(0.98, 1.16, 1).rotateY(Math.PI / 2), cream, -0.365, 0.885, 0);
  add('web', new THREE.CircleGeometry(0.1, 32).scale(0.98, 1.16, 1).rotateY(Math.PI / 2), dark, -0.362, 0.885, 0);
  rod('web', [-0.36, 0.78, 0], [-0.36, 0.99, 0], 0.008, cream);
  add('web', plate([[-1.15, 0.86], [-1.2, 0.9], [-1.9, 0.79], [-2.32, 0.7], [-2.36, 0.64], [-2.3, 0.44], [-1.8, 0.6]], 0.008), red);
  for (const s of [1, -1]) {                           // initials on the fin
    const mark = picture(256, 128, (g, w, h) => { type(g, 118); g.fillStyle = css(CREAM); g.fillText('AV', w / 2, h * 0.54); });
    const m = add('web', new THREE.PlaneGeometry(0.3, 0.15), lacquer(0xffffff, { map: mark }), -2.02, 0.665, s * 0.011);
    m.rotation.set(0, s > 0 ? 0 : Math.PI, s * 0.2);
    m.userData.glass = true;
  }
  add('bi', loft([[-0.44, 1.055, 0, 0.1, 0.045, 3], [-0.5, 1.06, 0, 0.15, 0.05, 3], [-0.62, 1.05, 0, 0.09, 0.04, 3]], 4), lacquer(0xf4c20d));      // on-board camera
  slot = '';
  sides(s => {
    rod('web', [0.62, 0.68, s * 0.3], [0.58, 0.79, s * 0.56], 0.008, carbon, 2);
    add('web', loft([[0.68, 0.81, s * 0.63, 0.12, 0.04, 3], [0.64, 0.81, s * 0.63, 0.2, 0.075, 3.4], [0.56, 0.81, s * 0.63, 0.19, 0.07, 3.4]], 4), red);
    add('web', new THREE.PlaneGeometry(0.17, 0.055).rotateY(-Math.PI / 2), metal(0xdfe8f2, 0.05), 0.555, 0.81, s * 0.63);
    for (const [a, ay, b, by] of [[1.98, 0.5, 1.8, 0.5], [1.4, 0.57, 1.68, 0.5], [1.98, 0.32, 1.82, 0.25], [1.38, 0.34, 1.66, 0.25]]) rod('web', [a, ay, s * 0.13], [b, by, s * 0.7], 0.012, carbon, 2.6);
    rod('web', [1.6, 0.58, s * 0.16], [1.76, 0.24, s * 0.68], 0.012, carbon, 1.6);
    for (const [a, ay, b, by] of [[-1.5, 0.5, -1.78, 0.5], [-2.12, 0.48, -1.94, 0.5], [-1.5, 0.3, -1.8, 0.24], [-2.16, 0.32, -1.94, 0.24]]) rod('web', [a, ay, s * 0.08], [b, by, s * 0.6], 0.013, carbon, 2.4);
  });

  /* aerodynamics: front wing, floor, diffuser, rear wing, beam wing */
  for (let i = 0; i < 4; i++) {                        // four elements, swept back towards the end plates
    const color = [carbon, red, carbon, cream][i];
    add('ml', wing(k => {
      const e = Math.abs(k);
      return [2.74 - i * 0.135 - 0.3 * e * e, 0.07 + i * 0.047 + 0.035 * i * Math.sin(Math.min(1, e * 1.1) * Math.PI) ** 2, k * 0.94, 0.2 - i * 0.012 - 0.02 * e, 0.04 + i * 0.16];
    }, 0.011, 0.1), color);
  }
  sides(s => {
    add('ml', plate([[2.46, 0.05], [2.42, 0.15], [2.22, 0.25], [1.98, 0.27], [1.9, 0.21], [1.92, 0.07], [2.2, 0.045]], 0.008), red, 0, 0, s * 0.945);
    for (const [z, x, h] of [[0.3, 0.86, 0.3], [0.42, 0.8, 0.27], [0.55, 0.7, 0.24], [0.67, 0.56, 0.2]]) add('ml', plate([[x, 0.08], [x - 0.02, 0.08 + h], [x - 0.2, 0.05 + h], [x - 0.42, 0.1], [x - 0.2, 0.07]], 0.008), carbon, 0, 0, s * z).rotation.y = s * 0.12;
    add('ml', plate([[0.3, 0.09], [0.1, 0.15], [-0.6, 0.16], [-1.25, 0.14], [-1.3, 0.09], [-0.5, 0.085]], 0.008), carbon, 0, 0, s * 0.8);
    add('ml', plate([[-1.7, 0.07], [-1.75, 0.2], [-2.3, 0.36], [-2.62, 0.38], [-2.62, 0.16], [-2.2, 0.07]], 0.008), carbon, 0, 0, s * 0.47);
    for (const z of [0.14, 0.3]) add('ml', plate([[-1.9, 0.07], [-2.2, 0.14], [-2.58, 0.28], [-2.56, 0.14], [-2.2, 0.07]], 0.006), carbon, 0, 0, s * z);
  });
  const half = [[0.86, 0.26], [0.62, 0.62], [0.2, 0.77], [-0.4, 0.8], [-1.15, 0.8], [-1.42, 0.7], [-1.56, 0.47], [-1.75, 0.46]];
  const floor = new THREE.Shape([...half, ...half.map(([x, z]) => [x, -z]).reverse()].map(p => new THREE.Vector2(...p)));
  add('ml', new THREE.ExtrudeGeometry(floor, { depth: 0.02, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.008, bevelSegments: 3 }).rotateX(Math.PI / 2), carbon, 0, 0.1, 0);
  add('ml', box(2.7, 0.02, 0.28), matt(0x3a3026), -0.55, 0.065, 0);                                 // the plank
  add('ml', new THREE.ExtrudeGeometry(new THREE.Shape([[-1.7, 0.075], [-2.0, 0.11], [-2.3, 0.2], [-2.62, 0.35], [-2.62, 0.365], [-2.3, 0.22], [-2.0, 0.13], [-1.7, 0.1]].map(p => new THREE.Vector2(...p))), { depth: 0.94, bevelEnabled: false }).translate(0, 0, -0.47), carbon);
  // rear wing: two planes, dipped in the middle, between rounded end plates
  const plane = (x, top, chord, angle, dip) => k => [x, top - dip * Math.cos(k * Math.PI / 2), k * 0.475, chord, angle];
  add('ml', wing(plane(-2.38, 0.86, 0.28, 0.2, 0.05), 0.016, 0.12), carbon);
  const flap = picture(2048, 512, (g, w, h) => {
    g.fillStyle = css(RED); g.fillRect(0, 0, w, h);
    type(g, 170); g.fillStyle = css(CREAM);
    for (const [y, sx, sy] of [[0.76, 1.5, 1], [0.24, -1.5, -1]]) { g.save(); g.translate(w / 2, h * y); g.scale(sx, sy); g.fillText('VALAKI', 0, 0); g.restore(); }
  });
  add('ml', wing(plane(-2.63, 0.925, 0.2, 0.62, 0.035), 0.011, 0.12), lacquer(0xffffff, { map: flap }));
  const end = new THREE.Shape();
  end.moveTo(-2.3, 0.78); end.quadraticCurveTo(-2.31, 0.97, -2.5, 0.985); end.lineTo(-2.78, 1.03); end.quadraticCurveTo(-2.84, 1.03, -2.835, 0.97);
  end.lineTo(-2.79, 0.66); end.quadraticCurveTo(-2.78, 0.6, -2.72, 0.56); end.quadraticCurveTo(-2.62, 0.48, -2.64, 0.36); end.lineTo(-2.44, 0.36); end.quadraticCurveTo(-2.36, 0.56, -2.3, 0.78);
  sides(s => {
    add('ml', new THREE.ExtrudeGeometry(end, { depth: 0.01, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.004, bevelSegments: 2, curveSegments: 20 }).translate(0, 0, -0.005), red, 0, 0, s * 0.485);
    for (let i = 0; i < 3; i++) add('ml', box(0.2 - i * 0.03, 0.008, 0.004), cream, -2.68 + i * 0.01, 0.9 - i * 0.035, s * 0.495);
  });
  for (let i = 0; i < 2; i++) add('ml', wing(k => [-2.42 - i * 0.12, 0.4 + i * 0.05 + 0.03 * k * k, k * 0.44, 0.17, 0.25 + i * 0.25], 0.01, 0.1, 20), carbon);
  sides(s => pipe('ml', [[-2.3, 0.4, s * 0.06], [-2.34, 0.7, s * 0.06], [-2.4, 0.87, s * 0.06], [-2.5, 0.865, s * 0.06]], 0.012, carbon, 24));
  add('ml', box(0.14, 0.03, 0.04), carbon, -2.62, 0.9, 0);

  /* telemetry: the sidepods with their sensors and antennas */
  const pod = lacquer(0xffffff, { map: podPaint });
  sides(s => {
    add('bi', loft([[0.5, 0.56, s * 0.55, 0.4, 0.15, 4, 0], [0.36, 0.545, s * 0.555, 0.45, 0.24, 3.8, s * 0.05], [0, 0.51, s * 0.565, 0.48, 0.35, 3.5, s * 0.15], [-0.5, 0.46, s * 0.54, 0.47, 0.38, 3.3, s * 0.17], [-1.0, 0.38, s * 0.47, 0.4, 0.33, 3.1, s * 0.12], [-1.5, 0.28, s * 0.37, 0.27, 0.22, 2.8, s * 0.05], [-1.95, 0.22, s * 0.28, 0.12, 0.1, 2.6, 0]]), pod);
    add('bi', loft([[0.506, 0.56, s * 0.55, 0.35, 0.11, 4], [0.49, 0.56, s * 0.55, 0.35, 0.11, 4]], 1), dark);
    for (const z of [-0.09, 0, 0.09]) pipe('bi', [[0.2, 0.684, s * (0.56 + z)], [-0.3, 0.675, s * (0.55 + z)], [-0.7, 0.624, s * (0.51 + z * 0.8)], [-1.1, 0.526, s * (0.45 + z * 0.6)], [-1.45, 0.409, s * (0.375 + z * 0.35)]], 0.006, cyan);
    for (const x of [0.2, -0.3]) add('bi', new THREE.SphereGeometry(0.018, 14, 10), cyan, x, 0.68, s * 0.555);
    for (let i = 0; i < 5; i++) add('bi', box(0.012, 0.006, 0.2), dark, -0.82 - i * 0.06, 0.598 - i * 0.0165, s * (0.49 - i * 0.008)).rotation.z = 0.27;
  });
  rod('bi', [1.3, 0.66, 0], [1.27, 0.8, 0], 0.005, cyan);
  rod('bi', [2.0, 0.45, 0], [2.06, 0.55, 0], 0.005, steel);

  /* tyres: rubber with a marked sidewall, rim, brake disc, nut */
  const wall = picture(512, 512, (g, w) => {
    const c = w / 2;
    g.translate(c, c);
    g.strokeStyle = '#f0261a'; g.lineWidth = 17;
    for (const a of [0.42, Math.PI + 0.42]) { g.beginPath(); g.arc(0, 0, c * 0.9, a, a + Math.PI - 0.84); g.stroke(); }
    g.fillStyle = css(CREAM);
    type(g, 50);
    for (const start of [-Math.PI / 2, Math.PI / 2]) [...'VALAKI'].forEach((l, i) => { g.save(); g.rotate(start + Math.PI / 2 + (i - 2.5) * 0.15); g.fillText(l, 0, -c * 0.865); g.restore(); });
  });
  const marked = new THREE.MeshStandardMaterial({ map: wall, roughness: 0.6 }), hot = lamp(0xff3a08, 0.3), rim = metal(0x3a3e45, 0.3), nut = lacquer(RED);
  const wheel = (x, s, width, z) => {
    slot = s > 0 ? 'right' : 'left';
    const r = 0.36, w = width / 2, out = s * w;
    add('tools', new THREE.LatheGeometry([[0.222, -w * 0.8], [0.228, -w * 0.97], [0.24, -w], [0.325, -w], [0.345, -w * 0.94], [0.357, -w * 0.8], [r, -w * 0.6], [r, 0], [r, w * 0.6], [0.357, w * 0.8], [0.345, w * 0.94], [0.325, w], [0.24, w], [0.228, w * 0.97], [0.222, w * 0.8]].map(p => new THREE.Vector2(...p)), 72).rotateX(Math.PI / 2), rubber, x, r, z);
    const side = add('tools', new THREE.RingGeometry(0.232, 0.335, 72), marked, x, r, z + out * 1.004);
    if (s < 0) side.rotation.y = Math.PI;
    side.userData.glass = true;
    add('tools', new THREE.TorusGeometry(0.222, 0.009, 10, 64), steel, x, r, z + out * 0.95);
    add('tools', new THREE.CylinderGeometry(0.222, 0.222, width * 0.7, 48, 1, true).rotateX(Math.PI / 2), rim, x, r, z).material.side = THREE.DoubleSide;
    add('tools', new THREE.CircleGeometry(0.222, 48).rotateY(s > 0 ? 0 : Math.PI), dark, x, r, z + out * 0.25);
    add('tools', new THREE.TorusGeometry(0.125, 0.018, 8, 48).scale(1, 1, 0.5), hot, x, r, z + out * 0.4);
    for (let i = 0; i < 14; i++) {                     // seven pairs of spokes, dished towards the hub
      const a = (i >> 1) / 7 * Math.PI * 2 + (i % 2 ? 0.13 : -0.13), b = (i >> 1) / 7 * Math.PI * 2 + (i % 2 ? 0.3 : -0.3);
      rod('tools', [x + Math.cos(a) * 0.035, r + Math.sin(a) * 0.035, z + out * 0.66], [x + Math.cos(b) * 0.218, r + Math.sin(b) * 0.218, z + out * 0.9], 0.0085, steel);
    }
    add('tools', new THREE.CylinderGeometry(0.045, 0.06, 0.03, 32).rotateX(s * Math.PI / 2), rim, x, r, z + out * 0.66);
    add('tools', new THREE.CylinderGeometry(0.02, 0.028, 0.05, 6).rotateX(s * Math.PI / 2), nut, x, r, z + out * 0.74);
    slot = '';
  };
  sides(s => {
    wheel(1.74, s, 0.31, s * 0.83);
    wheel(-1.86, s, 0.4, s * 0.79);
  });

  /* cockpit: opening, headrest, halo, wheel, driver */
  const hole = new THREE.Shape(new THREE.SplineCurve([[0.56, 0], [0.5, 0.14], [0.25, 0.22], [-0.1, 0.24], [-0.36, 0.2], [-0.36, -0.2], [-0.1, -0.24], [0.25, -0.22], [0.5, -0.14], [0.56, 0]].map(p => new THREE.Vector2(...p))).getPoints(60));
  add('soft', new THREE.ShapeGeometry(hole).rotateX(-Math.PI / 2), dark, 0, 0.724, 0);
  pipe('soft', [[0.57, 0.715, 0], [0.5, 0.72, 0.15], [0.25, 0.722, 0.235], [-0.1, 0.722, 0.255], [-0.38, 0.72, 0.22]], 0.014, carbon);
  pipe('soft', [[0.57, 0.715, 0], [0.5, 0.72, -0.15], [0.25, 0.722, -0.235], [-0.1, 0.722, -0.255], [-0.38, 0.72, -0.22]], 0.014, carbon);
  pipe('soft', [[0.12, 0.745, 0.205], [-0.12, 0.775, 0.205], [-0.28, 0.81, 0.15], [-0.32, 0.82, 0], [-0.28, 0.81, -0.15], [-0.12, 0.775, -0.205], [0.12, 0.745, -0.205]], 0.05, matt(0x24262b));
  pipe('soft', [[-0.38, 0.75, 0.31], [-0.22, 0.85, 0.325], [0, 0.93, 0.3], [0.22, 0.965, 0.2], [0.34, 0.975, 0], [0.22, 0.965, -0.2], [0, 0.93, -0.3], [-0.22, 0.85, -0.325], [-0.38, 0.75, -0.31]], 0.027, carbon, 96);
  pipe('soft', [[0.335, 0.975, 0], [0.45, 0.91, 0], [0.6, 0.79, 0], [0.7, 0.7, 0]], 0.021, carbon, 24);
  const shell = picture(256, 512, (g, w, h) => { g.fillStyle = css(RED); g.fillRect(0, 0, w, h); g.fillStyle = css(CREAM); g.fillRect(0, h * 0.41, w, h * 0.18); });
  add('soft', new THREE.SphereGeometry(0.135, 40, 32).rotateX(Math.PI / 2).scale(1.14, 1.06, 0.94), lacquer(0xffffff, { map: shell }), -0.07, 0.865, 0);
  add('soft', new THREE.SphereGeometry(0.1385, 48, 20, Math.PI * 0.54, Math.PI * 0.92, 1.18, 0.66).scale(1.14, 1.06, 0.95), new THREE.MeshPhysicalMaterial({ color: 0x08090c, roughness: 0.05, metalness: 0.9, clearcoat: 1 }), -0.07, 0.865, 0);
  add('soft', loft([[0.2, 0.7, 0, 0.36, 0.06, 3], [0, 0.715, 0, 0.42, 0.1, 3], [-0.2, 0.72, 0, 0.4, 0.12, 3]], 4), matt(0x1b2340));
  add('soft', loft([[0.335, 0.775, 0, 0.24, 0.1, 3], [0.31, 0.772, 0, 0.25, 0.11, 3]], 1), carbon);
  add('soft', box(0.006, 0.045, 0.085), cyan, 0.306, 0.785, 0);
  sides(s => add('soft', new THREE.SphereGeometry(0.034, 16, 12), matt(0xb3160c), 0.3, 0.77, s * 0.125));

  /* power unit: battery, V6 block, exhausts, turbo, gearbox, rain light */
  const gold = metal(0xe0a63c, 0.22), heat = metal(0xb06a3c, 0.3), alloy = metal(0x8b9199, 0.35);
  add('languages', box(0.5, 0.14, 0.42), lacquer(0xf4b400), -0.82, 0.22, 0);
  add('languages', loft([[-0.6, 0.4, 0, 0.32, 0.22, 5], [-1.25, 0.4, 0, 0.32, 0.22, 5]], 1), alloy);
  sides(s => {
    add('languages', box(0.6, 0.17, 0.13), alloy, -0.93, 0.54, s * 0.13).rotation.x = s * 0.6;
    add('languages', loft([[-0.62, 0.64, s * 0.19, 0.12, 0.06, 3], [-1.24, 0.64, s * 0.19, 0.12, 0.06, 3]], 1), nut);
    for (const x of [-0.74, -0.93, -1.12]) {
      pipe('languages', [[x, 0.53, s * 0.2], [x - 0.05, 0.47, s * 0.275], [x - 0.22, 0.46, s * 0.26], [-1.36, 0.54, s * 0.1]], 0.021, heat, 28);
      rod('languages', [x, 0.75, s * 0.03], [x, 0.66, s * 0.16], 0.02, steel);
    }
  });
  add('languages', loft([[-0.58, 0.77, 0, 0.12, 0.1, 2.4], [-0.9, 0.785, 0, 0.16, 0.12, 2.6], [-1.2, 0.76, 0, 0.12, 0.09, 2.4]], 5), carbon);
  add('languages', new THREE.TorusGeometry(0.075, 0.036, 16, 40).rotateY(Math.PI / 2), gold, -1.36, 0.6, 0);
  add('languages', new THREE.CylinderGeometry(0.045, 0.06, 0.12, 28).rotateZ(Math.PI / 2), steel, -1.37, 0.6, 0);
  pipe('languages', [[-1.42, 0.6, 0], [-1.8, 0.52, 0], [-2.2, 0.47, 0], [-2.5, 0.46, 0]], 0.036, heat);
  add('languages', loft([[-1.25, 0.38, 0, 0.28, 0.24, 4], [-1.7, 0.35, 0, 0.2, 0.2, 4], [-2.3, 0.33, 0, 0.12, 0.14, 4], [-2.72, 0.33, 0, 0.08, 0.09, 4]], 5), alloy);
  add('languages', box(0.012, 0.07, 0.055), lamp(0xff1500, 2.2), -2.727, 0.33, 0).userData.slot = 'rain';

  /* Join everything that shares a part, a paint and a slot: about 250 pieces become 40 draws. */
  const buckets = new Map();
  all.forEach(m => {
    const key = [m.userData.part, m.userData.slot, m.material.uuid].join();
    if (!buckets.has(key)) buckets.set(key, []);
    m.updateMatrix();
    buckets.get(key).push(m);
  });
  const groups = {};
  buckets.forEach(list => {
    const { part, slot: where, glass } = list[0].userData, joined = new THREE.BufferGeometry();
    const flat = list.map(m => (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry).applyMatrix4(m.matrix));
    for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]]) {
      const data = new Float32Array(flat.reduce((n, g) => n + g.attributes.position.count, 0) * size);
      flat.reduce((n, g) => { data.set(g.attributes[name].array, n); return n + g.attributes.position.count * size; }, 0);
      joined.setAttribute(name, new THREE.BufferAttribute(data, size));
    }
    const mesh = new THREE.Mesh(joined, list[0].material.clone());
    mesh.material.transparent = true;
    if (glass) mesh.renderOrder = 2;                   // after whatever is seen through it
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData = { part, slot: where, power: mesh.material.emissiveIntensity, glow: mesh.material.emissive.clone() };
    (groups[part] || (groups[part] = new THREE.Group())).add(mesh);
  });

  // where each group goes when it is called, and where its number floats
  const move = { web: [0, 0.16, 0], ml: [0, -0.02, 0], bi: [0, 0.1, 0], tools: [0, 0, 0], soft: [0, 0.22, 0], languages: [0, 0.36, 0] };
  const pin = { web: [1.5, 0.63, 0], ml: [-2.55, 1.06, 0.485], bi: [-0.3, 0.68, 0.55], tools: [1.74, 0.72, 0.83], soft: [0.2, 0.99, 0], languages: [-1.05, 0.8, 0.12] };
  const car = new THREE.Group();
  const parts = Object.entries(groups).map(([name, group]) => {
    car.add(group);
    return { name, group, meshes: group.children, move: new THREE.Vector3(...move[name]), pin: new THREE.Vector3(...pin[name]), out: 0, shown: 1, lit: 0 };
  });
  car.position.x = 0.05;
  return { car, parts };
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
  renderer.toneMapping = THREE.NeutralToneMapping;     // keeps the red red where the light is strong
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.debug.checkShaderErrors = false;            // asking for errors makes the page wait for the compiler

  const stage = document.createElement('div');
  stage.className = 'stage';
  stage.append(renderer.domElement);
  fig.prepend(stage);
  fig.classList.add('has-3d');
  const say = radioPanel(stage, reduce);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 60);
  const { car, parts } = buildCar();
  const turn = new THREE.Group();
  turn.add(car);
  scene.add(turn);

  // studio light: long soft boxes, seen only as reflections running along the paint, plus lamps
  const room = new THREE.Scene();
  room.background = new THREE.Color(0x14161a);
  for (const [x, y, z, w, h, v] of [[0, 5, 1.6, 9, 0.9, 16], [0, 5, -1.6, 9, 0.9, 12], [0, 1.6, 7, 9, 0.7, 5], [0, 1.6, -7, 9, 0.7, 5], [7, 2.5, 0, 5, 1.6, 6], [-7, 2.5, 0, 5, 1.6, 6]]) {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(v, v, v), side: THREE.DoubleSide }));
    panel.position.set(x, y, z);
    panel.lookAt(0, 0, 0);
    room.add(panel);
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(room, 0.015).texture;
  pmrem.dispose();
  const lamp = (color, power, ...at) => { const l = new THREE.DirectionalLight(color, power); l.position.set(...at); scene.add(l); return l; };
  scene.add(new THREE.HemisphereLight(0xe8eeff, 0x2a2c31, 0.55));
  const key = lamp(0xfff4e8, 2.3, 2.5, 6, 3.5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 5;
  Object.assign(key.shadow.camera, { left: -3.4, right: 3.4, top: 3.4, bottom: -3.4, near: 2, far: 12 });
  lamp(0xff5a3c, 1.6, -5, 2, -4);
  lamp(0x9db8ff, 1, 5, 1.8, -5);

  // the floor: a shadow and a turntable with degree marks
  const ground = new THREE.Mesh(new THREE.CircleGeometry(4.5, 48).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.55 }));
  ground.position.y = 0.004;
  ground.receiveShadow = true;
  scene.add(ground);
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
  ring(2.95, 0.01, 0xffffff, 0.28);
  const marks = new THREE.BufferGeometry(), ends = [];
  for (let i = 0; i < 72; i++) for (const d of [3.16, i % 6 ? 3.22 : 3.32]) ends.push(Math.cos(i / 36 * Math.PI) * d, 0.002, Math.sin(i / 36 * Math.PI) * d);
  marks.setAttribute('position', new THREE.Float32BufferAttribute(ends, 3));
  turn.add(new THREE.LineSegments(marks, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3 })));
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

    // the engine cover is closed, with a window; it lifts clear when the power unit is called
    open += ((lit === 'languages' ? 0.75 : 0) - open) * ease;
    parts.forEach(p => {
      const on = p.name === lit;
      p.out += ((on ? 1 : 0) - p.out) * ease;
      p.shown += ((!lit || on ? 1 : 0.13) - p.shown) * ease;
      p.lit += ((on ? 1 : 0) - p.lit) * ease;
      p.group.position.copy(p.move).multiplyScalar(p.out);
      p.meshes.forEach(m => {
        const { slot, power, glow: own } = m.userData;
        if (slot === 'cover') m.position.y = open;
        if (p.name === 'tools') m.position.z = (slot === 'right' ? 0.22 : -0.22) * p.out;
        if (slot === 'rain') m.material.emissiveIntensity = reduce || now % 600 < 330 ? power : 0.15;
        m.castShadow = p.shown > 0.6;
        m.material.opacity = p.shown;
        m.material.depthWrite = p.shown > 0.6;
        m.material.emissive.copy(glow).multiplyScalar(p.lit * 0.1).add(own);
      });
    });

    const far = Math.max(7.6, 14 / camera.aspect);   // narrow stages step back so the whole car fits
    camera.position.set(0, 0.45 + Math.sin(pitch) * far, Math.cos(pitch) * far);
    camera.lookAt(0, camera.aspect < 1 ? -0.5 : 0.3, 0);      // on phones the radio sits below the car
    camera.updateMatrixWorld();
    turn.updateMatrixWorld();
    renderer.render(scene, camera);
    parts.forEach((p, i) => {
      v.copy(p.pin).addScaledVector(p.move, p.out);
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
