// ==UserScript==
// @name         台新銀行 密碼管理員支援
// @namespace    https://github.com/jerrylin/tampermonkey
// @version      1.0.0
// @description  移除台新銀行網銀的 autocomplete="off" 限制，讓密碼管理員（NordPass、1Password、Bitwarden 等）可以正常填入帳密
// @author       Jerry Lin
// @match        https://my.taishinbank.com.tw/*
// @grant        none
// @run-at       document-start
// ==/UserScript==

(function () {
    'use strict';

    const DEBUG = false;
    const log = (...args) => DEBUG && console.log('[Taishin]', ...args);

    function isBlockedAutocomplete(value) {
        return value === 'off' || value === 'false';
    }

    function isUsernameField(input) {
        const type = input.type?.toLowerCase();
        if (['password', 'submit', 'button', 'checkbox', 'radio', 'hidden'].includes(type)) return false;
        const hints = [input.name, input.id, input.placeholder, input.getAttribute('aria-label'), input.className]
            .join(' ').toLowerCase();
        return /user|login|account|id|帳號|用戶|身分/.test(hints);
    }

    function fixInput(input) {
        const type = input.type?.toLowerCase();
        const current = input.getAttribute('autocomplete');

        const target = type === 'password' ? 'current-password'
            : isUsernameField(input) ? 'username'
            : null;

        if ((isBlockedAutocomplete(current) || (!current && target)) && target) {
            input.setAttribute('autocomplete', target);
            log(`Set autocomplete=${target} on`, input);
        }

        if (input.hasAttribute('readonly') && (type === 'password' || isUsernameField(input))) {
            input.removeAttribute('readonly');
        }
    }

    function fixAllInputs(doc = document) {
        doc.querySelectorAll('input').forEach(fixInput);
        doc.querySelectorAll('form').forEach(form => {
            if (form.getAttribute('autocomplete') === 'off') {
                form.setAttribute('autocomplete', 'on');
            }
        });
    }

    // 台新銀行使用 iframe 載入登入頁，需要穿透修復
    function fixIframes() {
        document.querySelectorAll('iframe').forEach(iframe => {
            try {
                const doc = iframe.contentDocument || iframe.contentWindow?.document;
                if (!doc) return;

                fixAllInputs(doc);

                const iframeWin = iframe.contentWindow;
                if (iframeWin?.Element && iframeWin.Element.prototype.setAttribute !== Element.prototype.setAttribute) {
                    const origAttr = iframeWin.Element.prototype.setAttribute;
                    iframeWin.Element.prototype.setAttribute = function (name, value) {
                        if (name.toLowerCase() === 'autocomplete' && isBlockedAutocomplete(value) &&
                            (this.tagName === 'INPUT' || this.tagName === 'FORM')) {
                            const resolved = this.tagName === 'FORM' ? 'on'
                                : this.type?.toLowerCase() === 'password' ? 'current-password' : 'username';
                            origAttr.call(this, name, resolved);
                            return;
                        }
                        origAttr.call(this, name, value);
                    };
                }

                log('Fixed iframe:', iframe.src || iframe.id);
            } catch (e) {
                // cross-origin iframe，略過
            }
        });
    }

    function overrideSetAttribute() {
        const orig = Element.prototype.setAttribute;
        Element.prototype.setAttribute = function (name, value) {
            if (name.toLowerCase() === 'autocomplete' && isBlockedAutocomplete(value) &&
                (this.tagName === 'INPUT' || this.tagName === 'FORM')) {
                const resolved = this.tagName === 'FORM' ? 'on'
                    : this.type?.toLowerCase() === 'password' ? 'current-password' : 'username';
                orig.call(this, name, resolved);
                log(`Blocked autocomplete=${value}, set to ${resolved}`);
                return;
            }
            orig.call(this, name, value);
        };
    }

    function observeDOMChanges() {
        new MutationObserver(mutations => {
            for (const mutation of mutations) {
                for (const node of mutation.addedNodes) {
                    if (node.nodeType !== Node.ELEMENT_NODE) continue;
                    node.tagName === 'INPUT' ? fixInput(node) : node.querySelectorAll?.('input').forEach(fixInput);
                }
                if (mutation.type === 'attributes' && mutation.target.tagName === 'INPUT') {
                    fixInput(mutation.target);
                }
            }
        }).observe(document.documentElement, {
            childList: true, subtree: true,
            attributes: true, attributeFilter: ['autocomplete', 'readonly'],
        });
    }

    overrideSetAttribute();

    const run = () => { fixAllInputs(); fixIframes(); };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => { run(); observeDOMChanges(); });
    } else {
        run();
        observeDOMChanges();
    }

    setTimeout(run, 500);
    setTimeout(run, 1500);
    setTimeout(run, 3000);

    document.addEventListener('load', e => {
        if (e.target.tagName === 'IFRAME') setTimeout(fixIframes, 100);
    }, true);

    log('Initialized');
})();
