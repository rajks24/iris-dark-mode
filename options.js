document.addEventListener('DOMContentLoaded', async () => {
  // DOM Elements
  const globalToggle = document.getElementById('global-toggle');
  const modeRadios = document.getElementsByName('mode');
  const clickBehaviorRadios = document.getElementsByName('clickBehavior');
  const brightnessInput = document.getElementById('brightness');
  const brightnessVal = document.getElementById('brightness-val');
  const contrastInput = document.getElementById('contrast');
  const contrastVal = document.getElementById('contrast-val');
  const sepiaInput = document.getElementById('sepia');
  const sepiaVal = document.getElementById('sepia-val');
  const newExclusionInput = document.getElementById('new-exclusion-input');
  const addExclusionBtn = document.getElementById('add-exclusion-btn');
  const exclusionsList = document.getElementById('exclusions-list');
  const resetFiltersBtn = document.getElementById('reset-filters-btn');

  // Helper: Broadcast to all active tabs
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
          // Content script might not be injected
        }
      }
    }
  }

  // Helper: Save a setting and sync
  async function saveSetting(key, value) {
    await chrome.storage.local.set({ [key]: value });
    
    // Retrieve full settings and notify open tabs
    const allSettings = await chrome.storage.local.get(null);
    await broadcastSettings(allSettings);
  }

  // 1. Load initial settings
  const settings = await chrome.storage.local.get([
    'enabled',
    'mode',
    'brightness',
    'contrast',
    'sepia',
    'excludedSites',
    'clickBehavior'
  ]);

  // 2. Populate UI
  globalToggle.checked = settings.enabled !== false;
  
  for (const radio of modeRadios) {
    if (radio.value === settings.mode) {
      radio.checked = true;
    }
  }

  const currentClickBehavior = settings.clickBehavior || 'popup';
  for (const radio of clickBehaviorRadios) {
    if (radio.value === currentClickBehavior) {
      radio.checked = true;
    }
  }

  brightnessInput.value = settings.brightness !== undefined ? settings.brightness : 100;
  brightnessVal.textContent = `${brightnessInput.value}%`;
  
  contrastInput.value = settings.contrast !== undefined ? settings.contrast : 100;
  contrastVal.textContent = `${contrastInput.value}%`;
  
  sepiaInput.value = settings.sepia !== undefined ? settings.sepia : 0;
  sepiaVal.textContent = `${sepiaInput.value}%`;

  let excludedSites = settings.excludedSites || [];
  populateExclusionsList(excludedSites);

  // 3. Setup Listeners
  globalToggle.addEventListener('change', async () => {
    await saveSetting('enabled', globalToggle.checked);
  });

  for (const radio of modeRadios) {
    radio.addEventListener('change', async () => {
      if (radio.checked) {
        await saveSetting('mode', radio.value);
      }
    });
  }

  for (const radio of clickBehaviorRadios) {
    radio.addEventListener('change', async () => {
      if (radio.checked) {
        await saveSetting('clickBehavior', radio.value);
      }
    });
  }

  // Interactive slider badges + debounced/immediate change savings
  brightnessInput.addEventListener('input', () => {
    brightnessVal.textContent = `${brightnessInput.value}%`;
  });
  brightnessInput.addEventListener('change', async () => {
    await saveSetting('brightness', parseInt(brightnessInput.value));
  });

  contrastInput.addEventListener('input', () => {
    contrastVal.textContent = `${contrastInput.value}%`;
  });
  contrastInput.addEventListener('change', async () => {
    await saveSetting('contrast', parseInt(contrastInput.value));
  });

  sepiaInput.addEventListener('input', () => {
    sepiaVal.textContent = `${sepiaInput.value}%`;
  });
  sepiaInput.addEventListener('change', async () => {
    await saveSetting('sepia', parseInt(sepiaInput.value));
  });

  // Reset Filters Button Click
  resetFiltersBtn.addEventListener('click', async () => {
    const defaults = {
      brightness: 100,
      contrast: 100,
      sepia: 0
    };
    
    await chrome.storage.local.set(defaults);
    
    // Update local UI controls
    brightnessInput.value = 100;
    brightnessVal.textContent = '100%';
    contrastInput.value = 100;
    contrastVal.textContent = '100%';
    sepiaInput.value = 0;
    sepiaVal.textContent = '0%';
    
    // Broadcast
    const allSettings = await chrome.storage.local.get(null);
    await broadcastSettings(allSettings);
  });

  // Manual site exclusion addition
  async function handleAddExclusion() {
    const rawVal = newExclusionInput.value.trim().toLowerCase();
    if (!rawVal) return;

    // Clean up domain format (extract hostname if user pasted a URL)
    let domain = rawVal;
    try {
      if (rawVal.includes('://')) {
        domain = new URL(rawVal).hostname;
      } else if (!rawVal.startsWith('http') && rawVal.includes('/')) {
        // Safe check for relative paths e.g. wikipedia.org/wiki
        domain = rawVal.split('/')[0];
      }
    } catch (e) {
      // Fall back to clean rawVal if URL parsing fails
    }

    // Basic domain validation
    const domainRegex = /^[a-z0-9]+([\-\.]{1}[a-z0-9]+)*\.[a-z]{2,5}(:[0-9]{1,5})?(\/.*)?$/;
    if (!domainRegex.test(domain)) {
      alert('Please enter a valid domain name (e.g., wikipedia.org).');
      return;
    }

    let currentExclusions = (await chrome.storage.local.get('excludedSites')).excludedSites || [];
    if (!currentExclusions.includes(domain)) {
      currentExclusions.push(domain);
      await saveSetting('excludedSites', currentExclusions);
      populateExclusionsList(currentExclusions);
    }
    newExclusionInput.value = '';
  }

  addExclusionBtn.addEventListener('click', handleAddExclusion);
  newExclusionInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      handleAddExclusion();
    }
  });

  // Render exclusion list elements
  function populateExclusionsList(exclusions) {
    exclusionsList.innerHTML = '';
    if (exclusions.length === 0) {
      const emptyLi = document.createElement('li');
      emptyLi.className = 'empty-list-message';
      emptyLi.textContent = 'No sites whitelisted yet. Use the input above to add domains.';
      exclusionsList.appendChild(emptyLi);
      return;
    }

    exclusions.forEach(site => {
      const li = document.createElement('li');
      li.className = 'exclusions-list-item';
      
      const span = document.createElement('span');
      span.textContent = site;
      li.appendChild(span);

      const btn = document.createElement('button');
      btn.className = 'remove-site-btn';
      btn.innerHTML = '&times;';
      btn.title = `Remove ${site} from exclusions`;
      btn.addEventListener('click', async () => {
        let currentExclusions = (await chrome.storage.local.get('excludedSites')).excludedSites || [];
        currentExclusions = currentExclusions.filter(s => s !== site);
        
        await saveSetting('excludedSites', currentExclusions);
        populateExclusionsList(currentExclusions);
      });
      li.appendChild(btn);
      exclusionsList.appendChild(li);
    });
  }

  // Sync UI from external storage updates (e.g. from popup changes)
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local') return;
    
    if (changes.enabled) {
      globalToggle.checked = changes.enabled.newValue;
    }
    if (changes.mode) {
      for (const radio of modeRadios) {
        if (radio.value === changes.mode.newValue) {
          radio.checked = true;
        }
      }
    }
    if (changes.clickBehavior) {
      for (const radio of clickBehaviorRadios) {
        if (radio.value === changes.clickBehavior.newValue) {
          radio.checked = true;
        }
      }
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
    if (changes.excludedSites) {
      populateExclusionsList(changes.excludedSites.newValue);
    }
  });
});
