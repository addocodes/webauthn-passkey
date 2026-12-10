(function () {
  'use strict';

  // ==================== Shared token sets ====================
  const JS_KEYWORDS = new Set([
    'const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while',
    'async', 'await', 'new', 'this', 'class', 'extends', 'super', 'import',
    'from', 'export', 'default', 'try', 'catch', 'finally', 'throw', 'typeof',
    'instanceof', 'in', 'of', 'void', 'null', 'undefined', 'true', 'false',
    'break', 'continue', 'switch', 'case', 'static', 'get', 'set', 'yield',
    'do', 'delete', 'as', 'is', 'type', 'interface', 'readonly', 'declare',
    'implements', 'enum', 'namespace', 'module', 'constructor',
  ]);

  const PY_KEYWORDS = new Set([
    'def', 'return', 'if', 'else', 'elif', 'for', 'while', 'import', 'from',
    'as', 'class', 'try', 'except', 'finally', 'raise', 'with', 'pass',
    'yield', 'lambda', 'True', 'False', 'None', 'and', 'or', 'not', 'in',
    'is', 'async', 'await', 'global', 'nonlocal',
  ]);

  const SH_KEYWORDS = new Set([
    'npm', 'npx', 'yarn', 'pnpm', 'node', 'git', 'cd', 'mkdir', 'curl',
    'deno', 'bun', 'echo', 'export', 'sudo', 'docker', 'wrangler', 'fly',
    'rm', 'cp', 'mv', 'ls', 'cat', 'touch', 'chmod', 'chown', 'apt', 'brew',
    'pip', 'python', 'python3', 'deployctl', 'ng', 'nuxi', 'npx', 'composer',
  ]);

  const SQL_KEYWORDS = new Set([
    'SELECT', 'FROM', 'WHERE', 'INSERT', 'INTO', 'VALUES', 'UPDATE', 'SET',
    'DELETE', 'CREATE', 'TABLE', 'INDEX', 'IF', 'NOT', 'EXISTS', 'PRIMARY',
    'KEY', 'FOREIGN', 'REFERENCES', 'ON', 'CASCADE', 'UNIQUE', 'DEFAULT',
    'NULL', 'NOT', 'AND', 'OR', 'ORDER', 'BY', 'GROUP', 'HAVING', 'LIMIT',
    'OFFSET', 'JOIN', 'LEFT', 'RIGHT', 'INNER', 'OUTER', 'AS', 'COUNT',
    'SUM', 'AVG', 'MIN', 'MAX', 'BEGIN', 'COMMIT', 'ROLLBACK', 'TRANSACTION',
    'BLOB', 'TEXT', 'INTEGER', 'BIGINT', 'BOOLEAN', 'TIMESTAMP', 'VARCHAR',
    'BYTEA', 'WITH', 'RETURNING', 'UNIXEPOCH', 'CONSTRAINT',
  ]);

  const YAML_BOOL = new Set(['true', 'false', 'null', 'yes', 'no', 'on', 'off']);

  const CSS_UNITS = /^(px|em|rem|vh|vw|vmin|vmax|%|s|ms|fr|deg|turn|rad|ch|ex)$/;

  // ==================== Utility ====================
  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function detectLanguage(codeEl) {
    const pre = codeEl.parentElement;
    if (pre && pre.dataset.lang) return pre.dataset.lang.toLowerCase();
    const cls = codeEl.className || '';
    if (cls.includes('language-')) return cls.split('language-')[1].split(' ')[0].toLowerCase();
    const text = codeEl.textContent;
    if (/^\s*<!DOCTYPE|<html|<div|<main|<section/i.test(text)) return 'html';
    if (/^\s*model\s+\w+\s*\{/m.test(text)) return 'prisma';
    if (/^\s*(SELECT|INSERT|CREATE|UPDATE|DELETE)\b/im.test(text)) return 'sql';
    if (/^\s*---/m.test(text)) return 'yaml';
    if (/^\s*(npm|npx|yarn|pnpm|node|git|cd|mkdir|curl|deno|bun|docker|wrangler|fly|deployctl|ng|nuxi)\b/.test(text)) return 'bash';
    if (/^\s*\{[\s\S]*"[^"]+"\s*:/.test(text)) return 'json';
    if (/^\s*[\w-]+\s*[:{]/.test(text) && /[;{}]/.test(text)) return 'css';
    return 'javascript';
  }

  // ==================== JavaScript / TypeScript ====================
  function highlightJs(source) {
    let out = '';
    let i = 0;
    const n = source.length;

    while (i < n) {
      const c = source[i];

      // Comments
      if (c === '/' && source[i + 1] === '/') {
        let j = i;
        while (j < n && source[j] !== '\n') j++;
        out += `<span class="tok-comment">${escapeHtml(source.slice(i, j))}</span>`;
        i = j;
        continue;
      }
      if (c === '/' && source[i + 1] === '*') {
        let j = i + 2;
        while (j < n - 1 && !(source[j] === '*' && source[j + 1] === '/')) j++;
        j = Math.min(j + 2, n);
        out += `<span class="tok-comment">${escapeHtml(source.slice(i, j))}</span>`;
        i = j;
        continue;
      }

      // Strings (including template literals)
      if (c === '"' || c === "'" || c === '`') {
        const q = c;
        let j = i + 1;
        while (j < n) {
          if (source[j] === '\\') { j += 2; continue; }
          if (source[j] === q) { j++; break; }
          j++;
        }
        out += `<span class="tok-string">${escapeHtml(source.slice(i, j))}</span>`;
        i = j;
        continue;
      }

      // Numbers
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(source[i + 1] || ''))) {
        let j = i;
        while (j < n && /[0-9._a-fA-FxXbBoO]/.test(source[j])) j++;
        out += `<span class="tok-number">${escapeHtml(source.slice(i, j))}</span>`;
        i = j;
        continue;
      }

      // Identifiers
      if (/[A-Za-z_$]/.test(c)) {
        let j = i;
        while (j < n && /[A-Za-z0-9_$]/.test(source[j])) j++;
        const word = source.slice(i, j);

        let k = j;
        while (k < n && /\s/.test(source[k])) k++;
        const isCall = source[k] === '(';
        const isProperty = i > 0 && source[i - 1] === '.';

        if (JS_KEYWORDS.has(word)) {
          out += `<span class="tok-keyword">${word}</span>`;
        } else if (isCall) {
          out += `<span class="tok-function">${word}</span>`;
        } else if (isProperty) {
          out += `<span class="tok-property">${word}</span>`;
        } else {
          out += escapeHtml(word);
        }
        i = j;
        continue;
      }

      out += escapeHtml(c);
      i++;
    }

    return out;
  }

  // ==================== JSX ====================
  function highlightJsx(source) {
    let out = '';
    let i = 0;
    const n = source.length;

    while (i < n) {
      const c = source[i];

      if (c === '/' && source[i + 1] === '/') {
        let j = i;
        while (j < n && source[j] !== '\n') j++;
        out += `<span class="tok-comment">${escapeHtml(source.slice(i, j))}</span>`;
        i = j;
        continue;
      }
      if (c === '/' && source[i + 1] === '*') {
        let j = i + 2;
        while (j < n - 1 && !(source[j] === '*' && source[j + 1] === '/')) j++;
        j = Math.min(j + 2, n);
        out += `<span class="tok-comment">${escapeHtml(source.slice(i, j))}</span>`;
        i = j;
        continue;
      }
      if (c === '"' || c === "'" || c === '`') {
        const q = c;
        let j = i + 1;
        while (j < n) {
          if (source[j] === '\\') { j += 2; continue; }
          if (source[j] === q) { j++; break; }
          j++;
        }
        out += `<span class="tok-string">${escapeHtml(source.slice(i, j))}</span>`;
        i = j;
        continue;
      }

      // JSX tag open
      if (c === '<' && /[A-Za-z/]/.test(source[i + 1] || '')) {
        let j = i + 1;
        if (source[j] === '/') j++;
        let k = j;
        while (k < n && /[A-Za-z0-9._-]/.test(source[k])) k++;
        const tagName = source.slice(j, k);
        if (tagName) {
          out += escapeHtml(source.slice(i, j));
          out += `<span class="tok-tag">${tagName}</span>`;
          i = k;
          while (i < n && source[i] !== '>') {
            if (source[i] === '/' && source[i + 1] === '>') {
              out += escapeHtml('/>');
              i += 2;
              break;
            }
            if (/[A-Za-z-]/.test(source[i])) {
              let a = i;
              while (a < n && /[A-Za-z0-9-]/.test(source[a])) a++;
              out += `<span class="tok-attr">${escapeHtml(source.slice(i, a))}</span>`;
              i = a;
              let eq = i;
              while (eq < n && /\s/.test(source[eq])) eq++;
              if (source[eq] === '=') {
                out += escapeHtml(source.slice(i, eq + 1));
                i = eq + 1;
                while (i < n && /\s/.test(source[i])) i++;
                if (source[i] === '"' || source[i] === "'") {
                  const q = source[i];
                  let s = i + 1;
                  while (s < n && source[s] !== q) s++;
                  s = Math.min(s + 1, n);
                  out += `<span class="tok-string">${escapeHtml(source.slice(i, s))}</span>`;
                  i = s;
                } else if (source[i] === '{') {
                  let depth = 0;
                  let s = i;
                  while (s < n) {
                    if (source[s] === '{') depth++;
                    else if (source[s] === '}') { depth--; if (depth === 0) { s++; break; } }
                    s++;
                  }
                  out += escapeHtml(source.slice(i, s));
                  i = s;
                }
              }
              continue;
            }
            out += escapeHtml(source[i]);
            i++;
          }
          if (source[i] === '>') { out += escapeHtml('>'); i++; }
          continue;
        }
      }

      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(source[i + 1] || ''))) {
        let j = i;
        while (j < n && /[0-9._a-fA-FxXbBoO]/.test(source[j])) j++;
        out += `<span class="tok-number">${escapeHtml(source.slice(i, j))}</span>`;
        i = j;
        continue;
      }

      if (/[A-Za-z_$]/.test(c)) {
        let j = i;
        while (j < n && /[A-Za-z0-9_$]/.test(source[j])) j++;
        const word = source.slice(i, j);
        let k = j;
        while (k < n && /\s/.test(source[k])) k++;
        const isCall = source[k] === '(';
        const isProperty = i > 0 && source[i - 1] === '.';
        if (JS_KEYWORDS.has(word)) {
          out += `<span class="tok-keyword">${word}</span>`;
        } else if (isCall) {
          out += `<span class="tok-function">${word}</span>`;
        } else if (isProperty) {
          out += `<span class="tok-property">${word}</span>`;
        } else {
          out += escapeHtml(word);
        }
        i = j;
        continue;
      }

      out += escapeHtml(c);
      i++;
    }

    return out;
  }

  // ==================== HTML ====================
  function highlightHtml(source) {
    let out = '';
    let i = 0;
    const n = source.length;

    while (i < n) {
      const c = source[i];

      if (c === '<' && source.slice(i, i + 4) === '<!--') {
        let j = i + 4;
        while (j < n - 2 && source.slice(j, j + 3) !== '-->') j++;
        j = Math.min(j + 3, n);
        out += `<span class="tok-comment">${escapeHtml(source.slice(i, j))}</span>`;
        i = j;
        continue;
      }

      if (c === '<') {
        let j = i + 1;
        if (source[j] === '/') j++;
        let k = j;
        while (k < n && /[a-zA-Z0-9-]/.test(source[k])) k++;
        const tagName = source.slice(j, k);
        if (tagName) {
          out += escapeHtml(source.slice(i, j));
          out += `<span class="tok-tag">${tagName}</span>`;
          i = k;
          while (i < n && source[i] !== '>') {
            if (/[a-zA-Z-]/.test(source[i])) {
              let j2 = i;
              while (j2 < n && /[a-zA-Z0-9-]/.test(source[j2])) j2++;
              out += `<span class="tok-attr">${escapeHtml(source.slice(i, j2))}</span>`;
              i = j2;
              let k2 = i;
              while (k2 < n && /\s/.test(source[k2])) k2++;
              if (source[k2] === '=') {
                out += escapeHtml(source.slice(i, k2 + 1));
                i = k2 + 1;
                while (i < n && /\s/.test(source[i])) i++;
                if (source[i] === '"' || source[i] === "'") {
                  const q = source[i];
                  let j3 = i + 1;
                  while (j3 < n && source[j3] !== q) j3++;
                  j3 = Math.min(j3 + 1, n);
                  out += `<span class="tok-string">${escapeHtml(source.slice(i, j3))}</span>`;
                  i = j3;
                }
              }
              continue;
            }
            out += escapeHtml(source[i]);
            i++;
          }
          if (source[i] === '>') { out += escapeHtml('>'); i++; }
          continue;
        }
      }

      out += escapeHtml(c);
      i++;
    }

    return out;
  }

  // ==================== SFC (Vue / Svelte / Astro) ====================
  function highlightSfc(source) {
    let out = '';
    let i = 0;
    const n = source.length;
    while (i < n) {
      const rest = source.slice(i);
      const match = rest.match(/<(script|template|style)([^>]*)>/i);
      if (!match) { out += highlightHtml(source.slice(i)); break; }
      const tagStart = i + match.index;
      const tagName = match[1].toLowerCase();
      const tagOpenEnd = tagStart + match[0].length;
      const closeTag = `</${tagName}>`;
      const tagCloseStart = source.indexOf(closeTag, tagOpenEnd);
      const tagCloseEnd = tagCloseStart >= 0 ? tagCloseStart + closeTag.length : n;
      out += highlightHtml(source.slice(i, tagStart));
      out += highlightHtml(source.slice(tagStart, tagOpenEnd));
      const inner = source.slice(tagOpenEnd, tagCloseStart >= 0 ? tagCloseStart : n);
      if (tagName === 'script') out += highlightJs(inner);
      else if (tagName === 'style') out += highlightCss(inner);
      else out += highlightHtml(inner);
      if (tagCloseStart >= 0) out += highlightHtml(source.slice(tagCloseStart, tagCloseEnd));
      i = tagCloseEnd;
    }
    return out;
  }

  // ==================== CSS ====================
  function highlightCss(source) {
    let out = '';
    let i = 0;
    const n = source.length;
    while (i < n) {
      const c = source[i];
      if (c === '/' && source[i + 1] === '*') {
        let j = i + 2;
        while (j < n - 1 && !(source[j] === '*' && source[j + 1] === '/')) j++;
        j = Math.min(j + 2, n);
        out += `<span class="tok-comment">${escapeHtml(source.slice(i, j))}</span>`;
        i = j;
        continue;
      }
      if (c === '#') {
        let j = i + 1;
        while (j < n && /[0-9a-fA-F]/.test(source[j])) j++;
        if (j > i + 1) {
          out += `<span class="tok-string">${escapeHtml(source.slice(i, j))}</span>`;
          i = j;
          continue;
        }
      }
      if (/[a-zA-Z-]/.test(c)) {
        let j = i;
        while (j < n && /[a-zA-Z0-9-]/.test(source[j])) j++;
        const word = source.slice(i, j);
        let k = j;
        while (k < n && /[ \t]/.test(source[k])) k++;
        const isProperty = source[k] === ':';
        const isUnit = CSS_UNITS.test(word);
        if (isProperty) out += `<span class="tok-property">${word}</span>`;
        else if (isUnit) out += `<span class="tok-number">${word}</span>`;
        else out += escapeHtml(word);
        i = j;
        continue;
      }
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(source[i + 1] || ''))) {
        let j = i;
        while (j < n && /[0-9.]/.test(source[j])) j++;
        out += `<span class="tok-number">${escapeHtml(source.slice(i, j))}</span>`;
        i = j;
        continue;
      }
      out += escapeHtml(c);
      i++;
    }
    return out;
  }

  // ==================== JSON ====================
  function highlightJson(source) {
    let out = '';
    let i = 0;
    const n = source.length;
    while (i < n) {
      const c = source[i];
      if (c === '"') {
        let j = i + 1;
        while (j < n) {
          if (source[j] === '\\') { j += 2; continue; }
          if (source[j] === '"') { j++; break; }
          j++;
        }
        const str = source.slice(i, j);
        let k = j;
        while (k < n && /\s/.test(source[k])) k++;
        if (source[k] === ':') out += `<span class="tok-key">${escapeHtml(str)}</span>`;
        else out += `<span class="tok-string">${escapeHtml(str)}</span>`;
        i = j;
        continue;
      }
      if (/[0-9-]/.test(c) && /[0-9]/.test(source[i + 1] || source[i])) {
        let j = i;
        if (source[j] === '-') j++;
        while (j < n && /[0-9.eE+\-]/.test(source[j])) j++;
        out += `<span class="tok-number">${escapeHtml(source.slice(i, j))}</span>`;
        i = j;
        continue;
      }
      if (/[a-z]/.test(c)) {
        let j = i;
        while (j < n && /[a-z]/.test(source[j])) j++;
        const word = source.slice(i, j);
        if (word === 'true' || word === 'false' || word === 'null') {
          out += `<span class="tok-keyword">${word}</span>`;
        } else {
          out += escapeHtml(word);
        }
        i = j;
        continue;
      }
      out += escapeHtml(c);
      i++;
    }
    return out;
  }

  // ==================== Bash ====================
  function highlightBash(source) {
    const lines = source.split('\n');
    const output = [];

    for (const line of lines) {
      const trimmed = line.trimStart();
      const indent = line.slice(0, line.length - trimmed.length);

      // Comments
      if (trimmed.startsWith('#')) {
        output.push(`<span class="tok-comment">${escapeHtml(line)}</span>`);
        continue;
      }

      // First word
      const m = trimmed.match(/^(\S+)(.*)$/);
      if (m) {
        const [, firstWord, rest] = m;
        let html = escapeHtml(indent);
        if (SH_KEYWORDS.has(firstWord)) {
          html += `<span class="tok-function">${escapeHtml(firstWord)}</span>`;
        } else {
          html += escapeHtml(firstWord);
        }
        // Highlight flags in the rest
        const restHtml = escapeHtml(rest).replace(/(\s)(--?[\w-]+)/g,
          (_, sp, flag) => sp + `<span class="tok-attr">${flag}</span>`);
        html += restHtml;
        output.push(html);
      } else {
        output.push(escapeHtml(line));
      }
    }

    return output.join('\n');
  }

  // ==================== Python ====================
  function highlightPython(source) {
    let out = '';
    let i = 0;
    const n = source.length;
    while (i < n) {
      const c = source[i];

      if (c === '#') {
        let j = i;
        while (j < n && source[j] !== '\n') j++;
        out += `<span class="tok-comment">${escapeHtml(source.slice(i, j))}</span>`;
        i = j;
        continue;
      }

      // Triple-quoted strings
      if ((c === '"' || c === "'") && source.slice(i, i + 3) === c + c + c) {
        const q = c.repeat(3);
        let j = i + 3;
        while (j < n - 2 && source.slice(j, j + 3) !== q) j++;
        j = Math.min(j + 3, n);
        out += `<span class="tok-string">${escapeHtml(source.slice(i, j))}</span>`;
        i = j;
        continue;
      }

      if (c === '"' || c === "'") {
        const q = c;
        let j = i + 1;
        while (j < n) {
          if (source[j] === '\\') { j += 2; continue; }
          if (source[j] === q) { j++; break; }
          j++;
        }
        out += `<span class="tok-string">${escapeHtml(source.slice(i, j))}</span>`;
        i = j;
        continue;
      }

      if (/[0-9]/.test(c)) {
        let j = i;
        while (j < n && /[0-9._]/.test(source[j])) j++;
        out += `<span class="tok-number">${escapeHtml(source.slice(i, j))}</span>`;
        i = j;
        continue;
      }

      if (/[A-Za-z_]/.test(c)) {
        let j = i;
        while (j < n && /[A-Za-z0-9_]/.test(source[j])) j++;
        const word = source.slice(i, j);
        let k = j;
        while (k < n && /\s/.test(source[k])) k++;
        const isCall = source[k] === '(';
        if (PY_KEYWORDS.has(word)) out += `<span class="tok-keyword">${word}</span>`;
        else if (isCall) out += `<span class="tok-function">${word}</span>`;
        else out += escapeHtml(word);
        i = j;
        continue;
      }

      out += escapeHtml(c);
      i++;
    }
    return out;
  }

  // ==================== Prisma ====================
  function highlightPrisma(source) {
    let out = '';
    let i = 0;
    const n = source.length;
    while (i < n) {
      const c = source[i];

      // Comments
      if (c === '/' && source[i + 1] === '/') {
        let j = i;
        while (j < n && source[j] !== '\n') j++;
        out += `<span class="tok-comment">${escapeHtml(source.slice(i, j))}</span>`;
        i = j;
        continue;
      }

      // Strings
      if (c === '"') {
        let j = i + 1;
        while (j < n && source[j] !== '"') j++;
        j = Math.min(j + 1, n);
        out += `<span class="tok-string">${escapeHtml(source.slice(i, j))}</span>`;
        i = j;
        continue;
      }

      // Identifiers
      if (/[A-Za-z_]/.test(c)) {
        let j = i;
        while (j < n && /[A-Za-z0-9_]/.test(source[j])) j++;
        const word = source.slice(i, j);
        const lower = word.toLowerCase();
        if (['model', 'enum', 'datasource', 'generator', 'type'].includes(lower)) {
          out += `<span class="tok-keyword">${word}</span>`;
        } else if (['string', 'int', 'bigint', 'boolean', 'datetime', 'bytes', 'float', 'decimal', 'json'].includes(lower)) {
          out += `<span class="tok-property">${word}</span>`;
        } else if (['true', 'false', 'null'].includes(lower)) {
          out += `<span class="tok-keyword">${word}</span>`;
        } else {
          out += escapeHtml(word);
        }
        i = j;
        continue;
      }

      // Attributes (@id, @unique, etc.)
      if (c === '@') {
        let j = i + 1;
        while (j < n && /[a-zA-Z0-9_.]/.test(source[j])) j++;
        out += `<span class="tok-attr">${escapeHtml(source.slice(i, j))}</span>`;
        i = j;
        continue;
      }

      out += escapeHtml(c);
      i++;
    }
    return out;
  }

  // ==================== YAML ====================
  function highlightYaml(source) {
    const lines = source.split('\n');
    const output = [];

    for (const line of lines) {
      const trimmed = line.trimStart();
      const indent = line.slice(0, line.length - trimmed.length);

      if (trimmed.startsWith('#')) {
        output.push(escapeHtml(indent) + `<span class="tok-comment">${escapeHtml(trimmed)}</span>`);
        continue;
      }

      // Document separator
      if (trimmed === '---' || trimmed === '...') {
        output.push(escapeHtml(indent) + `<span class="tok-punct">${escapeHtml(trimmed)}</span>`);
        continue;
      }

      // key: value
      const m = trimmed.match(/^([^:]+):(\s*)(.*)$/);
      if (m) {
        const [, key, space, value] = m;
        let html = escapeHtml(indent) + `<span class="tok-key">${escapeHtml(key)}</span>:${escapeHtml(space)}`;
        if (value.startsWith('"') || value.startsWith("'")) {
          html += `<span class="tok-string">${escapeHtml(value)}</span>`;
        } else if (/^(true|false|null|yes|no|on|off)$/i.test(value)) {
          html += `<span class="tok-keyword">${escapeHtml(value)}</span>`;
        } else if (/^-?\d+(\.\d+)?$/.test(value)) {
          html += `<span class="tok-number">${escapeHtml(value)}</span>`;
        } else {
          html += escapeHtml(value);
        }
        output.push(html);
        continue;
      }

      // list item
      const lm = trimmed.match(/^(-\s+)(.*)$/);
      if (lm) {
        const [, dash, value] = lm;
        let html = escapeHtml(indent) + `<span class="tok-punct">${escapeHtml(dash)}</span>`;
        if (value.startsWith('"') || value.startsWith("'")) {
          html += `<span class="tok-string">${escapeHtml(value)}</span>`;
        } else {
          html += escapeHtml(value);
        }
        output.push(html);
        continue;
      }

      output.push(escapeHtml(line));
    }

    return output.join('\n');
  }

  // ==================== SQL ====================
  function highlightSql(source) {
    let out = '';
    let i = 0;
    const n = source.length;
    while (i < n) {
      const c = source[i];

      if (c === '-' && source[i + 1] === '-') {
        let j = i;
        while (j < n && source[j] !== '\n') j++;
        out += `<span class="tok-comment">${escapeHtml(source.slice(i, j))}</span>`;
        i = j;
        continue;
      }

      if (c === '/' && source[i + 1] === '*') {
        let j = i + 2;
        while (j < n - 1 && !(source[j] === '*' && source[j + 1] === '/')) j++;
        j = Math.min(j + 2, n);
        out += `<span class="tok-comment">${escapeHtml(source.slice(i, j))}</span>`;
        i = j;
        continue;
      }

      if (c === '"' || c === "'") {
        const q = c;
        let j = i + 1;
        while (j < n) {
          if (source[j] === q) { j++; break; }
          j++;
        }
        out += `<span class="tok-string">${escapeHtml(source.slice(i, j))}</span>`;
        i = j;
        continue;
      }

      if (/[0-9]/.test(c)) {
        let j = i;
        while (j < n && /[0-9.]/.test(source[j])) j++;
        out += `<span class="tok-number">${escapeHtml(source.slice(i, j))}</span>`;
        i = j;
        continue;
      }

      if (/[A-Za-z_]/.test(c)) {
        let j = i;
        while (j < n && /[A-Za-z0-9_]/.test(source[j])) j++;
        const word = source.slice(i, j);
        if (SQL_KEYWORDS.has(word.toUpperCase())) {
          out += `<span class="tok-keyword">${word}</span>`;
        } else {
          out += escapeHtml(word);
        }
        i = j;
        continue;
      }

      out += escapeHtml(c);
      i++;
    }
    return out;
  }

  // ==================== Plain text / ASCII flow diagrams ====================
  // Emphasizes box-drawing characters and ASCII arrows.
  function highlightText(source) {
    const lines = source.split('\n');
    const output = lines.map((line) => {
      // Detect flow diagram lines (contain box-drawing or arrows)
      if (/[┌┐└┘├┤┬┴┼─│▶►◄◀─→←↓↑]/.test(line)) {
        let html = escapeHtml(line);
        // Colorize arrows and box chars
        html = html.replace(/([┌┐└┘├┤┬┴┼─│]+)/g,
          (m) => `<span class="tok-flow">${m}</span>`);
        html = html.replace(/([▶►◄◀→←↓↑]+)/g,
          (m) => `<span class="tok-arrow">${m}</span>`);
        return html;
      }
      return escapeHtml(line);
    });
    return output.join('\n');
  }

  // ==================== Dockerfile ====================
  function highlightDockerfile(source) {
    const lines = source.split('\n');
    const output = lines.map((line) => {
      const trimmed = line.trimStart();
      const indent = line.slice(0, line.length - trimmed.length);
      if (trimmed.startsWith('#')) {
        return escapeHtml(indent) + `<span class="tok-comment">${escapeHtml(trimmed)}</span>`;
      }
      const m = trimmed.match(/^([A-Z]+)(\s+)(.*)$/);
      if (m) {
        const [, instr, space, rest] = m;
        if (/^(FROM|RUN|COPY|ADD|WORKDIR|EXPOSE|CMD|ENTRYPOINT|ENV|ARG|LABEL|USER|VOLUME|HEALTHCHECK|SHELL|ONBUILD|STOPSIGNAL|MAINTAINER)$/.test(instr)) {
          return escapeHtml(indent) +
            `<span class="tok-keyword">${escapeHtml(instr)}</span>` +
            escapeHtml(space) +
            escapeHtml(rest);
        }
      }
      return escapeHtml(line);
    });
    return output.join('\n');
  }

  // ==================== Dispatcher ====================
  function highlight(source, lang) {
    switch (lang) {
      case 'javascript': case 'js':
      case 'typescript': case 'ts':
        return highlightJs(source);
      case 'jsx': case 'tsx': case 'react': case 'preact':
      case 'solid': case 'qwik':
        return highlightJsx(source);
      case 'vue': case 'svelte': case 'astro': case 'nuxt':
        return highlightSfc(source);
      case 'css': case 'scss': case 'less':
        return highlightCss(source);
      case 'json':
        return highlightJson(source);
      case 'html': case 'xml':
        return highlightHtml(source);
      case 'bash': case 'sh': case 'shell': case 'zsh':
        return highlightBash(source);
      case 'python': case 'py':
        return highlightPython(source);
      case 'prisma':
        return highlightPrisma(source);
      case 'yaml': case 'yml':
        return highlightYaml(source);
      case 'sql':
        return highlightSql(source);
      case 'dockerfile': case 'docker':
        return highlightDockerfile(source);
      case 'text': case 'txt': case 'plaintext':
        return highlightText(source);
      default:
        return escapeHtml(source);
    }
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
