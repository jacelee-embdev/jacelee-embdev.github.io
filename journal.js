(() => {
  const root = document.documentElement;
  const mast = document.querySelector('.mast');
  function scrolled() { mast.classList.toggle('scrolled', scrollY > 12); }
  window.addEventListener('scroll', scrolled, { passive: true });
  scrolled();

  // Browsers can consider a control behind a sticky summary to be visible.
  // Make Tab and Shift+Tab reveal it without moving the page on pointer clicks.
  document.addEventListener('focusin', ({target}) => {
    const panel = target.closest('.stage[open],.recommendation[open]');
    if (!panel || target === panel.firstElementChild || !target.matches(':focus-visible')) return;
    requestAnimationFrame(() => {
      if (document.activeElement !== target || !panel.open) return;
      const delta = target.getBoundingClientRect().top - panel.firstElementChild.getBoundingClientRect().bottom;
      if (delta < 0) window.scrollBy({top:delta - 8, behavior:'instant'});
    });
  });

  const toggle = document.getElementById('theme');
  toggle.setAttribute('aria-pressed', String(root.dataset.theme === 'dark'));
  toggle.addEventListener('click', () => {
    const dark = root.dataset.theme !== 'dark';
    root.dataset.theme = dark ? 'dark' : 'light';
    toggle.setAttribute('aria-pressed', String(dark));
    try { localStorage.setItem('jl-ink', root.dataset.theme); } catch {}
  });
  const locale = document.querySelector('.locale');
  function updateLocale() {
    locale.search = location.search;
    locale.hash = location.hash;
  }
  updateLocale();
  window.addEventListener('hashchange', updateLocale);
  locale.addEventListener('click', updateLocale);
  const preview = document.getElementById('lightbox');
  const large = preview.querySelector('img');
  const en = root.lang.startsWith('en');
  large.setAttribute('role', 'button');
  large.tabIndex = 0;
  function zoom(enabled) {
    preview.classList.toggle('zoomed', enabled);
    large.setAttribute('aria-pressed', String(enabled));
    const hint = enabled ? (en ? 'Fit to screen' : '适应屏幕') : (en ? 'Zoom in' : '放大');
    large.setAttribute('aria-label', hint + ' · ' + large.alt);
    if (enabled && large.dataset.original) large.src = large.dataset.original;
  }
  const selector = '.prose img:not(a img),.schematic';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const seen = new WeakSet();
  let playId = 0;
  const play = img => {
    img.src = img.dataset.motion + '?play=' + (++playId);
  };
  const inView = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const img = entry.target;
      inView.unobserve(img);
      if (!reduced.matches) play(img);
    }
  }, {threshold: .3});
  function images() {
    document.querySelectorAll(selector).forEach(img => {
      if (seen.has(img)) return;
      seen.add(img);
      img.tabIndex = 0;
      img.setAttribute('role','button');
      img.setAttribute('aria-haspopup','dialog');
      if (img.dataset.motion) {
        img.dataset.still = img.src;
        const replay = img.closest('figure').querySelector('.replay');
        replay.hidden = reduced.matches;
        replay.addEventListener('click', () => play(img));
        inView.observe(img);
      }
    });
  }
  reduced.addEventListener('change', () => {
    document.querySelectorAll('.diagram img').forEach(img => {
      if (reduced.matches) img.src = img.dataset.still;
      img.closest('figure').querySelector('.replay').hidden = reduced.matches;
    });
  });
  images();
  document.addEventListener('readings-changed', images);

  // Keep the table's native column sizing, and scroll just its viewport.
  const narrow = matchMedia('(max-width: 800px)');
  const tableSize = new ResizeObserver(entries => {
    for (const {target} of entries) {
      const wide = target.scrollWidth > target.clientWidth + 1;
      target.classList.toggle('wide', wide);
      target.tabIndex = wide ? 0 : -1;
    }
  });
  function mobileTables() {
    if (!narrow.matches) return;
    for (const table of document.querySelectorAll('.prose table')) {
      if (table.parentElement.classList.contains('table-pan')) continue;
      const pan = document.createElement('div');
      pan.className = 'table-pan';
      table.replaceWith(pan);
      pan.append(table);
      tableSize.observe(pan);
    }
  }
  mobileTables();
  document.addEventListener('readings-changed', mobileTables);
  narrow.addEventListener('change', () => {
    if (narrow.matches) return mobileTables();
    tableSize.disconnect();
    for (const pan of document.querySelectorAll('.table-pan')) pan.replaceWith(pan.firstElementChild);
  });

  function showImage(event) {
    const img = event.target.closest(selector);
    if (!img || (event.type === 'keydown' && event.key !== 'Enter' && event.key !== ' ')) return;
    event.preventDefault();
    large.src = img.dataset.still || img.src;
    large.dataset.original = img.dataset.original || '';
    large.alt = img.alt;
    zoom(false);
    preview.showModal();
  }
  document.addEventListener('click', showImage);
  document.addEventListener('keydown', showImage);
  preview.addEventListener('click', event => {
    if (event.target === large) {
      zoom(!preview.classList.contains('zoomed'));
    } else {
      preview.close();
    }
  });
  large.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      large.click();
    }
  });
  preview.addEventListener('close', () => {
    preview.classList.remove('zoomed');
    large.removeAttribute('src');
  });
})();
