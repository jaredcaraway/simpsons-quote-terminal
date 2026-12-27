const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');

test('posting keeps the full quote and attribution in a single text parameter', () => {
  const entry = { quote: 'A & B + C #1? 50% ✓', character: 'D & E' };
  const clicks = {};
  let post;

  // Run the page's click handlers without fetching quotes or opening a window.
  function $(target) {
    if (typeof target === 'function') target();
    return { keypress() {}, fadeIn() {} };
  }
  $.ajax = ({ success }) => success([entry]);

  vm.runInNewContext(readFileSync(require.resolve('../js/index.js'), 'utf8'), {
    $,
    document: {
      querySelector: id => ({
        addEventListener(event, handler) {
          if (event === 'click') clicks[id] = handler;
        }
      })
    },
    window: { open(url) { post = new URL(url); } },
    setInterval() {},
    setTimeout(callback) { callback(); }
  });

  clicks['#generateButton']();
  clicks['#twitterButton']();
  assert.deepEqual([...post.searchParams], [['text', entry.quote + '\n\n-' + entry.character]]);
  assert.equal(post.hash, '');
});
