const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync(require('node:path').join(__dirname, 'index.html'), 'utf8');
const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)[1];

function setup(speech = true) {
  const nodes = new Map(), timers = new Map(), events = {};
  let id = 0, utterance, cancels = 0;
  function node(key) {
    if (!nodes.has(key)) nodes.set(key, {
      style: { setProperty() {} }, classList: { add() {}, remove() {} },
      handlers: {}, value: '', checked: false, open: false, options: [{ value: '' }],
      addEventListener(type, fn) { this.handlers[type] = fn; },
      fire(type, event = {}) { this.handlers[type]?.(event); },
      setAttribute() {}, scrollIntoView() {}, focus() {},
      showModal() { this.open = true; }, close() { this.open = false; },
      replaceChildren() {}, append() {}, add() {}
    });
    return nodes.get(key);
  }
  const synth = {
    getVoices: () => [{ name: 'Test', lang: 'en-US' }],
    speak: value => { utterance = value; },
    cancel: () => { cancels++; },
    addEventListener(type, fn) { events[type] = fn; },
    removeEventListener(type) { delete events[type]; }
  };
  const window = {
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    addEventListener() {},
    ...(speech ? { speechSynthesis: synth, SpeechSynthesisUtterance: function(text) { this.text = text; } } : {})
  };
  const document = {
    querySelector: node,
    createTextNode: text => ({ text }),
    createElement: () => ({})
  };
  vm.runInNewContext(script, {
    window, document, Option: function(text, value) { this.value = value; },
    setTimeout: fn => { timers.set(++id, fn); return id; },
    clearTimeout: key => timers.delete(key),
    requestAnimationFrame: () => 1, cancelAnimationFrame() {}
  });
  return { node, timers, events, get utterance() { return utterance; }, get cancels() { return cancels; } };
}

test('narration advances, pauses, resumes, navigates and cancels on exit', () => {
  const p = setup();
  p.node('#open-tour').fire('click');
  assert.ok(p.node('#guide').open);
  assert.match(p.utterance.text, /Welcome/);
  const stale = p.utterance;
  p.node('#tour-pause').fire('click');
  assert.equal(p.node('#speech-status').textContent, 'Paused');
  stale.onend();
  p.node('#tour-play').fire('click');
  assert.match(p.utterance.text, /Welcome/);
  p.utterance.onend();
  assert.match(p.utterance.text, /Software Engineer/);
  p.node('#tour-next').fire('click');
  assert.match(p.utterance.text, /Python, Node.js/);
  p.utterance.onboundary({ name: 'word', charIndex: 0, charLength: 5 });
  p.node('#tour-prev').fire('click');
  p.node('#tour-restart').fire('click');
  assert.match(p.utterance.text, /Welcome/);
  p.node('#tour-close').fire('click');
  assert.equal(p.node('#guide').open, false);
  assert.equal(p.events.voiceschanged, undefined);
  assert.ok(p.cancels > 0);
});

test('unsupported speech and voice-off continue with subtitles and clean up timers', () => {
  const p = setup(false);
  p.node('#open-tour').fire('click');
  assert.match(p.node('#speech-status').textContent, /unavailable/);
  for (let i = 0; i < 13; i++) {
    const [key, fn] = p.timers.entries().next().value || [];
    if (!fn) break;
    p.timers.delete(key);
    fn();
  }
  assert.match(p.node('#speech-status').textContent, /complete/);
  p.node('#tour-restart').fire('click');
  p.node('#tour-close').fire('click');
  assert.equal(p.timers.size, 0);
  const q = setup();
  q.node('#voice-off').checked = true;
  q.node('#open-tour').fire('click');
  assert.match(q.node('#speech-status').textContent, /Voice off/);
  q.node('#tour-close').fire('click');
  assert.equal(q.timers.size, 0);
});
