// The ruler is only added to a tab after the user turns it on there.
const keyOf = (tabId) => "tab" + tabId;
const isOn = async (tabId) => !!(await chrome.storage.session.get(keyOf(tabId)))[keyOf(tabId)];

async function inject(tabId) {
  await chrome.scripting.executeScript({ target: { tabId }, files: ["ruler.js"], injectImmediately: true });
}

async function showBadge(tabId) {
  await chrome.action.setBadgeBackgroundColor({ tabId, color: "#f59e0b" });
  await chrome.action.setBadgeText({ tabId, text: "on" });
}

async function turnOff(tabId) {
  await chrome.storage.session.remove(keyOf(tabId));
  chrome.action.setBadgeText({ tabId, text: "" }).catch(() => {});
  chrome.tabs.sendMessage(tabId, "off").catch(() => {});
}

async function turnOn(tabId) {
  try {
    await inject(tabId);
    await chrome.storage.session.set({ [keyOf(tabId)]: true });
    await showBadge(tabId);
  } catch (e) {
    // Chrome's own pages and the Web Store don't allow extensions.
    console.warn(e);
    chrome.action.setBadgeText({ tabId, text: "n/a" }).catch(() => {});
    chrome.action.setTitle({ tabId, title: "Chrome doesn't allow the ruler on this page" }).catch(() => {});
  }
}

chrome.action.onClicked.addListener(async (tab) => ((await isOn(tab.id)) ? turnOff(tab.id) : turnOn(tab.id)));

chrome.commands.onCommand.addListener((command, tab) => {
  if (tab?.id) chrome.tabs.sendMessage(tab.id, command).catch(() => {});
});

chrome.runtime.onMessage.addListener((message, { tab }, reply) => {
  if (!tab) return;
  if (message === "close") turnOff(tab.id);
  if (message === "shortcuts") {
    // The user can change these in Chrome, so the help pop-up asks for the real ones.
    chrome.commands.getAll().then((all) => reply(Object.fromEntries(all.map((c) => [c.name, c.shortcut]))));
    return true; // the reply comes later
  }
});

// Keep the ruler when the tab moves to another page of the same site. On a different site
// Chrome withdraws access until the icon is clicked again, so the ruler just turns off.
chrome.tabs.onUpdated.addListener(async (tabId, info) => {
  if (info.status !== "complete" || !(await isOn(tabId))) return;
  try { await inject(tabId); await showBadge(tabId); } catch { turnOff(tabId); }
});
chrome.tabs.onRemoved.addListener((tabId) => chrome.storage.session.remove(keyOf(tabId)));
