(function () {
  const KEYWORDS = new Set([
    'const','let','var','function','return','if','else','for','while',
    'async','await','new','this','class','extends','super','import',
    'from','export','default','try','catch','finally','throw','typeof',
    'instanceof','in','of','void','null','undefined','true','false',
    'break','continue','switch','case','static','get','set','yield',
  ]);

  function escapeHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function detectLanguage(codeEl) {
    const pre = codeEl.parentElement;
    if (pre && pre.dataset.lang) return pre.dataset.lang;
    const cls = codeEl.className || '';
    if (cls.includes('language-')) return cls.split('language-')[1].split(' ')[0];
    const text = codeEl.textContent;
    if (/^\s*<!DOCTYPE|<html|<div|<main/i.test(text)) return 'html';
    if (/^\s*(npm|npx|yarn|pnpm|node|git|cd|mkdir|curl|deno|bun)\b/.test(text)) return 'bash';
    if (/^\s*\{[\s\S]*"[^"]+"\s*:/.test(text)) return 'json';
    if (/^\s*[\w-]+\s*[:{]/.test(text) && /[;{}]/.test(text)) return 'css';
    return 'javascript';
  }

  function highlight(source, lang) {
    const tokens = [];
    const stash = (html) => { const i = tokens.length; tokens.push(html); return `\u0000${i}\u0000`; };
    let text = escapeHtml(source);

    if (lang === 'javascript' || lang === 'js' || lang === 'typescript' || lang === 'ts') {
      text = text.replace(/(\/\/[^\n]*|\/\*[\s\S]*?\*\/)/g, (m) => stash(`<span class="tok-comment">${m}</span>`));
      text = text.replace(/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)/g, (m) => stash(`<span class="tok-string">${m}</span>`));
      text = text.replace(/\b(\d+(?:\.\d+)?)\b/g, (m) => stash(`<span class="tok-number">${m}</span>`));
      for (const kw of KEYWORDS) {
        text = text.replace(new RegExp(`\\b${kw}\\b`, 'g'), (m) => stash(`<span class="tok-keyword">${m}</span>`));
      }
      text = text.replace(/\b([a-zA-Z_$][\w$]*)(?=\s*\()/g, (m, name) =>
        KEYWORDS.has(name) ? m : stash(`<span class="tok-function">${m}</span>`));
      text = text.replace(/\.([a-zA-Z_$][\w$]*)/g, (m, name) => stash(`<span class="tok-property">.${name}</span>`));
    } else if (lang === 'json') {
      text = text.replace(/("(?:\\.|[^"\\])*")\s*:/g, (m, k) => stash(`<span class="tok-key">${k}</span>:`));
      text = text.replace(/("(?:\\.|[^"\\])*")/g, (m) => stash(`<span class="tok-string">${m}</span>`));
      text = text.replace(/\b(true|false|null)\b/g, (m) => stash(`<span class="tok-keyword">${m}</span>`));
      text = text.replace(/\b(\d+(?:\.\d+)?)\b/g, (m) => stash(`<span class="tok-number">${m}</span>`));
    } else if (lang === 'html') {
      text = text.replace(/(&lt;!--[\s\S]*?--&gt;)/g, (m) => stash(`<span class="tok-comment">${m}</span>`));
      text = text.replace(/(&lt;\/?)([a-zA-Z][\w-]*)/g, (m, p, tag) =>
        stash(`<span class="tok-punct">${p}</span>`) + stash(`<span class="tok-tag">${tag}</span>`));
      text = text.replace(/([a-zA-Z-]+)=("(?:\\.|[^"\\])*")/g, (m, name, val) =>
        stash(`<span class="tok-attr">${name}</span>=`) + stash(`<span class="tok-string">${val}</span>`));
    } else if (lang === 'css') {
      text = text.replace(/\/\*[\s\S]*?\*\//g, (m) => stash(`<span class="tok-comment">${m}</span>`));
      text = text.replace(/([a-zA-Z-]+)\s*:/g, (m, prop) => stash(`<span class="tok-property">${prop}</span>:`) + ' ');
      text = text.replace(/(#[0-9a-fA-F]{3,8})/g, (m) => stash(`<span class="tok-string">${m}</span>`));
      text = text.replace(/\b(\d+(?:\.\d+)?(?:px|em|rem|%|vh|vw|s|ms|fr)?)\b/g, (m) => stash(`<span class="tok-number">${m}</span>`));
    } else if (lang === 'bash' || lang === 'sh') {
      text = text.replace(/(#[^\n]*)/g, (m) => stash(`<span class="tok-comment">${m}</span>`));
      text = text.replace(/^(\s*)(npm|npx|yarn|pnpm|node|git|cd|mkdir|echo|export|curl|deno|bun)\b/gm,
        (m, sp, cmd) => sp + stash(`<span class="tok-function">${cmd}</span>`));
    }

    text = text.replace(/\u0000(\d+)\u0000/g, (_, i) => tokens[+i]);
    return text;
  }

  function highlightBlock(codeEl) {
    if (!codeEl || codeEl.dataset.highlighted === 'true') return;
    const lang = detectLanguage(codeEl);
    const raw = codeEl.textContent;
    if (!raw.trim()) return;
    codeEl.innerHTML = highlight(raw, lang);
    codeEl.dataset.highlighted = 'true';
  }

  function highlightAll() {
    document.querySelectorAll('pre code').forEach(highlightBlock);
  }

  window.__rehighlight = function (codeEl) {
    if (!codeEl) return;
    codeEl.dataset.highlighted = 'false';
    highlightBlock(codeEl);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', highlightAll);
  } else {
    highlightAll();
  }
})();
