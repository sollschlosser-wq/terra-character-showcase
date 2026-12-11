const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

// A controlled image loader makes network ordering deterministic without dependencies.
class Element {
  constructor() { this.attrs = {}; this.events = {}; this.dataset = {}; this.textContent = ''; this.open = false; this.paused = true; this.lastElementChild = {}; }
  setAttribute(key, value) { this.attrs[key] = value; }
  getAttribute(key) { return this.attrs[key] ?? null; }
  removeAttribute(key) { delete this.attrs[key]; }
  addEventListener(key, action) { this.events[key] = action; }
  replaceChildren(...children) { this.children = children; }
  showModal() { this.open = true; }
  close() { this.open = false; this.events.close?.(); }
  focus() {}
  closest() { return null; }
}
const elements = new Map();
const get = selector => { if (!elements.has(selector)) elements.set(selector, new Element()); return elements.get(selector); };
const options = Array.from({ length: 6 }, (_, i) => Object.assign(new Element(), { dataset: { look: String(i) } }));
const requests = [];
const document = {
  body: new Element(),
  querySelector: get,
  querySelectorAll: selector => selector === '[data-look]' ? options : [],
  createTextNode: textContent => ({ textContent }),
  createElement: () => new Element(),
  addEventListener: () => {}
};
const context = vm.createContext({ document, Image: class { constructor() { requests.push(this); } } });
vm.runInContext(fs.readFileSync(process.argv[2], 'utf8'), context);
const read = expr => vm.runInContext(expr, context);

(async () => {
  const older = read('selectLook(0)');
  const newer = read('selectLook(5)');
  requests[1].onload(); await newer;
  assert.equal(read('current'), 5);
  requests[0].onload(); await older;
  assert.equal(read('current'), 5, 'stale image must not replace a newer selection');
  assert.equal(get('#look-title').textContent, '温婉仙气');
  assert.equal(options.filter(option => option.attrs['aria-pressed'] === 'true').length, 1);
  console.log('PASS: last selection wins when images arrive out of order');

  const failure = read('selectLook(1)'); requests[2].onerror(); await failure;
  assert.equal(read('current'), 5);
  assert.equal(read('pendingIndex'), 5);
  assert.equal(get('.fitting-area').getAttribute('aria-busy'), 'false');
  assert.match(get('#image-status').textContent, /重试/);
  console.log('PASS: failed image preserves displayed look and clears loading state');

  const start = requests.length;
  get('#next-look').events.click();
  get('#next-look').events.click();
  assert.equal(read('pendingIndex'), 1, 'two rapid steps from 06 must reach 02');
  requests[start + 1].onload();
  await new Promise(resolve => setImmediate(resolve));
  requests[start].onload();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(read('current'), 1);
  console.log('PASS: rapid next clicks accumulate during loading');

  const staleDialog = read("openImage('views')");
  get('#image-dialog').close();
  requests.at(-1).onload(); await staleDialog;
  assert.equal(get('#dialog-image').hidden, true);
  assert.equal(get('#image-dialog').open, false);
  assert.equal(get('#dialog-image').getAttribute('src'), null);
  console.log('PASS: closing a loading dialog prevents late image insertion');
})().catch(error => { console.error(error); process.exitCode = 1; });
