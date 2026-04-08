# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Purpose

TamperMonkey userscripts that re-enable password manager autofill (NordPass, 1Password, Bitwarden, etc.) on Taiwanese bank websites that block autocomplete.

## File Naming Convention

`{bank-abbr}-password-manager.user.js`

One script per bank. Do not combine multiple banks into one file.

## Script Header

Every script must have valid TamperMonkey metadata:
- `@run-at document-start` — required so `setAttribute` override runs before page JS
- Exception: if the bank's login fields only exist after full page render AND there is no `setAttribute` interception needed, `document-idle` is acceptable (but prefer `document-start`)
- `@grant none`

## Banks Covered

| File | Bank | Login URL |
|------|------|-----------|
| `hncb-password-manager.user.js` | 華南銀行 | `https://netbank.hncb.com.tw/*` |
| `taishin-password-manager.user.js` | 台新銀行 | `https://my.taishinbank.com.tw/*` |
| `feib-password-manager.user.js` | 遠東商業銀行 | `https://ebank.feib.com.tw/*` |
| `sinopac-password-manager.user.js` | 永豐銀行 | `https://mma.sinopac.com/*` |

## Common Anti-Autofill Techniques & How We Counter Them

| Bank | Technique | Our Fix |
|------|-----------|---------|
| 華南、台新 | `autocomplete="off"` on inputs/form | Override `setAttribute`, scan+fix all inputs |
| 台新 | Login form inside `<iframe>` | `fixIframes()` patches iframe document + overrides iframe's `setAttribute` |
| 遠東 | `cid`/`uid` fields use `type="password"` but are username fields | Hardcoded `USERNAME_IDS` list forces `autocomplete="username"` by element ID |
| 永豐 | `autocomplete="no-ctl00$..."` non-standard values; E2EEncrypt() replaces password before submit | Regex `/^no-/` detection; `name` attribute set to standard values; submit interceptor temporarily restores real password so manager detects it |

## Architecture Pattern

All scripts follow the same structure:

1. **`overrideSetAttribute()`** — called immediately at script start; monkey-patches `Element.prototype.setAttribute` to intercept attempts to set blocked autocomplete values
2. **`fixInput()` / `applyFieldMappings()`** — fixes individual input elements (sets correct `autocomplete`, removes `readonly`)
3. **`fixAllInputs()`** — scans all inputs in document (and form elements)
4. **`observeDOMChanges()`** — MutationObserver watches for dynamically added inputs or attribute changes
5. **Delayed retries** — `setTimeout` at 500ms and 1500ms handles async-rendered fields
6. **`fixIframes()`** (台新 only) — applies the same fixes inside same-origin iframes; also patches `iframe.contentWindow.Element.prototype.setAttribute`

## Adding a New Bank

1. Fetch the login page and inspect input fields for: `id`, `name`, `type`, `autocomplete`, `placeholder` attributes
2. Check if the page uses iframes (need `fixIframes`)
3. Check if any fields use `type="password"` but are actually username fields (need forced ID mapping)
4. Check if `autocomplete` is set to non-standard values (need custom `isBlockedAutocomplete` pattern)
5. Check if the form encrypts credentials before submit (need submit interceptor)
6. Set `DEBUG = true` temporarily to verify the script is finding and patching the right fields
