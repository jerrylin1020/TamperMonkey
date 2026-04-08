// ==UserScript==
// @name         永豐銀行 密碼管理員支援
// @namespace    https://github.com/jerrylin/tampermonkey
// @version      2.0.0
// @description  移除永豐銀行 MMA 網銀的自動填入限制，讓密碼管理員（NordPass、1Password、Bitwarden 等）可以正常填入與儲存帳密
// @author       Jerry Lin
// @match        https://mma.sinopac.com/*
// @grant        none
// @run-at       document-start
// ==/UserScript==

(function () {
    'use strict';

    // 永豐銀行登入頁三個欄位，用 placeholder 定位
    // name 屬性設成標準值，讓密碼管理員能識別
    const FIELD_MAP = [
        { placeholder: '身分證字號(統一編號)', autocomplete: 'username',         name: 'login-id'       },
        { placeholder: '使用者代碼',          autocomplete: 'username',         name: 'login-username' },
        { placeholder: '網路密碼',            autocomplete: 'current-password', name: 'login-password' },
    ];

    const DEBUG = false;
    const log = (...args) => DEBUG && console.log('[Sinopac]', ...args);

    // 永豐銀行把 autocomplete 設成 "no-ctl00$..." 等非標準值阻擋密碼管理員
    function isBlockedAutocomplete(value) {
        if (!value) return false;
        return value === 'off' || value === 'false' || /^no-/.test(value);
    }

    // 依 placeholder 對應表修復欄位
    function applyFieldMappings() {
        for (const { placeholder, autocomplete, name } of FIELD_MAP) {
            const input = document.querySelector(`input[placeholder="${placeholder}"]`);
            if (!input) continue;

            // 修復 autocomplete
            if (isBlockedAutocomplete(input.getAttribute('autocomplete')) || !input.getAttribute('autocomplete')) {
                input.setAttribute('autocomplete', autocomplete);
                log(`Set autocomplete=${autocomplete} on [placeholder="${placeholder}"]`);
            }

            // 設定標準 name，讓密碼管理員識別此為登入欄位
            if (!input.name || input.name !== name) {
                input.setAttribute('name', name);
                log(`Set name=${name} on [placeholder="${placeholder}"]`);
            }

            if (input.hasAttribute('readonly')) {
                input.removeAttribute('readonly');
            }

            // 攔截 E2EEncrypt：密碼欄在送出前會被替換成加密字串
            // 解法：在 value 被替換前，先記錄真實密碼，送出後恢復
            // 這樣密碼管理員在 submit 時讀到的是真實密碼，而非加密值
            if (autocomplete === 'current-password' && !input._sinopacIntercepted) {
                input._sinopacIntercepted = true;
                interceptPasswordEncryption(input);
            }
        }
    }

    // 攔截加密替換，讓密碼管理員在送出時讀到真實密碼
    function interceptPasswordEncryption(passwordInput) {
        const form = passwordInput.closest('form') || document.querySelector('form');
        if (!form) return;

        let realPassword = '';

        // 追蹤使用者輸入的真實密碼
        passwordInput.addEventListener('input', () => {
            realPassword = passwordInput.value;
        }, true);

        // 在送出前：攔截加密替換，確保密碼管理員能偵測到真實密碼
        form.addEventListener('submit', (e) => {
            if (!realPassword) return;

            // 讀取加密後的值（E2EEncrypt 已跑完）
            const encryptedValue = passwordInput.value;

            // 若值已被替換（加密後通常比原始長），暫時還原真實密碼
            if (encryptedValue !== realPassword) {
                passwordInput.value = realPassword;

                // 給密碼管理員一個 tick 偵測，然後還原加密值讓表單正常送出
                Promise.resolve().then(() => {
                    passwordInput.value = encryptedValue;
                });
            }
        }, true); // capture phase，在網頁自己的 submit handler 之後執行

        log('Interceptor attached to password field');
    }

    // 覆寫 setAttribute（document-start 階段就攔截，防止頁面設定 autocomplete=no-...）
    function overrideSetAttribute() {
        const orig = Element.prototype.setAttribute;
        Element.prototype.setAttribute = function (name, value) {
            if (name.toLowerCase() === 'autocomplete' && this.tagName === 'INPUT' && isBlockedAutocomplete(value)) {
                const ph = this.getAttribute('placeholder');
                const mapping = FIELD_MAP.find(m => m.placeholder === ph);
                const resolved = mapping?.autocomplete
                    ?? (this.type?.toLowerCase() === 'password' ? 'current-password' : 'username');
                orig.call(this, name, resolved);
                log(`Blocked autocomplete=${value}, set to ${resolved}`);
                return;
            }
            orig.call(this, name, value);
        };
    }

    function observeDOMChanges() {
        new MutationObserver(() => {
            applyFieldMappings();
        }).observe(document.documentElement, {
            childList: true, subtree: true,
            attributes: true, attributeFilter: ['autocomplete', 'readonly'],
        });
    }

    // document-start：先覆寫 setAttribute，防止頁面一載入就設阻擋值
    overrideSetAttribute();

    // DOM 準備好後開始修復欄位並監聽變化
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            applyFieldMappings();
            observeDOMChanges();
        });
    } else {
        applyFieldMappings();
        observeDOMChanges();
    }

    // 延遲補跑，確保 SPA 動態渲染後也能修復
    setTimeout(applyFieldMappings, 500);
    setTimeout(applyFieldMappings, 1500);

    log('Initialized');
})();
