(() => {
  'use strict';
  const button = document.getElementById('open-search');
  const dialog = document.getElementById('search');
  const input = document.getElementById('query');
  const results = document.getElementById('results');
  if (!button || !dialog || !input || !results) return;

  const en = document.documentElement.lang.startsWith('en');
  const labels = en
    ? { articles: 'Article', projects: 'Project', labs: 'Lab' }
    : { articles: '文章', projects: '项目', labs: '实验' };
  const normalize = text => (text || '').normalize('NFKC').toLowerCase().trim();
  let index, loading = false, active = -1;

  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-controls', 'results');
  input.setAttribute('aria-autocomplete', 'list');
  input.enterKeyHint = 'search';
  results.setAttribute('role', 'listbox');
  results.setAttribute('aria-label', en ? 'Search results' : '搜索结果');
  button.setAttribute('aria-keyshortcuts', 'Control+k Meta+k');

  function status(message) {
    const p = document.createElement('p');
    p.className = 'search-status';
    p.setAttribute('role', 'status');
    p.textContent = message;
    results.replaceChildren(p);
    input.removeAttribute('aria-activedescendant');
    input.setAttribute('aria-expanded', 'false');
    active = -1;
  }

  function select(i, scroll = false) {
    const hits = results.children;
    const next = hits[i];
    if (!next?.matches('.search-hit')) return;
    hits[active]?.classList.remove('active');
    hits[active]?.setAttribute('aria-selected', 'false');
    active = i;
    next.classList.add('active');
    next.setAttribute('aria-selected', 'true');
    input.setAttribute('aria-activedescendant', next.id);
    if (scroll) next.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }

  function rank({ title, tags, keywords, summary }, terms) {
    let score = 0;
    for (const term of terms) {
      if (title === term) score += 20;
      else if (title.startsWith(term)) score += 12;
      else if (title.includes(term)) score += 9;
      else if (tags.includes(term)) score += 7;
      else if (tags.some(tag => tag.includes(term))) score += 5;
      else if (keywords.includes(term)) score += 3;
      else if (summary.includes(term)) score += 1;
      else return 0;
    }
    return score;
  }

  function render() {
    if (!index) return;
    const terms = normalize(input.value).split(/\s+/).map(t => t.replace(/^#/, '')).filter(Boolean);
    const matches = terms.length
      ? index.map(entry => ({ item: entry.item, score: rank(entry, terms) }))
        .filter(hit => hit.score).sort((a, b) => b.score - a.score)
      : index.filter(entry => entry.item.kind === 'articles').slice(0, 4);
    if (!matches.length) {
      status(en ? 'No matches. Try another term.' : '没有找到相关内容，换个关键词试试。');
      return;
    }
    const fragment = document.createDocumentFragment();
    matches.forEach(({ item }, i) => {
      const a = document.createElement('a');
      a.id = 'search-result-' + i;
      a.className = 'search-hit';
      a.setAttribute('role', 'option');
      a.href = item.url;
      const external = a.origin !== location.origin;
      if (external) {
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
      }
      const label = document.createElement('small');
      label.textContent = labels[item.kind] + (external ? ' ↗' : '');
      const title = document.createElement('strong');
      title.textContent = item.title;
      a.append(label, title);
      if (item.summary) {
        const summary = document.createElement('p');
        summary.textContent = item.summary;
        a.append(summary);
      }
      a.onpointermove = e => { if (e.pointerType === 'mouse' && active !== i) select(i); };
      a.onfocus = () => select(i);
      fragment.append(a);
    });
    active = -1;
    results.replaceChildren(fragment);
    results.scrollTop = 0;
    input.setAttribute('aria-expanded', 'true');
    select(0);
  }

  async function openSearch() {
    if (!dialog.open) dialog.showModal();
    input.focus({ preventScroll: true });
    input.select();
    if (index || loading) return;
    loading = true;
    status(en ? 'Loading…' : '正在加载…');
    try {
      const response = await fetch(en ? '/en/search.json' : '/search.json');
      if (!response.ok) throw new Error(response.status);
      const data = await response.json();
      index = data.map(item => ({
        item, title: normalize(item.title), tags: (item.tags || []).map(normalize),
        keywords: normalize(item.keywords), summary: normalize(item.summary)
      }));
      render();
    } catch {
      status(en ? 'Could not load search. Reopen to retry.' : '搜索加载失败，请重新打开搜索重试。');
    } finally {
      loading = false;
    }
  }

  button.addEventListener('click', openSearch);
  input.addEventListener('input', render);
  document.addEventListener('keydown', e => {
    if (e.isComposing || e.keyCode === 229) return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      if (!dialog.open && document.querySelector('dialog[open]')) return;
      e.preventDefault();
      openSearch();
    } else if (dialog.open && e.key === 'Escape') {
      e.preventDefault();
      dialog.close();
    } else if (e.target === input) {
      if (e.key === 'Enter') {
        e.preventDefault();
        results.children[active]?.click();
      } else if (active >= 0 && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
        e.preventDefault();
        const count = results.children.length;
        select((active + (e.key === 'ArrowDown' ? 1 : -1) + count) % count, true);
      }
    }
  });
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  });
})();
