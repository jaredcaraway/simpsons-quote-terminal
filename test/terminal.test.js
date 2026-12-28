const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');

function terminal() {
  const elements = {};
  const requests = [];
  const posts = [];
  const intervals = new Set();
  function element() {
    return {
      textContent: '',
      addEventListener(type, handler) { this[type] = handler; },
      appendChild(child) { this.textContent += child.textContent; },
      blur() {},
      classList: { toggle() {} }
    };
  }
  function $(target) {
    if (typeof target === 'function') target();
    return { fadeIn() {}, stop() { return this; }, hide() {} };
  }
  $.ajax = request => requests.push(request);
  vm.runInNewContext(fs.readFileSync(require.resolve('../js/index.js'), 'utf8'), {
    $, document: { createElement: element, querySelector: id => elements[id] = element() },
    window: { open: url => posts.push(new URL(url)) },
    setInterval(fn) { intervals.add(fn); return fn; },
    clearInterval(fn) { intervals.delete(fn); },
    setTimeout(fn) { fn(); }
  });
  return {
    requests, posts, output: elements['#quoteOutput'], history: elements['#quoteHistory'],
    key(key) { elements.body.keydown({ key }); },
    tick() { intervals.forEach(fn => fn()); },
    clear() {
      const input = elements['#command'];
      input.value = 'clear';
      input.keydown({ key: 'Enter' });
    }
  };
}

test('loading stops on failure and clear invalidates pending responses', () => {
  const page = terminal();
  page.key('r');
  page.key('r');
  assert.equal(page.requests.length, 1);
  page.tick();
  assert.equal(page.output.textContent, 'Generating quote.');
  page.requests.shift().error();
  page.tick();
  assert.match(page.output.textContent, /try again\.$/);
  page.key('r');
  page.clear();
  page.requests.shift().success([{ quote: 'Late', character: 'A' }]);
  page.tick();
  assert.equal(page.output.textContent, '');
});

test('keyboard posting, history and clear share the same quote state', () => {
  const page = terminal();
  page.key('p');
  assert.match(page.output.textContent, /first/);
  for (const quote of ['First', 'Second']) {
    page.key('R');
    page.requests.shift().success([{ quote, character: 'A' }]);
  }
  page.tick();
  assert.equal(page.history.textContent, 'First\n-A');
  assert.equal(page.output.textContent, '\nSecond\n-A');
  page.key('t');
  assert.equal(page.posts[0].searchParams.get('text'), 'Second\n\n-A');
  page.clear();
  page.key('p');
  assert.equal(page.posts.length, 1);
  assert.equal(page.history.textContent, '');
  assert.match(page.output.textContent, /first/);
});
