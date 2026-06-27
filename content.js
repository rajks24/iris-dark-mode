(async () => {
  const STYLE_ID = 'iris-dark-mode-styles';
  let mutationObserver = null;

  // Helper: Retrieve settings from storage
  async function getSettings() {
    return await chrome.storage.local.get([
      'enabled',
      'mode',
      'brightness',
      'contrast',
      'sepia',
      'excludedSites'
    ]);
  }

  // Helper: Determine if site is excluded
  function isSiteExcluded(excludedSites) {
    const currentHost = window.location.hostname;
    if (!excludedSites) return false;
    return excludedSites.some(site => {
      // Direct match or subdomain match
      return currentHost === site || currentHost.endsWith('.' + site);
    });
  }

  // Immediate Check & Setup
  async function init() {
    const settings = await getSettings();
    if (!settings.enabled || isSiteExcluded(settings.excludedSites) || settings.mode === 'disabled') {
      return;
    }

    // Inject dark mode immediately to prevent FOUC
    applyDarkModeStyle(settings);

    // Monitor DOM lifecycle to run detection and dynamic re-inversion
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => initializePage(settings));
    } else {
      initializePage(settings);
    }
  }

  // Run initial state setup
  init();

  function initializePage(settings) {
    checkAndAdjustTheme(settings);
    
    // Listen for dynamically loaded elements
    setupMutationObserver(settings);
  }

  // Check if dark mode is active and adjust
  function checkAndAdjustTheme(currentSettings) {
    if (currentSettings.mode === 'enabled') {
      // Force enabled, just scan for background images
      scanForStylesheetBackgroundImages();
      return;
    }

    // Auto-detect mode: Check if the page is already dark
    if (isPageAlreadyDark()) {
      removeDarkModeStyle();
      if (mutationObserver) {
        mutationObserver.disconnect();
      }
    } else {
      // Keep dark mode active and scan for background images
      scanForStylesheetBackgroundImages();
    }
  }

  // Apply dark mode styles
  function applyDarkModeStyle(currentSettings) {
    let style = document.getElementById(STYLE_ID);
    if (!style) {
      style = document.createElement('style');
      style.id = STYLE_ID;
      style.textContent = `
        html.iris-dark-mode-active {
          filter: invert(1) hue-rotate(180deg) brightness(var(--dark-brightness, 1)) contrast(var(--dark-contrast, 1)) sepia(var(--dark-sepia, 0)) !important;
          background-color: #ffffff !important;
        }

        /* Keep browser scrollbars dark and styled */
        html.iris-dark-mode-active {
          scrollbar-color: #555 #222 !important;
        }

        /* Re-invert media elements to keep original colors */
        html.iris-dark-mode-active img,
        html.iris-dark-mode-active video,
        html.iris-dark-mode-active canvas,
        html.iris-dark-mode-active iframe,
        html.iris-dark-mode-active [style*="background-image"],
        html.iris-dark-mode-active .iris-reinvert-bg {
          filter: invert(1) hue-rotate(180deg) !important;
        }

        /* Make sure inverted transparent media displays properly */
        html.iris-dark-mode-active img,
        html.iris-dark-mode-active video {
          background-color: transparent !important;
        }
      `;
      document.documentElement.appendChild(style);
    }

    updateCssVariables(currentSettings);
    document.documentElement.classList.add('iris-dark-mode-active');
  }

  // Remove dark mode styles
  function removeDarkModeStyle() {
    document.documentElement.classList.remove('iris-dark-mode-active');
    const style = document.getElementById(STYLE_ID);
    if (style) {
      style.remove();
    }
  }

  // Update CSS filters based on user configuration
  function updateCssVariables(currentSettings) {
    const root = document.documentElement;
    const brightnessVal = (currentSettings.brightness || 100) / 100;
    const contrastVal = (currentSettings.contrast || 100) / 100;
    const sepiaVal = (currentSettings.sepia || 0) / 100;

    root.style.setProperty('--dark-brightness', brightnessVal);
    root.style.setProperty('--dark-contrast', contrastVal);
    root.style.setProperty('--dark-sepia', sepiaVal);
  }

  // Darkness Detection Algorithm
  function isPageAlreadyDark() {
    // 1. Check color-scheme meta tag
    const colorSchemeMeta = document.querySelector('meta[name="color-scheme"]');
    if (colorSchemeMeta && colorSchemeMeta.content.includes('dark') && !colorSchemeMeta.content.includes('light')) {
      return true;
    }

    // 2. Check for common dark theme indicators in body/html classes or attributes
    const darkIndicators = ['dark', 'theme-dark', 'theme-night', 'dark-mode', 'night-mode'];
    const root = document.documentElement;
    const body = document.body;

    for (const indicator of darkIndicators) {
      if (root.classList.contains(indicator) ||
          root.getAttribute('data-theme') === 'dark' ||
          root.getAttribute('data-color-mode') === 'dark') {
        return true;
      }
      if (body) {
        if (body.classList.contains(indicator) ||
            body.getAttribute('data-theme') === 'dark' ||
            body.getAttribute('data-color-mode') === 'dark') {
          return true;
        }
      }
    }

    // Helper to calculate relative luminance
    const getLuminance = (colorStr) => {
      if (!colorStr || colorStr === 'transparent' || colorStr === 'rgba(0, 0, 0, 0)') return null;
      const match = colorStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
      if (!match) return null;
      
      const r = parseInt(match[1]);
      const g = parseInt(match[2]);
      const b = parseInt(match[3]);
      const a = match[4] !== undefined ? parseFloat(match[4]) : 1;
      
      if (a === 0) return null; // Transparent
      
      // Relative luminance formula
      return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    };

    // 3. Analyze computed background colors
    let rootBg = window.getComputedStyle(root).backgroundColor;
    let rootLuminance = getLuminance(rootBg);

    if (body) {
      let bodyBg = window.getComputedStyle(body).backgroundColor;
      let bodyLuminance = getLuminance(bodyBg);
      if (bodyLuminance !== null) {
        return bodyLuminance < 0.45; // Dark background
      }
    }

    if (rootLuminance !== null) {
      return rootLuminance < 0.45;
    }

    // 4. Fallback: Check text color of main container
    const textTarget = body || root;
    let textColor = window.getComputedStyle(textTarget).color;
    let textLuminance = getLuminance(textColor);
    if (textLuminance !== null && textLuminance > 0.7) {
      // Light text color usually means background is dark
      return true;
    }

    return false;
  }

  // Scan elements with stylesheet background-images (non-inline styles)
  // Uses requestAnimationFrame to prevent main thread blocking (Rule 6)
  async function scanForStylesheetBackgroundImages() {
    if (!document.documentElement.classList.contains('iris-dark-mode-active')) return;

    const elements = Array.from(document.querySelectorAll('div, section, header, footer, a, span, button'));
    const BATCH_SIZE = 80;

    for (let i = 0; i < elements.length; i += BATCH_SIZE) {
      await new Promise(resolve => requestAnimationFrame(() => {
        const batch = elements.slice(i, i + BATCH_SIZE);
        batch.forEach(el => {
          // Skip if already handled by inline selector
          if (el.getAttribute('style')?.includes('background-image')) return;

          const bgImg = window.getComputedStyle(el).backgroundImage;
          if (bgImg && bgImg !== 'none' && bgImg.includes('url(')) {
            el.classList.add('iris-reinvert-bg');
          }
        });
        resolve();
      }));

      if (globalThis.scheduler?.yield) {
        await scheduler.yield();
      }
    }
  }

  // Watch for DOM updates to scan newly added items
  function setupMutationObserver(currentSettings) {
    if (mutationObserver) {
      mutationObserver.disconnect();
    }

    mutationObserver = new MutationObserver(async (mutations) => {
      // If we are in AUTO mode, check if page loaded dark elements at runtime
      if (currentSettings.mode === 'auto' && isPageAlreadyDark()) {
        removeDarkModeStyle();
        mutationObserver.disconnect();
        return;
      }

      // Check new nodes for background-image
      let newElements = [];
      mutations.forEach(mutation => {
        mutation.addedNodes.forEach(node => {
          if (node.nodeType === Node.ELEMENT_NODE) {
            newElements.push(node);
            if (node.querySelectorAll) {
              newElements.push(...node.querySelectorAll('div, section, header, footer, a, span, button'));
            }
          }
        });
      });

      if (newElements.length > 0) {
        const BATCH_SIZE = 50;
        for (let i = 0; i < newElements.length; i += BATCH_SIZE) {
          await new Promise(resolve => requestAnimationFrame(() => {
            const batch = newElements.slice(i, i + BATCH_SIZE);
            batch.forEach(el => {
              if (el.getAttribute('style')?.includes('background-image')) return;
              const bgImg = window.getComputedStyle(el).backgroundImage;
              if (bgImg && bgImg !== 'none' && bgImg.includes('url(')) {
                el.classList.add('iris-reinvert-bg');
              }
            });
            resolve();
          }));
          if (globalThis.scheduler?.yield) {
            await scheduler.yield();
          }
        }
      }
    });

    mutationObserver.observe(document.documentElement, {
      childList: true,
      subtree: true
    });
  }

  // Listen for configuration updates from popup
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'updateSettings') {
      const newSettings = message.settings;
      const isExcluded = isSiteExcluded(newSettings.excludedSites);

      if (!newSettings.enabled || isExcluded || newSettings.mode === 'disabled') {
        removeDarkModeStyle();
        if (mutationObserver) {
          mutationObserver.disconnect();
        }
      } else {
        applyDarkModeStyle(newSettings);
        checkAndAdjustTheme(newSettings);
        setupMutationObserver(newSettings);
      }
      sendResponse({ success: true });
    }
    return true; // Keep message channel open
  });
})();
