/* ═══════════════════════════════════════════════════════════════════════════
   Calendário Olímpico — Página Calendário 2027 (calendario.html)
   Vanilla JS · Zero Dependencies · Strict XSS Hygiene · GNU AGPLv3
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
    'use strict';

    const Shell = window.Shell;
    if (!Shell) return;

    const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    const MONTHS_FULL = [
        'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
        'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
    ];

    const state = {
        query: '',
        level: 'todos',
        area: 'todas',
        type: 'todos',
        onlyFree: false,
        onlyRota: false
    };

    const allItems = Shell.getData();

    // ─── Helpers ─────────────────────────────────────────────────────────────
    function norm(s) {
        return Shell.normalize(s);
    }

    function parseDate(iso) {
        const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (!m) return null;
        return {
            year: Number(m[1]),
            month: Number(m[2]) - 1,
            day: Number(m[3])
        };
    }

    function daysInMonth(year, monthIdx) {
        return new Date(year, monthIdx + 1, 0).getDate();
    }

    function getEventKind(ev) {
        const t = norm(ev?.tipo || ev?.descricao || '');
        if (t.includes('inscri')) return 'inscricao';
        if (t.includes('premia') || t.includes('result')) return 'resultado';
        return 'prova';
    }

    function getEventLabel(kind) {
        if (kind === 'inscricao') return 'Inscrição';
        if (kind === 'resultado') return 'Resultado / Premiação';
        return 'Prova';
    }

    function getEventBadgeClass(kind) {
        if (kind === 'inscricao') return 'badge--emerald';
        if (kind === 'resultado') return 'badge--amber';
        return 'badge--cobalt';
    }

    function matchesArea(item, area) {
        if (area === 'todas') return true;
        const mats = (item.materias || []).map(norm).join(' ');
        switch (area) {
            case 'Matemática':
                return /matematica|logica|estatistica|libras/.test(mats);
            case 'Física':
                return /fisica/.test(mats);
            case 'Astronomia':
                return /astronomia|astronautica/.test(mats);
            case 'Química':
                return /quimica|nanotecnologia/.test(mats);
            case 'Biologia':
                return /biologia|biotecnologia|medicina|saude|ciencias da terra|neurociencias|meio ambiente|zootecnia|agropecuaria/.test(mats);
            case 'Informática & IA':
                return /informatica|programacao|inteligencia artificial|computacao|tecnologia|pensamento computacional|seguranca cibernetica|ciencia de dados/.test(mats);
            case 'Robótica':
                return /robotica|engenharia/.test(mats);
            case 'Humanas & Finanças':
                return /historia|geografia|filosofia|sociologia|economia|financas|negocios|administracao|empreendedorismo|geopolitica|linguistica|lingua portuguesa|lingua inglesa|espanhol|idiomas|interpretacao|literatura|gramatica|redacao|educacao financeira|africanidades|povos originarios|cultura|audiovisual|cinema|artes|direito|cidadania|ciencias humanas/.test(mats);
            default:
                return mats.includes(norm(area));
        }
    }

    function getFilteredItems() {
        const rotaSet = new Set(Shell.getRota().map((s) => s.toUpperCase()));
        return allItems.filter((item) => {
            if (state.onlyRota && !rotaSet.has(String(item.sigla || '').toUpperCase())) return false;
            if (state.onlyFree && !item.gratuita) return false;
            if (state.type !== 'todos' && item.tipo !== state.type) return false;
            if (state.level !== 'todos') {
                const niveis = (item.nivel_escolar || []).map(norm);
                if (!niveis.includes(norm(state.level))) return false;
            }
            if (!matchesArea(item, state.area)) return false;
            if (state.query.trim()) {
                const q = norm(state.query);
                const hay = norm([
                    item.sigla,
                    item.nome,
                    (item.materias || []).join(' '),
                    (item.nivel_escolar || []).join(' '),
                    item.tipo
                ].join(' '));
                if (!hay.includes(q)) return false;
            }
            return true;
        });
    }

    function hasActiveFilters() {
        return (
            state.query.trim() !== '' ||
            state.level !== 'todos' ||
            state.area !== 'todas' ||
            state.type !== 'todos' ||
            state.onlyFree ||
            state.onlyRota
        );
    }

    function getMonthBarsForItem(item, monthIdx) {
        const events = Array.isArray(item.eventos) ? item.eventos : [];
        const bars = [];

        events.forEach((ev) => {
            const start = parseDate(ev['data-i'] || ev.data);
            const end = parseDate(ev['data-f'] || ev['data-i'] || ev.data);
            if (!start || !end) return;

            const startVal = start.year * 12 + start.month;
            const endVal = end.year * 12 + end.month;
            const candidateYears = start.year === end.year ? [start.year] : [start.year, end.year];

            for (const targetYear of candidateYears) {
                const targetVal = targetYear * 12 + monthIdx;
                if (targetVal < startVal || targetVal > endVal) continue;

                const maxDay = daysInMonth(targetYear, monthIdx);
                const segStart = (start.month === monthIdx && start.year === targetYear) ? start.day : 1;
                const segEnd = (end.month === monthIdx && end.year === targetYear) ? end.day : maxDay;

                const leftPct = Math.max(0, Math.min(92, ((segStart - 1) / maxDay) * 100));
                const rawWidth = ((segEnd - segStart + 1) / maxDay) * 100;
                const widthPct = Math.max(12, Math.min(100 - leftPct, rawWidth));
                const kind = getEventKind(ev);
                const yearNote = start.year !== end.year ? ` [${targetYear}]` : '';

                bars.push({
                    kind,
                    leftPct: Number(leftPct.toFixed(1)),
                    widthPct: Number(widthPct.toFixed(1)),
                    title: `${getEventLabel(kind)}: ${ev.descricao || ''} (${Shell.formatDateBR(ev['data-i'] || ev.data)})${yearNote}`
                });
            }
        });

        return bars;
    }

    // ─── Renderers ───────────────────────────────────────────────────────────
    function renderDesktopTimeline(filtered) {
        const container = document.getElementById('timeline-desktop');
        if (!container) return;

        if (!filtered.length) {
            container.innerHTML = '';
            container.hidden = true;
            return;
        }
        container.hidden = false;

        const headerHtml = `
            <div role="rowgroup">
                <div class="timeline-desktop__header" role="row">
                    <div role="columnheader">Competição · 2027</div>
                    ${MONTHS.map((m) => `<div role="columnheader">${Shell.escapeHtml(m)}</div>`).join('')}
                </div>
            </div>
        `;

        const rowsHtml = filtered.map((item) => {
            const sigla = String(item.sigla || '');
            const sub = item.gratuita ? 'Gratuita' : (item.escola_publica_gratuita ? 'Grátis na pública' : 'Com taxa');

            const cellsHtml = MONTHS.map((_m, monthIdx) => {
                const bars = getMonthBarsForItem(item, monthIdx);
                const barsHtml = bars.slice(0, 3).map((bar) => (
                    `<span class="timeline-bar-wrap" title="${Shell.escapeHtml(bar.title)}"><span class="timeline-bar timeline-bar--${Shell.escapeHtml(bar.kind)}" style="left:${bar.leftPct}%;width:${bar.widthPct}%;"></span></span>`
                )).join('');
                return `<div class="timeline-desktop__cell" role="cell">${barsHtml}</div>`;
            }).join('');

            return `
                <div class="timeline-desktop__row" role="row" tabindex="0" data-open-sigla="${Shell.escapeHtml(sigla)}" aria-label="Abrir ficha de ${Shell.escapeHtml(sigla)} (${Shell.escapeHtml(sub)})">
                    <div class="timeline-desktop__label" role="rowheader">
                        <div class="timeline-desktop__sigla">
                            <span>${Shell.escapeHtml(sigla)}</span>
                            <span class="timeline-desktop__sub">${Shell.escapeHtml(sub)}</span>
                        </div>
                    </div>
                    ${cellsHtml}
                </div>
            `;
        }).join('');

        container.innerHTML = headerHtml + `<div role="rowgroup">${rowsHtml}</div>`;

        container.querySelectorAll('[data-open-sigla]').forEach((row) => {
            row.addEventListener('click', () => {
                Shell.openDossier(row.dataset.openSigla || '');
            });
            row.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    Shell.openDossier(row.dataset.openSigla || '');
                }
            });
        });
    }

    function renderMobileTimeline(filtered) {
        const container = document.getElementById('timeline-mobile');
        if (!container) return;

        if (!filtered.length) {
            container.innerHTML = '';
            container.hidden = true;
            return;
        }
        container.hidden = false;

        const buckets = Array.from({ length: 12 }, () => []);

        filtered.forEach((item) => {
            const sigla = String(item.sigla || '');
            const events = Array.isArray(item.eventos) ? item.eventos : [];
            events.forEach((ev) => {
                const start = parseDate(ev['data-i'] || ev.data);
                if (!start || start.month < 0 || start.month > 11) return;
                const endIso = ev['data-f'] || '';
                const dateLabel = endIso
                    ? `${String(start.day).padStart(2, '0')} ${MONTHS[start.month]} – ${Shell.formatDateBR(endIso).slice(0, 6)}`
                    : `${String(start.day).padStart(2, '0')} ${MONTHS[start.month]}`;

                buckets[start.month].push({
                    sigla,
                    day: start.day,
                    dateLabel,
                    kind: getEventKind(ev),
                    desc: ev.descricao || getEventLabel(getEventKind(ev))
                });
            });
        });

        const cardsHtml = buckets.map((events, monthIdx) => {
            if (!events.length) return '';
            events.sort((a, b) => a.day - b.day || a.sigla.localeCompare(b.sigla));

            const rowsHtml = events.map((ev) => `
                <button type="button" class="timeline-event-btn" data-mobile-sigla="${Shell.escapeHtml(ev.sigla)}">
                    <div class="timeline-event-info">
                        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;">
                            <span class="timeline-event-sigla">${Shell.escapeHtml(ev.sigla)}</span>
                            <span class="badge ${Shell.escapeHtml(getEventBadgeClass(ev.kind))}">${Shell.escapeHtml(getEventLabel(ev.kind))}</span>
                        </div>
                        <span class="timeline-event-desc">${Shell.escapeHtml(ev.desc)}</span>
                    </div>
                    <span class="timeline-event-date">${Shell.escapeHtml(ev.dateLabel)}</span>
                </button>
            `).join('');

            return `
                <section class="timeline-month-card" aria-label="${Shell.escapeHtml(MONTHS_FULL[monthIdx])} de 2027">
                    <h2 class="timeline-month-card__title">
                        <span>${Shell.escapeHtml(MONTHS[monthIdx])} · 2027</span>
                        <span class="badge badge--neutral tabular-nums">${events.length}</span>
                    </h2>
                    ${rowsHtml}
                </section>
            `;
        }).filter(Boolean).join('');

        container.innerHTML = cardsHtml;

        container.querySelectorAll('[data-mobile-sigla]').forEach((btn) => {
            btn.addEventListener('click', () => {
                Shell.openDossier(btn.dataset.mobileSigla || '');
            });
        });
    }

    function syncControls() {
        const rotaCount = Shell.getRota().length;
        const rotaLabel = document.getElementById('cal-only-rota-label');
        if (rotaLabel) rotaLabel.textContent = `Só Minha Rota (${rotaCount})`;

        const freeBtn = document.getElementById('cal-only-free');
        if (freeBtn) {
            freeBtn.classList.toggle('chip--active', state.onlyFree);
            freeBtn.setAttribute('aria-pressed', state.onlyFree ? 'true' : 'false');
        }

        const rotaBtn = document.getElementById('cal-only-rota');
        if (rotaBtn) {
            rotaBtn.classList.toggle('chip--active', state.onlyRota);
            rotaBtn.setAttribute('aria-pressed', state.onlyRota ? 'true' : 'false');
        }

        const levelSel = document.getElementById('cal-level');
        if (levelSel) levelSel.value = state.level;

        const areaSel = document.getElementById('cal-area');
        if (areaSel) areaSel.value = state.area;

        const typeSel = document.getElementById('cal-type');
        if (typeSel) typeSel.value = state.type;

        const searchInput = document.getElementById('cal-search');
        if (searchInput && searchInput.value !== state.query) searchInput.value = state.query;
    }

    function renderAll() {
        syncControls();
        const filtered = getFilteredItems();

        const countEl = document.getElementById('cal-results-count');
        if (countEl) {
            countEl.textContent = `Mostrando ${filtered.length} de ${allItems.length} competições e feiras`;
        }

        const clearBtn = document.getElementById('cal-clear-filters');
        if (clearBtn) clearBtn.hidden = !hasActiveFilters();

        const emptyEl = document.getElementById('cal-empty');
        if (emptyEl) emptyEl.hidden = filtered.length > 0;

        renderDesktopTimeline(filtered);
        renderMobileTimeline(filtered);
    }

    function clearFilters() {
        state.query = '';
        state.level = 'todos';
        state.area = 'todas';
        state.type = 'todos';
        state.onlyFree = false;
        state.onlyRota = false;
        renderAll();
    }

    // ─── Event Binding ───────────────────────────────────────────────────────
    function bindEvents() {
        const searchInput = document.getElementById('cal-search');
        let timer = null;
        searchInput?.addEventListener('input', () => {
            if (timer) clearTimeout(timer);
            timer = setTimeout(() => {
                state.query = searchInput.value || '';
                renderAll();
            }, 80);
        });

        document.getElementById('cal-level')?.addEventListener('change', (e) => {
            state.level = e.target.value || 'todos';
            renderAll();
        });

        document.getElementById('cal-area')?.addEventListener('change', (e) => {
            state.area = e.target.value || 'todas';
            renderAll();
        });

        document.getElementById('cal-type')?.addEventListener('change', (e) => {
            state.type = e.target.value || 'todos';
            renderAll();
        });

        document.getElementById('cal-only-free')?.addEventListener('click', () => {
            state.onlyFree = !state.onlyFree;
            renderAll();
        });

        document.getElementById('cal-only-rota')?.addEventListener('click', () => {
            state.onlyRota = !state.onlyRota;
            renderAll();
        });

        document.getElementById('cal-clear-filters')?.addEventListener('click', clearFilters);
        document.getElementById('cal-empty-clear')?.addEventListener('click', clearFilters);

        document.getElementById('btn-download-ics')?.addEventListener('click', () => {
            const filtered = getFilteredItems();
            if (!filtered.length) {
                Shell.toast('Nenhuma competição nos filtros atuais para baixar.');
                return;
            }
            Shell.downloadIcs(filtered, 'calendario-olimpico-2027.ics');
        });

        document.getElementById('btn-google-cal')?.addEventListener('click', () => {
            const filtered = getFilteredItems();
            if (!filtered.length) {
                Shell.toast('Nenhuma competição nos filtros atuais para baixar.');
                return;
            }
            Shell.downloadIcs(filtered, 'calendario-olimpico-2027-google.ics');
            Shell.openIcsHelper();
        });

        document.getElementById('btn-print-cal')?.addEventListener('click', () => {
            window.print();
        });

        document.getElementById('btn-ics-help')?.addEventListener('click', () => {
            Shell.openIcsHelper();
        });

        document.addEventListener('co:rota-change', () => {
            renderAll();
        });
    }

    // ─── Boot ────────────────────────────────────────────────────────────────
    Shell.renderChrome('calendario');

    const iconSearch = document.getElementById('cal-search-icon');
    if (iconSearch) iconSearch.innerHTML = Shell.icon('search', 'icon--sm');
    const iconGoogle = document.getElementById('icon-google-cal');
    if (iconGoogle) iconGoogle.innerHTML = Shell.icon('calendar', 'icon--sm');
    const iconDownload = document.getElementById('icon-download-ics');
    if (iconDownload) iconDownload.innerHTML = Shell.icon('download', 'icon--sm');
    const iconPrint = document.getElementById('icon-print-cal');
    if (iconPrint) iconPrint.innerHTML = Shell.icon('print', 'icon--sm');

    bindEvents();
    renderAll();
})();
