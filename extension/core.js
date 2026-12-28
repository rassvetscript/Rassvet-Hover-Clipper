// Pure helpers shared by the content script and the unit tests.
globalThis.HoverClipperCore = (() => {
  'use strict';

  const DEFAULT_SETTINGS = Object.freeze({ cleanUrlMode: true, copyImages: true });

  // Clean URL mode intentionally drops everything from the first "?", so that
  // the same page always produces the same URL for download tools.
  function stripQuery(url) {
    const index = url.indexOf('?');
    return index === -1 ? url : url.slice(0, index);
  }

  function collapseWhitespace(text) {
    return (text ?? '').replace(/\s+/g, ' ').trim();
  }

  function toMarkdown({ url, label, isImage }) {
    const text = (collapseWhitespace(label) || (isImage ? '' : url)).replace(/[\\[\]]/g, '\\$&');
    const target = url.replace(/[()\s]/g, (c) => ({ '(': '%28', ')': '%29' })[c] ?? '%20');
    return `${isImage ? '!' : ''}[${text}](${target})`;
  }

  // target: { url, label, isImage }
  function formatTarget(target, { markdown, cleanUrlMode }) {
    const url = cleanUrlMode && !target.isImage ? stripQuery(target.url) : target.url;
    return markdown ? toMarkdown({ ...target, url }) : url;
  }

  // Only URLs that mean something outside the current page are worth copying.
  function isCopyableUrl(url, isImage = false) {
    return isImage ? /^(https?|file):/i.test(url) : Boolean(url) && !/^\s*javascript:/i.test(url);
  }

  return { DEFAULT_SETTINGS, stripQuery, collapseWhitespace, toMarkdown, formatTarget, isCopyableUrl };
})();
