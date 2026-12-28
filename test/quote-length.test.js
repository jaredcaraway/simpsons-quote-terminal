const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const page = { $() {} };
vm.runInNewContext(fs.readFileSync(require.resolve('../js/index.js'), 'utf8'), page);

test('preserves the exact limit including attribution', () => {
  const entry = { quote: 'x'.repeat(276), character: 'A' };
  assert.equal(page.quoteForPost(entry).quote, entry.quote);
});

test('cuts at a word boundary without changing the terminal entry', () => {
  const entry = Object.freeze({ quote: 'word '.repeat(60), character: 'Author' });
  const post = page.quoteForPost(entry);
  assert.equal(post.quote, 'word '.repeat(53) + 'word…');
  assert.equal(post.character, entry.character);
});

test('handles long unbroken text and reserves space for wide characters', () => {
  const post = page.quoteForPost({ quote: '😀'.repeat(200), character: 'A' });
  assert.equal(post.quote, '😀'.repeat(137) + '…');
});
