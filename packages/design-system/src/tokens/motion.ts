/**
 * Motion and animation tokens
 */

/**
 * Easing functions
 */
export const easing = {
  // Standard transitions
  standard: 'cubic-bezier(0.4, 0.0, 0.2, 1)',
  
  // Entrances (ease-out)
  enter: 'cubic-bezier(0.0, 0.0, 0.2, 1)',
  
  // Exits (ease-in)
  exit: 'cubic-bezier(0.4, 0.0, 1, 1)',
  
  // Bounce (for positive feedback)
  bounce: 'cubic-bezier(0.68, -0.55, 0.265, 1.55)',
  
  // Smooth (for value changes)
  smooth: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
};

/**
 * Animation durations (in milliseconds)
 */
export const durations = {
  instant: 0,
  fast: 150,      // Micro-interactions
  normal: 250,    // Standard transitions
  slow: 350,      // Complex animations
  slower: 500,    // Page transitions
};

/**
 * Value change animations
 */
export const valueChangeAnimations = {
  // Fade in new value
  fadeIn: {
    duration: 300,
    easing: easing.enter,
  },
  
  // Subtle scale on positive change
  positivePulse: {
    scale: 1.02,
    duration: 200,
    easing: easing.bounce,
  },
  
  // Gentle shake on negative (subtle)
  negativeShake: {
    translateX: [-2, 2, -2, 2, 0],
    duration: 400,
    easing: easing.smooth,
  },
};

/**
 * Button animations
 */
export const buttonAnimations = {
  hover: {
    scale: 1.02,
    duration: durations.fast,
    easing: easing.enter,
  },
  active: {
    scale: 0.98,
    duration: 100,
    easing: easing.exit,
  },
  ripple: {
    scale: 2,
    opacity: [0.3, 0],
    duration: 400,
    easing: easing.enter,
  },
};

/**
 * Card animations
 */
export const cardAnimations = {
  hover: {
    y: -4,
    shadow: '0 12px 24px rgba(0,0,0,0.1)',
    duration: durations.normal,
    easing: easing.enter,
  },
  tap: {
    scale: 0.98,
    duration: 100,
    easing: easing.exit,
  },
};

/**
 * Page transitions
 */
export const pageTransitions = {
  fade: {
    opacity: [0, 1],
    duration: durations.normal,
    easing: easing.standard,
  },
  slide: {
    x: [20, 0],
    opacity: [0, 1],
    duration: durations.slow,
    easing: easing.enter,
  },
};

/**
 * Chart animations
 */
export const chartAnimations = {
  // Line chart draw
  lineDraw: {
    pathLength: [0, 1],
    duration: 1000,
    easing: easing.enter,
  },
  
  // Bar chart reveal
  barReveal: {
    scaleY: [0, 1],
    duration: 600,
    easing: easing.enter,
    stagger: 50, // Delay between bars
  },
  
  // Value update
  valueUpdate: {
    opacity: [0.5, 1],
    scale: [0.95, 1],
    duration: durations.slow,
    easing: easing.enter,
  },
};
