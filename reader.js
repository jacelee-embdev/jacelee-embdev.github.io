(() => {
  'use strict';
  const en = document.documentElement.lang.startsWith('en');
  const rail = document.getElementById('toc-rail');
  const desktop = matchMedia('(min-width: 1180px)');
  const icons = {
    link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7L12 5m2 6a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7L12 19"/>',
    code: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2"/>',
    copied: '<path d="m4 12 5 5L20 6"/>'
  };
  const icon = name => '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">' + icons[name] + '</svg>';

  function copyButton(kind, read) {
    const label = kind === 'code' ? (en ? 'Copy code' : '复制代码') : (en ? 'Copy section link' : '复制章节链接');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'copy-' + kind;
    function paint(done) {
      button.title = done ? (en ? 'Copied' : '已复制') : label;
      button.setAttribute('aria-label', button.title);
      button.classList.toggle('copied', done);
      button.innerHTML = icon(done ? 'copied' : kind);
    }
    paint(false);
    let timer;
    button.addEventListener('click', async () => {
      const text = read();
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        window.prompt(label, text);
        return;
      }
      paint(true);
      clearTimeout(timer);
      timer = setTimeout(() => paint(false), 1600);
    });
    return button;
  }

  const narrow = matchMedia('(max-width: 800px)');

  // Highlight spans can cross lines. Mark the actual leading spaces in place
  // so switching views and copying code never changes the original text.
  function markIndents(code) {
    const walker = document.createTreeWalker(code, NodeFilter.SHOW_TEXT);
    const indents = [];
    let start = true;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.data;
      for (const match of text.matchAll(/^[ \t]+/gm)) {
        if (!match.index && !start) continue;
        const columns = match[0].replaceAll('\t', '    ').length;
        indents.push({ node, offset: match.index, length: match[0].length, columns });
      }
      start = text.endsWith('\n');
    }
    // Large gaps often align parameters under a long function name. Keep
    // distinct nesting levels, even if the first such gap is dozens of spaces.
    const widths = new Map();
    let width = 0, previous = 0;
    for (const n of [...new Set(indents.map(item => item.columns))].sort((a,b) => a-b)) {
      width += Math.min(2, n - previous);
      widths.set(n, Math.min(10, width));
      previous = n;
    }
    for (const { node, offset, length, columns } of indents.reverse()) {
      if (columns === widths.get(columns)) continue;
      const spaces = node.splitText(offset);
      spaces.splitText(length);
      const span = document.createElement('span');
      span.className = 'code-indent';
      span.style.setProperty('--indent', widths.get(columns) + 'ch');
      spaces.replaceWith(span);
      span.append(spaces);
    }
    // Align the first argument with the others in multiline declarations.
    for (const args of code.querySelectorAll('.hljs-params')) {
      if (!args.firstChild?.data?.startsWith('(') || !/^\( [^\n]+,\s*\n/.test(args.textContent) || !args.querySelector('.code-indent')) continue;
      const line = document.createElement('span');
      line.className = 'code-break';
      args.firstChild.splitText(1).before(line);
    }
  }

  function mobileCode(frame) {
    if (frame.querySelector('.code-tools')) return;
    const pre = frame.querySelector('pre');
    const code = pre.querySelector('code');
    const lang = code?.className.match(/\blanguage-([\w+-]+)/)?.[1] || 'text';
    if (lang === 'c' || lang === 'cpp') markIndents(code);
    const tools = document.createElement('div');
    tools.className = 'code-tools';
    const label = document.createElement('span');
    label.textContent = lang.toUpperCase();
    const wrap = document.createElement('button');
    wrap.type = 'button';
    wrap.textContent = en ? 'Wrap lines' : '自动换行';
    function setWrap(on) {
      pre.scrollLeft = 0;
      pre.classList.toggle('wrapped', on);
      wrap.setAttribute('aria-pressed', String(on));
    }
    // Preserve the columns in diagrams, plain-text dumps and Makefiles.
    setWrap(lang !== 'text' && lang !== 'makefile');
    wrap.addEventListener('click', () => setWrap(!pre.classList.contains('wrapped')));
    tools.append(label, wrap);
    frame.prepend(tools);
  }
  narrow.addEventListener('change', () => {
    if (narrow.matches) document.querySelectorAll('.code-frame').forEach(mobileCode);
  });

  const enhanced = new WeakSet();
  function enhance(block) {
    if (enhanced.has(block)) return;
    enhanced.add(block);
    for (const heading of block.querySelectorAll('.prose :is(h2,h3)[id]')) {
      heading.append(copyButton('link', () => {
        const url = new URL(block.dataset.url, location.href);
        url.hash = heading.dataset.originalId || heading.id;
        return url.href;
      }));
    }
    for (const pre of block.querySelectorAll('.prose pre')) {
      const frame = document.createElement('div');
      frame.className = 'code-frame';
      pre.replaceWith(frame);
      frame.append(pre, copyButton('code', () => pre.textContent));
      if (narrow.matches) mobileCode(frame);
    }
  }

  let blocks = [], current, nav, sections, active, pending;
  function update() {
    pending = false;
    if (!rail) return;
    if (!desktop.matches) { rail.hidden = true; return; }
    // Match the anchor offset: mast + breathing room, then the sticky stage
    // title on the timeline. Topic results and standalone pages have no stage.
    const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const readingTop = item => {
      const summary = item.closest('.stage[open]')?.querySelector(':scope > summary');
      return padding + (summary?.getBoundingClientRect().height || 0);
    };
    const block = document.body.dataset.view === 'detail' ? blocks[0] : blocks.find(item => {
      const box = item.getBoundingClientRect();
      return box.height && box.top < innerHeight * 0.9 && box.bottom > readingTop(item);
    });
    const source = block && block.querySelector('.toc-mobile .toc-links');
    rail.hidden = !source;
    if (!source) return;
    if (current !== block) {
      current = block;
      const title = document.createElement('h3');
      title.textContent = en ? 'Contents' : '本文目录';
      nav = source.cloneNode(true);
      rail.replaceChildren(title, nav);
      const links = new Map(Array.from(nav.querySelectorAll('a'), a => [a.hash, a]));
      sections = Array.from(block.querySelectorAll('.prose :is(h2,h3,h4)[id]'))
        .map(heading => ({ heading, link: links.get('#' + heading.id) }))
        .filter(section => section.link);
      active = null;
    }
    const line = readingTop(block);
    const atEnd = scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 1;
    let next = sections[0]?.link;
    for (const { heading, link } of sections) {
      const top = heading.getBoundingClientRect().top;
      // Allow for subpixel rounding and the brief inline expansion animation.
      if (!atEnd && top > line + 6) break;
      next = link;
      // Several short final sections may share the same maximum scroll offset.
      if (atEnd && top >= line - 6 && link.hash === location.hash) break;
    }
    if (!next || next === active) return;
    active?.classList.remove('active');
    active?.removeAttribute('aria-current');
    active = next;
    active.classList.add('active');
    active.setAttribute('aria-current', 'location');
    // Keep the active row visible without moving the document.
    const row = active.getBoundingClientRect();
    const box = nav.getBoundingClientRect();
    if (row.top < box.top || row.bottom > box.bottom) {
      nav.scrollTop += row.top - box.top - box.height / 2;
    }
  }
  function schedule() {
    if (!pending) pending = requestAnimationFrame(update);
  }
  function refresh() {
    blocks = Array.from(document.querySelectorAll('.reading'));
    blocks.forEach(enhance);
    current = null;
    schedule();
  }
  document.addEventListener('readings-changed', refresh);
  window.addEventListener('hashchange', schedule);
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  new ResizeObserver(schedule).observe(document.body);
  refresh();
})();
