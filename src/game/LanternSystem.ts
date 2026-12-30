import Phaser from 'phaser';
import type { InspectionZoneDef, InspectionZoneId } from '../engine/types';
import {
  ARCH_RECT,
  GOLD_HEX,
  PARCHMENT_HEX,
  TEAL_HEX,
  VEIL_HEX,
  createArchMask,
  portraitPointToWorld,
  type Rect,
} from './Theme';

export const TOUCH_LANTERN_OFFSET_Y = 70;
export const VEIL_ALPHA = 0.45;
const DEFAULT_ZONE_RADIUS = 0.13;
const DEFAULT_HOLD_MS = 450;

export interface LanternSystemOptions {
  baseDepth?: number;
  onZoneRevealed?: (zoneId: InspectionZoneId) => void;
}

interface RevealPulse {
  x: number;
  y: number;
  elapsedMs: number;
  durationMs: number;
  isClue: boolean;
}

function isTouchPointer(pointer: Phaser.Input.Pointer): boolean {
  if (pointer.wasTouch) {
    return true;
  }
  const rawEvent = pointer.event as { pointerType?: string } | undefined;
  return rawEvent?.pointerType === 'touch';
}

export class LanternSystem {
  private readonly scene: Phaser.Scene;
  private readonly archRect: Rect;
  private readonly onZoneRevealed?: (zoneId: InspectionZoneId) => void;

  private readonly mask: Phaser.Display.Masks.GeometryMask;
  private readonly veilRT: Phaser.GameObjects.RenderTexture;
  private readonly brush: Phaser.GameObjects.Image;
  private readonly glow: Phaser.GameObjects.Image;
  private readonly dustEmitter: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly pinGraphics: Phaser.GameObjects.Graphics;
  private readonly reticleGraphics: Phaser.GameObjects.Graphics;

  private zones: InspectionZoneDef[] = [];
  private revealedIds = new Set<InspectionZoneId>();

  private active = true;
  private locked = false;
  private destroyed = false;
  private tensionLevel = 0;

  private targetX: number;
  private targetY: number;
  private currentX: number;
  private currentY: number;

  private isPointerDown = false;
  private activePointerId: number | null = null;
  private holdingZoneId: InspectionZoneId | null = null;
  private holdElapsedMs = 0;
  private activePulse: RevealPulse | null = null;

  private readonly handlePointerDown: (pointer: Phaser.Input.Pointer) => void;
  private readonly handlePointerMove: (pointer: Phaser.Input.Pointer) => void;
  private readonly handlePointerUp: (pointer: Phaser.Input.Pointer) => void;
  private readonly handleGameOut: () => void;

  constructor(
    scene: Phaser.Scene,
    archRect: Rect = ARCH_RECT,
    options: LanternSystemOptions = {},
  ) {
    this.scene = scene;
    this.archRect = archRect;
    this.onZoneRevealed = options.onZoneRevealed;

    const baseDepth = options.baseDepth ?? 10;
    const startPoint = portraitPointToWorld(0.5, 0.25, archRect);
    this.targetX = startPoint.x;
    this.targetY = startPoint.y;
    this.currentX = startPoint.x;
    this.currentY = startPoint.y;

    this.mask = createArchMask(scene, archRect);

    this.veilRT = scene.add
      .renderTexture(archRect.x, archRect.y, archRect.width, archRect.height)
      .setOrigin(0, 0)
      .setDepth(baseDepth)
      .setMask(this.mask);

    this.brush = scene.make.image({ key: 'lantern_brush', add: false }).setOrigin(0.5);

    this.glow = scene.add
      .image(startPoint.x, startPoint.y, 'lantern_glow')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.18)
      .setDepth(baseDepth + 1)
      .setMask(this.mask);

    this.dustEmitter = scene.add
      .particles(startPoint.x, startPoint.y, 'gold_dust', {
        x: { min: -58, max: 58 },
        y: { min: -44, max: 52 },
        speedX: { min: -10, max: 10 },
        speedY: { min: -28, max: -8 },
        scale: { start: 0.72, end: 0.08 },
        alpha: { start: 0.62, end: 0 },
        tint: PARCHMENT_HEX,
        lifespan: { min: 1300, max: 2400 },
        frequency: 115,
        quantity: 1,
        blendMode: Phaser.BlendModes.ADD,
      })
      .setDepth(baseDepth + 2)
      .setMask(this.mask);

    this.pinGraphics = scene.add
      .graphics()
      .setDepth(baseDepth + 3)
      .setMask(this.mask);

    this.reticleGraphics = scene.add
      .graphics()
      .setDepth(baseDepth + 4)
      .setMask(this.mask);

    this.handlePointerDown = (pointer: Phaser.Input.Pointer) => {
      if (this.destroyed || !this.active || this.locked) {
        return;
      }
      if (!this.isInsideArchForStart(pointer.x, pointer.y)) {
        return;
      }
      this.isPointerDown = true;
      this.activePointerId = pointer.id;
      this.setTargetFromPointer(pointer);
    };

    this.handlePointerMove = (pointer: Phaser.Input.Pointer) => {
      if (this.destroyed || !this.active || this.locked) {
        return;
      }
      if (this.isPointerDown && pointer.id === this.activePointerId) {
        this.setTargetFromPointer(pointer);
        return;
      }
      if (!isTouchPointer(pointer) && this.isInsideArchStrict(pointer.x, pointer.y)) {
        this.setTargetFromPointer(pointer);
      }
    };

    this.handlePointerUp = (pointer: Phaser.Input.Pointer) => {
      if (this.activePointerId !== null && pointer.id !== this.activePointerId) {
        return;
      }
      this.resetInteractionState();
    };

    this.handleGameOut = () => {
      this.resetInteractionState();
    };

    scene.input.on('pointerdown', this.handlePointerDown);
    scene.input.on('pointermove', this.handlePointerMove);
    scene.input.on('pointerup', this.handlePointerUp);
    scene.input.on('pointerupoutside', this.handlePointerUp);
    scene.input.on('gameout', this.handleGameOut);

    this.renderVeil(1);
    this.renderPins();
  }

  public setZones(zones: InspectionZoneDef[], revealedIds: InspectionZoneId[] = []): void {
    this.zones = zones.slice();
    this.revealedIds = new Set(revealedIds);
    this.resetHold();
    this.activePulse = null;
    this.renderPins();
  }

  public setRevealedZones(ids: InspectionZoneId[]): void {
    this.revealedIds = new Set(ids);
    if (this.holdingZoneId && this.revealedIds.has(this.holdingZoneId)) {
      this.resetHold();
    }
    this.renderPins();
  }

  public setLocked(locked: boolean): void {
    if (this.locked === locked) {
      return;
    }
    this.locked = locked;
    if (locked) {
      this.resetInteractionState();
      this.dustEmitter.stop();
      this.reticleGraphics.clear();
    } else if (this.active) {
      this.dustEmitter.start();
    }
  }

  public setActive(active: boolean): void {
    this.active = active;
    this.veilRT.setVisible(active);
    this.glow.setVisible(active);
    this.dustEmitter.setVisible(active);
    this.pinGraphics.setVisible(active);
    this.reticleGraphics.setVisible(active);

    if (!active) {
      this.resetInteractionState();
      this.dustEmitter.stop();
      this.reticleGraphics.clear();
    } else if (!this.locked) {
      this.dustEmitter.start();
    }
  }

  public setTension(level: number): void {
    this.tensionLevel = Phaser.Math.Clamp(level, 0, 3);
  }

  public update(time: number, delta: number): void {
    if (this.destroyed || !this.active) {
      return;
    }

    const clampedDelta = Math.min(Math.max(delta, 0), 80);

    if (!this.locked) {
      const lerpFactor = 1 - Math.exp(-clampedDelta * 0.022);
      this.currentX = this.clampX(this.currentX + (this.targetX - this.currentX) * lerpFactor);
      this.currentY = this.clampY(this.currentY + (this.targetY - this.currentY) * lerpFactor);
    }

    // Organic Ottoman oil-lamp flicker amplified subtly by interrogation tension
    const speed = 0.0042 + this.tensionLevel * 0.0018;
    const waveA = Math.sin(time * speed);
    const waveB = Math.sin(time * (speed * 2.37) + 1.4);
    const micro = Math.sin(time * 0.019 + waveB * 1.2) * 0.018;
    const flicker = waveA * 0.032 + waveB * 0.018 + micro;

    const brushScale = 0.98 + flicker * 1.35 + (this.isPointerDown ? 0.04 : 0);
    this.renderVeil(brushScale);

    const glowScale = 0.96 + flicker * 1.8;
    const glowAlpha = Phaser.Math.Clamp(
      0.16 + this.tensionLevel * 0.018 + flicker * 0.75 + (this.isPointerDown ? 0.04 : 0),
      0.11,
      0.28,
    );
    const glowTint = this.tensionLevel >= 2 ? 0xb88446 : GOLD_HEX;
    this.glow
      .setPosition(this.currentX, this.currentY)
      .setScale(glowScale)
      .setAlpha(glowAlpha)
      .setTint(glowTint);

    this.dustEmitter.setPosition(this.currentX, this.currentY);

    let holdProgress = 0;
    if (!this.locked && this.isPointerDown) {
      const candidate = this.findHoldCandidate();
      if (candidate) {
        if (this.holdingZoneId === candidate.id) {
          this.holdElapsedMs += clampedDelta;
        } else {
          this.holdingZoneId = candidate.id;
          this.holdElapsedMs = clampedDelta;
        }

        const requiredMs = Math.max(1, candidate.holdMs || DEFAULT_HOLD_MS);
        holdProgress = Math.min(1, this.holdElapsedMs / requiredMs);

        if (this.holdElapsedMs >= requiredMs) {
          const revealedId = candidate.id;
          const worldPt = portraitPointToWorld(candidate.x, candidate.y, this.archRect);
          this.revealedIds.add(revealedId);
          this.resetHold();
          this.activePulse = {
            x: worldPt.x,
            y: worldPt.y,
            elapsedMs: 0,
            durationMs: 420,
            isClue: candidate.isClue,
          };
          this.renderPins();
          this.onZoneRevealed?.(revealedId);
        }
      } else {
        this.resetHold();
      }
    } else {
      this.resetHold();
    }

    if (this.activePulse) {
      this.activePulse.elapsedMs += clampedDelta;
      if (this.activePulse.elapsedMs >= this.activePulse.durationMs) {
        this.activePulse = null;
      }
    }

    this.renderReticle(holdProgress);
  }

  public destroy(): void {
    if (this.destroyed) {
      return;
    }
    this.destroyed = true;

    this.scene.input.off('pointerdown', this.handlePointerDown);
    this.scene.input.off('pointermove', this.handlePointerMove);
    this.scene.input.off('pointerup', this.handlePointerUp);
    this.scene.input.off('pointerupoutside', this.handlePointerUp);
    this.scene.input.off('gameout', this.handleGameOut);

    this.dustEmitter.destroy();
    this.reticleGraphics.destroy();
    this.pinGraphics.destroy();
    this.glow.destroy();
    this.brush.destroy();
    this.veilRT.destroy();

    const maskGraphics = this.mask.geometryMask;
    this.mask.destroy();
    if (maskGraphics) {
      maskGraphics.destroy();
    }
  }

  private renderVeil(brushScale: number): void {
    const localX = this.currentX - this.archRect.x;
    const localY = this.currentY - this.archRect.y;

    this.veilRT.clear();
    this.veilRT.fill(VEIL_HEX, VEIL_ALPHA);
    this.brush.setScale(brushScale);
    this.veilRT.erase(this.brush, localX, localY);
  }

  private renderPins(): void {
    this.pinGraphics.clear();

    for (const zone of this.zones) {
      if (!this.revealedIds.has(zone.id)) {
        continue;
      }
      const pt = portraitPointToWorld(zone.x, zone.y, this.archRect);

      if (zone.isClue) {
        this.pinGraphics.lineStyle(1.6, PARCHMENT_HEX, 0.88);
        this.pinGraphics.strokeCircle(pt.x, pt.y, 6.5);
        this.pinGraphics.fillStyle(TEAL_HEX, 0.95);
        this.pinGraphics.fillCircle(pt.x, pt.y, 4.2);
        this.pinGraphics.fillStyle(PARCHMENT_HEX, 0.95);
        this.pinGraphics.fillCircle(pt.x, pt.y, 1.8);
      } else {
        this.pinGraphics.lineStyle(1.1, TEAL_HEX, 0.72);
        this.pinGraphics.strokeCircle(pt.x, pt.y, 4.5);
        this.pinGraphics.fillStyle(PARCHMENT_HEX, 0.62);
        this.pinGraphics.fillCircle(pt.x, pt.y, 1.8);
      }
    }
  }

  private renderReticle(holdProgress: number): void {
    this.reticleGraphics.clear();

    if (this.activePulse) {
      const t = this.activePulse.elapsedMs / this.activePulse.durationMs;
      const radius = 8 + t * 24;
      const alpha = (1 - t) * 0.8;
      const color = this.activePulse.isClue ? TEAL_HEX : PARCHMENT_HEX;
      this.reticleGraphics.lineStyle(1.8, color, alpha);
      this.reticleGraphics.strokeCircle(this.activePulse.x, this.activePulse.y, radius);
    }

    if (this.locked || !this.isPointerDown) {
      return;
    }

    const cx = this.currentX;
    const cy = this.currentY;

    // Interactive focus compass reticle (identical for clue vs empty spots to avoid spoilers)
    this.reticleGraphics.lineStyle(1, PARCHMENT_HEX, 0.55);
    this.reticleGraphics.strokeCircle(cx, cy, 15);
    this.reticleGraphics.beginPath();
    this.reticleGraphics.moveTo(cx - 19, cy);
    this.reticleGraphics.lineTo(cx - 12, cy);
    this.reticleGraphics.moveTo(cx + 12, cy);
    this.reticleGraphics.lineTo(cx + 19, cy);
    this.reticleGraphics.moveTo(cx, cy - 19);
    this.reticleGraphics.lineTo(cx, cy - 12);
    this.reticleGraphics.moveTo(cx, cy + 12);
    this.reticleGraphics.lineTo(cx, cy + 19);
    this.reticleGraphics.strokePath();

    this.reticleGraphics.fillStyle(GOLD_HEX, 0.85);
    this.reticleGraphics.fillCircle(cx, cy, 1.6);

    // Radial gold hold-progress arc around active lantern focus
    if (holdProgress > 0) {
      const startAngle = -Math.PI * 0.5;
      const endAngle = startAngle + Math.PI * 2 * holdProgress;

      this.reticleGraphics.lineStyle(2.8, GOLD_HEX, 0.95);
      this.reticleGraphics.beginPath();
      this.reticleGraphics.arc(cx, cy, 22, startAngle, endAngle, false);
      this.reticleGraphics.strokePath();
    }
  }

  private findHoldCandidate(): InspectionZoneDef | null {
    const normX = (this.currentX - this.archRect.x) / this.archRect.width;
    const normY = (this.currentY - this.archRect.y) / this.archRect.height;

    let closest: InspectionZoneDef | null = null;
    let bestDist = Infinity;

    for (const zone of this.zones) {
      if (this.revealedIds.has(zone.id)) {
        continue;
      }
      const radius = zone.radius || DEFAULT_ZONE_RADIUS;
      const dist = Math.hypot(normX - zone.x, normY - zone.y);
      if (dist <= radius && dist < bestDist) {
        bestDist = dist;
        closest = zone;
      }
    }

    return closest;
  }

  private setTargetFromPointer(pointer: Phaser.Input.Pointer): void {
    const offsetY = isTouchPointer(pointer) ? TOUCH_LANTERN_OFFSET_Y : 0;
    this.targetX = this.clampX(pointer.x);
    this.targetY = this.clampY(pointer.y - offsetY);
  }

  private isInsideArchStrict(x: number, y: number): boolean {
    return (
      x >= this.archRect.x &&
      x <= this.archRect.x + this.archRect.width &&
      y >= this.archRect.y &&
      y <= this.archRect.y + this.archRect.height
    );
  }

  private isInsideArchForStart(x: number, y: number): boolean {
    return (
      x >= this.archRect.x &&
      x <= this.archRect.x + this.archRect.width &&
      y >= this.archRect.y &&
      y <= this.archRect.y + this.archRect.height + 8
    );
  }

  private clampX(x: number): number {
    return Phaser.Math.Clamp(x, this.archRect.x, this.archRect.x + this.archRect.width);
  }

  private clampY(y: number): number {
    return Phaser.Math.Clamp(y, this.archRect.y, this.archRect.y + this.archRect.height);
  }

  private resetHold(): void {
    this.holdingZoneId = null;
    this.holdElapsedMs = 0;
  }

  private resetInteractionState(): void {
    this.isPointerDown = false;
    this.activePointerId = null;
    this.resetHold();
  }
}
