/** Homepage-only orbital controller. A single frame loop moves SVG geometry;
 * it stops entirely when paused, offscreen, hidden, or reduced motion is enabled.
 * Entrance effects use Web Animations without touching the H1 or hero layout,
 * keeping the shared sticky-heading measurements stable.
 */
import { heroMotion as config } from '../lib/hero-motion';

document.querySelectorAll<HTMLElement>('[data-hero-orbit]').forEach((root) => {
  const art = root.querySelector<HTMLElement>('.hero-art')!;
  const depth = root.querySelector<HTMLElement>('.orbital-depth')!;
  const button = root.querySelector<HTMLButtonElement>('.hero-motion-toggle')!;
  const buttonLabel = button.querySelector<HTMLElement>('[data-motion-label]')!;
  const buttonSymbol = button.querySelector<HTMLElement>('.hero-motion-symbol')!;
  const halo = root.querySelector<SVGElement>('.orbital-halo')!;
  const core = root.querySelector<SVGElement>('.orbital-core')!;
  const glint = root.querySelector<SVGElement>('.orbital-glint')!;
  const guides = root.querySelector<SVGElement>('.orbital-guides')!;
  const labels = [...root.querySelectorAll<HTMLElement>('[data-orbit-label]')];
  const rings = [...root.querySelectorAll<SVGElement>('[data-orbit-ring]')].map((node, index) => ({
    node,
    settings: config.rings[index],
    signal: node.querySelector<SVGElement>('.orbital-signal')!,
    particles: [...node.querySelectorAll<SVGElement>('[data-orbit-particle]')],
  }));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const printMedia = matchMedia('print');
  let inView = false;
  let userPaused = false;
  let frame = 0;
  let lastTime = 0;
  let elapsed = 0;
  let entered = false;
  let x = 0,
    y = 0,
    targetX = 0,
    targetY = 0;
  const entrances: Animation[] = [];
  const running = () =>
    config.enabled &&
    inView &&
    !userPaused &&
    !reduced.matches &&
    !document.hidden &&
    !printMedia.matches;

  /** Plain SVG transforms work at every size and need no external motion library.
   * Particles stay on their ring ellipse as each ring gently changes its angle.
   */
  function draw(time: number) {
    rings.forEach(({ node, settings, signal, particles }) => {
      const phase = (time / settings.period) * Math.PI * 2 * settings.direction;
      node.setAttribute(
        'transform',
        `rotate(${settings.angle + Math.sin(phase * 0.5) * 12} 250 225)`,
      );
      signal.setAttribute('stroke-dashoffset', String(-time / settings.period));
      particles.forEach((particle) => {
        const angle = phase + Number(particle.dataset.phase);
        particle.setAttribute(
          'transform',
          `translate(${250 + Math.cos(angle) * settings.radiusX} ${225 + Math.sin(angle) * settings.radiusY})`,
        );
      });
    });
    guides.setAttribute('transform', `rotate(${Math.sin(time / 18) * 4} 250 225)`);
    core.setAttribute(
      'transform',
      `translate(${x * config.layerShift * 0.4} ${Math.sin(time * 0.6) * 2 + y * config.layerShift * 0.4})`,
    );
    halo.setAttribute('opacity', String(0.75 + Math.sin(time * 0.5) * 0.15));
    glint.style.opacity = String(0.1 + Math.sin(time * 0.65) * 0.04);
    labels.forEach((label, index) => {
      label.style.transform = `translate(${x * config.layerShift * (index ? -0.5 : 0.7)}px, ${Math.sin(time * 0.75 + index * 2) * 4 + y * config.layerShift}px)`;
    });
    depth.style.transform = `rotateX(${-y * config.maxTilt}deg) rotateY(${x * config.maxTilt}deg)`;
  }

  function tick(now: number) {
    frame = 0;
    if (!running()) return;
    // Clamp the delta after a busy frame; resume never jumps through hidden time.
    const delta = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0;
    lastTime = now;
    elapsed += delta;
    const blend = 1 - Math.exp(-config.pointerSmoothing * delta);
    x += (targetX - x) * blend;
    y += (targetY - y) * blend;
    draw(elapsed);
    frame = requestAnimationFrame(tick);
  }

  function entrance() {
    if (entered) return;
    entered = true;
    const options = {
      duration: config.entranceDuration,
      easing: 'cubic-bezier(.2,.7,.2,1)',
      fill: 'backwards' as FillMode,
    };
    rings.forEach(({ node }, index) => {
      const track = node.querySelector<SVGElement>('.orbital-track')!;
      entrances.push(
        track.animate(
          [
            { strokeDasharray: '1', strokeDashoffset: '1', opacity: 0.2 },
            { strokeDasharray: '1', strokeDashoffset: '0', opacity: 1 },
          ],
          { ...options, delay: index * config.entranceStagger },
        ),
      );
      node.querySelectorAll('[data-orbit-particle]').forEach((particle) => {
        entrances.push(
          particle.animate([{ opacity: 0 }, { opacity: 1 }], {
            ...options,
            delay: index * config.entranceStagger + 150,
          }),
        );
      });
    });
    entrances.push(core.animate([{ opacity: 0 }, { opacity: 1 }], options));
    labels.forEach((label, index) =>
      entrances.push(
        label.animate([{ opacity: 0 }, { opacity: 1 }], {
          ...options,
          delay: 200 + index * config.entranceStagger,
        }),
      ),
    );
  }

  function sync() {
    button.hidden = !config.enabled;
    button.disabled = reduced.matches;
    buttonLabel.textContent = reduced.matches
      ? 'Motion reduced'
      : userPaused
        ? 'Resume animation'
        : 'Pause animation';
    buttonSymbol.textContent = reduced.matches ? '—' : userPaused ? '▷' : 'Ⅱ';
    root.dataset.motionState = !config.enabled
      ? 'static'
      : reduced.matches
        ? 'reduced'
        : running()
          ? 'running'
          : 'paused';
    if (running()) {
      entrance();
      entrances.filter((a) => a.playState === 'paused').forEach((a) => a.play());
      if (!frame) {
        lastTime = 0;
        frame = requestAnimationFrame(tick);
      }
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
      lastTime = 0;
      entrances.filter((a) => a.playState === 'running' || a.pending).forEach((a) => a.pause());
      if (reduced.matches || !config.enabled || printMedia.matches) {
        entrances.forEach((a) => a.cancel());
        // Static mode must show every element, even if toggled during entrance.
        entered = true;
        x = y = targetX = targetY = 0;
        depth.style.transform = 'none';
        core.removeAttribute('transform');
        labels.forEach((label) => label.style.removeProperty('transform'));
      }
    }
  }

  button.addEventListener('click', () => {
    userPaused = !userPaused;
    sync();
  });
  art.addEventListener('pointermove', (event) => {
    if (!finePointer.matches || event.pointerType !== 'mouse' || !running()) return;
    const rect = art.getBoundingClientRect();
    targetX = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1));
    targetY = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1));
  });
  const resetPointer = () => {
    targetX = targetY = 0;
  };
  art.addEventListener('pointerleave', resetPointer);
  finePointer.addEventListener('change', () => {
    resetPointer();
  });
  reduced.addEventListener('change', sync);
  printMedia.addEventListener('change', sync);
  document.addEventListener('visibilitychange', () => {
    resetPointer();
    sync();
  });
  // Observe only the art, not the tall mobile hero: offscreen drawing does no work.
  new IntersectionObserver(
    (entries) => {
      // Mobile layout/scroll changes can queue multiple entries for this target
      // in one callback. The newest state wins, not the initial offscreen state.
      inView = entries[entries.length - 1].isIntersecting;
      if (!inView) resetPointer();
      sync();
    },
    { threshold: 0 },
  ).observe(art);

  // Supporting text enters independently when the hero is initially onscreen.
  // H1 is deliberately excluded: its dimensions and sticky transition stay stable.
  const hero = root.closest<HTMLElement>('.hero');
  if (
    config.enabled &&
    !reduced.matches &&
    hero &&
    hero.getBoundingClientRect().top < innerHeight
  ) {
    hero.querySelectorAll<HTMLElement>('[data-hero-enter]').forEach((element, index) => {
      const animation = element.animate(
        [
          { opacity: 0.3, translate: '0 10px' },
          { opacity: 1, translate: '0 0' },
        ],
        {
          duration: config.entranceDuration * 0.7,
          delay: index * config.entranceStagger,
          easing: 'cubic-bezier(.2,.7,.2,1)',
          fill: 'backwards',
        },
      );
      // Copy stays readable immediately if the visitor requests reduced motion.
      reduced.addEventListener('change', () => {
        if (reduced.matches) animation.cancel();
      });
    });
  }
  sync();
});
