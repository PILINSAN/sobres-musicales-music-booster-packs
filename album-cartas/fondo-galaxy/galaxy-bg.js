const MAX_LAYERS = 4;
const MAX_COLORS = 4;
const INTRO_SECONDS = 1.2;

const VERTEX = `#version 300 es
in vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision lowp float;
precision mediump int;

uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uFocal;
uniform float uGloss;
uniform float uDepth;
uniform float uDensity;
uniform float uSpeed;
uniform vec2 uMouse;
uniform float uStarGlow;
uniform float uFlareGain;
uniform float uSquash;
uniform float uMouseRepulsion;
uniform float uTwinkleIntensity;
uniform float uRotationAngle;
uniform float uRepulsionStrength;
uniform float uMouseActiveFactor;
uniform int uLayers;
uniform vec3 uColors[${MAX_COLORS}];
uniform int uColorCount;
uniform float uWarp;
uniform float uReveal;
uniform vec3 uBackground;
uniform float uOpacity;

out vec4 outColor;

float Hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float tri(float x) {
  return abs(fract(x) * 2.0 - 1.0);
}

float Star(vec2 uv, float flare, vec2 radial) {
  float along = dot(uv, radial);
  float d = sqrt(max(dot(uv, uv) - uSquash * along * along, 0.0001));
  float m = uStarGlow / d;
  if (flare > 0.05 && uFlareGain > 0.01) {
    float rays = smoothstep(0.0, 1.0, 1.0 - abs(uv.x * uv.y * 900.0));
    m += rays * flare * uFlareGain;
  }
  return m * smoothstep(1.2, 0.15, d);
}

vec3 StarLayer(vec2 uv, vec2 radial, vec2 repelAt, float pushCells) {
  vec3 col = vec3(0.0);
  vec2 gv = fract(uv) - 0.5;
  vec2 id = floor(uv);

  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 offset = vec2(float(x), float(y));
      vec2 si = id + offset;
      float seed = Hash21(si);
      float size = fract(seed * 345.32);
      if (size < 0.25) continue;

      float flareSize = smoothstep(0.86, 1.0, size) * tri(uGloss + seed * 6.0);

      int cIdx = int(mod(floor(seed * float(max(uColorCount, 1))), float(max(uColorCount, 1))));
      vec3 base = uColors[cIdx];

      vec2 pad = vec2(
        sin(uTime * uSpeed * 0.35 + seed * 19.0),
        cos(uTime * uSpeed * 0.28 + seed * 27.0)
      ) * 0.18;

      vec2 shift = vec2(0.0);
      if (pushCells > 0.0001) {
        vec2 away = si + 0.5 + pad - repelAt;
        float dist2 = dot(away, away) + 0.05;
        float falloff = exp(-dist2 * 0.22);
        shift = away * (pushCells * falloff * inversesqrt(dist2));
      }

      float star = Star(gv - offset - pad - shift, flareSize, radial);
      float twinkle = 0.75 + 0.25 * sin(uTime * uSpeed * 2.2 + seed * 6.2831);
      twinkle = mix(1.0, twinkle, uTwinkleIntensity);
      col += star * twinkle * size * base;
    }
  }
  return col;
}

void main() {
  vec2 focalPx = uFocal * uResolution;
  vec2 uv = (gl_FragCoord.xy - focalPx) / max(uResolution.y, 1.0);

  vec2 repelAt = (uMouse * uResolution - focalPx) / max(uResolution.y, 1.0);
  float push = (uMouseRepulsion > 0.5) ? (uRepulsionStrength * 0.055 * uMouseActiveFactor) : 0.0;
  if (uMouseRepulsion < 0.5) {
    uv += (uMouse - vec2(0.5)) * 0.09 * uMouseActiveFactor;
  }

  float c = cos(uRotationAngle);
  float s = sin(uRotationAngle);
  mat2 rot = mat2(c, -s, s, c);
  uv = rot * uv;
  repelAt = rot * repelAt;

  vec2 radial = length(uv) > 0.0001 ? normalize(uv) : vec2(1.0, 0.0);

  vec3 col = vec3(0.0);
  float layers = float(uLayers);
  for (int k = 0; k < ${MAX_LAYERS}; k++) {
    if (k >= uLayers) break;
    float i = float(k) / layers;
    float depth = fract(i + uDepth);
    float scale = mix(16.0 * uDensity, 1.1 * uDensity, depth);
    float fade = depth * smoothstep(1.0, 0.88, depth);
    vec2 offset = vec2(i * 453.32, i * 197.13);
    col += StarLayer(uv * scale + offset, radial, repelAt * scale + offset, push * scale) * fade;
  }

  col *= uReveal;
  outColor = vec4(mix(uBackground, col, uOpacity), 1.0);
}`;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function buildProgram(gl) {
  const program = gl.createProgram();
  const vertex = gl.createShader(gl.VERTEX_SHADER);
  const fragment = gl.createShader(gl.FRAGMENT_SHADER);
  if (!program || !vertex || !fragment) return null;

  gl.shaderSource(vertex, VERTEX);
  gl.shaderSource(fragment, FRAGMENT);
  gl.compileShader(vertex);
  gl.compileShader(fragment);
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.bindAttribLocation(program, 0, 'aPosition');
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }

  const uniforms = {};
  const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < count; i++) {
    const info = gl.getActiveUniform(program, i);
    if (info) {
      uniforms[info.name.replace('[0]', '')] = gl.getUniformLocation(program, info.name);
    }
  }
  return { program, uniforms };
}

export function mountGalaxyBackground(container, {
  focal = [0.5, 0.5],
  starSpeed = 0.45,
  density = 0.9,
  disableAnimation = false,
  speed = 1.0,
  mouseInteraction = true,
  glowIntensity = 0.35,
  mouseRepulsion = true,
  repulsionStrength = 1.8,
  twinkleIntensity = 0.3,
  rotationSpeed = 0.08,
  starColors = ['#fde047', '#7dd3fc', '#f9a8d4', '#86efac'],
  starSize = 1,
  flareIntensity = 0.85,
  layers = 2,
  direction = 'forward',
  clickWarp = true,
  intro = true,
  backgroundColor = '#000000',
  opacity = 1,
  dpr = 1
} = {}) {
  if (!container) return () => {};

  container.classList.add('galaxy-container');
  const canvas = document.createElement('canvas');
  canvas.className = 'galaxy-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  container.innerHTML = '';
  container.appendChild(canvas);

  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    preserveDrawingBuffer: false,
    powerPreference: 'low-power'
  });
  if (!gl) return () => {};

  const progData = buildProgram(gl);
  if (!progData) return () => {};

  const palette = Array.isArray(starColors) && starColors.length > 0
    ? starColors.filter(Boolean).slice(0, MAX_COLORS)
    : ['#fde047', '#7dd3fc', '#f9a8d4', '#86efac'];

  const s = {
    focal: Array.isArray(focal) ? focal : [0.5, 0.5],
    starSpeed,
    density: Math.max(0.05, density),
    disableAnimation,
    speed,
    mouseInteraction,
    glowIntensity: Math.max(0, glowIntensity),
    mouseRepulsion,
    repulsionStrength,
    twinkleIntensity: clamp(twinkleIntensity, 0, 1),
    rotationSpeed,
    palette,
    starSize: Math.max(0, starSize),
    flareIntensity: Math.max(0, flareIntensity),
    layers: clamp(Math.round(layers), 1, MAX_LAYERS),
    reverse: direction === 'backward',
    clickWarp,
    intro,
    backgroundColor,
    opacity: clamp(opacity, 0, 1),
    dpr: Math.min(dpr || 1, 1)
  };

  const buffer = gl.createBuffer();
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const parse = (value, fallback) => {
    if (!value || !probe) return fallback;
    probe.clearRect(0, 0, 1, 1);
    probe.fillStyle = '#000000';
    probe.fillStyle = String(value);
    probe.fillRect(0, 0, 1, 1);
    const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
    return [r / 255, g / 255, b / 255];
  };

  const colors = new Float32Array(MAX_COLORS * 3);
  s.palette.forEach((value, idx) => colors.set(parse(value, [0.98, 0.8, 0.08]), idx * 3));
  const bgRgb = parse(s.backgroundColor, [0, 0, 0]);

  const pointer = { x: 0.5, y: 0.5, inside: false, lastTouchTime: 0 };
  const state = {
    time: 0,
    gloss: 0,
    depth: 0,
    angle: 0,
    mx: 0.5,
    my: 0.5,
    active: 0,
    boost: 0,
    reveal: s.intro && !reduce ? 0 : 1
  };

  let raf = 0;
  let last = 0;
  let alive = true;

  const render = () => {
    if (!alive) return;
    const u = progData.uniforms;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(progData.program);
    gl.bindVertexArray(vao);

    gl.uniform1f(u.uTime, state.time);
    gl.uniform2f(u.uResolution, canvas.width, canvas.height);
    gl.uniform2f(u.uFocal, s.focal[0], s.focal[1]);
    gl.uniform1f(u.uGloss, state.gloss);
    gl.uniform1f(u.uDepth, state.depth);
    gl.uniform1f(u.uDensity, s.density);
    gl.uniform1f(u.uSpeed, s.speed);
    gl.uniform2f(u.uMouse, state.mx, state.my);

    const stretch = 1 + state.boost * 4;
    gl.uniform1f(u.uStarGlow, (0.045 * s.glowIntensity * s.starSize) / Math.pow(stretch, 0.55));
    gl.uniform1f(u.uFlareGain, s.glowIntensity * s.flareIntensity);
    gl.uniform1f(u.uSquash, 1 - 1 / (stretch * stretch));
    gl.uniform1f(u.uMouseRepulsion, s.mouseRepulsion ? 1 : 0);
    gl.uniform1f(u.uTwinkleIntensity, s.twinkleIntensity);
    gl.uniform1f(u.uRotationAngle, state.angle);
    gl.uniform1f(u.uRepulsionStrength, s.repulsionStrength);
    gl.uniform1f(u.uMouseActiveFactor, state.active);
    gl.uniform1i(u.uLayers, s.layers);
    gl.uniform3fv(u.uColors, colors);
    gl.uniform1i(u.uColorCount, s.palette.length);
    gl.uniform1f(u.uWarp, state.boost);

    const fade = Math.min(1, state.reveal / 0.35);
    gl.uniform1f(u.uReveal, fade * fade * (3 - 2 * fade));
    gl.uniform3fv(u.uBackground, bgRgb);
    gl.uniform1f(u.uOpacity, s.opacity);

    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const frame = (now) => {
    raf = 0;
    if (!alive || document.hidden) return;
    const dt = last ? clamp((now - last) / 1000, 0.001, 0.05) : 1 / 60;
    last = now;
    const motion = s.disableAnimation || reduce ? 0 : 1;

    if (s.intro && !reduce && state.reveal < 1) {
      state.reveal = Math.min(1, state.reveal + dt / INTRO_SECONDS);
      state.boost = Math.max(state.boost, Math.pow(1 - state.reveal, 2) * 0.9);
    } else {
      state.reveal = 1;
    }

    const flight = (s.starSpeed / 10) * (s.reverse ? -1 : 1);
    state.time += dt * motion;
    state.gloss += dt * flight * motion;
    state.depth += dt * flight * s.speed * motion * (1 + state.boost * 10);
    state.angle += dt * s.rotationSpeed * motion;
    state.boost *= Math.exp(-dt * 1.8);
    if (state.boost < 0.001) state.boost = 0;

    const touchRecent = performance.now() - pointer.lastTouchTime < 1400;
    const engaged = s.mouseInteraction && !reduce && (pointer.inside || touchRecent);

    const follow = 1 - Math.exp(-dt / 0.2);
    if (engaged) {
      state.mx += (pointer.x - state.mx) * follow;
      state.my += (pointer.y - state.my) * follow;
    }
    const target = engaged ? 1 : 0;
    state.active += (target - state.active) * follow;
    if (Math.abs(target - state.active) < 0.001) state.active = target;

    render();
    raf = requestAnimationFrame(frame);
  };

  const resize = () => {
    if (!alive) return;
    const width = Math.max(1, container.clientWidth || window.innerWidth);
    const height = Math.max(1, container.clientHeight || window.innerHeight);
    canvas.width = Math.max(1, Math.round(width * s.dpr));
    canvas.height = Math.max(1, Math.round(height * s.dpr));
    render();
  };

  const updateCoords = (clientX, clientY, isTouch = false) => {
    const rect = container.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const inside = x >= 0 && y >= 0 && x <= rect.width && y <= rect.height;
    pointer.inside = inside;
    if (inside || isTouch) {
      pointer.x = clamp(x / Math.max(1, rect.width), 0, 1);
      pointer.y = clamp(1 - y / Math.max(1, rect.height), 0, 1);
      if (isTouch) pointer.lastTouchTime = performance.now();
    }
  };

  const onPointerMove = (event) => {
    const isTouch = event.pointerType === 'touch';
    updateCoords(event.clientX, event.clientY, isTouch);
  };

  const onPointerDown = (event) => {
    const isTouch = event.pointerType === 'touch';
    updateCoords(event.clientX, event.clientY, isTouch);
    if ((!pointer.inside && !isTouch) || !s.clickWarp || reduce) return;
    state.boost = Math.min(1.3, state.boost + 0.75);
  };

  const onTouchMove = (event) => {
    const touch = event.touches?.[0];
    if (!touch) return;
    updateCoords(touch.clientX, touch.clientY, true);
  };

  const onTouchStart = (event) => {
    const touch = event.touches?.[0];
    if (!touch) return;
    updateCoords(touch.clientX, touch.clientY, true);
    if (s.clickWarp && !reduce) {
      state.boost = Math.min(1.3, state.boost + 0.65);
    }
  };

  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerdown', onPointerDown, { passive: true });
  window.addEventListener('touchmove', onTouchMove, { passive: true });
  window.addEventListener('touchstart', onTouchStart, { passive: true });

  resize();
  raf = requestAnimationFrame(frame);

  return () => {
    alive = false;
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', resize);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('touchmove', onTouchMove);
    window.removeEventListener('touchstart', onTouchStart);
    gl.deleteBuffer(buffer);
    gl.deleteVertexArray(vao);
    gl.deleteProgram(progData.program);
  };
}