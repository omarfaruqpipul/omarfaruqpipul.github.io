/**
 * Select and paginate a print-only résumé. No source data is mutated.
 * Each sheet is exactly A4 with its own padding (see resume.css). Measurement
 * uses those same DOM nodes/styles, after local fonts and images are ready.
 * We split only between paragraph/bullet/link blocks; an indivisible oversized
 * block is reported instead of clipped or shrunk into unreadable text.
 */
export {};

const source = document.querySelector<HTMLElement>('[data-resume-source]');
const dialog = document.querySelector<HTMLDialogElement>('#resume-print-dialog');
const output = document.querySelector<HTMLElement>('#resume-print-output');
const preview = document.querySelector<HTMLElement>('#resume-preview-pages');
const opener = document.querySelector<HTMLButtonElement>('#open-print-dialog');
const printButton = document.querySelector<HTMLButtonElement>('#print-selected');
const status = document.querySelector<HTMLElement>('#print-status');
const countLabel = document.querySelector<HTMLElement>('[data-preview-count]');
const STORAGE_KEY = 'portfolio-resume-selection-v1';

if (source && dialog && output && preview && opener && printButton && status && countLabel) {
  const controls = [...dialog.querySelectorAll<HTMLInputElement>('[data-selection]')];
  const defaults = Object.fromEntries(
    controls.map((control) => [control.dataset.selection!, control.dataset.default === 'true']),
  );
  let selection: Record<string, boolean> = { ...defaults };
  // Copy only known boolean values. Removed IDs are discarded; new IDs keep defaults.
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    if (saved && typeof saved === 'object')
      for (const key of Object.keys(defaults))
        if (typeof saved[key] === 'boolean') selection[key] = saved[key];
  } catch {
    /* Storage can be disabled; the dialog still works for this visit. */
  }
  let ready = false;
  let valid = false;
  let frame = 0;
  let reopenAfterPrint = false;

  function syncControls() {
    controls.forEach((control) => {
      control.checked = selection[control.dataset.selection!];
      const group = control.closest<HTMLElement>('[data-control-section]');
      const entry = control.closest<HTMLElement>('[data-control-entry]');
      const isSection = control.dataset.selection!.startsWith('section:');
      const isEntry = control.dataset.selection!.startsWith('entry:');
      control.disabled =
        !isSection &&
        ((!!group && !selection[`section:${group.dataset.controlSection}`]) ||
          (!isEntry && !!entry && !selection[`entry:${entry.dataset.controlEntry}`]));
    });
  }
  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(selection));
    } catch {
      /* Nonessential preference. */
    }
  }

  /** Clone text and links only from the trusted server-rendered résumé. */
  function selectedDocument() {
    const clone = source!.cloneNode(true) as HTMLElement;
    clone.querySelectorAll<HTMLElement>('[data-choice]').forEach((node) => {
      if (!selection[node.dataset.choice!]) node.remove();
      else node.hidden = false;
    });
    clone.querySelectorAll<HTMLElement>('.cv-entry').forEach((entry) => {
      if (!entry.textContent?.trim()) entry.remove();
    });
    clone.querySelectorAll<HTMLElement>('.cv-section').forEach((section) => {
      if (!section.querySelector('.cv-entry')) section.remove();
    });
    clone.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'));
    // Avoid duplicate document-level headings in the modal and offscreen copy.
    const name = clone.querySelector('h1');
    if (name) {
      const heading = document.createElement('h2');
      heading.className = name.className;
      heading.textContent = name.textContent;
      name.replaceWith(heading);
    }
    return clone;
  }

  /** Each page has a shared top and two independent columns. Fill full-width
   * sections first, then flow each column through the same sequence of pages.
   * Measure the real available height: never scale fonts or discard blocks.
   */
  function paginate(documentCopy: HTMLElement, compact: boolean) {
    output!.replaceChildren();
    type Placement = 'full' | 'main' | 'sidebar';
    const sheets: {
      sheet: HTMLElement;
      body: HTMLElement;
      full: HTMLElement;
      main: HTMLElement;
      sidebar: HTMLElement;
    }[] = [];
    const oversized = new Set<string>();
    function getSheet(index: number) {
      if (sheets[index]) return sheets[index];
      const sheet = document.createElement('div');
      sheet.className = `resume-sheet${compact ? ' density-compact' : ''}`;
      const body = document.createElement('div');
      body.className = 'resume-sheet-content';
      const header =
        index === 0
          ? (documentCopy.querySelector('.cv-header')!.cloneNode(true) as HTMLElement)
          : document.createElement('p');
      if (index > 0) {
        header.className = 'cv-running-header';
        header.textContent = `${documentCopy.querySelector('.cv-name')?.textContent || 'Résumé'} · continued`;
      }
      const full = document.createElement('div');
      full.className = 'cv-full';
      const columns = document.createElement('div');
      columns.className = 'cv-columns';
      const main = document.createElement('div');
      main.className = 'cv-column cv-main';
      const sidebar = document.createElement('div');
      sidebar.className = 'cv-column cv-sidebar';
      columns.append(main, sidebar);
      body.append(header, full, columns);
      sheet.append(body);
      output!.append(sheet);
      const record = { sheet, body, full, main, sidebar };
      sheets.push(record);
      if (header.getBoundingClientRect().height > body.clientHeight)
        oversized.add('Identity/contact header');
      return record;
    }
    getSheet(0);
    function flow(placement: Placement, startPage: number) {
      let pageIndex = startPage;
      let target = getSheet(pageIndex)[placement];
      function fits() {
        const page = getSheet(pageIndex);
        // Full-width sections determine the space left for the two columns.
        // Column boxes have a fixed available height, even when their text overflows.
        return placement === 'full'
          ? page.full.getBoundingClientRect().bottom <=
              page.body.getBoundingClientRect().bottom + 0.5
          : target.scrollHeight <= target.clientHeight + 1 &&
              target.scrollWidth <= target.clientWidth + 1;
      }
      function nextPage() {
        pageIndex++;
        target = getSheet(pageIndex)[placement];
      }
      function makeGroup(original: HTMLElement) {
        const group = original.cloneNode(false) as HTMLElement;
        group.append(original.querySelector('.cv-section-title')!.cloneNode(true));
        target.append(group);
        return group;
      }
      const groups = [...documentCopy.querySelectorAll<HTMLElement>('.cv-section')].filter(
        (section) => (section.dataset.placement || 'main') === placement,
      );
      for (const originalGroup of groups) {
        let group: HTMLElement | undefined;
        for (const originalEntry of originalGroup.querySelectorAll<HTMLElement>('.cv-entry')) {
          if (!group) group = makeGroup(originalGroup);
          let entry = originalEntry.cloneNode(true) as HTMLElement;
          group.append(entry);
          if (fits()) continue;
          entry.remove();
          if (!group.querySelector('.cv-entry')) {
            group.remove();
            group = undefined;
          }
          // Try a complete entry on a fresh page before splitting its blocks.
          // Do not create an empty continuation page for an oversized first entry.
          if (
            target.querySelector('.cv-entry') ||
            pageIndex === 0 ||
            (getSheet(pageIndex).full.children.length && placement !== 'full')
          )
            nextPage();
          group = makeGroup(originalGroup);
          group.append(entry);
          if (fits()) continue;
          entry.remove();
          const lead = originalEntry.querySelector<HTMLElement>('.cv-entry-lead');
          const blocks = [...originalEntry.children].filter((node) => node !== lead);
          const label =
            lead?.querySelector('h3')?.textContent?.trim() ||
            originalGroup.querySelector('h2')!.textContent!;
          function fragment(continued: boolean) {
            const piece = originalEntry.cloneNode(false) as HTMLElement;
            if (lead) {
              const heading = lead.cloneNode(true) as HTMLElement;
              if (continued) heading.querySelector('h3')?.append(' (continued)');
              piece.append(heading);
            }
            group!.append(piece);
            return piece;
          }
          entry = fragment(false);
          if (!fits()) oversized.add(label);
          for (const originalBlock of blocks) {
            const block = originalBlock.cloneNode(true) as HTMLElement;
            entry.append(block);
            if (fits()) continue;
            block.remove();
            if ([...entry.children].some((node) => !node.classList.contains('cv-entry-lead'))) {
              nextPage();
              group = makeGroup(originalGroup);
              entry = fragment(true);
            }
            entry.append(block);
            if (!fits()) {
              oversized.add(label);
              getSheet(pageIndex).sheet.classList.add('sheet-overflow');
            }
          }
        }
      }
      return pageIndex;
    }
    const firstColumnPage = flow('full', 0);
    flow('main', firstColumnPage);
    flow('sidebar', firstColumnPage);
    // Remove only truly empty continuation pages, never selected content.
    for (const { sheet } of sheets.slice(1)) if (!sheet.querySelector('.cv-entry')) sheet.remove();
    const actual = [...output!.querySelectorAll<HTMLElement>('.resume-sheet')];
    actual.forEach((sheet, index) => {
      const footer = document.createElement('div');
      footer.className = 'sheet-footer';
      footer.textContent = `${index + 1} / ${actual.length}`;
      sheet.append(footer);
    });
    return {
      count: actual.length,
      oversized: [...oversized],
      sections: documentCopy.querySelectorAll('.cv-section').length,
    };
  }

  /** Preview is a visual mirror, never a second independently paginated document. */
  function mirrorPreview() {
    preview!.replaceChildren();
    for (const sheet of output!.children) {
      const frame = document.createElement('div');
      frame.className = 'preview-sheet-frame';
      const copy = sheet.cloneNode(true) as HTMLElement;
      copy.querySelectorAll('a').forEach((link) => link.setAttribute('tabindex', '-1'));
      frame.append(copy);
      preview!.append(frame);
    }
    scalePreview();
  }
  function scalePreview() {
    const available = preview!.clientWidth;
    const sheetWidth =
      output!.querySelector<HTMLElement>('.resume-sheet')?.getBoundingClientRect().width || 794;
    if (!available) return;
    const scale = Math.min(1, available / sheetWidth);
    preview!.style.setProperty('--preview-scale', String(scale));
    preview!.querySelectorAll<HTMLElement>('.preview-sheet-frame').forEach((frame) => {
      const sheet = frame.firstElementChild as HTMLElement;
      frame.style.height = `${Math.max(sheet.scrollHeight, sheet.offsetHeight) * scale}px`;
    });
  }
  function render() {
    syncControls();
    if (!ready) return;
    const selected = selectedDocument();
    let result = paginate(selected, false);
    if (result.count > 1 && !result.oversized.length) {
      const normalCount = result.count;
      const compact = paginate(selected, true);
      // Compact spacing is used only if it reduces the page count; font size stays 10pt.
      result = compact.count < normalCount ? compact : paginate(selected, false);
    }
    valid = result.sections > 0 && result.count <= 2 && !result.oversized.length;
    output!.dataset.valid = String(valid);
    output!.dataset.pages = String(result.count);
    printButton!.disabled = !valid;
    countLabel!.textContent = `${result.count} ${result.count === 1 ? 'page' : 'pages'} · A4`;
    status!.textContent = !result.sections
      ? 'Choose at least one section to print.'
      : result.oversized.length
        ? `Shorten or deselect an oversized block in: ${result.oversized.join(', ')}.`
        : result.count > 2
          ? `${result.count} pages selected. Deselect entries or details to fit within two pages.`
          : `Ready to print ${result.count === 1 ? 'one page' : 'two pages'}. All selected information is included.`;
    status!.classList.toggle('print-warning', !valid);
    mirrorPreview();
  }
  function scheduleRender() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(render);
  }

  dialog.addEventListener('change', (event) => {
    const control = event.target as HTMLInputElement;
    if (!control.dataset.selection) return;
    selection[control.dataset.selection] = control.checked;
    persist();
    scheduleRender();
  });
  dialog.querySelector('[data-select-all]')?.addEventListener('click', () => {
    Object.keys(selection).forEach((key) => (selection[key] = true));
    persist();
    render();
  });
  dialog.querySelector('[data-clear-all]')?.addEventListener('click', () => {
    Object.keys(selection).forEach((key) => (selection[key] = false));
    persist();
    render();
  });
  dialog.querySelector('[data-reset-selection]')?.addEventListener('click', () => {
    selection = { ...defaults };
    persist();
    render();
  });
  opener.addEventListener('click', () => {
    dialog.showModal();
    render();
  });
  dialog.querySelector('[data-close-print]')?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    if (!reopenAfterPrint) opener.focus();
  });
  new ResizeObserver(scalePreview).observe(preview);

  // Native printing uses the already measured sheets outside the modal's top layer.
  // Browser overrides can change pagination; the UI states the supported A4 settings.
  window.addEventListener('beforeprint', () => {
    document.body.classList.add('resume-printing');
    document.body.classList.toggle('resume-print-invalid', !ready || !valid);
  });
  window.addEventListener('afterprint', () => {
    document.body.classList.remove('resume-printing', 'resume-print-invalid');
    if (reopenAfterPrint) {
      reopenAfterPrint = false;
      dialog.showModal();
      scalePreview();
    }
  });
  printButton.addEventListener('click', () => {
    render();
    if (!valid) return;
    reopenAfterPrint = true;
    dialog.close();
    window.print();
  });
  syncControls();
  // Wait for assets before measuring, including a portrait that may initially be hidden.
  Promise.all([
    document.fonts.ready,
    ...[...source.querySelectorAll('img')].map((img) => img.decode().catch(() => undefined)),
  ]).then(() => {
    ready = true;
    render();
  });
}
