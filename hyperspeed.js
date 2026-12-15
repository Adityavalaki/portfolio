/* Background for the cover and the contact section: a night road of light trails.
   Ported to plain JavaScript from the React Bits "Hyperspeed" component (https://reactbits.dev),
   Copyright (c) 2026 David Haz, MIT + Commons Clause: free to use inside a website, not to be
   resold or redistributed as a component. Full text: https://github.com/DavidHDev/react-bits/blob/main/LICENSE.md
   The shaders are upstream's; the React shell, light theme and unused curve shapes are gone.
   Decoration only: if WebGL or this file fails, the section stays plain ink and fully readable. */
import * as THREE from './assets/vendor/three.module.min.js';

const TRAVEL = 400;      // length of road kept in front of the camera
const CARS = 40;         // per direction, two lights each
const POLES = 20;        // per side
const DUST = 100;
const MAX_COLORS = 3;
const LANES = 3;
const ROAD_WIDTH = 10;
const MEDIAN = 2;
const FOV = 90;
const BOOST_FOV = 118;
const BOOST = 3;         // speed multiplier at full boost
const GLOW = 0.6;
const REFLECTION = 0.25;
const CURVATURE = 0.8;

// The site has one signal colour: traffic ahead is race red, oncoming traffic is warm white.
const TAIL = ['#ff2e14', '#d7301a', '#ff6a4d'];
const HEAD = ['#fff4e6', '#d9d4c8', '#9aa0a8'];
const POLE = ['#d7301a'];

const BEND = /* glsl */ `
  uniform float uTime;
  uniform float uCurvature;
  uniform float uFogNear;
  uniform float uFogFar;
  uniform float uPixel;
  #define PI 3.14159265358979
  vec3 bend(float p) {
    return vec3(
      sin(p * PI * 2.0 + uTime) * 35.0 - sin(0.0125 * PI * 2.0 + uTime) * 35.0,
      sin(p * PI * 3.0 + uTime) * 10.0 - sin(0.0125 * PI * 3.0 + uTime) * 10.0,
      0.0
    ) * uCurvature;
  }
`;

const STREAK_VERTEX = /* glsl */ `
  ${BEND}
  attribute vec4 aSeedA;
  attribute vec4 aSeedB;
  attribute float aPair;
  attribute float aTone;
  uniform float uTravel;
  uniform float uRoadX;
  uniform float uRoadWidth;
  uniform float uLanes;
  uniform float uDirection;
  uniform vec2 uSpeedRange;
  uniform float uTrail;
  uniform float uStretch;
  uniform float uSize;
  uniform float uRadiusScale;
  uniform float uMirror;
  uniform vec3 uColors[${MAX_COLORS}];
  uniform float uColorCount;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vColor;
  varying float vFog;
  varying float vAbove;
  varying float vThin;
  void main() {
    float laneWidth = uRoadWidth / uLanes;
    float lane = min(floor(aSeedA.x * uLanes), uLanes - 1.0);
    float laneX = (lane + 0.5) * laneWidth - uRoadWidth * 0.5 + (aSeedA.y - 0.5) * 0.5 * laneWidth;
    float carWidth = mix(0.3, 0.5, aSeedA.z) * laneWidth;
    float radius = mix(0.05, 0.14, aSeedA.w) * uSize;
    float len = mix(0.03, 0.2, aSeedB.x) * uTravel * uTrail * (1.0 + uStretch);
    float speed = mix(uSpeedRange.x, uSpeedRange.y, aSeedB.y) * uDirection;
    vec3 center = vec3(
      uRoadX + laneX + aPair * carWidth,
      aSeedB.w * 0.8 + radius * 1.3,
      position.z * len + len - mod(uTime * speed + aSeedB.z * uTravel, uTravel)
    );
    vAbove = center.y;
    center.y = mix(center.y, -center.y * 1.8, uMirror);
    center += bend(abs(center.z / uTravel));
    float depth = max(0.1, -(modelViewMatrix * vec4(center, 1.0)).z);
    float wanted = radius * uRadiusScale;
    float shown = max(wanted, depth * uPixel * 0.75);
    vThin = wanted / shown;
    vec3 p = center + vec3(position.x * shown, position.y * shown * mix(1.0, 2.2, uMirror), 0.0);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    vec3 n = normal;
    n.y *= 1.0 - 2.0 * uMirror;
    vNormal = normalize(normalMatrix * n);
    vView = -mv.xyz;
    vUv = uv;
    vColor = uColors[int(min(floor(aTone * uColorCount), uColorCount - 1.0))];
    vFog = smoothstep(uFogNear, uFogFar, -mv.z);
  }
`;

const STREAK_FRAGMENT = /* glsl */ `
  uniform vec2 uFade;
  uniform float uIntensity;
  uniform float uSharp;
  uniform float uCore;
  uniform float uMirror;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vColor;
  varying float vFog;
  varying float vAbove;
  varying float vThin;
  void main() {
    float facing = abs(dot(normalize(vNormal), normalize(vView)));
    float alpha = pow(facing, uSharp) * smoothstep(uFade.x, uFade.y, vUv.x) * uIntensity * vThin * (1.0 - vFog);
    alpha *= mix(1.0, exp(-vAbove * 0.9), uMirror);
    if (alpha < 0.003) discard;
    gl_FragColor = vec4(mix(vColor, vec3(1.0), pow(facing, 12.0) * uCore), min(alpha, 1.0));
  }
`;

const POLE_VERTEX = /* glsl */ `
  ${BEND}
  attribute vec4 aSeed;
  attribute float aIndex;
  attribute float aSide;
  uniform float uTravel;
  uniform float uCount;
  uniform float uEdge;
  uniform float uHeight;
  uniform float uRadiusScale;
  uniform float uMirror;
  uniform vec3 uColors[${MAX_COLORS}];
  uniform float uColorCount;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vColor;
  varying float vFog;
  varying float vAbove;
  varying float vHeight;
  varying float vThin;
  void main() {
    vHeight = position.y + 0.5;
    float width = mix(0.08, 0.22, aSeed.y);
    float height = mix(1.3, 1.9, aSeed.z) * uHeight;
    float spacing = uTravel / max(uCount, 1.0);
    vec3 center = vec3(
      aSide * uEdge,
      vHeight * height,
      -uTravel + mod(uTime * 120.0 + (aIndex + aSeed.x * 0.6) * spacing, uTravel)
    );
    vAbove = center.y;
    center.y = mix(center.y, -center.y * 1.6, uMirror);
    center += bend(abs(center.z / uTravel));
    float depth = max(0.1, -(modelViewMatrix * vec4(center, 1.0)).z);
    float wanted = width * uRadiusScale;
    float shown = max(wanted, depth * uPixel * 0.75);
    vThin = wanted / shown;
    vec3 p = center + vec3(position.x * shown, 0.0, position.z * shown);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    vNormal = normalize(normalMatrix * normal);
    vView = -mv.xyz;
    vColor = uColors[int(min(floor(aSeed.w * uColorCount), uColorCount - 1.0))];
    vFog = smoothstep(uFogNear, uFogFar, -mv.z);
  }
`;

const POLE_FRAGMENT = /* glsl */ `
  uniform float uIntensity;
  uniform float uSharp;
  uniform float uCore;
  uniform float uMirror;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vColor;
  varying float vFog;
  varying float vAbove;
  varying float vHeight;
  varying float vThin;
  void main() {
    float facing = abs(dot(normalize(vNormal), normalize(vView)));
    float ends = smoothstep(0.0, 0.08, vHeight) * smoothstep(1.0, 0.9, vHeight);
    float alpha = pow(facing, uSharp) * ends * uIntensity * vThin * (1.0 - vFog);
    alpha *= mix(1.0, exp(-vAbove * 0.6), uMirror);
    if (alpha < 0.003) discard;
    gl_FragColor = vec4(mix(vColor, vec3(1.0), pow(facing, 12.0) * uCore), min(alpha, 1.0));
  }
`;

const DUST_VERTEX = /* glsl */ `
  ${BEND}
  attribute vec4 aSeed;
  attribute float aEnd;
  uniform float uTravel;
  uniform float uStretch;
  uniform float uSpread;
  varying float vAlpha;
  void main() {
    float x = (aSeed.x - 0.5) * uSpread;
    float y = mix(1.0, 42.0, aSeed.y * aSeed.y);
    float speed = mix(140.0, 260.0, aSeed.w);
    float z = -uTravel + mod(uTime * speed + aSeed.z * uTravel, uTravel);
    float len = (0.6 + uStretch * 7.0) * mix(0.6, 1.4, aSeed.w);
    vec3 p = vec3(x, y, z + aEnd * len);
    p += bend(abs(p.z / uTravel));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    vAlpha = aEnd * (1.0 - smoothstep(uFogNear, uFogFar, -mv.z));
  }
`;

const DUST_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  varying float vAlpha;
  void main() {
    gl_FragColor = vec4(uColor, vAlpha * uIntensity);
  }
`;

const ROAD_VERTEX = /* glsl */ `
  ${BEND}
  uniform float uTravel;
  uniform float uWidth;
  varying vec2 vRoad;
  varying float vFog;
  void main() {
    vec3 p = position;
    p.x *= uWidth;
    vRoad = vec2(p.x, p.z);
    p += bend(abs(p.z / uTravel));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    vFog = smoothstep(uFogNear, uFogFar, -mv.z);
  }
`;

const ROAD_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uRoadColor;
  uniform vec3 uLineColor;
  uniform vec3 uBackground;
  uniform float uRoadWidth;
  uniform float uMedian;
  uniform float uLanes;
  uniform float uTransparent;
  uniform float uOpacity;
  varying vec2 vRoad;
  varying float vFog;
  float stripe(float d, float w) {
    float aa = fwidth(d) * 1.2;
    return 1.0 - smoothstep(w - aa, w + aa, d);
  }
  void main() {
    float rx = abs(vRoad.x) - uMedian * 0.5;
    vec3 color = rx < 0.0 ? mix(uRoadColor, uLineColor, 0.12) : uRoadColor;
    if (rx >= 0.0) {
      float laneWidth = uRoadWidth / uLanes;
      float shoulder = max(stripe(abs(rx - 0.3), 0.07), stripe(abs(rx - (uRoadWidth - 0.3)), 0.07));
      float nearest = floor(rx / laneWidth + 0.5);
      float inner = step(0.5, nearest) * step(nearest, uLanes - 0.5);
      float dash = step(0.5, fract((vRoad.y - uTime * 120.0) / 14.0));
      float marks = max(shoulder, stripe(abs(rx - nearest * laneWidth), 0.06) * inner * dash);
      color = mix(color, uLineColor, marks);
    }
    float alpha = mix(1.0, 1.0 - vFog, uTransparent) * uOpacity;
    gl_FragColor = vec4(mix(color, uBackground, vFog * (1.0 - uTransparent)), alpha);
  }
`;

const QUAD_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const DOWN_FRAGMENT = /* glsl */ `
  uniform sampler2D uTexture;
  uniform vec2 uTexel;
  varying vec2 vUv;
  vec4 tap(vec2 offset) {
    return min(texture2D(uTexture, vUv + uTexel * offset), vec4(1.0));
  }
  void main() {
    vec4 sum = tap(vec2(0.0)) * 4.0 + tap(vec2(-1.0, -1.0)) + tap(vec2(1.0, -1.0)) + tap(vec2(-1.0, 1.0)) + tap(vec2(1.0, 1.0));
    gl_FragColor = sum * 0.125;
  }
`;

const TENT = /* glsl */ `
  uniform sampler2D uTexture;
  uniform vec2 uTexel;
  varying vec2 vUv;
  vec4 tent() {
    vec4 sum = texture2D(uTexture, vUv + uTexel * vec2(-1.0, 0.0));
    sum += texture2D(uTexture, vUv + uTexel * vec2(1.0, 0.0));
    sum += texture2D(uTexture, vUv + uTexel * vec2(0.0, -1.0));
    sum += texture2D(uTexture, vUv + uTexel * vec2(0.0, 1.0));
    sum += texture2D(uTexture, vUv + uTexel * vec2(-0.5, -0.5)) * 2.0;
    sum += texture2D(uTexture, vUv + uTexel * vec2(0.5, -0.5)) * 2.0;
    sum += texture2D(uTexture, vUv + uTexel * vec2(-0.5, 0.5)) * 2.0;
    sum += texture2D(uTexture, vUv + uTexel * vec2(0.5, 0.5)) * 2.0;
    return sum / 12.0;
  }
`;

const UP_FRAGMENT = /* glsl */ `
  ${TENT}
  void main() {
    gl_FragColor = tent();
  }
`;

const BLOOM_FRAGMENT = /* glsl */ `
  ${TENT}
  uniform float uStrength;
  uniform float uCeiling;
  void main() {
    vec4 color = tent() * uStrength;
    float peak = max(max(color.r, max(color.g, color.b)), 0.0001);
    color *= uCeiling * (1.0 - exp(-peak / uCeiling)) / peak;
    gl_FragColor = vec4(color.rgb, 0.0);
  }
`;

const rgb = hex => {
  const n = parseInt(hex.slice(1), 16);
  return new THREE.Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};
const random4 = () => [Math.random(), Math.random(), Math.random(), Math.random()];

function instanced(source, attributes) {
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setIndex(source.index);
  Object.entries(source.attributes).forEach(([name, attribute]) => geometry.setAttribute(name, attribute));
  Object.entries(attributes).forEach(([name, [array, size]]) =>
    geometry.setAttribute(name, new THREE.InstancedBufferAttribute(array, size)));
  geometry.instanceCount = Object.values(attributes)[0][0].length / Object.values(attributes)[0][1];
  return geometry;
}

function start(section) {
  const box = section.querySelector('.road');
  const pauseBtn = section.querySelector('.road__pause');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch (e) { return; }               // no WebGL: plain ink is the fallback
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.autoClear = false;
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  box.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 10000);

  const shared = {
    uTime: { value: 0 },
    uCurvature: { value: CURVATURE },
    uFogNear: { value: TRAVEL * 0.22 },
    uFogFar: { value: TRAVEL * 0.95 },
    uTravel: { value: TRAVEL },
    uStretch: { value: 0 },
    uPixel: { value: 0.001 }
  };
  // Layer 1 marks what feeds the glow pass; reflections and dust stay out of it.
  const add = (Type, geometry, vertexShader, fragmentShader, uniforms, order, glows, options) => {
    const material = new THREE.ShaderMaterial({
      vertexShader, fragmentShader, uniforms: { ...shared, ...uniforms },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, ...options
    });
    const mesh = new Type(geometry, material);
    mesh.frustumCulled = false;         // the shaders move vertices far from their rest position
    mesh.renderOrder = order;
    if (glows) mesh.layers.enable(1);
    scene.add(mesh);
    return material;
  };

  /* road */
  const roadGeometry = new THREE.PlaneGeometry(1, TRAVEL, 1, 220);
  roadGeometry.rotateX(-Math.PI / 2);
  roadGeometry.translate(0, 0, -TRAVEL / 2);
  const road = add(THREE.Mesh, roadGeometry, ROAD_VERTEX, ROAD_FRAGMENT, {
    uWidth: { value: ROAD_WIDTH * 2 + MEDIAN + 3 },
    uRoadColor: { value: rgb('#08080a') },
    uLineColor: { value: rgb('#3a3d42') },
    uBackground: { value: new THREE.Vector3() },
    uRoadWidth: { value: ROAD_WIDTH },
    uMedian: { value: MEDIAN },
    uLanes: { value: LANES },
    uTransparent: { value: 1 },
    uOpacity: { value: 0.35 }
  }, 0, true, { blending: THREE.NormalBlending });

  /* light trails: each car is a pair of lights sharing one random seed */
  const tube = new THREE.TubeGeometry(
    new THREE.LineCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -1)), 24, 1, 7, false);
  const streaks = (direction, colors, fade, speeds) => {
    const a = new Float32Array(CARS * 8), b = new Float32Array(CARS * 8);
    const pair = new Float32Array(CARS * 2), tone = new Float32Array(CARS * 2);
    for (let i = 0; i < CARS; i++) {
      const seedA = random4(), seedB = random4(), shade = Math.random();
      seedB[3] *= Math.random();
      for (let side = 0; side < 2; side++) {
        const at = i * 2 + side;
        a.set(seedA, at * 4);
        b.set(seedB, at * 4);
        pair[at] = side - 0.5;
        tone[at] = shade;
      }
    }
    const geometry = instanced(tube, { aSeedA: [a, 4], aSeedB: [b, 4], aPair: [pair, 1], aTone: [tone, 1] });
    const uniforms = {
      uRoadX: { value: -direction * (ROAD_WIDTH + MEDIAN) / 2 },
      uRoadWidth: { value: ROAD_WIDTH },
      uLanes: { value: LANES },
      uDirection: { value: direction },
      uSpeedRange: { value: new THREE.Vector2(...speeds) },
      uTrail: { value: 1 },
      uSize: { value: 1 },
      uColors: { value: colors.map(rgb) },
      uColorCount: { value: colors.length },
      uFade: { value: new THREE.Vector2(...fade) }
    };
    const layer = (radius, sharp, mirror, intensity, core, order) =>
      add(THREE.Mesh, geometry, STREAK_VERTEX, STREAK_FRAGMENT, {
        ...uniforms,
        uRadiusScale: { value: radius }, uSharp: { value: sharp }, uMirror: { value: mirror },
        uIntensity: { value: intensity }, uCore: { value: core }
      }, order, !mirror, { depthTest: !mirror });
    layer(2.1, 1.2, 1, REFLECTION * 0.42, 0, 1);
    return layer(1, 0.85, 0, 1, 0.75, 3);
  };
  const tail = streaks(1, TAIL, [0, 0.6], [60, 80]);
  const head = streaks(-1, HEAD, [1, 0.4], [120, 160]);

  /* trackside poles */
  const seeds = new Float32Array(POLES * 8), index = new Float32Array(POLES * 2), sides = new Float32Array(POLES * 2);
  for (let i = 0; i < POLES * 2; i++) {
    seeds.set(random4(), i * 4);
    index[i] = i / 2;                   // left and right alternate, half a step apart
    sides[i] = i % 2 ? 1 : -1;
  }
  const poles = instanced(new THREE.CylinderGeometry(1, 1, 1, 8, 1, true),
    { aSeed: [seeds, 4], aIndex: [index, 1], aSide: [sides, 1] });
  const poleLayer = (radius, sharp, mirror, intensity, core, order) =>
    add(THREE.Mesh, poles, POLE_VERTEX, POLE_FRAGMENT, {
      uCount: { value: POLES },
      uEdge: { value: ROAD_WIDTH + MEDIAN / 2 + 0.8 },
      uHeight: { value: 1 },
      uColors: { value: [0, 1, 2].map(() => rgb(POLE[0])) },
      uColorCount: { value: 1 },
      uRadiusScale: { value: radius }, uSharp: { value: sharp }, uMirror: { value: mirror },
      uIntensity: { value: intensity }, uCore: { value: core }
    }, order, !mirror, { depthTest: !mirror });
  poleLayer(2.4, 1.2, 1, REFLECTION * 0.38, 0, 1);
  poleLayer(1, 0.8, 0, 1, 0.6, 3);

  /* dust */
  const dustSeed = new Float32Array(DUST * 8), dustEnd = new Float32Array(DUST * 2);
  for (let i = 0; i < DUST; i++) {
    const seed = random4();
    dustSeed.set(seed, i * 8);
    dustSeed.set(seed, i * 8 + 4);
    dustEnd[i * 2 + 1] = 1;
  }
  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DUST * 6), 3));
  dustGeometry.setAttribute('aSeed', new THREE.BufferAttribute(dustSeed, 4));
  dustGeometry.setAttribute('aEnd', new THREE.BufferAttribute(dustEnd, 1));
  const dust = add(THREE.LineSegments, dustGeometry, DUST_VERTEX, DUST_FRAGMENT, {
    uSpread: { value: (ROAD_WIDTH * 2 + MEDIAN) * 5 },
    uColor: { value: new THREE.Vector3(1, 1, 1) },
    uIntensity: { value: 0.45 }
  }, 4, false);

  /* glow: draw the lights small, blur down and back up, add on top */
  const levels = Array.from({ length: 5 }, (_, i) =>
    new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: i === 0 }));
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  const quadScene = new THREE.Scene().add(quad);
  const blur = (fragmentShader, options) => new THREE.ShaderMaterial({
    vertexShader: QUAD_VERTEX,
    fragmentShader,
    uniforms: {
      uTexture: { value: null }, uTexel: { value: new THREE.Vector2() },
      uStrength: { value: GLOW * 1.4 }, uCeiling: { value: GLOW * 0.5 }
    },
    depthTest: false, depthWrite: false, ...options
  });
  const ADD = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor };
  const down = blur(DOWN_FRAGMENT, { blending: THREE.NoBlending });
  const up = blur(UP_FRAGMENT, ADD);
  const bloom = blur(BLOOM_FRAGMENT, { ...ADD, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  const pass = (material, source, target) => {
    quad.material = material;
    material.uniforms.uTexture.value = source.texture;
    material.uniforms.uTexel.value.set(1 / source.width, 1 / source.height);
    renderer.setRenderTarget(target);
    renderer.render(quadScene, camera);
  };

  /* state */
  let boost = 0, held = false, launchUntil = 0;
  let fov = FOV, fovVelocity = 0;
  let steerX = 0, steerY = 0, pointerX = 0, pointerY = 0;
  let visible = true, paused = false, resized = true;
  let raf = 0, last = 0, lastScroll = scrollY;
  const look = new THREE.Vector3();

  function resize() {
    const w = Math.max(1, box.clientWidth), h = Math.max(1, box.clientHeight);
    renderer.setSize(w, h, false);
    levels.forEach((t, i) => t.setSize(Math.max(1, Math.round(w / 2 ** (i + 1))), Math.max(1, Math.round(h / 2 ** (i + 1)))));
    camera.aspect = w / h;
  }

  function frame(now) {
    raf = 0;
    if (resized) { resized = false; resize(); }
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;

    // Scrolling fast, holding the pointer down and the launch all push the same throttle.
    const scrolled = Math.abs(scrollY - lastScroll) / dt / (innerHeight * 3);
    lastScroll = scrollY;
    const wanted = held || now < launchUntil ? 1 : Math.min(1, scrolled);
    boost += (wanted - boost) * (1 - Math.exp(-dt / (wanted > boost ? 0.28 : 0.85)));
    shared.uTime.value += dt * (1 + (BOOST - 1) * boost);
    shared.uStretch.value = boost * 1.1;
    tail.uniforms.uIntensity.value = head.uniforms.uIntensity.value = 1 + 0.35 * boost;
    dust.uniforms.uIntensity.value = 0.45 * (1 + boost);

    fovVelocity += ((FOV + (BOOST_FOV - FOV) * boost - fov) * 90 - fovVelocity * 13) * dt;
    fov += fovVelocity * dt;
    camera.fov = fov;

    const ease = 1 - Math.exp(-dt / 0.35);
    steerX += (pointerX * 0.35 - steerX) * ease;
    steerY += (pointerY * 0.35 - steerY) * ease;
    camera.position.set(steerX * ROAD_WIDTH * 0.45, 8 - steerY * 2.5, -5);
    const t = shared.uTime.value, { sin, PI } = Math;
    look.set(  // the bend() of the shader at p = 0.025, so the camera looks into the corner
      (sin(0.05 * PI + t) - sin(0.025 * PI + t)) * 35 * CURVATURE + steerX * 2.5,
      (sin(0.075 * PI + t) - sin(0.0375 * PI + t)) * 10 * CURVATURE,
      -5
    );
    camera.lookAt(look.add(camera.position));
    camera.updateProjectionMatrix();

    const pixel = 2 * Math.tan(fov * PI / 360);
    shared.uPixel.value = pixel / renderer.domElement.height;
    renderer.setRenderTarget(null);
    renderer.clear();
    renderer.render(scene, camera);

    shared.uPixel.value = pixel / levels[0].height;
    camera.layers.set(1);
    road.colorWrite = false;
    renderer.setRenderTarget(levels[0]);
    renderer.clear();
    renderer.render(scene, camera);
    road.colorWrite = true;
    camera.layers.set(0);
    for (let i = 1; i < levels.length; i++) pass(down, levels[i - 1], levels[i]);
    for (let i = levels.length - 1; i > 1; i--) pass(up, levels[i], levels[i - 1]);
    pass(bloom, levels[1], null);

    if (!reduce) wake();
  }
  function wake() {
    if (!raf && visible && !paused) raf = requestAnimationFrame(frame);
  }
  const redraw = () => { if (!raf) raf = requestAnimationFrame(frame); };

  new ResizeObserver(() => { resized = true; redraw(); }).observe(box);
  if (reduce) return;                   // reduced motion: one still frame, redrawn only on resize

  new IntersectionObserver(entries => {
    visible = entries[entries.length - 1].isIntersecting;
    if (visible) { last = performance.now(); lastScroll = scrollY; wake(); }
  }).observe(box);

  section.addEventListener('pointerdown', e => {
    if (e.button === 0 && !e.target.closest('a, button, input, textarea, label')) held = true;
  });
  ['pointerup', 'pointercancel', 'blur'].forEach(type => addEventListener(type, () => { held = false; }));
  section.addEventListener('pointermove', e => {
    const r = box.getBoundingClientRect();
    pointerX = (e.clientX - r.left) / r.width * 2 - 1;
    pointerY = (e.clientY - r.top) / r.height * 2 - 1;
  });
  section.addEventListener('pointerleave', () => { pointerX = pointerY = 0; });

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

// Each road is built when its section is about a screen away, so a visitor who never reaches the end never pays for it.
const near = new IntersectionObserver(entries => entries.forEach(entry => {
  if (!entry.isIntersecting) return;
  near.unobserve(entry.target);
  start(entry.target);
}), { rootMargin: '100% 0px' });
document.querySelectorAll('[data-road]').forEach(section => near.observe(section));
