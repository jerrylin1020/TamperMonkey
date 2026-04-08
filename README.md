# TamperMonkey — 台灣網銀密碼管理員支援

讓各家台灣銀行網銀支援密碼管理員（NordPass、1Password、Bitwarden、LastPass 等）自動填入與儲存帳密。

## 支援銀行

| 銀行 | 安裝連結 | 登入網址 |
|------|----------|----------|
| 華南銀行 | [安裝](https://raw.githubusercontent.com/jerrylin1020/TamperMonkey/main/hncb-password-manager.user.js) | https://netbank.hncb.com.tw |
| 台新銀行 | [安裝](https://raw.githubusercontent.com/jerrylin1020/TamperMonkey/main/taishin-password-manager.user.js) | https://my.taishinbank.com.tw |
| 遠東商業銀行 | [安裝](https://raw.githubusercontent.com/jerrylin1020/TamperMonkey/main/feib-password-manager.user.js) | https://ebank.feib.com.tw |
| 永豐銀行 | [安裝](https://raw.githubusercontent.com/jerrylin1020/TamperMonkey/main/sinopac-password-manager.user.js) | https://mma.sinopac.com |

## 安裝方式

1. 安裝瀏覽器擴充功能 [TamperMonkey](https://www.tampermonkey.net/)
2. 點擊上方表格中想要的銀行「安裝」連結
3. TamperMonkey 會跳出確認視窗，點擊「安裝」即可

## 解決的問題

銀行網站通常透過以下方式阻擋密碼管理員：

- 在表單或輸入欄設定 `autocomplete="off"`
- 動態用 JavaScript 把 `autocomplete` 改回 `off`
- 使用非標準的 autocomplete 值（如永豐的 `no-ctl00$...`）
- 登入表單放在 `<iframe>` 內（台新）
- 身分證/使用者 ID 欄位誤用 `type="password"`（遠東）
- 送出前用 JavaScript 加密密碼，讓密碼管理員無法識別（永豐）

這些 Script 會攔截並修正上述行為，讓密碼管理員可以正常運作。

## 注意事項

- 這些 Script 只修改表單的 `autocomplete` 屬性，不會讀取、傳送或儲存任何帳號密碼
- 銀行的加密與安全機制不受影響，登入流程與原本完全相同
- 若銀行網站改版導致 Script 失效，歡迎開 Issue 回報
