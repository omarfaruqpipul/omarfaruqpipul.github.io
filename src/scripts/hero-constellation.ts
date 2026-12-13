/** A single frame loop projects the active SVG network. Pausing stops rotation,
 * drift, pulses, glows and pointer easing together. Hidden layouts do no drawing.
 * Static SVG comes from the same geometry functions, avoiding first-frame jumps.
 */
import { heroMotion as config } from '../lib/hero-motion';
import { createConstellation, projectConstellation, projectPulse } from '../lib/constellation.mjs';

document.querySelectorAll<HTMLElement>('[data-hero-constellation]').forEach((root) => {
  const art = root.querySelector<HTMLElement>('.constellation-art')!;
  const button = root.querySelector<HTMLButtonElement>('.hero-motion-toggle')!;
  const label = button.querySelector<HTMLElement>('[data-motion-label]')!;
  const symbol = button.querySelector<HTMLElement>('[data-motion-symbol]')!;
  const narrow = matchMedia('(max-width: 600px)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const print = matchMedia('print');
  const diagrams = [...root.querySelectorAll<SVGSVGElement>('[data-constellation-layout]')].map(
    (svg) => {
      const nodes = [...svg.querySelectorAll<SVGGElement>('[data-constellation-node]')].map(
        (element) => ({
          element,
          core: element.querySelector<SVGCircleElement>('[data-node-core]')!,
          glow: element.querySelector<SVGCircleElement>('[data-node-glow]')!,
        }),
      );
      return {
        svg,
        graph: createConstellation(nodes.length, config.seed),
        nodes,
        edges: [...svg.querySelectorAll<SVGLineElement>('[data-constellation-edge]')],
        pulses: [...svg.querySelectorAll<SVGGElement>('[data-constellation-pulse]')].map(
          (element) => ({
            element,
            point: element.querySelector<SVGGElement>('[data-pulse-point]')!,
            trail: element.querySelector<SVGLineElement>('line')!,
          }),
        ),
      };
    },
  );
  let inView = false;
  let userPaused = false;
  let frame = 0;
  let elapsed = 0;
  let lastTime = 0;
  let x = 0,
    y = 0,
    targetX = 0,
    targetY = 0;
  const running = () =>
    config.enabled &&
    inView &&
    !userPaused &&
    !document.hidden &&
    !reduced.matches &&
    !print.matches;

  function draw() {
    const diagram = diagrams.find(
      (item) => item.svg.dataset.constellationLayout === (narrow.matches ? 'mobile' : 'desktop'),
    )!;
    const points = projectConstellation(diagram.graph.nodes, elapsed, config, x, y);
    diagram.nodes.forEach(({ element, core, glow }, index) => {
      const point = points[index];
      element.setAttribute('transform', `translate(${point.x} ${point.y})`);
      element.setAttribute('opacity', String(point.opacity));
      core.setAttribute('r', String(point.radius));
      glow.setAttribute('r', String(point.radius * 5));
      glow.setAttribute('opacity', String(point.halo * config.glowIntensity));
    });
    diagram.edges.forEach((line, index) => {
      const edge = diagram.graph.edges[index];
      const a = points[edge.a],
        b = points[edge.b];
      line.setAttribute('x1', String(a.x));
      line.setAttribute('y1', String(a.y));
      line.setAttribute('x2', String(b.x));
      line.setAttribute('y2', String(b.y));
      line.setAttribute('opacity', String(0.12 + (a.depth + b.depth) * 0.22));
    });
    diagram.pulses.forEach(({ element, point, trail }, index) => {
      const pulse = projectPulse(points, diagram.graph.edges, index, elapsed, config.pulseDuration);
      element.setAttribute('opacity', String(pulse.opacity));
      point.setAttribute('transform', `translate(${pulse.x} ${pulse.y})`);
      trail.setAttribute('x1', String(pulse.tailX));
      trail.setAttribute('y1', String(pulse.tailY));
      trail.setAttribute('x2', String(pulse.x));
      trail.setAttribute('y2', String(pulse.y));
    });
    // Observable interaction state also makes touch/pause behavior inspectable.
    root.dataset.pointerX = x.toFixed(3);
    root.dataset.pointerY = y.toFixed(3);
  }

  function tick(now: number) {
    frame = 0;
    if (!running()) return;
    // Ignore time spent paused and cap large deltas after a busy browser frame.
    const delta = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0;
    lastTime = now;
    elapsed += delta;
    const blend = 1 - Math.exp(-config.pointerSmoothing * delta);
    x += (targetX - x) * blend;
    y += (targetY - y) * blend;
    draw();
    frame = requestAnimationFrame(tick);
  }
  const resetPointer = () => {
    targetX = targetY = 0;
  };

  function sync() {
    button.hidden = !config.enabled;
    button.disabled = reduced.matches;
    const text = reduced.matches
      ? 'Motion reduced'
      : userPaused
        ? 'Resume animation'
        : 'Pause animation';
    label.textContent = text;
    button.setAttribute('aria-label', text);
    symbol.textContent = reduced.matches ? '—' : userPaused ? '▷' : 'Ⅱ';
    root.dataset.motionState = !config.enabled
      ? 'static'
      : reduced.matches
        ? 'reduced'
        : running()
          ? 'running'
          : 'paused';
    if (running()) {
      if (!frame) {
        lastTime = 0;
        frame = requestAnimationFrame(tick);
      }
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
      lastTime = 0;
      if (reduced.matches || print.matches || !config.enabled) {
        // Restore the readable initial composition for static/reduced-motion use.
        elapsed = x = y = targetX = targetY = 0;
        draw();
      }
    }
  }
  button.addEventListener('click', () => {
    userPaused = !userPaused;
    sync();
  });
  art.addEventListener('pointermove', (event) => {
    if (!finePointer.matches || event.pointerType !== 'mouse' || !running()) return;
    const box = art.getBoundingClientRect();
    targetX = Math.max(-1, Math.min(1, ((event.clientX - box.left) / box.width) * 2 - 1));
    targetY = Math.max(-1, Math.min(1, ((event.clientY - box.top) / box.height) * 2 - 1));
  });
  art.addEventListener('pointerleave', resetPointer);
  finePointer.addEventListener('change', () => {
    resetPointer();
    if (!finePointer.matches) {
      x = y = 0;
      draw();
    }
  });
  reduced.addEventListener('change', sync);
  print.addEventListener('change', sync);
  document.addEventListener('visibilitychange', () => {
    resetPointer();
    sync();
  });
  narrow.addEventListener('change', draw);
  new IntersectionObserver(
    (entries) => {
      inView = entries[entries.length - 1].isIntersecting;
      if (!inView) resetPointer();
      sync();
    },
    { threshold: 0 },
  ).observe(art);
  draw();
  sync();
});
