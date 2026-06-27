// Default extension settings
const DEFAULT_SETTINGS = {
  enabled: true,          // Global toggle
  mode: 'auto',           // 'auto' (detect native dark mode), 'enabled' (force dark mode everywhere), 'disabled' (off)
  brightness: 100,        // 50% to 150%
  contrast: 100,          // 50% to 150%
  sepia: 0,               // 0% to 100%
  excludedSites: [],      // List of hostnames where dark mode is disabled
  clickBehavior: 'popup'  // 'popup' (left click opens quick controls), 'toggle' (left click toggles dark/light)
};

// Initialize settings on install and create context menu
chrome.runtime.onInstalled.addListener(async () => {
  const existing = await chrome.storage.local.get(null);
  
  // Set defaults for any missing keys
  const toSet = {};
  for (const key in DEFAULT_SETTINGS) {
    if (existing[key] === undefined) {
      toSet[key] = DEFAULT_SETTINGS[key];
    }
  }
  
  if (Object.keys(toSet).length > 0) {
    await chrome.storage.local.set(toSet);
  }

  // Set initial status
  const isEnabled = existing.enabled !== undefined ? existing.enabled : DEFAULT_SETTINGS.enabled;
  const clickBehavior = existing.clickBehavior !== undefined ? existing.clickBehavior : DEFAULT_SETTINGS.clickBehavior;
  
  await updateBadge(isEnabled);
  await updateClickBehavior(clickBehavior);

  // Create context menu for detailed settings
  chrome.contextMenus.create({
    id: 'openSettings',
    title: 'Open Settings',
    contexts: ['action']
  });
});

// Run initialization on service worker startup
(async () => {
  const settings = await chrome.storage.local.get(['enabled', 'clickBehavior']);
  const enabled = settings.enabled !== undefined ? settings.enabled : DEFAULT_SETTINGS.enabled;
  const clickBehavior = settings.clickBehavior !== undefined ? settings.clickBehavior : DEFAULT_SETTINGS.clickBehavior;
  
  await updateBadge(enabled);
  await updateClickBehavior(clickBehavior);
})();

// Update badge display state
async function updateBadge(enabled) {
  try {
    if (enabled) {
      await chrome.action.setBadgeText({ text: 'ON' });
      await chrome.action.setBadgeBackgroundColor({ color: '#6366f1' }); // Indigo
    } else {
      await chrome.action.setBadgeText({ text: 'OFF' });
      await chrome.action.setBadgeBackgroundColor({ color: '#ef4444' }); // Red
    }
  } catch (err) {
    console.error('Error updating badge:', err);
  }
}

// Update click behavior dynamically
async function updateClickBehavior(clickBehavior) {
  try {
    if (clickBehavior === 'toggle') {
      await chrome.action.setPopup({ popup: '' }); // Disables popup, fires onClicked
    } else {
      await chrome.action.setPopup({ popup: 'popup.html' }); // Opens popup.html
    }
  } catch (err) {
    console.error('Error updating click behavior:', err);
  }
}

// Broadcast settings to all open tabs
async function broadcastSettings(settings) {
  const tabs = await chrome.tabs.query({});
  for (const tab of tabs) {
    if (tab.id && tab.url && tab.url.startsWith('http')) {
      try {
        await chrome.tabs.sendMessage(tab.id, {
          action: 'updateSettings',
          settings: settings
        });
      } catch (err) {
        // Safe to ignore for pages without content scripts
      }
    }
  }
}

// Listen for action toolbar icon click (only fires if popup is '')
chrome.action.onClicked.addListener(async () => {
  const settings = await chrome.storage.local.get(null);
  const newEnabled = !settings.enabled;
  
  await chrome.storage.local.set({ enabled: newEnabled });
});

// Watch storage changes to sync badge, click behavior, and active tabs in real-time
chrome.storage.onChanged.addListener(async (changes, areaName) => {
  if (areaName !== 'local') return;

  const currentSettings = await chrome.storage.local.get(null);

  if (changes.enabled) {
    await updateBadge(changes.enabled.newValue);
  }
  
  if (changes.clickBehavior) {
    await updateClickBehavior(changes.clickBehavior.newValue);
  }

  // Broadcast any changes to active tabs
  await broadcastSettings(currentSettings);
});

// Listen for context menu click to open Settings Page
chrome.contextMenus.onClicked.addListener((info) => {
  if (info.menuItemId === 'openSettings') {
    chrome.runtime.openOptionsPage();
  }
});
