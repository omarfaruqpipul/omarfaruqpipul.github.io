/** EDIT HERE: all hero motion and decorative labels live in this one object.
 * Durations are milliseconds; ring periods are seconds. Particle count is total,
 * shared across the rings. Colors follow the theme in styles/hero-orbit.css.
 * Keep the tilt small so the artwork stays inside its reserved space.
 */
export const heroMotion = {
  enabled: true,
  maxTilt: 5,
  layerShift: 8,
  pointerSmoothing: 9,
  particleCount: 6,
  entranceDuration: 900,
  entranceStagger: 90,
  rings: [
    { angle: -32, radiusX: 186, radiusY: 72, period: 24, direction: 1 },
    { angle: 32, radiusX: 194, radiusY: 78, period: 30, direction: -1 },
    { angle: 90, radiusX: 180, radiusY: 68, period: 36, direction: 1 },
  ],
  labels: {
    top: 'AN EVER-EVOLVING EXPLORATION',
    bottom: 'IDEAS ↔ EXPERIMENTS ↔ PROGRESS',
    build: 'Build with purpose',
    learn: 'Stay curious',
  },
};
