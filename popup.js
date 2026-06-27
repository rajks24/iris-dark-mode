document.addEventListener('DOMContentLoaded', async () => {
  // Elements
  const openSettingsBtn = document.getElementById('open-settings-btn');
  const giantToggleBtn = document.getElementById('giant-toggle-btn');
  const toggleStatusText = document.getElementById('toggle-status-text');
  const currentDomainSpan = document.getElementById('current-domain');
  const toggleExcludeBtn = document.getElementById('toggle-exclude-btn');

  // Sliders and Reset Elements
  const brightnessInput = document.getElementById('brightness');
  const brightnessVal = document.getElementById('brightness-val');
  const contrastInput = document.getElementById('contrast');
  const contrastVal = document.getElementById('contrast-val');
  const sepiaInput = document.getElementById('sepia');
  const sepiaVal = document.getElementById('sepia-val');
  const resetFiltersBtn = document.getElementById('reset-filters-btn');

  let currentTab = null;
  let currentDomain = '';

  // 1. Get active tab's domain
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tabs && tabs.length > 0) {
      currentTab = tabs[0];
      if (currentTab.url) {
        try {
          const urlObj = new URL(currentTab.url);
          if (urlObj.protocol.startsWith('http')) {
            currentDomain = urlObj.hostname;
            currentDomainSpan.textContent = currentDomain;
          } else {
            currentDomainSpan.textContent = 'Extension / Browser Page';
            toggleExcludeBtn.disabled = true;
          }
        } catch (e) {
          currentDomainSpan.textContent = 'System Page';
          toggleExcludeBtn.disabled = true;
        }
      }
    }
  } catch (err) {
    console.error('Error fetching tab domain:', err);
    currentDomainSpan.textContent = 'Unknown Page';
    toggleExcludeBtn.disabled = true;
  }

  // 2. Fetch initial settings
  const settings = await chrome.storage.local.get([
    'enabled',
    'excludedSites',
    'brightness',
    'contrast',
    'sepia'
  ]);
  const enabled = settings.enabled !== false;
  const excludedSites = settings.excludedSites || [];

  updateToggleUI(enabled);
  updateExcludeUI(excludedSites);

  // Populate sliders
  brightnessInput.value = settings.brightness !== undefined ? settings.brightness : 100;
  brightnessVal.textContent = `${brightnessInput.value}%`;

  contrastInput.value = settings.contrast !== undefined ? settings.contrast : 100;
  contrastVal.textContent = `${contrastInput.value}%`;

  sepiaInput.value = settings.sepia !== undefined ? settings.sepia : 0;
  sepiaVal.textContent = `${sepiaInput.value}%`;

  // 3. UI Helpers
  function updateToggleUI(isEnabled) {
    if (isEnabled) {
      giantToggleBtn.classList.add('active');
      toggleStatusText.textContent = 'Enabled';
    } else {
      giantToggleBtn.classList.remove('active');
      toggleStatusText.textContent = 'Disabled';
    }
  }

  function updateExcludeUI(exclusions) {
    if (!currentDomain) return;
    if (exclusions.includes(currentDomain)) {
      toggleExcludeBtn.textContent = 'Include';
      toggleExcludeBtn.classList.add('excluded');
    } else {
      toggleExcludeBtn.textContent = 'Exclude';
      toggleExcludeBtn.classList.remove('excluded');
    }
  }

  // 4. Action Listeners
  // Open Settings Gear
  openSettingsBtn.addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });

  // Giant Toggle Click
  giantToggleBtn.addEventListener('click', async () => {
    const data = await chrome.storage.local.get('enabled');
    const newEnabled = data.enabled === undefined ? false : !data.enabled;
    await chrome.storage.local.set({ enabled: newEnabled });
    updateToggleUI(newEnabled);
    
    // Auto-collapse (close) the popup after the action is complete
    setTimeout(() => {
      window.close();
    }, 150);
  });

  // Exclude Click
  toggleExcludeBtn.addEventListener('click', async () => {
    if (!currentDomain) return;
    let exclusions = (await chrome.storage.local.get('excludedSites')).excludedSites || [];
    if (exclusions.includes(currentDomain)) {
      exclusions = exclusions.filter(site => site !== currentDomain);
    } else {
      exclusions.push(currentDomain);
    }
    await chrome.storage.local.set({ excludedSites: exclusions });
    updateExcludeUI(exclusions);
  });

  // Slider adjustments
  brightnessInput.addEventListener('input', () => {
    brightnessVal.textContent = `${brightnessInput.value}%`;
  });
  brightnessInput.addEventListener('change', async () => {
    await chrome.storage.local.set({ brightness: parseInt(brightnessInput.value) });
  });

  contrastInput.addEventListener('input', () => {
    contrastVal.textContent = `${contrastInput.value}%`;
  });
  contrastInput.addEventListener('change', async () => {
    await chrome.storage.local.set({ contrast: parseInt(contrastInput.value) });
  });

  // Warmth / Sepia
  sepiaInput.addEventListener('input', () => {
    sepiaVal.textContent = `${sepiaInput.value}%`;
  });
  sepiaInput.addEventListener('change', async () => {
    await chrome.storage.local.set({ sepia: parseInt(sepiaInput.value) });
  });

  // Reset Filters Button Click
  resetFiltersBtn.addEventListener('click', async () => {
    const defaults = {
      brightness: 100,
      contrast: 100,
      sepia: 0
    };
    
    await chrome.storage.local.set(defaults);
    
    // Update UI elements
    brightnessInput.value = 100;
    brightnessVal.textContent = '100%';
    contrastInput.value = 100;
    contrastVal.textContent = '100%';
    sepiaInput.value = 0;
    sepiaVal.textContent = '0%';
  });

  // 5. Watch for background storage updates
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local') return;
    if (changes.enabled) {
      updateToggleUI(changes.enabled.newValue);
    }
    if (changes.excludedSites) {
      updateExcludeUI(changes.excludedSites.newValue);
    }
    if (changes.brightness) {
      brightnessInput.value = changes.brightness.newValue;
      brightnessVal.textContent = `${changes.brightness.newValue}%`;
    }
    if (changes.contrast) {
      contrastInput.value = changes.contrast.newValue;
      contrastVal.textContent = `${changes.contrast.newValue}%`;
    }
    if (changes.sepia) {
      sepiaInput.value = changes.sepia.newValue;
      sepiaVal.textContent = `${changes.sepia.newValue}%`;
    }
  });
});
