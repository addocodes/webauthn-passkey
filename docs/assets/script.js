(function () {
  'use strict';

  // ==================== Nav data ====================
  const NAV_SECTIONS = [
    {
      title: 'Getting Started',
      items: [
        { href: 'index.html', label: 'Overview' },
        { href: 'getting-started.html', label: 'Quick Start' },
        { href: 'installation.html', label: 'Installation' },
      ],
    },
    {
      title: 'Backend',
      items: [
        { href: 'backend/express.html', label: 'Express' },
        { href: 'backend/fastify.html', label: 'Fastify' },
        { href: 'backend/koa.html', label: 'Koa' },
        { href: 'backend/hono.html', label: 'Hono' },
        { href: 'backend/node-http.html', label: 'Node http' },
        { href: 'backend/nextjs.html', label: 'Next.js' },
        { href: 'backend/nuxt.html', label: 'Nuxt 3' },
        { href: 'backend/cloudflare-workers.html', label: 'Cloudflare Workers' },
        { href: 'backend/aws-lambda.html', label: 'AWS Lambda' },
        { href: 'backend/deno.html', label: 'Deno' },
        { href: 'backend/bun.html', label: 'Bun' },
      ],
    },
    {
      title: 'Frontend',
      items: [
        { href: 'frontend/vanilla.html', label: 'Vanilla (no bundler)' },
        { href: 'frontend/bundler.html', label: 'Bundler (Vite/Webpack)' },
        { href: 'frontend/react.html', label: 'React' },
        { href: 'frontend/vue.html', label: 'Vue 3' },
        { href: 'frontend/svelte.html', label: 'Svelte' },
        { href: 'frontend/angular.html', label: 'Angular' },
        { href: 'frontend/solid.html', label: 'SolidJS' },
        { href: 'frontend/preact.html', label: 'Preact' },
        { href: 'frontend/qwik.html', label: 'Qwik' },
        { href: 'frontend/astro.html', label: 'Astro' },
        { href: 'frontend/nextjs.html', label: 'Next.js' },
        { href: 'frontend/nuxt.html', label: 'Nuxt 3' },
      ],
    },
    {
      title: 'Reference',
      items: [
        { href: 'reference/backend-api.html', label: 'Backend API' },
        { href: 'reference/frontend-api.html', label: 'Frontend API' },
        { href: 'reference/adapters.html', label: 'Adapters' },
        { href: 'reference/storage.html', label: 'Storage' },
        { href: 'reference/errors.html', label: 'Errors' },
        { href: 'reference/core-module.html', label: 'Core Module' },
      ],
    },
    {
      title: 'Guides',
      items: [
        { href: 'guides/security.html', label: 'Security' },
        { href: 'guides/deployment.html', label: 'Deployment' },
        { href: 'guides/testing.html', label: 'Testing' },
        { href: 'guides/typescript.html', label: 'TypeScript' },
        { href: 'guides/migration.html', label: 'Migration' },
        { href: 'guides/troubleshooting.html', label: 'Troubleshooting' },
      ],
    },
    {
      title: 'Help',
      items: [
        { href: 'faq.html', label: 'FAQ' },
        { href: 'changelog.html', label: 'Changelog' },
      ],
    },
  ];

  // ==================== Path helpers ====================
  function detectBase() {
    const path = window.location.pathname;
    if (/\/(backend|frontend|reference|guides)\//.test(path)) return '../';
    return '';
  }

  const BASE = detectBase();

  function getCurrentFile() {
    const path = window.location.pathname;
    const segments = path.split('/').filter(Boolean);
    return segments[segments.length - 1] || 'index.html';
  }

  function getCurrentSection() {
    const path = window.location.pathname;
    const m = path.match(/\/(backend|frontend|reference|guides)\//);
    return m ? m[1] : null;
  }

  // ==================== Nav injection ====================
  function buildHeader() {
    return `
      <header class="header">
        <button class="menu-toggle" aria-label="Menu">☰</button>
        <a href="${BASE}index.html" class="header-brand">
          <span class="logo">WP</span> webauthn-passkey
        </a>
        <nav class="header-nav">
          <a href="${BASE}getting-started.html">Get Started</a>
          <a href="${BASE}backend/express.html">Backend</a>
          <a href="${BASE}frontend/vanilla.html">Frontend</a>
          <a href="https://github.com/addocodes/webauthn-passkey">GitHub</a>
        </nav>
      </header>
    `;
  }

  function buildSidebar() {
    const currentFile = getCurrentFile();
    const currentSection = getCurrentSection();

    const sectionsHtml = NAV_SECTIONS.map((section) => {
      const items = section.items.map((item) => {
        const href = BASE + item.href;
        const fileName = item.href.split('/').pop();
        const isSameFile = fileName === currentFile;
        const isSameFolder = item.href.includes('/') && item.href.startsWith(currentSection + '/');
        const isActive = isSameFile && (item.href.includes('/') === (currentSection !== null) || isSameFolder);
        return `<li><a href="${href}"${isActive ? ' class="active"' : ''}>${item.label}</a></li>`;
      }).join('');
      return `<h3>${section.title}</h3><ul>${items}</ul>`;
    }).join('');

    return `<aside class="sidebar">${sectionsHtml}</aside>`;
  }

  function injectNav() {
    const main = document.querySelector('main.main');
    if (!main) return;

    if (!document.querySelector('.header')) {
      document.body.insertAdjacentHTML('afterbegin', buildHeader());
    }

    if (!document.querySelector('.sidebar')) {
      main.insertAdjacentHTML('beforebegin', buildSidebar());
    }
  }

  // ==================== Sidebar toggle ====================
  function wireMenuToggle() {
    const toggle = document.querySelector('.menu-toggle');
    const sidebar = document.querySelector('.sidebar');
    if (!toggle || !sidebar) return;

    toggle.addEventListener('click', () => sidebar.classList.toggle('open'));
    sidebar.addEventListener('click', (e) => {
      if (e.target.tagName === 'A' && window.innerWidth <= 900) {
        sidebar.classList.remove('open');
      }
    });
  }

  // ==================== Copy buttons ====================
  function wireCopyButtons() {
    document.querySelectorAll('pre').forEach((pre) => {
      if (pre.querySelector('.copy-btn')) return;
      const btn = document.createElement('button');
      btn.className = 'copy-btn';
      btn.textContent = 'Copy';
      pre.appendChild(btn);

      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const code = pre.querySelector('code')?.textContent || pre.textContent;
        try {
          await navigator.clipboard.writeText(code.trim());
          btn.textContent = 'Copied!';
          btn.classList.add('copied');
          setTimeout(() => {
            btn.textContent = 'Copy';
            btn.classList.remove('copied');
          }, 1500);
        } catch {
          btn.textContent = 'Failed';
          setTimeout(() => (btn.textContent = 'Copy'), 1500);
        }
      });
    });
  }

  // ==================== Smooth anchor scroll ====================
  function wireAnchorScroll() {
    document.querySelectorAll('a[href^="#"]').forEach((a) => {
      a.addEventListener('click', (e) => {
        const id = a.getAttribute('href').slice(1);
        if (!id) return;
        const target = document.getElementById(id);
        if (target) {
          e.preventDefault();
          const y = target.getBoundingClientRect().top + window.scrollY - 80;
          window.scrollTo({ top: y, behavior: 'smooth' });
          history.replaceState(null, '', '#' + id);
        }
      });
    });
  }

  // ==================== Code tabs ====================
  function wireCodeTabs() {
    document.querySelectorAll('.code-tabs').forEach((tabs) => {
      let pane = tabs.nextElementSibling;
      while (pane && !pane.classList.contains('code-tab-pane')) {
        pane = pane.nextElementSibling;
      }
      if (!pane) {
        pane = tabs.parentElement.querySelector('.code-tab-pane');
      }
      if (!pane) {
        console.warn('[tabs] no pane found for', tabs);
        return;
      }

      tabs.querySelectorAll('.code-tab').forEach((tab) => {
        tab.addEventListener('click', () => {
          const targetId = tab.dataset.target;
          if (!targetId) return;

          tabs.querySelectorAll('.code-tab').forEach((t) => t.classList.remove('active'));
          tab.classList.add('active');

          let found = false;
          pane.querySelectorAll('.code-tab-content').forEach((c) => {
            if (c.id === targetId) {
              c.classList.add('active');
              found = true;
            } else {
              c.classList.remove('active');
            }
          });

          if (!found) {
            console.warn('[tabs] no panel matches', targetId);
            return;
          }

          const target = pane.querySelector('#' + CSS.escape(targetId));
          const code = target?.querySelector('code');
          if (code && window.__rehighlight) {
            window.__rehighlight(code);
          }
        });
      });
    });
  }

  // ==================== Search ====================
  const SEARCH_PAGES = [
    { url: 'index.html', title: 'Overview' },
    { url: 'getting-started.html', title: 'Getting Started' },
    { url: 'installation.html', title: 'Installation' },
    { url: 'project-layout.html', title: 'Project Layout' },
    { url: 'backend/express.html', title: 'Express' },
    { url: 'backend/fastify.html', title: 'Fastify' },
    { url: 'backend/koa.html', title: 'Koa' },
    { url: 'backend/hono.html', title: 'Hono' },
    { url: 'backend/node-http.html', title: 'Node http' },
    { url: 'backend/nextjs.html', title: 'Next.js (backend)' },
    { url: 'backend/nuxt.html', title: 'Nuxt (backend)' },
    { url: 'backend/cloudflare-workers.html', title: 'Cloudflare Workers' },
    { url: 'backend/aws-lambda.html', title: 'AWS Lambda' },
    { url: 'backend/deno.html', title: 'Deno' },
    { url: 'backend/bun.html', title: 'Bun' },
    { url: 'frontend/vanilla.html', title: 'Frontend — Vanilla (no bundler)' },
    { url: 'frontend/bundler.html', title: 'Frontend — Bundler' },
    { url: 'frontend/react.html', title: 'Frontend — React' },
    { url: 'frontend/vue.html', title: 'Frontend — Vue 3' },
    { url: 'frontend/svelte.html', title: 'Frontend — Svelte' },
    { url: 'frontend/angular.html', title: 'Frontend — Angular' },
    { url: 'frontend/solid.html', title: 'Frontend — SolidJS' },
    { url: 'frontend/preact.html', title: 'Frontend — Preact' },
    { url: 'frontend/qwik.html', title: 'Frontend — Qwik' },
    { url: 'frontend/astro.html', title: 'Frontend — Astro' },
    { url: 'frontend/nextjs.html', title: 'Frontend — Next.js' },
    { url: 'frontend/nuxt.html', title: 'Frontend — Nuxt 3' },
    { url: 'reference/backend-api.html', title: 'Backend API' },
    { url: 'reference/frontend-api.html', title: 'Frontend API' },
    { url: 'reference/adapters.html', title: 'Adapters' },
    { url: 'reference/storage.html', title: 'Storage' },
    { url: 'reference/errors.html', title: 'Errors' },
    { url: 'reference/core-module.html', title: 'Core Module' },
    { url: 'guides/security.html', title: 'Security' },
    { url: 'guides/deployment.html', title: 'Deployment' },
    { url: 'guides/testing.html', title: 'Testing' },
    { url: 'guides/typescript.html', title: 'TypeScript' },
    { url: 'guides/migration.html', title: 'Migration' },
    { url: 'guides/troubleshooting.html', title: 'Troubleshooting' },
    { url: 'faq.html', title: 'FAQ' },
    { url: 'changelog.html', title: 'Changelog' },
  ];

  let searchIndex = null;
  let searchIndexPromise = null;
  let searchDialog = null;

  // Resolve a page URL relative to the current page. Uses the browser's
  // URL resolver so it works from any depth.
  function resolvePageUrl(pageUrl) {
    return new URL(BASE + pageUrl, window.location.href).href;
  }

  // Build the *relative* link the search result should navigate to.
  function resolveLinkUrl(pageUrl, anchor) {
    return BASE + pageUrl + (anchor ? '#' + anchor : '');
  }

  async function buildSearchIndex() {
    if (searchIndex) return searchIndex;
    if (searchIndexPromise) return searchIndexPromise;

    searchIndexPromise = (async () => {
      const results = await Promise.all(
        SEARCH_PAGES.map(async (page) => {
          const fetchUrl = resolvePageUrl(page.url);
          try {
            const res = await fetch(fetchUrl, { cache: 'no-cache' });
            if (!res.ok) {
              console.warn(`[search] ${fetchUrl} → HTTP ${res.status}`);
              return [];
            }
            const html = await res.text();
            const doc = new DOMParser().parseFromString(html, 'text/html');
            const items = [];
            doc.querySelectorAll('h1, h2, h3').forEach((h) => {
              const id = h.id || '';
              const heading = h.textContent.trim();
              if (!heading) return;
              const next = h.nextElementSibling;
              const excerpt = next && next.tagName === 'P'
                ? next.textContent.trim().slice(0, 160)
                : '';
              items.push({
                url: resolveLinkUrl(page.url, id),
                page: page.title,
                heading,
                excerpt,
                haystack: (page.title + ' ' + heading + ' ' + excerpt).toLowerCase(),
              });
            });
            return items;
          } catch (err) {
            console.warn(`[search] failed to fetch ${fetchUrl}:`, err.message);
            return [];
          }
        })
      );

      searchIndex = results.flat();
      console.info(`[search] indexed ${searchIndex.length} headings from ${SEARCH_PAGES.length} pages`);
      return searchIndex;
    })();

    return searchIndexPromise;
  }

  function ensureSearchDialog() {
    if (searchDialog) return searchDialog;

    searchDialog = document.createElement('div');
    searchDialog.className = 'search-dialog';
    searchDialog.innerHTML = `
      <div class="search-box">
        <input class="search-input" placeholder="Search docs…" />
        <div class="search-results"></div>
        <div class="search-footer">
          <span>↑↓ navigate · Enter open · Esc close</span>
          <span class="search-count"></span>
        </div>
      </div>
    `;
    document.body.appendChild(searchDialog);

    const input = searchDialog.querySelector('.search-input');
    const results = searchDialog.querySelector('.search-results');
    const count = searchDialog.querySelector('.search-count');

    searchDialog.addEventListener('click', (e) => {
      if (e.target === searchDialog) closeSearch();
    });

    input.addEventListener('input', async () => {
      const q = input.value.trim();

      if (!q) {
        results.innerHTML = '<div style="padding:1rem;color:#59636e;">Type to search…</div>';
        count.textContent = '';
        return;
      }

      results.innerHTML = '<div style="padding:1rem;color:#59636e;">Searching…</div>';

      const idx = await buildSearchIndex();

      const tokens = q.toLowerCase().split(/\s+/).filter((t) => t.length > 1);
      if (!tokens.length) {
        results.innerHTML = '<div style="padding:1rem;color:#59636e;">Type at least 2 characters.</div>';
        count.textContent = '';
        return;
      }

      const hits = idx
        .map((item) => {
          let score = 0;
          for (const t of tokens) {
            if (item.haystack.includes(t)) score++;
            if (item.heading.toLowerCase().includes(t)) score += 3;
            if (item.page.toLowerCase().includes(t)) score += 2;
          }
          return { item, score };
        })
        .filter((h) => h.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 15);

      count.textContent = `${hits.length} result${hits.length === 1 ? '' : 's'}`;

      if (!hits.length) {
        results.innerHTML = `<div style="padding:1rem;color:#59636e;">No results for "${escapeHtml(q)}"</div>`;
        return;
      }

      results.innerHTML = hits.map((h) => `
        <a class="search-result" href="${h.item.url}">
          <div style="font-size:0.75rem;color:#59636e;margin-bottom:0.15rem;">${escapeHtml(h.item.page)}</div>
          <div style="font-weight:600;margin-bottom:0.2rem;">${highlight(h.item.heading, tokens)}</div>
          <div style="font-size:0.82rem;color:#59636e;">${highlight(h.item.excerpt, tokens)}</div>
        </a>
      `).join('');
    });

    input.addEventListener('keydown', (e) => {
      const links = results.querySelectorAll('.search-result');
      const cur = [...links].findIndex((l) => l === document.activeElement);
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (links[cur + 1]) links[cur + 1].focus();
        else if (links[0]) links[0].focus();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (links[cur - 1]) links[cur - 1].focus();
      } else if (e.key === 'Enter' && document.activeElement?.tagName === 'A') {
        window.location.href = document.activeElement.href;
      }
    });

    return searchDialog;
  }

  function openSearch() {
    const d = ensureSearchDialog();
    d.classList.add('open');
    const input = d.querySelector('.search-input');
    setTimeout(() => input.focus(), 0);

    if (!input.value.trim()) {
      d.querySelector('.search-results').innerHTML =
        '<div style="padding:1rem;color:#59636e;">Type to search…</div>';
    }
  }

  function closeSearch() {
    if (searchDialog) searchDialog.classList.remove('open');
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function highlight(text, tokens) {
    if (!text) return '';
    let out = escapeHtml(text);
    for (const t of tokens) {
      if (t.length < 2) continue;
      const re = new RegExp('(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi');
      out = out.replace(re, '<mark>$1</mark>');
    }
    return out;
  }

  function wireSearch() {
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        openSearch();
      }
      if (e.key === 'Escape') closeSearch();
    });

    const nav = document.querySelector('.header-nav');
    if (nav) {
      const btn = document.createElement('button');
      btn.innerHTML = '🔍 <kbd>⌘K</kbd>';
      btn.style.cssText =
        'background:var(--bg-alt);border:1px solid var(--border-muted);' +
        'padding:0.3rem 0.65rem;border-radius:6px;cursor:pointer;' +
        'font-size:0.82rem;color:var(--text-muted);font-family:inherit;' +
        'display:flex;align-items:center;gap:0.35rem;';
      btn.onclick = openSearch;
      nav.insertBefore(btn, nav.firstChild);
    }
  }

  // ==================== Boot ====================
  function boot() {
    injectNav();
    wireMenuToggle();
    wireCopyButtons();
    wireAnchorScroll();
    wireCodeTabs();
    wireSearch();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
