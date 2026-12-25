(function () {
    'use strict';
    try {
        var t = localStorage.getItem('co-theme');
        if (t === 'light' || t === 'dark') {
            document.documentElement.dataset.theme = t;
            var meta = document.querySelector('meta[name="color-scheme"]');
            if (meta) meta.content = t;
        }
    } catch (_err) {
        /* localStorage indisponível */
    }
})();
