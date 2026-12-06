// ==================== Search ====================
(function () {
  const PAGES = [
    { url: 'index.html',           title: 'Overview' },
    { url: 'getting-started.html', title: 'Getting Started' },
    { url: 'installation.html',    title: 'Installation' },
    { url: 'core-concepts.html',   title: 'Core Concepts' },
    { url: 'backend-api.html',     title: 'Backend API' },
    { url: 'frontend-api.html',    title: 'Frontend API' },
    { url: 'adapters.html',        title: 'Adapters' },
    { url: 'storage.html',         title: 'Storage' },
    { url: 'errors.html',          title: 'Errors' },
    { url: 'core-module.html',     title: 'Core Module' },
    { url: 'security.html',        title: 'Security' },
    { url: 'deployment.html',      title: 'Deployment' },
    { url: 'testing.html',         title: 'Testing' },
    { url: 'typescript.html',      title: 'TypeScript' },
    { url: 'migration.html',       title: 'Migration' },
    { url: 'troubleshooting.html', title: 'Troubleshooting' },
    { url: 'faq.html',             title: 'FAQ' },
    { url: 'changelog.html',       title: 'Changelog' },
  ];

  let index = null;

  async function buildIndex() {
    if (index) return index;
    index = [];

    for (const page of PAGES) {
      try {
        const res = await fetch(page.url);
        const html = await res.text();
        const doc = new DOMParser().parseFromString(html, 'text/html');

        // index every heading + the next paragraph
        doc.querySelectorAll('h1, h2, h3').forEach((h) => {
          const id = h.id || '';
          const headingText = h.textContent.trim();
          const next = h.nextElementSibling;
          const excerpt = next && next.tagName === 'P'
            ? next.textContent.trim().slice(0, 200)
            : '';

          index.push({
            url: `${page.url}${id ? '#' + id : ''}`,
            page: page.title,
            heading: headingText,
            excerpt,
            haystack: (
              page.title + ' ' + headingText + ' ' + excerpt
            ).toLowerCase(),
          });
        });
      } catch (err) {
        console.warn('Search: failed to load', page.url, err);
      }
    }
    return index;
  }

  function tokenize(q) {
    return q.toLowerCase().split(/\s+/).filter((t) => t.length > 1);
  }

  function score(item, tokens) {
    let s = 0;
    for (const t of tokens) {
      const hay = item.haystack;
      if (hay.includes(t)) s += 1;
      if (item.heading.toLowerCase().includes(t)) s += 3;
      if (item.page.toLowerCase().includes(t)) s += 2;
    }
    return s;
  }

  // -------- UI --------

  let dialog = null;

  function createDialog() {
    if (dialog) return dialog;

    dialog = document.createElement('div');
    dialog.className = 'search-dialog';
    dialog.style.cssText = `
      position: fixed; inset: 0; z-index: 999;
      background: rgba(0,0,0,0.5);
      display: none; align-items: flex-start; justify-content: center;
      padding-top: 10vh;
    `;

    dialog.innerHTML = `
      <div style="
        background: white; border-radius: 12px;
        width: 90%; max-width: 640px; max-height: 70vh;
        overflow: hidden; display: flex; flex-direction: column;
        box-shadow: 0 20px 60px rgba(0,0,0,0.3);
      ">
        <input
          type="search"
          placeholder="Search docs…"
          id="search-input"
          style="
            border: none; border-bottom: 1px solid #d0d7de;
            padding: 1rem 1.25rem; font-size: 1rem;
            outline: none; font-family: inherit;
          "
        >
        <div
          id="search-results"
          style="
            overflow-y: auto; padding: 0.5rem;
            flex: 1;
          "
        ></div>
        <div style="
          padding: 0.5rem 1rem; border-top: 1px solid #d0d7de;
          font-size: 0.75rem; color: #59636e;
          display: flex; justify-content: space-between;
        ">
          <span>↑ ↓ to navigate · Enter to open · Esc to close</span>
          <span id="search-count"></span>
        </div>
      </div>
    `;

    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) close();
    });

    document.body.appendChild(dialog);

    const input = dialog.querySelector('#search-input');
    const results = dialog.querySelector('#search-results');
    const count = dialog.querySelector('#search-count');

    let current = -1;
    let items = [];

    input.addEventListener('input', async () => {
      const q = input.value.trim();
      if (!q) {
        results.innerHTML = '';
        count.textContent = '';
        items = [];
        current = -1;
        return;
      }

      const idx = await buildIndex();
      const tokens = tokenize(q);
      const hits = idx
        .map((item) => ({ item, s: score(item, tokens) }))
        .filter((h) => h.s > 0)
        .sort((a, b) => b.s - a.s)
        .slice(0, 20);

      items = hits.map((h) => h.item);
      current = -1;

      if (hits.length === 0) {
        results.innerHTML = `<div style="padding: 1rem; color: #59636e;">No results for "${escape(q)}"</div>`;
        count.textContent = '0 results';
        return;
      }

      count.textContent = `${hits.length} result${hits.length === 1 ? '' : 's'}`;

      results.innerHTML = hits
        .map(
          (h, i) => `
          <a
            href="${h.item.url}"
            data-index="${i}"
            style="
              display: block; padding: 0.6rem 0.75rem;
              border-radius: 6px; color: inherit;
              text-decoration: none;
            "
            onmouseenter="this.style.background='#f6f8fa'"
            onmouseleave="this.style.background='transparent'"
          >
            <div style="font-size: 0.8rem; color: #59636e; margin-bottom: 0.15rem;">
              ${escape(h.item.page)}
            </div>
            <div style="font-weight: 600; margin-bottom: 0.25rem;">
              ${highlight(h.item.heading, tokens)}
            </div>
            <div style="font-size: 0.85rem; color: #59636e;">
              ${highlight(h.item.excerpt, tokens)}
            </div>
          </a>
        `
        )
        .join('');
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (current < items.length - 1) current++;
        focusItem();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (current > 0) current--;
        focusItem();
      } else if (e.key === 'Enter' && current >= 0 && items[current]) {
        window.location.href = items[current].url;
      } else if (e.key === 'Escape') {
        close();
      }
    });

    function focusItem() {
      const links = results.querySelectorAll('a[data-index]');
      links.forEach((l, i) => {
        l.style.background = i === current ? '#f6f8fa' : 'transparent';
      });
      if (current >= 0 && links[current]) {
        links[current].scrollIntoView({ block: 'nearest' });
      }
    }

    return dialog;
  }

  function escape(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function highlight(text, tokens) {
    if (!text) return '';
    let out = escape(text);
    for (const t of tokens) {
      if (t.length < 2) continue;
      const re = new RegExp('(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi');
      out = out.replace(re, '<mark style="background:#fff8c5; padding:0 2px; border-radius:2px;">$1</mark>');
    }
    return out;
  }

  function open() {
    const d = createDialog();
    d.style.display = 'flex';
    setTimeout(() => d.querySelector('#search-input').focus(), 0);
  }

  function close() {
    if (dialog) dialog.style.display = 'none';
  }

  // -------- wiring --------

  document.addEventListener('DOMContentLoaded', () => {
    // Ctrl/Cmd + K
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        open();
      }
    });

    // Add a search button to the header
    const nav = document.querySelector('.header-nav');
    if (nav) {
      const btn = document.createElement('button');
      btn.innerHTML = '🔍 <span style="font-size:0.8rem; color:#59636e;">⌘K</span>';
      btn.style.cssText = `
        background: #f6f8fa; border: 1px solid #d0d7de;
        padding: 0.3rem 0.75rem; border-radius: 6px;
        cursor: pointer; font-size: 0.85rem; color: #59636e;
        font-family: inherit;
      `;
      btn.onclick = open;
      nav.appendChild(btn);
    }
  });
})();
