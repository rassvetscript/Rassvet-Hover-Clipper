const TOGGLE_COMMAND = 'togglecleanurl';

// Point new users to the shortcut settings only if the browser did not assign Alt+C.
chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  if (reason !== 'install') return;
  const commands = await chrome.commands.getAll();
  if (commands.find(({ name }) => name === TOGGLE_COMMAND)?.shortcut) return;

  chrome.notifications.create({
    type: 'basic',
    iconUrl: 'icons/icon128.png',
    title: chrome.i18n.getMessage('notificationTitle'),
    message: chrome.i18n.getMessage('notificationMessage'),
  });
  chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
});

async function toggleCleanUrlMode() {
  const { cleanUrlMode } = await chrome.storage.local.get({ cleanUrlMode: true });
  const enabled = !cleanUrlMode;
  await chrome.storage.local.set({ cleanUrlMode: enabled });

  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  // Browser pages such as chrome:// have no content script to answer.
  if (tab) await chrome.tabs.sendMessage(tab.id, { type: 'showCleanUrlMode', enabled }).catch(() => {});
}

// Run toggles one at a time so quick repeated presses are not lost.
let pending = Promise.resolve();
chrome.commands.onCommand.addListener((command) => {
  if (command === TOGGLE_COMMAND) pending = pending.then(toggleCleanUrlMode).catch(console.error);
});
