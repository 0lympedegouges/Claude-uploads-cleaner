// uploads-cleaner extension: a click on the toolbar button opens claude.ai in a separate window
// and shows the uploads-cleaner panel there. That window does the work: push it to a corner
// and keep using your main window. Chrome puts hidden tabs to sleep, but a window that stays
// visible (even partly covered) keeps loading, so reading carries on.
// Nothing runs anywhere else than claude.ai, and nothing runs until you click.
const CLAUDE = /^https:\/\/([a-z0-9-]+\.)?claude\.ai\//i;
const SIZE = { width: 1040, height: 760 };

async function inject(tabId) {
  // world MAIN: the panel works on the page exactly like the bookmarklet does.
  await chrome.scripting.executeScript({ target: { tabId }, world: 'MAIN', files: ['uploads-cleaner.js'] });
}

// The work window is the popup window showing claude.ai (only this extension opens one).
async function findWorkWindow() {
  const wins = await chrome.windows.getAll({ populate: true, windowTypes: ['popup'] });
  return wins.find((w) => w.tabs && w.tabs.length === 1 && CLAUDE.test(w.tabs[0].url || w.tabs[0].pendingUrl || ''));
}

function waitLoaded(tabId) {
  return new Promise((resolve) => {
    const done = () => { chrome.tabs.onUpdated.removeListener(on); clearTimeout(t); resolve(); };
    const on = (id, info) => { if (id === tabId && info.status === 'complete') done(); };
    const t = setTimeout(done, 30000);
    chrome.tabs.onUpdated.addListener(on);
    chrome.tabs.get(tabId).then((tab) => { if (tab.status === 'complete') done(); }).catch(done);
  });
}

chrome.action.onClicked.addListener(async (tab) => {
  const existing = await findWorkWindow();
  if (existing) {
    await chrome.windows.update(existing.id, { focused: true, state: 'normal' });
    await inject(existing.tabs[0].id);
    return;
  }
  // Bottom-right corner of the current window's screen area.
  let left, top;
  try {
    const cur = tab && tab.windowId != null ? await chrome.windows.get(tab.windowId) : null;
    if (cur) {
      left = Math.max(0, cur.left + cur.width - SIZE.width - 20);
      top = Math.max(0, cur.top + cur.height - SIZE.height - 20);
    }
  } catch { /* default position */ }
  const win = await chrome.windows.create({ url: 'https://claude.ai/', type: 'popup', ...SIZE, left, top, focused: true });
  const tabId = win.tabs[0].id;
  await waitLoaded(tabId);
  // claude.ai is a single-page app: give it a moment to draw before the panel looks at it.
  await new Promise((r) => setTimeout(r, 1500));
  try { await inject(tabId); } catch (e) { console.warn('uploads-cleaner: could not open the panel', e); }
});
