import Phaser from 'phaser';
import type { PortraitFraming } from '../engine/types';

export const GAME_WIDTH = 540;
export const GAME_HEIGHT = 960;

export const DISPLAY_FONT = '"Cinzel", Georgia, serif';
export const BODY_FONT = '"EB Garamond", Georgia, serif';

export const PALETTE = {
  SHADOW: '#0D0A0B',
  MAHOGANY: '#241614',
  AMBER: '#E3A43B',
  RUBY: '#7A181F',
  POISON: '#2E5E4E',
  PARCHMENT: '#D6C29C',
  STONE_DARK: '#151011',
  STONE_MID: '#2A201D',
  BRASS: '#A97E3B',
  INK_DARK: '#1B110D',
  INK_FADED: '#4A3828',
  PARCHMENT_EDGE: '#B59B70',
  WALNUT_LIGHT: '#422820',
} as const;

export const SHADOW_HEX = 0x0d0a0b;
export const MAHOGANY_HEX = 0x241614;
export const AMBER_HEX = 0xe3a43b;
export const RUBY_HEX = 0x7a181f;
export const POISON_HEX = 0x2e5e4e;
export const PARCHMENT_HEX = 0xd6c29c;
export const STONE_DARK_HEX = 0x151011;
export const STONE_MID_HEX = 0x2a201d;
export const BRASS_HEX = 0xa97e3b;
export const INK_DARK_HEX = 0x1b110d;
export const INK_FADED_HEX = 0x4a3828;
export const PARCHMENT_EDGE_HEX = 0xb59b70;
export const WALNUT_LIGHT_HEX = 0x422820;
export const VEIL_HEX = 0x050304;

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface PortraitPlacement {
  x: number;
  y: number;
  scale: number;
  originX: number;
  originY: number;
}

export const HEADER_BAND = { y: 0, height: 66 } as const;
export const ARCH_RECT: Rect = { x: 82, y: 72, width: 376, height: 426 } as const;
export const DIALOGUE_BAND: Rect = { x: 24, y: 506, width: 492, height: 112 } as const;
export const ACTION_BAND: Rect = { x: 24, y: 626, width: 492, height: 154 } as const;
export const DESK_BAND = { y: 788, height: 172 } as const;

export const DEFAULT_PORTRAIT_FRAMING: PortraitFraming = {
  originX: 0.5,
  originY: 0.25,
  scaleMultiplier: 1.0,
} as const;

export const SAFIYE_PORTRAIT_FRAMING: PortraitFraming = {
  originX: 0.4,
  originY: 0.22,
  scaleMultiplier: 1.22,
} as const;

export function getTextResolution(): number {
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  return Math.min(dpr, 2);
}

export function createGameText(
  scene: Phaser.Scene,
  x: number,
  y: number,
  text: string,
  style: Phaser.Types.GameObjects.Text.TextStyle = {},
): Phaser.GameObjects.Text {
  const mergedStyle: Phaser.Types.GameObjects.Text.TextStyle = {
    fontFamily: BODY_FONT,
    color: PALETTE.PARCHMENT,
    ...style,
    resolution: getTextResolution(),
  };

  return scene.add.text(x, y, text, mergedStyle);
}

function cubicBezierPoint(p0: Point2D, p1: Point2D, p2: Point2D, p3: Point2D, t: number): Point2D {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;

  return {
    x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
    y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y,
  };
}

/**
 * Generates clockwise polygon points for a classical Ottoman pointed ogee arch
 * (kaş/sivri kemer) with generous upper-shoulder width for facial framing and a
 * crisp peaked apex. Shared by both WebGL masks and Canvas2D stone engraving.
 */
export function getArchPathPoints(rect: Rect, inset = 0): Point2D[] {
  const left = rect.x + inset;
  const right = rect.x + rect.width - inset;
  const top = rect.y + inset;
  const bottom = rect.y + rect.height - inset;
  const w = Math.max(2, right - left);
  const h = Math.max(2, bottom - top);
  const cx = left + w * 0.5;
  const springY = top + h * 0.38;

  const segments = 24;
  const points: Point2D[] = [{ x: left, y: bottom }];

  const leftP0: Point2D = { x: left, y: springY };
  const leftP1: Point2D = { x: left, y: top + h * 0.16 };
  const leftP2: Point2D = { x: cx - w * 0.11, y: top + h * 0.09 };
  const apex: Point2D = { x: cx, y: top };

  for (let i = 0; i <= segments; i++) {
    points.push(cubicBezierPoint(leftP0, leftP1, leftP2, apex, i / segments));
  }

  const rightP1: Point2D = { x: cx + w * 0.11, y: top + h * 0.09 };
  const rightP2: Point2D = { x: right, y: top + h * 0.16 };
  const rightP3: Point2D = { x: right, y: springY };

  for (let i = 1; i <= segments; i++) {
    points.push(cubicBezierPoint(apex, rightP1, rightP2, rightP3, i / segments));
  }

  points.push({ x: right, y: bottom });
  return points;
}

export function createArchMask(
  scene: Phaser.Scene,
  rect: Rect,
  inset = 0,
): Phaser.Display.Masks.GeometryMask {
  const graphics = scene.make.graphics({ x: 0, y: 0 }, false);
  const points = getArchPathPoints(rect, inset);

  graphics.fillStyle(0xffffff, 1);
  graphics.beginPath();
  graphics.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) {
    graphics.lineTo(points[i].x, points[i].y);
  }
  graphics.closePath();
  graphics.fillPath();

  return graphics.createGeometryMask();
}

export function computePortraitPlacement(
  archRect: Rect,
  textureWidth: number,
  textureHeight: number,
  framing: PortraitFraming,
): PortraitPlacement {
  const safeW = Math.max(1, textureWidth);
  const safeH = Math.max(1, textureHeight);
  const baseScale = Math.max(archRect.width / safeW, archRect.height / safeH);

  return {
    x: archRect.x + archRect.width * framing.originX,
    y: archRect.y + archRect.height * framing.originY,
    scale: baseScale * framing.scaleMultiplier,
    originX: framing.originX,
    originY: framing.originY,
  };
}

export function portraitPointToWorld(normX: number, normY: number, archRect: Rect): Point2D {
  return {
    x: archRect.x + normX * archRect.width,
    y: archRect.y + normY * archRect.height,
  };
}

export function addUiFrame(
  scene: Phaser.Scene,
  x: number,
  y: number,
  width: number,
  height: number,
  key: string,
  slice: number,
  tint: number,
  alpha = 1,
  depth = 0,
  originX = 0.5,
  originY = 0.5,
): Phaser.GameObjects.NineSlice | Phaser.GameObjects.Graphics {
  if (!scene.textures.exists(key)) {
    const fallback = scene.add.graphics().setDepth(depth).setAlpha(alpha);
    const drawX = x - width * originX;
    const drawY = y - height * originY;
    fallback.lineStyle(1.2, tint, 1);
    fallback.strokeRoundedRect(drawX, drawY, width, height, 3);
    return fallback;
  }

  return scene.add
    .nineslice(x, y, key, undefined, width, height, slice, slice, slice, slice)
    .setOrigin(originX, originY)
    .setTint(tint)
    .setAlpha(alpha)
    .setDepth(depth);
}

export function addSymmetricDivider(
  scene: Phaser.Scene,
  centerX: number,
  y: number,
  totalWidth: number,
  key: string,
  tint: number,
  alpha = 0.65,
  depth = 0,
  height = 12,
): Phaser.GameObjects.GameObject[] {
  if (!scene.textures.exists(key)) {
    const fallback = scene.add.graphics().setDepth(depth).setAlpha(alpha);
    fallback.lineStyle(1, tint, 1);
    fallback.lineBetween(centerX - totalWidth * 0.5, y, centerX + totalWidth * 0.5, y);
    return [fallback];
  }

  const halfW = totalWidth * 0.5;
  const left = scene.add
    .image(centerX, y, key)
    .setOrigin(1, 0.5)
    .setFlipX(true)
    .setDisplaySize(halfW, height)
    .setTint(tint)
    .setAlpha(alpha)
    .setDepth(depth);
  const right = scene.add
    .image(centerX, y, key)
    .setOrigin(0, 0.5)
    .setDisplaySize(halfW, height)
    .setTint(tint)
    .setAlpha(alpha)
    .setDepth(depth);

  return [left, right];
}

