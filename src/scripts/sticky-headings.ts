/** One visual heading rail for the whole page. Original headings remain in the
 * document (and accessibility tree); the rail contains plain, aria-hidden text.
 * To exclude an area, add data-no-sticky to its wrapper. H3 card titles never pin.
 * All measurements use live layout, so filters, disclosures, fonts and resizing
 * cannot leave stale section boundaries. No scrolling library is required.
 */
export {};

// EDIT HERE: motion/enablement. Compact typography is in sticky-headings.css.
const settings = { enabled: true, duration: 220, inset: 12, shrinkRatio: 0.75, minimumSize: 14 };
const main = document.querySelector<HTMLElement>('main');
const navigation = document.querySelector<HTMLElement>('.site-header');
if (settings.enabled && main && navigation) {
  const excluded =
    '[data-no-sticky], .empty-state, dialog, #resume-print-output, #resume-print-blocked, .project-visual, [aria-hidden="true"]';
  const headings = [...main.querySelectorAll<HTMLElement>('h1, h2')].filter(
    (heading) => !heading.closest(excluded),
  );
  const rail = document.createElement('div');
  rail.className = 'sticky-title-rail';
  rail.setAttribute('aria-hidden', 'true');
  rail.hidden = true;
  const shell = document.createElement('div');
  shell.className = 'shell';
  const label = document.createElement('div');
  label.className = 'sticky-title-label';
  shell.append(label);
  rail.append(shell);
  document.body.append(rail);

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const printMedia = matchMedia('print');
  let current: HTMLElement | undefined;
  let frame = 0;
  let motion: Animation | undefined;
  let printing = false;
  const returning = new Map<HTMLElement, { animation: Animation; top: number }>();
  // A heading growing back into place must not cross its own activation threshold
  // because of its visual transform. Use its unchanged document position instead.
  const headingTop = (heading: HTMLElement) =>
    returning.has(heading)
      ? returning.get(heading)!.top - scrollY
      : heading.getBoundingClientRect().top;

  function restoreHeading() {
    if (!current) return;
    const original = current.getBoundingClientRect();
    const compact = label.getBoundingClientRect();
    current.removeAttribute('data-sticky-active');
    // Reverse the compact-to-large motion when scrolling back across the title.
    if (
      !printing &&
      !printMedia.matches &&
      !reduced.matches &&
      original.top > navigation!.getBoundingClientRect().bottom + settings.inset &&
      original.top < navigation!.getBoundingClientRect().bottom + 90
    ) {
      const scale =
        parseFloat(getComputedStyle(label).fontSize) /
        parseFloat(getComputedStyle(current).fontSize);
      const heading = current;
      const animation = heading.animate(
        [
          {
            transformOrigin: 'left top',
            transform: `translate(${compact.left - original.left}px, ${compact.top - original.top}px) scale(${scale})`,
          },
          { transformOrigin: 'left top', transform: 'none' },
        ],
        { duration: settings.duration, easing: 'cubic-bezier(.2,.7,.2,1)' },
      );
      returning.set(heading, { animation, top: original.top + scrollY });
      animation.finished
        .then(() => {
          returning.delete(heading);
          schedule();
        })
        .catch(() => {});
    }
  }

  function clear() {
    restoreHeading();
    current = undefined;
    motion?.cancel();
    rail.hidden = true;
    rail.removeAttribute('data-heading');
  }

  function update() {
    frame = 0;
    const navBottom = navigation!.getBoundingClientRect().bottom;
    document.documentElement.style.setProperty('--navigation-height', `${navBottom}px`);
    rail.style.top = `${navBottom}px`;
    if (
      printing ||
      printMedia.matches ||
      document.querySelector('dialog[open], #mobile-nav.is-open')
    ) {
      clear();
      return;
    }
    const available = headings.filter((heading) => heading.getClientRects().length > 0);
    // Only the latest crossed heading can be active. An earlier page title must
    // never reappear in the gap after a later section has ended.
    let active: HTMLElement | undefined;
    let index = -1;
    available.forEach((heading, i) => {
      if (headingTop(heading) <= navBottom + settings.inset) {
        active = heading;
        index = i;
      }
    });
    if (!active) {
      clear();
      return;
    }
    // Markdown H2s share a prose wrapper; their next sibling heading defines
    // the boundary. Normal sections and résumé sections have explicit wrappers.
    const owner =
      active.tagName === 'H1' ? main! : active.closest<HTMLElement>('section, .prose') || main!;
    const end = Math.min(
      owner.getBoundingClientRect().bottom,
      available[index + 1] ? headingTop(available[index + 1]) : Infinity,
    );
    if (end <= navBottom) {
      clear();
      return;
    }
    // Small résumé headings should never become larger when they pin.
    const maximumSize = parseFloat(getComputedStyle(rail).getPropertyValue('--sticky-title-size'));
    label.style.fontSize = `${Math.min(
      maximumSize,
      Math.max(
        settings.minimumSize,
        parseFloat(getComputedStyle(active).fontSize) * settings.shrinkRatio,
      ),
    )}px`;

    if (active !== current) {
      returning.get(active)?.animation.cancel();
      returning.delete(active);
      const original = active.getBoundingClientRect();
      const originalStyle = getComputedStyle(active);
      restoreHeading();
      motion?.cancel();
      current = active;
      label.textContent = active.textContent?.replace(/\s+/g, ' ').trim() || '';
      rail.hidden = false;
      rail.dataset.heading = label.textContent;
      active.setAttribute('data-sticky-active', '');
      // Animate only the overlay: its changing text size never reflows the page.
      // For large scroll jumps, use a brief fade instead of flying text onscreen.
      if (!reduced.matches) {
        const close = Math.abs(original.top - navBottom) < 90;
        const target = label.getBoundingClientRect();
        motion = label.animate(
          close
            ? [
                {
                  fontSize: originalStyle.fontSize,
                  transform: `translate(${original.left - target.left}px, ${original.top - target.top}px)`,
                },
                { fontSize: getComputedStyle(label).fontSize, transform: 'translate(0, 0)' },
              ]
            : [
                { opacity: 0, transform: 'translateY(5px)' },
                { opacity: 1, transform: 'translateY(0)' },
              ],
          { duration: settings.duration, easing: 'cubic-bezier(.2,.7,.2,1)' },
        );
        motion.finished.then(schedule).catch(() => {});
      }
    }
    // Clip/push the outgoing rail upward at its boundary, like native sticky.
    // Translation is scroll-driven; entry typography is time-animated separately.
    const height = rail.offsetHeight;
    rail.style.transform = `translateY(${Math.min(0, end - navBottom - height)}px)`;
    document.documentElement.style.setProperty(
      '--sticky-anchor-offset',
      `${navBottom + height + 16}px`,
    );
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('hashchange', schedule);
  document.addEventListener('toggle', schedule, true);
  reduced.addEventListener('change', () => {
    motion?.cancel();
    returning.forEach(({ animation }) => animation.cancel());
    returning.clear();
    schedule();
  });
  window.addEventListener('beforeprint', () => {
    printing = true;
    returning.forEach(({ animation }) => animation.cancel());
    returning.clear();
    clear();
  });
  window.addEventListener('afterprint', () => {
    printing = false;
    schedule();
  });
  printMedia.addEventListener('change', schedule);
  // ResizeObserver covers filters, expanded details and images without polling.
  const resize = new ResizeObserver(schedule);
  resize.observe(main);
  resize.observe(navigation);
  new MutationObserver(schedule).observe(document.querySelector('#mobile-nav') || navigation, {
    attributes: true,
    attributeFilter: ['class'],
  });
  document.fonts.ready.then(schedule);
  schedule();
}
