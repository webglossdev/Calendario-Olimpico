/* ═══════════════════════════════════════════════════════════════════════════
   Calendário Olímpico — Privacidade e Aparência
   Vanilla JS · Zero Dependencies · Strict XSS Hygiene · GNU AGPLv3
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
    'use strict';

    const STORAGE_KEYS = ['co-rota', 'co-study-progress', 'co-theme', 'co-compare'];

    function syncThemeButtons() {
        const current = Shell.getTheme();
        document.querySelectorAll('[data-theme-choice]').forEach((btn) => {
            btn.setAttribute('aria-pressed', btn.dataset.themeChoice === current ? 'true' : 'false');
        });
    }

    function syncDataCounts() {
        const rota = Shell.getRota();
        const progress = Shell.getProgress();
        const doneCount = Object.keys(progress || {}).length;

        const rotaEl = document.getElementById('data-rota-count');
        const progEl = document.getElementById('data-progress-count');
        if (rotaEl) {
            rotaEl.textContent = rota.length === 1 ? '1 salva' : `${rota.length} salvas`;
        }
        if (progEl) {
            progEl.textContent = doneCount === 1 ? '1 concluído' : `${doneCount} concluídos`;
        }
    }

    function exportLocalData() {
        const payload = {
            exportado_em: new Date().toISOString(),
            projeto: 'Calendário Olímpico',
            'co-rota': Shell.getRota(),
            'co-study-progress': Shell.getProgress(),
            'co-theme': Shell.getTheme()
        };

        const json = JSON.stringify(payload, null, 2);
        const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'calendario-olimpico-meus-dados.json';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        Shell.toast('Arquivo .json baixado com sua lista e progresso.');
    }

    function wipeLocalData() {
        if (typeof Shell.wipeAll === 'function') {
            Shell.wipeAll();
        } else {
            try {
                STORAGE_KEYS.forEach((key) => window.localStorage.removeItem(key));
            } catch (_err) {
                /* storage unavailable */
            }
            Shell.setTheme('system');
            if (typeof Shell.clearCompare === 'function') {
                Shell.clearCompare();
            }
            document.dispatchEvent(new CustomEvent('co:rota-change', { detail: { rota: [], count: 0 } }));
            document.dispatchEvent(new CustomEvent('co:progress-change', { detail: { key: '', done: false, progress: {} } }));
        }
        syncThemeButtons();
        syncDataCounts();

        document.querySelectorAll('[data-rota-count]').forEach((el) => {
            el.textContent = '0';
        });
        document.querySelectorAll('[data-rota-badge-text]').forEach((el) => {
            el.textContent = 'Minha Rota (0)';
        });

        Shell.toast('Dados salvos neste navegador foram apagados.');
    }

    function init() {
        if (!window.Shell) return;

        syncThemeButtons();
        syncDataCounts();

        document.querySelectorAll('[data-theme-choice]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const mode = btn.dataset.themeChoice || 'system';
                Shell.setTheme(mode);
                syncThemeButtons();
                const labels = { system: 'Sistema (padrão)', light: 'Claro', dark: 'Escuro' };
                Shell.toast(`Tema alterado para ${labels[mode] || mode}.`);
            });
        });

        document.getElementById('export-data-btn')?.addEventListener('click', exportLocalData);

        const dialog = document.getElementById('wipe-confirm-dialog');
        const wipeTrigger = document.getElementById('wipe-data-btn');
        let lastWipeTrigger = null;

        wipeTrigger?.addEventListener('click', () => {
            if (dialog && typeof dialog.showModal === 'function') {
                lastWipeTrigger = document.activeElement || wipeTrigger;
                dialog.showModal();
            }
        });

        dialog?.addEventListener('close', () => {
            if (lastWipeTrigger && lastWipeTrigger.isConnected) {
                lastWipeTrigger.focus();
            } else {
                wipeTrigger?.focus();
            }
            lastWipeTrigger = null;
        });

        dialog?.querySelectorAll('[data-close-wipe]').forEach((btn) => {
            btn.addEventListener('click', () => dialog.close());
        });

        dialog?.addEventListener('click', (e) => {
            if (e.target === dialog) dialog.close();
        });

        document.getElementById('confirm-wipe-btn')?.addEventListener('click', () => {
            wipeLocalData();
            dialog?.close();
        });

        document.addEventListener('co:theme-change', syncThemeButtons);
        document.addEventListener('co:rota-change', syncDataCounts);
        document.addEventListener('co:progress-change', syncDataCounts);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
