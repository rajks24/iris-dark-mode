# Iris Dark Mode

![Iris Dark Mode Banner](iris-dark-mode.jpeg)

Iris Dark Mode is a premium Google Chrome Extension (built on Manifest V3) that automatically applies a beautiful, customized dark theme to websites that do not natively support one. It features a smart darkness-detection algorithm, real-time filters, and a custom options dashboard.

## Features

- 🌙 **Smart Auto-Detection**: Checks page meta tags, classes, and computed color luminance. If a webpage already has a dark theme (e.g., YouTube or GitHub in dark mode), Iris steps aside to prevent double-inverting or breaking colors.
- 🎛️ **Filter Customization**: Fine-tune the look with real-time sliders for **Brightness**, **Contrast**, and **Warmth/Sepia**.
- 🛠️ **Configurable Toolbar Click**: Choose between:
  - **Quick Controls Popup**: Click the toolbar icon to open a glassmorphic dashboard with a giant toggle button, key sliders, and a settings shortcut.
  - **Toggle Instantly**: Left-clicking the toolbar icon immediately flips dark mode on/off (perfect for one-click users). Settings can still be opened via right-click.
- 🌐 **Exclusions Manager**: Whitelist specific domains (e.g., `wikipedia.org`) to keep them in their native styling.
- ⚡ **Zero Rendering Lag**: Injects styles at `document_start` to prevent the blinding "Flash of Unstyled Content" (FOUC).
- 🧬 **Performance Batching**: Scans dynamic background-images using `requestAnimationFrame` to prevent thread-blocking on content-heavy pages.

---

## File Structure

```text
├── manifest.json        # Extension configuration (Manifest V3)
├── background.js       # Service worker: manages dynamic actions, badges, and storage
├── content.js          # Content script: immediate styling injection and darkness detection
├── popup.html          # HTML layout for the quick control panel popup
├── popup.css           # Space-themed glassmorphism popup styling
├── popup.js            # Handles quick toggles and redirects to options page
├── options.html        # HTML layout for the detailed Settings Options page
├── options.css         # Stylesheet for the Options dashboard tab
├── options.js          # Coordination logic and manual exclusions manager
├── generate_icons.py   # Python utility to draw and generate extension PNG icons
└── icons/              # Generated extension icons in standard sizes (16, 48, 128)
```

---

## Installation & Setup

To load this extension locally in Google Chrome:

1. Open Google Chrome.
2. In the URL bar, go to `chrome://extensions/`.
3. In the top-right corner, toggle **"Developer mode"** to **ON**.
4. In the top-left, click the **"Load unpacked"** button.
5. Select this project directory and click **Select**.
6. Pin **Iris Dark Mode** in your extensions toolbar for quick access.

---

## Usage

### Adjusting Settings
- Left-click the extension icon to toggle dark mode (or view quick controls, depending on your click behavior setting).
- To access detailed configurations:
  - Click the **Gear Icon** in the top-right of the popup.
  - Or, right-click the extension icon and select **Open Settings** (or click **Options** on the `chrome://extensions/` page).

### Resetting Custom Filters
If you want to restore the default filter configuration (100% Brightness, 100% Contrast, 0% Warmth), click the **Reset Defaults** button in the popup or settings page.
