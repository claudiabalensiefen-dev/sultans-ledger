import Phaser from 'phaser';
import {
  ARCH_RECT,
  PALETTE,
  SAFIYE_PORTRAIT_FRAMING,
} from './Theme';

export interface ProceduralArtOptions {
  skipSafiyeFallback?: boolean;
  skipPortraitFallbacks?: Partial<
    Record<'portrait_leyla' | 'portrait_dilruba' | 'portrait_mihrimah' | 'portrait_safiye', boolean>
  >;
  skipSealEmblems?: boolean;
}

const PORTRAIT_W = ARCH_RECT.width;
const PORTRAIT_H = ARCH_RECT.height;
const SEAL_SIZE = 104;
const GRAND_SEAL_SIZE = 148;
const IMPRINT_SIZE = 124;

function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvasTexture(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): void {
  if (scene.textures.exists(key)) {
    return;
  }
  const texture = scene.textures.createCanvas(key, width, height);
  if (!texture) {
    return;
  }
  const ctx = texture.getContext();
  draw(ctx, width, height);
  texture.refresh();
}

function drawCopperplateHatching(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  spacing: number,
  angleRad: number,
  strokeStyle: string,
  lineWidth: number,
  rng: () => number,
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  const cx = x + w * 0.5;
  const cy = y + h * 0.5;
  const diag = Math.hypot(w, h) * 0.65;
  ctx.translate(cx, cy);
  ctx.rotate(angleRad);
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = lineWidth;

  for (let pos = -diag; pos <= diag; pos += spacing) {
    if (rng() > 0.88) {
      continue;
    }
    const jitter = (rng() - 0.5) * spacing * 0.28;
    const lenJitter = (rng() - 0.5) * diag * 0.14;
    ctx.beginPath();
    ctx.moveTo(-diag + lenJitter, pos + jitter);
    ctx.quadraticCurveTo(0, pos + jitter + (rng() - 0.5) * 2.2, diag - lenJitter, pos + jitter);
    ctx.stroke();
  }
  ctx.restore();
}

function drawLanternBrush(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w * 0.5;
  const cy = h * 0.5;
  const r = Math.min(w, h) * 0.5;
  ctx.clearRect(0, 0, w, h);

  const grad = ctx.createRadialGradient(cx, cy, r * 0.04, cx, cy, r);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.32, 'rgba(255, 255, 255, 0.96)');
  grad.addColorStop(0.56, 'rgba(255, 255, 255, 0.72)');
  grad.addColorStop(0.76, 'rgba(255, 255, 255, 0.34)');
  grad.addColorStop(0.92, 'rgba(255, 255, 255, 0.08)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawLanternGlow(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w * 0.5;
  const cy = h * 0.5;
  const r = Math.min(w, h) * 0.5;
  ctx.clearRect(0, 0, w, h);

  const grad = ctx.createRadialGradient(cx, cy, r * 0.02, cx, cy, r);
  grad.addColorStop(0.0, 'rgba(239, 227, 200, 0.9)');
  grad.addColorStop(0.24, 'rgba(201, 164, 92, 0.72)');
  grad.addColorStop(0.52, 'rgba(138, 108, 56, 0.34)');
  grad.addColorStop(0.78, 'rgba(56, 42, 24, 0.12)');
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawGoldDust(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w * 0.5;
  const cy = h * 0.5;
  const r = Math.min(w, h) * 0.5;
  ctx.clearRect(0, 0, w, h);
  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
  grad.addColorStop(0.0, 'rgba(239, 227, 200, 1.0)');
  grad.addColorStop(0.45, 'rgba(201, 164, 92, 0.85)');
  grad.addColorStop(1.0, 'rgba(201, 164, 92, 0.0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
}

interface SealPalette {
  outerDark: string;
  bodyBase: string;
  bodyHighlight: string;
  rimDark: string;
  emblemLight: string;
  emblemShadow: string;
}

function drawWaxSealBase(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  palette: SealPalette,
  seed: number,
  isGrand: boolean,
): { cx: number; cy: number; innerR: number } {
  const rng = createRng(seed);
  const cx = w * 0.5;
  const cy = h * 0.5;
  const baseR = w * (isGrand ? 0.43 : 0.415);

  ctx.clearRect(0, 0, w, h);

  // Build organic wavy wax drip edge
  const blobPath = (radiusScale: number, ox = 0, oy = 0) => {
    const lobes = isGrand ? 22 : 16;
    const steps = 64;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const wobble =
        Math.sin(a * lobes * 0.25 + seed * 0.3) * 0.032 +
        Math.sin(a * 5 + seed * 1.1) * 0.044 +
        Math.cos(a * 9 - seed * 0.7) * 0.022 +
        (a > 0.7 && a < 1.9 ? 0.036 * Math.sin((a - 0.7) * 2.5) : 0);
      const r = baseR * radiusScale * (1 + wobble);
      const px = cx + ox + Math.cos(a) * r;
      const py = cy + oy + Math.sin(a) * r;
      if (i === 0) {
        ctx.moveTo(px, py);
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.closePath();
  };

  // Contact drop shadow
  blobPath(1.03, 0, 4.5);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
  ctx.fill();

  // Outer wax lip body
  blobPath(1.0);
  const outerGrad = ctx.createRadialGradient(
    cx - baseR * 0.28,
    cy - baseR * 0.32,
    baseR * 0.08,
    cx,
    cy,
    baseR * 1.14,
  );
  outerGrad.addColorStop(0.0, palette.bodyHighlight);
  outerGrad.addColorStop(0.45, palette.bodyBase);
  outerGrad.addColorStop(0.84, palette.rimDark);
  outerGrad.addColorStop(1.0, palette.outerDark);
  ctx.fillStyle = outerGrad;
  ctx.fill();

  // Specular melted ridge along top-left
  ctx.save();
  blobPath(0.95);
  ctx.strokeStyle = 'rgba(255, 226, 184, 0.28)';
  ctx.lineWidth = isGrand ? 3.5 : 2.5;
  ctx.stroke();
  ctx.restore();

  // Tiny glossy wax droplets around the fringe
  const drips = isGrand ? 7 : 5;
  for (let i = 0; i < drips; i++) {
    const a = rng() * Math.PI * 2;
    const dist = baseR * (0.94 + rng() * 0.08);
    const dr = (isGrand ? 2.8 : 2.0) + rng() * 2.2;
    ctx.fillStyle = palette.rimDark;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * dist, cy + Math.sin(a) * dist, dr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Recessed stamped circular inner ring
  const innerR = baseR * 0.72;
  ctx.beginPath();
  ctx.arc(cx, cy, innerR + 2.5, 0, Math.PI * 2);
  ctx.strokeStyle = palette.outerDark;
  ctx.lineWidth = isGrand ? 5 : 3.5;
  ctx.stroke();

  const innerGrad = ctx.createRadialGradient(
    cx + innerR * 0.22,
    cy + innerR * 0.26,
    innerR * 0.06,
    cx,
    cy,
    innerR,
  );
  innerGrad.addColorStop(0.0, palette.bodyBase);
  innerGrad.addColorStop(0.75, palette.rimDark);
  innerGrad.addColorStop(1.0, palette.outerDark);
  ctx.fillStyle = innerGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
  ctx.fill();

  // Beaded inner rim
  ctx.strokeStyle = palette.emblemLight;
  ctx.lineWidth = isGrand ? 1.8 : 1.3;
  ctx.beginPath();
  ctx.arc(cx, cy, innerR - 3, 0, Math.PI * 2);
  ctx.stroke();

  const beadCount = isGrand ? 36 : 24;
  ctx.fillStyle = palette.emblemLight;
  for (let i = 0; i < beadCount; i++) {
    const a = (i / beadCount) * Math.PI * 2;
    const bx = cx + Math.cos(a) * (innerR - 6.5);
    const by = cy + Math.sin(a) * (innerR - 6.5);
    ctx.beginPath();
    ctx.arc(bx, by, isGrand ? 1.35 : 0.95, 0, Math.PI * 2);
    ctx.fill();
  }

  return { cx, cy, innerR };
}

function drawSealAdmit(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  includeEmblem = true,
): void {
  const pal: SealPalette = {
    outerDark: '#0B2329',
    bodyBase: PALETTE.TEAL,
    bodyHighlight: '#328291',
    rimDark: '#14414A',
    emblemLight: PALETTE.GOLD,
    emblemShadow: '#081A1F',
  };
  const { cx, cy } = drawWaxSealBase(ctx, w, h, pal, 101, false);
  if (!includeEmblem) {
    return;
  }

  const drawEmblem = (ox: number, oy: number, color: string) => {
    ctx.save();
    ctx.translate(cx + ox, cy + oy);
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Crescent cradling key
    ctx.beginPath();
    ctx.arc(-2, -1, 16, 0.55, Math.PI * 2 - 0.55, false);
    ctx.arc(3.5, -1, 12.2, Math.PI * 2 - 0.72, 0.72, true);
    ctx.closePath();
    ctx.fill();

    // Ornate Ottoman key diagonal inside crescent
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-4, 11);
    ctx.lineTo(10, -10);
    ctx.stroke();

    // Key bow ring
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(-6, 13, 4.5, 0, Math.PI * 2);
    ctx.stroke();

    // Key wards
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(8, -7);
    ctx.lineTo(13, -3);
    ctx.moveTo(5.5, -3.5);
    ctx.lineTo(9.5, 0);
    ctx.stroke();

    ctx.restore();
  };

  drawEmblem(1.4, 1.8, pal.emblemShadow);
  drawEmblem(0, 0, pal.emblemLight);
}

function drawSealDismiss(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  includeEmblem = true,
): void {
  const pal: SealPalette = {
    outerDark: '#0E0B10',
    bodyBase: '#332C3B',
    bodyHighlight: '#50465C',
    rimDark: '#201B26',
    emblemLight: PALETTE.GOLD,
    emblemShadow: '#0E0B10',
  };
  const { cx, cy } = drawWaxSealBase(ctx, w, h, pal, 202, false);
  if (!includeEmblem) {
    return;
  }

  const drawEmblem = (ox: number, oy: number, color: string) => {
    ctx.save();
    ctx.translate(cx + ox, cy + oy);
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Stylized open warding palm + chevron
    ctx.beginPath();
    ctx.moveTo(-10, 12);
    ctx.quadraticCurveTo(-12, 1, -10, -4);
    ctx.lineTo(-10, -11);
    ctx.lineTo(-6, -11);
    ctx.lineTo(-6, -3);
    ctx.lineTo(-4.5, -15);
    ctx.lineTo(-0.5, -15);
    ctx.lineTo(0.2, -3);
    ctx.lineTo(2, -16);
    ctx.lineTo(6, -16);
    ctx.lineTo(6.5, -2.5);
    ctx.lineTo(9, -12);
    ctx.lineTo(12.5, -11.5);
    ctx.lineTo(11, 2);
    ctx.quadraticCurveTo(10, 12, 2, 14);
    ctx.quadraticCurveTo(-6, 15, -10, 12);
    ctx.closePath();
    ctx.fill();

    // Warding arched chevron underneath
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-14, 15);
    ctx.lineTo(0, 21);
    ctx.lineTo(14, 15);
    ctx.stroke();

    ctx.restore();
  };

  drawEmblem(1.4, 1.8, pal.emblemShadow);
  drawEmblem(0, 0, pal.emblemLight);
}

function drawSealGuards(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  includeEmblem = true,
): void {
  const pal: SealPalette = {
    outerDark: '#26080E',
    bodyBase: PALETTE.RUBY,
    bodyHighlight: '#9A3142',
    rimDark: '#49121B',
    emblemLight: PALETTE.GOLD,
    emblemShadow: '#1A0509',
  };
  const { cx, cy } = drawWaxSealBase(ctx, w, h, pal, 303, false);
  if (!includeEmblem) {
    return;
  }

  const drawScimitar = (flipX: number, color: string) => {
    ctx.save();
    ctx.scale(flipX, 1);
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-11, 10);
    ctx.quadraticCurveTo(-4, -2, 13, -15);
    ctx.quadraticCurveTo(8, -1, -7, 13);
    ctx.closePath();
    ctx.fill();

    // Crossguard
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-14, 7);
    ctx.lineTo(-4, 16);
    ctx.stroke();

    // Hilt grip
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-9.5, 11.5);
    ctx.lineTo(-15.5, 17);
    ctx.stroke();
    ctx.restore();
  };

  const drawEmblem = (ox: number, oy: number, color: string) => {
    ctx.save();
    ctx.translate(cx + ox, cy + oy);
    drawScimitar(1, color);
    drawScimitar(-1, color);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, -13, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  drawEmblem(1.4, 1.8, pal.emblemShadow);
  drawEmblem(0, 0, pal.emblemLight);
}

function drawSealBegin(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const pal: SealPalette = {
    outerDark: '#26080E',
    bodyBase: PALETTE.RUBY,
    bodyHighlight: '#9A3142',
    rimDark: '#49121B',
    emblemLight: PALETTE.GOLD,
    emblemShadow: '#1A0509',
  };
  const { cx, cy } = drawWaxSealBase(ctx, w, h, pal, 777, true);

  // Inner second fine ring
  ctx.strokeStyle = 'rgba(201, 164, 92, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, cy, 35, 0, Math.PI * 2);
  ctx.stroke();

  const drawCrest = (ox: number, oy: number, color: string) => {
    ctx.save();
    ctx.translate(cx + ox, cy + oy);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;

    // 8-point Ottoman Seljuk star (two overlapped rotated squares)
    for (const rot of [0, Math.PI / 4]) {
      ctx.save();
      ctx.rotate(rot);
      ctx.lineWidth = 2.4;
      ctx.strokeRect(-18, -18, 36, 36);
      ctx.restore();
    }

    // Inner crescent & flame star
    ctx.beginPath();
    ctx.arc(0, 1, 10.5, 0.55, Math.PI * 2 - 0.55, false);
    ctx.arc(3.8, 1, 8.1, Math.PI * 2 - 0.72, 0.72, true);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 - Math.PI * 0.5;
      const r = i % 2 === 0 ? 4.8 : 2.1;
      const sx = 6 + Math.cos(a) * r;
      const sy = -2 + Math.sin(a) * r;
      if (i === 0) {
        ctx.moveTo(sx, sy);
      } else {
        ctx.lineTo(sx, sy);
      }
    }
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  };

  drawCrest(1.6, 2.0, pal.emblemShadow);
  drawCrest(0, 0, pal.emblemLight);
}

function drawLedgerBookIcon(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.clearRect(0, 0, w, h);

  // Drop shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillRect(14, 13, 78, 86);

  // Hanging crimson silk ribbon bookmark behind bottom edge
  ctx.fillStyle = PALETTE.RUBY;
  ctx.beginPath();
  ctx.moveTo(46, 86);
  ctx.lineTo(57, 86);
  ctx.lineTo(57, 105);
  ctx.lineTo(51.5, 99);
  ctx.lineTo(46, 105);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(201, 164, 92, 0.5)';
  ctx.lineWidth = 0.8;
  ctx.stroke();

  // Parchment page block along right & bottom
  ctx.fillStyle = PALETTE.PARCHMENT;
  ctx.fillRect(20, 12, 68, 82);
  ctx.strokeStyle = 'rgba(74, 61, 54, 0.42)';
  ctx.lineWidth = 1;
  for (let i = 1; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(82 + i * 1.8, 13);
    ctx.lineTo(82 + i * 1.8, 91);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(18, 88 + i * 1.8);
    ctx.lineTo(86, 88 + i * 1.8);
    ctx.stroke();
  }

  // Bordo leather folio cover
  const coverGrad = ctx.createLinearGradient(12, 8, 82, 90);
  coverGrad.addColorStop(0.0, '#6E1E2A');
  coverGrad.addColorStop(0.45, '#4A131C');
  coverGrad.addColorStop(1.0, '#26090F');
  ctx.fillStyle = coverGrad;
  ctx.fillRect(11, 8, 72, 82);

  // Dark spine wrap + raised bands
  ctx.fillStyle = '#1A070B';
  ctx.fillRect(11, 8, 11, 82);
  ctx.strokeStyle = 'rgba(201, 164, 92, 0.48)';
  ctx.lineWidth = 1.6;
  for (const by of [20, 40, 60, 78]) {
    ctx.beginPath();
    ctx.moveTo(11, by);
    ctx.lineTo(22, by);
    ctx.stroke();
  }

  // Tooled gilt border
  ctx.strokeStyle = PALETTE.GOLD;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(25, 14, 53, 70);
  ctx.strokeStyle = 'rgba(201, 164, 92, 0.48)';
  ctx.lineWidth = 1;
  ctx.strokeRect(28, 17, 47, 64);

  // Gold corner clasps
  const drawCorner = (x: number, y: number, sx: number, sy: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sx, sy);
    ctx.fillStyle = PALETTE.GOLD;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(12, 0);
    ctx.lineTo(0, 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#26090F';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.restore();
  };
  drawCorner(83, 8, -1, 1);
  drawCorner(83, 90, -1, -1);

  // Central embossed tughra-inspired geometric rosette medallion
  const mcx = 51.5;
  const mcy = 49;
  ctx.save();
  ctx.translate(mcx, mcy);
  ctx.fillStyle = '#26090F';
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.GOLD;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  for (const rot of [0, Math.PI / 4]) {
    ctx.save();
    ctx.rotate(rot);
    ctx.strokeStyle = PALETTE.GOLD;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-9, -9, 18, 18);
    ctx.restore();
  }
  ctx.fillStyle = PALETTE.PARCHMENT;
  ctx.beginPath();
  ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Subtle gold clasp tab on fore-edge
  ctx.fillStyle = PALETTE.GOLD;
  ctx.fillRect(78, 44, 11, 10);
  ctx.strokeStyle = '#26090F';
  ctx.lineWidth = 1;
  ctx.strokeRect(78, 44, 11, 10);
  ctx.fillStyle = PALETTE.PARCHMENT;
  ctx.beginPath();
  ctx.arc(82.5, 49, 2, 0, Math.PI * 2);
  ctx.fill();
}

interface PortraitConfig {
  seed: number;
  bgTint: string;
  cloakOuter: string;
  cloakMid: string;
  cloakShadow: string;
  headscarf: string;
  headscarfLight: string;
  collarColor: string;
  skinBase: string;
  skinShadow: string;
  skinLight: string;
  irisColor: string;
  irisRim: string;
  lipColor: string;
  browSlope: number;
  hasLeftCheekMole?: boolean;
  eyeNormY?: number;
  neckNormY?: number;
  handNormY?: number;
  sleeveNormX?: number;
  sleeveNormY?: number;
  drawSpecialClues: (ctx: CanvasRenderingContext2D, w: number, h: number, rng: () => number) => void;
}

function drawEngravedEye(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  side: -1 | 1,
  irisColor: string,
  irisRim: string,
  browSlope: number,
): void {
  // Deep socket shadow
  const sock = ctx.createRadialGradient(cx, cy - 2, 2, cx, cy, 24);
  sock.addColorStop(0.0, 'rgba(18, 10, 8, 0.45)');
  sock.addColorStop(1.0, 'rgba(18, 10, 8, 0)');
  ctx.fillStyle = sock;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 24, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Almond eye aperture
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - 14.5 * side, cy + 1.5);
  ctx.quadraticCurveTo(cx, cy - 9.2, cx + 14.5 * side, cy + 0.5);
  ctx.quadraticCurveTo(cx, cy + 7.2, cx - 14.5 * side, cy + 1.5);
  ctx.closePath();

  // Shaded ivory sclera
  ctx.fillStyle = '#C8BEA8';
  ctx.fill();
  ctx.clip();

  // Upper lid cast shadow
  const lidShadow = ctx.createLinearGradient(0, cy - 8, 0, cy + 2);
  lidShadow.addColorStop(0.0, 'rgba(20, 12, 10, 0.55)');
  lidShadow.addColorStop(1.0, 'rgba(20, 12, 10, 0)');
  ctx.fillStyle = lidShadow;
  ctx.fillRect(cx - 16, cy - 9, 32, 11);

  // Iris with distinct character pigment
  const irR = 6.3;
  const ig = ctx.createRadialGradient(cx - 1.5, cy - 1.2, 0.8, cx, cy, irR);
  ig.addColorStop(0.0, irisColor);
  ig.addColorStop(0.75, irisColor);
  ig.addColorStop(1.0, irisRim);
  ctx.fillStyle = ig;
  ctx.beginPath();
  ctx.arc(cx, cy - 0.3, irR, 0, Math.PI * 2);
  ctx.fill();

  // Subtle iris radial striations
  ctx.strokeStyle = 'rgba(255, 240, 210, 0.16)';
  ctx.lineWidth = 0.6;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 2.2, cy - 0.3 + Math.sin(a) * 2.2);
    ctx.lineTo(cx + Math.cos(a) * 5.6, cy - 0.3 + Math.sin(a) * 5.6);
    ctx.stroke();
  }

  // Pupil & candlelight catchlight
  ctx.fillStyle = '#090606';
  ctx.beginPath();
  ctx.arc(cx, cy - 0.3, 2.75, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FCE6B2';
  ctx.beginPath();
  ctx.arc(cx - 1.9, cy - 2.1, 1.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Inked lashes / upper lid crease
  ctx.strokeStyle = '#150D0B';
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(cx - 15 * side, cy + 1.5);
  ctx.quadraticCurveTo(cx, cy - 9.6, cx + 15 * side, cy + 0.5);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(38, 22, 18, 0.65)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx - 12 * side, cy - 4.2);
  ctx.quadraticCurveTo(cx, cy - 12.2, cx + 13 * side, cy - 3.6);
  ctx.stroke();

  // Sculpted dark eyebrow
  ctx.strokeStyle = '#1D1310';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 15.5 * side, cy - 11.5 - browSlope);
  ctx.quadraticCurveTo(cx + 1 * side, cy - 17.5, cx + 16.5 * side, cy - 10.5 + browSlope * 0.5);
  ctx.stroke();
}

function drawHandShape(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scaleX: number,
  skinBase: string,
  skinShadow: string,
  skinLight: string,
  powderDust = false,
  inkStain = false,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scaleX, 1);

  // Hand silhouette
  ctx.beginPath();
  ctx.moveTo(-40, 2);
  ctx.quadraticCurveTo(-22, -16, -2, -18);
  ctx.quadraticCurveTo(18, -19, 34, -10);
  ctx.quadraticCurveTo(42, -5, 42, 0);
  ctx.quadraticCurveTo(38, 5, 29, 3);
  ctx.quadraticCurveTo(37, 8, 34, 14);
  ctx.quadraticCurveTo(26, 17, 16, 12);
  ctx.quadraticCurveTo(25, 19, 20, 24);
  ctx.quadraticCurveTo(10, 25, 2, 18);
  ctx.quadraticCurveTo(8, 25, 2, 29);
  ctx.quadraticCurveTo(-16, 26, -34, 16);
  ctx.closePath();

  const hg = ctx.createLinearGradient(-20, -18, 20, 28);
  hg.addColorStop(0.0, skinLight);
  hg.addColorStop(0.5, skinBase);
  hg.addColorStop(1.0, skinShadow);
  ctx.fillStyle = hg;
  ctx.fill();
  ctx.strokeStyle = 'rgba(28, 16, 12, 0.72)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Subtle finger parting creases & knuckles
  ctx.strokeStyle = 'rgba(54, 34, 24, 0.55)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(8, -10);
  ctx.quadraticCurveTo(20, -6, 29, 3);
  ctx.moveTo(4, -2);
  ctx.quadraticCurveTo(14, 3, 21, 12);
  ctx.moveTo(-1, 6);
  ctx.quadraticCurveTo(8, 11, 12, 18);
  ctx.stroke();

  // Nails (4 visible fingertips)
  const nails: Array<[number, number, number]> = [
    [35, -3.5, 0.15],
    [30, 10, 0.25],
    [18, 20, 0.35],
    [2, 25, 0.42],
  ];
  for (const [nx, ny, rot] of nails) {
    ctx.save();
    ctx.translate(nx, ny);
    ctx.rotate(rot);
    ctx.fillStyle = '#D5BEAB';
    ctx.strokeStyle = 'rgba(54, 34, 24, 0.6)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.2, 3.0, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Leyla clue: pale green toxic powder dusting under the fingernails
    if (powderDust) {
      ctx.fillStyle = 'rgba(138, 196, 152, 0.95)';
      ctx.beginPath();
      ctx.arc(3.8, 0.4, 3.0, -Math.PI * 0.6, Math.PI * 0.6);
      ctx.fill();
      ctx.fillStyle = 'rgba(196, 232, 200, 0.78)';
      ctx.beginPath();
      ctx.arc(2.5, -1.6, 1.8, 0, Math.PI * 2);
      ctx.arc(4.8, 1.8, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Mihrimah clue: dark iron-gall ink smudges along fingertips & inner knuckle
  if (inkStain) {
    ctx.fillStyle = 'rgba(20, 18, 28, 0.78)';
    ctx.beginPath();
    ctx.ellipse(31, -4, 7.5, 4.4, 0.2, 0, Math.PI * 2);
    ctx.ellipse(25, 11, 8.2, 4.8, 0.35, 0, Math.PI * 2);
    ctx.ellipse(12, 20, 6.2, 3.8, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(42, 36, 52, 0.45)';
    ctx.beginPath();
    ctx.ellipse(17, 1, 6.5, 4.5, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawChiaroscuroPortrait(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cfg: PortraitConfig,
): void {
  const rng = createRng(cfg.seed);
  const cx = w * 0.5;
  const eyeY = h * (cfg.eyeNormY ?? 0.25);
  const neckY = h * (cfg.neckNormY ?? 0.48);

  // Dark chiaroscuro chamber niche background
  const bg = ctx.createRadialGradient(cx, eyeY + 18, 26, cx, h * 0.48, h * 0.68);
  bg.addColorStop(0.0, cfg.bgTint);
  bg.addColorStop(0.48, '#171112');
  bg.addColorStop(1.0, PALETTE.SHADOW);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle background copperplate hatch
  drawCopperplateHatching(ctx, 0, 0, w, h, 6, 0.62, 'rgba(227, 164, 59, 0.032)', 0.9, rng);
  drawCopperplateHatching(ctx, 0, 0, w, h, 8, -0.58, 'rgba(0, 0, 0, 0.22)', 1.1, rng);

  // Outer headscarf / shawl draped behind shoulders
  ctx.beginPath();
  ctx.moveTo(cx, 12);
  ctx.bezierCurveTo(cx - 96, 16, cx - 122, 118, cx - 146, 206);
  ctx.lineTo(cx - 178, h);
  ctx.lineTo(cx + 178, h);
  ctx.lineTo(cx + 146, 206);
  ctx.bezierCurveTo(cx + 122, 118, cx + 96, 16, cx, 12);
  ctx.closePath();

  const shawlGrad = ctx.createLinearGradient(cx - 140, 20, cx + 140, 240);
  shawlGrad.addColorStop(0.0, cfg.headscarfLight);
  shawlGrad.addColorStop(0.28, cfg.headscarf);
  shawlGrad.addColorStop(0.75, cfg.cloakShadow);
  shawlGrad.addColorStop(1.0, '#0C0809');
  ctx.fillStyle = shawlGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.72)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Warm rim light kissing left edge of hood/veil
  ctx.strokeStyle = 'rgba(227, 164, 59, 0.26)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(cx - 4, 18);
  ctx.bezierCurveTo(cx - 90, 24, cx - 118, 120, cx - 142, 205);
  ctx.stroke();

  // Kaftan torso & sloped shoulders
  ctx.beginPath();
  ctx.moveTo(cx - 176, h);
  ctx.quadraticCurveTo(cx - 168, 224, cx - 64, 178);
  ctx.lineTo(cx + 64, 178);
  ctx.quadraticCurveTo(cx + 168, 224, cx + 176, h);
  ctx.closePath();

  const cloakGrad = ctx.createLinearGradient(cx - 165, 190, cx + 165, 380);
  cloakGrad.addColorStop(0.0, cfg.cloakOuter);
  cloakGrad.addColorStop(0.45, cfg.cloakMid);
  cloakGrad.addColorStop(1.0, cfg.cloakShadow);
  ctx.fillStyle = cloakGrad;
  ctx.fill();

  // Deep engraved fabric folds
  drawCopperplateHatching(ctx, cx - 170, 190, 340, h - 190, 7, 0.44, 'rgba(0, 0, 0, 0.26)', 1.1, rng);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.lineWidth = 3;
  for (const [fx1, fy1, fx2, fy2] of [
    [cx - 88, 206, cx - 120, 398],
    [cx + 88, 206, cx + 120, 398],
    [cx - 48, 240, cx - 68, 390],
    [cx + 48, 240, cx + 68, 390],
  ]) {
    ctx.beginPath();
    ctx.moveTo(fx1, fy1);
    ctx.quadraticCurveTo((fx1 + fx2) * 0.5 - 8, (fy1 + fy2) * 0.5, fx2, fy2);
    ctx.stroke();
  }

  // Neck & collarbone
  ctx.beginPath();
  ctx.moveTo(cx - 27, eyeY + 46);
  ctx.lineTo(cx - 32, neckY + 12);
  ctx.quadraticCurveTo(cx, neckY + 26, cx + 32, neckY + 12);
  ctx.lineTo(cx + 27, eyeY + 46);
  ctx.closePath();

  const neckGrad = ctx.createLinearGradient(cx - 32, eyeY + 50, cx + 32, neckY + 18);
  neckGrad.addColorStop(0.0, cfg.skinLight);
  neckGrad.addColorStop(0.45, cfg.skinBase);
  neckGrad.addColorStop(1.0, cfg.skinShadow);
  ctx.fillStyle = neckGrad;
  ctx.fill();

  // Deep shadow cast beneath chin onto throat
  const chinShadow = ctx.createLinearGradient(cx, eyeY + 44, cx, eyeY + 78);
  chinShadow.addColorStop(0.0, 'rgba(18, 9, 8, 0.72)');
  chinShadow.addColorStop(1.0, 'rgba(18, 9, 8, 0.0)');
  ctx.fillStyle = chinShadow;
  ctx.fillRect(cx - 30, eyeY + 42, 60, 38);

  // Inner linen/silk collar framing throat
  ctx.beginPath();
  ctx.moveTo(cx - 48, 174);
  ctx.quadraticCurveTo(cx - 30, neckY + 16, cx, neckY + 24);
  ctx.quadraticCurveTo(cx + 30, neckY + 16, cx + 48, 174);
  ctx.lineTo(cx + 66, 206);
  ctx.quadraticCurveTo(cx, neckY + 62, cx - 66, 206);
  ctx.closePath();
  ctx.fillStyle = cfg.collarColor;
  ctx.fill();
  ctx.strokeStyle = 'rgba(227, 164, 59, 0.42)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Sculpted kaftan lapel V down chest
  ctx.beginPath();
  ctx.moveTo(cx - 42, neckY + 20);
  ctx.lineTo(cx, neckY + 98);
  ctx.lineTo(cx + 42, neckY + 20);
  ctx.strokeStyle = 'rgba(227, 164, 59, 0.34)';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Face oval inside hood
  ctx.beginPath();
  ctx.moveTo(cx, eyeY - 62);
  ctx.bezierCurveTo(cx - 56, eyeY - 58, cx - 62, eyeY - 4, cx - 44, eyeY + 38);
  ctx.quadraticCurveTo(cx - 24, eyeY + 64, cx, eyeY + 66);
  ctx.quadraticCurveTo(cx + 24, eyeY + 64, cx + 44, eyeY + 38);
  ctx.bezierCurveTo(cx + 62, eyeY - 4, cx + 56, eyeY - 58, cx, eyeY - 62);
  ctx.closePath();

  const faceGrad = ctx.createLinearGradient(cx - 56, eyeY - 22, cx + 54, eyeY + 42);
  faceGrad.addColorStop(0.0, cfg.skinLight);
  faceGrad.addColorStop(0.38, cfg.skinBase);
  faceGrad.addColorStop(0.76, cfg.skinShadow);
  faceGrad.addColorStop(1.0, '#2B1B16');
  ctx.fillStyle = faceGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(24, 14, 12, 0.6)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Right-cheek engraving hatch shadow
  drawCopperplateHatching(ctx, cx + 12, eyeY - 26, 46, 86, 4.4, 0.72, 'rgba(32, 18, 14, 0.24)', 0.85, rng);

  // Inner hood drape framing forehead & cheeks
  ctx.fillStyle = cfg.headscarf;
  ctx.beginPath();
  ctx.moveTo(cx - 64, eyeY + 4);
  ctx.bezierCurveTo(cx - 60, eyeY - 66, cx - 18, eyeY - 76, cx, eyeY - 56);
  ctx.bezierCurveTo(cx + 18, eyeY - 76, cx + 60, eyeY - 66, cx + 64, eyeY + 4);
  ctx.lineTo(cx + 76, eyeY - 12);
  ctx.bezierCurveTo(cx + 72, eyeY - 82, cx - 72, eyeY - 82, cx - 76, eyeY - 12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(227, 164, 59, 0.34)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Nose bridge highlight & shaded nostril wing
  ctx.strokeStyle = 'rgba(255, 232, 198, 0.38)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(cx - 3.5, eyeY + 1);
  ctx.quadraticCurveTo(cx - 4.5, eyeY + 16, cx - 2.5, eyeY + 25);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(42, 22, 18, 0.62)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx + 2, eyeY + 2);
  ctx.quadraticCurveTo(cx + 6, eyeY + 18, cx + 10, eyeY + 26);
  ctx.quadraticCurveTo(cx + 4, eyeY + 30, cx, eyeY + 29);
  ctx.quadraticCurveTo(cx - 5, eyeY + 30, cx - 9, eyeY + 26);
  ctx.stroke();

  // Lips
  ctx.fillStyle = cfg.lipColor;
  ctx.beginPath();
  ctx.moveTo(cx - 17, eyeY + 42);
  ctx.quadraticCurveTo(cx - 6, eyeY + 37, cx, eyeY + 39);
  ctx.quadraticCurveTo(cx + 6, eyeY + 37, cx + 17, eyeY + 42);
  ctx.quadraticCurveTo(cx, eyeY + 49, cx - 17, eyeY + 42);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(28, 12, 12, 0.72)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(cx - 18, eyeY + 42);
  ctx.quadraticCurveTo(cx, eyeY + 43.2, cx + 18, eyeY + 42);
  ctx.stroke();

  // Dilruba subtle beauty mole on her anatomical left cheek (viewer's right)
  if (cfg.hasLeftCheekMole) {
    ctx.fillStyle = '#2B1612';
    ctx.beginPath();
    ctx.arc(cx + 26, eyeY + 26, 2.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pair of expressive engraved eyes centered at eyeY
  drawEngravedEye(ctx, cx - 23.5, eyeY, 1, cfg.irisColor, cfg.irisRim, cfg.browSlope);
  drawEngravedEye(ctx, cx + 23.5, eyeY, -1, cfg.irisColor, cfg.irisRim, cfg.browSlope);

  // Foreground draped left sleeve emerging at sleeveNormX, sleeveNormY
  const sX = w * (cfg.sleeveNormX ?? 0.24);
  const sY = h * (cfg.sleeveNormY ?? 0.6);

  ctx.beginPath();
  ctx.moveTo(cx - 156, h);
  ctx.quadraticCurveTo(cx - 144, sY - 24, sX - 18, sY - 12);
  ctx.quadraticCurveTo(sX + 36, sY + 2, sX + 64, h * (cfg.handNormY ?? 0.76) - 8);
  ctx.lineTo(cx - 24, h);
  ctx.closePath();

  const sleeveGrad = ctx.createLinearGradient(sX - 40, sY - 20, sX + 55, sY + 60);
  sleeveGrad.addColorStop(0.0, cfg.cloakOuter);
  sleeveGrad.addColorStop(0.58, cfg.cloakMid);
  sleeveGrad.addColorStop(1.0, cfg.cloakShadow);
  ctx.fillStyle = sleeveGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.72)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Foreground right sleeve sweeping symmetrically
  ctx.beginPath();
  ctx.moveTo(cx + 156, h);
  ctx.quadraticCurveTo(cx + 144, sY - 20, cx + 104, sY - 8);
  ctx.quadraticCurveTo(cx + 66, sY + 8, cx + 24, h * (cfg.handNormY ?? 0.76) - 6);
  ctx.lineTo(cx + 18, h);
  ctx.closePath();
  ctx.fillStyle = cfg.cloakShadow;
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.72)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Visitor-specific clues & hands rendered cleanly at exact zone positions
  cfg.drawSpecialClues(ctx, w, h, rng);

  // Subtle heavy engraving vignette around portrait border
  const pVig = ctx.createRadialGradient(cx, h * 0.36, 92, cx, h * 0.5, h * 0.62);
  pVig.addColorStop(0.0, 'rgba(0, 0, 0, 0)');
  pVig.addColorStop(0.68, 'rgba(8, 5, 6, 0.24)');
  pVig.addColorStop(1.0, 'rgba(8, 5, 6, 0.76)');
  ctx.fillStyle = pVig;
  ctx.fillRect(0, 0, w, h);
}

function drawLeylaPortrait(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  drawChiaroscuroPortrait(ctx, w, h, {
    seed: 1101,
    bgTint: '#1D2926',
    cloakOuter: '#243C36',
    cloakMid: '#182925',
    cloakShadow: '#0E1715',
    headscarf: '#1C2D29',
    headscarfLight: '#334E46',
    collarColor: '#C2B299',
    skinBase: '#C8A98E',
    skinShadow: '#7A5F4D',
    skinLight: '#DEC5A8',
    irisColor: '#4F8A64',
    irisRim: '#1B3A26',
    lipColor: '#8B544E',
    browSlope: 1.5,
    eyeNormY: 0.25,
    neckNormY: 0.48,
    handNormY: 0.76,
    sleeveNormX: 0.24,
    sleeveNormY: 0.6,
    drawSpecialClues: (c, width, height) => {
      const cuffX = width * 0.24;
      const cuffY = height * 0.6;
      const handX = width * 0.5;
      const handY = height * 0.76;

      // Subtle cold steel dagger hilt glint peeking from left sleeve cuff (0.24, 0.60)
      c.save();
      c.translate(cuffX, cuffY);
      c.rotate(-0.42);
      // Dark horn grip inside sleeve shadow
      c.fillStyle = '#1E1512';
      c.fillRect(-10, -24, 14, 24);
      // Brass pommel band
      c.fillStyle = '#8F6A30';
      c.fillRect(-11, -24, 16, 4);
      // Cold steel crossguard & peeking blade spine glint
      const steel = c.createLinearGradient(-16, -2, 16, 6);
      steel.addColorStop(0.0, '#4E5C66');
      steel.addColorStop(0.5, '#D4E2EA');
      steel.addColorStop(1.0, '#3D4850');
      c.fillStyle = steel;
      c.fillRect(-17, -2, 28, 5);
      c.beginPath();
      c.moveTo(-8, 3);
      c.lineTo(1, 3);
      c.lineTo(-4, 21);
      c.closePath();
      c.fill();
      c.strokeStyle = 'rgba(232, 245, 255, 0.75)';
      c.lineWidth = 1.1;
      c.beginPath();
      c.moveTo(-6, 4);
      c.lineTo(-4, 18);
      c.stroke();
      c.restore();

      // Draped dark damp cuff edge
      c.strokeStyle = '#0B1210';
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(cuffX - 24, cuffY + 12);
      c.quadraticCurveTo(cuffX, cuffY - 2, cuffX + 26, cuffY + 16);
      c.stroke();

      // Pale hands crossed at (0.50, 0.76) with distinct green powder under fingernails
      drawHandShape(c, handX + 12, handY + 4, -1, '#C4A58C', '#745947', '#DEC5AA', true, false);
      drawHandShape(c, handX - 10, handY - 6, 1, '#C8A98E', '#7A5F4D', '#E4CCB2', true, false);
    },
  });
}

function drawDilrubaPortrait(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  drawChiaroscuroPortrait(ctx, w, h, {
    seed: 2202,
    bgTint: '#332219',
    cloakOuter: '#5E3B25',
    cloakMid: '#3F2719',
    cloakShadow: '#1D120D',
    headscarf: '#593B28',
    headscarfLight: '#8C623D',
    collarColor: '#D6C29C',
    skinBase: '#CAA07C',
    skinShadow: '#7D583F',
    skinLight: '#E1C09E',
    irisColor: '#7A4E2A',
    irisRim: '#311B0C',
    lipColor: '#98564B',
    browSlope: -0.5,
    hasLeftCheekMole: true,
    eyeNormY: 0.25,
    neckNormY: 0.48,
    handNormY: 0.76,
    sleeveNormX: 0.24,
    sleeveNormY: 0.6,
    drawSpecialClues: (c, width, height) => {
      const cuffX = width * 0.24;
      const cuffY = height * 0.6;
      const handX = width * 0.5;
      const handY = height * 0.76;

      // Clean embroidered gilt sleeve cuff at (0.24, 0.60)
      c.save();
      c.translate(cuffX, cuffY);
      c.rotate(0.28);
      c.fillStyle = '#332016';
      c.fillRect(-26, -8, 52, 16);
      c.strokeStyle = PALETTE.AMBER;
      c.lineWidth = 1.6;
      c.strokeRect(-26, -8, 52, 16);
      // Clean chain-stitch floral lozenges
      c.fillStyle = '#E8BE6B';
      for (let lx = -16; lx <= 16; lx += 10.5) {
        c.beginPath();
        c.moveTo(lx, -5);
        c.lineTo(lx + 4, 0);
        c.lineTo(lx, 5);
        c.lineTo(lx - 4, 0);
        c.closePath();
        c.fill();
      }
      c.restore();

      // Chased brass pomegranate sherbet goblet held cleanly at (0.50, 0.76)
      c.save();
      c.translate(handX, handY - 8);
      // Stem & base
      const brass = c.createLinearGradient(-22, 0, 22, 0);
      brass.addColorStop(0.0, '#6E4C1B');
      brass.addColorStop(0.35, '#E3A43B');
      brass.addColorStop(0.65, '#B8842E');
      brass.addColorStop(1.0, '#4E3411');
      c.fillStyle = brass;
      c.beginPath();
      c.ellipse(0, 32, 16, 4.5, 0, 0, Math.PI * 2);
      c.fill();
      c.fillRect(-3.5, 8, 7, 24);
      // Goblet bowl
      c.beginPath();
      c.moveTo(-21, -24);
      c.quadraticCurveTo(-24, 6, 0, 12);
      c.quadraticCurveTo(24, 6, 21, -24);
      c.closePath();
      c.fill();
      c.strokeStyle = '#38220A';
      c.lineWidth = 1.4;
      c.stroke();
      // Deep ruby pomegranate sherbet inside rim
      c.fillStyle = '#6A141C';
      c.beginPath();
      c.ellipse(0, -24, 21, 5.5, 0, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#E8C06D';
      c.lineWidth = 1.6;
      c.stroke();
      c.fillStyle = 'rgba(255, 224, 172, 0.45)';
      c.beginPath();
      c.ellipse(-6, -24, 6, 1.5, 0, 0, Math.PI * 2);
      c.fill();
      // Engraved pomegranate motif band
      c.strokeStyle = 'rgba(48, 28, 8, 0.55)';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(-18, -9);
      c.quadraticCurveTo(0, -2, 18, -9);
      c.stroke();
      c.restore();

      // Spotless hands gently cradling the goblet
      drawHandShape(c, handX - 24, handY + 4, 0.9, '#CCA27E', '#7F5A40', '#E4C4A4', false, false);
      drawHandShape(c, handX + 24, handY + 4, -0.9, '#CCA27E', '#7F5A40', '#E4C4A4', false, false);
    },
  });
}

function drawMihrimahPortrait(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  drawChiaroscuroPortrait(ctx, w, h, {
    seed: 3303,
    bgTint: '#251D26',
    cloakOuter: '#352C38',
    cloakMid: '#241E27',
    cloakShadow: '#120F14',
    headscarf: '#2D2631',
    headscarfLight: '#493F4F',
    collarColor: '#A99C8A',
    skinBase: '#CBB19A',
    skinShadow: '#7A6356',
    skinLight: '#E1CCB6',
    irisColor: '#8B7B45',
    irisRim: '#3B3418',
    lipColor: '#875754',
    browSlope: 3.4,
    eyeNormY: 0.25,
    neckNormY: 0.48,
    handNormY: 0.76,
    sleeveNormX: 0.24,
    sleeveNormY: 0.6,
    drawSpecialClues: (c, width, height, rng) => {
      const cuffX = width * 0.24;
      const cuffY = height * 0.6;
      const handX = width * 0.5;
      const handY = height * 0.76;

      // Fresh wet dark mud spatters clinging to sleeve hem/cuff (0.24, 0.60)
      c.save();
      c.translate(cuffX, cuffY);
      const mudGrad = c.createRadialGradient(0, 6, 4, 0, 8, 34);
      mudGrad.addColorStop(0.0, 'rgba(32, 22, 13, 0.96)');
      mudGrad.addColorStop(0.65, 'rgba(54, 37, 22, 0.85)');
      mudGrad.addColorStop(1.0, 'rgba(54, 37, 22, 0.0)');
      c.fillStyle = mudGrad;
      c.beginPath();
      c.ellipse(0, 8, 32, 18, 0.25, 0, Math.PI * 2);
      c.fill();

      // Distinct wet mud splatters & flecks
      for (let i = 0; i < 16; i++) {
        const mx = (rng() - 0.45) * 48;
        const my = (rng() - 0.4) * 34;
        const mr = 1.6 + rng() * 4.5;
        c.fillStyle = i % 3 === 0 ? '#1B120A' : '#3E2A17';
        c.beginPath();
        c.ellipse(mx, my, mr, mr * (0.65 + rng() * 0.45), rng() * Math.PI, 0, Math.PI * 2);
        c.fill();
        // Wet specular fleck
        if (i % 4 === 0) {
          c.fillStyle = 'rgba(186, 170, 148, 0.42)';
          c.beginPath();
          c.arc(mx - mr * 0.3, my - mr * 0.25, 0.95, 0, Math.PI * 2);
          c.fill();
        }
      }
      c.restore();

      // Small corner of folded parchment note tucked nervously beneath fingers
      c.save();
      c.translate(handX + 8, handY + 6);
      c.rotate(0.18);
      c.fillStyle = '#C9B48B';
      c.strokeStyle = 'rgba(56, 38, 22, 0.65)';
      c.lineWidth = 1;
      c.fillRect(-16, -24, 32, 22);
      c.strokeRect(-16, -24, 32, 22);
      c.restore();

      // Pale trembling ink-stained hands at (0.50, 0.76) — NO green powder, NO weapon
      drawHandShape(c, handX + 12, handY + 5, -1, '#CBB19A', '#7A6356', '#E4CEB8', false, true);
      drawHandShape(c, handX - 12, handY - 4, 1, '#CBB19A', '#7A6356', '#E4CEB8', false, true);
    },
  });
}

function drawSafiyePortraitFallback(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  // Fill full raw texture first so margins outside inverse transform remain pitch shadow
  ctx.fillStyle = PALETTE.SHADOW;
  ctx.fillRect(0, 0, w, h);

  // Inverse of computePortraitPlacement(ARCH_RECT, 376, 426, SAFIYE_PORTRAIT_FRAMING)
  // ensures every painted clue aligns 1:1 to Safiye's arch coordinates once Phaser renders
  // with origin(0.40, 0.22) and scaleMultiplier 1.08.
  const { originX, originY, scaleMultiplier } = SAFIYE_PORTRAIT_FRAMING;
  const anchorX = originX * w;
  const anchorY = originY * h;

  ctx.save();
  ctx.translate(anchorX, anchorY);
  ctx.scale(1 / scaleMultiplier, 1 / scaleMultiplier);
  ctx.translate(-anchorX, -anchorY);

  drawChiaroscuroPortrait(ctx, w, h, {
    seed: 4404,
    bgTint: '#261418',
    cloakOuter: '#5D1821',
    cloakMid: '#3C1016',
    cloakShadow: '#1A070A',
    headscarf: '#331218',
    headscarfLight: '#6B212A',
    collarColor: '#2E1116',
    skinBase: '#D0BCAE',
    skinShadow: '#7D6860',
    skinLight: '#E8D8CC',
    irisColor: '#7D878E',
    irisRim: '#2E3439',
    lipColor: '#81464B',
    browSlope: 2.2,
    eyeNormY: 0.24,
    neckNormY: 0.48,
    handNormY: 0.76,
    sleeveNormX: 0.22,
    sleeveNormY: 0.58,
    drawSpecialClues: (c, width, height) => {
      // Burgundy gold-worked sleeve cuff at arch (0.22, 0.58)
      const cuffX = width * 0.22;
      const cuffY = height * 0.58;
      c.save();
      c.translate(cuffX, cuffY);
      c.rotate(0.32);
      c.fillStyle = '#521119';
      c.fillRect(-30, -13, 62, 26);
      c.strokeStyle = '#E3A43B';
      c.lineWidth = 2.2;
      c.strokeRect(-30, -13, 62, 26);
      // Intricate gilt seraser braid & palmette diamonds
      c.strokeStyle = 'rgba(232, 189, 103, 0.85)';
      c.lineWidth = 1.2;
      for (let gx = -22; gx <= 22; gx += 11) {
        c.beginPath();
        c.moveTo(gx, -8);
        c.lineTo(gx + 5, 0);
        c.lineTo(gx, 8);
        c.lineTo(gx - 5, 0);
        c.closePath();
        c.stroke();
      }
      c.restore();

      // Dark glass vial tip peeking slyly from collar seam at arch (0.55, 0.51)
      const vialX = width * 0.55;
      const vialY = height * 0.51;
      c.save();
      c.translate(vialX, vialY);
      c.rotate(0.34);
      // Dark smoked-glass bottle rim
      const glassGrad = c.createLinearGradient(-7, -14, 7, 10);
      glassGrad.addColorStop(0.0, '#091410');
      glassGrad.addColorStop(0.42, '#1E3C32');
      glassGrad.addColorStop(0.75, '#070B09');
      glassGrad.addColorStop(1.0, '#142620');
      c.fillStyle = glassGrad;
      c.beginPath();
      c.moveTo(-3.5, -14);
      c.lineTo(3.5, -14);
      c.quadraticCurveTo(6.5, -14, 6.5, -11);
      c.lineTo(6.5, 7);
      c.quadraticCurveTo(6.5, 10, 3.5, 10);
      c.lineTo(-3.5, 10);
      c.quadraticCurveTo(-6.5, 10, -6.5, 7);
      c.lineTo(-6.5, -11);
      c.quadraticCurveTo(-6.5, -14, -3.5, -14);
      c.closePath();
      c.fill();
      // Flared glass mouth lip & wax stopper
      c.fillStyle = '#2B1E14';
      c.fillRect(-5, -19, 10, 6);
      c.strokeStyle = '#6E9A84';
      c.lineWidth = 1.1;
      c.beginPath();
      c.moveTo(-7, -13);
      c.lineTo(7, -13);
      c.stroke();
      // Sharp amber specular glint along rounded vial neck
      c.strokeStyle = 'rgba(242, 208, 132, 0.78)';
      c.lineWidth = 1.3;
      c.beginPath();
      c.moveTo(-3.2, -11);
      c.lineTo(-3.2, 6);
      c.stroke();
      c.restore();

      // Smooth, pale, completely unscarred right wrist & palm at arch (0.48, 0.76)
      const wristX = width * 0.48;
      const wristY = height * 0.76;
      c.save();
      c.translate(wristX, wristY);
      // Smooth bare wrist emerging horizontally from cuff
      const wg = c.createLinearGradient(-28, -14, 24, 20);
      wg.addColorStop(0.0, '#EADAD0');
      wg.addColorStop(0.55, '#D4C0B2');
      wg.addColorStop(1.0, '#8A7368');
      c.fillStyle = wg;
      c.beginPath();
      c.moveTo(-46, -11);
      c.quadraticCurveTo(-8, -15, 20, -10);
      c.lineTo(24, 11);
      c.quadraticCurveTo(-8, 15, -46, 12);
      c.closePath();
      c.fill();
      c.strokeStyle = 'rgba(42, 26, 22, 0.55)';
      c.lineWidth = 1.2;
      c.stroke();

      // Faint porcelain sheen emphasizing unbroken, unscarred skin
      c.strokeStyle = 'rgba(255, 246, 236, 0.48)';
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(-36, -6);
      c.quadraticCurveTo(-6, -9, 14, -5);
      c.stroke();

      // Delicate inner wrist shadow edge with zero scar marks
      c.strokeStyle = 'rgba(130, 108, 100, 0.32)';
      c.lineWidth = 0.9;
      c.beginPath();
      c.moveTo(-24, 4);
      c.quadraticCurveTo(-6, 7, 10, 4);
      c.stroke();
      c.restore();

      // Resting smooth porcelain fingers extending from right wrist
      drawHandShape(c, wristX + 26, wristY + 1, 0.88, '#D4C0B2', '#8A7368', '#EADAD0', false, false);
    },
  });

  ctx.restore();
}

interface WaxImprintPalette {
  outerDark: string;
  bodyBase: string;
  bodyHighlight: string;
  rimDark: string;
  innerHighlight: string;
}

function drawWaxImprint(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  palette: WaxImprintPalette,
  seed: number,
  cracked = false,
): void {
  const rng = createRng(seed);
  const cx = w * 0.5;
  const cy = h * 0.5;
  const baseR = w * 0.39;

  ctx.clearRect(0, 0, w, h);

  const puddlePath = (scale: number, ox = 0, oy = 0) => {
    const steps = 72;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const overflow = a > 0.15 && a < 1.85 ? 0.065 * Math.sin(((a - 0.15) / 1.7) * Math.PI) : 0;
      const wobble =
        Math.sin(a * 20 * 0.25 + seed * 0.41) * 0.036 +
        Math.sin(a * 7 + seed * 1.13) * 0.045 +
        Math.cos(a * 11 - seed * 0.67) * 0.025 +
        overflow;
      const r = baseR * scale * (1 + wobble);
      const px = cx + ox + Math.cos(a) * r;
      const py = cy + oy + Math.sin(a) * r;
      if (i === 0) {
        ctx.moveTo(px, py);
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.closePath();
  };

  // Soft contact shadow underneath stamped molten wax puddle
  puddlePath(1.045, 1.5, 4.2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.56)';
  ctx.fill();

  // Satellite melted wax droplets pushed outward by impact
  const dropletCount = 8 + Math.floor(rng() * 3);
  for (let i = 0; i < dropletCount; i++) {
    const a = (i / dropletCount) * Math.PI * 2 + (rng() - 0.5) * 0.48;
    const dist = baseR * (1.02 + rng() * 0.16);
    const rx = 1.9 + rng() * 2.4;
    const ry = rx * (0.72 + rng() * 0.35);
    const dx = cx + Math.cos(a) * dist;
    const dy = cy + Math.sin(a) * dist;

    ctx.save();
    ctx.translate(dx, dy);
    ctx.rotate(a);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(0.8, 1.6, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    const dropGrad = ctx.createRadialGradient(-rx * 0.3, -ry * 0.3, 0.3, 0, 0, rx);
    dropGrad.addColorStop(0, palette.bodyHighlight);
    dropGrad.addColorStop(0.65, palette.bodyBase);
    dropGrad.addColorStop(1, palette.outerDark);
    ctx.fillStyle = dropGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Outer squeezed wax lip body (top-left lit radial gradient)
  puddlePath(1.0);
  const outerGrad = ctx.createRadialGradient(
    cx - baseR * 0.32,
    cy - baseR * 0.34,
    baseR * 0.08,
    cx + baseR * 0.08,
    cy + baseR * 0.08,
    baseR * 1.16,
  );
  outerGrad.addColorStop(0.0, palette.bodyHighlight);
  outerGrad.addColorStop(0.42, palette.bodyBase);
  outerGrad.addColorStop(0.82, palette.rimDark);
  outerGrad.addColorStop(1.0, palette.outerDark);
  ctx.fillStyle = outerGrad;
  ctx.fill();

  // Translucent ivory specular arc along top-left squeezed ridge
  ctx.save();
  ctx.strokeStyle = 'rgba(239, 227, 200, 0.28)';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx - 0.5, cy - 0.5, baseR * 0.87, Math.PI * 0.92, Math.PI * 1.64, false);
  ctx.stroke();
  ctx.restore();

  // 3–4 tiny hairline cooling creases on the outer lip
  const creaseCount = 3 + Math.floor(rng() * 2);
  ctx.save();
  ctx.strokeStyle = palette.outerDark;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 1.05;
  ctx.lineCap = 'round';
  for (let i = 0; i < creaseCount; i++) {
    const a = (i / creaseCount) * Math.PI * 2 + 0.35 + (rng() - 0.5) * 0.5;
    const r0 = baseR * (0.72 + rng() * 0.05);
    const r1 = baseR * (0.94 + rng() * 0.05);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.quadraticCurveTo(
      cx + Math.cos(a + 0.08) * ((r0 + r1) * 0.5),
      cy + Math.sin(a + 0.08) * ((r0 + r1) * 0.5),
      cx + Math.cos(a - 0.04) * r1,
      cy + Math.sin(a - 0.04) * r1,
    );
    ctx.stroke();
  }
  ctx.restore();

  // Deep pressed circular signet well with inverted recessed lighting
  const innerR = baseR * 0.67;
  ctx.beginPath();
  ctx.arc(cx, cy, innerR + 2.4, 0, Math.PI * 2);
  ctx.strokeStyle = palette.outerDark;
  ctx.lineWidth = 4.2;
  ctx.stroke();

  const wellGrad = ctx.createRadialGradient(
    cx + innerR * 0.32,
    cy + innerR * 0.34,
    innerR * 0.08,
    cx - innerR * 0.14,
    cy - innerR * 0.14,
    innerR * 1.18,
  );
  wellGrad.addColorStop(0.0, palette.bodyHighlight);
  wellGrad.addColorStop(0.32, palette.bodyBase);
  wellGrad.addColorStop(0.76, palette.rimDark);
  wellGrad.addColorStop(1.0, palette.outerDark);
  ctx.fillStyle = wellGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
  ctx.fill();

  // Inner top-left shadow arc reinforcing stamped depth
  ctx.save();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.36)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(cx, cy, innerR - 1.2, Math.PI * 0.88, Math.PI * 1.82, false);
  ctx.stroke();
  ctx.restore();

  // Fine debossed double ring & micro beads in non-gold innerHighlight
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = palette.innerHighlight;
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.arc(cx, cy, innerR - 3.5, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.arc(cx, cy, innerR - 9.0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = palette.innerHighlight;
  const microBeads = 28;
  for (let i = 0; i < microBeads; i++) {
    const a = (i / microBeads) * Math.PI * 2;
    const bx = cx + Math.cos(a) * (innerR - 6.2);
    const by = cy + Math.sin(a) * (innerR - 6.2);
    ctx.beginPath();
    ctx.arc(bx, by, 0.85, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Jagged dark stress fissure across the pressed wax disk on breach/assassination
  if (cracked) {
    ctx.save();
    const crackPts: Array<[number, number]> = [
      [cx - baseR * 0.78, cy - baseR * 0.42],
      [cx - baseR * 0.36, cy - baseR * 0.16],
      [cx - baseR * 0.1, cy - baseR * 0.24],
      [cx + baseR * 0.16, cy + baseR * 0.08],
      [cx + baseR * 0.48, cy + baseR * 0.18],
      [cx + baseR * 0.84, cy + baseR * 0.46],
    ];
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(239, 227, 200, 0.22)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    crackPts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px + 1, py + 1) : ctx.lineTo(px + 1, py + 1)));
    ctx.stroke();

    ctx.strokeStyle = palette.outerDark;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    crackPts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.stroke();

    // Branch fracture
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(cx + baseR * 0.16, cy + baseR * 0.08);
    ctx.lineTo(cx + baseR * 0.02, cy + baseR * 0.42);
    ctx.lineTo(cx - baseR * 0.16, cy + baseR * 0.68);
    ctx.stroke();
    ctx.restore();
  }
}

export function generateProceduralTextures(
  scene: Phaser.Scene,
  options?: ProceduralArtOptions,
): void {
  makeCanvasTexture(scene, 'lantern_brush', 220, 220, drawLanternBrush);
  makeCanvasTexture(scene, 'lantern_glow', 260, 260, drawLanternGlow);
  makeCanvasTexture(scene, 'gold_dust', 12, 12, drawGoldDust);
  const includeSealEmblems = !options?.skipSealEmblems;
  makeCanvasTexture(scene, 'seal_admit', SEAL_SIZE, SEAL_SIZE, (ctx, w, h) =>
    drawSealAdmit(ctx, w, h, includeSealEmblems),
  );
  makeCanvasTexture(scene, 'seal_dismiss', SEAL_SIZE, SEAL_SIZE, (ctx, w, h) =>
    drawSealDismiss(ctx, w, h, includeSealEmblems),
  );
  makeCanvasTexture(scene, 'seal_guards', SEAL_SIZE, SEAL_SIZE, (ctx, w, h) =>
    drawSealGuards(ctx, w, h, includeSealEmblems),
  );
  makeCanvasTexture(scene, 'seal_begin', GRAND_SEAL_SIZE, GRAND_SEAL_SIZE, drawSealBegin);
  makeCanvasTexture(scene, 'wax_imprint_admit', IMPRINT_SIZE, IMPRINT_SIZE, (ctx, w, h) =>
    drawWaxImprint(
      ctx,
      w,
      h,
      {
        outerDark: '#081D22',
        bodyBase: '#1F5F6B',
        bodyHighlight: '#328291',
        rimDark: '#133E47',
        innerHighlight: '#EFE3C8',
      },
      411,
      false,
    ),
  );
  makeCanvasTexture(scene, 'wax_imprint_dismiss', IMPRINT_SIZE, IMPRINT_SIZE, (ctx, w, h) =>
    drawWaxImprint(
      ctx,
      w,
      h,
      {
        outerDark: '#120F16',
        bodyBase: '#3B3444',
        bodyHighlight: '#5A5066',
        rimDark: '#25202C',
        innerHighlight: '#B5AA9A',
      },
      522,
      false,
    ),
  );
  makeCanvasTexture(scene, 'wax_imprint_guards', IMPRINT_SIZE, IMPRINT_SIZE, (ctx, w, h) =>
    drawWaxImprint(
      ctx,
      w,
      h,
      {
        outerDark: '#24070C',
        bodyBase: '#6E1E2A',
        bodyHighlight: '#9C3242',
        rimDark: '#4A121B',
        innerHighlight: '#EFE3C8',
      },
      633,
      false,
    ),
  );
  makeCanvasTexture(scene, 'wax_imprint_breach', IMPRINT_SIZE, IMPRINT_SIZE, (ctx, w, h) =>
    drawWaxImprint(
      ctx,
      w,
      h,
      {
        outerDark: '#1A0408',
        bodyBase: '#6E1E2A',
        bodyHighlight: '#8C2432',
        rimDark: '#3E0B13',
        innerHighlight: '#EFE3C8',
      },
      744,
      true,
    ),
  );
  makeCanvasTexture(scene, 'ledger_book_icon', 104, 106, drawLedgerBookIcon);
  const skipMap = options?.skipPortraitFallbacks;
  if (!skipMap?.portrait_leyla) {
    makeCanvasTexture(scene, 'portrait_leyla', PORTRAIT_W, PORTRAIT_H, drawLeylaPortrait);
  }
  if (!skipMap?.portrait_dilruba) {
    makeCanvasTexture(scene, 'portrait_dilruba', PORTRAIT_W, PORTRAIT_H, drawDilrubaPortrait);
  }
  if (!skipMap?.portrait_mihrimah) {
    makeCanvasTexture(scene, 'portrait_mihrimah', PORTRAIT_W, PORTRAIT_H, drawMihrimahPortrait);
  }
  if (!options?.skipSafiyeFallback && !skipMap?.portrait_safiye) {
    makeCanvasTexture(scene, 'portrait_safiye', PORTRAIT_W, PORTRAIT_H, drawSafiyePortraitFallback);
  }
}
