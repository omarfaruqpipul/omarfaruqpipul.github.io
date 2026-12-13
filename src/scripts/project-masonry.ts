/** Pack natural-height project cards while retaining their HTML and focus order.
 * The unenhanced grid remains readable without JavaScript or ResizeObserver.
 */
const print = matchMedia('print');
const cardGap = 24;

if (typeof ResizeObserver !== 'undefined') {
  document.querySelectorAll<HTMLElement>('.project-grid').forEach((grid) => {
    const cards = [...grid.querySelectorAll<HTMLElement>(':scope > .project-card')];
    let frame = 0;
    let gridWidth = -1;

    function layout() {
      frame = 0;
      const columns = getComputedStyle(grid).gridTemplateColumns.split(/\s+/).length;
      if (print.matches || columns < 2 || cards.length < 2) {
        delete grid.dataset.masonry;
        cards.forEach((card) => card.style.removeProperty('grid-row-end'));
        return;
      }

      // Measure all cards before writing. Translation-only entrance animations
      // do not affect their measured heights, and spans do not stretch cards.
      const spans = cards.map((card) =>
        card.hidden ? '' : `span ${Math.ceil(card.getBoundingClientRect().height + cardGap)}`,
      );
      cards.forEach((card, index) => {
        if (card.style.gridRowEnd !== spans[index]) card.style.gridRowEnd = spans[index];
      });
      grid.dataset.masonry = '';
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(layout);
    }

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.target === grid) {
          // Row-span updates change grid height; only its width needs another pass.
          if (entry.contentRect.width !== gridWidth) {
            gridWidth = entry.contentRect.width;
            schedule();
          }
        } else {
          schedule();
        }
      }
    });
    observer.observe(grid);
    cards.forEach((card) => observer.observe(card, { box: 'border-box' }));

    // Filtering changes `hidden`; observing only that attribute avoids feedback
    // from this controller's own style updates or entrance animations.
    new MutationObserver(schedule).observe(grid, {
      attributes: true,
      attributeFilter: ['hidden'],
      subtree: true,
    });
    grid.addEventListener('toggle', schedule, true);
    window.addEventListener('resize', schedule);
    print.addEventListener('change', schedule);
    document.fonts.ready.then(schedule);
    schedule();
  });
}

export {};
