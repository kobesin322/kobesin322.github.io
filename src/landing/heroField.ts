/**
 * Navy / electric-blue particle flow field for the landing hero.
 * Raw WebGL (no three.js) so the landing stays light.
 * Particles drift along a curl-ish flow field, get pushed by the cursor,
 * and are drawn as additive soft points.
 */

type HeroField = {
  setIntro: (v: number) => void;
  getIntro: () => number;
  destroy: () => void;
};

const VERT = `
attribute vec2 aPos;
attribute float aSeed;
uniform vec2 uRes;
uniform float uSize;
uniform float uIntro;
varying float vSeed;
varying float vGlow;
void main(){
  vec2 clip = (aPos / uRes) * 2.0 - 1.0;
  clip.y = -clip.y;
  gl_Position = vec4(clip, 0.0, 1.0);
  vSeed = aSeed;
  vGlow = uIntro;
  gl_PointSize = uSize * (0.55 + aSeed * 1.25);
}
`;

const FRAG = `
precision mediump float;
varying float vSeed;
varying float vGlow;
void main(){
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  float a = smoothstep(0.5, 0.0, d);
  // deep navy -> cobalt -> ice blue by seed
  vec3 navy = vec3(0.10, 0.20, 0.55);
  vec3 cobalt = vec3(0.20, 0.45, 1.0);
  vec3 ice = vec3(0.65, 0.85, 1.0);
  vec3 col = mix(navy, cobalt, smoothstep(0.0, 0.6, vSeed));
  col = mix(col, ice, smoothstep(0.82, 1.0, vSeed));
  gl_FragColor = vec4(col * a * vGlow, a * vGlow * (0.35 + vSeed * 0.65));
}
`;

export function createHeroField(canvas: HTMLCanvasElement, reduceMotion: boolean): HeroField | null {
  const gl = canvas.getContext("webgl", { antialias: false, alpha: true, premultipliedAlpha: true });
  if (!gl) return null;

  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  gl.useProgram(prog);

  const uRes = gl.getUniformLocation(prog, "uRes");
  const uSize = gl.getUniformLocation(prog, "uSize");
  const uIntro = gl.getUniformLocation(prog, "uIntro");

  let w = 0;
  let h = 0;
  let dpr = 1;
  let count = 0;
  let pos = new Float32Array(0);
  let vel = new Float32Array(0);
  let seed = new Float32Array(0);

  const posBuf = gl.createBuffer();
  const seedBuf = gl.createBuffer();
  const aPos = gl.getAttribLocation(prog, "aPos");
  const aSeed = gl.getAttribLocation(prog, "aSeed");

  const seedParticles = () => {
    const area = (w * h) / (dpr * dpr);
    count = Math.min(9000, Math.max(2500, Math.floor(area / 160)));
    pos = new Float32Array(count * 2);
    vel = new Float32Array(count * 2);
    seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 2] = Math.random() * w;
      pos[i * 2 + 1] = Math.random() * h;
      seed[i] = Math.pow(Math.random(), 1.6);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, seedBuf);
    gl.bufferData(gl.ARRAY_BUFFER, seed, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(aSeed);
    gl.vertexAttribPointer(aSeed, 1, gl.FLOAT, false, 0, 0);
  };

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    w = Math.floor(canvas.clientWidth * dpr);
    h = Math.floor(canvas.clientHeight * dpr);
    canvas.width = w;
    canvas.height = h;
    gl.viewport(0, 0, w, h);
    gl.uniform2f(uRes, w, h);
    gl.uniform1f(uSize, 3.2 * dpr);
    seedParticles();
  };
  resize();
  window.addEventListener("resize", resize);

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const mouse = { x: -9999, y: -9999, px: -9999, py: -9999, speed: 0 };
  const onMove = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * dpr;
    mouse.y = (e.clientY - r.top) * dpr;
  };
  window.addEventListener("pointermove", onMove);

  let intro = reduceMotion ? 1 : 0;
  let visible = true;
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
  });
  io.observe(canvas);

  let raf = 0;
  const start = performance.now();
  const frame = () => {
    raf = requestAnimationFrame(frame);
    if (!visible || document.hidden) return;
    const t = (performance.now() - start) / 1000;

    const dx = mouse.x - mouse.px;
    const dy = mouse.y - mouse.py;
    mouse.speed = Math.min(60, mouse.speed * 0.9 + Math.hypot(dx, dy) * 0.25);
    mouse.px = mouse.x;
    mouse.py = mouse.y;

    const radius = 170 * dpr;
    const r2 = radius * radius;
    const scale = 0.0016 / dpr;
    const flow = reduceMotion ? 0.15 : 0.55 * dpr;
    const push = (1.2 + mouse.speed * 0.08) * dpr;

    for (let i = 0; i < count; i++) {
      const ix = i * 2;
      const x = pos[ix];
      const y = pos[ix + 1];

      // Layered sin flow field: smooth, swirly, cheap
      const nx = x * scale;
      const ny = y * scale;
      const a =
        Math.sin(nx * 1.7 + t * 0.21) * 1.6 +
        Math.cos(ny * 2.3 - t * 0.17) * 1.4 +
        Math.sin((nx + ny) * 1.1 + t * 0.12) * 1.2;
      let vx = vel[ix] * 0.93 + Math.cos(a) * flow * 0.09;
      let vy = vel[ix + 1] * 0.93 + Math.sin(a) * flow * 0.09;

      const mx = x - mouse.x;
      const my = y - mouse.y;
      const d2 = mx * mx + my * my;
      if (d2 < r2) {
        const f = (1 - d2 / r2) * push;
        const inv = 1 / Math.sqrt(d2 + 1);
        // radial push + a little swirl
        vx += mx * inv * f + -my * inv * f * 0.35;
        vy += my * inv * f + mx * inv * f * 0.35;
      }

      let px = x + vx;
      let py = y + vy;
      if (px < 0) px += w;
      else if (px > w) px -= w;
      if (py < 0) py += h;
      else if (py > h) py -= h;
      pos[ix] = px;
      pos[ix + 1] = py;
      vel[ix] = vx;
      vel[ix + 1] = vy;
    }

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(uIntro, intro);
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, pos, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.POINTS, 0, count);
  };
  frame();

  return {
    setIntro: (v) => {
      intro = v;
    },
    getIntro: () => intro,
    destroy: () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
