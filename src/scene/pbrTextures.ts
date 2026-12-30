import {
  CanvasTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  SRGBColorSpace,
} from "three";

let leatherBumpTex: CanvasTexture | null = null;
let brushedMetalTex: CanvasTexture | null = null;
let knurlBumpTex: CanvasTexture | null = null;
let lensScaleTex: CanvasTexture | null = null;
let shutterDialTex: CanvasTexture | null = null;
let contactShadowTex: CanvasTexture | null = null;
let astrolabeRingTex: CanvasTexture | null = null;

/** Deterministic hash in [0, 1) so procedural micro-maps are frame-stable. */
function hash2(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

/** Pebble vulcanite / grain leatherette bump & roughness map (tileable 128x128). */
export function getLeatherGrainMap(): CanvasTexture {
  if (leatherBumpTex) return leatherBumpTex;
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#5a5a5a";
  ctx.fillRect(0, 0, size, size);

  const cells = 22;
  const step = size / cells;
  for (let gy = -1; gy <= cells; gy += 1) {
    for (let gx = -1; gx <= cells; gx += 1) {
      const jx = (hash2(gx + 19, gy + 47) - 0.5) * step * 0.72;
      const jy = (hash2(gx + 83, gy + 13) - 0.5) * step * 0.72;
      const cx = (gx + 0.5) * step + jx;
      const cy = (gy + 0.5) * step + jy;
      const r = step * (0.38 + hash2(gx + 5, gy + 9) * 0.22);
      const peak = Math.floor(175 + hash2(gx, gy) * 65);
      const g = ctx.createRadialGradient(cx - r * 0.2, cy - r * 0.2, 0.4, cx, cy, r);
      g.addColorStop(0, `rgb(${peak},${peak},${peak})`);
      g.addColorStop(0.7, "rgb(108,108,108)");
      g.addColorStop(1, "rgb(52,52,52)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new CanvasTexture(canvas);
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.repeat.set(5, 2.5);
  tex.minFilter = LinearMipmapLinearFilter;
  tex.magFilter = LinearFilter;
  tex.needsUpdate = true;
  leatherBumpTex = tex;
  return tex;
}

/** Fine anisotropic brushed-titanium / silver-chrome micro-grain map (tileable 128x128). */
export function getBrushedMetalMap(): CanvasTexture {
  if (brushedMetalTex) return brushedMetalTex;
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#888888";
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 1) {
    const v = Math.floor(110 + hash2(y, y * 3.7) * 58);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, size, 1);
  }
  for (let i = 0; i < 180; i += 1) {
    const y = Math.floor(hash2(i, 91) * size);
    const x = Math.floor(hash2(i, 37) * size);
    const w = 18 + Math.floor(hash2(i, 11) * 54);
    const v = i % 2 === 0 ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.16)";
    ctx.fillStyle = v;
    ctx.fillRect(x, y, w, 1);
  }

  const tex = new CanvasTexture(canvas);
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.needsUpdate = true;
  brushedMetalTex = tex;
  return tex;
}

/** Vertical machined dial knurling ridges map for cylinder side walls. */
export function getKnurlBumpMap(): CanvasTexture {
  if (knurlBumpTex) return knurlBumpTex;
  const w = 256;
  const h = 32;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  const ridges = 64;
  const step = w / ridges;
  for (let i = 0; i < ridges; i += 1) {
    const x = i * step;
    const g = ctx.createLinearGradient(x, 0, x + step, 0);
    g.addColorStop(0, "#262626");
    g.addColorStop(0.5, "#ededed");
    g.addColorStop(1, "#262626");
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, step + 0.5, h);
  }

  const tex = new CanvasTexture(canvas);
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.needsUpdate = true;
  knurlBumpTex = tex;
  return tex;
}

/** Engraved Summilux-style prime lens barrel markings (f-stops, DOF ticks, meter/feet scale). */
export function getLensBarrelScaleTexture(): CanvasTexture {
  if (lensScaleTex) return lensScaleTex;
  const w = 512;
  const h = 192;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  // Anodized satin-black barrel base
  ctx.fillStyle = "#171b22";
  ctx.fillRect(0, 0, w, h);

  // Micro knurl grip bands
  for (let i = 0; i < 96; i += 1) {
    const x = (i / 96) * w;
    ctx.fillStyle = i % 2 === 0 ? "#222832" : "#101318";
    ctx.fillRect(x, 8, 2.5, 34);
    ctx.fillRect(x, 118, 2.5, 36);
  }

  // Fine engraved division rules
  ctx.strokeStyle = "rgba(232, 226, 212, 0.35)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, 52);
  ctx.lineTo(w, 52);
  ctx.moveTo(0, 108);
  ctx.lineTo(w, 108);
  ctx.stroke();

  // Aperture ring engraved numerals (white & Leica amber)
  const stops = ["1.4", "2", "2.8", "4", "5.6", "8", "11", "16"];
  ctx.font = '700 18px "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  stops.forEach((s, i) => {
    const x = 44 + i * 54;
    ctx.fillStyle = s === "1.4" ? "#f0b24a" : "#ece6da";
    ctx.fillText(s, x, 76);
    ctx.fillRect(x - 1, 53, 2, 8);
  });

  // Distance scale markings (meters in white, feet in amber)
  const dists = ["0.7", "0.8", "1", "1.2", "1.5", "2", "3", "5", "∞"];
  ctx.font = '600 15px "Helvetica Neue", Arial, sans-serif';
  dists.forEach((d, i) => {
    const x = 36 + i * 52;
    ctx.fillStyle = d === "∞" ? "#f0b24a" : "#cfd6e0";
    ctx.fillText(d, x, 172);
    ctx.fillRect(x - 1, 156, 2, 6);
  });

  // Red center index triangle
  ctx.fillStyle = "#e02842";
  ctx.beginPath();
  ctx.moveTo(w * 0.5, 92);
  ctx.lineTo(w * 0.5 - 5, 104);
  ctx.lineTo(w * 0.5 + 5, 104);
  ctx.closePath();
  ctx.fill();

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = RepeatWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  lensScaleTex = tex;
  return tex;
}

/** Top-face engraved shutter speed dial cap (`1000 · 500 · 250 · 125 · 60 · 30 · B · A`). */
export function getShutterDialTexture(): CanvasTexture {
  if (shutterDialTex) return shutterDialTex;
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const c = size / 2;

  // Radial spun aluminum sheen
  const g = ctx.createRadialGradient(c - 18, c - 18, 6, c, c, c);
  g.addColorStop(0, "#eef2f7");
  g.addColorStop(0.65, "#c5ccd4");
  g.addColorStop(1, "#8e96a0");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = "rgba(30, 36, 44, 0.45)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(c, c, c - 10, 0, Math.PI * 2);
  ctx.stroke();

  const speeds = ["A", "1000", "500", "250", "125", "60", "30", "15", "B"];
  ctx.font = '700 22px "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  speeds.forEach((sp, i) => {
    const a = (i / speeds.length) * Math.PI * 2 - Math.PI / 2;
    ctx.save();
    ctx.translate(c + Math.cos(a) * 86, c + Math.sin(a) * 86);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillStyle = sp === "A" || sp === "60" ? "#c41e3a" : "#1c222a";
    ctx.fillText(sp, 0, 0);
    ctx.restore();
  });

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  shutterDialTex = tex;
  return tex;
}

/** Soft radial ambient-occlusion contact shadow texture (zero FBO cost). */
export function getContactShadowTexture(): CanvasTexture {
  if (contactShadowTex) return contactShadowTex;
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const c = size / 2;

  const g = ctx.createRadialGradient(c, c, 4, c, c, c);
  g.addColorStop(0, "rgba(0, 0, 0, 0.72)");
  g.addColorStop(0.45, "rgba(0, 0, 0, 0.36)");
  g.addColorStop(0.78, "rgba(0, 0, 0, 0.08)");
  g.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const tex = new CanvasTexture(canvas);
  tex.needsUpdate = true;
  contactShadowTex = tex;
  return tex;
}

/** Vernier degree ticks for astrolabe / console bezels. */
export function getVernierRingTexture(): CanvasTexture {
  if (astrolabeRingTex) return astrolabeRingTex;
  const w = 512;
  const h = 32;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#bda062";
  ctx.fillRect(0, 0, w, h);

  const ticks = 72;
  for (let i = 0; i < ticks; i += 1) {
    const x = (i / ticks) * w;
    const major = i % 6 === 0;
    ctx.fillStyle = major ? "#fff4d2" : "rgba(24, 18, 10, 0.65)";
    ctx.fillRect(x, major ? 2 : 8, major ? 2.5 : 1.5, major ? 28 : 16);
  }

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = RepeatWrapping;
  tex.needsUpdate = true;
  astrolabeRingTex = tex;
  return tex;
}
