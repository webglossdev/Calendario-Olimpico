/* ═══════════════════════════════════════════════════════════════════════════
   Calendário Olímpico — provas.js (Study Workbench & Local Progress Tracker)
   Supports deep-linking via ?q=SIGLA and ?id=ID, starter quick-jumps,
   interactive checkboxes synced to localStorage, and structured phase guides.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
    'use strict';

    const Shell = window.CalendarioShell;
    const rawData = Array.isArray(window.OLIMPIADAS_DATA) ? window.OLIMPIADAS_DATA : [];

    const state = {
        search: '',
        subject: 'Todas',
        level: 'Todas',
        savedOnly: false,
        autoExpandFirst: false,
        targetOpenId: null
    };

    const STARTERS = [
        { sigla: 'OBMEP', sub: '18M participantes · PIC CNPq' },
        { sigla: 'OBA', sub: 'Astronomia & Foguetes · Nacional' },
        { sigla: 'OBI', sub: 'Programação & Unicamp' },
        { sigla: 'ONHB', sub: 'História do Brasil em equipes' }
    ];

    function updateStudyProgressBanner() {
        const el = document.getElementById('study-progress-summary');
        const ringEl = document.getElementById('study-mastery-ring');
        const pctEl = document.getElementById('study-mastery-pct');
        const rankEl = document.getElementById('study-rank-badge');

        const studied = Shell.getStudiedSet();
        let totalMats = 0;
        let doneMats = 0;

        for (const o of rawData) {
            for (const m of (o.materiais_estudo || [])) {
                totalMats += 1;
                if (studied.has(`${o.id}::${m.url}`)) doneMats += 1;
            }
        }

        const pct = totalMats > 0 ? Math.round((doneMats / totalMats) * 100) : 0;
        if (ringEl) {
            ringEl.value = pct;
            ringEl.style.setProperty('--p', `${pct}%`);
            ringEl.setAttribute('aria-valuetext', `${doneMats} de ${totalMats} cadernos concluídos (${pct}%)`);
        }
        if (pctEl) pctEl.textContent = `${pct}%`;
        if (el) el.textContent = `${doneMats} / ${totalMats} cadernos concluídos`;

        if (rankEl) {
            let tier = 'Nível: Iniciante';
            if (doneMats >= 15) tier = `Nível: Medalhista (${doneMats})`;
            else if (doneMats >= 5) tier = `Nível: Competidor (${doneMats})`;
            else if (doneMats >= 1) tier = `Nível: Explorador (${doneMats})`;
            rankEl.textContent = tier;
        }
    }

    function renderStarterStrip() {
        const host = document.getElementById('starter-guides');
        if (!host) return;
        const esc = Shell.escapeHtml;

        host.innerHTML = STARTERS.map(s => {
            const match = rawData.find(o => o.sigla === s.sigla);
            const meta = match ? Shell.getDisciplineMeta(match.materias) : { colorVar: '--subj-multi', inkVar: '--subj-multi-ink', tag: 'GUIA' };
            return `
                <button type="button" class="starter-card" data-starter-sigla="${esc(s.sigla)}" style="--card-subj: var(${meta.colorVar}); --card-ink: var(${meta.inkVar || '--volt-ink'});">
                    <div>
                        <div style="display:flex;align-items:center;gap:var(--space-2);">
                            <span class="subj-tag-chip">${esc(meta.tag || 'GUIA')}</span>
                            <strong style="font-family:var(--font-display);font-size:1.05rem;">${esc(s.sigla)}</strong>
                        </div>
                        <span style="font-size:var(--text-micro);color:var(--ink-muted);">${esc(s.sub)}</span>
                    </div>
                    <svg class="icon icon--sm" aria-hidden="true"><use href="#i-chevron"/></svg>
                </button>
            `;
        }).join('');
    }

    function matchesSubject(o, subj) {
        if (!subj || subj === 'Todas') return true;
        const blob = (o.materias || []).join(' ').toLowerCase() + ' ' + (o.nome || '').toLowerCase();
        if (subj === 'Matemática') return blob.includes('matem') || blob.includes('lógic') || blob.includes('financ');
        if (subj === 'Física') return blob.includes('física');
        if (subj === 'Astronomia') return blob.includes('astron') || blob.includes('foguet');
        if (subj === 'Informática') return blob.includes('inform') || blob.includes('robót') || blob.includes('intelig') || blob.includes('quânt');
        if (subj === 'Química') return blob.includes('quím');
        if (subj === 'Biologia') return blob.includes('biolog') || blob.includes('ciênc') || blob.includes('saúde');
        if (subj === 'Humanas') return blob.includes('lingu') || blob.includes('hist') || blob.includes('filos') || blob.includes('geog') || blob.includes('sustent') || blob.includes('econom');
        return blob.includes(subj.toLowerCase());
    }

    function getFilteredOlympiads() {
        const favSet = new Set(Shell.getFavorites());
        const q = state.search.toLowerCase();

        return rawData.filter(o => {
            if (state.savedOnly && !favSet.has(o.id)) return false;
            if (!matchesSubject(o, state.subject)) return false;
            if (state.level !== 'Todas' && !(o.nivel_escolar || []).some(n => n.toLowerCase() === state.level.toLowerCase())) return false;

            if (q) {
                const hay = [
                    o.id,
                    o.sigla,
                    o.nome,
                    o.descricao,
                    ...(o.materias || []),
                    ...(o.materiais_estudo || []).map(m => m.titulo)
                ].join(' ').toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
    }

    function renderCatalog() {
        const host = document.getElementById('provas-catalog');
        const countEl = document.getElementById('provas-count-label');
        const resetBtn = document.getElementById('btn-provas-reset');
        const esc = Shell.escapeHtml;

        updateStudyProgressBanner();

        const list = getFilteredOlympiads();
        const hasFilter = state.search !== '' || state.subject !== 'Todas' || state.level !== 'Todas' || state.savedOnly;
        if (resetBtn) resetBtn.hidden = !hasFilter;
        if (countEl) countEl.textContent = `${list.length} acervos exibidos de ${rawData.length}`;

        if (!host) return;
        if (!list.length) {
            host.innerHTML = `
                <div class="empty-state">
                    <h3>Nenhum acervo encontrado</h3>
                    <p class="muted-copy">Ajuste o filtro de pesquisa ou explore as portas de entrada recomendadas acima.</p>
                    <button type="button" id="btn-empty-provas-reset" class="btn btn--prominent btn--small">Ver todos os 31 acervos</button>
                </div>
            `;
            document.getElementById('btn-empty-provas-reset')?.addEventListener('click', resetFilters);
            return;
        }

        const favSet = new Set(Shell.getFavorites());
        const studied = Shell.getStudiedSet();

        host.innerHTML = list.map((o, idx) => {
            const meta = Shell.getDisciplineMeta(o.materias);
            const mats = o.materiais_estudo || [];
            const doneCount = mats.filter(m => studied.has(`${o.id}::${m.url}`)).length;
            const isSaved = favSet.has(o.id);
            const shouldOpen = state.targetOpenId === o.id || (state.autoExpandFirst && idx === 0);
            const como = o.como_funciona || {};
            const premiacoesFases = o.premiacoes_fases || [];
            const fontes = o.fontes_oficiais || [];

            return `
                <details class="provas-card" id="provas-${esc(o.id)}" style="--card-subj: var(${meta.colorVar}); --card-ink: var(${meta.inkVar});"${shouldOpen ? ' open' : ''}>
                    <summary>
                        <div class="provas-card__head-meta">
                            <span class="subj-tag-chip">${esc(meta.tag || 'PROVA')}</span>
                            <strong style="font-family:var(--font-display);font-size:1.15rem;">${esc(o.sigla)}</strong>
                            <span style="color:var(--ink-muted);font-size:var(--text-sub);">${esc(o.nome)}</span>
                        </div>

                        <div class="provas-card__head-meta">
                            <span class="badge-pill tabular${doneCount > 0 ? ' badge-pill--live' : ''}">
                                ${doneCount}/${mats.length} estudados
                            </span>
                            <button type="button"
                                class="btn-bookmark"
                                data-provas-bookmark="${esc(o.id)}"
                                data-sigla="${esc(o.sigla)}"
                                aria-pressed="${isSaved ? 'true' : 'false'}"
                                aria-label="${isSaved ? `Remover ${esc(o.sigla)} da Minha Rota` : `Salvar ${esc(o.sigla)} na Minha Rota`}">
                                <svg class="icon icon--sm" aria-hidden="true"><use href="#${isSaved ? 'i-bookmark-fill' : 'i-bookmark'}"/></svg>
                            </button>
                        </div>
                    </summary>

                    <div class="provas-card__body">
                        <div class="guide-grid">
                            <div class="fact-cell">
                                <span>Etapas elegíveis</span>
                                <strong>${esc((o.nivel_escolar || []).join(', '))}</strong>
                            </div>
                            <div class="fact-cell">
                                <span>Estrutura</span>
                                <strong>${esc(como.formato || o.modalidade || 'Fases oficiais')}</strong>
                            </div>
                            <div class="fact-cell">
                                <span>Participação / Taxa</span>
                                <strong>${esc(como.custo || 'Ver edital oficial')}</strong>
                            </div>
                        </div>

                        <div class="stack-sm">
                            <span class="matcher-group__label">Bancos de Provas, Editais e Apostilas</span>
                            ${mats.length ? `
                                <div class="study-checklist">
                                    ${mats.map(m => {
                                        const key = `${o.id}::${m.url}`;
                                        const isDone = studied.has(key);
                                        return `
                                            <div class="study-item${isDone ? ' is-done' : ''}">
                                                <label class="study-check-label">
                                                    <input type="checkbox"
                                                        data-study-key="${esc(key)}"
                                                        data-sigla="${esc(o.sigla)}"
                                                        data-comp-id="${esc(o.id)}"
                                                        ${isDone ? 'checked' : ''}>
                                                    <span>${esc(m.titulo)}</span>
                                                </label>
                                                <a class="btn btn--tinted btn--small"
                                                    href="${esc(m.url)}"
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    data-material-link="${esc(o.id)}"
                                                    data-sigla="${esc(o.sigla)}">
                                                    Abrir material
                                                    <svg class="icon icon--sm" aria-hidden="true"><use href="#i-arrow-up-right"/></svg>
                                                </a>
                                            </div>
                                        `;
                                    }).join('')}
                                </div>
                            ` : '<p class="muted-copy">Nenhum material direto cadastrado.</p>'}
                        </div>

                        ${premiacoesFases.length ? `
                            <div class="stack-sm">
                                <span class="matcher-group__label">Escada de Premiações</span>
                                <div class="prize-ladder">
                                    ${premiacoesFases.map(pf => {
                                        const stepItems = pf.premios || pf.itens || [];
                                        return `
                                        <article class="prize-step">
                                            <span class="prize-step__icon" aria-hidden="true">
                                                <svg class="icon icon--sm"><use href="#i-trophy"/></svg>
                                            </span>
                                            <div>
                                                <span class="prize-step__phase">${esc(pf.etapa || pf.fase || 'Etapa')}</span>
                                                <strong class="prize-step__title">${esc(pf.titulo || 'Premiação')}</strong>
                                                ${Array.isArray(stepItems) && stepItems.length ? `
                                                    <ul class="prize-step__list">
                                                        ${stepItems.map(it => `<li>${esc(it)}</li>`).join('')}
                                                    </ul>
                                                ` : ''}
                                            </div>
                                        </article>`;
                                    }).join('')}
                                </div>
                            </div>
                        ` : ''}

                        <div style="display:flex;flex-wrap:wrap;gap:var(--space-3);align-items:center;justify-content:space-between;">
                            <div style="display:flex;flex-wrap:wrap;gap:var(--space-3);">
                                ${fontes.map(f => `<a href="${esc(f.url)}" target="_blank" rel="noopener noreferrer" style="font-size:var(--text-foot);">${esc(f.titulo)} &rarr;</a>`).join('')}
                            </div>
                            <button type="button" class="btn btn--tinted btn--small" data-provas-ics="${esc(o.id)}">
                                <svg class="icon icon--sm" aria-hidden="true"><use href="#i-download"/></svg>
                                <span>Baixar .ics da ${esc(o.sigla)}</span>
                            </button>
                        </div>
                    </div>
                </details>
            `;
        }).join('');

        if (state.targetOpenId) {
            const targetEl = document.getElementById(`provas-${state.targetOpenId}`);
            if (targetEl) {
                requestAnimationFrame(() => targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' }));
            }
        }
    }

    function resetFilters() {
        state.search = '';
        state.subject = 'Todas';
        state.level = 'Todas';
        state.savedOnly = false;
        state.autoExpandFirst = false;
        state.targetOpenId = null;

        const searchEl = document.getElementById('provas-search');
        const subEl = document.getElementById('provas-subject-select');
        const lvlEl = document.getElementById('provas-level-select');
        const savedEl = document.getElementById('btn-provas-saved');
        if (searchEl) searchEl.value = '';
        if (subEl) subEl.value = 'Todas';
        if (lvlEl) lvlEl.value = 'Todas';
        if (savedEl) savedEl.setAttribute('aria-pressed', 'false');

        renderCatalog();
    }

    function applyUrlDeepLink() {
        try {
            const params = new URLSearchParams(window.location.search);
            const qParam = params.get('q');
            const idParam = params.get('id');

            if (idParam) {
                const match = rawData.find(o => o.id === idParam);
                if (match) {
                    state.search = match.sigla;
                    state.targetOpenId = match.id;
                }
            } else if (qParam) {
                state.search = qParam.trim();
                state.autoExpandFirst = true;
            }

            const searchEl = document.getElementById('provas-search');
            if (searchEl && state.search) searchEl.value = state.search;
        } catch (_) {}
    }

    function bindEvents() {
        document.getElementById('provas-search')?.addEventListener('input', (e) => {
            state.search = e.target.value.trim();
            state.targetOpenId = null;
            state.autoExpandFirst = state.search.length >= 2;
            renderCatalog();
        });

        document.getElementById('provas-subject-select')?.addEventListener('change', (e) => {
            state.subject = e.target.value;
            renderCatalog();
        });

        document.getElementById('provas-level-select')?.addEventListener('change', (e) => {
            state.level = e.target.value;
            renderCatalog();
        });

        document.getElementById('btn-provas-saved')?.addEventListener('click', (e) => {
            state.savedOnly = !state.savedOnly;
            e.currentTarget.setAttribute('aria-pressed', state.savedOnly ? 'true' : 'false');
            renderCatalog();
        });

        document.getElementById('btn-provas-reset')?.addEventListener('click', resetFilters);
        document.getElementById('btn-open-route-provas')?.addEventListener('click', () => Shell.openRouteDrawer());

        document.getElementById('btn-provas-expand-all')?.addEventListener('click', () => {
            const cards = [...document.querySelectorAll('#provas-catalog details.provas-card')];
            const anyClosed = cards.some(d => !d.open);
            cards.forEach(d => { d.open = anyClosed; });
        });

        document.getElementById('starter-guides')?.addEventListener('click', (e) => {
            const card = e.target.closest('[data-starter-sigla]');
            if (!card) return;
            const sigla = card.dataset.starterSigla;
            state.search = sigla;
            state.subject = 'Todas';
            state.level = 'Todas';
            state.savedOnly = false;
            state.autoExpandFirst = true;

            const searchEl = document.getElementById('provas-search');
            if (searchEl) searchEl.value = sigla;
            renderCatalog();
            const matched = rawData.find(o => o.sigla === sigla);
            if (matched) {
                document.getElementById(`provas-${matched.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });

        const catalogEl = document.getElementById('provas-catalog');
        if (catalogEl) {
            catalogEl.addEventListener('click', (e) => {
                const bookmarkBtn = e.target.closest('[data-provas-bookmark]');
                if (bookmarkBtn) {
                    e.preventDefault();
                    e.stopPropagation();
                    Shell.toggleFavorite(bookmarkBtn.dataset.provasBookmark, bookmarkBtn.dataset.sigla);
                    return;
                }

                const icsBtn = e.target.closest('[data-provas-ics]');
                if (icsBtn) {
                    const o = rawData.find(x => x.id === icsBtn.dataset.provasIcs);
                    if (o) Shell.exportOlimpiadasIcs([o], `${o.id}-cronograma.ics`);
                    return;
                }

                const matLink = e.target.closest('[data-material-link]');
                if (matLink && window.CalendarioTelemetry) {
                    window.CalendarioTelemetry.trackCompetitionInteraction(
                        'click_material',
                        matLink.dataset.materialLink,
                        matLink.dataset.sigla
                    );
                }
            });

            catalogEl.addEventListener('change', (e) => {
                const cb = e.target.closest('input[data-study-key]');
                if (!cb) return;
                const key = cb.dataset.studyKey;
                const done = Shell.toggleStudiedItem(key);
                const row = cb.closest('.study-item');
                if (row) row.classList.toggle('is-done', done);

                const details = cb.closest('details.provas-card');
                if (details) {
                    const checkedCount = details.querySelectorAll('input[data-study-key]:checked').length;
                    const totalCount = details.querySelectorAll('input[data-study-key]').length;
                    const badge = details.querySelector('summary .badge-pill');
                    if (badge) {
                        badge.textContent = `${checkedCount}/${totalCount} estudados`;
                        badge.classList.toggle('badge-pill--live', checkedCount > 0);
                    }
                }
                updateStudyProgressBanner();
            });
        }

        window.addEventListener('co:favorites-changed', renderCatalog);
    }

    function bootProvas() {
        if (!Shell) return;
        applyUrlDeepLink();
        renderStarterStrip();
        bindEvents();
        renderCatalog();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootProvas);
    } else {
        bootProvas();
    }
})();
