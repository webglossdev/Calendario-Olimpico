/* ═══════════════════════════════════════════════════════════════════════════
   Calendário Olímpico — privacidade.js (Student Trust Controls & LGPD Hub)
   Connects 3-state appearance radios, telemetry opt-out switch, JSON export,
   and local storage wipe confirmation <dialog>.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
    'use strict';

    const Shell = window.CalendarioShell;
    const Telemetry = window.CalendarioTelemetry;

    function syncThemeRadios() {
        const pref = Shell ? Shell.getThemePreference() : 'system';
        document.querySelectorAll('input[name="co-theme-choice"]').forEach(radio => {
            radio.checked = radio.value === pref;
        });
    }

    function syncTelemetryControls() {
        const cb = document.getElementById('toggle-telemetry-optout');
        const badge = document.getElementById('telemetry-status-badge');
        const optedOut = Telemetry && typeof Telemetry.isOptedOut === 'function'
            ? Telemetry.isOptedOut()
            : false;

        if (cb) cb.checked = optedOut;
        if (badge) {
            badge.textContent = optedOut ? 'Desativada neste navegador' : 'Ativa (Anonimizada)';
            badge.className = optedOut ? 'badge-pill badge-pill--gold' : 'badge-pill badge-pill--live';
        }
    }

    function updateLocalDataSummary() {
        const el = document.getElementById('local-data-summary');
        if (!el || !Shell) return;

        const favCount = Shell.getFavorites().length;
        const studiedCount = Shell.getStudiedSet().size;
        const eventCount = Telemetry ? Telemetry.getAllEvents().length : 0;
        el.textContent = `${favCount} competição(ões) na Minha Rota · ${studiedCount} materiais estudados · ${eventCount} eventos locais`;
    }

    function wipeAllLocalStudentData() {
        try {
            const toDelete = [];
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key && (key.startsWith('calolimpico_') || key.startsWith('co_'))) {
                    toDelete.push(key);
                }
            }
            toDelete.forEach(k => localStorage.removeItem(k));
        } catch (_) {}

        if (Shell) {
            Shell.setFavorites([]);
            Shell.saveStudentProfile({ nivel: 'Todas', interesse: 'Todas' });
            Shell.toast('Dados locais apagados com sucesso.', 'success');
        }
        window.dispatchEvent(new CustomEvent('co:studied-changed', { detail: { keys: [] } }));
        syncTelemetryControls();
        updateLocalDataSummary();
    }

    function bindEvents() {
        document.querySelectorAll('input[name="co-theme-choice"]').forEach(radio => {
            radio.addEventListener('change', () => {
                if (radio.checked && Shell) {
                    Shell.setThemePreference(radio.value);
                    Shell.toast(`Tema atualizado para ${radio.value === 'system' ? 'Sistema' : radio.value === 'dark' ? 'Escuro' : 'Claro'}.`, 'info');
                }
            });
        });

        window.addEventListener('co:theme-changed', syncThemeRadios);

        const optOutCb = document.getElementById('toggle-telemetry-optout');
        if (optOutCb) {
            optOutCb.addEventListener('change', () => {
                if (Telemetry && typeof Telemetry.setOptOut === 'function') {
                    const next = Telemetry.setOptOut(optOutCb.checked);
                    syncTelemetryControls();
                    if (Shell) {
                        Shell.toast(
                            next ? 'Telemetria pausada neste navegador.' : 'Telemetria anonimizada reativada.',
                            'info'
                        );
                    }
                }
            });
        }

        document.getElementById('btn-export-user-data')?.addEventListener('click', () => {
            if (Telemetry && typeof Telemetry.exportStudentWorkspaceJson === 'function') {
                Telemetry.exportStudentWorkspaceJson();
                if (Shell) Shell.toast('Arquivo JSON com seus dados locais exportado.', 'success');
            }
        });

        const wipeDialog = document.getElementById('clear-data-dialog');
        if (wipeDialog && Shell) {
            Shell.bindDialogAccessibility(wipeDialog);
            document.getElementById('btn-open-wipe-dialog')?.addEventListener('click', () => Shell.openDialog(wipeDialog));
            wipeDialog.querySelectorAll('[data-close-wipe]').forEach(btn => {
                btn.addEventListener('click', () => Shell.closeDialog(wipeDialog));
            });
            document.getElementById('btn-confirm-wipe-data')?.addEventListener('click', () => {
                wipeAllLocalStudentData();
                Shell.closeDialog(wipeDialog);
            });
        }

        window.addEventListener('co:favorites-changed', updateLocalDataSummary);
    }

    function bootPrivacidade() {
        syncThemeRadios();
        syncTelemetryControls();
        updateLocalDataSummary();
        bindEvents();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootPrivacidade);
    } else {
        bootPrivacidade();
    }
})();
