// ==UserScript==
// @name        Multi-Line Document Description
// @namespace   GongOscar
// @description Converts single-line document description input boxes into multi-line textareas
// @include     */dms/showDocument.jsp?*
// @include     */dms/MultiPageDocDisplay.jsp?*
// @include     *lab/CA/ALL/labDisplay.jsp?*
// @grant       none
// @version     2026.12.2.0
// ==/UserScript==

(function () {
  'use strict';

  function upgradeDescriptionFields(root = document) {
    const inputs = root.querySelectorAll('input[id^="docDesc_"], input[name="documentDescription"]');

    inputs.forEach((input) => {
      if (input.dataset.upgradedToTextarea) return;

      const textarea = document.createElement('textarea');
      textarea.id = input.id;
      textarea.name = input.name;
      textarea.className = input.className;
      textarea.value = input.value;
      textarea.rows = 3;
      textarea.style.width = '100%';
      textarea.style.minWidth = '350px';
      textarea.style.resize = 'vertical';
      textarea.style.boxSizing = 'border-box';

      ['onchange', 'oninput', 'onblur', 'onfocus', 'onkeypress', 'onkeydown'].forEach((evt) => {
        if (input.getAttribute(evt)) {
          textarea.setAttribute(evt, input.getAttribute(evt));
        }
      });

      textarea.dataset.upgradedToTextarea = 'true';
      input.replaceWith(textarea);
    });
  }

  // Run once on load
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => upgradeDescriptionFields());
  } else {
    upgradeDescriptionFields();
  }

  // Watch for dynamically loaded documents/popups
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.addedNodes.length > 0) {
        upgradeDescriptionFields();
        break;
      }
    }
  });

  if (document.body) {
    observer.observe(document.body, { childList: true, subtree: true });
  } else {
    window.addEventListener('DOMContentLoaded', () => {
      observer.observe(document.body, { childList: true, subtree: true });
    });
  }
})();
