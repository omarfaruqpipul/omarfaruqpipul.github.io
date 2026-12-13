/** EDIT HERE: decorative constellation settings. Periods/durations are seconds;
 * driftAmplitude is in SVG units; pointerStrength is radians. Colors live in
 * hero-constellation.css. Keep node counts modest for smooth mobile rendering.
 */
export const heroMotion = {
  enabled: true,
  seed: 27,
  desktopNodes: 48,
  mobileNodes: 28,
  desktopPulses: 8,
  mobilePulses: 5,
  rotationPeriod: 42,
  pulseDuration: 3.6,
  driftAmplitude: 9,
  pointerStrength: 0.22,
  pointerSmoothing: 7,
  glowIntensity: 0.65,
  // Shared page entrances also use these millisecond values; keep them separate
  // from the continuous artwork so other page animations remain unchanged.
  entranceDuration: 550,
  entranceStagger: 80,
};
