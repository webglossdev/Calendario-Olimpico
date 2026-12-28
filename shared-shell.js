/* ═══════════════════════════════════════════════════════════════════════════
   Calendário Olímpico — Shared Shell & Client State (Bento Season Pass)
   Vanilla JS · Zero Dependencies · Strict XSS Hygiene · GNU AGPLv3
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
    'use strict';

    const KEYS = {
        theme: 'co-theme',
        rota: 'co-rota',
        compare: 'co-compare',
        progress: 'co-study-progress'
    };

    const MAX_COMPARE = 3;

    const NAV_ITEMS = [
        { page: 'explorar', href: 'index.html', label: 'Explorar', icon: 'search' },
        { page: 'calendario', href: 'calendario.html', label: 'Datas', icon: 'calendar' },
        { page: 'provas', href: 'provas.html', label: 'Provas', icon: 'book' },
        { page: 'programas', href: 'programas.html', label: 'Bolsas', icon: 'trophy' }
    ];

    const PAGE_ALIASES = {
        home: 'explorar',
        index: 'explorar',
        explorar: 'explorar',
        calendario: 'calendario',
        datas: 'calendario',
        provas: 'provas',
        programas: 'programas',
        bolsas: 'programas',
        glossario: 'glossario',
        privacidade: 'privacidade'
    };

    const THEME_META = {
        system: { label: 'Sistema', icon: 'monitor', colorScheme: 'light dark' },
        light: { label: 'Claro', icon: 'sun', colorScheme: 'light' },
        dark: { label: 'Escuro', icon: 'moon', colorScheme: 'dark' }
    };

    const MONTHS_PT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

    // ─── Pure Utilities ──────────────────────────────────────────────────────
    function escapeHtml(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function safeUrl(url) {
        const raw = String(url || '').trim();
        if (!raw) return '#';
        try {
            const parsed = new URL(raw, window.location.origin);
            if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
                return parsed.href;
            }
        } catch (_err) {
            return '#';
        }
        return '#';
    }

    function normalize(str) {
        return String(str ?? '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .trim();
    }

    function readJson(key, fallback) {
        try {
            const raw = window.localStorage.getItem(key);
            if (!raw) return fallback;
            const parsed = JSON.parse(raw);
            return parsed ?? fallback;
        } catch (_err) {
            return fallback;
        }
    }

    function writeJson(key, value) {
        try {
            window.localStorage.setItem(key, JSON.stringify(value));
        } catch (_err) {
            /* storage disabled or full */
        }
    }

    function icon(name, cls) {
        const classes = cls ? `icon ${escapeHtml(cls)}` : 'icon';
        return `<svg class="${classes}" aria-hidden="true" focusable="false"><use href="#i-${escapeHtml(name)}"></use></svg>`;
    }

    function getData() {
        return Array.isArray(window.OLIMPIADAS_DATA) ? window.OLIMPIADAS_DATA : [];
    }

    function getPrograms() {
        return Array.isArray(window.PROGRAMAS_CIENTIFICOS_DATA) ? window.PROGRAMAS_CIENTIFICOS_DATA : [];
    }

    function findItem(sigla) {
        const target = normalize(sigla);
        return getData().find((item) => normalize(item.sigla) === target || normalize(item.id) === target) || null;
    }

    function detectActivePage() {
        const bodyPage = normalize(document.body && document.body.dataset ? document.body.dataset.page : '');
        if (bodyPage && PAGE_ALIASES[bodyPage]) return PAGE_ALIASES[bodyPage];
        const file = normalize((window.location.pathname || '').split('/').pop() || 'index.html');
        if (file.includes('calendario')) return 'calendario';
        if (file.includes('provas')) return 'provas';
        if (file.includes('programas')) return 'programas';
        if (file.includes('glossario')) return 'glossario';
        if (file.includes('privacidade')) return 'privacidade';
        return 'explorar';
    }

    // ─── SVG Sprite Injection ────────────────────────────────────────────────
    function injectSvgSprite() {
        if (document.getElementById('co-svg-sprite')) return;
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.id = 'co-svg-sprite';
        svg.setAttribute('aria-hidden', 'true');
        svg.setAttribute('focusable', 'false');
        svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none;';
        svg.innerHTML = [
            '<symbol id="i-star" viewBox="0 0 24 24"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.8z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></symbol>',
            '<symbol id="i-search" viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15 15l5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></symbol>',
            '<symbol id="i-calendar" viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15.5" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3.5 10h17M8 3v4M16 3v4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol>',
            '<symbol id="i-book" viewBox="0 0 24 24"><path d="M4.5 5.5A2.5 2.5 0 0 1 7 3h12.5v16H7a2.5 2.5 0 0 0-2.5 2.5V5.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M4.5 19A2.5 2.5 0 0 1 7 16.5h12.5" fill="none" stroke="currentColor" stroke-width="1.8"/></symbol>',
            '<symbol id="i-school" viewBox="0 0 24 24"><path d="M3 9.5L12 4l9 5.5-9 5.5-9-5.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M6.5 12v5.5c0 1.4 2.5 2.5 5.5 2.5s5.5-1.1 5.5-2.5V12M21 9.5V15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol>',
            '<symbol id="i-bookmark" viewBox="0 0 24 24"><path d="M6.5 4.5h11a1 1 0 0 1 1 1V20l-6.5-4-6.5 4V5.5a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></symbol>',
            '<symbol id="i-bookmark-filled" viewBox="0 0 24 24"><path d="M6.5 4.5h11a1 1 0 0 1 1 1V20l-6.5-4-6.5 4V5.5a1 1 0 0 1 1-1z" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></symbol>',
            '<symbol id="i-whatsapp" viewBox="0 0 24 24"><path d="M12 3.5a8.5 8.5 0 0 0-7.4 12.7L3.5 20.5l4.5-1.1A8.5 8.5 0 1 0 12 3.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9.4 8.9c.2-.4.5-.4.7-.4h.5c.2 0 .4.1.5.4l.7 1.6c.1.2.1.4 0 .6l-.5.6c-.1.1-.1.3 0 .5a6.6 6.6 0 0 0 2.7 2.4c.2.1.4.1.5-.1l.6-.6c.2-.2.4-.2.6-.1l1.5.7c.2.1.3.3.3.5 0 .4-.3 1.2-1 1.6-.6.3-1.5.4-3-.2a9.8 9.8 0 0 1-4.3-4c-.7-1.1-.8-2.2-.3-3.1z" fill="currentColor"/></symbol>',
            '<symbol id="i-print" viewBox="0 0 24 24"><path d="M7 8V3.5h10V8M7 17H5a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><rect x="7" y="14" width="10" height="6.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="17.5" cy="11.5" r="1" fill="currentColor"/></symbol>',
            '<symbol id="i-download" viewBox="0 0 24 24"><path d="M12 3.5v12m0 0l-4-4m4 4l4-4M4 17.5v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></symbol>',
            '<symbol id="i-external" viewBox="0 0 24 24"><path d="M14 4.5h5.5V10M19.5 4.5L11 13M18 14v4.5a1 1 0 0 1-1 1H5.5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1H10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></symbol>',
            '<symbol id="i-close" viewBox="0 0 24 24"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></symbol>',
            '<symbol id="i-trash" viewBox="0 0 24 24"><path d="M4 6.5h16M18.5 6.5v13a1.5 1.5 0 0 1-1.5 1.5H7a1.5 1.5 0 0 1-1.5-1.5v-13M9 6.5V4.5h6v2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></symbol>',
            '<symbol id="i-undo" viewBox="0 0 24 24"><path d="M8.5 7.5L4 12l4.5 4.5M4.5 12h9.5a5 5 0 0 1 0 10h-2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></symbol>',
            '<symbol id="i-sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol>',
            '<symbol id="i-moon" viewBox="0 0 24 24"><path d="M20.2 14.4A8.5 8.5 0 0 1 9.6 3.8a8.5 8.5 0 1 0 10.6 10.6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></symbol>',
            '<symbol id="i-monitor" viewBox="0 0 24 24"><rect x="3" y="4.5" width="18" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8.5 20h7M12 16.5V20" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol>',
            '<symbol id="i-check" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5 9.5-10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></symbol>',
            '<symbol id="i-alert" viewBox="0 0 24 24"><path d="M12 4L2.8 19.5h18.4L12 4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 9.5v4.5M12 16.8v.2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></symbol>',
            '<symbol id="i-info" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 11v5M12 8v.2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></symbol>',
            '<symbol id="i-users" viewBox="0 0 24 24"><circle cx="9" cy="8.5" r="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3.5 19c0-3 2.5-5 5.5-5s5.5 2 5.5 5M16 11a2.5 2.5 0 1 0 0-5M17.5 14.3c1.8.6 3 2.2 3 4.7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol>',
            '<symbol id="i-user" viewBox="0 0 24 24"><circle cx="12" cy="8.5" r="3.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M5 19.5c0-3.3 3.1-5.5 7-5.5s7 2.2 7 5.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol>',
            '<symbol id="i-compare" viewBox="0 0 24 24"><path d="M8 4v16M4 8h8M4 16h8M16 4v16M12 12h8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol>',
            '<symbol id="i-chevron-right" viewBox="0 0 24 24"><path d="M9.5 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></symbol>',
            '<symbol id="i-chevron-down" viewBox="0 0 24 24"><path d="M6 9.5l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></symbol>',
            '<symbol id="i-help" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M9.5 9.5a2.5 2.5 0 0 1 4.9.8c0 1.7-2.4 2-2.4 3.4M12 16.8v.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol>',
            '<symbol id="i-shield" viewBox="0 0 24 24"><path d="M12 3l7 3v5.5c0 4.8-3 8.9-7 10-4-1.1-7-5.2-7-10V6l7-3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9.5 12l1.8 1.8 3.7-3.7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></symbol>',
            '<symbol id="i-github" viewBox="0 0 24 24"><path d="M12 2.8a9.2 9.2 0 0 0-2.9 17.9c.5.1.6-.2.6-.5v-1.7c-2.6.6-3.1-1.1-3.1-1.1-.4-1.1-1-1.4-1-1.4-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .8 1.5 2.2 1 2.7.8.1-.6.3-1 .6-1.3-2-.2-4.2-1-4.2-4.5 0-1 .4-1.8 1-2.5-.1-.2-.4-1.2.1-2.5 0 0 .8-.2 2.5 1a8.5 8.5 0 0 1 4.6 0c1.7-1.2 2.5-1 2.5-1 .5 1.3.2 2.3.1 2.5.6.7 1 1.5 1 2.5 0 3.5-2.2 4.3-4.2 4.5.3.3.6.8.6 1.7v2.5c0 .3.2.6.6.5A9.2 9.2 0 0 0 12 2.8z" fill="currentColor"/></symbol>',
            '<symbol id="i-arrow-right" viewBox="0 0 24 24"><path d="M5 12h14M13.5 6.5L19 12l-5.5 5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></symbol>',
            '<symbol id="i-trophy" viewBox="0 0 24 24"><path d="M7 4h10v5a5 5 0 0 1-10 0V4z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M17 6h3a2 2 0 0 1 2 2v1a4 4 0 0 1-4 4h-1M7 6H4a2 2 0 0 0-2 2v1a4 4 0 0 0 4 4h1M12 14v4M9 20h6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol>',
            '<symbol id="i-sparkles" viewBox="0 0 24 24"><path d="M12 3.5c.6 4.4 2.1 5.9 6.5 6.5-4.4.6-5.9 2.1-6.5 6.5-.6-4.4-2.1-5.9-6.5-6.5 4.4-.6 5.9-2.1 6.5-6.5zM18.5 15.5c.3 1.9.9 2.5 2.8 2.8-1.9.3-2.5.9-2.8 2.8-.3-1.9-.9-2.5-2.8-2.8 1.9-.3 2.5-.9 2.8-2.8z" fill="currentColor"/></symbol>'
        ].join('');
        document.body.prepend(svg);
    }

    // ─── Theme Controller ────────────────────────────────────────────────────
    function getTheme() {
        try {
            const saved = window.localStorage.getItem(KEYS.theme);
            if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
        } catch (_err) {
            /* ignore */
        }
        return 'system';
    }

    function applyTheme(mode) {
        const valid = THEME_META[mode] ? mode : 'system';
        const root = document.documentElement;
        if (valid === 'system') {
            root.removeAttribute('data-theme');
        } else {
            root.setAttribute('data-theme', valid);
        }

        let meta = document.querySelector('meta[name="color-scheme"]');
        if (!meta) {
            meta = document.createElement('meta');
            meta.name = 'color-scheme';
            document.head.appendChild(meta);
        }
        meta.content = THEME_META[valid].colorScheme;

        document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
            const info = THEME_META[valid];
            btn.setAttribute('aria-label', `Tema: ${info.label}. Clique para alternar.`);
            btn.setAttribute('title', `Tema: ${info.label}`);
            btn.innerHTML = `${icon(info.icon, 'icon--sm')}<span class="theme-btn__label">${escapeHtml(info.label)}</span>`;
        });
    }

    function setTheme(mode) {
        const valid = THEME_META[mode] ? mode : 'system';
        try {
            window.localStorage.setItem(KEYS.theme, valid);
        } catch (_err) {
            /* ignore */
        }
        applyTheme(valid);
        document.dispatchEvent(new CustomEvent('co:theme-change', { detail: { theme: valid } }));
    }

    function cycleTheme() {
        const current = getTheme();
        const order = ['system', 'light', 'dark'];
        const next = order[(order.indexOf(current) + 1) % order.length];
        setTheme(next);
    }

    // ─── Toast Notification (aria-live="polite") ─────────────────────────────
    let toastTimeout = null;
    let toastExitTimeout = null;

    function ensureToastContainer() {
        let container = document.getElementById('co-toast-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'co-toast-container';
            container.className = 'toast-container';
            container.setAttribute('aria-live', 'polite');
            container.setAttribute('aria-atomic', 'true');
            document.body.appendChild(container);
        }
        return container;
    }

    function dismissToast(el) {
        if (!el || !el.parentNode) return;
        const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reduceMotion) {
            el.remove();
            return;
        }
        el.classList.add('is-leaving');
        if (toastExitTimeout) clearTimeout(toastExitTimeout);
        toastExitTimeout = setTimeout(() => {
            if (el.parentNode) el.remove();
        }, 170);
    }

    function toast(message, actionLabel, onAction) {
        const container = ensureToastContainer();
        if (toastTimeout) clearTimeout(toastTimeout);
        if (toastExitTimeout) clearTimeout(toastExitTimeout);
        container.innerHTML = '';

        const el = document.createElement('div');
        el.className = 'toast';
        el.setAttribute('role', 'status');

        const msg = document.createElement('span');
        msg.textContent = String(message || '');
        el.appendChild(msg);

        if (actionLabel && typeof onAction === 'function') {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'toast__action';
            btn.textContent = actionLabel;
            btn.addEventListener('click', () => {
                onAction();
                dismissToast(el);
            });
            el.appendChild(btn);
        }

        container.appendChild(el);
        toastTimeout = setTimeout(() => {
            dismissToast(el);
        }, actionLabel ? 5500 : 3200);
    }

    // ─── Minha Rota Store ────────────────────────────────────────────────────
    function getRota() {
        const raw = readJson(KEYS.rota, []);
        if (!Array.isArray(raw)) return [];
        const seen = new Set();
        return raw.filter((s) => {
            const k = String(s || '').trim().toUpperCase();
            if (!k || seen.has(k)) return false;
            seen.add(k);
            return true;
        });
    }

    function syncRotaBadges() {
        const count = getRota().length;
        document.querySelectorAll('[data-rota-count]').forEach((el) => {
            el.textContent = String(count);
        });
        document.querySelectorAll('[data-rota-badge-text]').forEach((el) => {
            el.textContent = `Minha Rota (${count})`;
        });
        document.querySelectorAll('[data-open-rota]').forEach((el) => {
            const label = count === 1
                ? 'Abrir Minha Rota (1 salva)'
                : `Abrir Minha Rota (${count} salvas)`;
            el.setAttribute('aria-label', label);
        });
    }

    function dispatchRotaChange(siglas) {
        syncRotaBadges();
        document.dispatchEvent(new CustomEvent('co:rota-change', { detail: { rota: siglas, count: siglas.length } }));
    }

    function isSaved(sigla) {
        const target = String(sigla || '').trim().toUpperCase();
        return getRota().some((s) => s.toUpperCase() === target);
    }

    function addRota(sigla) {
        const clean = String(sigla || '').trim().toUpperCase();
        if (!clean) return false;
        const list = getRota();
        if (list.includes(clean)) return true;
        list.push(clean);
        writeJson(KEYS.rota, list);
        dispatchRotaChange(list);
        toast(`${clean} salva na Minha Rota.`);
        return true;
    }

    function removeRota(sigla) {
        const clean = String(sigla || '').trim().toUpperCase();
        const prev = getRota();
        if (!prev.includes(clean)) return false;
        const next = prev.filter((s) => s !== clean);
        writeJson(KEYS.rota, next);
        dispatchRotaChange(next);
        toast(`${clean} removida da Minha Rota.`, 'Desfazer', () => {
            const current = getRota();
            if (!current.includes(clean)) {
                current.push(clean);
                writeJson(KEYS.rota, current);
                dispatchRotaChange(current);
                if (document.getElementById('route-drawer')?.open) renderRouteDrawerContent();
            }
        });
        return false;
    }

    function toggleRota(sigla) {
        return isSaved(sigla) ? removeRota(sigla) : addRota(sigla);
    }

    // ─── Compare Store (max 3) ───────────────────────────────────────────────
    function getCompare() {
        const raw = readJson(KEYS.compare, []);
        if (!Array.isArray(raw)) return [];
        return raw.slice(0, MAX_COMPARE).map((s) => String(s || '').trim().toUpperCase()).filter(Boolean);
    }

    function renderCompareTray() {
        let tray = document.getElementById('co-compare-tray');
        const list = getCompare();
        if (!list.length) {
            if (tray) tray.remove();
            return;
        }
        if (!tray) {
            tray = document.createElement('div');
            tray.id = 'co-compare-tray';
            tray.className = 'compare-tray no-print';
            tray.setAttribute('role', 'region');
            tray.setAttribute('aria-label', 'Comparar olimpíadas selecionadas');
            document.body.appendChild(tray);
        }

        const chipsHtml = list.map((sigla) => (
            `<span class="badge badge--cobalt" style="padding:0 0 0 10px;gap:2px;">${escapeHtml(sigla)} <button type="button" class="icon-btn" style="min-width:var(--tap-min);min-height:var(--tap-min);" data-compare-remove="${escapeHtml(sigla)}" aria-label="Remover ${escapeHtml(sigla)} da comparação">${icon('close', 'icon--sm')}</button></span>`
        )).join('');

        tray.innerHTML = `
            <div class="compare-tray__items">
                <strong style="font-size:var(--text-xs);margin-right:4px;">Comparar (${list.length}/${MAX_COMPARE}):</strong>
                ${chipsHtml}
            </div>
            <div class="compare-tray__actions">
                <button type="button" class="btn btn--ghost btn--sm" data-compare-clear>Limpar</button>
                <button type="button" class="btn btn--primary btn--sm" data-compare-open>${icon('compare', 'icon--sm')} Comparar agora</button>
            </div>
        `;

        tray.querySelectorAll('[data-compare-remove]').forEach((btn, idx) => {
            btn.addEventListener('click', () => {
                toggleCompare(btn.dataset.compareRemove);
                const nextTray = document.getElementById('co-compare-tray');
                if (nextTray) {
                    const remaining = nextTray.querySelectorAll('[data-compare-remove]');
                    const target = remaining[Math.min(idx, remaining.length - 1)] || nextTray.querySelector('[data-compare-open]');
                    if (target) target.focus();
                } else {
                    document.getElementById('main-content')?.focus({ preventScroll: true });
                }
            });
        });
        tray.querySelector('[data-compare-clear]')?.addEventListener('click', () => {
            clearCompare();
            document.getElementById('main-content')?.focus({ preventScroll: true });
        });
        tray.querySelector('[data-compare-open]')?.addEventListener('click', openCompareModal);
    }

    function toggleCompare(sigla) {
        const clean = String(sigla || '').trim().toUpperCase();
        if (!clean) return false;
        let list = getCompare();
        if (list.includes(clean)) {
            list = list.filter((s) => s !== clean);
            writeJson(KEYS.compare, list);
            renderCompareTray();
            document.dispatchEvent(new CustomEvent('co:compare-change', { detail: { compare: list } }));
            return false;
        }
        if (list.length >= MAX_COMPARE) {
            toast(`Você pode comparar até ${MAX_COMPARE} olimpíadas por vez.`);
            return false;
        }
        list.push(clean);
        writeJson(KEYS.compare, list);
        renderCompareTray();
        document.dispatchEvent(new CustomEvent('co:compare-change', { detail: { compare: list } }));
        return true;
    }

    function clearCompare() {
        writeJson(KEYS.compare, []);
        renderCompareTray();
        document.dispatchEvent(new CustomEvent('co:compare-change', { detail: { compare: [] } }));
    }

    // ─── Study Progress Store ────────────────────────────────────────────────
    function getProgress() {
        const raw = readJson(KEYS.progress, {});
        return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    }

    function toggleStudyItem(key) {
        const k = String(key || '').trim();
        if (!k) return false;
        const progress = getProgress();
        if (progress[k]) {
            delete progress[k];
        } else {
            progress[k] = Date.now();
        }
        writeJson(KEYS.progress, progress);
        document.dispatchEvent(new CustomEvent('co:progress-change', { detail: { key: k, done: Boolean(progress[k]), progress } }));
        return Boolean(progress[k]);
    }

    // ─── Date & Status Helpers ───────────────────────────────────────────────
    function parseIsoDate(iso) {
        const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (!m) return null;
        return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    }

    function formatDateBR(iso) {
        const d = parseIsoDate(iso);
        if (!d) return String(iso || '');
        const dd = String(d.getDate()).padStart(2, '0');
        const mm = MONTHS_PT[d.getMonth()];
        const yyyy = d.getFullYear();
        return `${dd} ${mm} ${yyyy}`;
    }

    function getStatus(item) {
        const events = Array.isArray(item?.eventos) ? item.eventos : [];
        if (!events.length) {
            return { code: 'prep', label: 'Planejamento 2027 · Ref. 2026', tone: 'cobalt' };
        }

        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const msDay = 86400000;

        let anyFuture = false;
        let openInscription = null;
        let closingSoon = null;

        events.forEach((ev) => {
            const start = parseIsoDate(ev['data-i'] || ev.data);
            const end = parseIsoDate(ev['data-f'] || ev['data-i'] || ev.data);
            if (!start || !end) return;

            if (end >= today) anyFuture = true;

            const isInsc = normalize(ev.tipo).includes('inscricao');
            if (isInsc && today >= start && today <= end) {
                const daysLeft = Math.ceil((end - today) / msDay);
                if (daysLeft <= 10) {
                    closingSoon = daysLeft;
                } else {
                    openInscription = daysLeft;
                }
            }
        });

        if (closingSoon !== null) {
            const label = closingSoon <= 0 ? 'Encerra hoje' : `Encerra em ${closingSoon} dia${closingSoon > 1 ? 's' : ''}`;
            return { code: 'closing', label, tone: 'amber' };
        }
        if (openInscription !== null) {
            return { code: 'open', label: 'Inscrições abertas', tone: 'emerald' };
        }
        if (!anyFuture) {
            return { code: 'prep', label: 'Planejamento 2027 · Ref. 2026', tone: 'cobalt' };
        }
        return { code: 'ended', label: 'Em andamento', tone: 'neutral' };
    }

    // ─── Eligibility & School-Type Rules ─────────────────────────────────────
    function isTeamCompetition(item) {
        if (item?.equipe === true || item?.participacao === 'equipe') return true;
        const txt = normalize(`${item?.sigla || ''} ${item?.como_funciona?.formato || ''} ${item?.descricao || ''}`);
        if (['ONHB', 'OBR', 'IYPT', 'OBSMA', 'TBC', 'OBRAC'].includes(String(item?.sigla || '').toUpperCase())) return true;
        return txt.includes('em equipe') || txt.includes('trios') || txt.includes('equipes de');
    }

    function getEligibility(item, gradeKey, schoolType) {
        const sigla = String(item?.sigla || '').toUpperCase();
        const grade = normalize(gradeKey);
        const school = normalize(schoolType || 'publica');
        const niveis = (item?.nivel_escolar || []).map((n) => normalize(n)).join(' ');
        const custo = String(item?.como_funciona?.custo || item?.custo || '');
        const incentivo = String(item?.incentivo || '');

        let ok = true;
        let reason = 'Compatível com a série selecionada.';
        let alternatives = [];

        if (grade.includes('fund1') || grade.includes('fundamental i') || grade.includes('fundamental 1') || grade === '1-5') {
            const acceptsFund1 = niveis.includes('fundamental i') || niveis.includes('fundamental 1') || ['OBA', 'CANGURU', 'OBR', 'OBMEP MIRIM'].includes(sigla);
            if (!acceptsFund1) {
                ok = false;
                if (sigla === 'OBMEP') {
                    reason = 'A OBMEP regular aceita a partir do 6º ano (Fundamental II).';
                    alternatives = ['OBMEP Mirim', 'OBA'];
                } else {
                    reason = 'Esta olimpíada é voltada para séries a partir do 6º ano ou Ensino Médio.';
                    alternatives = ['OBA', 'CANGURU'];
                }
            }
        } else if (grade.includes('fund2') || grade.includes('fundamental ii') || grade.includes('fundamental 2') || grade === '6-9') {
            if (!niveis.includes('fundamental') && niveis.includes('medio')) {
                ok = false;
                reason = 'Esta edição costuma ser restrita ao Ensino Médio.';
                alternatives = ['OBMEP', 'ONC', 'OBA'];
            }
        } else if (grade.includes('medio') || grade === 'em') {
            if (niveis && !niveis.includes('medio') && niveis.includes('fundamental')) {
                ok = false;
                reason = 'Voltada principalmente para o Ensino Fundamental.';
                alternatives = ['OBMEP', 'OBF', 'OBI'];
            }
        }

        let feeNote = custo || 'Consulte o regulamento oficial sobre eventuais taxas.';
        let stipendNote = '';

        if (sigla === 'OBMEP') {
            if (school.includes('particular') || school.includes('privada')) {
                feeNote = 'Escola particular: a escola paga uma taxa simbólica por faixa de alunos (isenção para bolsistas conforme o edital).';
                stipendNote = 'Atenção: a bolsa PIC Jr. (R$ 300/mês) do CNPq é apenas para estudantes de escola pública. Alunos de escola particular podem participar das aulas do PIC sem bolsa e concorrer às medalhas e vagas olímpicas.';
            } else {
                feeNote = '100% gratuita para estudantes de escolas públicas.';
                stipendNote = 'Medalhistas nacionais de escola pública podem receber a bolsa PIC Jr. de R$ 300/mês (CNPq), conforme o edital.';
            }
        } else if (school.includes('particular') || school.includes('privada')) {
            if (normalize(custo).includes('taxa') || normalize(custo).includes('paga')) {
                feeNote = `Escola particular: ${custo}`;
            } else if (normalize(incentivo).includes('escola publica') || normalize(incentivo).includes('escolas publicas')) {
                stipendNote = 'Verifique no edital se eventuais bolsas financeiras (como PIC Jr.) são restritas a escolas públicas.';
            }
        }

        return { ok, reason, feeNote, stipendNote, alternatives };
    }

    // ─── ICS Calendar Export (RFC 5545) ──────────────────────────────────────
    function escapeIcs(text) {
        return String(text ?? '')
            .replace(/\\/g, '\\\\')
            .replace(/;/g, '\\;')
            .replace(/,/g, '\\,')
            .replace(/\r?\n/g, '\\n');
    }

    function isoToIcsDate(iso) {
        const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (!m) return null;
        return `${m[1]}${m[2]}${m[3]}`;
    }

    function addOneDayIcs(iso) {
        const d = parseIsoDate(iso);
        if (!d) return null;
        d.setDate(d.getDate() + 1);
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}${m}${day}`;
    }

    function buildIcs(items) {
        const list = Array.isArray(items) ? items : [];
        const lines = [
            'BEGIN:VCALENDAR',
            'VERSION:2.0',
            'PRODID:-//Calendario Olimpico//Minha Rota//PT-BR',
            'CALSCALE:GREGORIAN',
            'METHOD:PUBLISH',
            'X-WR-CALNAME:Calendário Olímpico — Minha Rota'
        ];

        const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');

        list.forEach((item) => {
            if (!item) return;
            const sigla = String(item.sigla || 'OLIMPIADA').trim();
            const site = safeUrl(item.site_oficial);
            const events = Array.isArray(item.eventos) ? item.eventos : [];
            events.forEach((ev, idx) => {
                const startIso = ev['data-i'] || ev.data;
                const endIso = ev['data-f'] || startIso;
                const dtStart = isoToIcsDate(startIso);
                const dtEnd = addOneDayIcs(endIso);
                if (!dtStart || !dtEnd) return;

                const uidSlug = normalize(`${sigla}-${ev.tipo || 'ev'}-${idx}-${dtStart}`).replace(/[^a-z0-9-]+/g, '-');
                const summary = `${sigla} — ${ev.tipo || 'Evento'}: ${ev.descricao || item.nome || ''}`.slice(0, 140);
                const desc = [
                    item.nome || sigla,
                    ev.descricao || '',
                    item.como_funciona?.custo ? `Custo: ${item.como_funciona.custo}` : '',
                    site !== '#' ? `Site oficial: ${site}` : '',
                    'Observação: confirme sempre as datas no edital oficial.'
                ].filter(Boolean).join('\n');

                lines.push(
                    'BEGIN:VEVENT',
                    `UID:${uidSlug}@calendarioolimpico.br`,
                    `DTSTAMP:${stamp}`,
                    `DTSTART;VALUE=DATE:${dtStart}`,
                    `DTEND;VALUE=DATE:${dtEnd}`,
                    `SUMMARY:${escapeIcs(summary)}`,
                    `DESCRIPTION:${escapeIcs(desc)}`,
                    site !== '#' ? `URL:${escapeIcs(site)}` : '',
                    'END:VEVENT'
                );
            });
        });

        lines.push('END:VCALENDAR');
        return lines.filter(Boolean).join('\r\n') + '\r\n';
    }

    function downloadIcs(items, filename) {
        const list = (Array.isArray(items) && items.length ? items : getRota().map(findItem)).filter(Boolean);
        if (!list.length) {
            toast('Salve pelo menos uma olimpíada antes de baixar as datas.');
            return;
        }
        const ics = buildIcs(list);
        const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename || 'calendario-olimpico-minha-rota.ics';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        toast(`Arquivo .ics baixado (${list.length} ${list.length === 1 ? 'competição' : 'competições'}).`);
    }

    // ─── Chrome Renderer (Header, Mobile Tabbar, Footer) ─────────────────────
    function renderChrome(activePage) {
        injectSvgSprite();
        const page = PAGE_ALIASES[normalize(activePage)] || detectActivePage();
        const count = getRota().length;
        const theme = getTheme();
        const themeInfo = THEME_META[theme];

        if (!document.querySelector('.skip-link')) {
            const skip = document.createElement('a');
            skip.className = 'skip-link';
            skip.href = '#main-content';
            skip.textContent = 'Pular para o conteúdo';
            document.body.prepend(skip);
        }

        const headerHtml = `
            <header id="navbar" class="site-header no-print">
                <div class="container site-header__inner">
                    <a class="brand" href="index.html" aria-label="Calendário Olímpico — Página inicial">
                        <span class="brand__mark" aria-hidden="true">${icon('sparkles')}</span>
                        <span class="brand__text">
                            <span>Calendário Olímpico</span>
                            <span class="brand__sub">Guia brasileiro gratuito</span>
                        </span>
                    </a>

                    <nav class="desktop-nav" aria-label="Navegação principal">
                        ${NAV_ITEMS.map((item) => `
                            <a class="desktop-nav__link" href="${item.href}"${page === item.page ? ' aria-current="page"' : ''}>
                                ${icon(item.icon, 'icon--sm')}
                                <span>${item.label}</span>
                            </a>
                        `).join('')}
                    </nav>

                    <div class="header-actions">
                        <button type="button" class="theme-btn" data-theme-toggle aria-label="Tema: ${escapeHtml(themeInfo.label)}. Clique para alternar.">
                            ${icon(themeInfo.icon, 'icon--sm')}
                            <span class="theme-btn__label">${escapeHtml(themeInfo.label)}</span>
                        </button>
                        <button type="button" class="rota-pill" data-open-rota aria-label="Abrir Minha Rota (${count} ${count === 1 ? 'salva' : 'salvas'})">
                            ${icon('bookmark-filled', 'icon--sm')}
                            <span class="rota-pill__label-full">Minha Rota</span>
                            <span class="rota-pill__count" data-rota-count>${count}</span>
                        </button>
                    </div>
                </div>
            </header>
        `;

        const existingHeader = document.getElementById('navbar') || document.querySelector('header.site-header');
        if (existingHeader) {
            existingHeader.outerHTML = headerHtml;
        } else {
            const skip = document.querySelector('.skip-link');
            if (skip) skip.insertAdjacentHTML('afterend', headerHtml);
            else document.body.insertAdjacentHTML('afterbegin', headerHtml);
        }

        const tabbarHtml = `
            <nav class="mobile-tabbar no-print" aria-label="Navegação móvel">
                ${NAV_ITEMS.map((item) => `
                    <a class="mobile-tabbar__link" href="${item.href}"${page === item.page ? ' aria-current="page"' : ''}>
                        <span class="mobile-tabbar__icon">${icon(item.icon, 'icon--sm')}</span>
                        <span>${item.label}</span>
                    </a>
                `).join('')}
            </nav>
        `;

        const existingTabbar = document.querySelector('.mobile-tabbar');
        if (existingTabbar) {
            existingTabbar.outerHTML = tabbarHtml;
        } else {
            document.body.insertAdjacentHTML('beforeend', tabbarHtml);
        }

        const footerHtml = `
            <footer class="site-footer no-print">
                <div class="container site-footer__inner">
                    <p class="site-footer__meta">
                        <strong>Calendário Olímpico</strong> · Software livre (GNU AGPLv3) · Sem anúncios
                    </p>
                    <div class="site-footer__links">
                        <a class="site-footer__link" href="https://github.com/webglossdev/calendario-olimpico" target="_blank" rel="noopener noreferrer">
                            ${icon('github', 'icon--sm')}
                            <span>GitHub<span class="sr-only"> (abre em nova aba)</span></span>
                        </a>
                        <a class="site-footer__link" href="glossario.html"${page === 'glossario' ? ' aria-current="page"' : ''}>
                            ${icon('help', 'icon--sm')}
                            <span>Glossário e Dúvidas</span>
                        </a>
                        <a class="site-footer__link" href="privacidade.html"${page === 'privacidade' ? ' aria-current="page"' : ''}>
                            ${icon('shield', 'icon--sm')}
                            <span>Privacidade</span>
                        </a>
                    </div>
                </div>
            </footer>
        `;

        const existingFooter = document.querySelector('footer.site-footer');
        if (existingFooter) {
            existingFooter.outerHTML = footerHtml;
        } else {
            const main = document.querySelector('main');
            if (main) main.insertAdjacentHTML('afterend', footerHtml);
            else document.body.insertAdjacentHTML('beforeend', footerHtml);
        }

        document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
            btn.addEventListener('click', cycleTheme);
        });
        document.querySelectorAll('[data-open-rota]').forEach((btn) => {
            btn.addEventListener('click', openRouteDrawer);
        });

        applyTheme(theme);
        syncRotaBadges();
        renderCompareTray();
    }

    // ─── Dialog Helper (ARIA + Return-Focus Stack) ─────────────────────────
    const dialogReturnTargets = new WeakMap();
    const openDialogStack = [];

    function captureReturnTarget(el) {
        if (!el || el === document.body || el === document.documentElement) return null;
        const info = { el, fallbackSelector: null };
        if (el.id) {
            info.fallbackSelector = `#${el.id}`;
        } else if (el.dataset && el.dataset.openSigla) {
            info.fallbackSelector = `[data-open-sigla="${CSS.escape ? CSS.escape(el.dataset.openSigla) : el.dataset.openSigla}"]`;
        } else if (el.dataset && el.dataset.mobileSigla) {
            info.fallbackSelector = `[data-mobile-sigla="${CSS.escape ? CSS.escape(el.dataset.mobileSigla) : el.dataset.mobileSigla}"]`;
        } else if (el.dataset && el.dataset.panelDossier) {
            info.fallbackSelector = `[data-panel-dossier="${CSS.escape ? CSS.escape(el.dataset.panelDossier) : el.dataset.panelDossier}"]`;
        } else if (el.hasAttribute('data-open-rota')) {
            info.fallbackSelector = '[data-open-rota]';
        } else if (el.hasAttribute('data-compare-open')) {
            info.fallbackSelector = '[data-compare-open]';
        }
        return info;
    }

    function restoreDialogFocus(dialog) {
        const idx = openDialogStack.lastIndexOf(dialog);
        if (idx !== -1) openDialogStack.splice(idx, 1);

        const target = dialogReturnTargets.get(dialog);
        dialogReturnTargets.delete(dialog);

        const topDialog = openDialogStack.length ? openDialogStack[openDialogStack.length - 1] : null;
        let candidate = null;

        if (target) {
            if (target.el && target.el.isConnected && !target.el.closest('dialog:not([open])')) {
                candidate = target.el;
            } else if (target.fallbackSelector) {
                try {
                    const found = document.querySelector(target.fallbackSelector);
                    if (found && !found.closest('dialog:not([open])')) candidate = found;
                } catch (_err) {
                    candidate = null;
                }
            }
        }

        if (candidate && (!topDialog || topDialog.contains(candidate))) {
            candidate.focus();
            return;
        }

        if (!topDialog) {
            const main = document.getElementById('main-content');
            if (main) main.focus({ preventScroll: true });
        }
    }

    function ensureDialog(id, className, labelledBy) {
        let dialog = document.getElementById(id);
        if (!dialog) {
            dialog = document.createElement('dialog');
            dialog.id = id;
            dialog.className = className;
            dialog.setAttribute('aria-modal', 'true');
            if (labelledBy) dialog.setAttribute('aria-labelledby', labelledBy);
            document.body.appendChild(dialog);
            dialog.addEventListener('click', (e) => {
                if (e.target === dialog) dialog.close();
            });
            dialog.addEventListener('close', () => {
                restoreDialogFocus(dialog);
            });
        } else {
            dialog.className = className;
            dialog.setAttribute('aria-modal', 'true');
            if (labelledBy) dialog.setAttribute('aria-labelledby', labelledBy);
        }
        return dialog;
    }

    function showManagedDialog(dialog, triggerOverride) {
        if (!dialog || dialog.open) return;
        const trigger = triggerOverride !== undefined ? triggerOverride : document.activeElement;
        const target = captureReturnTarget(trigger);
        if (target) dialogReturnTargets.set(dialog, target);
        openDialogStack.push(dialog);
        dialog.showModal();
    }

    // ─── Print Coordinator Letter (A4) ───────────────────────────────────────
    function printCoordinatorLetter(siglas) {
        const list = (Array.isArray(siglas) && siglas.length ? siglas : getRota())
            .map(findItem)
            .filter(Boolean);

        if (!list.length) {
            toast('Salve pelo menos uma olimpíada na Minha Rota para imprimir.');
            return;
        }

        let area = document.getElementById('co-print-area');
        if (!area) {
            area = document.createElement('section');
            area.id = 'co-print-area';
            area.className = 'print-sheet';
            document.body.appendChild(area);
        }

        const rowsHtml = list.map((item) => {
            const site = safeUrl(item.site_oficial);
            const events = (item.eventos || []).slice(0, 3).map((ev) => {
                const start = formatDateBR(ev['data-i'] || ev.data);
                const end = ev['data-f'] ? ` a ${formatDateBR(ev['data-f'])}` : '';
                return `<div><strong>${escapeHtml(ev.tipo)}:</strong> ${escapeHtml(start)}${escapeHtml(end)}</div>`;
            }).join('') || '<div>Confirmar no site oficial</div>';

            return `
                <tr>
                    <td><strong>${escapeHtml(item.sigla)}</strong><br><small>${escapeHtml(item.nome)}</small></td>
                    <td>${events}</td>
                    <td>${escapeHtml(item.como_funciona?.custo || 'Ver edital oficial')}</td>
                    <td>${site !== '#' ? escapeHtml(site) : '—'}</td>
                </tr>
            `;
        }).join('');

        area.innerHTML = `
            <div class="print-sheet__header">
                <h1>Pedido de participação em olimpíadas científicas</h1>
                <p style="font-size:12px;margin-top:4px;">Gerado pelo Calendário Olímpico (gratuito e sem anúncios). As datas abaixo são de referência — confirme o edital oficial de cada competição antes de inscrever a turma.</p>
            </div>
            <div class="print-sheet__fields">
                <div class="print-sheet__line"><strong>Nome:</strong></div>
                <div class="print-sheet__line"><strong>Turma:</strong></div>
                <div class="print-sheet__line"><strong>Professor(a):</strong></div>
            </div>
            <p style="font-size:13px;margin:10px 0;">
                Olá! Gostaria de pedir a inscrição da nossa escola nas olimpíadas e feiras científicas abaixo.
                Reuni as datas de referência e os sites oficiais para facilitar a consulta da coordenação:
            </p>
            <table class="print-sheet__table">
                <thead>
                    <tr>
                        <th scope="col">Competição</th>
                        <th scope="col">Datas de referência</th>
                        <th scope="col">Custo</th>
                        <th scope="col">Site oficial</th>
                    </tr>
                </thead>
                <tbody>${rowsHtml}</tbody>
            </table>
            <p style="font-size:11px;margin-top:16px;">
                Assinatura do(a) estudante ou responsável: ___________________________________________ &nbsp;&nbsp; Data: ____ / ____ / ______
            </p>
        `;

        document.body.classList.add('is-printing-sheet');
        const cleanup = () => {
            document.body.classList.remove('is-printing-sheet');
            window.removeEventListener('afterprint', cleanup);
        };
        window.addEventListener('afterprint', cleanup, { once: true });
        window.print();
    }

    // ─── Route Drawer (<dialog id="route-drawer">) ───────────────────────────
    function renderRouteDrawerContent() {
        const dialog = ensureDialog('route-drawer', 'dialog-drawer', 'route-drawer-title');
        const siglas = getRota();
        const items = siglas.map((s) => findItem(s) || { sigla: s, nome: 'Olimpíada salva' });

        const listHtml = items.length
            ? items.map((item) => {
                const status = getStatus(item);
                const team = isTeamCompetition(item);
                return `
                    <div class="card" style="padding:var(--space-4);display:flex;flex-direction:column;gap:var(--space-2);">
                        <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:var(--space-2);">
                            <div>
                                <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;">
                                    <strong style="font-family:var(--font-display);font-size:var(--text-lg);">${escapeHtml(item.sigla)}</strong>
                                    <span class="badge badge--${escapeHtml(status.tone)}">${escapeHtml(status.label)}</span>
                                </div>
                                <p class="muted" style="font-size:var(--text-xs);margin-top:2px;">${escapeHtml(item.nome)}</p>
                            </div>
                            <button type="button" class="icon-btn" data-drawer-remove="${escapeHtml(item.sigla)}" aria-label="Remover ${escapeHtml(item.sigla)}">
                                ${icon('trash', 'icon--sm')}
                            </button>
                        </div>
                        <div style="display:flex;flex-wrap:wrap;gap:6px;">
                            <span class="badge badge--neutral">${team ? `${icon('users', 'icon--sm')} Em equipe` : `${icon('user', 'icon--sm')} Individual`}</span>
                            <button type="button" class="btn btn--ghost btn--sm" data-drawer-dossier="${escapeHtml(item.sigla)}">Ver detalhes ${icon('chevron-right', 'icon--sm')}</button>
                        </div>
                    </div>
                `;
            }).join('')
            : `
                <div class="empty-state">
                    ${icon('bookmark', 'icon--lg')}
                    <div class="empty-state__title">Sua rota ainda está vazia</div>
                    <p class="empty-state__desc">Salve olimpíadas para juntar as datas do ano, levar a lista no celular e pedir inscrição na escola.</p>
                    <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:var(--space-2);margin-top:var(--space-2);">
                        ${['OBMEP', 'OBA', 'OBI'].map((sigla) => (
                            `<button type="button" class="chip" data-drawer-quickadd="${sigla}">+ Começar com ${sigla}</button>`
                        )).join('')}
                    </div>
                </div>
            `;

        dialog.innerHTML = `
            <div class="dialog__header">
                <div>
                    <h2 id="route-drawer-title" style="font-size:var(--text-xl);">Minha Rota (${siglas.length} salva${siglas.length === 1 ? '' : 's'})</h2>
                    <p class="muted" style="font-size:var(--text-sm);margin-top:2px;">Fica salva só no seu aparelho, sem cadastro.</p>
                </div>
                <button type="button" class="icon-btn" data-dialog-close aria-label="Fechar Minha Rota">${icon('close')}</button>
            </div>
            <div class="dialog__body">${listHtml}</div>
            <div class="dialog__footer">
                <button type="button" class="btn btn--primary btn--block" data-drawer-ics ${items.length ? '' : 'disabled'}>
                    ${icon('download', 'icon--sm')} Baixar datas (.ics)
                </button>
                <button type="button" class="btn btn--ghost btn--sm btn--block" data-drawer-ics-help>
                    ${icon('help', 'icon--sm')} Como abrir no celular?
                </button>
                <button type="button" class="btn btn--secondary btn--block" data-drawer-print ${items.length ? '' : 'disabled'}>
                    ${icon('print', 'icon--sm')} Imprimir folha A4 para a escola
                </button>
                <button type="button" class="btn btn--whatsapp btn--block" data-drawer-wa ${items.length ? '' : 'disabled'}>
                    ${icon('whatsapp', 'icon--sm')} Mandar lista no WhatsApp
                </button>
            </div>
        `;

        dialog.querySelector('[data-dialog-close]')?.addEventListener('click', () => dialog.close());
        dialog.querySelectorAll('[data-drawer-remove]').forEach((btn, idx) => {
            btn.addEventListener('click', () => {
                removeRota(btn.dataset.drawerRemove);
                renderRouteDrawerContent();
                const remaining = dialog.querySelectorAll('[data-drawer-remove]');
                const nextFocus = remaining[Math.min(idx, remaining.length - 1)]
                    || dialog.querySelector('[data-drawer-quickadd]')
                    || dialog.querySelector('[data-dialog-close]');
                nextFocus?.focus();
            });
        });
        dialog.querySelectorAll('[data-drawer-quickadd]').forEach((btn, idx) => {
            btn.addEventListener('click', () => {
                addRota(btn.dataset.drawerQuickadd);
                renderRouteDrawerContent();
                const removeBtns = dialog.querySelectorAll('[data-drawer-remove]');
                const nextFocus = removeBtns[removeBtns.length - 1]
                    || dialog.querySelectorAll('[data-drawer-quickadd]')[idx]
                    || dialog.querySelector('[data-dialog-close]');
                nextFocus?.focus();
            });
        });
        dialog.querySelectorAll('[data-drawer-dossier]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const savedOpener = dialogReturnTargets.get(dialog);
                const returnEl = savedOpener && savedOpener.el ? savedOpener.el : null;
                dialog.close();
                openDossier(btn.dataset.drawerDossier, returnEl);
            });
        });
        dialog.querySelector('[data-drawer-ics]')?.addEventListener('click', () => downloadIcs(items));
        dialog.querySelector('[data-drawer-ics-help]')?.addEventListener('click', openIcsHelper);
        dialog.querySelector('[data-drawer-print]')?.addEventListener('click', () => printCoordinatorLetter(siglas));
        dialog.querySelector('[data-drawer-wa]')?.addEventListener('click', () => openWhatsAppModal(siglas));
    }

    function openRouteDrawer() {
        const trigger = document.activeElement;
        renderRouteDrawerContent();
        const dialog = document.getElementById('route-drawer');
        showManagedDialog(dialog, trigger);
    }

    // ─── Dossier Modal (<dialog id="dossier-modal">, 4 ARIA Tabs) ────────────
    function openDossier(sigla, returnTrigger) {
        const item = findItem(sigla);
        if (!item) {
            toast('Não encontramos os detalhes desta olimpíada.');
            return;
        }

        const trigger = returnTrigger !== undefined ? returnTrigger : document.activeElement;
        const dialog = ensureDialog('dossier-modal', 'dialog-modal', 'dossier-modal-title');
        const status = getStatus(item);
        const saved = isSaved(item.sigla);
        const team = isTeamCompetition(item);
        const eligPub = getEligibility(item, 'fund2', 'publica');
        const eligPriv = getEligibility(item, 'fund2', 'particular');
        const siteUrl = safeUrl(item.site_oficial);

        const eventsHtml = (item.eventos || []).length
            ? (item.eventos || []).map((ev) => {
                const start = formatDateBR(ev['data-i'] || ev.data);
                const end = ev['data-f'] ? ` até ${formatDateBR(ev['data-f'])}` : '';
                return `
                    <div class="info-cell" style="display:flex;justify-content:space-between;align-items:flex-start;gap:var(--space-3);flex-wrap:wrap;">
                        <div>
                            <span class="badge badge--cobalt">${escapeHtml(ev.tipo || 'Evento')}</span>
                            <div style="font-weight:700;margin-top:6px;">${escapeHtml(ev.descricao || item.nome)}</div>
                        </div>
                        <div class="tabular-nums" style="font-size:var(--text-sm);font-weight:700;color:var(--primary);">${escapeHtml(start)}${escapeHtml(end)}</div>
                    </div>
                `;
            }).join('')
            : '<p class="muted">Datas ainda não publicadas. Consulte o site oficial.</p>';

        const premiosHtml = (item.premiacoes_fases || []).length
            ? (item.premiacoes_fases || []).map((fase) => `
                <div class="card" style="padding:var(--space-4);">
                    <div class="muted" style="font-size:var(--text-xs);font-weight:700;">${escapeHtml(fase.etapa || '')}</div>
                    <h3 style="font-size:var(--text-base);margin:4px 0 8px;">${escapeHtml(fase.titulo || '')}</h3>
                    <ul style="padding-left:18px;font-size:var(--text-sm);display:flex;flex-direction:column;gap:4px;">
                        ${(fase.premios || []).map((p) => `<li>${escapeHtml(p)}</li>`).join('')}
                    </ul>
                </div>
            `).join('')
            : (item.premiacoes_resumo || []).map((p) => `<div class="info-cell">${escapeHtml(p)}</div>`).join('');

        const materialsHtml = (item.materiais_estudo || []).map((m) => {
            const href = safeUrl(m.url);
            return `
                <a class="link-row" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">
                    <span>${escapeHtml(m.titulo || m.url)}<span class="sr-only"> (abre em nova aba)</span></span>
                    ${icon('external', 'icon--sm')}
                </a>
            `;
        }).join('') || '<p class="muted">Nenhum material cadastrado ainda.</p>';

        dialog.innerHTML = `
            <div class="dialog__header">
                <div>
                    <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:6px;">
                        <h2 id="dossier-modal-title" style="font-size:var(--text-2xl);">${escapeHtml(item.sigla)}</h2>
                        <span class="badge badge--${escapeHtml(status.tone)}">${escapeHtml(status.label)}</span>
                        <span class="badge badge--neutral">${team ? `${icon('users', 'icon--sm')} Em equipe` : `${icon('user', 'icon--sm')} Individual`}</span>
                    </div>
                    <p class="muted" style="font-size:var(--text-sm);">${escapeHtml(item.nome)}</p>
                </div>
                <button type="button" class="icon-btn" data-dialog-close aria-label="Fechar detalhes">${icon('close')}</button>
            </div>
            <div class="dialog__body">
                <div class="tabs" role="tablist" aria-label="Seções de ${escapeHtml(item.sigla)}">
                    <button type="button" class="tab" role="tab" id="dossier-tab-visao" aria-selected="true" aria-controls="dossier-panel-visao" tabindex="0">Visão Geral</button>
                    <button type="button" class="tab" role="tab" id="dossier-tab-datas" aria-selected="false" aria-controls="dossier-panel-datas" tabindex="-1">Datas e Fases</button>
                    <button type="button" class="tab" role="tab" id="dossier-tab-premios" aria-selected="false" aria-controls="dossier-panel-premios" tabindex="-1">Prêmios e Bolsas</button>
                    <button type="button" class="tab" role="tab" id="dossier-tab-provas" aria-selected="false" aria-controls="dossier-panel-provas" tabindex="-1">Provas Anteriores</button>
                </div>

                <div class="tabpanel" role="tabpanel" id="dossier-panel-visao" aria-labelledby="dossier-tab-visao" style="display:flex;flex-direction:column;gap:var(--space-4);">
                    <p style="font-size:var(--text-sm);line-height:1.6;">${escapeHtml(item.descricao || '')}</p>
                    <div class="info-grid">
                        <div class="info-cell">
                            <div class="info-cell__label">Modalidade</div>
                            <div class="info-cell__value">${escapeHtml(item.modalidade || 'Consulte edital')}</div>
                        </div>
                        <div class="info-cell">
                            <div class="info-cell__label">Níveis escolares</div>
                            <div class="info-cell__value">${escapeHtml((item.nivel_escolar || []).join(' · ') || 'Consulte edital')}</div>
                        </div>
                        <div class="info-cell">
                            <div class="info-cell__label">Inscrição</div>
                            <div class="info-cell__value">${escapeHtml(item.como_funciona?.inscricao || 'Consulte o site oficial')}</div>
                        </div>
                        <div class="info-cell">
                            <div class="info-cell__label">Formato</div>
                            <div class="info-cell__value">${escapeHtml(item.como_funciona?.formato || 'Consulte o site oficial')}</div>
                        </div>
                    </div>
                    <div class="alert-box alert-box--amber">
                        ${icon('alert')}
                        <div>
                            <strong>Escola pública vs. particular:</strong><br>
                            <span><strong>Pública:</strong> ${escapeHtml(eligPub.feeNote)}</span><br>
                            <span><strong>Particular:</strong> ${escapeHtml(eligPriv.feeNote)}</span>
                            ${eligPriv.stipendNote ? `<br><span style="display:inline-block;margin-top:4px;">${escapeHtml(eligPriv.stipendNote)}</span>` : ''}
                        </div>
                    </div>
                    <div>
                        <h3 style="margin-bottom:var(--space-2);">Como pedir à minha escola</h3>
                        <ol class="steps-list">
                            <li class="steps-list__item"><span class="steps-list__num">1</span><span>Salve a ${escapeHtml(item.sigla)} na sua <strong>Minha Rota</strong> para guardar as datas e o link oficial.</span></li>
                            <li class="steps-list__item"><span class="steps-list__num">2</span><span>Imprima a folha A4 ou mande a mensagem pronta no WhatsApp para o professor ou professora da matéria ou para a coordenação.</span></li>
                            <li class="steps-list__item"><span class="steps-list__num">3</span><span>A escola confere o prazo no edital oficial e confirma a inscrição (ou avisa se você pode se inscrever individualmente).</span></li>
                        </ol>
                    </div>
                </div>

                <div class="tabpanel" role="tabpanel" id="dossier-panel-datas" aria-labelledby="dossier-tab-datas" hidden style="display:flex;flex-direction:column;gap:var(--space-3);">
                    <div class="alert-box alert-box--cobalt">
                        ${icon('info')}
                        <span>As datas de 2026 servem apenas como referência para planejar 2027. Confirme sempre o edital atualizado no site oficial.</span>
                    </div>
                    ${eventsHtml}
                </div>

                <div class="tabpanel" role="tabpanel" id="dossier-panel-premios" aria-labelledby="dossier-tab-premios" hidden style="display:flex;flex-direction:column;gap:var(--space-3);">
                    ${item.incentivo ? `<div class="alert-box alert-box--emerald">${icon('trophy')}<span>${escapeHtml(item.incentivo)}</span></div>` : ''}
                    ${premiosHtml}
                </div>

                <div class="tabpanel" role="tabpanel" id="dossier-panel-provas" aria-labelledby="dossier-tab-provas" hidden style="display:flex;flex-direction:column;gap:var(--space-2);">
                    <p class="muted" style="font-size:var(--text-sm);">Provas anteriores e materiais gratuitos nos sites oficiais:</p>
                    ${materialsHtml}
                </div>

                <div style="display:flex;flex-wrap:wrap;gap:var(--space-2);padding-top:var(--space-3);border-top:1px solid var(--border);">
                    <button type="button" class="btn ${saved ? 'btn--secondary' : 'btn--primary'}" data-dossier-save aria-pressed="${saved ? 'true' : 'false'}">
                        ${icon(saved ? 'bookmark-filled' : 'bookmark', 'icon--sm')}
                        <span>${saved ? 'Salva na Minha Rota' : 'Salvar na Minha Rota'}</span>
                    </button>
                    <button type="button" class="btn btn--secondary" data-dossier-ics>
                        ${icon('download', 'icon--sm')} Baixar datas (.ics)
                    </button>
                    <button type="button" class="btn btn--whatsapp" data-dossier-wa>
                        ${icon('whatsapp', 'icon--sm')} Avisar no WhatsApp
                    </button>
                    ${siteUrl !== '#' ? `
                        <a class="btn btn--ghost" href="${escapeHtml(siteUrl)}" target="_blank" rel="noopener noreferrer">
                            Site oficial<span class="sr-only"> (abre em nova aba)</span> ${icon('external', 'icon--sm')}
                        </a>
                    ` : ''}
                </div>
            </div>
        `;

        // ARIA Tabs wiring + ArrowLeft/ArrowRight
        const tabs = Array.from(dialog.querySelectorAll('[role="tab"]'));
        const panels = Array.from(dialog.querySelectorAll('[role="tabpanel"]'));
        const activateTab = (targetTab) => {
            tabs.forEach((tab, idx) => {
                const selected = tab === targetTab;
                tab.setAttribute('aria-selected', selected ? 'true' : 'false');
                tab.tabIndex = selected ? 0 : -1;
                if (panels[idx]) panels[idx].hidden = !selected;
            });
            targetTab.focus();
        };
        tabs.forEach((tab, idx) => {
            tab.addEventListener('click', () => activateTab(tab));
            tab.addEventListener('keydown', (e) => {
                if (e.key === 'ArrowRight') {
                    e.preventDefault();
                    activateTab(tabs[(idx + 1) % tabs.length]);
                } else if (e.key === 'ArrowLeft') {
                    e.preventDefault();
                    activateTab(tabs[(idx - 1 + tabs.length) % tabs.length]);
                } else if (e.key === 'Home') {
                    e.preventDefault();
                    activateTab(tabs[0]);
                } else if (e.key === 'End') {
                    e.preventDefault();
                    activateTab(tabs[tabs.length - 1]);
                }
            });
        });

        dialog.querySelector('[data-dialog-close]')?.addEventListener('click', () => dialog.close());
        dialog.querySelector('[data-dossier-save]')?.addEventListener('click', (e) => {
            const nowSaved = toggleRota(item.sigla);
            const btn = e.currentTarget;
            btn.className = `btn ${nowSaved ? 'btn--secondary' : 'btn--primary'}`;
            btn.setAttribute('aria-pressed', nowSaved ? 'true' : 'false');
            btn.innerHTML = `${icon(nowSaved ? 'bookmark-filled' : 'bookmark', 'icon--sm')}<span>${nowSaved ? 'Salva na Minha Rota' : 'Salvar na Minha Rota'}</span>`;
        });
        dialog.querySelector('[data-dossier-ics]')?.addEventListener('click', () => downloadIcs([item], `${normalize(item.sigla)}-datas.ics`));
        dialog.querySelector('[data-dossier-wa]')?.addEventListener('click', () => openWhatsAppModal([item.sigla]));

        showManagedDialog(dialog, trigger);
    }

    // ─── WhatsApp Message Builder Modal ──────────────────────────────────────
    function buildWhatsAppText(items, audience) {
        const list = items.filter(Boolean);
        const bulletLines = list.map((item) => {
            const site = safeUrl(item.site_oficial);
            const link = site !== '#' ? ` (${site})` : '';
            return `• ${item.sigla} — ${item.nome}${link}`;
        }).join('\n');

        if (audience === 'familia') {
            return `Oi! Quero participar destas olimpíadas científicas neste ano:\n\n${bulletLines}\n\nSalvei as datas de referência pelo Calendário Olímpico (gratuito e sem anúncios). Podemos ver isso juntos com a escola?`;
        }
        if (audience === 'turma') {
            return `Pessoal, vamos participar destas olimpíadas científicas neste ano?\n\n${bulletLines}\n\nDá para salvar as datas no celular e conferir os editais pelo Calendário Olímpico.`;
        }
        return `Olá, professor(a)! Gostaria de saber se nossa escola pode fazer a inscrição nestas olimpíadas científicas:\n\n${bulletLines}\n\nSe ajudar, posso levar uma folha A4 com as datas de referência e os links oficiais. Obrigado(a)!`;
    }

    function openWhatsAppModal(siglas) {
        const trigger = document.activeElement;
        const items = (Array.isArray(siglas) && siglas.length ? siglas : getRota())
            .map(findItem)
            .filter(Boolean);
        const dialog = ensureDialog('wa-modal', 'dialog-modal dialog-modal--sm', 'wa-modal-title');
        let audience = 'professor';

        const render = () => {
            const text = items.length
                ? buildWhatsAppText(items, audience)
                : 'Olá, professor(a)! Gostaria de conversar sobre a participação da nossa escola em olimpíadas científicas neste ano.';
            const waUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;

            dialog.innerHTML = `
                <div class="dialog__header">
                    <div>
                        <h2 id="wa-modal-title" style="font-size:var(--text-xl);">Mandar no WhatsApp</h2>
                        <p class="muted" style="font-size:var(--text-sm);margin-top:2px;">Edite o texto como quiser antes de enviar. Confira as datas nos sites oficiais.</p>
                    </div>
                    <button type="button" class="icon-btn" data-dialog-close aria-label="Fechar">${icon('close')}</button>
                </div>
                <div class="dialog__body">
                    <div class="segmented" role="group" aria-label="Escolher destinatário" style="width:100%;display:grid;grid-template-columns:repeat(3,1fr);">
                        <button type="button" class="segmented__btn" data-wa-aud="professor" aria-pressed="${audience === 'professor'}">Professor(a)</button>
                        <button type="button" class="segmented__btn" data-wa-aud="familia" aria-pressed="${audience === 'familia'}">Família</button>
                        <button type="button" class="segmented__btn" data-wa-aud="turma" aria-pressed="${audience === 'turma'}">Turma</button>
                    </div>
                    <label class="sr-only" for="wa-textarea">Mensagem pronta para WhatsApp</label>
                    <textarea id="wa-textarea" class="textarea-field">${escapeHtml(text)}</textarea>
                    <div id="wa-feedback" class="muted" style="font-size:var(--text-xs);" aria-live="polite"></div>
                    <div style="display:flex;flex-direction:column;gap:var(--space-2);">
                        <a id="wa-send-link" class="btn btn--whatsapp btn--block" href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer">
                            ${icon('whatsapp', 'icon--sm')} Abrir no WhatsApp<span class="sr-only"> (abre em nova aba)</span>
                        </a>
                        <button type="button" class="btn btn--secondary btn--block" data-wa-copy>
                            ${icon('check', 'icon--sm')} Copiar mensagem
                        </button>
                        <button type="button" class="btn btn--ghost btn--sm btn--block" data-wa-ics-help>
                            ${icon('help', 'icon--sm')} Como abrir as datas (.ics) no celular?
                        </button>
                    </div>
                </div>
            `;

            const textarea = dialog.querySelector('#wa-textarea');
            const sendLink = dialog.querySelector('#wa-send-link');
            const feedback = dialog.querySelector('#wa-feedback');

            textarea?.addEventListener('input', () => {
                if (sendLink) sendLink.href = `https://wa.me/?text=${encodeURIComponent(textarea.value)}`;
            });

            dialog.querySelectorAll('[data-wa-aud]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    audience = btn.dataset.waAud;
                    render();
                    dialog.querySelector(`[data-wa-aud="${audience}"]`)?.focus();
                });
            });

            dialog.querySelector('[data-wa-copy]')?.addEventListener('click', async () => {
                const value = textarea ? textarea.value : text;
                try {
                    await navigator.clipboard.writeText(value);
                    if (feedback) feedback.textContent = 'Mensagem copiada. Cole no WhatsApp.';
                    toast('Mensagem copiada! Cole no WhatsApp.');
                } catch (_err) {
                    if (textarea) {
                        textarea.select();
                        document.execCommand('copy');
                    }
                    if (feedback) feedback.textContent = 'Mensagem selecionada. Copie e cole no WhatsApp.';
                }
            });

            dialog.querySelector('[data-wa-ics-help]')?.addEventListener('click', openIcsHelper);
            dialog.querySelector('[data-dialog-close]')?.addEventListener('click', () => dialog.close());
        };

        render();
        showManagedDialog(dialog, trigger);
    }

    // ─── ICS Helper Modal ────────────────────────────────────────────────────
    function openIcsHelper() {
        const trigger = document.activeElement;
        const dialog = ensureDialog('ics-help-modal', 'dialog-modal dialog-modal--sm', 'ics-help-modal-title');
        dialog.innerHTML = `
            <div class="dialog__header">
                <div>
                    <h2 id="ics-help-modal-title" style="font-size:var(--text-xl);">Como abrir as datas (.ics) no celular</h2>
                    <p class="muted" style="font-size:var(--text-sm);margin-top:2px;">Três passos simples para colocar as datas na sua agenda.</p>
                </div>
                <button type="button" class="icon-btn" data-dialog-close aria-label="Fechar">${icon('close')}</button>
            </div>
            <div class="dialog__body">
                <ol class="steps-list">
                    <li class="steps-list__item"><span class="steps-list__num">1</span><div><strong>Android:</strong> baixe o arquivo, toque no aviso de download concluído e escolha <em>Google Agenda</em>. Depois toque em <strong>Adicionar tudo</strong>.</div></li>
                    <li class="steps-list__item"><span class="steps-list__num">2</span><div><strong>iPhone (iOS):</strong> abra o arquivo baixado no app <em>Arquivos</em> ou direto pelo Safari e toque em <strong>Adicionar ao Calendário</strong>.</div></li>
                    <li class="steps-list__item"><span class="steps-list__num">3</span><div><strong>Computador:</strong> no <em>Google Agenda</em>, abra a engrenagem → <strong>Configurações → Importar e exportar</strong>, escolha o arquivo <code>.ics</code> e clique em <strong>Importar</strong>.</div></li>
                </ol>
                <div class="alert-box alert-box--cobalt">
                    ${icon('info')}
                    <span>As datas de 2026 servem como referência. Confira sempre o edital oficial perto da prova, porque os prazos podem mudar.</span>
                </div>
                <button type="button" class="btn btn--primary btn--block" data-dialog-close>Entendi</button>
            </div>
        `;
        dialog.querySelectorAll('[data-dialog-close]').forEach((btn) => btn.addEventListener('click', () => dialog.close()));
        showManagedDialog(dialog, trigger);
    }

    // ─── Compare Modal (up to 3 items) ───────────────────────────────────────
    function openCompareModal() {
        const trigger = document.activeElement;
        const list = getCompare().map(findItem).filter(Boolean);
        if (!list.length) {
            toast('Selecione até 3 olimpíadas para comparar.');
            return;
        }
        const dialog = ensureDialog('compare-modal', 'dialog-modal', 'compare-modal-title');

        const rows = [
            { label: 'Situação', fn: (it) => getStatus(it).label },
            { label: 'Matérias', fn: (it) => (it.materias || []).join(', ') || 'Geral' },
            { label: 'Participação', fn: (it) => (isTeamCompetition(it) ? 'Em equipe' : 'Individual') },
            { label: 'Custo', fn: (it) => it.como_funciona?.custo || 'Consulte edital oficial' },
            { label: 'Como se inscrever', fn: (it) => it.como_funciona?.inscricao || 'Consulte site oficial' },
            { label: 'Bolsa / Vaga', fn: (it) => (it.premiacoes_resumo || []).slice(0, 2).join(' · ') || 'Medalhas e certificados' }
        ];

        dialog.innerHTML = `
            <div class="dialog__header">
                <div>
                    <h2 id="compare-modal-title" style="font-size:var(--text-xl);">Comparar olimpíadas (${list.length})</h2>
                    <p class="muted" style="font-size:var(--text-sm);margin-top:2px;">Veja lado a lado para decidir o que entra na sua rota.</p>
                </div>
                <button type="button" class="icon-btn" data-dialog-close aria-label="Fechar comparação">${icon('close')}</button>
            </div>
            <div class="dialog__body">
                <div class="table-scroll">
                    <table class="compare-table">
                        <thead>
                            <tr>
                                <th scope="col">Critério</th>
                                ${list.map((it) => `<th scope="col">${escapeHtml(it.sigla)}</th>`).join('')}
                            </tr>
                        </thead>
                        <tbody>
                            ${rows.map((r) => `
                                <tr>
                                    <th scope="row">${escapeHtml(r.label)}</th>
                                    ${list.map((it) => `<td>${escapeHtml(r.fn(it))}</td>`).join('')}
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
                <div style="display:flex;flex-wrap:wrap;justify-content:flex-end;gap:var(--space-2);">
                    <button type="button" class="btn btn--secondary" data-compare-clear-modal>Limpar seleção</button>
                    <button type="button" class="btn btn--primary" data-dialog-close>Fechar</button>
                </div>
            </div>
        `;

        dialog.querySelectorAll('[data-dialog-close]').forEach((btn) => btn.addEventListener('click', () => dialog.close()));
        dialog.querySelector('[data-compare-clear-modal]')?.addEventListener('click', () => {
            clearCompare();
            dialog.close();
        });
        showManagedDialog(dialog, trigger);
    }

    function wipeAll() {
        Object.values(KEYS).forEach((k) => {
            try { window.localStorage.removeItem(k); } catch (_err) { /* ignore */ }
        });
        applyTheme('system');
        syncRotaBadges();
        renderCompareTray();
        if (document.getElementById('route-drawer')?.open) {
            renderRouteDrawerContent();
        }
        document.dispatchEvent(new CustomEvent('co:rota-change', { detail: { rota: [], count: 0 } }));
        document.dispatchEvent(new CustomEvent('co:compare-change', { detail: { compare: [] } }));
        document.dispatchEvent(new CustomEvent('co:progress-change', { detail: { key: '', done: false, progress: {} } }));
    }

    // ─── Public API ──────────────────────────────────────────────────────────
    window.Shell = {
        icon,
        escapeHtml,
        safeUrl,
        normalize,
        getData,
        getPrograms,
        findItem,
        getTheme,
        setTheme,
        getRota,
        toggleRota,
        removeRota,
        isSaved,
        getCompare,
        toggleCompare,
        clearCompare,
        wipeAll,
        getProgress,
        toggleStudyItem,
        getStatus,
        getEligibility,
        isTeamCompetition,
        formatDateBR,
        buildIcs,
        downloadIcs,
        renderChrome,
        openRouteDrawer,
        openDossier,
        openWhatsAppModal,
        openIcsHelper,
        openCompareModal,
        printCoordinatorLetter,
        toast
    };

    // Apply theme immediately to reduce flash
    applyTheme(getTheme());

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            renderChrome(detectActivePage());
        });
    } else {
        renderChrome(detectActivePage());
    }

    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('sw.js').catch(() => {});
        });
    }
})();
