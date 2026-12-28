'use strict';

const { DEFAULT_SETTINGS } = globalThis.HoverClipperCore;

// Text
document.documentElement.lang = chrome.i18n.getUILanguage();
for (const element of document.querySelectorAll('[data-i18n]')) {
  element.textContent = chrome.i18n.getMessage(element.dataset.i18n);
}
for (const element of document.querySelectorAll('[data-i18n-label]')) {
  element.setAttribute('aria-label', chrome.i18n.getMessage(element.dataset.i18nLabel));
}
document.getElementById('version').textContent = chrome.runtime.getManifest().version;

// Show the assigned shortcut, or explain how to set one
chrome.commands.getAll().then((commands) => {
  const shortcut = commands.find(({ name }) => name === 'togglecleanurl')?.shortcut;
  const label = document.getElementById('shortcut');
  label.textContent = shortcut;
  label.hidden = !shortcut;
  document.getElementById('shortcut-hint').hidden = Boolean(shortcut);
});

// Settings
const toggles = document.querySelectorAll('[data-setting]');

chrome.storage.local.get(DEFAULT_SETTINGS).then((settings) => {
  for (const toggle of toggles) toggle.checked = settings[toggle.dataset.setting];
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  for (const toggle of toggles) {
    const change = changes[toggle.dataset.setting];
    if (change) toggle.checked = change.newValue ?? DEFAULT_SETTINGS[toggle.dataset.setting];
  }
});

for (const toggle of toggles) {
  toggle.addEventListener('change', async () => {
    const { setting } = toggle.dataset;
    const enabled = toggle.checked;
    await chrome.storage.local.set({ [setting]: enabled });
    if (setting !== 'cleanUrlMode') return;
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    // Browser pages such as chrome:// have no content script to answer.
    if (tab) chrome.tabs.sendMessage(tab.id, { type: 'showCleanUrlMode', enabled }).catch(() => {});
  });
}

// Links
for (const button of document.querySelectorAll('[data-url]')) {
  button.addEventListener('click', () => chrome.tabs.create({ url: button.dataset.url }));
}

// About page
const mainPage = document.getElementById('main-page');
const aboutPage = document.getElementById('about-page');
const openButton = document.getElementById('open-about');
const closeButton = document.getElementById('close-about');

function showAbout(show) {
  document.getElementById('app').classList.toggle('about-open', show);
  mainPage.inert = show;
  aboutPage.inert = !show;
  (show ? closeButton : openButton).focus({ preventScroll: true });
}

openButton.addEventListener('click', () => showAbout(true));
closeButton.addEventListener('click', () => showAbout(false));

// Mouse "back" button
document.addEventListener('mousedown', (event) => {
  if (event.button !== 3 || aboutPage.inert) return;
  event.preventDefault();
  showAbout(false);
});

document.addEventListener('contextmenu', (event) => event.preventDefault());
