import { gsap } from 'gsap';

// ─────────────────────────────────────────────────────────────────────────────
// Faithful port of the reference site's BaseGrid component.
//
// Source: https://culturetrends.siriusxmmedia.com/_astro/manager.DCvvkXIY.js
//   - BaseGrid defaults: CELL_SIZE 30, DOT_PER_CELL 1, uDotColor #bcbcbc,
//     uDotAlpha 1, uDotMinSize .07, uDotMaxSize .4,
//     uRepulseStrength -300, uRepulseSize .2, reveal 1.7s power3.out (300ms debounce)
//   - Pointer: raw client coords → time-damped smoothed pointer (smoothing .08),
//     velocity = damped per-frame delta of that smoothed pointer.
//     uMouse = (x/width, 1 - y/height, velocityX, velocityY)
//   - Shader: mouseDist = (1 - smoothstep(0, uRepulseSize, dist)) * 2
//             vel = (|vx| + |vy|) * .5 * .15
//             mouseDist = mix(mouseDist * vel, mouseDist, clamp(vel, 0, 1))
//             cellCoord += mouseToFrag * mouseDist * uRepulseStrength   (device px)
// ─────────────────────────────────────────────────────────────────────────────

export type DotGridConfig = {
  // Grid geometry
  cellSize: number;
  dotPerCell: number;

  // Dot appearance
  dotColorR: number;
  dotColorG: number;
  dotColorB: number;
  dotAlpha: number;

  // Dot size (fraction of a cell)
  dotMinSize: number;
  dotMaxSize: number;
  patternScale: number;

  // Cursor repulsion
  repulseStrength: number;
  repulseSize: number;
  velocityScale: number;

  // Pointer smoothing (reference: .08)
  pointerSmoothing: number;

  // Reveal transition
  revealDelayMs: number;
  revealDuration: number;
  revealEase: string;

  // Performance
  maxDevicePixelRatio: number;
};

export const CONFIG: DotGridConfig = {
  cellSize: 30,
  dotPerCell: 1,

  dotColorR: 0.7372549,
  dotColorG: 0.7372549,
  dotColorB: 0.7372549,
  dotAlpha: 1.0,

  dotMinSize: 0.07,
  dotMaxSize: 0.4,
  patternScale: 1.0,

  repulseStrength: -300.0,
  repulseSize: 0.2,
  velocityScale: 0.15,

  pointerSmoothing: 0.08,

  revealDelayMs: 300,
  revealDuration: 1.7,
  revealEase: 'power3.out',

  maxDevicePixelRatio: 2,
};

export function createDotGrid(canvas: HTMLCanvasElement) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = matchMedia('(hover: hover) and (pointer: fine)');
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true });
  if (!gl) {
    canvas.classList.add('fallback');
    return { reveal() {}, finish() {} };
  }

  const vertex = `precision highp float;
    attribute vec2 position;
    varying highp vec2 vUv;
    void main() {
      vUv = position * 0.5 + 0.5;
      gl_Position = vec4(position, 0.0, 1.0);
    }`;

  const fragment = `precision highp float;
    varying vec2 vUv;

    uniform vec4 uResolution;   // x: width, y: height, z: 1/aspect, w: pixel ratio
    uniform vec4 uMouse;        // x: pos X, y: pos Y, z: vel X, w: vel Y
    uniform vec3 uDotColor;
    uniform float uDotAlpha;
    uniform float uPatternScale;
    uniform float uRevealScale;
    uniform float uDotMinSize;
    uniform float uDotMaxSize;
    uniform float uRepulseStrength;
    uniform float uRepulseSize;
    uniform float uVelocityScale;
    uniform float uCellSize;
    uniform float uDotPerCell;

    vec2 utils_normalize_uv(vec2 uv) {
      uv -= .5;
      uv.y *= uResolution.z;
      uv += .5;
      return uv;
    }

    float ease_expo_out(float t) {
      return t == 1.0 ? t : 1.0 - pow(2.0, -10.0 * t);
    }

    void main() {
      vec2 uv = vUv;
      vec2 normalizedUv = utils_normalize_uv(vUv);

      float _CELL_SIZE = ceil(uCellSize * uResolution.w / max(1.0, uResolution.z));
      float _DOT_PER_CELL = ceil(uDotPerCell);

      float minSize = uDotMinSize * .5;
      minSize = mix(.03, minSize, uPatternScale);

      float maxSize = uDotMaxSize * .5;
      float patternScale = max(0., uPatternScale);
      float revealScale = clamp(uRevealScale, 0., 1.);
      float dotAlpha = clamp(uDotAlpha, 0., 1.);
      vec3 dotColor = uDotColor;

      vec2 mouseCoord = utils_normalize_uv(uMouse.xy);
      vec2 mouseToFrag = normalizedUv - mouseCoord.xy;
      float rawDist = length(mouseToFrag);
      float mouseDist = 1. - smoothstep(0., uRepulseSize, rawDist);
      mouseDist *= 2.;

      float vel = (abs(uMouse.z) + abs(uMouse.w)) * .5;
      vel *= uVelocityScale;

      mouseDist = mix(mouseDist * vel, mouseDist, clamp(vel, 0., 1.));
      float repulseStrength = uRepulseStrength;

      vec2 screenCenter = uResolution.xy * 0.5;
      vec2 centerOffset = vec2(0.5) * _CELL_SIZE - mod(screenCenter, _CELL_SIZE);
      vec2 cellCoord = gl_FragCoord.xy + centerOffset;

      cellCoord += mouseToFrag * mouseDist * repulseStrength;

      vec2 cellLocal = fract(cellCoord / _CELL_SIZE);
      vec2 grid = fract(cellLocal * _DOT_PER_CELL);

      float _revealDiag = (uv.x + uv.y) * .5;
      float revealWave = smoothstep(_revealDiag, _revealDiag + 0.2, revealScale * 1.2);
      patternScale *= revealWave;
      minSize += ((revealWave * .1) * ease_expo_out(1. - revealScale)) * .3;
      minSize *= revealWave;

      float pattern = 0.;
      pattern += mouseDist * .4;

      float sdfCircle = distance(grid, vec2(.5));
      float baseCircle = step(sdfCircle, minSize);
      float circle = baseCircle;
      float circleMask = min(pattern * maxSize, maxSize) * uDotMaxSize * patternScale;
      circle += step(sdfCircle, circleMask);
      circle = clamp(0., 1., circle);

      vec3 color = dotColor;
      gl_FragColor.a = dotAlpha;
      gl_FragColor.rgb = vec3(color);
      gl_FragColor.a *= circle * dotAlpha;
      gl_FragColor.rgb *= gl_FragColor.a;
    }`;

  let program: WebGLProgram;
  let buffer: WebGLBuffer;
  let uniforms: Record<string, WebGLUniformLocation | null> = {};
  let raf = 0;
  let lost = false;
  let width = 0;
  let height = 0;

  // Pointer state (client px). Reference starts the smoothed pointer at screen center.
  let rawX = innerWidth / 2;
  let rawY = innerHeight / 2;
  let smoothX = rawX;
  let smoothY = rawY;
  let velX = 0;
  let velY = 0;
  let lastTime = performance.now();

  const revealState = { value: motion.matches ? 1 : 0 };

  function shader(type: number, source: string): WebGLShader {
    const result = gl!.createShader(type);
    if (!result) throw new Error('Unable to create grid shader');
    gl!.shaderSource(result, source);
    gl!.compileShader(result);
    if (!gl!.getShaderParameter(result, gl!.COMPILE_STATUS)) {
      const message = gl!.getShaderInfoLog(result);
      gl!.deleteShader(result);
      throw new Error(message || 'Grid shader compilation failed');
    }
    return result;
  }

  function setup(): void {
    const nextProgram = gl!.createProgram();
    const nextBuffer = gl!.createBuffer();
    if (!nextProgram || !nextBuffer) throw new Error('Unable to initialize dot grid');
    program = nextProgram;
    buffer = nextBuffer;
    const vs = shader(gl!.VERTEX_SHADER, vertex);
    const fs = shader(gl!.FRAGMENT_SHADER, fragment);
    gl!.attachShader(program, vs);
    gl!.attachShader(program, fs);
    gl!.linkProgram(program);
    gl!.deleteShader(vs);
    gl!.deleteShader(fs);
    if (!gl!.getProgramParameter(program, gl!.LINK_STATUS)) throw new Error('Grid shader linking failed');
    gl!.useProgram(program);
    gl!.bindBuffer(gl!.ARRAY_BUFFER, buffer);
    gl!.bufferData(gl!.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl!.STATIC_DRAW);
    const position = gl!.getAttribLocation(program, 'position');
    gl!.enableVertexAttribArray(position);
    gl!.vertexAttribPointer(position, 2, gl!.FLOAT, false, 0, 0);
    for (const key of ['uResolution', 'uMouse', 'uDotColor', 'uDotAlpha', 'uPatternScale', 'uRevealScale',
      'uDotMinSize', 'uDotMaxSize', 'uRepulseStrength', 'uRepulseSize', 'uVelocityScale',
      'uCellSize', 'uDotPerCell']) {
      uniforms[key] = gl!.getUniformLocation(program, key);
    }
    gl!.enable(gl!.BLEND);
    gl!.blendFunc(gl!.ONE, gl!.ONE_MINUS_SRC_ALPHA);
    gl!.clearColor(0, 0, 0, 0);
  }

  // Reference maths: damp(current, target, smoothing, dt) =
  //   lerp(current, target, 1 - exp(-smoothing * .05 * max(dt, 0)))
  function dampFactor(dt: number): number {
    return 1 - Math.exp(-CONFIG.pointerSmoothing * 0.05 * Math.max(dt, 0));
  }

  function draw(): void {
    if (lost || document.hidden) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, CONFIG.maxDevicePixelRatio);
    const pixelWidth = Math.round(rect.width * dpr);
    const pixelHeight = Math.round(rect.height * dpr);
    if (width !== rect.width || height !== rect.height || canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      width = rect.width;
      height = rect.height;
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
      gl!.viewport(0, 0, pixelWidth, pixelHeight);
    }

    const aspect = width / height || 1;

    gl!.useProgram(program);
    gl!.uniform4f(uniforms.uResolution, canvas.width, canvas.height, 1 / aspect, canvas.width / width);
    gl!.uniform4f(uniforms.uMouse, smoothX / width, 1 - smoothY / height, velX, velY);
    gl!.uniform3f(uniforms.uDotColor, CONFIG.dotColorR, CONFIG.dotColorG, CONFIG.dotColorB);
    gl!.uniform1f(uniforms.uDotAlpha, CONFIG.dotAlpha);
    gl!.uniform1f(uniforms.uPatternScale, CONFIG.patternScale);
    gl!.uniform1f(uniforms.uRevealScale, revealState.value);
    gl!.uniform1f(uniforms.uDotMinSize, CONFIG.dotMinSize);
    gl!.uniform1f(uniforms.uDotMaxSize, CONFIG.dotMaxSize);
    gl!.uniform1f(uniforms.uRepulseStrength, CONFIG.repulseStrength);
    gl!.uniform1f(uniforms.uRepulseSize, CONFIG.repulseSize);
    gl!.uniform1f(uniforms.uVelocityScale, CONFIG.velocityScale);
    gl!.uniform1f(uniforms.uCellSize, CONFIG.cellSize);
    gl!.uniform1f(uniforms.uDotPerCell, CONFIG.dotPerCell);

    gl!.clear(gl!.COLOR_BUFFER_BIT);
    gl!.drawArrays(gl!.TRIANGLES, 0, 6);
  }

  function frame(now: number): void {
    raf = requestAnimationFrame(frame);
    if (lost || document.hidden) {
      lastTime = now;
      return;
    }
    const dt = Math.min(now - lastTime, 100);
    lastTime = now;

    const factor = dampFactor(dt);
    const nextX = smoothX + (rawX - smoothX) * factor;
    const nextY = smoothY + (rawY - smoothY) * factor;
    const dx = nextX - smoothX;
    const dy = nextY - smoothY;
    smoothX = nextX;
    smoothY = nextY;
    // Velocity = damped per-frame delta of the smoothed pointer (exactly as reference)
    velX = velX + (dx - velX) * factor;
    velY = velY + (dy - velY) * factor;

    draw();
  }

  function start(): void {
    if (!raf && !lost) raf = requestAnimationFrame(frame);
  }
  function stop(): void {
    cancelAnimationFrame(raf);
    raf = 0;
  }

  function finish(): void {
    gsap.killTweensOf(revealState);
    revealState.value = 1;
    start();
  }

  let revealTimer: ReturnType<typeof setTimeout> | undefined;
  function reveal(): void {
    gsap.killTweensOf(revealState);
    clearTimeout(revealTimer);
    revealTimer = undefined;
    revealState.value = motion.matches ? 1 : 0;
    start();
    if (!motion.matches) {
      gsap.to(revealState, { value: 1, duration: CONFIG.revealDuration, ease: CONFIG.revealEase });
    }
  }
  const debouncedReveal = () => {
    clearTimeout(revealTimer);
    revealTimer = setTimeout(reveal, CONFIG.revealDelayMs);
  };

  try {
    setup();
  } catch {
    canvas.classList.add('fallback');
    return { reveal() {}, finish() {} };
  }

  window.addEventListener('pointermove', event => {
    if (!pointer.matches || motion.matches || event.pointerType === 'touch') return;
    rawX = event.clientX;
    rawY = event.clientY;
  }, { passive: true });

  motion.addEventListener('change', finish);
  document.addEventListener('visibilitychange', () => {
    lastTime = performance.now();
    start();
  });
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    lost = true;
    stop();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    try {
      setup();
      lost = false;
      start();
    } catch {
      canvas.classList.add('fallback');
    }
  });

  debouncedReveal();
  start();

  return { reveal, finish };
}
