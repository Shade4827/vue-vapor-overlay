import type { VaporDirection } from './types';
export interface Puff {
    along: number;
    across: number;
    velocity: number;
    /** Diameter relative to the shorter side of the overlay. */
    sizeRatio: number;
    phase: number;
    swayHz: number;
    swayAmp: number;
    depth: number;
    seed: number;
    alpha: number;
    aspect: number;
    spin: number;
    /** 0 = slow bank of fog, 1 = a smaller wisp that reads as motion. */
    layer: 0 | 1;
}
export interface Scene {
    ctx: CanvasRenderingContext2D;
    width: number;
    height: number;
    /** Seconds since the overlay started animating. */
    time: number;
    /** Seconds since the previous frame. Ignored while frozen. */
    dt: number;
    speed: number;
    drift: number;
    direction: VaporDirection;
    sprite: CanvasImageSource;
    frozen: boolean;
}
export declare function targetCount(width: number, height: number, density: number): number;
export declare function createPuff(random: () => number, prefill: boolean): Puff;
export declare function syncPuffCount(puffs: Puff[], count: number, random: () => number): void;
export declare function drawScene(puffs: Puff[], scene: Scene, random: () => number): void;
