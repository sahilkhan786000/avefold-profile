// Run with: node --test profile.test.cjs
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync(require('node:path').join(__dirname, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);

function page(options = {}) {
  const events = {}, handlers = {}, root = { dataset: {} };
  const nodes = {
    '#theme-toggle': {}, '#copy-intro': {}, '#feedback': {},
    '#intro': { textContent: ' Introduction ' }
  };
  for (const node of Object.values(nodes)) {
    node.addEventListener = (type, fn) => { handlers[(Object.keys(nodes).find(k => nodes[k] === node)) + type] = fn; };
  }
  const storage = options.storage || {};
  const media = { matches: !!options.dark, addEventListener: (type, fn) => { events.media = fn; } };
  let removed = false, focused = false;
  const document = {
    documentElement: root, querySelector: key => nodes[key],
    activeElement: { focus() { focused = true; } },
    body: { appendChild() {} },
    createElement: () => ({ style: {}, setAttribute() {}, select() {}, remove() { removed = true; } }),
    execCommand: options.noLegacy ? undefined : () => options.legacy !== false
  };
  const window = {
    isSecureContext: options.secure !== false,
    addEventListener: (type, fn) => { events[type] = fn; }
  };
  if (!options.noMedia) window.matchMedia = () => media;
  const context = vm.createContext({
    window, document, navigator: { clipboard: options.clipboard },
    localStorage: {
      getItem() { if (options.blockStorage) throw Error(); return storage.theme ?? null; },
      setItem(key, value) { if (options.blockStorage) throw Error(); storage.theme = value; }
    },
    setTimeout: () => 1, clearTimeout() {}
  });
  scripts.forEach(script => vm.runInContext(script, context));
  return { root, nodes, storage, events, media, click: key => handlers[key + 'click'](),
    cleanup: () => removed && focused };
}

test('system preference, toggle, reload and cross-tab storage', () => {
  const p = page({ dark: true });
  assert.equal(p.root.dataset.theme, 'dark');
  p.click('#theme-toggle');
  assert.equal(p.storage.theme, 'light');
  assert.equal(page({ storage: p.storage, dark: true }).root.dataset.theme, 'light');
  p.media.matches = true;
  p.events.media();
  assert.equal(p.root.dataset.theme, 'light');
  p.events.storage({ key: 'profile-theme', newValue: 'dark' });
  assert.equal(p.root.dataset.theme, 'dark');
  p.events.storage({ key: 'profile-theme', newValue: 'invalid' });
  p.media.matches = false;
  p.events.media();
  assert.equal(p.root.dataset.theme, 'light');
});

test('invalid values and unavailable APIs remain usable', () => {
  assert.equal(page({ storage: { theme: 'invalid' }, dark: true }).root.dataset.theme, 'dark');
  const p = page({ noMedia: true, blockStorage: true });
  assert.equal(p.root.dataset.theme, 'light');
  p.click('#theme-toggle');
  assert.equal(p.root.dataset.theme, 'dark');
});

test('clipboard success, rejection, missing API and total failure', async () => {
  let copied;
  const success = page({ clipboard: { async writeText(text) { copied = text; } } });
  await success.click('#copy-intro');
  assert.equal(copied, 'Introduction');
  assert.match(success.nodes['#feedback'].textContent, /Copied/);
  for (const opts of [
    { clipboard: { async writeText() { throw Error(); } } },
    { clipboard: {} }, { secure: false }
  ]) {
    const p = page(opts);
    await p.click('#copy-intro');
    assert.match(p.nodes['#feedback'].textContent, /Copied/);
    assert.ok(p.cleanup());
  }
  const failure = page({ noLegacy: true });
  await failure.click('#copy-intro');
  assert.match(failure.nodes['#feedback'].textContent, /failed/);
  assert.ok(failure.cleanup());
});
