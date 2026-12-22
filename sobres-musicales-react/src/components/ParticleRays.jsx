'use client';

import { useEffect, useRef, useState } from 'react';
import './ParticleRays.css';

const field = `#version 300 es
precision highp float;
uniform vec2 resolution;
uniform vec2 source;
uniform vec2 scale;
uniform mat2 rotation;
uniform float time;
uniform float reveal;
uniform float rays;
uniform float intensity;
uniform vec3 tint;
uniform bool light;

float bell(float x) { return exp(-x*x); }
float hash(float n) {
  vec3 v = fract(vec3(n) * vec3(.1031, .11369, .13787));
  v += dot(v, v.yzx + 19.19);
  return fract((v.x + v.y) * v.z);
}

float aperture(vec2 p) {
  float x = p.x * rays / (.52 * max(.45, 1. + 2.15 * p.y));
  x += .19 * sin(1.72 * x + 3.8) + .08 * sin(3.1 * x + .24 * time) - .16;
  float slit = floor(x + .5);
  float seed = hash(slit + 24.);
  float shift = .09 * sin(slit * 4.1 + time * .24) + .065 * sin(time * .51 + seed * 31.);
  float d = x - slit - shift;
  float shaft = bell(d / (.14 + .2 * seed)) + .29 * bell((d - .14) * 7.);
  float flutter = .7 + .30 * sin(time * .46 + seed * 47.);
  float edge = 1. - smoothstep(.3, .50, abs(x) / rays);
  float fringes = 1. - smoothstep(.31, .49, abs(x - slit));
  return shaft * flutter * (.58 + seed) * edge * fringes;
}

float illumination(vec2 p, float shafts) {
  float y = max(p.y, 0.);
  float a = bell(p.x / (.127 + .035 * y));
  float b = bell(p.x / (.249 + .105 * y));
  float c = bell(p.x / (.65 + .06 * y));
  float column = .71 * a * bell(y * 3.88) + .30 * b * bell(y * 1.83) + .088 * c * bell(y * 1.79);
  float plume = .24 * bell(p.x / (.056 + .108 * y)) * bell((y - .36) * 3.47);
  plume += .066 * bell(p.x / .19) * bell((y - .69) * 6.2);
  plume += .043 * bell(p.x / .08) * bell((y - .46) * 12.);
  float fan = bell(p.x / (.208 + .34 * y));
  float contrast = .33 - .17 * bell(p.x / (.060 + .14 * y));
  float streaks = (shafts - .19) * contrast * bell(y * 4.65) * fan;
  return max(0., column + plume + streaks) * smoothstep(-.2, .0, p.y) * (1. - smoothstep(.88, 1.15, y));
}

float opening(float y) {
  float delay = max(y, 0.) * .395;
  float elapsed = reveal * 1.6;
  float front = smoothstep(-.065, .57, elapsed - delay);
  float ignition = .21 * bell((elapsed - .12) / .12) * bell(y / .067);
  return mix(front + ignition, 1., smoothstep(.4, .625, elapsed)) * smoothstep(0., .075, reveal);
}
`;

const screenVertex = `#version 300 es
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.);
  gl_Position = vec4(p, 0., 1.);
}`;

const beamFragment =
  field +
  `
out vec4 fragColor;
void main() {
  vec2 point = vec2(gl_FragCoord.x, resolution.y - gl_FragCoord.y) / resolution.y;
  vec2 p = ((point - source) * rotation) / scale;
  float beam = illumination(p, aperture(p));
  float energy = beam * opening(p.y) * intensity;
  float grain = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715)))) - .5;
  float y = max(0., p.y);
  float hot = bell(p.x / (.079 + .08 * y)) * (.147 + .30 * smoothstep(.79, 1.58, energy));
  float scatter = .056 * smoothstep(.025, .48, y) * bell(p.x / (.18 + .09 * y));
  vec3 chroma = tint * mix(tint, vec3(1.), .40 + .5 * smoothstep(.0, .75, energy));
  vec3 rgb = energy * mix(chroma, vec3(1.), .78 * hot + scatter);
  rgb = max(vec3(0.), rgb + grain * min(energy, .004));
  float alpha = max(max(rgb.r, rgb.g), rgb.b);
  if (light) {
    alpha = min(.88, energy * .72);
    rgb = mix(tint, vec3(1., 0.98, 0.85), hot * .68) * alpha;
  }
  fragColor = vec4(rgb, alpha);
}`;

const dustVertex =
  field +
  `
uniform vec3 dustColor;
uniform float size;
out vec2 uv;
out vec4 ink;
out float focus;

void main() {
  float id = float(gl_InstanceID) + 1.;
  float phase = hash(id + 50231.) * 6.2831853;
  float depth = hash(id + 981.) * 2. - 1.;
  float z = depth * depth;
  float y = fract(hash(id * 1.21) + time * (.0022 + .0014 * depth)) * 1.24 - .12;
  float radius = sqrt(-2. * log(max(.00001, hash(id + 7777.))));
  float x = radius * cos(phase) * (.22 + .02 * y + .16 * z);
  x *= 1. - .30 * bell((y - .40) * 4.) * (1. - z);
  vec2 p = vec2(x, y);
  p.x += .018 * sin(16. * y + 6. * depth + .4 * time) * cos(39. * x + depth);
  p.y += .011 * cos(24. * x + .31 * time) * sin(43. * y + 7. * depth);
  vec2 drift = vec2(sin(time * .39 + y * 18. + phase), cos(time * .26 + x * 25. + phase));
  p += (.01 + .018 * z) * drift;
  vec2 point = source + rotation * (p * scale);
  float seed = hash(id + 2488.);
  float twinkle = .5 + .5 * sin(time * (1.2 + 2.1 * seed) + phase * 7.);

  vec2 trail = vec2(.00048, .00041) * vec2(drift.x, sin(phase * 11.));
  float shafts = aperture(p);
  float beam = illumination(p, shafts);
  float lit = (.34 + .66 * bell(p.x / (.22 + .30 * max(0., p.y)))) * (1. - smoothstep(.58, 1.05, p.y));
  float power = (.18 + 1.05 * beam + .64 * lit + shafts * .55) * smoothstep(-.095, .03, p.y)
              * (1. - smoothstep(.82, 1.06, p.y)) * bell((p.y - .38) * 1.55);
  power *= smoothstep(.0, .13, reveal * 1.6 - .43 * max(p.y, 0.) - .15 * seed);
  power *= (.12 + .42 * seed * seed + .52 * pow(seed, 14.)) * (.54 + .46 * twinkle);
  power *= intensity;

  float blur = pow(z, 5.);
  float sharp = .0005 + .00085 * hash(id + 521.) + .00012 * seed;
  float width = size * (sharp + .0062 * blur);
  float sigma = max(.65 / resolution.y, width);
  float streak = length(trail);
  float major = sigma + streak;
  focus = 1. - blur;
  power *= (.88 / (1. + 6. * blur)) * min(1., width / sigma) * pow(sigma / major, .91);
  vec3 color = mix(tint, dustColor, .60 + .40 * seed);
  color = mix(color, vec3(1., 0.98, 0.85), .45 * bell(p.x / .09) * smoothstep(.08, .35, p.y));
  if (light) {
    color = mix(dustColor, vec3(1., 0.96, 0.78), min(1., smoothstep(.24, .63, beam)));
    power *= 1.32;
  }
  ink = vec4(color, power);

  vec2 along = streak > .0000001 ? trail / streak : vec2(1., 0.);
  vec2 across = vec2(-along.y, along.x);
  float extent = min(5., 3.4 + 6. * power);
  uv = (vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.) * extent;
  point += along * (uv.x * major) + across * (uv.y * sigma);
  gl_Position = vec4(point * vec2(2. * resolution.y / resolution.x, -2.) + vec2(-1., 1.), 0., 1.);
}`;

const dustFragment = `#version 300 es
precision highp float;
in vec2 uv;
in vec4 ink;
in float focus;
uniform bool light;
out vec4 fragColor;
void main() {
  float d = dot(uv, uv);
  float soft = .54 * (1. - smoothstep(.36, 1.7, d));
  float spot = mix(soft, exp(-.72 * d), focus);
  float energy = ink.a * (spot + .155 * exp(-.14 * d));
  vec3 color = light ? ink.rgb : mix(ink.rgb * ink.rgb, ink.rgb, spot);
  fragColor = vec4(color * min(1., energy), min(1., energy));
}`;

function createProgram(gl, vertex, fragment) {
  const program = gl.createProgram();
  if (!program) return null;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const shader = gl.createShader(type);
    if (!shader) {
      gl.deleteProgram(program);
      return null;
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  const u = {};
  const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < count; i++) {
    const name = gl.getActiveUniform(program, i).name;
    u[name.replace('[0]', '')] = gl.getUniformLocation(program, name);
  }
  return { program, u };
}

function rgb(hex) {
  const raw = hex.replace(/^#/, '');
  const value = parseInt(raw.length === 3 ? raw.replace(/./g, '$&$&') : raw, 16);
  return [((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}

export default function ParticleRays({
  color = '#f59e0b',
  particleColor = '#fde047',
  intensity = 0.95,
  spread = 1.25,
  length = 1.2,
  originX = 0.5,
  angle = 0,
  rayCount = 10,
  particleCount = 5000,
  particleSize = 1.15,
  speed = 0.85,
  intro = true,
  introDuration = 1.1,
  lightMode = true,
  className = '',
  style,
}) {
  const canvasRef = useRef(null);
  const wakeRef = useRef(null);
  const [generation, setGeneration] = useState(0);

  const settings = {
    color: rgb(color),
    particleColor: rgb(particleColor),
    intensity,
    spread,
    length,
    originX,
    angle: (angle * Math.PI) / 180,
    rayCount,
    particleCount,
    particleSize,
    speed,
    intro,
    introDuration,
    lightMode,
  };
  const current = useRef(settings);

  useEffect(() => {
    current.current = settings;
    wakeRef.current?.();
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas?.getContext('webgl2', {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'low-power',
    });
    if (!gl || !canvas) return;

    const beam = createProgram(gl, screenVertex, beamFragment);
    const dust = createProgram(gl, dustVertex, dustFragment);
    if (!beam || !dust) {
      if (beam) gl.deleteProgram(beam.program);
      if (dust) gl.deleteProgram(dust.program);
      return;
    }

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const rotation = new Float32Array(4);
    let visible = true;
    let contextLost = false;
    let resizePending = true;
    let raf = 0;
    let last = 0;
    let time = 0;
    let reveal = current.current.intro && !motion.matches ? 0 : 1;

    const frame = (now) => {
      raf = 0;
      if (!visible || document.hidden || contextLost) return;
      if (resizePending) {
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        if (!w || !h) return;
        const ratio = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(1800000 / (w * h)));
        canvas.width = Math.max(1, Math.round(w * ratio));
        canvas.height = Math.max(1, Math.round(h * ratio));
        gl.viewport(0, 0, canvas.width, canvas.height);
        resizePending = false;
      }

      const s = current.current;
      const aspect = canvas.width / canvas.height;
      const width = Math.max(0.01, s.spread) * Math.min(1.1, Math.max(0.55, aspect));
      const height = Math.max(0.01, s.length);
      const sn = Math.sin(s.angle);
      const cs = Math.cos(s.angle);
      rotation[0] = rotation[3] = cs;
      rotation[1] = -sn;
      rotation[2] = sn;

      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      if (motion.matches) {
        reveal = 1;
      } else {
        time += dt * Math.max(s.speed, 0);
        reveal = s.intro ? Math.min(1, reveal + dt / Math.max(0.1, s.introDuration)) : 1;
      }

      const bind = ({ program, u }) => {
        gl.useProgram(program);
        gl.uniform2f(u.resolution, canvas.width, canvas.height);
        gl.uniform2f(u.source, s.originX * aspect, 0);
        gl.uniformMatrix2fv(u.rotation, false, rotation);
        gl.uniform2f(u.scale, width, height);
        gl.uniform1f(u.time, time);
        gl.uniform1f(u.reveal, reveal);
        gl.uniform1f(u.rays, Math.max(1, s.rayCount));
        gl.uniform1f(u.intensity, Math.max(0, s.intensity));
        gl.uniform3fv(u.tint, s.color);
        gl.uniform1i(u.light, Number(s.lightMode));
      };

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.disable(gl.BLEND);
      bind(beam);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      if (s.particleCount > 0 && s.particleSize > 0) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, s.lightMode ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE);
        bind(dust);
        gl.uniform3fv(dust.u.dustColor, s.particleColor);
        gl.uniform1f(dust.u.size, s.particleSize);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.min(30000, Math.floor(s.particleCount)));
      }

      if (!motion.matches && (s.speed > 0 || reveal < 1)) {
        raf = requestAnimationFrame(frame);
      }
    };

    const wake = () => {
      if (raf || !visible || document.hidden || contextLost) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    wakeRef.current = wake;

    const resize = () => {
      resizePending = true;
      wake();
    };
    const lost = (e) => {
      e.preventDefault();
      contextLost = true;
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const restored = () => setGeneration((n) => n + 1);

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    const intersection = new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      wake();
    });
    intersection.observe(canvas);

    document.addEventListener('visibilitychange', wake);
    motion.addEventListener('change', wake);
    canvas.addEventListener('webglcontextlost', lost);
    canvas.addEventListener('webglcontextrestored', restored);
    wake();

    return () => {
      wakeRef.current = null;
      observer.disconnect();
      intersection.disconnect();
      document.removeEventListener('visibilitychange', wake);
      motion.removeEventListener('change', wake);
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', restored);
      cancelAnimationFrame(raf);
      if (!contextLost) {
        gl.deleteProgram(beam.program);
        gl.deleteProgram(dust.program);
      }
    };
  }, [generation]);

  return <canvas ref={canvasRef} className={`particle-rays ${className}`} style={style} aria-hidden="true" />;
}
