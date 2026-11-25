export interface Rgb {
    r: number;
    g: number;
    b: number;
}
/** Resolve a CSS color to 8-bit RGB. Safe to call during SSR (returns the fallback). */
export declare function cssColorToRgb(input: string): Rgb;
/**
 * Soft, slightly lopsided puff. Drawn once and reused as a sprite so each
 * frame is a handful of `drawImage` calls instead of fresh gradients.
 */
export declare function makePuffSprite(color: string): HTMLCanvasElement | null;
