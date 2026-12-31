/** Keep browser choices separate from the public document. Preview and print
 * use the same sheets, measured in physical units once fonts are ready.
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
const paper = document.querySelector<HTMLSelectElement>('#paper-size')!;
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
  // A named @page applies the selected physical size only to the printed copy.
  try {
    if (localStorage.getItem('portfolio-resume-paper') === 'Letter') paper.value = 'Letter';
  } catch {
    /* Default to A4 when preferences are unavailable. */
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
      localStorage.setItem('portfolio-resume-paper', paper.value);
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
    clone
      .querySelectorAll('.cv-contact:empty, .cv-highlights:empty')
      .forEach((node) => node.remove());
    clone.querySelectorAll<HTMLElement>('.cv-entry').forEach((entry) => {
      if (
        !entry.textContent?.trim() ||
        (entry.matches('.cv-skill') && !entry.querySelector('.cv-summary'))
      )
        entry.remove();
    });
    clone.querySelectorAll<HTMLElement>('.cv-section').forEach((section) => {
      if (!section.querySelector('.cv-entry')) section.remove();
    });
    clone.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'));
    // A preview never adds another H1 to the page. Preserve heading level
    // when Chromium tags the selected copy for an accessible PDF.
    const name = clone.querySelector('h1')!;
    const heading = document.createElement('div');
    heading.className = name.className;
    heading.setAttribute('role', 'heading');
    heading.setAttribute('aria-level', '1');
    heading.textContent = name.textContent;
    name.replaceWith(heading);
    // Even a PDF printed from localhost should link to the public certificates.
    const canonical = document.querySelector<HTMLLinkElement>('link[rel=canonical]')?.href;
    if (canonical) {
      clone.querySelectorAll<HTMLAnchorElement>('a[href^="/"]').forEach((link) => {
        link.href = new URL(link.getAttribute('href')!, canonical).href;
      });
    }
    return clone;
  }

  /** A single top-to-bottom flow. Prefer moving an entire section to a new
   * page when short. Large sections can break between entries, and oversized
   * entries can break between bullets or within a long text paragraph.
   */
  function paginate(copy: HTMLElement) {
    output!.replaceChildren();
    output!.dataset.paper = paper.value;
    function nextPage() {
      const sheet = document.createElement('div');
      sheet.className = 'resume-sheet';
      sheet.dataset.paper = paper.value;
      const body = document.createElement('div');
      body.className = 'resume-sheet-content';
      sheet.append(body);
      output!.append(sheet);
      return body;
    }
    let body = nextPage();
    body.append(copy.querySelector('.cv-header')!);
    // Allow a small rounding buffer for physical page dimensions in Chromium.
    const fits = () => body.scrollHeight <= body.clientHeight;
    const sections = [...copy.querySelectorAll<HTMLElement>('.cv-section')];
    for (const section of sections) {
      body.append(section);
      if (fits()) continue;
      const height = section.getBoundingClientRect().height;
      section.remove();
      // Group short credentials and skill lists, without leaving large gaps
      // before a long section with several independent entries.
      if (height < body.clientHeight * 0.35) {
        body = nextPage();
        body.append(section);
        continue;
      }
      let group = section.cloneNode(false) as HTMLElement;
      group.append(section.querySelector('h2')!);
      body.append(group);
      function continueSection() {
        const hasEntries = !!group.querySelector('.cv-entry');
        if (hasEntries) group = section.cloneNode(false) as HTMLElement;
        else group.remove(); // carry the section title with its first entry
        body = nextPage();
        body.append(group);
      }
      for (const entry of [...section.querySelectorAll<HTMLElement>('.cv-entry')]) {
        group.append(entry);
        if (fits()) continue;
        entry.remove();
        // Let an oversized opening summary use the space under the name.
        if (body.querySelector('.cv-entry')) continueSection();
        group.append(entry);
        if (fits()) continue;

        // Flatten only the list for measurement. Recreate semantic lists on
        // each sheet and keep the original heading on the first fragment.
        const blocks = [...entry.children].flatMap((block) =>
          block.matches('ul') ? [...block.children] : [block],
        );
        entry.replaceChildren();
        let fragment = entry;
        function appendBlock(block: Element) {
          if (!block.matches('li')) return fragment.append(block);
          let list = fragment.querySelector('ul');
          if (!list) {
            list = document.createElement('ul');
            list.className = 'cv-highlights';
            fragment.append(list);
          }
          list.append(block);
        }
        function continueEntry() {
          continueSection();
          fragment = entry.cloneNode(false) as HTMLElement;
          group.append(fragment);
        }
        for (const block of blocks) {
          appendBlock(block);
          if (fits()) continue;
          block.remove();
          fragment.querySelector('ul:empty')?.remove();
          if (fragment.querySelector('.cv-summary, .cv-detail, li, .cv-resource')) continueEntry();
          appendBlock(block);
          // A long plain paragraph may itself exceed a sheet. Find the longest
          // fitting prefix by measurement, preferring whitespace boundaries.
          if (block.children.length) continue;
          let text = block.textContent || '';
          let piece = block;
          while (!fits() && text.length > 1) {
            let lo = 0;
            let hi = text.length;
            while (lo + 1 < hi) {
              const mid = Math.floor((lo + hi) / 2);
              piece.textContent = text.slice(0, mid);
              if (fits()) lo = mid;
              else hi = mid;
            }
            if (!lo) {
              piece.textContent = text;
              break;
            }
            const boundary = text.lastIndexOf(' ', lo);
            const cut = boundary > lo / 2 ? boundary : lo;
            piece.textContent = text.slice(0, cut);
            text = text.slice(cut).trimStart();
            if (!text) break;
            continueEntry();
            piece = block.cloneNode(false) as Element;
            piece.classList.add('cv-continuation');
            piece.textContent = text;
            appendBlock(piece);
          }
        }
      }
    }
    return { count: output!.childElementCount, sections: sections.length };
  }

  /** Preview is a visual mirror, never a second independently paginated document. */
  function mirrorPreview() {
    preview!.replaceChildren();
    for (const sheet of output!.children) {
      const frame = document.createElement('div');
      frame.className = 'preview-sheet-frame';
      const copy = sheet.cloneNode(true) as HTMLElement;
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
    const result = paginate(selectedDocument());
    valid = result.sections > 0;
    output!.dataset.valid = String(valid);
    output!.dataset.pages = String(result.count);
    printButton!.disabled = !valid;
    const pages = `${result.count} ${result.count === 1 ? 'page' : 'pages'}`;
    countLabel!.textContent = `${pages} · ${paper.value === 'Letter' ? 'US Letter' : 'A4'}`;
    status!.textContent = valid
      ? `Ready to print ${pages}.`
      : 'Choose at least one section to print.';
    status!.classList.toggle('print-warning', !valid);
    if (dialog!.open) mirrorPreview();
  }
  function scheduleRender() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(render);
  }

  dialog.addEventListener('change', (event) => {
    const control = event.target as HTMLInputElement;
    if (event.target === paper) {
      persist();
      render();
      return;
    }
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
    paper.value = 'A4';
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
  // Expose only the selected copy to the PDF accessibility tree during print.
  window.addEventListener('beforeprint', () => {
    if (!ready) return; // early native print uses the full static document
    render();
    output.inert = false;
    output.removeAttribute('aria-hidden');
    document.body.classList.add('resume-printing');
    document.body.classList.toggle('resume-print-invalid', !valid);
  });
  window.addEventListener('afterprint', () => {
    output.inert = true;
    output.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('resume-printing', 'resume-print-invalid');
    if (reopenAfterPrint) {
      reopenAfterPrint = false;
      dialog.showModal();
      mirrorPreview();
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
  document.fonts.ready.then(() => {
    ready = true;
    render();
  });
}
