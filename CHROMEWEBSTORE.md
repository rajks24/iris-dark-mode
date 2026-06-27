# Chrome Web Store Listing - Iris Dark Mode

> Last Updated: 2026-06-27

## Store Listing

**Extension Name** [REQUIRED]
Iris Dark Mode

**Short Description** [REQUIRED]
Automatically applies a beautiful dark theme to websites that do not natively support one.

**Detailed Description** [REQUIRED]
Iris Dark Mode is a clean, premium browser extension that automatically applies a customized, eye-comforting dark theme to websites that natively lack one. 

Key Features:
- Intelligent Auto-Detection: Automatically detects if a website already supports a dark theme (via color-schemes, body background luminance, or theme classes) and steps aside to prevent double-inversion or broken colors.
- Custom Filters: Directly tweak the look with real-time sliders for Brightness, Contrast, and Sepia warmth.
- Whitelist/Exclusion Manager: Whitelist specific websites to keep them in their original light styles.
- Configurable Toolbar Clicks: Set left-click to toggle dark mode instantly on/off, or open a sleek quick control panel.
- Zero Rendering Lag: Content scripts load immediately at document start to block blinding light flashes.

How to Use:
1. Pin Iris Dark Mode in your browser bar.
2. Click the icon to toggle dark mode instantly or open quick controls.
3. Access detailed settings via right-click -> Open Settings to tweak sliders, whitelists, or toolbar click behaviors.

Privacy & Security:
All configuration settings are stored locally on your device using Chrome's secure storage API. No personal data, browsing history, or analytics are ever collected or transmitted.

**Category** [REQUIRED]
Productivity

**Single Purpose** [REQUIRED]
Automatically applies an eye-friendly dark theme to web pages that natively lack one.

**Primary Language** [REQUIRED]
English

---

## Graphics & Assets

| Asset | Dimensions | Status | Filename |
|-------|-----------|--------|----------|
| Store Icon [REQUIRED] | 128×128 PNG | ✅ Ready | `icons/icon-128.png` |
| Screenshot 1 [REQUIRED] | 1280×800 or 640×400 | ✅ Ready | `iris-dark-mode.jpeg` |
| Screenshot 2 [RECOMMENDED] | 1280×800 or 640×400 | ⬜ Not created | |
| Screenshot 3 [RECOMMENDED] | 1280×800 or 640×400 | ⬜ Not created | |
| Small Promo Tile [RECOMMENDED] | 440×280 | ⬜ Not created | |
| Marquee Promo Tile | 1400×560 | ⬜ Not created | |

### Screenshot Notes
- **Screenshot 1 (`iris-dark-mode.jpeg`)**: Main promo image presenting the extension branding and showing the dark theme applied to a website with the control panel active.

---

## Permissions Justification

Every permission in `manifest.json` is strictly required to run Iris Dark Mode locally on your system:

| Permission | Type | Justification |
|------------|------|---------------|
| `storage` | permissions | Required to store and load user configurations, filter adjustments (brightness, contrast, warmth), click preferences, and domain exclusions locally on the device. |
| `tabs` | permissions | Required in the options and popup pages to query the active tab's hostname for the whitelisting context cards. |
| `contextMenus` | permissions | Required to register the "Open Settings" right-click shortcut on the toolbar action icon. |
| `<all_urls>` | host_permissions | Required to inject the content script dynamically at `document_start` on all sites to prevent initial bright flashes and evaluate themes before rendering. |

---

## Privacy & Data Use

### Data Collection

**Does the extension collect user data?** No

All data remains isolated on the user's local device.

### Data Use Certification
- [x] Data is NOT sold to third parties
- [x] Data is NOT used for purposes unrelated to the extension's core functionality
- [x] Data is NOT used for creditworthiness or lending purposes

---

## Distribution

**Visibility**: Public
**Regions**: All regions
**Pricing**: Free

---

## Version History

| Version | Date | Changes | Status |
|---------|------|---------|--------|
| 1.0.0 | 2026-06-27 | Initial release. Added dynamic click toggling, relative luminance checks, filter settings, and domain whitelisting. | Draft |
