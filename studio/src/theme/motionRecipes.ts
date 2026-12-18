import { Easing, SpringConfig } from 'remotion';
import { CardChrome } from './themes';

/**
 * Motion Recipes distilled from OpenMotion (`nexu-io/openmotion` Motion.md /
 * `liquid-glass-widgets` / `motion-phrases.md`) and calibrated for 30fps Remotion.
 */
export interface MotionRecipeSpring {
  config: Partial<SpringConfig>;
  staggerFrames: number;
}

export const MOTION_RECIPES = {
  /** Primary card / glass container entrance (~0.46s power3.out rhythm) */
  cardEntrance: {
    config: { damping: 22, stiffness: 210, mass: 0.75 },
    durationFrames: 14,
    staggerFrames: 4,
    easing: Easing.out(Easing.cubic),
  },
  /** Pill / tag / Logo badge pop (~0.32s staggered chip cadence) */
  pillPop: {
    config: { damping: 18, stiffness: 280, mass: 0.6 },
    durationFrames: 10,
    staggerFrames: 3,
    easing: Easing.out(Easing.cubic),
  },
  /** Side image-callout card entrance & exit */
  calloutSlideIn: {
    config: { damping: 16, stiffness: 230, mass: 0.72 },
    exitFrames: 8,
    arrowDelayFrames: 3,
    arrowDrawFrames: 14,
  },
  /** Active spoken word micro-pop in SubtitleBar karaoke mode */
  karaokeWordPop: {
    config: { damping: 16, stiffness: 320, mass: 0.45 },
    activeScale: 1.07,
  },
  /** Crisp zero-overshoot settle for brutalist / monochrome HUD / terminal styles */
  snappyCrisp: {
    config: { damping: 28, stiffness: 340, mass: 0.65 },
    durationFrames: 9,
    staggerFrames: 3,
  },
  /** Smooth data meter / progress sweep (1.7s power2.out settle) */
  counterSweep: {
    durationFrames: 50,
    easing: Easing.out(Easing.quad),
  },
} as const;

export function pickEntranceSpring(chrome: CardChrome): Partial<SpringConfig> {
  if (chrome === 'swiss-brutalist' || chrome === 'vercel-hud' || chrome === 'emerald-terminal') {
    return MOTION_RECIPES.snappyCrisp.config;
  }
  return MOTION_RECIPES.cardEntrance.config;
}
