# TamperMonkey — Taiwanese Bank Password Manager Autofill

TamperMonkey userscripts that re-enable password manager autofill and credential saving (NordPass, 1Password, Bitwarden, LastPass, etc.) on Taiwanese online banking login pages that intentionally block browser autocomplete.

> 讓各家台灣銀行網銀支援密碼管理員（NordPass、1Password、Bitwarden、LastPass 等）正常自動填入與儲存帳密。

## Supported Banks / 支援銀行

| Bank (銀行) | One-Click Install (安裝連結) | Login URL (登入網址) |
| --- | --- | --- |
| 華南銀行 (HNCB) | [Install](https://raw.githubusercontent.com/jerrylin1020/TamperMonkey/main/hncb-password-manager.user.js) | https://netbank.hncb.com.tw |
| 台新銀行 (Taishin) | [Install](https://raw.githubusercontent.com/jerrylin1020/TamperMonkey/main/taishin-password-manager.user.js) | https://my.taishinbank.com.tw |
| 遠東商業銀行 (FEIB) | [Install](https://raw.githubusercontent.com/jerrylin1020/TamperMonkey/main/feib-password-manager.user.js) | https://ebank.feib.com.tw |
| 永豐銀行 (SinoPac) | [Install](https://raw.githubusercontent.com/jerrylin1020/TamperMonkey/main/sinopac-password-manager.user.js) | https://mma.sinopac.com |

## Installation / 安裝方式

1. Install the [TamperMonkey](https://www.tampermonkey.net/) browser extension.
2. Click the **Install** link for your bank in the table above.
3. Confirm installation in the TamperMonkey prompt.

## Technical Overview / 解決的問題與原理

Online banking portals commonly block password managers using non-standard DOM patterns:

- Setting `autocomplete="off"` on `<form>` or `<input>` elements, or dynamically resetting it via JavaScript
- Using non-standard autocomplete tokens (e.g., `no-ctl00$...` on SinoPac)
- Embedding login forms inside `<iframe>` elements (Taishin)
- Marking ID/username fields with `type="password"` (FEIB)
- Replacing the password field with an encrypted payload on submit before the password manager can capture it (SinoPac)

Each userscript runs at `@run-at document-start` with `@grant none` and uses:
- `Element.prototype.setAttribute` interception to prevent scripts from re-applying blocked autocomplete values
- `MutationObserver` + delayed retries to handle dynamically rendered inputs
- Same-origin `<iframe>` patching where login forms are embedded

## Security & Privacy / 安全與注意事項

- Scripts only adjust DOM `autocomplete` / field attributes — they **never read, log, store, or transmit** any credentials.
- All bank-side encryption and authentication flows remain completely intact.
- If a bank updates its login page and breaks a script, feel free to open an issue.
