// uploads-cleaner extension: a click on the toolbar button opens the uploads-cleaner panel
// in the claude.ai tab. Nothing runs anywhere else, and nothing runs until you click.
const CLAUDE = /^https:\/\/([a-z0-9-]+\.)?claude\.ai\//i;

chrome.action.onClicked.addListener(async (tab) => {
  if (!tab || !tab.id) return;
  if (!CLAUDE.test(tab.url || '')) {
    await chrome.tabs.create({ url: 'https://claude.ai/' });
    return;
  }
  // world MAIN: the panel works on the page exactly like the bookmarklet does.
  await chrome.scripting.executeScript({ target: { tabId: tab.id }, world: 'MAIN', files: ['uploads-cleaner.js'] });
});
