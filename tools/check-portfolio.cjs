// Offline checks for the Markdown, HTML, SVG and CSS used here. Run with Node 22+.
const fs = require('node:fs');
const { posix: path } = require('node:path');
const root = require('node:path').resolve(__dirname, '..');
const files = new Set(), dirs = new Set(['.']), anchors = new Map(), links = [];
const errors = [];
let images = 0;

// Directory entries preserve the actual spelling even on case-insensitive hosts.
function index(dir) {
  for (const entry of fs.readdirSync(root + '/' + dir, { withFileTypes: true })) {
    const name = path.join(dir, entry.name);
    if (entry.isFile()) files.add(name);
    if (entry.isDirectory() && !['.git', 'node_modules', '.cache'].includes(entry.name)) {
      dirs.add(name);
      index(name);
    }
  }
}

function markdown(src, ids, link, image) {
  let fence = '';
  const text = src.split('\n').filter(line => {
    const marker = /^ {0,3}(`{3,}|~{3,})(.*)/.exec(line);
    if (!fence && !marker) return true;
    if (!fence) fence = marker[1];
    else if (marker && marker[1].startsWith(fence) && !marker[2].trim()) fence = '';
    return false;
  }).join('\n');

  // GitHub numbers repeated headings starting at -1.
  for (const [, heading] of text.matchAll(/^ {0,3}#{1,6}[ \t]+(.+)$/gm)) {
    const base = heading.replace(/\[([^\]]*)\]\([^)]+\)/g, '$1').replace(/<[^>]+>/g, '')
      .replace(/\s+#+$/, '').trim().toLowerCase().replace(/[^\p{L}\p{M}\p{N} _-]/gu, '').replaceAll(' ', '-');
    let id = base;
    for (let i = 1; ids.has(id); i++) id = base + '-' + i;
    ids.add(id);
  }

  const prose = text.replace(/(`+)[^`\n]*?\1/g, '');
  // Scan destinations independently so [![caption](image)](page) checks both.
  for (const match of prose.matchAll(/(?:\]\(\s*|^ {0,3}\[[^\]]+\]:\s*)(?:<([^>\n]+)>|((?:[^\s()]|\([^()\n]*\))+))/gm)) {
    link(match[1] || match[2]);
  }
  for (const [, alt] of prose.matchAll(/!\[([^\]\n]*)\](?=\(|\[)/g)) image(alt);
  return prose;
}

function scan(file) {
  const ids = new Set();
  let localImage = 0;
  anchors.set(file, ids);
  function link(value) {
    const ref = value.trim().replaceAll('&amp;', '&');
    if (!/^(?:[a-z][\w+.-]*:|\/\/)/i.test(ref)) links.push({ file, ref });
  }
  function image(alt) {
    images++;
    localImage++;
    if (!alt?.trim()) errors.push(file + ' — missing image description #' + localImage);
  }
  let text = fs.readFileSync(root + '/' + file, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  if (file.endsWith('.md')) text = markdown(text, ids, link, image);
  text = text.replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/gi, '$1');

  for (const [, tag, body] of text.matchAll(/<([a-z][\w:-]*)\b((?:[^>"']|"[^"]*"|'[^']*')*)>/gi)) {
    const attr = {};
    for (const [, key, quoted, single, bare] of body.matchAll(/\s+([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)) {
      attr[key.toLowerCase()] = quoted ?? single ?? bare;
    }
    for (const key of ['src', 'href', 'xlink:href', 'poster']) if (key in attr) link(attr[key]);
    if (tag.toLowerCase() === 'img' && attr['aria-hidden'] !== 'true') image(attr.alt);
    if ('id' in attr) {
      if (!attr.id || ids.has(attr.id)) errors.push(file + ' — empty or duplicate id "' + attr.id + '"');
      ids.add(attr.id);
    }
  }
  // Also cover embedded CSS and SVG paint servers such as url(#gradient).
  const css = text.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const [, ref] of css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) link(ref);
  for (const [, ref] of css.matchAll(/@import\s+["']([^"']+)["']/gi)) link(ref);
}

function check(file, ref) {
  const [url, fragment] = ref.split('#');
  const name = decodeURIComponent(url.split('?')[0]);
  let target = name ? path.join(name.startsWith('/') ? '.' : path.dirname(file), name).replace(/\/$/, '') : file;
  if (!files.has(target) && !dirs.has(target)) return 'missing file or wrong case';
  if (!fragment) return;
  if (dirs.has(target)) {
    target = path.join(target, file.endsWith('.md') ? 'README.md' : 'index.html');
    if (!files.has(target)) return 'missing folder entry page for anchor';
  }
  if (anchors.has(target) && !anchors.get(target).has(decodeURIComponent(fragment))) return 'missing anchor';
}

index('.');
for (const file of files) if (/\.(md|html|css|svg)$/.test(file)) scan(file);
for (const { file, ref } of links) {
  try {
    const problem = check(file, ref);
    if (problem) errors.push(file + ' — ' + problem + ' → ' + ref);
  } catch (error) {
    errors.push(file + ' — ' + error.message + ' → ' + ref);
  }
}
for (const error of errors) console.error(error);
console.log(anchors.size, 'documents,', links.length, 'local references,', images, 'images,', errors.length, 'errors');
if (errors.length) process.exitCode = 1;
