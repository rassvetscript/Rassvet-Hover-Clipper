(() => {
  'use strict';

  // Skip standalone SVG/XML documents, where HTML elements cannot be shown.
  if (!(document.documentElement instanceof HTMLElement)) return;

  const { DEFAULT_SETTINGS, collapseWhitespace, formatTarget, isCopyableUrl } = globalThis.HoverClipperCore;
  const TOAST_MS = 1000;
  const RIPPLE_MS = 500;

  // ---------------------------------------------------------------- settings

  const settings = { ...DEFAULT_SETTINGS };

  chrome.storage.local.get(DEFAULT_SETTINGS).then((stored) => Object.assign(settings, stored));

  // Keeps every open tab in sync, whichever tab or popup made the change.
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    for (const key of Object.keys(DEFAULT_SETTINGS)) {
      if (changes[key]) settings[key] = changes[key].newValue ?? DEFAULT_SETTINGS[key];
    }
  });

  chrome.runtime.onMessage.addListener((message) => {
    if (message?.type === 'showCleanUrlMode') showModeToast(message.enabled);
  });

  // Cached up front so toasts still work after the extension is updated.
  const messages = Object.fromEntries(
    ['cleanUrlMode', 'cleanUrlModeOn', 'cleanUrlModeOff', 'copyFailed'].map((key) => [key, chrome.i18n.getMessage(key) || key]),
  );

  // ---------------------------------------------------------- hovered target

  let hovered = null; // { element, isImage }
  let pointer = null; // { x, y }
  let lastCopy = null; // { element, markdown }; avoids repeats inside one link

  // A link always wins over an image inside it.
  function findTarget(path) {
    let image = null;
    for (const node of path) {
      if (!(node instanceof Element)) continue;
      if (node.matches('a[*|href], area[href]')) return { element: node, isImage: false };
      if (!image && node instanceof HTMLImageElement) image = node;
    }
    return image && { element: image, isImage: true };
  }

  function describe({ element, isImage }) {
    if (isImage) return { url: element.currentSrc || element.src, label: element.alt, isImage };

    let url = element.href;
    if (typeof url !== 'string') {
      // SVG links expose an SVGAnimatedString instead of a resolved URL.
      try {
        url = new URL(url.baseVal, document.baseURI).href;
      } catch {
        url = '';
      }
    }
    const label = [
      element.textContent,
      element.getAttribute('aria-label'),
      element.querySelector('img[alt]')?.alt,
      element.getAttribute('title'),
    ].find(collapseWhitespace);
    return { url, label, isImage };
  }

  // ----------------------------------------------------------------- copying

  let copyId = 0;

  async function copyHovered(markdown) {
    if (!hovered?.element.isConnected) return;
    if (hovered.isImage && !settings.copyImages) return;

    const target = describe(hovered);
    if (!isCopyableUrl(target.url, target.isImage)) return;

    lastCopy = { element: hovered.element, markdown };
    const text = formatTarget(target, { markdown, cleanUrlMode: settings.cleanUrlMode });
    const position = pointer;
    const id = ++copyId;
    const copied = await writeClipboard(text);
    if (id !== copyId) return; // a newer copy already took over

    if (copied) {
      if (position) showRipple(position);
      showToast([icon(), span(text, markdown ? 'markdown' : 'url')]);
    } else {
      showToast([span(messages.copyFailed, 'off')]);
    }
  }

  async function writeClipboard(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return legacyCopy(text); // e.g. plain HTTP pages have no clipboard API
    }
  }

  function legacyCopy(text) {
    const focused = document.activeElement;
    const selection = getSelection();
    const ranges = Array.from({ length: selection.rangeCount }, (_, i) => selection.getRangeAt(i));

    const field = document.createElement('textarea');
    field.value = text;
    field.style.cssText = 'position:fixed;opacity:0';
    ui().append(field);
    field.focus({ preventScroll: true });
    field.select();
    let copied = false;
    try {
      copied = document.execCommand('copy');
    } finally {
      field.remove();
      if (ranges.length) {
        selection.removeAllRanges();
        ranges.forEach((range) => selection.addRange(range));
      }
      focused?.focus?.({ preventScroll: true });
    }
    return copied;
  }

  // ------------------------------------------------------------------- input

  // While a text field has focus, Shift copies on release and only if nothing
  // else was pressed. Typing capitals or Korean double consonants never copies.
  let shiftTap = null; // { markdown }

  const TEXT_INPUTS = new Set(['text', 'search', 'url', 'email', 'tel', 'password', 'number', 'date', 'datetime-local', 'month', 'time', 'week']);

  function isEditing(event) {
    const element = event.composedPath()[0];
    return (
      element instanceof HTMLTextAreaElement ||
      (element instanceof HTMLInputElement && TEXT_INPUTS.has(element.type)) ||
      (element instanceof HTMLElement && element.isContentEditable)
    );
  }

  function onKeyDown(event) {
    // Page scripts must not be able to trigger clipboard writes.
    if (!event.isTrusted) return;

    const { key, code, altKey, shiftKey, repeat } = event;
    const otherModifier = event.ctrlKey || event.metaKey;

    if (key !== 'Shift' && key !== 'Alt') {
      shiftTap = null;
      if (code === 'KeyC' && altKey && shiftKey && !otherModifier && !repeat && !isEditing(event)) toggleCleanUrlMode();
      return;
    }
    if (repeat) return;
    if (otherModifier) {
      shiftTap = null;
      return;
    }
    if (isEditing(event)) {
      if (key === 'Shift') shiftTap = { markdown: altKey };
      else if (shiftTap) shiftTap.markdown = true;
      return;
    }
    if (key === 'Shift') copyHovered(altKey);
    else if (shiftKey) copyHovered(true); // Alt added after Shift
  }

  function onKeyUp(event) {
    if (!event.isTrusted || event.key !== 'Shift' || !shiftTap) return;
    const { markdown } = shiftTap;
    shiftTap = null;
    copyHovered(markdown);
  }

  function onMouseOver(event) {
    if (!event.isTrusted) return;
    // Scrolling and layout changes also fire mouseover; only real movement counts.
    const moved = !pointer || pointer.x !== event.clientX || pointer.y !== event.clientY;
    pointer = { x: event.clientX, y: event.clientY };
    hovered = findTarget(event.composedPath());
    if (!hovered) lastCopy = null;

    // Reading the modifier from the event means Shift can never get "stuck".
    if (!hovered || !moved || !event.shiftKey || event.ctrlKey || event.metaKey || event.buttons) return;
    if (lastCopy?.element === hovered.element && lastCopy.markdown === event.altKey) return;
    shiftTap = null;
    copyHovered(event.altKey);
  }

  function toggleCleanUrlMode() {
    settings.cleanUrlMode = !settings.cleanUrlMode;
    showModeToast(settings.cleanUrlMode);
    // Fails only in tabs left over from before an extension update.
    try {
      chrome.storage.local.set({ cleanUrlMode: settings.cleanUrlMode });
    } catch {}
  }

  const passive = { capture: true, passive: true };
  addEventListener('keydown', onKeyDown, passive);
  addEventListener('keyup', onKeyUp, passive);
  addEventListener('mouseover', onMouseOver, passive);
  addEventListener('mousemove', (event) => { pointer = { x: event.clientX, y: event.clientY }; }, passive);
  addEventListener('mousedown', () => { shiftTap = null; }, passive);
  addEventListener('blur', (event) => { if (event.target === window) shiftTap = null; }, passive);
  document.documentElement.addEventListener('mouseleave', () => { hovered = lastCopy = null; }, { passive: true });

  // ---------------------------------------------------------------- feedback
  // Everything lives in a closed shadow root, so page and extension styles
  // cannot affect each other.

  const CSS = `
    .toast {
      position: fixed; top: 10%; left: 50%; transform: translateX(-50%);
      display: flex; align-items: center; gap: 8px;
      box-sizing: border-box; max-width: 80vw; padding: 10px 20px;
      border: 1.25px solid rgba(223, 226, 230, .8); border-radius: 15px;
      background: rgba(255, 255, 255, .7); color: #000;
      box-shadow: 0 4px 12px rgba(0, 0, 0, .15);
      backdrop-filter: blur(8px);
      font: bold 14px/1.4 sans-serif; text-align: left; word-break: break-all;
      opacity: 0; transition: opacity 125ms;
    }
    .toast.visible { opacity: 1; }
    .toast svg { flex: none; width: 16px; height: 16px; fill: #646464; }
    .toast span { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 4; overflow: hidden; }
    .url, .on { color: rgb(0, 104, 0); }
    .markdown { color: rgb(0, 112, 112); }
    .off { color: rgb(182, 0, 0); }
    .ripple {
      position: fixed; width: 200px; height: 200px; margin: -100px 0 0 -100px;
      border-radius: 50%; background: rgba(200, 200, 200, .8);
    }
    @media (prefers-color-scheme: dark) {
      .toast {
        border-color: rgba(64, 67, 71, .8); background: rgba(28, 28, 30, .7); color: #fff;
        box-shadow: 0 4px 16px rgba(0, 0, 0, .5);
      }
      .toast svg { fill: #fff; }
      .url, .on { color: rgb(115, 255, 120); }
      .markdown { color: rgb(100, 220, 220); }
      .off { color: rgb(255, 132, 70); }
    }
  `;

  let host = null;
  let root = null;
  let toast = null;
  let toastTimer = 0;

  function ui() {
    if (!host) {
      host = document.createElement('div');
      for (const [name, value] of Object.entries({
        all: 'initial', position: 'fixed', top: '0', left: '0', width: '0', height: '0',
        'z-index': '2147483647', 'pointer-events': 'none',
      })) host.style.setProperty(name, value, 'important');
      root = host.attachShadow({ mode: 'closed' });
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(CSS);
      root.adoptedStyleSheets = [sheet];
      toast = document.createElement('div');
      toast.className = 'toast';
      toast.setAttribute('role', 'status');
      root.append(toast);
    }
    if (!host.isConnected) document.documentElement.append(host);
    return root;
  }

  function span(text, className = '') {
    const element = document.createElement('span');
    element.className = className;
    element.textContent = text; // never parsed as HTML
    return element;
  }

  function icon() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 29 29');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', 'M26.28,8.69c0-.09-.02-.18-.05-.26-.01-.03-.02-.06-.03-.09-.05-.1-.11-.2-.19-.28,0,0,0,0,0,0L18.39.43s0,0,0,0c-.08-.08-.18-.14-.29-.19-.03-.01-.06-.02-.09-.03-.09-.03-.18-.05-.28-.06-.02,0-.03-.01-.05-.01h-6.49c-1.58,0-2.87,1.29-2.87,2.87v2.99h-2.74c-1.58,0-2.87,1.29-2.87,2.87v17.13c0,1.58,1.29,2.87,2.87,2.87h12.23c1.58,0,2.87-1.29,2.87-2.87v-2.99h2.74c1.58,0,2.87-1.29,2.87-2.87v-11.39s-.01-.04-.01-.06ZM22.88,7.75h-4.05c-.08,0-.15-.07-.15-.15V3.55l4.2,4.2ZM17.27,14.66h-5.11c-.08,0-.15-.06-.15-.14v-5.11l5.25,5.25ZM18.68,26c0,.48-.39.87-.87.87H5.58c-.48,0-.87-.39-.87-.87V8.86c0-.48.39-.87.87-.87h4.44v6.52c0,1.18.96,2.14,2.15,2.14h6.52v9.34ZM24.29,20.14c0,.48-.39.87-.87.87h-2.74v-5.35s-.01-.04-.01-.06c0-.09-.02-.17-.05-.26-.01-.03-.02-.06-.03-.09-.05-.11-.11-.21-.2-.29L11.72,6.28c-.09-.09-.19-.15-.3-.2-.03-.01-.06-.02-.08-.03-.09-.03-.18-.05-.27-.05-.02,0-.04-.01-.05-.01h-.7v-2.99c0-.48.39-.87.87-.87h5.49v5.47c0,1.18.96,2.15,2.15,2.15h5.47v10.39Z');
    svg.append(path);
    return svg;
  }

  function showToast(children) {
    ui();
    toast.replaceChildren(...children);
    clearTimeout(toastTimer);
    toast.getBoundingClientRect(); // commit the hidden state so the fade-in runs
    toast.classList.add('visible');
    toastTimer = setTimeout(() => toast.classList.remove('visible'), TOAST_MS);
  }

  function showModeToast(enabled) {
    showToast([
      span(messages.cleanUrlMode),
      span(enabled ? messages.cleanUrlModeOn : messages.cleanUrlModeOff, enabled ? 'on' : 'off'),
    ]);
  }

  function showRipple({ x, y }) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ripple = document.createElement('div');
    ripple.className = 'ripple';
    ripple.style.left = `${x}px`;
    ripple.style.top = `${y}px`;
    ui().append(ripple);
    const animation = ripple.animate(
      [{ transform: 'scale(.05)', opacity: 1 }, { transform: 'scale(1)', opacity: 0 }],
      { duration: RIPPLE_MS, easing: 'ease', fill: 'forwards' },
    );
    animation.onfinish = animation.oncancel = () => ripple.remove();
  }
})();
