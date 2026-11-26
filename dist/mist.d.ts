import type { VaporOverlayProps } from './types';
/** Defaults shared by the Virtual DOM and Vapor wrappers. */
export declare const vaporOverlayDefaults: Required<VaporOverlayProps>;
export interface MistOverlayStyle {
    pointerEvents: 'none';
    position: 'fixed' | 'absolute';
    inset: '0';
    overflow: 'hidden';
    zIndex: NonNullable<VaporOverlayProps['zIndex']>;
    opacity: number;
    width?: string;
    height?: string;
    filter?: string;
}
interface MistHost {
    getRoot: () => HTMLElement | null;
    getCanvas: () => HTMLCanvasElement | null;
    getSettings: () => VaporOverlayProps;
}
export interface MistController {
    /** Attach observers and paint the first frame. Call after the elements exist. */
    start: () => void;
    /** Drop observers and the animation frame. */
    stop: () => void;
    /** Re-read settings while the loop is paused. */
    sync: () => void;
}
/** Root style for either wrapper. Undefined keys are omitted so Vapor does not write them. */
export declare function mistOverlayStyle(props: VaporOverlayProps): MistOverlayStyle;
/**
 * Canvas mist loop. Framework-agnostic: callers pass element getters and a
 * settings snapshot. Create one controller per component instance.
 */
export declare function createMist(host: MistHost): MistController;
export {};
