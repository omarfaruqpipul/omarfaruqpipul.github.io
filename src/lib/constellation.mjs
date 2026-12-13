/** Pure geometry shared by Astro's static SVG and the browser controller.
 * A seeded generator keeps every build and first client frame identical.
 * All points fit a 640 × 460 viewBox; no canvas, WebGL or network is required.
 */
export function createConstellation(count, seed = 27) {
  let state = seed >>> 0;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const nodes = Array.from({ length: count }, (_, index) => {
    const height = 1 - (2 * (index + 0.5)) / count;
    const angle = index * goldenAngle + random() * 0.3;
    // Some interior points give the mesh depth rather than a hollow globe.
    const radius = index % 5 === 0 ? 0.46 + random() * 0.2 : 0.82 + random() * 0.18;
    const ring = Math.sqrt(1 - height * height);
    return {
      x: Math.cos(angle) * ring * radius * 185,
      y: height * radius * 150,
      z: Math.sin(angle) * ring * radius * 150,
      phase: random() * Math.PI * 2,
      hub: index % 9 === 0,
    };
  });
  const edges = [];
  const known = new Set();
  const add = (a, b) => {
    const key = `${Math.min(a, b)}:${Math.max(a, b)}`;
    if (known.has(key)) return;
    known.add(key);
    edges.push({ a: Math.min(a, b), b: Math.max(a, b) });
  };
  nodes.forEach((node, index) => {
    const neighbors = nodes
      .map((other, i) => ({
        index: i,
        distance: (node.x - other.x) ** 2 + (node.y - other.y) ** 2 + (node.z - other.z) ** 2,
      }))
      .filter((other) => other.index !== index)
      .sort((a, b) => a.distance - b.distance);
    neighbors.slice(0, 3).forEach((other) => add(index, other.index));
    // Connect every new point to an earlier point so the whole graph is joined.
    const previous = neighbors.find((other) => other.index < index);
    if (previous) add(index, previous.index);
  });
  return { nodes, edges };
}

/** Project rotating 3D nodes into a fixed frame. Depth controls scale/opacity.
 * @param {ReturnType<typeof createConstellation>['nodes']} nodes
 * @param {number} time elapsed seconds, excluding paused/hidden time
 * @param {{rotationPeriod:number, driftAmplitude:number, pointerStrength:number}} config
 * @param {number} pointerX normalized pointer offset (-1 to 1)
 * @param {number} pointerY normalized pointer offset (-1 to 1)
 */
export function projectConstellation(nodes, time, config, pointerX = 0, pointerY = 0) {
  const yaw =
    (time * Math.PI * 2) / config.rotationPeriod + 0.35 + pointerX * config.pointerStrength;
  const pitch = 0.18 + Math.sin(time * 0.17) * 0.12 - pointerY * config.pointerStrength;
  const roll = -0.16 + Math.sin(time * 0.11) * 0.08;
  return nodes.map((node, index) => {
    const drift = config.driftAmplitude;
    const x = node.x + Math.sin(time * 0.4 + node.phase) * drift;
    const y = node.y + Math.sin(time * 0.32 + node.phase * 1.7) * drift;
    const z = node.z + Math.cos(time * 0.36 + node.phase) * drift;
    const yawX = x * Math.cos(yaw) + z * Math.sin(yaw);
    const yawZ = -x * Math.sin(yaw) + z * Math.cos(yaw);
    const pitchY = y * Math.cos(pitch) - yawZ * Math.sin(pitch);
    const pitchZ = y * Math.sin(pitch) + yawZ * Math.cos(pitch);
    const scale = 850 / (850 - pitchZ);
    const depth = Math.max(0, Math.min(1, (pitchZ + 210) / 420));
    return {
      x: 320 + (yawX * Math.cos(roll) - pitchY * Math.sin(roll)) * scale,
      y: 230 + (yawX * Math.sin(roll) + pitchY * Math.cos(roll)) * scale,
      depth,
      radius: (node.hub ? 3.2 : 1.5) * scale + depth * 0.7,
      opacity: 0.3 + depth * 0.7,
      // Gentle luminance changes, with no abrupt flashing.
      halo: (0.7 + Math.sin(time * 0.7 + index) * 0.15) * depth,
    };
  });
}

/** Pulses fade before switching edges; a short trailing segment suggests travel.
 * @param {ReturnType<typeof projectConstellation>} points
 * @param {ReturnType<typeof createConstellation>['edges']} edges
 * @param {number} index pulse index
 * @param {number} time elapsed seconds
 * @param {number} duration seconds per edge
 */
export function projectPulse(points, edges, index, time, duration) {
  const phase = time / duration + index * 0.173;
  const progress = phase % 1;
  const edge = edges[(index * 13 + Math.floor(phase) * 7) % edges.length];
  const a = points[index % 2 ? edge.b : edge.a];
  const b = points[index % 2 ? edge.a : edge.b];
  const tail = Math.max(0, progress - 0.18);
  return {
    x: a.x + (b.x - a.x) * progress,
    y: a.y + (b.y - a.y) * progress,
    tailX: a.x + (b.x - a.x) * tail,
    tailY: a.y + (b.y - a.y) * tail,
    opacity: Math.sin(progress * Math.PI) * (0.45 + (a.depth + b.depth) * 0.275),
  };
}
