import * as THREE from 'three';

const errBox = document.getElementById('errBox');
const showErr = (msg) => {
  if (!errBox) return;
  errBox.style.display = 'block';
  errBox.textContent = msg;
};

if (!window.__lenticularErrorHandlersAttached) {
  window.__lenticularErrorHandlersAttached = true;
  window.addEventListener('error', (e) => showErr('Error: ' + (e.message || e)));
  window.addEventListener('unhandledrejection', (e) => showErr('Error async: ' + e.reason));
}

const IMAGES = [
  './assets/images/ITI.jpg',
  './assets/images/TNA.jpg',
  './assets/images/CDM.jpg'
];
const LENSES = 120;
const MAX_TILT = 24;
const FLIP_ANGLE = 18;
const SHEEN = 0.85;
const GHOSTING = 0.08;
const ABERRATION = 0.45;
const DEG = Math.PI / 180;

const texCache = new Map();

function loadCachedTexture(src, onLoad, onError) {
  if (texCache.has(src)) {
    const cached = texCache.get(src);
    queueMicrotask(() => onLoad(cached));
    return;
  }

  const loader = new THREE.TextureLoader();
  loader.load(
    src,
    (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      texCache.set(src, tex);
      onLoad(tex);
    },
    undefined,
    () => {
      if (typeof onError === 'function') onError();
    }
  );
}

export function initLenticular() {
  if (typeof window.__lenticularCleanup === 'function') {
    try {
      window.__lenticularCleanup();
    } catch {
      // Ignorar limpieza previa
    }
    window.__lenticularCleanup = null;
  }

  const host = document.getElementById('stage');
  if (!host) return;

  host.innerHTML = '';

  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(1.25, window.devicePixelRatio || 1));
  renderer.setClearColor(0x000000, 0);

  const canvas = renderer.domElement;
  canvas.style.cssText =
    'position:absolute;inset:0;display:block;width:100%;height:100%;cursor:grab;will-change:transform;';
  host.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0, 3.6);

  const placeholder = new THREE.DataTexture(new Uint8Array([40, 40, 60, 255]), 1, 1);
  placeholder.needsUpdate = true;

  const uniforms = {
    uFrame0: { value: texCache.get(IMAGES[0]) || placeholder },
    uFrame1: { value: texCache.get(IMAGES[1]) || placeholder },
    uFrame2: { value: texCache.get(IMAGES[2]) || placeholder },
    uCount: { value: IMAGES.length },
    uTiltY: { value: 0 },
    uTiltX: { value: 0 },
    uMaxTilt: { value: MAX_TILT * DEG },
    uLenses: { value: LENSES },
    uSpan: { value: FLIP_ANGLE * DEG },
    uGhost: { value: GHOSTING },
    uAberr: { value: ABERRATION },
    uSheen: { value: SHEEN }
  };

  const vertexShader = /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `;

  const fragmentShader = /* glsl */ `
    precision mediump float;
    uniform sampler2D uFrame0;
    uniform sampler2D uFrame1;
    uniform sampler2D uFrame2;
    uniform float uCount;
    uniform float uTiltY;
    uniform float uTiltX;
    uniform float uMaxTilt;
    uniform float uLenses;
    uniform float uSpan;
    uniform float uGhost;
    uniform float uAberr;
    uniform float uSheen;
    varying vec2 vUv;

    vec3 sampleFrame(int idx, vec2 uv) {
      vec2 cUv = clamp(uv, 0.001, 0.999);
      int m = int(mod(float(idx), uCount));
      if (m == 0) return texture2D(uFrame0, cUv).rgb;
      if (m == 1) return texture2D(uFrame1, cUv).rgb;
      return texture2D(uFrame2, cUv).rgb;
    }

    vec3 lenticularView(float p, vec2 uv) {
      float k = floor(p + 0.5);
      float d = p - k;
      float blend = smoothstep(0.28, 0.5, abs(d)) * 0.5;
      int i0 = int(k);
      int i1 = int(k + sign(d + 1e-5));
      vec3 col = mix(sampleFrame(i0, uv), sampleFrame(i1, uv), blend);
      if (uGhost > 0.0) {
        int ghostIdx = int(k + (d >= 0.0 ? 1.0 : -1.0));
        col = mix(col, sampleFrame(ghostIdx, uv), uGhost * (1.0 - blend * 2.0));
      }
      return col;
    }

    void main() {
      vec2 p2 = abs(vUv - 0.5) * 2.0;
      float cornerR = 0.08;
      vec2 q = max(p2 - (1.0 - cornerR), 0.0);
      float distEdge = length(q) - cornerR;
      if (distEdge > 0.0) discard;

      float lensPos = vUv.x * uLenses;
      float s = fract(lensPos) - 0.5;
      float groove = 1.0 - 0.14 * smoothstep(0.32, 0.5, abs(s));

      float normTilt = clamp(uTiltY / max(uMaxTilt, 0.05), -1.0, 1.0);
      float slot = (normTilt * 0.5 + 0.5) * (uCount - 1.0);
      float phase = slot + s * 0.22;

      float disp = uAberr * 0.05 * (0.5 + abs(s));
      vec2 uvShift = vUv + vec2(uTiltY * 0.03, -uTiltX * 0.03);

      vec3 col;
      col.r = lenticularView(phase - disp, uvShift).r;
      col.g = lenticularView(phase, uvShift).g;
      col.b = lenticularView(phase + disp, uvShift).b;

      float glintCoord = (vUv.x - 0.5) + uTiltY * 0.65 + s * 0.15;
      float glint = exp(-pow(glintCoord / 0.16, 2.0)) * 0.28 * uSheen;
      float rim = smoothstep(0.88, 1.0, max(p2.x, p2.y)) * 0.12 * uSheen;

      col = col * groove + vec3(glint + rim);
      gl_FragColor = vec4(col, 1.0);
    }
  `;

  const geometry = new THREE.PlaneGeometry(1.85, 1.85, 1, 1);
  const cardMat = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms
  });
  const cardMesh = new THREE.Mesh(geometry, cardMat);
  scene.add(cardMesh);

  let rafId = 0;
  let alive = true;
  let needsRender = true;
  let isStageVisible = true;
  let pointerInside = false;
  let gyroTiltY = 0;
  let gyroTiltX = 0;
  let targetTiltY = 0;
  let targetTiltX = 0;
  let currentTiltY = 0;
  let currentTiltX = 0;
  let gyroListenerAttached = false;

  function requestCardRender() {
    if (!alive) return;
    needsRender = true;
    if (!rafId && isStageVisible && !document.hidden) {
      rafId = requestAnimationFrame(animate);
    }
  }

  function onDeviceOrientation(e) {
    if (!alive || !isStageVisible || typeof e.gamma !== 'number') return;

    const clampedGamma = Math.max(-35, Math.min(35, e.gamma));
    const normX = clampedGamma / 35;

    const neutralBeta = 45;
    const deltaBeta =
      typeof e.beta === 'number' ? Math.max(-25, Math.min(25, e.beta - neutralBeta)) : 0;
    const normY = deltaBeta / 25;

    gyroTiltY = normX * MAX_TILT * DEG;
    gyroTiltX = -normY * MAX_TILT * 0.55 * DEG;

    if (!pointerInside) {
      targetTiltY = gyroTiltY;
      targetTiltX = gyroTiltX;
    }
    requestCardRender();
  }

  function attachGyroListener() {
    if (gyroListenerAttached || typeof window.DeviceOrientationEvent === 'undefined') return;
    gyroListenerAttached = true;
    window.addEventListener('deviceorientation', onDeviceOrientation, { passive: true });
  }

  function requestGyroIfNeeded() {
    if (typeof window.DeviceOrientationEvent === 'undefined') return;
    if (typeof window.DeviceOrientationEvent.requestPermission === 'function') {
      window.DeviceOrientationEvent.requestPermission()
        .then((state) => {
          if (state === 'granted') attachGyroListener();
        })
        .catch(() => {});
    } else {
      attachGyroListener();
    }
  }

  const onFirstPointerDown = () => {
    requestGyroIfNeeded();
  };

  window.addEventListener('pointerdown', onFirstPointerDown, { once: true, passive: true });
  attachGyroListener();

  IMAGES.forEach((src, i) => {
    loadCachedTexture(
      src,
      (tex) => {
        if (!alive) return;
        if (i === 0) uniforms.uFrame0.value = tex;
        if (i === 1) uniforms.uFrame1.value = tex;
        if (i === 2) uniforms.uFrame2.value = tex;
        requestCardRender();
      },
      () => showErr(`No se pudo cargar "${src}". Revisa que exista en la carpeta del proyecto.`)
    );
  });

  const onPointerMove = (e) => {
    if (!alive || e.pointerType !== 'mouse' || !isStageVisible) return;
    const rect = host.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return;

    const inside =
      e.clientX >= rect.left &&
      e.clientX <= rect.right &&
      e.clientY >= rect.top &&
      e.clientY <= rect.bottom;

    if (!inside) {
      if (pointerInside) {
        pointerInside = false;
        targetTiltY = gyroTiltY;
        targetTiltX = gyroTiltX;
        requestCardRender();
      }
      return;
    }

    pointerInside = true;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    targetTiltY = nx * MAX_TILT * DEG;
    targetTiltX = -ny * MAX_TILT * 0.55 * DEG;
    if (!rafId && !document.hidden) {
      rafId = requestAnimationFrame(animate);
    }
  };

  const onPointerLeaveDoc = () => {
    if (!alive) return;
    pointerInside = false;
    targetTiltY = gyroTiltY;
    targetTiltX = gyroTiltX;
    requestCardRender();
  };

  const onPageChange = (e) => {
    if (!alive) return;
    isStageVisible = e.detail?.currentPage === 1;
    if (!isStageVisible) {
      pointerInside = false;
      gyroTiltY = 0;
      gyroTiltX = 0;
      targetTiltY = 0;
      targetTiltX = 0;
    } else {
      requestCardRender();
    }
  };

  function resize() {
    if (!alive) return;
    const w = host.clientWidth || window.innerWidth;
    const h = host.clientHeight || window.innerHeight;
    if (w < 2 || h < 2) return;
    const isMobile = window.innerWidth <= 640;
    const cardScale = isMobile ? 0.62 : 1;
    cardMesh.scale.set(cardScale, cardScale, 1);
    camera.fov = isMobile ? 38 : 32;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    requestCardRender();
  }

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  document.documentElement.addEventListener('pointerleave', onPointerLeaveDoc);
  window.addEventListener('pagechange', onPageChange);
  window.addEventListener('resize', resize);
  resize();

  function animate() {
    rafId = 0;
    if (!alive || !isStageVisible || document.hidden) return;

    if (!pointerInside) {
      targetTiltY = gyroTiltY;
      targetTiltX = gyroTiltX;
    }

    const diffY = targetTiltY - currentTiltY;
    const diffX = targetTiltX - currentTiltX;
    const stillMoving = Math.abs(diffY) > 0.0008 || Math.abs(diffX) > 0.0008;

    if (needsRender || stillMoving) {
      currentTiltY += diffY * 0.28;
      currentTiltX += diffX * 0.28;

      const mobileLift = window.innerWidth <= 640 ? 0.36 : 0;
      cardMesh.rotation.y = currentTiltY;
      cardMesh.rotation.x = currentTiltX;
      cardMesh.position.x = (currentTiltY / Math.max(MAX_TILT * DEG, 0.01)) * 0.22;
      cardMesh.position.y =
        -(currentTiltX / Math.max(MAX_TILT * DEG, 0.01)) * 0.12 + mobileLift;

      uniforms.uTiltY.value = currentTiltY;
      uniforms.uTiltX.value = currentTiltX;

      renderer.render(scene, camera);
      needsRender = false;
    }

    const hasGyroTilt = Math.abs(gyroTiltY) > 0.015 || Math.abs(gyroTiltX) > 0.015;
    if (stillMoving || pointerInside || hasGyroTilt) {
      rafId = requestAnimationFrame(animate);
    }
  }

  requestCardRender();

  window.__lenticularCleanup = () => {
    alive = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    window.removeEventListener('pointerdown', onFirstPointerDown);
    window.removeEventListener('deviceorientation', onDeviceOrientation);
    window.removeEventListener('pointermove', onPointerMove);
    document.documentElement.removeEventListener('pointerleave', onPointerLeaveDoc);
    window.removeEventListener('pagechange', onPageChange);
    window.removeEventListener('resize', resize);

    placeholder.dispose();
    geometry.dispose();
    cardMat.dispose();
    renderer.dispose();
    if (canvas.parentNode) {
      canvas.parentNode.removeChild(canvas);
    }
  };
}