// End-to-end test: installs the real extension in a headless Chromium browser
// (Comet first, then Chrome or Edge), using a temporary profile,
// and drives it with trusted input. No dependencies.
//
//   node tests/browser.js [path-to-browser] [--screenshots <folder>]
//
// Clipboard writes are intercepted, so your own clipboard is left alone.
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');

const args = process.argv.slice(2);
const shotIndex = args.indexOf('--screenshots');
const shotDir = shotIndex >= 0 ? path.resolve(args.splice(shotIndex, 2)[1]) : null;
const browserPath = args[0] ?? [
  'C:/Program Files/Perplexity/Comet/Application/comet.exe',
  process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Perplexity/Comet/Application/comet.exe'),
  '/Applications/Comet.app/Contents/MacOS/Comet',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean).find(fs.existsSync);

const PIXEL = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const PAGE = `<!doctype html><meta charset="utf-8"><style>
  body { margin: 0 } body > :not(script) { position: absolute; left: 20px; width: 200px; height: 20px; display: block }
  :root { --text-primary: red }
</style>
<a id="link" style="top:20px" href="https://e.com/post/1?from=feed">post <b id="inner">bold</b></a>
<a id="nohref" style="top:60px">button</a>
<a id="html" style="top:100px" href="https://e.com/h">x &lt;b id="injected"&gt;bold&lt;/b&gt;</a>
<svg style="top:140px"><a href="/svg"><rect id="svg" width="200" height="20"/></a></svg>
<img id="image" style="top:180px" alt="cat" src="/i.gif?format=gif">
<a style="top:220px" href="https://e.com/album"><img id="linked" width="200" height="20" src="/i.gif"></a>
<img id="data" style="top:260px" src="${PIXEL}">
<input id="input" style="top:300px">
<div id="shadow" style="top:340px"></div>
<a id="js" style="top:380px" href="javascript:void(0)">js</a>
<div id="site-toast" class="toast-notification" style="top:420px">site toast</div>
<div id="empty" style="top:460px">empty</div>
<script>
  shadow.attachShadow({ mode: 'open' }).innerHTML = '<a href="https://e.com/shadow" style="display:block;height:20px">s</a>';
</script>`;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function until(check, label) {
  for (let i = 0; i < 100; i++) {
    const value = await check();
    if (value) return value;
    await sleep(50);
  }
  throw new Error(`Timed out: ${label}`);
}

function connect(child) {
  const [, , , input, output] = child.stdio;
  const pending = new Map();
  const listeners = [];
  let id = 0;
  let buffer = '';
  output.setEncoding('utf8').on('data', (chunk) => {
    buffer += chunk;
    let end;
    while ((end = buffer.indexOf('\0')) >= 0) {
      const message = JSON.parse(buffer.slice(0, end));
      buffer = buffer.slice(end + 1);
      if (message.id) {
        const { resolve, reject, method } = pending.get(message.id);
        pending.delete(message.id);
        message.error ? reject(new Error(`${method}: ${message.error.message}`)) : resolve(message.result);
      } else listeners.forEach((listener) => listener(message));
    }
  });
  return {
    on: (listener) => listeners.push(listener),
    send: (method, params = {}, sessionId) =>
      new Promise((resolve, reject) => {
        pending.set(++id, { resolve, reject, method });
        input.write(JSON.stringify({ id, method, params, sessionId }) + '\0');
        setTimeout(() => reject(new Error(`${method} timed out`)), 15000).unref();
      }),
  };
}

async function main() {
  assert.ok(browserPath, 'No Chromium browser found; pass its path as an argument.');
  const gif = Buffer.from(PIXEL.split(',')[1], 'base64');
  const server = http.createServer((request, response) => {
    if (request.url.startsWith('/i.gif')) return response.setHeader('content-type', 'image/gif').end(gif);
    response.setHeader('content-type', 'text/html; charset=utf-8');
    // A sandboxed page throws on localStorage, which used to stop the extension.
    if (request.url === '/sandbox') response.setHeader('content-security-policy', 'sandbox allow-scripts');
    response.end(PAGE);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;

  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'hover-clipper-'));
  const browser = spawn(browserPath, [
    '--headless=new', '--remote-debugging-pipe', '--enable-unsafe-extension-debugging',
    '--no-first-run', '--no-default-browser-check', '--disable-gpu', `--user-data-dir=${profile}`, 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  const cdp = connect(browser);

  const contexts = new Map(); // sessionId -> content script context id
  cdp.on(({ method, params, sessionId }) => {
    if (method === 'Runtime.executionContextCreated' && params.context.auxData?.type === 'isolated' && params.context.origin.startsWith('chrome-extension://')) {
      contexts.set(sessionId, params.context.id);
    }
  });

  try {
    const { id: extensionId } = await cdp.send('Extensions.loadUnpacked', { path: path.resolve(__dirname, '../extension') });

    const evaluate = async (sessionId, expression, contextId) => {
      const { result, exceptionDetails } = await cdp.send('Runtime.evaluate', { expression, contextId, awaitPromise: true, returnByValue: true }, sessionId);
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
      return result.value;
    };

    const attach = async (targetId) => (await cdp.send('Target.attachToTarget', { targetId, flatten: true })).sessionId;

    async function openPage(url) {
      const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
      await cdp.send('Target.activateTarget', { targetId });
      const session = await attach(targetId);
      await cdp.send('Runtime.enable', {}, session);
      await cdp.send('Page.enable', {}, session);
      await cdp.send('Page.navigate', { url }, session);
      await until(() => evaluate(session, `location.href === ${JSON.stringify(url)} && document.readyState === 'complete'`), url);
      return { session, targetId };
    }

    async function openSite(url = `${base}/`) {
      const page = await openPage(url);
      const context = await until(() => contexts.get(page.session), 'content script');
      const inScript = (expression) => evaluate(page.session, expression, context);
      // Same world as content.js: record writes, and expose the closed shadow root.
      await inScript(`
        globalThis.writes = []; globalThis.failing = false;
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (text) => { if (failing) throw new Error('denied'); writes.push(text); } } });
        document.execCommand = () => false;
        const attach = Element.prototype.attachShadow;
        Element.prototype.attachShadow = function (options) { return (globalThis.uiRoot = attach.call(this, options)); };
      `);
      const mouse = (type, x, y, modifiers = 0) => cdp.send('Input.dispatchMouseEvent', { type, x, y, modifiers }, page.session);
      const key = (type, name, code, modifiers = 0, extra = {}) =>
        cdp.send('Input.dispatchKeyEvent', { type, key: name, code, modifiers, windowsVirtualKeyCode: { Shift: 16, Alt: 18 }[name] ?? name.toUpperCase().charCodeAt(0), ...extra }, page.session);
      const ALT = 1, SHIFT = 8;
      return {
        ...page, inScript, mouse, key, ALT, SHIFT,
        evaluate: (expression) => evaluate(page.session, expression),
        async hover(id, modifiers = 0) {
          const [x, y] = await evaluate(page.session, `(() => { const r = document.getElementById('${id}').getBoundingClientRect(); return [r.left + 5, r.top + 8]; })()`);
          await mouse('mouseMoved', x + 1, y, modifiers);
          await mouse('mouseMoved', x, y, modifiers);
        },
        async tapShift(modifiers = 0) {
          await key('rawKeyDown', 'Shift', 'ShiftLeft', SHIFT | modifiers);
          await key('keyUp', 'Shift', 'ShiftLeft', modifiers);
        },
        async takeWrites() {
          await sleep(60);
          return inScript('writes.splice(0)');
        },
        toast: () => inScript('globalThis.uiRoot?.querySelector(".toast.visible")?.textContent ?? null'),
      };
    }

    const results = [];
    const check = async (name, run) => {
      try {
        await run();
        results.push(true);
        console.log(`ok    ${name}`);
      } catch (error) {
        results.push(false);
        console.log(`FAIL  ${name}\n      ${error.message.split('\n').join('\n      ')}`);
      }
    };

    const site = await openSite();
    const { hover, tapShift, takeWrites, key, mouse, ALT, SHIFT } = site;

    // Runs first, while the service worker is certain to be awake.
    const second = await openSite();

    await check('First toggle on a fresh install turns the mode off, in every tab', async () => {
      const { targetInfos } = await cdp.send('Target.getTargets');
      const worker = await attach(targetInfos.find(({ type, url }) => type === 'service_worker' && url.includes(extensionId)).targetId);
      await evaluate(worker, 'toggleCleanUrlMode()');
      assert.equal(await evaluate(worker, 'chrome.storage.local.get().then((s) => s.cleanUrlMode)'), false);
      for (const page of [second, site]) {
        await cdp.send('Target.activateTarget', { targetId: page.targetId });
        await page.hover('empty');
        await page.hover('link');
        await page.tapShift();
        assert.deepEqual(await page.takeWrites(), ['https://e.com/post/1?from=feed']);
      }
      await site.inScript('chrome.storage.local.clear()');
      await sleep(100);
    });

    await check('Shift copies the hovered link without its query', async () => {
      await hover('link');
      await tapShift();
      assert.deepEqual(await takeWrites(), ['https://e.com/post/1']);
      assert.equal(await until(site.toast, 'toast'), 'https://e.com/post/1');
      if (shotDir) await screenshot(site.session, 'toast');
    });

    await check('Holding Shift does not copy repeatedly', async () => {
      await key('rawKeyDown', 'Shift', 'ShiftLeft', SHIFT);
      for (let i = 0; i < 5; i++) await key('rawKeyDown', 'Shift', 'ShiftLeft', SHIFT, { autoRepeat: true });
      await hover('inner', SHIFT); // still the same link
      await key('keyUp', 'Shift', 'ShiftLeft');
      assert.equal((await takeWrites()).length, 1);
    });

    await check('Moving across links with Shift held copies nothing more', async () => {
      await hover('link');
      await key('rawKeyDown', 'Shift', 'ShiftLeft', SHIFT);
      for (const id of ['html', 'empty', 'linked', 'image', 'link']) await hover(id, SHIFT);
      await key('keyUp', 'Shift', 'ShiftLeft');
      assert.deepEqual(await takeWrites(), ['https://e.com/post/1']);
      await hover('empty');
      await key('rawKeyDown', 'Shift', 'ShiftLeft', SHIFT);
      await hover('link', SHIFT);
      await key('keyUp', 'Shift', 'ShiftLeft');
      assert.deepEqual(await takeWrites(), []);
    });

    await check('Shift released in another window does not get stuck', async () => {
      await hover('empty');
      await key('rawKeyDown', 'Shift', 'ShiftLeft', SHIFT); // keyup never arrives
      await hover('link');
      assert.deepEqual(await takeWrites(), []);
      await key('keyUp', 'Shift', 'ShiftLeft');
    });

    await check('Alt then Shift, and Shift then Alt, both give Markdown', async () => {
      await hover('link');
      await key('rawKeyDown', 'Alt', 'AltLeft', ALT);
      await tapShift(ALT);
      await key('keyUp', 'Alt', 'AltLeft');
      assert.deepEqual(await takeWrites(), ['[post bold](https://e.com/post/1)']);
      await key('rawKeyDown', 'Shift', 'ShiftLeft', SHIFT);
      await key('rawKeyDown', 'Alt', 'AltLeft', SHIFT | ALT);
      await key('keyUp', 'Alt', 'AltLeft', SHIFT);
      await key('keyUp', 'Shift', 'ShiftLeft');
      assert.equal((await takeWrites()).at(-1), '[post bold](https://e.com/post/1)');
    });

    await check('Link text is never parsed as HTML', async () => {
      await hover('html');
      await key('rawKeyDown', 'Alt', 'AltLeft', ALT);
      await tapShift(ALT);
      await key('keyUp', 'Alt', 'AltLeft');
      assert.deepEqual(await takeWrites(), ['[x <b id="injected">bold</b>](https://e.com/h)']);
      assert.equal(await site.evaluate('!!document.getElementById("injected")'), false);
      assert.equal(await site.inScript('!!uiRoot.getElementById("injected")'), false);
    });

    await check('Typing in a field never copies, but a lone Shift tap does', async () => {
      await hover('link');
      await site.evaluate('document.getElementById("input").focus()');
      await key('rawKeyDown', 'Shift', 'ShiftLeft', SHIFT);
      await key('keyDown', 'R', 'KeyR', SHIFT, { text: 'R' });
      await key('keyUp', 'R', 'KeyR', SHIFT);
      await key('keyUp', 'Shift', 'ShiftLeft');
      assert.deepEqual(await takeWrites(), []);
      assert.equal(await site.evaluate('document.getElementById("input").value'), 'R');
      await tapShift();
      assert.deepEqual(await takeWrites(), ['https://e.com/post/1']);
      await site.evaluate('document.activeElement.blur()');
    });

    await check('Links without a usable URL leave the clipboard alone', async () => {
      for (const id of ['nohref', 'js', 'data', 'empty']) {
        await hover(id);
        await tapShift();
      }
      assert.deepEqual(await takeWrites(), []);
    });

    await check('SVG links and links in web components work', async () => {
      await hover('svg');
      await tapShift();
      await hover('shadow');
      await tapShift();
      assert.deepEqual(await takeWrites(), [`${base}/svg`, 'https://e.com/shadow']);
    });

    await check('Images keep their parameters, and links win over images', async () => {
      await hover('image');
      await tapShift();
      await hover('linked');
      await tapShift();
      assert.deepEqual(await takeWrites(), [`${base}/i.gif?format=gif`, 'https://e.com/album']);
    });

    await check('Image copying can be turned off', async () => {
      await site.inScript('chrome.storage.local.set({ copyImages: false })');
      await sleep(100);
      await hover('image');
      await tapShift();
      assert.deepEqual(await takeWrites(), []);
      await site.inScript('chrome.storage.local.set({ copyImages: true })');
      await sleep(100);
    });

    await check('A failed copy is reported as a failure', async () => {
      const expected = await site.inScript('chrome.i18n.getMessage("copyFailed")');
      await site.inScript('failing = true');
      await hover('link');
      await tapShift();
      await until(async () => (await site.toast()) === expected, 'failure toast');
      await site.inScript('failing = false');
    });

    await check('Page scripts cannot trigger a copy', async () => {
      await hover('link');
      await site.evaluate('document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Shift", bubbles: true }))');
      assert.deepEqual(await takeWrites(), []);
    });

    await check('Site styles are untouched', async () => {
      assert.deepEqual(
        await site.evaluate('(({ opacity, position }) => [opacity, position])(getComputedStyle(document.getElementById("site-toast")))'),
        ['1', 'absolute'],
      );
    });

    await check('Alt+Shift+C toggles the mode and says so', async () => {
      await site.hover('empty');
      await site.key('rawKeyDown', 'C', 'KeyC', ALT | SHIFT);
      const off = await site.inScript('chrome.i18n.getMessage("cleanUrlMode") + chrome.i18n.getMessage("cleanUrlModeOff")');
      await until(async () => (await site.toast()) === off, 'mode toast');
      assert.equal(await site.inScript('chrome.storage.local.get().then((s) => s.cleanUrlMode)'), false);
      await site.inScript('chrome.storage.local.clear()');
    });

    await check('Pages that block storage access still work', async () => {
      const sandboxed = await openSite(`${base}/sandbox`);
      await sandboxed.hover('link');
      await sandboxed.tapShift();
      assert.deepEqual(await sandboxed.takeWrites(), ['https://e.com/post/1']);
    });

    async function screenshot(session, name) {
      fs.mkdirSync(shotDir, { recursive: true });
      const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' }, session);
      fs.writeFileSync(path.join(shotDir, `${name}.png`), data, 'base64');
    }

    // A popup opened in a tab does not size itself, so use the real popup window.
    async function openPopup() {
      const helper = await openPage(`chrome-extension://${extensionId}/popup.html`);
      await cdp.send('Runtime.evaluate', {
        expression: `chrome.windows.create({ url: 'about:blank', focused: true, width: 1000, height: 800 })
          .then(async (w) => { await new Promise((r) => setTimeout(r, 1000)); await chrome.action.openPopup({ windowId: w.id }); })`,
        awaitPromise: true, userGesture: true,
      }, helper.session);
      const target = await until(async () => (await cdp.send('Target.getTargets')).targetInfos
        .find(({ url, targetId }) => url.endsWith(`${extensionId}/popup.html`) && targetId !== helper.targetId), 'popup window');
      const session = await attach(target.targetId);
      await until(() => evaluate(session, 'document.readyState === "complete"'), 'popup');
      return session;
    }

    await check('Popup shows, saves and navigates at a constant size', async () => {
      const session = await openPopup();
      const popup = (expression) => evaluate(session, expression);
      const states = () => popup('[...document.querySelectorAll("[data-setting]")].map((t) => t.checked)');
      await until(async () => (await states()).every(Boolean), 'loaded settings');
      assert.equal(await popup('[...document.querySelectorAll("[data-i18n]")].every((e) => e.textContent)'), true);
      assert.equal(await popup('performance.getEntriesByType("resource").every((r) => r.name.startsWith("chrome-extension:"))'), true);

      await popup('document.querySelector("[data-setting=cleanUrlMode]").click()');
      await until(async () => (await popup('chrome.storage.local.get().then((s) => s.cleanUrlMode)')) === false, 'saved setting');
      await popup('document.querySelector("[data-setting=cleanUrlMode]").click()');

      const sizes = new Set();
      const watchSize = async () => {
        for (let i = 0; i < 12; i++) {
          sizes.add(await popup('`${innerWidth}x${innerHeight} content ${document.documentElement.scrollWidth}x${document.documentElement.scrollHeight}`'));
          await sleep(50);
        }
      };
      for (const scheme of ['light', 'dark']) {
        await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] }, session);
        await watchSize();
        if (shotDir) await screenshot(session, `popup-${scheme}`);
        await popup('document.getElementById("open-about").click()');
        await watchSize();
        assert.deepEqual(await popup('[document.getElementById("main-page").inert, document.getElementById("about-page").inert]'), [true, false]);
        assert.equal(await popup('[...document.images].every((i) => i.complete && i.naturalWidth)'), true);
        if (shotDir) await screenshot(session, `about-${scheme}`);
        await popup('document.getElementById("close-about").click()');
        await watchSize();
        assert.equal(await popup('document.getElementById("about-page").inert'), true);
      }
      assert.deepEqual([...sizes], ['320x460 content 320x460']);
    });

    console.log(`\n${results.filter(Boolean).length}/${results.length} passed (${(await cdp.send('Browser.getVersion')).product})`);
    process.exitCode = results.every(Boolean) ? 0 : 1;
  } finally {
    await Promise.race([cdp.send('Browser.close').catch(() => {}), sleep(3000)]);
    browser.kill();
    server.close();
    await sleep(500);
    try {
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
    } catch (error) {
      console.warn(`Could not delete the temporary profile ${profile}: ${error.code}`);
    }
  }
}

main().then(() => process.exit(), (error) => {
  console.error(error);
  process.exit(1);
});
