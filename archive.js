(() => {
  'use strict';
  const $ = (selector, parent = document) => parent.querySelector(selector);
  const all = (selector, parent = document) => Array.from(parent.querySelectorAll(selector));
  const en = document.documentElement.lang.startsWith('en');
  const t = (zh, english) => en ? english : zh;
  const timeline = $('#timeline');
  const topics = $('#topics');
  const entries = all('.entry', timeline);
  const topicEntries = $('#matches .entries');
  const picker = $('#choose-topic');
  const query = $('#topic-q');
  const allTags = all('[data-name]', picker);
  let lastChoice;
  const onChange = () => document.dispatchEvent(new Event('readings-changed'));
  const absolute = anchor => new URL(anchor.href, location.href);
  const topicName = anchor => absolute(anchor).searchParams.get('topic');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const reveal = element => {
    if (!motion.matches) element.animate([{opacity:0, transform:'translateY(-5px)'}, {opacity:1, transform:'none'}], {duration:220,easing:'ease-out'});
  };

  // The real summary stays inside its own stage. Reserve its actual height
  // for anchor links and keyboard navigation, even if the title wraps.
  const stages = all('.stage');
  const mast = $('.mast');
  const inset = () => getComputedStyle(mast).position === 'sticky' ? mast.offsetHeight : 0;
  const sizeSummary = summary => {
    if (summary.offsetHeight) summary.parentElement.style.setProperty('--stage-height', summary.offsetHeight + 'px');
  };
  const observer = new ResizeObserver(changes => changes.forEach(({target}) => sizeSummary(target)));
  let pending = false;
  function checkPinned() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      const top = inset();
      const pinned = stages.find(stage => {
        if (!stage.open || timeline.hidden) return false;
        const box = stage.getBoundingClientRect();
        return box.top < top - 1 && box.bottom > top;
      });
      stages.forEach(stage => stage.classList.toggle('pinned', stage === pinned));
    });
  }
  addEventListener('scroll', checkPinned, {passive:true});
  addEventListener('resize', checkPinned);
  document.addEventListener('readings-changed', checkPinned);
  for (const stage of stages) {
    const summary = $('summary', stage);
    sizeSummary(summary);
    observer.observe(summary);
    summary.addEventListener('click', event => {
      if (!stage.open) return;
      const target = document.getElementById(location.hash.slice(1));
      if (target && stage.contains(target)) history.replaceState(null, '', location.pathname + location.search);
      const top = inset();
      if (stage.getBoundingClientRect().top >= top) return;
      // Keep this header visible even if a previous stage remains open.
      event.preventDefault();
      stage.open = false;
      stage.classList.remove('pinned');
      summary.focus({preventScroll:true});
      window.scrollBy({top:stage.getBoundingClientRect().top - top, behavior:'instant'});
    });
    const sort = $('.sort button', stage), list = $('.entries', stage);
    stage.addEventListener('toggle', () => { if (stage.open) reveal(list); onChange(); });
    sort.addEventListener('click', () => {
      const desc = sort.getAttribute('aria-pressed') !== 'true';
      sort.setAttribute('aria-pressed', String(desc));
      sort.textContent = desc ? t('↓ 倒序','↓ Descending') : t('↑ 正序','↑ Ascending');
      list.append(...Array.from(list.children).reverse());
      onChange();
    });
  }
  const normalize = value => value.normalize('NFKC').trim().replace(/^#\s*/, '').toLowerCase();
  function filterTopics() {
    const term = normalize(query.value);
    let shown = 0;
    for (const a of allTags) {
      a.hidden = term ? !normalize(a.dataset.name + ' ' + a.textContent).includes(term) : !a.hasAttribute('data-featured');
      if (!a.hidden) shown++;
    }
    $('.no-match', picker).hidden = !term || !!shown;
  }
  query.addEventListener('input', filterTopics);
  query.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.isComposing && normalize(query.value)) allTags.find(a => !a.hidden)?.click();
  });
  let activeTopic;
  function updateView() {
    const name = new URL(location.href).searchParams.get('topic');
    // Following a section hash also fires popstate. Keep open topic articles in the DOM.
    if (name === activeTopic) return;
    activeTopic = name;
    const tag = allTags.find(a => a.dataset.name === name);
    const useTopics = name !== null;
    timeline.hidden = useTopics;
    topics.hidden = !useTopics;
    for (const tab of all('[data-mode]')) {
      if ((tab.dataset.mode === 'topics') === useTopics) tab.setAttribute('aria-current','page');
      else tab.removeAttribute('aria-current');
    }
    $('#matches').hidden = !tag;
    picker.hidden = !!tag;
    topicEntries.replaceChildren();
    if (tag) {
      $('#matches h2').textContent = tag.textContent;
      for (const entry of entries) {
        if (!all('.tags a', entry).some(a => topicName(a) === name)) continue;
        const clone = entry.cloneNode(false);
        clone.append($('.overview', entry).cloneNode(true), $('.tags', entry).cloneNode(true));
        $('.overview[aria-expanded]', clone)?.setAttribute('aria-expanded', 'false');
        $('.overview', clone).removeAttribute('aria-busy');
        clone.id = 'topic-' + clone.id;
        topicEntries.append(clone);
      }
    }
    onChange();
  }
  async function locate() {
    const id = location.hash.slice(1);
    const match = id.match(/^((?:topic-)?[al]-\d+-\d+)(-.+)?$/);
    if (!match) return;
    const entry = document.getElementById(match[1]);
    if (!entry || timeline.hidden !== id.startsWith('topic-')) return;
    const stage = entry.closest('.stage');
    if (stage) stage.open = true;
    const link = $('.overview', entry);
    if (match[2] && link.getAttribute('aria-expanded') === 'false') await toggleArticle(link);
    if (location.hash === '#' + id) {
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({behavior:'instant'}));
    }
  }

  // Keep the current panels and sort directions for an explicit language switch.
  const transferKey = 'jl-archive';
  $('.locale').addEventListener('click', event => {
    const state = {
      url: event.currentTarget.href, time: Date.now(),
      open: all('.stage[open]').map(s => s.dataset.stage),
      reverse: all('.sort [aria-pressed=true]').map(b => b.closest('.stage').dataset.stage),
      expanded: all('.overview[aria-expanded=true]').map(a => a.closest('.entry').id)
    };
    try { sessionStorage.setItem(transferKey, JSON.stringify(state)); } catch {}
  });
  async function restore() {
    let state;
    try {
      state = JSON.parse(sessionStorage.getItem(transferKey));
      sessionStorage.removeItem(transferKey);
    } catch {}
    if (state?.url === location.href && Date.now() - state.time < 20000) {
      for (const stage of all('.stage')) {
        if (state.open.includes(stage.dataset.stage)) stage.open = true;
        if (state.reverse.includes(stage.dataset.stage)) $('.sort button', stage).click();
      }
      await Promise.all(state.expanded.map(id => {
        const link = document.getElementById(id)?.querySelector('.overview');
        return link && toggleArticle(link);
      }));
    }
    locate();
  }
  updateView();
  restore();
  window.addEventListener('popstate', updateView);
  window.addEventListener('hashchange', locate);
  $('.archive').addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    if (link.matches('[data-mode], .tags a, .chips a, #matches > .back')) {
      event.preventDefault();
      if (link.matches('.chips a')) lastChoice = link;
      if (link.href !== location.href) history.pushState({}, '', link.href);
      updateView();
      if (!$('#matches').hidden) $('#matches h2').focus({preventScroll:true});
      else if (link.matches('#matches > .back')) (lastChoice || allTags[0] || query).focus();
      if ($('.switches').getBoundingClientRect().top < 80) $('.switches').scrollIntoView({behavior:'instant'});
      reveal(topics.hidden ? timeline : topics);
    } else if (link.matches('.overview[aria-expanded]')) {
      event.preventDefault();
      toggleArticle(link);
    }
  });

  // Read the same generated document as a direct link. Prefix its anchors only in this list.
  async function toggleArticle(link, fromEnd = false) {
    if (link.hasAttribute('aria-busy')) return;
    const entry = link.closest('.entry');
    let panel = $('.inline-body', entry);
    const opening = link.getAttribute('aria-expanded') !== 'true';
    if (!panel) {
      link.setAttribute('aria-busy', 'true');
      try {
        const response = await fetch(link.href);
        if (!response.ok) throw Error(response.status);
        const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
        const content = $('.reading', doc);
        for (const heading of all('[id]', content)) {
          heading.dataset.originalId = heading.id;
          heading.id = entry.id + '-' + heading.id;
        }
        for (const local of all('a[href^="#"]', content)) local.hash = entry.id + '-' + local.hash.slice(1);
        panel = document.createElement('div');
        panel.className = 'inline-body';
        const end = document.createElement('div');
        end.className = 'reading-end';
        const close = document.createElement('button');
        close.textContent = t('收起本文 ↑', 'Collapse ↑');
        close.addEventListener('click', () => toggleArticle(link, true));
        const direct = document.createElement('a');
        direct.href = link.href;
        direct.textContent = t('单篇阅读 →', 'Open article →');
        end.append(close, direct);
        panel.append(content, end);
        entry.append(panel);
      } catch {
        location.assign(link.href);
        return;
      } finally {
        link.removeAttribute('aria-busy');
      }
    }
    link.setAttribute('aria-expanded', String(opening));
    panel.hidden = !opening;
    if (!opening && location.hash.startsWith('#' + entry.id + '-')) {
      history.replaceState(null, '', location.pathname + location.search);
    }
    if (opening) reveal(panel);
    onChange();
    if (fromEnd) {
      const target = entry.nextElementSibling || entry.closest('details')?.nextElementSibling || entry;
      target.scrollIntoView({block:'start',behavior:'instant'});
      $('.overview,summary',target)?.focus({preventScroll:true});
    }
  }
})();
