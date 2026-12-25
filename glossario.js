(function () {
    'use strict';

    function norm(s) {
        return String(s || '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .trim();
    }

    document.addEventListener('DOMContentLoaded', function () {
        var input = document.getElementById('glossary-search');
        var clearBtn = document.getElementById('glossary-clear');
        var resetBtn = document.getElementById('glossary-empty-reset');
        var countEl = document.getElementById('glossary-count');
        var emptyEl = document.getElementById('glossary-empty');
        var cards = Array.prototype.slice.call(document.querySelectorAll('#glossary-grid .glossary-card'));

        function filter() {
            var q = norm(input ? input.value : '');
            var visible = 0;
            cards.forEach(function (card) {
                var hay = norm((card.getAttribute('data-term') || '') + ' ' + card.textContent);
                var match = !q || hay.indexOf(q) !== -1;
                card.hidden = !match;
                if (match) visible += 1;
            });
            if (countEl) countEl.textContent = visible === 1 ? '1 termo' : visible + ' termos';
            if (emptyEl) emptyEl.hidden = visible > 0;
        }

        function clear() {
            if (input) input.value = '';
            filter();
            if (input) input.focus();
        }

        if (input) input.addEventListener('input', filter);
        if (clearBtn) clearBtn.addEventListener('click', clear);
        if (resetBtn) resetBtn.addEventListener('click', clear);
    });
})();
