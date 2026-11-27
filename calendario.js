/* ═══════════════════════════════════════════════════════════════════════════
   Calendário Olímpico — calendario.js (Timeline & ICS Export)
   Highlights active upcoming milestones first, groups concluded months inside
   an expandable historical <details> drawer, and inspects events via <dialog>.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
    'use strict';

    const Shell = window.CalendarioShell;
    const rawData = Array.isArray(window.OLIMPIADAS_DATA) ? window.OLIMPIADAS_DATA : [];

    const state = {
        search: '',
        type: 'Todos',
        level: 'Todas',
        savedOnly: false,
        monthJump: null
    };

    // Flatten chronological events
    function buildTimelineItems() {
        const today = Shell.todayLocal();
        const favSet = new Set(Shell.getFavorites());
        const q = state.search.toLowerCase();
        const rows = [];

        for (const o of rawData) {
            if (state.savedOnly && !favSet.has(o.id)) continue;
            if (state.level !== 'Todas' && !(o.nivel_escolar || []).some(n => n.toLowerCase() === state.level.toLowerCase())) continue;

            const meta = Shell.getDisciplineMeta(o.materias);
            for (const ev of (o.eventos || [])) {
                const startIso = ev['data-i'] || ev.data;
                const startDate = Shell.parseIsoDate(startIso);
                const endDate = Shell.parseIsoDate(ev['data-f'] || startIso);
                if (!startDate || !endDate) continue;

                const evTipo = ev.tipo || 'Prova';
                if (state.type !== 'Todos' && !evTipo.toLowerCase().includes(state.type.toLowerCase())) continue;

                if (q) {
                    const hay = `${o.sigla} ${o.nome} ${evTipo} ${ev.descricao || ''} ${(o.materias || []).join(' ')}`.toLowerCase();
                    if (!hay.includes(q)) continue;
                }

                const monthKey = `${startDate.getFullYear()}-${String(startDate.getMonth() + 1).padStart(2, '0')}`;
                const isPast = endDate < today;

                rows.push({
                    olympiad: o,
                    ev,
                    meta,
                    startIso,
                    startDate,
                    endDate,
                    monthKey,
                    monthIndex: startDate.getMonth(),
                    year: startDate.getFullYear(),
                    isPast
                });
            }
        }

        rows.sort((a, b) => a.startIso.localeCompare(b.startIso));
        return rows;
    }

    function renderMonthJumpBars(rows) {
        const host = document.getElementById('month-jump-bars');
        if (!host) return;

        const counts = Array.from({ length: 12 }, () => 0);
        rows.forEach(r => { counts[r.monthIndex] += 1; });
        const maxCount = Math.max(1, ...counts);
        const currMonth = new Date().getMonth();

        host.innerHTML = Shell.MONTHS_PT.map((label, mIdx) => {
            const count = counts[mIdx];
            const pct = Math.max(14, Math.round((count / maxCount) * 100));
            const selected = state.monthJump === mIdx;
            return `
                <button type="button"
                    class="month-bar-btn${mIdx === currMonth ? ' is-current' : ''}"
                    data-jump-month="${mIdx}"
                    aria-pressed="${selected ? 'true' : 'false'}"
                    title="Saltar para ${Shell.MONTHS_FULL[mIdx]} (${count} marcos)">
                    <span class="month-bar__meter" aria-hidden="true">
                        <span class="month-bar__fill" style="height:${pct}%"></span>
                    </span>
                    <span class="month-bar__name">${label}</span>
                    <span class="month-bar__count">${count}</span>
                </button>
            `;
        }).join('');
    }

    function renderEventCard(row) {
        const esc = Shell.escapeHtml;
        const o = row.olympiad;
        const ev = row.ev;
        const tipo = ev.tipo || 'Etapa';
        const pillClass = tipo.toLowerCase().includes('inscri') ? 'pill-tipo--inscricao' : 'pill-tipo--prova';

        let urgencyBadge = '';
        if (!row.isPast) {
            const daysUntil = Math.round((row.startDate - Shell.todayLocal()) / 86400000);
            if (daysUntil <= 0) urgencyBadge = '<span class="urgency-chip urgency-chip--urgent">Agora</span>';
            else if (daysUntil <= 7) urgencyBadge = `<span class="urgency-chip urgency-chip--urgent">Em ${daysUntil}d</span>`;
            else if (daysUntil <= 21) urgencyBadge = `<span class="urgency-chip urgency-chip--soon">Em ${daysUntil}d</span>`;
        }

        return `
            <article class="timeline-event-card${row.isPast ? ' is-past' : ''}"
                style="--ev-color: var(${row.meta.colorVar}); --ev-ink: var(${row.meta.inkVar});"
                data-open-event="${esc(o.id)}"
                data-ev-date="${esc(row.startIso)}"
                data-ev-desc="${esc(ev.descricao || '')}">
                <div class="timeline-event-date tabular">
                    <span>${esc(row.meta.tag || 'DATA')}</span>
                    <strong>${esc(Shell.formatRangeBr(ev))}</strong>
                </div>
                <div class="timeline-event-body">
                    <div style="display:flex;flex-wrap:wrap;align-items:center;gap:var(--space-2);margin-block-end:2px;">
                        <strong style="font-family:var(--font-display);font-size:1.08rem;">${esc(o.sigla)}</strong>
                        <span class="pill-tipo ${pillClass}">${esc(tipo)}</span>
                        ${urgencyBadge}
                    </div>
                    <p style="font-size:var(--text-foot);color:var(--ink-muted);">${esc(ev.descricao || o.nome)}</p>
                </div>
                <div class="timeline-event-cta">
                    <button type="button" class="btn btn--tinted btn--small" data-inspect-event="${esc(o.id)}">Detalhes</button>
                </div>
            </article>
        `;
    }

    function groupRowsByMonth(rows) {
        const groups = new Map();
        for (const r of rows) {
            if (!groups.has(r.monthKey)) groups.set(r.monthKey, []);
            groups.get(r.monthKey).push(r);
        }
        return groups;
    }

    function renderMonthSection(monthKey, list) {
        const [yearStr, mStr] = monthKey.split('-');
        const monthIdx = parseInt(mStr, 10) - 1;
        const title = `${Shell.MONTHS_FULL[monthIdx]} ${yearStr}`;
        return `
            <section class="timeline-month" id="month-sec-${monthIdx}">
                <header class="timeline-month__head">
                    <h2>${Shell.escapeHtml(title)}</h2>
                    <span class="badge-pill tabular">${list.length} ${list.length === 1 ? 'marco' : 'marcos'}</span>
                </header>
                <div class="timeline-events">
                    ${list.map(renderEventCard).join('')}
                </div>
            </section>
        `;
    }

    function renderTimeline() {
        const container = document.getElementById('timeline-content');
        const summaryEl = document.getElementById('timeline-summary');
        const resetBtn = document.getElementById('btn-reset-timeline');

        const allRows = buildTimelineItems();
        renderMonthJumpBars(allRows);

        const rows = state.monthJump === null
            ? allRows
            : allRows.filter(r => r.monthIndex === state.monthJump);

        const upcoming = rows.filter(r => !r.isPast);
        const past = rows.filter(r => r.isPast);

        const hasFilter = state.search !== '' || state.type !== 'Todos' || state.level !== 'Todas' || state.savedOnly || state.monthJump !== null;
        if (resetBtn) resetBtn.hidden = !hasFilter;

        if (summaryEl) {
            summaryEl.textContent = `${rows.length} marcos exibidos (${upcoming.length} ativos/futuros · ${past.length} concluídos)`;
        }

        if (!container) return;
        if (!rows.length) {
            container.innerHTML = `
                <div class="empty-state">
                    <h3>Nenhum evento corresponde aos filtros selecionados</h3>
                    <p class="muted-copy">Altere o mês, a etapa escolar ou limpe os filtros para rever o calendário completo.</p>
                    <button type="button" id="btn-empty-timeline-reset" class="btn btn--prominent btn--small">Mostrar todos os marcos</button>
                </div>
            `;
            const emptyReset = document.getElementById('btn-empty-timeline-reset');
            if (emptyReset) emptyReset.addEventListener('click', resetFilters);
            return;
        }

        const upGroups = groupRowsByMonth(upcoming);
        const pastGroups = groupRowsByMonth(past);

        let html = '';
        if (upGroups.size) {
            for (const [key, list] of upGroups.entries()) {
                html += renderMonthSection(key, list);
            }
        } else {
            html += `
                <div class="incentive-callout">
                    <strong>Ciclo 2026 encerrado neste recorte</strong>
                    <p class="muted-copy">Expanda o histórico abaixo para consultar edições de referência ou salve suas competições na Minha Rota para os editais de 2027.</p>
                </div>
            `;
        }

        if (pastGroups.size) {
            let pastSectionsHtml = '';
            for (const [key, list] of pastGroups.entries()) {
                pastSectionsHtml += renderMonthSection(key, list);
            }
            html += `
                <details class="historical-drawer"${upGroups.size === 0 ? ' open' : ''}>
                    <summary>Histórico de etapas concluídas em 2026 (${past.length} ${past.length === 1 ? 'marco' : 'marcos'})</summary>
                    <div class="timeline-layout" style="padding-block:0;">
                        ${pastSectionsHtml}
                    </div>
                </details>
            `;
        }

        container.innerHTML = html;
    }

    function openEventDialog(olympiadId, startIso, evDesc) {
        const o = rawData.find(x => x.id === olympiadId);
        const dialog = document.getElementById('event-modal');
        if (!o || !dialog) return;

        const ev = (o.eventos || []).find(item =>
            (item['data-i'] || item.data) === startIso && (!evDesc || item.descricao === evDesc)
        ) || (o.eventos || [])[0];

        const esc = Shell.escapeHtml;
        const isSaved = Shell.getFavorites().includes(o.id);

        dialog.innerHTML = `
            <div class="co-dialog__surface">
                <header class="co-dialog__header">
                    <div class="co-dialog__title-wrap">
                        <span class="co-dialog__eyebrow">${esc(ev?.tipo || 'Calendário Olímpico')} · ${esc(Shell.formatRangeBr(ev || {}))}</span>
                        <h2 id="event-modal-title" class="co-dialog__title">${esc(o.sigla)} — ${esc(o.nome)}</h2>
                    </div>
                    <button type="button" class="btn-icon-close" data-close-ev aria-label="Fechar evento">
                        <svg class="icon icon--sm" aria-hidden="true"><use href="#i-xmark"/></svg>
                    </button>
                </header>

                <div class="co-dialog__body stack-md">
                    <p class="muted-copy">${esc(ev?.descricao || o.descricao || o.nome)}</p>
                    <div class="facts-grid">
                        <div class="fact-cell">
                            <span>Etapas elegíveis</span>
                            <strong>${esc((o.nivel_escolar || []).join(', '))}</strong>
                        </div>
                        <div class="fact-cell">
                            <span>Modalidade</span>
                            <strong>${esc(o.modalidade || 'Presencial')}</strong>
                        </div>
                    </div>
                </div>

                <footer class="co-dialog__footer">
                    <button type="button" id="ev-modal-fav" class="btn btn--tinted">
                        <svg class="icon icon--sm" aria-hidden="true"><use href="#${isSaved ? 'i-bookmark-fill' : 'i-bookmark'}"/></svg>
                        <span>${isSaved ? 'Salva na Rota' : 'Salvar na Rota'}</span>
                    </button>
                    <button type="button" id="ev-modal-ics" class="btn btn--tinted">Baixar .ics</button>
                    <a class="btn btn--prominent" href="provas.html?q=${encodeURIComponent(o.sigla)}">Provas &amp; Treino</a>
                </footer>
            </div>
        `;

        Shell.bindDialogAccessibility(dialog);
        dialog.querySelector('[data-close-ev]')?.addEventListener('click', () => Shell.closeDialog(dialog));
        dialog.querySelector('#ev-modal-fav')?.addEventListener('click', (e) => {
            const on = Shell.toggleFavorite(o.id, o.sigla);
            e.currentTarget.innerHTML = `
                <svg class="icon icon--sm" aria-hidden="true"><use href="#${on ? 'i-bookmark-fill' : 'i-bookmark'}"/></svg>
                <span>${on ? 'Salva na Rota' : 'Salvar na Rota'}</span>
            `;
        });
        dialog.querySelector('#ev-modal-ics')?.addEventListener('click', () => {
            Shell.exportOlimpiadasIcs([o], `${o.id}-cronograma.ics`);
        });

        Shell.openDialog(dialog);
    }

    function resetFilters() {
        state.search = '';
        state.type = 'Todos';
        state.level = 'Todas';
        state.savedOnly = false;
        state.monthJump = null;

        const sInput = document.getElementById('timeline-search');
        const tSel = document.getElementById('timeline-type-select');
        const lSel = document.getElementById('timeline-level-select');
        const savedChip = document.getElementById('btn-filter-saved-only');
        if (sInput) sInput.value = '';
        if (tSel) tSel.value = 'Todos';
        if (lSel) lSel.value = 'Todas';
        if (savedChip) savedChip.setAttribute('aria-pressed', 'false');

        renderTimeline();
    }

    function bindEvents() {
        document.getElementById('timeline-search')?.addEventListener('input', (e) => {
            state.search = e.target.value.trim();
            renderTimeline();
        });
        document.getElementById('timeline-type-select')?.addEventListener('change', (e) => {
            state.type = e.target.value;
            renderTimeline();
        });
        document.getElementById('timeline-level-select')?.addEventListener('change', (e) => {
            state.level = e.target.value;
            renderTimeline();
        });
        document.getElementById('btn-filter-saved-only')?.addEventListener('click', (e) => {
            state.savedOnly = !state.savedOnly;
            e.currentTarget.setAttribute('aria-pressed', state.savedOnly ? 'true' : 'false');
            renderTimeline();
        });
        document.getElementById('btn-reset-timeline')?.addEventListener('click', resetFilters);

        document.getElementById('month-jump-bars')?.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-jump-month]');
            if (!btn) return;
            const m = Number(btn.dataset.jumpMonth);
            state.monthJump = state.monthJump === m ? null : m;
            renderTimeline();
        });

        document.getElementById('btn-export-ics')?.addEventListener('click', () => {
            const visibleIds = new Set(buildTimelineItems().map(r => r.olympiad.id));
            const list = rawData.filter(o => visibleIds.has(o.id));
            Shell.exportOlimpiadasIcs(list, 'calendario-olimpico-2026.ics');
        });

        document.getElementById('btn-export-route-header')?.addEventListener('click', () => {
            const favIds = Shell.getFavorites();
            const list = rawData.filter(o => favIds.includes(o.id));
            if (!list.length) {
                Shell.openRouteDrawer();
                Shell.toast('Escolha ao menos uma olimpíada para montar sua agenda pessoal.', 'info');
                return;
            }
            Shell.exportOlimpiadasIcs(list, 'minha-rota-olimpica-2026.ics');
        });

        document.getElementById('timeline-content')?.addEventListener('click', (e) => {
            const trigger = e.target.closest('[data-open-event]');
            if (trigger) {
                openEventDialog(trigger.dataset.openEvent, trigger.dataset.evDate, trigger.dataset.evDesc);
            }
        });

        window.addEventListener('co:favorites-changed', renderTimeline);
    }

    function bootTimeline() {
        if (!Shell) return;
        bindEvents();
        renderTimeline();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootTimeline);
    } else {
        bootTimeline();
    }
})();
