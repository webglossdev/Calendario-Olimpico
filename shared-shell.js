/* ═══════════════════════════════════════════════════════════════════════════
   Calendário Olímpico — Shared Platform Shell & Interactive Core
   Unifies Navigation (popover overflow), Theme Controller (meta color-scheme),
   SVG Sprite, Global Watchlist Drawer (<dialog>), Top-Layer Transitions,
   ICS Export, and Cross-Page Store without DOM MutationObserver hacks.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
    'use strict';

    const FAVORITES_KEY = 'calolimpico_favoritos_v1';
    const STUDIED_KEY = 'calolimpico_studied_v1';
    const PROFILE_KEY = 'co_student_profile_v1';
    const THEME_KEY = 'co-theme';

    const NAV_ITEMS = [
        { href: 'index.html', label: 'Explorar', page: 'home', icon: 'i-house' },
        { href: 'calendario.html', label: 'Agenda', page: 'calendario', icon: 'i-calendar' },
        { href: 'provas.html', label: 'Provas & Treino', page: 'provas', icon: 'i-list' },
        { href: 'programas.html', label: 'Bolsas & Vagas', page: 'programas', icon: 'i-trophy' },
        { href: 'privacidade.html', label: 'Privacidade', page: 'privacidade', icon: 'i-shield' }
    ];

    const PAGE_DEPTH = {
        'home': 0,
        'index.html': 0,
        'calendario': 1,
        'calendario.html': 1,
        'provas': 2,
        'provas.html': 2,
        'programas': 3,
        'programas.html': 3,
        'privacidade': 4,
        'privacidade.html': 4,
        'admin': 5,
        'admin.html': 5
    };

    const MONTHS_PT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
    const MONTHS_FULL = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

    function escapeHtml(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function getCurrentPageKey() {
        if (document.body?.dataset?.page) return document.body.dataset.page;
        const p = (window.location.pathname || '').split('/').pop() || 'index.html';
        if (p.includes('calendario')) return 'calendario';
        if (p.includes('provas')) return 'provas';
        if (p.includes('programas')) return 'programas';
        if (p.includes('privacidade')) return 'privacidade';
        if (p.includes('admin')) return 'admin';
        return 'home';
    }

    // ─── SVG Sprite (Single Canonical Definition) ────────────────────────────
    function injectSvgSprite() {
        if (document.getElementById('co-svg-sprite')) return;
        const sprite = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        sprite.id = 'co-svg-sprite';
        sprite.setAttribute('aria-hidden', 'true');
        sprite.setAttribute('focusable', 'false');
        sprite.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none;';
        sprite.innerHTML = `
            <symbol id="i-star" viewBox="0 0 24 24"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.8z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></symbol>
            <symbol id="i-star-fill" viewBox="0 0 24 24"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.8z" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></symbol>
            <symbol id="i-bookmark" viewBox="0 0 24 24"><path d="M6.5 4.5h11a1 1 0 0 1 1 1V20l-6.5-4-6.5 4V5.5a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></symbol>
            <symbol id="i-bookmark-fill" viewBox="0 0 24 24"><path d="M6.5 4.5h11a1 1 0 0 1 1 1V20l-6.5-4-6.5 4V5.5a1 1 0 0 1 1-1z" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></symbol>
            <symbol id="i-house" viewBox="0 0 24 24"><path d="M4 10.5L12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></symbol>
            <symbol id="i-calendar" viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15.5" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3.5 10h17M8 3v4M16 3v4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol>
            <symbol id="i-list" viewBox="0 0 24 24"><path d="M9 6.5h11M9 12h11M9 17.5h11" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="4.75" cy="6.5" r="1.25" fill="currentColor"/><circle cx="4.75" cy="12" r="1.25" fill="currentColor"/><circle cx="4.75" cy="17.5" r="1.25" fill="currentColor"/></symbol>
            <symbol id="i-grid" viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/></symbol>
            <symbol id="i-xmark" viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></symbol>
            <symbol id="i-chevron" viewBox="0 0 24 24"><path d="M9.5 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></symbol>
            <symbol id="i-arrow-up-right" viewBox="0 0 24 24"><path d="M8 16L16 8M9.5 8H16v6.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></symbol>
            <symbol id="i-search" viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15 15l5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></symbol>
            <symbol id="i-sliders" viewBox="0 0 24 24"><path d="M4 7h10M18 7h2M4 17h2M10 17h10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="16" cy="7" r="2.2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="8" cy="17" r="2.2" fill="none" stroke="currentColor" stroke-width="1.8"/></symbol>
            <symbol id="i-sparkle" viewBox="0 0 24 24"><path d="M12 3.5c.6 4.4 2.1 5.9 6.5 6.5-4.4.6-5.9 2.1-6.5 6.5-.6-4.4-2.1-5.9-6.5-6.5 4.4-.6 5.9-2.1 6.5-6.5zM18.5 15.5c.3 1.9.9 2.5 2.8 2.8-1.9.3-2.5.9-2.8 2.8-.3-1.9-.9-2.5-2.8-2.8 1.9-.3 2.5-.9 2.8-2.8z" fill="currentColor"/></symbol>
            <symbol id="i-refresh" viewBox="0 0 24 24"><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4.5v4.2h-4.2" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></symbol>
            <symbol id="i-lock" viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 11V7a4 4 0 0 1 8 0v4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol>
            <symbol id="i-eye" viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.8"/></symbol>
            <symbol id="i-eye-off" viewBox="0 0 24 24"><path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.1A10.7 10.7 0 0 1 12 5c7 0 10 7 10 7a18.2 18.2 0 0 1-3.2 4.3M6.6 6.6C4.1 8.3 2 12 2 12s3 7 10 7a10.6 10.6 0 0 0 5.4-1.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></symbol>
            <symbol id="i-plus" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></symbol>
            <symbol id="i-download" viewBox="0 0 24 24"><path d="M12 3v13m0 0l-4-4m4 4l4-4M4 17v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></symbol>
            <symbol id="i-link" viewBox="0 0 24 24"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol>
            <symbol id="i-pencil" viewBox="0 0 24 24"><path d="M12 20h9M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></symbol>
            <symbol id="i-trash" viewBox="0 0 24 24"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></symbol>
            <symbol id="i-trophy" viewBox="0 0 24 24"><path d="M7 4h10v5a5 5 0 0 1-10 0V4z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M17 6h3a2 2 0 0 1 2 2v1a4 4 0 0 1-4 4h-1M7 6H4a2 2 0 0 0-2 2v1a4 4 0 0 0 4 4h1M12 14v4M9 20h6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol>
            <symbol id="i-microscope" viewBox="0 0 24 24"><path d="M6 18h12M10 21h4M10 14a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M14 9l4-4M17 2l3 3-3 3M9 14v4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol>
            <symbol id="i-shield" viewBox="0 0 24 24"><path d="M12 3l7 3v5.5c0 4.8-3 8.9-7 10-4-1.1-7-5.2-7-10V6l7-3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9.5 12l1.8 1.8 3.7-3.7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></symbol>
            <symbol id="i-cpu" viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="9.5" y="9.5" width="5" height="5" rx="1" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol>
            <symbol id="i-globe" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3.6 9h16.8M3.6 15h16.8M12 3a14.5 14.5 0 0 1 0 18M12 3a14.5 14.5 0 0 0 0 18" fill="none" stroke="currentColor" stroke-width="1.8"/></symbol>
            <symbol id="i-database" viewBox="0 0 24 24"><ellipse cx="12" cy="5.5" rx="7.5" ry="2.8" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M4.5 5.5v6.5c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8V5.5M4.5 12v6.5c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8V12" fill="none" stroke="currentColor" stroke-width="1.8"/></symbol>
            <symbol id="i-terminal" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M7.5 9.5L10.5 12l-3 2.5M12.5 14.5h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></symbol>
            <symbol id="i-sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol>
            <symbol id="i-moon" viewBox="0 0 24 24"><path d="M20.2 14.4A8.5 8.5 0 0 1 9.6 3.8a8.5 8.5 0 1 0 10.6 10.6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></symbol>
            <symbol id="i-menu" viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></symbol>
            <symbol id="i-check" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5 9.5-10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></symbol>
            <symbol id="i-clock" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 7.5v5l3.2 2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></symbol>
            <symbol id="i-book" viewBox="0 0 24 24"><path d="M4.5 5.5A2.5 2.5 0 0 1 7 3h12.5v16H7a2.5 2.5 0 0 0-2.5 2.5V5.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M4.5 19A2.5 2.5 0 0 1 7 16.5h12.5" fill="none" stroke="currentColor" stroke-width="1.8"/></symbol>
            <symbol id="i-sub-math" viewBox="0 0 24 24"><path d="M4 6h16M8 6l4 12 4-12M6 18h12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></symbol>
            <symbol id="i-sub-physics" viewBox="0 0 24 24"><circle cx="12" cy="12" r="2.4" fill="currentColor"/><ellipse cx="12" cy="12" rx="9" ry="3.8" fill="none" stroke="currentColor" stroke-width="1.8" transform="rotate(35 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.8" fill="none" stroke="currentColor" stroke-width="1.8" transform="rotate(-35 12 12)"/></symbol>
            <symbol id="i-sub-astronomy" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.8" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3.5 14.5c2.5-4 10.5-6.5 17-2M5.5 16.5c2.5 1.5 6 2 9 1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="18" cy="6" r="1.5" fill="currentColor"/></symbol>
            <symbol id="i-sub-code" viewBox="0 0 24 24"><path d="M8 8l-4 4 4 4M16 8l4 4-4 4M14 5l-4 14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></symbol>
            <symbol id="i-sub-chem" viewBox="0 0 24 24"><path d="M9 3h6M10 3v5l-5.5 9.5A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-3.5L14 8V3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="10" cy="15" r="1" fill="currentColor"/><circle cx="14" cy="17" r="1" fill="currentColor"/></symbol>
            <symbol id="i-sub-eco" viewBox="0 0 24 24"><path d="M6 3C15 3 20 8 20 17C20 17 17 21 8 21C6 15 6 9 6 3Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 21C9 17 13 13 20 10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></symbol>
            <symbol id="i-sub-bio" viewBox="0 0 24 24"><path d="M5 4c4 0 7 3.5 7 8s3 8 7 8M19 4c-4 0-7 3.5-7 8s-3 8-7 8M6.5 7.5h11M6.5 16.5h11M9 12h6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol>
            <symbol id="i-sub-ling" viewBox="0 0 24 24"><path d="M4 6h8M8 6v12M13 18l4-12 4 12M14.5 14h5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></symbol>
            <symbol id="i-sub-multi" viewBox="0 0 24 24"><path d="M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></symbol>
            <symbol id="i-motif-math" viewBox="0 0 120 120"><circle cx="66" cy="62" r="38" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="5 5"/><polygon points="66,24 99,81 33,81" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M22 96L104 26M52 24v76M28 62h76" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.55"/></symbol>
            <symbol id="i-motif-physics" viewBox="0 0 120 120"><circle cx="62" cy="60" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><ellipse cx="62" cy="60" rx="46" ry="18" fill="none" stroke="currentColor" stroke-width="1.5" transform="rotate(28 62 60)"/><ellipse cx="62" cy="60" rx="46" ry="18" fill="none" stroke="currentColor" stroke-width="1.5" transform="rotate(-32 62 60)"/><ellipse cx="62" cy="60" rx="18" ry="44" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.55"/></symbol>
            <symbol id="i-motif-astro" viewBox="0 0 120 120"><circle cx="62" cy="58" r="22" fill="none" stroke="currentColor" stroke-width="1.7"/><ellipse cx="62" cy="60" rx="50" ry="16" fill="none" stroke="currentColor" stroke-width="1.5" transform="rotate(-18 62 60)"/><circle cx="96" cy="30" r="4" fill="currentColor" opacity="0.7"/><circle cx="28" cy="84" r="2.5" fill="currentColor" opacity="0.6"/><path d="M96 18v24M84 30h24" stroke="currentColor" stroke-width="1.3" opacity="0.6"/></symbol>
            <symbol id="i-motif-code" viewBox="0 0 120 120"><rect x="26" y="26" width="68" height="68" rx="12" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M50 48L36 60l14 12M70 48l14 12-14 12M65 42l-10 36" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="26" cy="44" r="3" fill="currentColor"/><circle cx="94" cy="76" r="3" fill="currentColor"/></symbol>
            <symbol id="i-motif-chem" viewBox="0 0 120 120"><polygon points="62,22 92,39 92,75 62,92 32,75 32,39" fill="none" stroke="currentColor" stroke-width="1.6"/><polygon points="62,33 82,45 82,69 62,81 42,69 42,45" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="6 4"/><circle cx="62" cy="22" r="3.5" fill="currentColor"/><circle cx="92" cy="75" r="3.5" fill="currentColor"/><circle cx="32" cy="75" r="3.5" fill="currentColor"/></symbol>
            <symbol id="i-motif-bio" viewBox="0 0 120 120"><path d="M38 20c0 24 44 26 44 40s-44 16-44 40M82 20c0 24-44 26-44 40s44 16 44 40" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M43 32h34M46 46h28M46 74h28M43 88h34" stroke="currentColor" stroke-width="1.4" opacity="0.7"/></symbol>
            <symbol id="i-motif-eco" viewBox="0 0 120 120"><circle cx="62" cy="60" r="40" fill="none" stroke="currentColor" stroke-width="1.4" opacity="0.55"/><path d="M36 86C36 46 66 26 94 26c0 28-18 60-58 60z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M30 92c18-18 36-34 64-66" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></symbol>
            <symbol id="i-motif-ling" viewBox="0 0 120 120"><rect x="26" y="24" width="68" height="72" rx="10" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M40 44h40M40 58h32M40 72h22" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="80" cy="76" r="10" fill="none" stroke="currentColor" stroke-width="1.5"/></symbol>
            <symbol id="i-motif-multi" viewBox="0 0 120 120"><polygon points="60,18 98,42 98,78 60,102 22,78 22,42" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M60 18v84M22 42l38 22 38-22M60 64l38 14M60 64L22 78" fill="none" stroke="currentColor" stroke-width="1.3" opacity="0.65"/></symbol>
        `;
        document.body.prepend(sprite);
    }

    // ─── Progressive Enhancement Polyfills (Loaded ONLY when missing) ────────
    function loadProgressivePolyfills() {
        if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
            import('https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js').catch(() => {});
        }
        if (!('commandForElement' in HTMLButtonElement.prototype)) {
            import('https://esm.run/invokers-polyfill').catch(() => {});
        }
    }

    // ─── Cross-Document View Transition Direction Helper ─────────────────────
    window.addEventListener('pagereveal', (e) => {
        if (!e.viewTransition || !window.navigation?.activation) return;
        try {
            const fromPath = new URL(window.navigation.activation.from.url).pathname.split('/').pop() || 'index.html';
            const toPath = new URL(window.navigation.activation.entry.url).pathname.split('/').pop() || 'index.html';
            const fromD = PAGE_DEPTH[fromPath] ?? 0;
            const toD = PAGE_DEPTH[toPath] ?? 0;
            if (toD > fromD) e.viewTransition.types.add('next');
            else if (toD < fromD) e.viewTransition.types.add('previous');
        } catch (_) {}
    });

    // ─── Color Scheme Controller (System Default + User Override) ────────────
    function getStoredTheme() {
        try { return localStorage.getItem(THEME_KEY); } catch (_) { return null; }
    }

    function getOsScheme() {
        return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }

    function getResolvedScheme() {
        const stored = getStoredTheme();
        return (stored === 'light' || stored === 'dark') ? stored : getOsScheme();
    }

    function applyColorSchemeMeta(value) {
        const meta = document.querySelector('meta[name="color-scheme"]');
        if (meta) meta.setAttribute('content', value || 'light dark');
        const resolved = (value === 'light' || value === 'dark') ? value : getOsScheme();
        document.documentElement.dataset.themeResolved = resolved;
        document.documentElement.setAttribute('data-theme', resolved);
        document.documentElement.style.colorScheme = (value === 'light' || value === 'dark') ? value : 'light dark';
        updateThemeControlsUI();
        window.dispatchEvent(new CustomEvent('co:theme-changed', { detail: { stored: getStoredTheme(), resolved } }));
    }

    function setThemePreference(mode) {
        try {
            if (mode === 'light' || mode === 'dark') {
                localStorage.setItem(THEME_KEY, mode);
                applyColorSchemeMeta(mode);
            } else {
                localStorage.removeItem(THEME_KEY);
                applyColorSchemeMeta('light dark');
            }
        } catch (_) {
            applyColorSchemeMeta(mode === 'light' || mode === 'dark' ? mode : 'light dark');
        }
    }

    function toggleTwoStateTheme() {
        const current = getResolvedScheme();
        const target = current === 'dark' ? 'light' : 'dark';
        const os = getOsScheme();
        // Per dark-mode-toggle guide: if toggling back to OS preference, remove stored key
        if (target === os) {
            setThemePreference('system');
        } else {
            setThemePreference(target);
        }
    }

    function updateThemeControlsUI() {
        const resolved = getResolvedScheme();
        const btn = document.getElementById('btn-theme-toggle');
        if (btn) {
            const label = resolved === 'dark' ? 'Alternar para tema claro' : 'Alternar para tema escuro';
            btn.setAttribute('aria-label', label);
            btn.setAttribute('title', label);
            btn.dataset.resolved = resolved;
            const srText = btn.querySelector('.theme-sr-label');
            if (srText) srText.textContent = label;
        }
    }

    window.addEventListener('storage', (e) => {
        if (e.key === THEME_KEY) applyColorSchemeMeta(e.newValue || 'light dark');
    });

    if (window.matchMedia) {
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
            if (!getStoredTheme()) applyColorSchemeMeta('light dark');
        });
    }

    // ─── Dialog Top-Layer Exit Animation + Closedby Fallback ─────────────────
    let _supportsDisplayTransition;
    function canTransitionDisplay() {
        if (_supportsDisplayTransition !== undefined) return _supportsDisplayTransition;
        if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
            return false;
        }
        const probe = document.createElement('div');
        probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
        document.body.appendChild(probe);
        getComputedStyle(probe).display;
        probe.style.display = 'none';
        _supportsDisplayTransition = getComputedStyle(probe).display === 'block';
        probe.remove();
        return _supportsDisplayTransition;
    }

    function supportsTopLayerExit() {
        return Boolean(window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay());
    }

    function openDialog(dialog) {
        if (!dialog) return;
        dialog.removeAttribute('data-closing');
        if (typeof dialog.showModal === 'function') {
            if (!dialog.open) dialog.showModal();
        } else {
            dialog.setAttribute('open', '');
        }
    }

    async function closeDialog(dialog) {
        if (!dialog || !dialog.open) return;
        if (!supportsTopLayerExit()) {
            dialog.setAttribute('data-closing', '');
            const animations = typeof dialog.getAnimations === 'function' ? dialog.getAnimations({ subtree: true }) : [];
            if (animations.length > 0) {
                await Promise.race([
                    Promise.allSettled(animations.map((a) => a.finished)),
                    new Promise((r) => setTimeout(r, 450))
                ]);
            }
            if (!dialog.hasAttribute('data-closing')) return;
            dialog.removeAttribute('data-closing');
        }
        if (typeof dialog.close === 'function') dialog.close();
        else dialog.removeAttribute('open');
    }

    function bindDialogAccessibility(dialog) {
        if (!dialog || dialog.dataset.coDialogBound === '1') return;
        dialog.dataset.coDialogBound = '1';

        dialog.addEventListener('close', () => {
            dialog.removeAttribute('data-closing');
            dialog.returnValue = '';
        });

        dialog.addEventListener('cancel', (event) => {
            if (!supportsTopLayerExit()) {
                event.preventDefault();
                closeDialog(dialog);
            }
        });

        // Progressive fallback for closedby="any" (pointer bounds outside modal box)
        if (!('closedBy' in HTMLDialogElement.prototype) && dialog.getAttribute('closedby') === 'any') {
            const outside = (e) => {
                const r = dialog.getBoundingClientRect();
                return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
            };
            let pressedOutside = false;
            dialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e); });
            dialog.addEventListener('pointerup', (e) => {
                if (pressedOutside && outside(e)) closeDialog(dialog);
            });
        }
    }

    // ─── Discipline & Data Helpers ───────────────────────────────────────────
    function getDisciplineMeta(materias) {
        const m = ((materias && materias[0]) || '').toLowerCase();
        if (m.includes('matemát') || m.includes('lógica') || m.includes('financ')) return { slug: 'math', tag: 'MAT', colorVar: '--subj-math', inkVar: '--subj-math-ink', icon: 'i-sub-math', motif: 'i-motif-math' };
        if (m.includes('astron')) return { slug: 'astro', tag: 'ASTRO', colorVar: '--subj-astro', inkVar: '--subj-astro-ink', icon: 'i-sub-astronomy', motif: 'i-motif-astro' };
        if (m.includes('física')) return { slug: 'physics', tag: 'FÍS', colorVar: '--subj-physics', inkVar: '--subj-physics-ink', icon: 'i-sub-physics', motif: 'i-motif-physics' };
        if (m.includes('quím')) return { slug: 'chem', tag: 'QUÍM', colorVar: '--subj-chem', inkVar: '--subj-chem-ink', icon: 'i-sub-chem', motif: 'i-motif-chem' };
        if (m.includes('inform') || m.includes('program') || m.includes('robót') || m.includes('intelig') || m.includes('quânt')) return { slug: 'code', tag: 'TECH', colorVar: '--subj-code', inkVar: '--subj-code-ink', icon: 'i-sub-code', motif: 'i-motif-code' };
        if (m.includes('sustent') || m.includes('meio ambiente') || m.includes('agro') || m.includes('geo')) return { slug: 'eco', tag: 'ECO', colorVar: '--subj-eco', inkVar: '--subj-eco-ink', icon: 'i-sub-eco', motif: 'i-motif-eco' };
        if (m.includes('biolog') || m.includes('ciências')) return { slug: 'bio', tag: 'BIO', colorVar: '--subj-bio', inkVar: '--subj-bio-ink', icon: 'i-sub-bio', motif: 'i-motif-bio' };
        if (m.includes('hist') || m.includes('filos') || m.includes('sociol') || m.includes('lingu') || m.includes('portug') || m.includes('liter')) return { slug: 'ling', tag: 'LING', colorVar: '--subj-ling', inkVar: '--subj-ling-ink', icon: 'i-sub-ling', motif: 'i-motif-ling' };
        return { slug: 'multi', tag: 'MULTI', colorVar: '--subj-multi', inkVar: '--subj-multi-ink', icon: 'i-sub-multi', motif: 'i-motif-multi' };
    }

    function parseIsoDate(iso) {
        if (!iso || typeof iso !== 'string') return null;
        const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (!m) return null;
        return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    }

    function todayLocal() {
        const n = new Date();
        return new Date(n.getFullYear(), n.getMonth(), n.getDate());
    }

    function formatDateBr(iso) {
        const d = parseIsoDate(iso);
        if (!d) return '';
        return `${String(d.getDate()).padStart(2, '0')} ${MONTHS_PT[d.getMonth()]}`;
    }

    function formatRangeBr(ev) {
        const s = ev['data-i'] || ev.data;
        const e = ev['data-f'];
        if (!s) return '';
        if (e && e !== s) return `${formatDateBr(s)} – ${formatDateBr(e)}`;
        return formatDateBr(s);
    }

    function getOlympiadStatus(o) {
        const today = todayLocal();
        const eventos = (o.eventos || []).slice().sort((a, b) => {
            return (a['data-i'] || a.data || '').localeCompare(b['data-i'] || b.data || '');
        });

        let openReg = null;
        let nextEv = null;

        for (const ev of eventos) {
            const start = parseIsoDate(ev['data-i'] || ev.data);
            const end = parseIsoDate(ev['data-f'] || ev['data-i'] || ev.data);
            if (!start || !end) continue;
            if (ev.tipo === 'Inscrição' && end >= today && !openReg) openReg = ev;
            if (end >= today && !nextEv) nextEv = ev;
        }

        const primaryEv = openReg || nextEv;
        if (openReg) {
            const end = parseIsoDate(openReg['data-f'] || openReg['data-i'] || openReg.data);
            const days = Math.round((end - today) / 86400000);
            return {
                state: 'open',
                label: days <= 7 ? `Fecha em ${Math.max(0, days)}d` : 'Inscrições abertas',
                nextEv: openReg,
                dateLabel: formatRangeBr(openReg),
                daysLeft: days,
                hasUpcoming: true
            };
        }

        if (nextEv) {
            const target = parseIsoDate(nextEv['data-i'] || nextEv.data);
            const days = Math.round((target - today) / 86400000);
            return {
                state: days <= 21 ? 'soon' : 'active',
                label: `${nextEv.tipo || 'Etapa'} · ${days >= 0 ? `em ${days}d` : 'em andamento'}`,
                nextEv,
                dateLabel: formatRangeBr(nextEv),
                daysLeft: days,
                hasUpcoming: true
            };
        }

        // Evergreen cycle summary when 2026 milestones are concluded
        const firstEv = eventos[0];
        const firstDate = firstEv ? parseIsoDate(firstEv['data-i'] || firstEv.data) : null;
        const cycleMonth = firstDate ? MONTHS_FULL[firstDate.getMonth()] : '1º semestre';
        return {
            state: 'prep',
            label: `Prep 2027 · abre em ${cycleMonth.toLowerCase()}`,
            nextEv: eventos[eventos.length - 1] || null,
            dateLabel: `Ciclo 2026 encerrado`,
            daysLeft: null,
            hasUpcoming: false
        };
    }

    function derivePerks(o) {
        const blob = [
            ...(o.premiacoes_resumo || []),
            o.incentivo || '',
            o.descricao || '',
            JSON.stringify(o.premiacoes_fases || []),
            JSON.stringify(o.como_funciona || {})
        ].join(' ').toLowerCase();

        return {
            usp: /vaga\s*ol[íi]mpic|usp|unicamp|unesp|unifei|impa\s*tech|ingresso\s*direto/.test(blob),
            cnpq: /cnpq|pic\s*jr|pibic|bolsa\s*(?:de\s*)?inicia|r\$\s*\d{3}/.test(blob),
            intl: /internacional|seletiva|imo|ipho|icho|ioi|ibo|iao|ioaa|iol|iypt/.test(blob),
            free: /gratuit|isento|sem\s*taxa|100%\s*gratuita/.test((o.como_funciona?.custo || '') + ' ' + blob)
        };
    }

    // ─── Local Watchlist, Study Tracker & Student Profile ────────────────────
    function getFavorites() {
        try {
            const raw = localStorage.getItem(FAVORITES_KEY);
            const arr = raw ? JSON.parse(raw) : [];
            return Array.isArray(arr) ? arr : [];
        } catch (_) { return []; }
    }

    function setFavorites(ids) {
        const clean = [...new Set(ids)];
        try { localStorage.setItem(FAVORITES_KEY, JSON.stringify(clean)); } catch (_) {}
        syncFavoriteBadges();
        window.dispatchEvent(new CustomEvent('co:favorites-changed', { detail: { ids: clean } }));
        return clean;
    }

    function toggleFavorite(id, sigla) {
        const current = getFavorites();
        const exists = current.includes(id);
        const next = exists ? current.filter(x => x !== id) : [...current, id];
        setFavorites(next);
        if (window.CalendarioTelemetry) {
            window.CalendarioTelemetry.trackCompetitionInteraction(
                exists ? 'remove_saved_route' : 'add_saved_route',
                id,
                sigla || id
            );
        }
        toast(exists
            ? `${sigla || 'Olimpíada'} removida da Minha Rota.`
            : `${sigla || 'Olimpíada'} salva na Minha Rota.`,
            exists ? 'info' : 'success'
        );
        return !exists;
    }

    function getStudiedSet() {
        try {
            const raw = localStorage.getItem(STUDIED_KEY);
            return new Set(raw ? JSON.parse(raw) : []);
        } catch (_) { return new Set(); }
    }

    function toggleStudiedItem(key) {
        const set = getStudiedSet();
        const active = set.has(key);
        if (active) set.delete(key);
        else set.add(key);
        try { localStorage.setItem(STUDIED_KEY, JSON.stringify([...set])); } catch (_) {}
        window.dispatchEvent(new CustomEvent('co:studied-changed', { detail: { keys: [...set] } }));
        return !active;
    }

    function getStudentProfile() {
        try {
            const raw = localStorage.getItem(PROFILE_KEY);
            return raw ? JSON.parse(raw) : { nivel: 'Todas', interesse: 'Todas' };
        } catch (_) { return { nivel: 'Todas', interesse: 'Todas' }; }
    }

    function saveStudentProfile(profile) {
        try { localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); } catch (_) {}
    }

    // ─── ICS Calendar Exporter ───────────────────────────────────────────────
    function escapeIcs(s) {
        return String(s || '').replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');
    }

    function toIcsDate(iso) {
        return String(iso || '').replace(/-/g, '').slice(0, 8);
    }

    function nextIcsDay(iso) {
        const d = parseIsoDate(iso);
        if (!d) return toIcsDate(iso);
        d.setDate(d.getDate() + 1);
        return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
    }

    function exportOlimpiadasIcs(olimpiadasList, filename = 'minha-rota-olimpica-2026.ics') {
        const events = [];
        for (const o of (olimpiadasList || [])) {
            for (const ev of (o.eventos || [])) {
                const start = ev['data-i'] || ev.data;
                if (!start) continue;
                const end = ev['data-f'] || start;
                events.push([
                    'BEGIN:VEVENT',
                    `UID:${o.id}-${toIcsDate(start)}-${Math.random().toString(36).slice(2, 7)}@calendarioolimpico.com.br`,
                    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z`,
                    `DTSTART;VALUE=DATE:${toIcsDate(start)}`,
                    `DTEND;VALUE=DATE:${nextIcsDay(end)}`,
                    `SUMMARY:${escapeIcs(`${o.sigla} · ${ev.tipo}: ${ev.descricao || o.nome}`)}`,
                    `DESCRIPTION:${escapeIcs(`${o.nome}\n${ev.descricao || ''}\nSite: ${o.site_oficial || ''}`)}`,
                    'END:VEVENT'
                ].join('\r\n'));
            }
        }

        if (!events.length) {
            toast('Nenhum evento válido encontrado para exportar.', 'warn');
            return 0;
        }

        const cal = [
            'BEGIN:VCALENDAR',
            'VERSION:2.0',
            'PRODID:-//Calendario Olimpico//Minha Rota 2026//PT',
            'CALSCALE:GREGORIAN',
            ...events,
            'END:VCALENDAR'
        ].join('\r\n');

        const blob = new Blob([cal], { type: 'text/calendar;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        toast(`${events.length} marcos exportados para ${filename}.`, 'success');
        return events.length;
    }

    // ─── Unified Toast System (Zero Emojis) ──────────────────────────────────
    function ensureToastContainer() {
        let el = document.getElementById('toast-container');
        if (!el) {
            el = document.createElement('div');
            el.id = 'toast-container';
            el.className = 'toasts';
            el.setAttribute('aria-live', 'polite');
            document.body.appendChild(el);
        }
        return el;
    }

    function toast(message, tone = 'info') {
        const container = ensureToastContainer();
        const iconId = tone === 'success' ? 'i-check' : tone === 'warn' ? 'i-clock' : 'i-sparkle';
        const pill = document.createElement('div');
        pill.className = `toast toast--${tone}`;
        pill.setAttribute('role', 'status');
        pill.innerHTML = `<svg class="icon icon--sm" aria-hidden="true"><use href="#${iconId}"/></svg><span>${escapeHtml(message)}</span>`;
        container.appendChild(pill);
        setTimeout(() => {
            pill.classList.add('is-leaving');
            setTimeout(() => pill.remove(), 220);
        }, 3200);
    }

    // ─── Header Navigation Renderer (navbar guide compliant) ─────────────────
    function mountHeader() {
        const currentPage = getCurrentPageKey();
        if (currentPage === 'admin') return;

        let header = document.getElementById('navbar') || document.querySelector('header.site-header, header.navbar');
        if (!header) {
            header = document.createElement('header');
            document.body.prepend(header);
        }
        header.id = 'navbar';
        header.className = 'site-header';

        const navLinksHtml = NAV_ITEMS.map(item => {
            const isCurrent = item.page === currentPage;
            return `<li><a href="${item.href}"${isCurrent ? ' aria-current="page"' : ''}><span>${item.label}</span></a></li>`;
        }).join('');

        header.innerHTML = `
            <div class="header-inner wrap">
                <a class="brand" href="index.html" aria-label="Calendário Olímpico — Início">
                    <span class="brand__mark" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
                    <span class="brand__text">
                        <strong class="brand__name">Calendário Olímpico</strong>
                        <span class="brand__tag">Atlas Científico</span>
                    </span>
                </a>

                <nav class="site-nav" aria-label="Navegação Principal">
                    <ul id="site-menu" class="site-menu" popover="auto">
                        ${navLinksHtml}
                    </ul>
                </nav>

                <div class="header-actions">
                    <button type="button" id="btn-open-route-drawer" class="btn-utility btn-route" aria-haspopup="dialog">
                        <svg class="icon icon--sm" aria-hidden="true"><use href="#i-bookmark-fill"/></svg>
                        <span class="btn-utility__label">Minha Rota</span>
                        <span id="route-count-badge" class="count-badge">0</span>
                    </button>

                    <button type="button" id="btn-theme-toggle" class="btn-icon-toggle" aria-label="Alternar tema de cor" title="Alternar tema claro ou escuro">
                        <svg class="icon icon--sm icon-sun" aria-hidden="true"><use href="#i-sun"/></svg>
                        <svg class="icon icon--sm icon-moon" aria-hidden="true"><use href="#i-moon"/></svg>
                        <span class="visually-hidden theme-sr-label">Alternar tema de cor</span>
                    </button>

                    <button type="button" id="btn-mobile-menu" class="menu-button" popovertarget="site-menu" popovertargetaction="toggle" aria-controls="site-menu" aria-label="Abrir menu de páginas">
                        <svg class="icon icon--sm" aria-hidden="true"><use href="#i-menu"/></svg>
                        <span>Menu</span>
                    </button>
                </div>
            </div>
        `;

        // Responsive navbar width observer (collapsed popover when narrow, inline when fits)
        const inner = header.querySelector('.header-inner');
        const siteMenu = document.getElementById('site-menu');
        const menuBtn = document.getElementById('btn-mobile-menu');
        let lastWidth = header.clientWidth;

        function syncNavLayout() {
            if (!inner || !siteMenu) return;
            const wasOpen = siteMenu.matches(':popover-open') || siteMenu.classList.contains(':popover-open');
            header.classList.add('is-measuring', 'is-wide');
            siteMenu.removeAttribute('popover');
            const fits = inner.scrollWidth <= inner.clientWidth + 1;
            header.classList.toggle('is-wide', fits);
            if (fits) {
                siteMenu.removeAttribute('popover');
                if (menuBtn) menuBtn.hidden = true;
            } else {
                siteMenu.setAttribute('popover', 'auto');
                if (menuBtn) menuBtn.hidden = false;
                if (wasOpen && typeof siteMenu.showPopover === 'function') {
                    try { siteMenu.showPopover(); } catch (_) {}
                }
            }
            requestAnimationFrame(() => header.classList.remove('is-measuring'));
        }

        if (typeof ResizeObserver !== 'undefined') {
            const ro = new ResizeObserver(() => {
                const w = header.clientWidth;
                if (!header.classList.contains('is-wide') && w < lastWidth) {
                    lastWidth = w;
                    return;
                }
                lastWidth = w;
                syncNavLayout();
            });
            ro.observe(header);
            if (siteMenu) ro.observe(siteMenu);
        }

        if (document.fonts?.ready) {
            document.fonts.ready.then(syncNavLayout).catch(() => {});
        }
        syncNavLayout();

        const themeBtn = document.getElementById('btn-theme-toggle');
        if (themeBtn) themeBtn.addEventListener('click', toggleTwoStateTheme);

        const routeBtn = document.getElementById('btn-open-route-drawer');
        if (routeBtn) routeBtn.addEventListener('click', openRouteDrawer);

        updateThemeControlsUI();
        syncFavoriteBadges();
    }

    // ─── Unified Footer & License Modal ──────────────────────────────────────
    function mountFooterAndLicense() {
        const currentPage = getCurrentPageKey();
        if (currentPage === 'admin') return;

        // Clean legacy bottom mobile tabbars if present in static HTML
        document.querySelectorAll('nav.tabbar').forEach(el => el.remove());

        let footer = document.querySelector('footer.footer, footer.site-footer');
        if (!footer) {
            footer = document.createElement('footer');
            document.body.appendChild(footer);
        }
        footer.className = 'site-footer wrap';
        footer.innerHTML = `
            <div class="site-footer__brand">
                <p><strong>Calendário Olímpico</strong> — Central Nacional de Competições Científicas (2026/2027)</p>
                <span class="site-footer__version">Software Livre GNU AGPLv3 · Edição 2026.2</span>
            </div>
            <ul class="site-footer__links">
                ${NAV_ITEMS.map(item => `<li><a href="${item.href}"${item.page === currentPage ? ' aria-current="page"' : ''}>${item.label}</a></li>`).join('')}
                <li><a href="https://github.com/webglossdev/calendario-olimpico" target="_blank" rel="noopener noreferrer">GitHub</a></li>
                <li><button type="button" id="license-btn" class="btn-plain">Licença AGPLv3</button></li>
                <li><a href="admin.html" class="site-footer__admin">Editorial / Admin</a></li>
            </ul>
        `;

        // Remove legacy div.scrim#license-modal if present and mount clean native <dialog>
        const legacyLicense = document.getElementById('license-modal');
        if (legacyLicense && legacyLicense.tagName !== 'DIALOG') legacyLicense.remove();

        let dialog = document.getElementById('license-modal');
        if (!dialog) {
            dialog = document.createElement('dialog');
            dialog.id = 'license-modal';
            dialog.className = 'co-dialog co-dialog--compact';
            dialog.setAttribute('closedby', 'any');
            dialog.setAttribute('aria-labelledby', 'license-title');
            dialog.innerHTML = `
                <div class="co-dialog__surface">
                    <header class="co-dialog__header">
                        <div>
                            <span class="co-dialog__eyebrow">Código Aberto Cívico</span>
                            <h2 id="license-title">Licença Livre GNU AGPLv3</h2>
                        </div>
                        <button type="button" class="btn-icon-close" data-dialog-close aria-label="Fechar licença">
                            <svg class="icon icon--sm" aria-hidden="true"><use href="#i-xmark"/></svg>
                        </button>
                    </header>
                    <div class="co-dialog__body">
                        <p>Este é um projeto de <strong>Software Livre</strong> sob a <strong>GNU Affero General Public License v3.0 (AGPLv3)</strong>.</p>
                        <ol class="license-list">
                            <li><strong>Uso livre:</strong> gratuito para qualquer estudante, professor, escola ou clube científico.</li>
                            <li><strong>Auditável:</strong> dados e regras transparentes no repositório público.</li>
                            <li><strong>Copyleft de rede (Seção 13):</strong> instâncias derivadas na web mantêm a mesma liberdade de código-fonte.</li>
                        </ol>
                    </div>
                    <footer class="co-dialog__footer">
                        <a class="btn btn--tinted" href="https://www.gnu.org/licenses/agpl-3.0.html" target="_blank" rel="noopener noreferrer">Texto Oficial GNU</a>
                        <button type="button" class="btn btn--prominent" data-dialog-close>Entendido</button>
                    </footer>
                </div>
            `;
            document.body.appendChild(dialog);
        }

        bindDialogAccessibility(dialog);
        const licenseBtn = document.getElementById('license-btn');
        if (licenseBtn) licenseBtn.addEventListener('click', () => openDialog(dialog));
        dialog.querySelectorAll('[data-dialog-close]').forEach(btn => {
            btn.addEventListener('click', () => closeDialog(dialog));
        });
    }

    // ─── Global "Minha Rota Olímpica" Slide-Over Drawer ──────────────────────
    function ensureRouteDrawer() {
        let drawer = document.getElementById('route-drawer');
        if (drawer) return drawer;

        drawer = document.createElement('dialog');
        drawer.id = 'route-drawer';
        drawer.className = 'route-drawer';
        drawer.setAttribute('closedby', 'any');
        drawer.setAttribute('aria-labelledby', 'route-drawer-title');
        drawer.innerHTML = `
            <div class="route-drawer__panel">
                <header class="route-drawer__header">
                    <div>
                        <span class="co-dialog__eyebrow">Seu Plano Pessoal</span>
                        <h2 id="route-drawer-title">Minha Rota Olímpica</h2>
                    </div>
                    <button type="button" class="btn-icon-close" data-drawer-close aria-label="Fechar Minha Rota">
                        <svg class="icon icon--sm" aria-hidden="true"><use href="#i-xmark"/></svg>
                    </button>
                </header>
                <div id="route-drawer-body" class="route-drawer__body"></div>
                <footer class="route-drawer__footer">
                    <button type="button" id="btn-export-route-ics" class="btn btn--prominent">
                        <svg class="icon icon--sm" aria-hidden="true"><use href="#i-download"/></svg>
                        <span>Exportar Minha Rota (.ics)</span>
                    </button>
                </footer>
            </div>
        `;
        document.body.appendChild(drawer);
        bindDialogAccessibility(drawer);

        drawer.querySelectorAll('[data-drawer-close]').forEach(btn => {
            btn.addEventListener('click', () => closeDialog(drawer));
        });

        const exportBtn = document.getElementById('btn-export-route-ics');
        if (exportBtn) {
            exportBtn.addEventListener('click', () => {
                const favIds = getFavorites();
                const data = window.OLIMPIADAS_DATA || [];
                const savedList = data.filter(o => favIds.includes(o.id));
                if (!savedList.length) {
                    toast('Salve ao menos uma olimpíada antes de exportar.', 'warn');
                    return;
                }
                exportOlimpiadasIcs(savedList, 'minha-rota-olimpica-2026.ics');
            });
        }

        window.addEventListener('co:favorites-changed', renderRouteDrawerBody);
        return drawer;
    }

    function renderRouteDrawerBody() {
        const body = document.getElementById('route-drawer-body');
        if (!body) return;

        const data = window.OLIMPIADAS_DATA || [];
        const favIds = getFavorites();
        const saved = data.filter(o => favIds.includes(o.id));
        const exportBtn = document.getElementById('btn-export-route-ics');
        if (exportBtn) exportBtn.disabled = saved.length === 0;

        if (!saved.length) {
            const starters = ['obmep2026', 'oba2026', 'obi2026'].map(id => data.find(x => x.id === id)).filter(Boolean);
            body.innerHTML = `
                <div class="route-empty">
                    <p class="route-empty__title">Sua rota ainda está vazia.</p>
                    <p class="route-empty__desc">Salve suas competições-alvo para acompanhar prazos, acessar provas anteriores rapidamente e gerar um arquivo .ics exclusivo para sua agenda.</p>
                    ${starters.length ? `
                        <div class="route-starters">
                            <span class="route-starters__label">Sugestões populares para começar:</span>
                            ${starters.map(o => `
                                <div class="route-starter-row">
                                    <div>
                                        <strong>${escapeHtml(o.sigla)}</strong>
                                        <span>${escapeHtml(o.materias?.[0] || 'Científica')}</span>
                                    </div>
                                    <button type="button" class="btn btn--tinted btn--small" data-quick-save="${escapeHtml(o.id)}" data-sigla="${escapeHtml(o.sigla)}">
                                        <svg class="icon icon--sm" aria-hidden="true"><use href="#i-plus"/></svg>
                                        Salvar
                                    </button>
                                </div>
                            `).join('')}
                        </div>
                    ` : ''}
                </div>
            `;
            body.querySelectorAll('[data-quick-save]').forEach(btn => {
                btn.addEventListener('click', () => {
                    toggleFavorite(btn.dataset.quickSave, btn.dataset.sigla);
                });
            });
            return;
        }

        const studied = getStudiedSet();
        let routeTotalMats = 0;
        let routeDoneMats = 0;
        for (const o of saved) {
            const mats = o.materiais_estudo || [];
            routeTotalMats += mats.length;
            routeDoneMats += mats.filter(m => studied.has(`${o.id}::${m.url}`)).length;
        }
        const routePct = routeTotalMats > 0 ? Math.round((routeDoneMats / routeTotalMats) * 100) : 0;

        body.innerHTML = `
            <div class="route-progress-card">
                <div class="route-progress-card__top">
                    <span><strong>${saved.length}</strong> ${saved.length === 1 ? 'competição na rota' : 'competições na rota'}</span>
                    <span class="tabular route-progress-card__pct">${routeDoneMats}/${routeTotalMats} estudados</span>
                </div>
                <div class="progress-track" aria-hidden="true">
                    <span class="progress-track__fill" style="width:${routePct}%"></span>
                </div>
            </div>
            <ul class="route-items">
                ${saved.map(o => {
                    const status = getOlympiadStatus(o);
                    const meta = getDisciplineMeta(o.materias);
                    const mats = o.materiais_estudo || [];
                    const doneCount = mats.filter(m => studied.has(`${o.id}::${m.url}`)).length;
                    return `
                        <li class="route-item">
                            <div class="route-item__top">
                                <span class="subj-dot" style="--dot-color: var(${meta.colorVar})" aria-hidden="true"></span>
                                <strong class="route-item__sigla">${escapeHtml(o.sigla)}</strong>
                                <span class="status-pill status-pill--${status.state}">${escapeHtml(status.label)}</span>
                                <button type="button" class="btn-icon-remove" data-remove-route="${escapeHtml(o.id)}" data-sigla="${escapeHtml(o.sigla)}" aria-label="Remover ${escapeHtml(o.sigla)} da Minha Rota" title="Remover">
                                    <svg class="icon icon--sm" aria-hidden="true"><use href="#i-trash"/></svg>
                                </button>
                            </div>
                            <p class="route-item__name">${escapeHtml(o.nome)}</p>
                            <div class="route-item__meta">
                                <span>${escapeHtml(status.dateLabel)}</span>
                                ${mats.length ? `<span>${doneCount}/${mats.length} estudados</span>` : ''}
                            </div>
                            <div class="route-item__actions">
                                <a class="route-action-link" href="provas.html?q=${encodeURIComponent(o.sigla)}">Provas e roteiros</a>
                                <a class="route-action-link" href="index.html?open=${encodeURIComponent(o.id)}">Abrir dossiê</a>
                            </div>
                        </li>
                    `;
                }).join('')}
            </ul>
        `;

        body.querySelectorAll('[data-remove-route]').forEach(btn => {
            btn.addEventListener('click', () => {
                toggleFavorite(btn.dataset.removeRoute, btn.dataset.sigla);
            });
        });
    }

    function openRouteDrawer() {
        const drawer = ensureRouteDrawer();
        renderRouteDrawerBody();
        openDialog(drawer);
    }

    function syncFavoriteBadges() {
        const count = getFavorites().length;
        const badge = document.getElementById('route-count-badge');
        if (badge) {
            badge.textContent = String(count);
            badge.classList.toggle('has-items', count > 0);
        }
    }

    // ─── Horizontal Scroller Fade Mask Polyfill Fallback (tabs guide) ───────
    function initScrollFadeObservers() {
        if (window.CSS?.supports?.('animation-timeline', 'scroll()')) return;
        document.querySelectorAll('.scroll-fade-x').forEach(scroller => {
            if (scroller.dataset.fadeBound === '1') return;
            scroller.dataset.fadeBound = '1';
            const first = scroller.firstElementChild;
            const last = scroller.lastElementChild;
            if (!first || !last) return;
            const io = new IntersectionObserver(entries => {
                for (const entry of entries) {
                    if (entry.target === first) scroller.classList.toggle('more-start', entry.intersectionRatio < 1);
                    if (entry.target === last) scroller.classList.toggle('more-end', entry.intersectionRatio < 1);
                }
            }, { root: scroller, threshold: 0.99 });
            io.observe(first);
            io.observe(last);
        });
    }

    // ─── Keyboard Shortcuts (/ focus search, Ctrl+Shift+A editorial panel) ──
    function bindGlobalShortcuts() {
        window.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.shiftKey && (e.key === 'A' || e.key === 'a')) {
                e.preventDefault();
                window.location.href = 'admin.html';
                return;
            }
            if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
                const active = document.activeElement;
                if (active && (/INPUT|TEXTAREA|SELECT/.test(active.tagName) || active.isContentEditable)) return;
                const searchInput = document.querySelector('#search-bar, #timeline-search, #provas-search, #programas-search');
                if (searchInput) {
                    e.preventDefault();
                    searchInput.focus();
                }
            }
        });
    }

    function boot() {
        injectSvgSprite();
        loadProgressivePolyfills();
        applyColorSchemeMeta(getStoredTheme() || 'light dark');
        mountHeader();
        mountFooterAndLicense();
        ensureRouteDrawer();
        initScrollFadeObservers();
        bindGlobalShortcuts();
    }

    window.CalendarioShell = {
        escapeHtml,
        getDisciplineMeta,
        parseIsoDate,
        todayLocal,
        formatDateBr,
        formatRangeBr,
        getOlympiadStatus,
        derivePerks,
        MONTHS_PT,
        MONTHS_FULL,
        getFavorites,
        setFavorites,
        toggleFavorite,
        getStudiedSet,
        toggleStudiedItem,
        getStudentProfile,
        saveStudentProfile,
        exportOlimpiadasIcs,
        openRouteDrawer,
        openDialog,
        closeDialog,
        bindDialogAccessibility,
        toast,
        setThemePreference,
        getThemePreference: () => getStoredTheme() || 'system',
        getResolvedScheme,
        initScrollFadeObservers
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();
