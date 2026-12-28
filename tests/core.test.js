const test = require('node:test');
const assert = require('node:assert/strict');
require('../extension/core.js');

const { stripQuery, toMarkdown, formatTarget, isCopyableUrl } = globalThis.HoverClipperCore;

test('Clean URL mode removes everything from the first "?" by design', () => {
  assert.equal(stripQuery('https://e.com/post/1?from=feed&x=2'), 'https://e.com/post/1');
  assert.equal(stripQuery('https://www.youtube.com/watch?v=abc'), 'https://www.youtube.com/watch');
  assert.equal(stripQuery('https://e.com/p?id=1#section'), 'https://e.com/p');
  assert.equal(stripQuery('https://e.com/p#section'), 'https://e.com/p#section');
});

test('Clean URL mode applies to links but not to images', () => {
  const url = 'https://e.com/a?format=jpg';
  assert.equal(formatTarget({ url }, { cleanUrlMode: true }), 'https://e.com/a');
  assert.equal(formatTarget({ url }, { cleanUrlMode: false }), url);
  assert.equal(formatTarget({ url, isImage: true }, { cleanUrlMode: true }), url);
});

test('Markdown is escaped and never empty for links', () => {
  assert.equal(toMarkdown({ url: 'https://e.com/', label: '  a\n [b] \\ ' }), '[a \\[b\\] \\\\](https://e.com/)');
  assert.equal(toMarkdown({ url: 'https://e.com/x_(y)', label: 'x' }), '[x](https://e.com/x_%28y%29)');
  assert.equal(toMarkdown({ url: 'https://e.com/', label: '' }), '[https://e.com/](https://e.com/)');
  assert.equal(toMarkdown({ url: 'https://e.com/i.png', label: 'cat', isImage: true }), '![cat](https://e.com/i.png)');
});

test('Meaningless URLs are ignored', () => {
  assert.equal(isCopyableUrl(''), false);
  assert.equal(isCopyableUrl('javascript:void(0)'), false);
  assert.equal(isCopyableUrl('mailto:a@e.com'), true);
  assert.equal(isCopyableUrl('data:image/png;base64,AA', true), false);
  assert.equal(isCopyableUrl('https://e.com/i.png', true), true);
});
