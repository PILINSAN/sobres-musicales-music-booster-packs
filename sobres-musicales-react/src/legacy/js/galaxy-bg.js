const MAX_LAYERS = 8;
const MAX_COLORS = 4;

const VERTEX = `#version 300 es
in vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
uniform float uTime;
uniform vec2 uResolution;
uniform float uInvResY;
uniform vec2 uFocal;
uniform vec2 uRotation;
uniform float uGloss;
uniform float uDepth;
uniform float uDensity;
uniform float uHueShift;
uniform float uSpeed;
uniform vec2 uMouse;
uniform float uStarGlow;
uniform float uFlareGain;
uniform float uSquash;
uniform float uSaturation;
uniform float uMouseRepulsion;
uniform float uTwinkleIntensity;
uniform float uRotationAngle;
uniform float uRepulsionStrength;
uniform float uMouseActiveFactor;
uniform float uAutoCenterRepulsion;
uniform int uLayers;
uniform float uInvLayers;
uniform vec3 uColors[${MAX_COLORS}];
uniform int uColorCount;
uniform float uWarp;
uniform float uReveal;
uniform float uMode;
uniform vec3 uBackground;
uniform float uOpacity;
out vec4 outColor;

#define STAR_COLOR_CUTOFF 0.2
#define MAT45 mat2(0.7071, -0.7071, 0.7071, 0.7071)
#define PERIOD 3.0

float Hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float tri(float x) {
  return abs(fract(x) * 2.0 - 1.0);
}

float tris(float x) {
  float t = fract(x);
  return 1.0 - smoothstep(0.0, 1.0, abs(2.0 * t - 1.0));
}

float trisn(float x) {
  float t = fract(x);
  return 2.0 * (1.0 - smoothstep(0.0, 1.0, abs(2.0 * t - 1.0))) - 1.0;
}

vec3 hsv2rgb(vec3 c) {
  vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
  vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
  return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
}

float Star(vec2 uv, float flare, vec2 radial, float invReach) {
#ifdef WARP
  float along = dot(uv, radial);
  float d = sqrt(max(dot(uv, uv) - uSquash * along * along, 0.000001));
#else
  float d = max(length(uv), 0.000001);
#endif
  float m = uStarGlow / d;
  if (flare > 0.001) {
    float rays = smoothstep(0.0, 1.0, 1.0 - abs(uv.x * uv.y * 1000.0));
    m += rays * flare * uFlareGain;
    vec2 uv45 = uv * MAT45;
    rays = smoothstep(0.0, 1.0, 1.0 - abs(uv45.x * uv45.y * 1000.0));
    m += rays * 0.3 * flare * uFlareGain;
  }
  m *= smoothstep(1.0, 0.2, d * invReach);
#ifdef WARP
  m *= mix(1.0, smoothstep(1.0, 0.55, length(uv) * invReach), min(uWarp * 4.0, 1.0));
#endif
  return m;
}

vec3 StarLayer(vec2 uv, vec2 radial, vec2 repelAt, float pushCells, float spread) {
  vec3 col = vec3(0.0);
  vec2 gv = fract(uv) - 0.5;
  vec2 id = floor(uv);
  float tScaled = uTime * uSpeed;
  float t1 = tScaled * 0.1;
  float t2 = tScaled * 0.03333334;
  float maxColorIdx = float(max(uColorCount - 1, 0));

  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 offset = vec2(float(x), float(y));
      vec2 si = id + offset;
      float seed = Hash21(si);
      float size = fract(seed * 345.32);
      if (size < 0.01) continue;

      float glossLocal = tri(uGloss / (PERIOD * seed + 1.0));
      float flareSize = smoothstep(0.9, 1.0, size) * glossLocal;

#ifdef PALETTE
      float pick = Hash21(si + 7.0) * float(uColorCount);
      vec3 base = uColors[int(min(floor(pick), maxColorIdx))];
#else
      float red = smoothstep(STAR_COLOR_CUTOFF, 1.0, Hash21(si + 1.0)) + STAR_COLOR_CUTOFF;
      float blu = smoothstep(STAR_COLOR_CUTOFF, 1.0, Hash21(si + 3.0)) + STAR_COLOR_CUTOFF;
      float grn = min(red, blu) * seed;
      vec3 base = vec3(red, grn, blu);
      float hue = atan(base.g - base.r, base.b - base.r) / (2.0 * 3.14159) + 0.5;
      hue = fract(hue + uHueShift / 360.0);
      float sat = length(base - vec3(dot(base, vec3(0.299, 0.587, 0.114)))) * uSaturation;
      float val = max(max(base.r, base.g), base.b);
      base = hsv2rgb(vec3(hue, sat, val));
#endif

      vec2 pad = vec2(tris(seed * 34.0 + t1), tris(seed * 38.0 + t2)) - 0.5;
      vec2 shift = vec2(0.0);
      float invReach = 1.0;
#ifdef REPEL
      vec2 away = si + 0.5 + pad - repelAt;
      float dist = length(away);
      float q = dist * spread;
      float cells = pushCells * exp(-q * q);
      float moved = cells * inversesqrt(1.0 + cells * cells * 2.78);
      shift = away * (moved / max(dist, 0.0001));
      invReach = 1.0 / (1.0 - moved);
#endif
      float star = Star(gv - offset - pad - shift, flareSize, radial, invReach);
      if (star <= 0.0001) continue;

      float twinkle = trisn(tScaled + seed * 6.2831) * 0.5 + 1.0;
      twinkle = mix(1.0, twinkle, uTwinkleIntensity);
      col += star * twinkle * size * base;
    }
  }
  return col;
}

void main() {
  vec2 focalPx = uFocal * uResolution;
  vec2 uv = (gl_FragCoord.xy - focalPx) * uInvResY;
  vec2 mouseNorm = uMouse - vec2(0.5);

  vec2 repelAt = vec2(0.0);
  float strength = 0.0;
  float push = 0.0;
  if (uAutoCenterRepulsion > 0.0) {
    strength = uAutoCenterRepulsion;
    push = strength * 0.05;
  } else if (uMouseRepulsion > 0.5) {
    repelAt = (uMouse * uResolution - focalPx) * uInvResY;
    strength = max(uRepulsionStrength, 0.0);
    push = strength * 0.05 * uMouseActiveFactor;
  } else {
    uv += mouseNorm * 0.1 * uMouseActiveFactor;
  }
  float radius = 0.16 + 0.04 * strength;
  float invRadius = 1.0 / radius;

  vec2 radial = length(uv) > 0.0001 ? normalize(uv) : vec2(1.0, 0.0);
  float c = cos(uRotationAngle);
  float s = sin(uRotationAngle);
  mat2 rotAngle = mat2(c, -s, s, c);
  mat2 rotBase = mat2(uRotation.x, -uRotation.y, uRotation.y, uRotation.x);
  mat2 rotAll = rotBase * rotAngle;

  uv = rotAll * uv;
  radial = rotAll * radial;
  repelAt = rotAll * repelAt;

  vec3 col = vec3(0.0);
  float scaledDensity = uDensity;
  for (int k = 0; k < ${MAX_LAYERS}; k++) {
    if (k >= uLayers) break;
    float i = float(k) * uInvLayers;
    float depth = fract(i + uDepth);
    float scale = mix(20.0, 0.5, depth) * scaledDensity;
    float fade = depth * smoothstep(1.0, 0.9, depth);
    vec2 offset = vec2(i * 453.32);
    col += StarLayer(uv * scale + offset, radial, repelAt * scale + offset, push * scale, invRadius / scale) * fade;
  }
  col *= uReveal;

  if (uMode > 1.5) {
    vec3 lit = col * smoothstep(0.0, 0.3, length(col));
    float energy = max(max(lit.r, lit.g), lit.b);
    vec3 tint = lit / max(energy, 0.0001);
    vec3 ink = tint * (0.16 / max(dot(tint, vec3(0.2126, 0.7152, 0.0722)), 0.16));
    float coverage = pow(min(energy * 1.3, 1.0), 1.3) * 0.92 * uOpacity;
    outColor = uMode > 2.5 ? vec4(ink * coverage, coverage) : vec4(mix(uBackground, ink, coverage), 1.0);
  } else if (uMode > 0.5) {
    float alpha = min(smoothstep(0.0, 0.3, length(col)), 1.0) * uOpacity;
    outColor = vec4(col * alpha, alpha);
  } else {
    outColor = vec4(mix(uBackground, col, uOpacity), 1.0);
  }
}`;

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

function createProgram(gl, defines) {
  const program = gl.createProgram();
  const vs = gl.createShader(gl.VERTEX_SHADER);
  const fs = gl.createShader(gl.FRAGMENT_SHADER);
  if (!program || !vs || !fs) return null;
  gl.shaderSource(vs, VERTEX);
  gl.shaderSource(fs, FRAGMENT.replace('\n', `\n${defines}`));
  gl.compileShader(vs);
  gl.compileShader(fs);
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.bindAttribLocation(program, 0, 'aPosition');
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  const uniforms = {};
  const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < count; i++) {
    const info = gl.getActiveUniform(program, i);
    if (info) uniforms[info.name.replace('[0]', '')] = gl.getUniformLocation(program, info.name);
  }
  return { program, uniforms };
}

export function mountGalaxyBackground(container, opts = {}) {
  if (!container) return () => {};
  const canvas = document.createElement('canvas');
  canvas.className = 'galaxy-canvas';
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;';
  container.innerHTML = '';
  container.appendChild(canvas);

  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
  });
  if (!gl) return () => canvas.remove();

  const palette = Array.isArray(opts.starColors) ? opts.starColors.filter(Boolean).slice(0, MAX_COLORS) : [];
  const hasPalette = palette.length > 0;
  const defines = `${hasPalette ? '#define PALETTE\n' : ''}${opts.mouseRepulsion ? '#define REPEL\n' : ''}${opts.clickWarp ? '#define WARP\n' : ''}`;
  const prog = createProgram(gl, defines);
  if (!prog) return () => canvas.remove();

  const buf = gl.createBuffer();
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const parseColor = (hex) => {
    if (!probe || !hex) return [1, 1, 1];
    probe.clearRect(0, 0, 1, 1);
    probe.fillStyle = hex;
    probe.fillRect(0, 0, 1, 1);
    const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
    return [r / 255, g / 255, b / 255];
  };
  const colorsArray = new Float32Array(MAX_COLORS * 3);
  palette.forEach((c, idx) => colorsArray.set(parseColor(c), idx * 3));

  const layers = clamp(Math.round(opts.layers ?? 3), 1, MAX_LAYERS);
  const baseGlow = 0.05 * (opts.glowIntensity ?? 0.3) * (opts.starSize ?? 1);
  const flareGain = (opts.glowIntensity ?? 0.3) * (opts.flareIntensity ?? 1.15);

  const u = prog.uniforms;
  gl.useProgram(prog.program);
  gl.uniform2f(u.uFocal, 0.5, 0.5);
  gl.uniform2f(u.uRotation, 1.0, 0.0);
  gl.uniform1f(u.uDensity, opts.density ?? 1);
  gl.uniform1f(u.uHueShift, opts.hueShift ?? 140);
  gl.uniform1f(u.uSpeed, opts.speed ?? 1);
  gl.uniform1f(u.uSaturation, opts.saturation ?? 0.9);
  gl.uniform1f(u.uMouseRepulsion, opts.mouseRepulsion ? 1 : 0);
  gl.uniform1f(u.uTwinkleIntensity, opts.twinkleIntensity ?? 0.35);
  gl.uniform1f(u.uRepulsionStrength, opts.repulsionStrength ?? 2);
  gl.uniform1f(u.uAutoCenterRepulsion, 0);
  gl.uniform1i(u.uLayers, layers);
  gl.uniform1f(u.uInvLayers, 1 / layers);
  gl.uniform3fv(u.uColors, colorsArray);
  gl.uniform1i(u.uColorCount, palette.length);
  gl.uniform1f(u.uReveal, 1);
  gl.uniform1f(u.uMode, 1);
  gl.uniform3f(u.uBackground, 0, 0, 0);
  gl.uniform1f(u.uOpacity, opts.opacity ?? 1);

  const state = { time: 0, gloss: 0, depth: 0, angle: 0, mx: 0.5, my: 0.5, active: 0, boost: 0 };
  const pointer = { x: 0.5, y: 0.5, inside: false };
  let rect = { left: 0, top: 0, right: 1, bottom: 1, width: 1, height: 1 };
  let raf = 0;
  let last = 0;
  let lost = false;

  const updateRect = () => {
    const r = container.getBoundingClientRect();
    rect = {
      left: r.left,
      top: r.top,
      right: r.right,
      bottom: r.bottom,
      width: Math.max(1, r.width),
      height: Math.max(1, r.height),
    };
  };

  const onLost = (e) => {
    e.preventDefault();
    lost = true;
    cancelAnimationFrame(raf);
    raf = 0;
  };
  const onRestored = () => {
    lost = false;
    last = 0;
    resize();
    if (!raf && !document.hidden) raf = requestAnimationFrame(frame);
  };
  canvas.addEventListener('webglcontextlost', onLost, false);
  canvas.addEventListener('webglcontextrestored', onRestored, false);

  const resize = () => {
    updateRect();
    const w = Math.max(1, container.clientWidth || window.innerWidth);
    const h = Math.max(1, container.clientHeight || window.innerHeight);
    const dpr = Math.min(opts.dpr || window.devicePixelRatio || 1, 1.35);
    const nw = Math.round(w * dpr);
    const nh = Math.round(h * dpr);
    if (canvas.width !== nw || canvas.height !== nh) {
      canvas.width = nw;
      canvas.height = nh;
    }
  };

  const render = () => {
    if (lost) return;
    const w = canvas.width;
    const h = canvas.height;
    gl.viewport(0, 0, w, h);
    gl.useProgram(prog.program);
    gl.bindVertexArray(vao);
    gl.uniform1f(u.uTime, state.time);
    gl.uniform2f(u.uResolution, w, h);
    gl.uniform1f(u.uInvResY, 1 / Math.max(1, h));
    gl.uniform1f(u.uGloss, state.gloss);
    gl.uniform1f(u.uDepth, state.depth);
    gl.uniform2f(u.uMouse, state.mx, state.my);
    const stretch = 1 + state.boost * 5;
    gl.uniform1f(u.uStarGlow, baseGlow / Math.pow(stretch, 0.6));
    gl.uniform1f(u.uFlareGain, flareGain);
    gl.uniform1f(u.uSquash, 1 - 1 / (stretch * stretch));
    gl.uniform1f(u.uRotationAngle, state.angle);
    gl.uniform1f(u.uMouseActiveFactor, state.active);
    gl.uniform1f(u.uWarp, state.boost);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const frame = (now) => {
    raf = 0;
    if (lost || document.hidden) return;
    const dt = last ? clamp((now - last) / 1000, 0.0005, 0.05) : 1 / 60;
    last = now;
    const flight = ((opts.starSpeed ?? 0.5) / 10) * (opts.direction === 'backward' ? -1 : 1);
    state.time += dt;
    state.gloss += dt * flight;
    state.depth += dt * flight * (opts.speed ?? 1) * (1 + state.boost * 14);
    state.angle += dt * (opts.rotationSpeed ?? 0.1);
    state.boost *= Math.exp(-dt * 1.3);
    if (state.boost < 0.001) state.boost = 0;

    const follow = 1 - Math.exp(-dt / 0.325);
    if (opts.mouseInteraction && pointer.inside) {
      state.mx += (pointer.x - state.mx) * follow;
      state.my += (pointer.y - state.my) * follow;
    }
    const target = opts.mouseInteraction && pointer.inside ? 1 : 0;
    state.active += (target - state.active) * follow;

    render();
    raf = requestAnimationFrame(frame);
  };

  const onVisibility = () => {
    if (!document.hidden && !lost && !raf) {
      last = 0;
      raf = requestAnimationFrame(frame);
    }
  };

  const onMove = (e) => {
    pointer.inside =
      e.clientX >= rect.left &&
      e.clientX <= rect.right &&
      e.clientY >= rect.top &&
      e.clientY <= rect.bottom;
    pointer.x = (e.clientX - rect.left) / rect.width;
    pointer.y = 1 - (e.clientY - rect.top) / rect.height;
  };
  const onDown = (e) => {
    if (!opts.clickWarp) return;
    if (
      e.clientX >= rect.left &&
      e.clientX <= rect.right &&
      e.clientY >= rect.top &&
      e.clientY <= rect.bottom
    ) {
      state.boost = Math.min(1.6, state.boost + 1);
    }
  };

  const ro = new ResizeObserver(resize);
  ro.observe(container);
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('scroll', updateRect, { passive: true });
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerdown', onDown, { passive: true });
  resize();
  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('scroll', updateRect);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerdown', onDown);
    canvas.removeEventListener('webglcontextlost', onLost);
    canvas.removeEventListener('webglcontextrestored', onRestored);
    gl.deleteProgram(prog.program);
    gl.deleteBuffer(buf);
    gl.deleteVertexArray(vao);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    canvas.remove();
  };
}