// ==UserScript==
// @name         OSCAR / Fax Provider Substring Search
// @namespace    GongOscar
// @description  Adds a fast substring search box above #otherFaxSelect (searches clinic name & fax number)
// @include      *ConsultationFormRequest.jsp*
// @grant        none
// @version      26.12.10.1
// ==/UserScript==


//Changelog
//26.12.10.0 first install. Gemeni assisted

(function() {
    'use strict';

    const TARGET_SELECT_ID = 'otherFaxSelect';
    const MAX_RENDERED_RESULTS = 500;

    function enhanceFaxDropdown(selectElement) {
        if (!selectElement || selectElement.dataset.searchableAttached) return;
        selectElement.dataset.searchableAttached = "true";

        // 1. Cache options, deduplicate exact matches, and index both text + fax number
        const seen = new Set();
        const defaultOption = { value: '', text: '-Select additional fax recipients-' };
        const cachedOptions = [];

        Array.from(selectElement.options).forEach((opt, index) => {
            if (index === 0 && opt.value === '') {
                defaultOption.text = opt.text;
                return;
            }
            const cleanText = opt.text.trim();
            const uniqueKey = `${opt.value}|${cleanText}`;

            if (!seen.has(uniqueKey)) {
                seen.add(uniqueKey);
                cachedOptions.push({
                    value: opt.value,
                    text: opt.text,
                    // Searchable string includes both clinic name and fax number
                    searchBlob: `${cleanText} ${opt.value}`.toLowerCase()
                });
            }
        });

        // 2. Create the search input
        const searchInput = document.createElement('input');
        searchInput.type = 'text';
        searchInput.placeholder = `🔍 Filter ${cachedOptions.length} providers (name or fax #)...`;

        Object.assign(searchInput.style, {
            display: 'block',
            width: '100%',
            minWidth: '260px',
            boxSizing: 'border-box',
            marginBottom: '4px',
            padding: '4px 6px',
            fontSize: '12px',
            border: '1px solid #666',
            borderRadius: '3px',
            backgroundColor: '#fffff0', // Subtle tint so it stands out in dense EMR tables
            color: '#000'
        });

        // Insert right above <select id="otherFaxSelect"> inside the <td class="tite3">
        selectElement.parentNode.insertBefore(searchInput, selectElement);

        // 3. Filter handler
        let debounceTimer;
        searchInput.addEventListener('input', function() {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => {
                const query = this.value.toLowerCase().trim();

                // Clear dropdown
                selectElement.innerHTML = '';
                const fragment = document.createDocumentFragment();

                // Filter matches
                let matches;
                if (query === '') {
                    matches = cachedOptions;
                } else {
                    const terms = query.split(/\s+/);
                    matches = cachedOptions.filter(opt =>
                        terms.every(term => opt.searchBlob.includes(term))
                    );
                }

                // Always keep the neutral default prompt at index 0 so EMR onchange handlers don't misfire while typing
                const promptOpt = document.createElement('option');
                promptOpt.value = defaultOption.value;
                promptOpt.text = query === ''
                    ? defaultOption.text
                    : `-- ${matches.length} match${matches.length === 1 ? '' : 'es'} found (select below) --`;
                fragment.appendChild(promptOpt);

                // Populate matches (capped at 500 for instant rendering)
                const limit = Math.min(matches.length, MAX_RENDERED_RESULTS);
                for (let i = 0; i < limit; i++) {
                    const optData = matches[i];
                    const option = document.createElement('option');
                    option.value = optData.value;
                    option.text = optData.text;
                    fragment.appendChild(option);
                }

                if (matches.length > MAX_RENDERED_RESULTS) {
                    const notice = document.createElement('option');
                    notice.disabled = true;
                    notice.text = `--- Showing first ${MAX_RENDERED_RESULTS} of ${matches.length}. Type more to narrow down ---`;
                    fragment.appendChild(notice);
                }

                selectElement.appendChild(fragment);
                selectElement.selectedIndex = 0;
            }, 120);
        });

        // Optional shortcut: Pressing Enter in the search box focuses the dropdown and opens/selects the first match
        searchInput.addEventListener('keydown', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                if (selectElement.options.length > 1) {
                    selectElement.selectedIndex = 1;
                    selectElement.focus();
                    selectElement.dispatchEvent(new Event('change', { bubbles: true }));
                }
            }
        });
    }

    // Run immediately if present, and watch in case the form loads dynamically
    function init() {
        const target = document.getElementById(TARGET_SELECT_ID);
        if (target && target.options.length > 1) {
            enhanceFaxDropdown(target);
        }
    }

    const observer = new MutationObserver(() => init());
    init();
    observer.observe(document.body, { childList: true, subtree: true });
})();
