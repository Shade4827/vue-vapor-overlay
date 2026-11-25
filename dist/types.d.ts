/** `parent` fills a positioned ancestor. `viewport` covers the screen. */
export type VaporMode = 'parent' | 'viewport';
/** Direction the mist travels. */
export type VaporDirection = 'up' | 'down' | 'left' | 'right';
export interface VaporOverlayProps {
    /**
     * `parent` stretches over the nearest positioned ancestor.
     * `viewport` is `position: fixed` over the screen.
     * @default 'parent'
     */
    mode?: VaporMode;
    /**
     * How much mist to draw, relative to the overlay area.
     * `0` draws nothing. `1` is the designed density. Higher is thicker.
     * Values above `4` are clamped.
     * @default 1
     */
    density?: number;
    /**
     * Opacity of the whole overlay, from 0 to 1.
     * @default 0.85
     */
    opacity?: number;
    /**
     * Travel-speed multiplier. `0` holds the current frame.
     * @default 1
     */
    speed?: number;
    /**
     * Any CSS color. Invalid values fall back to a cool white.
     * @default '#e7eef6'
     */
    color?: string;
    /**
     * Direction the vapor travels.
     * @default 'up'
     */
    direction?: VaporDirection;
    /**
     * Lateral sway in CSS pixels.
     * @default 64
     */
    drift?: number;
    /**
     * Extra CSS blur in pixels. The puffs are already soft.
     * @default 2
     */
    blur?: number;
    /**
     * Freeze the animation on the current frame.
     * @default false
     */
    paused?: boolean;
    /**
     * Stacking order. The overlay never receives pointer events.
     * @default 1
     */
    zIndex?: number | string;
    /**
     * Animate even when the user prefers reduced motion.
     * @default false
     */
    ignoreReducedMotion?: boolean;
}
