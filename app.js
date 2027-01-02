/* ═══════════════════════════════════════════════════════════════════════════
   Calendário Olímpico — Página Explorar (index.html)
   Vanilla JS · Zero Dependencies · Strict XSS Hygiene · GNU AGPLv3
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
    'use strict';

    const Shell = window.Shell;
    if (!Shell) return;

    const TYPE_LABELS = {
        olimpiada: 'Olimpíada',
        feira: 'Feira Científica',
        maratona: 'Maratona'
    };

    const GRADE_LABELS = {
        todos: 'Todas as séries',
        fund1: 'Fund. I (1º–5º)',
        fund2: 'Fund. II (6º–9º)',
        em: 'Ensino Médio',
        livre: 'Livre / Superior'
    };

    const GOAL_TABS = [
        { id: 'todas', label: 'Todas as áreas' },
        { id: 'comecando', label: 'Começando agora' },
        { id: 'bolsa', label: 'Quero bolsa / vaga' },
        { id: 'matematica', label: 'Matemática & Lógica' },
        { id: 'fisica', label: 'Física & Astronomia' },
        { id: 'tech', label: 'Tech, IA & Robótica' },
        { id: 'quimica', label: 'Química & Biologia' },
        { id: 'humanas', label: 'Humanas & Finanças' }
    ];

    const BEGINNER_SIGLAS = new Set([
        'OBMEP', 'OBMEP MIRIM', 'OBA', 'CANGURU', 'ONC', 'ONHB', 'OBR', 'OBL', 'OBG', 'OLITEF'
    ]);

    const state = {
        grade: 'todos',
        school: 'publica',
        onlyFree: false,
        type: 'todas',
        goal: 'todas',
        query: '',
        selectedSigla: ''
    };

    const allItems = Shell.getData();

    // ─── Helpers ─────────────────────────────────────────────────────────────
    function norm(s) {
        return Shell.normalize(s);
    }

    function matchesGrade(item, gradeKey) {
        if (gradeKey === 'todos') return true;
        const niveis = (item.nivel_escolar || []).map(norm);
        if (gradeKey === 'fund1') return niveis.some((n) => n.includes('fundamental i') && !n.includes('fundamental ii')) || niveis.some((n) => n === 'fundamental 1');
        if (gradeKey === 'fund2') return niveis.some((n) => n.includes('fundamental ii') || n.includes('fundamental 2'));
        if (gradeKey === 'em') return niveis.some((n) => n.includes('medio'));
        if (gradeKey === 'livre') return niveis.some((n) => n.includes('livre') || n.includes('superior'));
        return true;
    }

    function matchesGoal(item, goalId) {
        if (goalId === 'todas') return true;
        const sigla = String(item.sigla || '').toUpperCase();
        const mats = (item.materias || []).map(norm).join(' ');
        const extra = norm(`${item.nome || ''} ${item.incentivo || ''}`);

        switch (goalId) {
            case 'comecando':
                return BEGINNER_SIGLAS.has(sigla);
            case 'bolsa':
                return Boolean(item.bolsa_cnpq || item.vagas_olimpicas);
            case 'matematica':
                return /matematica|logica|estatistica|libras/.test(mats);
            case 'fisica':
                return /fisica|astronomia|astronautica/.test(mats);
            case 'tech':
                return /informatica|programacao|robotica|inteligencia artificial|computacao|tecnologia|engenharia|pensamento computacional|seguranca cibernetica|ciencia de dados|jogos digitais/.test(mats);
            case 'quimica':
                return /quimica|biologia|biotecnologia|medicina|saude|nanotecnologia|ciencias da natureza|ciencias da terra|neurociencias|meio ambiente|agropecuaria|zootecnia|ciencias agrarias/.test(mats);
            case 'humanas':
                return /historia|geografia|filosofia|sociologia|economia|financas|negocios|administracao|empreendedorismo|geopolitica|linguistica|lingua portuguesa|lingua inglesa|espanhol|idiomas|interpretacao|literatura|gramatica|redacao|educacao financeira|africanidades|povos originarios|cultura|audiovisual|cinema|artes|direito|cidadania|ciencias humanas/.test(mats) || /financas|economia/.test(extra);
            default:
                return true;
        }
    }

    function matchesQuery(item, query) {
        if (!query) return true;
        const q = norm(query);
        const haystack = norm([
            item.sigla,
            item.nome,
            item.descricao,
            item.tipo,
            TYPE_LABELS[item.tipo] || '',
            (item.materias || []).join(' '),
            (item.nivel_escolar || []).join(' ')
        ].join(' '));
        return haystack.includes(q);
    }

    function getFilteredItems(ignoreGoal) {
        return allItems.filter((item) => {
            if (!matchesGrade(item, state.grade)) return false;
            if (state.onlyFree && !item.gratuita) return false;
            if (state.type !== 'todas' && item.tipo !== state.type) return false;
            if (!ignoreGoal && !matchesGoal(item, state.goal)) return false;
            if (!matchesQuery(item, state.query)) return false;
            return true;
        });
    }

    function hasActiveFilters() {
        return (
            state.grade !== 'todos' ||
            state.onlyFree ||
            state.type !== 'todas' ||
            state.goal !== 'todas' ||
            state.query.trim() !== ''
        );
    }

    function getCostBadge(item) {
        if (item.gratuita) {
            return { label: 'Gratuita', cls: 'badge--emerald' };
        }
        if (item.escola_publica_gratuita) {
            return { label: 'Grátis pública · taxa particular', cls: 'badge--amber' };
        }
        return { label: 'Com taxa', cls: 'badge--neutral' };
    }

    function formatShortLevels(item) {
        const list = Array.isArray(item.nivel_escolar) ? item.nivel_escolar : [];
        if (!list.length) return 'Consulte o edital';
        return list.map((n) => (
            n.replace('Ensino Fundamental I', 'Fund. I')
                .replace('Ensino Fundamental II', 'Fund. II')
                .replace('Ensino Médio', 'Ensino Médio')
        )).join(' · ');
    }

    function pickInitialSelection(filtered) {
        if (state.selectedSigla && allItems.some((i) => i.sigla === state.selectedSigla)) {
            return state.selectedSigla;
        }
        if (filtered.length) return filtered[0].sigla;
        return allItems.length ? allItems[0].sigla : '';
    }

    // ─── Renderers ───────────────────────────────────────────────────────────
    function renderStats() {
        const totalEl = document.getElementById('stat-total');
        const freeEl = document.getElementById('stat-free');
        const progEl = document.getElementById('stat-programs');

        const freeCount = allItems.filter((i) => i.gratuita).length;
        const progCount = Array.isArray(window.PROGRAMAS_CIENTIFICOS_DATA)
            ? window.PROGRAMAS_CIENTIFICOS_DATA.length
            : 0;

        if (totalEl) totalEl.textContent = String(allItems.length);
        if (freeEl) freeEl.textContent = String(freeCount);
        if (progEl) progEl.textContent = String(progCount);
    }

    function renderGoalTabs() {
        const container = document.getElementById('goal-tabs');
        if (!container) return;
        const baseItems = getFilteredItems(true);

        const buttons = GOAL_TABS.map((tab) => {
            const count = baseItems.filter((item) => matchesGoal(item, tab.id)).length;
            const active = state.goal === tab.id;
            return `
                <button
                    type="button"
                    class="goal-tab${active ? ' goal-tab--active' : ''}"
                    data-goal="${Shell.escapeHtml(tab.id)}"
                    aria-pressed="${active ? 'true' : 'false'}"
                >
                    <span class="goal-tab__main">${Shell.escapeHtml(tab.label)}</span>
                    <span class="goal-tab__count">${count}</span>
                </button>
            `;
        }).join('');

        container.innerHTML = `<div class="goal-tabs__title">Áreas e objetivos</div>${buttons}`;

        container.querySelectorAll('[data-goal]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const goalId = btn.dataset.goal || 'todas';
                state.goal = goalId;
                renderAll();
                const nextBtn = Array.from(container.querySelectorAll('[data-goal]')).find((b) => b.dataset.goal === goalId);
                nextBtn?.focus();
            });
        });
    }

    function renderCards(filtered) {
        const container = document.getElementById('cards-container');
        const emptyEl = document.getElementById('empty-state');
        const countEl = document.getElementById('results-count');
        const clearBtn = document.getElementById('btn-clear-filters');

        if (countEl) {
            countEl.textContent = `Mostrando ${filtered.length} de ${allItems.length} competições e feiras`;
        }
        if (clearBtn) {
            clearBtn.hidden = !hasActiveFilters();
        }

        if (!container || !emptyEl) return;

        if (!filtered.length) {
            container.innerHTML = '';
            emptyEl.hidden = false;
            return;
        }

        emptyEl.hidden = true;
        const compareList = Shell.getCompare();

        container.innerHTML = filtered.map((item) => {
            const sigla = String(item.sigla || '');
            const saved = Shell.isSaved(sigla);
            const compared = compareList.includes(sigla.toUpperCase());
            const selected = state.selectedSigla === sigla;
            const status = Shell.getStatus(item);
            const cost = getCostBadge(item);
            const typeLabel = TYPE_LABELS[item.tipo] || 'Olimpíada';
            const teamHint = Shell.isTeamCompetition(item) ? 'Em equipe' : 'Individual';
            const individualHint = item.inscricao_individual ? ' · Inscrição individual disponível' : ' · Pela escola';
            const levels = formatShortLevels(item);

            return `
                <article class="card card--interactive oly-card${selected ? ' card--selected' : ''}" data-card-sigla="${Shell.escapeHtml(sigla)}">
                    <div class="oly-card__top">
                        <div>
                            <h2 class="oly-card__sigla">${Shell.escapeHtml(sigla)}</h2>
                            <p class="oly-card__name">${Shell.escapeHtml(item.nome || sigla)}</p>
                        </div>
                    </div>

                    <div class="oly-card__badges">
                        <span class="badge badge--cobalt">${Shell.escapeHtml(typeLabel)}</span>
                        <span class="badge ${Shell.escapeHtml(cost.cls)}">${Shell.escapeHtml(cost.label)}</span>
                        <span class="badge badge--${Shell.escapeHtml(status.tone)}">${Shell.escapeHtml(status.label)}</span>
                    </div>

                    <div class="oly-card__meta">
                        <span><strong>Níveis:</strong> ${Shell.escapeHtml(levels)}</span>
                        <span><strong>Formato:</strong> ${Shell.escapeHtml(teamHint + individualHint)}</span>
                    </div>

                    <div class="oly-card__actions">
                        <button
                            type="button"
                            class="btn btn--primary btn--block"
                            data-action="select"
                            data-sigla="${Shell.escapeHtml(sigla)}"
                            aria-label="Como participar: ${Shell.escapeHtml(sigla)}"
                        >
                            Como participar
                        </button>
                        <div class="oly-card__actions-grid">
                            <button
                                type="button"
                                class="btn ${saved ? 'btn--secondary' : 'btn--ghost'}"
                                data-action="save"
                                data-sigla="${Shell.escapeHtml(sigla)}"
                                aria-pressed="${saved ? 'true' : 'false'}"
                                aria-label="${saved ? 'Salva' : 'Salvar'}: ${Shell.escapeHtml(sigla)} na Minha Rota"
                            >
                                ${Shell.icon(saved ? 'bookmark-filled' : 'bookmark', 'icon--sm')}
                                <span>${saved ? 'Salva' : 'Salvar'}</span>
                            </button>
                            <button
                                type="button"
                                class="btn ${compared ? 'btn--secondary' : 'btn--ghost'}"
                                data-action="compare"
                                data-sigla="${Shell.escapeHtml(sigla)}"
                                aria-pressed="${compared ? 'true' : 'false'}"
                                aria-label="${compared ? 'Comparando' : 'Comparar'}: ${Shell.escapeHtml(sigla)}"
                            >
                                ${Shell.icon('compare', 'icon--sm')}
                                <span>${compared ? 'Comparando' : 'Comparar'}</span>
                            </button>
                        </div>
                    </div>
                </article>
            `;
        }).join('');

        container.querySelectorAll('[data-action="select"]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const sigla = btn.dataset.sigla || '';
                state.selectedSigla = sigla;
                updateSelectedCardHighlight();
                renderActionPanel();
                if (window.matchMedia && window.matchMedia('(max-width: 860px)').matches) {
                    Shell.openDossier(sigla);
                }
            });
        });

        container.querySelectorAll('[data-action="save"]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const sigla = btn.dataset.sigla || '';
                Shell.toggleRota(sigla);
            });
        });

        container.querySelectorAll('[data-action="compare"]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const sigla = btn.dataset.sigla || '';
                Shell.toggleCompare(sigla);
            });
        });
    }

    function updateSelectedCardHighlight() {
        document.querySelectorAll('[data-card-sigla]').forEach((card) => {
            card.classList.toggle('card--selected', card.dataset.cardSigla === state.selectedSigla);
        });
    }

    function renderActionPanel() {
        const panel = document.getElementById('action-panel');
        if (!panel) return;

        const item = Shell.findItem(state.selectedSigla) || allItems[0];
        if (!item) {
            panel.innerHTML = '<p class="muted">Selecione uma competição para ver como participar.</p>';
            return;
        }

        const sigla = String(item.sigla || '');
        const saved = Shell.isSaved(sigla);
        const siteUrl = Shell.safeUrl(item.site_oficial);
        const elig = Shell.getEligibility(item, state.grade, state.school);
        const typeLabel = TYPE_LABELS[item.tipo] || 'Olimpíada';
        const schoolLabel = state.school === 'particular' ? 'Escola particular' : 'Escola pública';
        const gradeLabel = GRADE_LABELS[state.grade] || 'Todas as séries';

        const altButtonsHtml = (Array.isArray(elig.alternatives) && elig.alternatives.length)
            ? `<div class="alt-chips">${elig.alternatives.map((alt) => `
                <button type="button" class="chip" data-pick-alt="${Shell.escapeHtml(alt)}">
                    Ver ${Shell.escapeHtml(alt)}
                </button>
            `).join('')}</div>`
            : '';

        const eligBoxHtml = elig.ok
            ? `
                <div class="alert-box alert-box--emerald">
                    ${Shell.icon('check', 'icon--sm')}
                    <div>
                        <strong>Sua série pode participar</strong>
                        <p>${Shell.escapeHtml(elig.reason)}</p>
                    </div>
                </div>
            `
            : `
                <div class="alert-box alert-box--amber">
                    ${Shell.icon('alert', 'icon--sm')}
                    <div>
                        <strong>Atenção à série selecionada</strong>
                        <p>${Shell.escapeHtml(elig.reason)}</p>
                        ${altButtonsHtml}
                    </div>
                </div>
            `;

        const stipendHtml = elig.stipendNote
            ? `
                <div class="alert-box alert-box--cobalt">
                    ${Shell.icon('info', 'icon--sm')}
                    <div>
                        <strong>Sobre bolsas e auxílios</strong>
                        <p>${Shell.escapeHtml(elig.stipendNote)}</p>
                    </div>
                </div>
            `
            : '';

        const provasHref = `provas.html?q=${encodeURIComponent(sigla)}`;

        panel.innerHTML = `
            <div class="action-panel__head">
                <div>
                    <span class="badge badge--cobalt">${Shell.escapeHtml(typeLabel)}</span>
                    <h2 style="margin-top:6px;">${Shell.escapeHtml(sigla)}</h2>
                </div>
                <span class="badge badge--neutral">${Shell.escapeHtml(schoolLabel)}</span>
            </div>

            <p class="muted" style="font-size:var(--text-sm);">
                ${Shell.escapeHtml(item.nome || sigla)}
            </p>

            ${eligBoxHtml}

            <div class="action-panel__note">
                <strong>Custo (${Shell.escapeHtml(gradeLabel)} · ${Shell.escapeHtml(schoolLabel)})</strong>
                <span>${Shell.escapeHtml(elig.feeNote)}</span>
            </div>

            ${stipendHtml}

            <div class="action-panel__actions">
                <button type="button" class="btn btn--primary btn--block" id="panel-btn-dossier">
                    ${Shell.icon('info', 'icon--sm')}
                    Ver ficha completa
                </button>
                <button type="button" class="btn btn--secondary btn--block" id="panel-btn-save" aria-pressed="${saved ? 'true' : 'false'}">
                    ${Shell.icon(saved ? 'bookmark-filled' : 'bookmark', 'icon--sm')}
                    ${saved ? 'Salva na Rota' : 'Salvar na Minha Rota'}
                </button>
                <button type="button" class="btn btn--whatsapp btn--block" id="panel-btn-whatsapp">
                    ${Shell.icon('whatsapp', 'icon--sm')}
                    Avisar no WhatsApp
                </button>
                ${siteUrl !== '#' ? `
                    <a class="btn btn--secondary btn--block" href="${Shell.escapeHtml(siteUrl)}" target="_blank" rel="noopener noreferrer">
                        ${Shell.icon('external', 'icon--sm')}
                        Abrir site oficial<span class="sr-only"> (abre em nova aba)</span>
                    </a>
                ` : ''}
                <a class="btn btn--ghost btn--block" href="${Shell.escapeHtml(provasHref)}">
                    ${Shell.icon('book', 'icon--sm')}
                    Ver provas anteriores
                </a>
            </div>
        `;

        panel.querySelectorAll('[data-pick-alt]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const target = Shell.findItem(btn.dataset.pickAlt || '');
                if (target) {
                    state.selectedSigla = target.sigla;
                    updateSelectedCardHighlight();
                    renderActionPanel();
                }
            });
        });

        panel.querySelector('#panel-btn-dossier')?.addEventListener('click', () => {
            Shell.openDossier(sigla);
        });
        panel.querySelector('#panel-btn-save')?.addEventListener('click', () => {
            Shell.toggleRota(sigla);
        });
        panel.querySelector('#panel-btn-whatsapp')?.addEventListener('click', () => {
            Shell.openWhatsAppModal([sigla]);
        });
    }

    function syncFilterControls() {
        document.querySelectorAll('[data-grade]').forEach((btn) => {
            const active = btn.dataset.grade === state.grade;
            btn.classList.toggle('chip--active', active);
            btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        });

        document.querySelectorAll('[data-school]').forEach((btn) => {
            const active = btn.dataset.school === state.school;
            btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        });

        document.querySelectorAll('[data-type]').forEach((btn) => {
            const active = btn.dataset.type === state.type;
            btn.classList.toggle('chip--active', active);
            btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        });

        const freeBtn = document.getElementById('btn-only-free');
        if (freeBtn) {
            freeBtn.classList.toggle('chip--active', state.onlyFree);
            freeBtn.setAttribute('aria-pressed', state.onlyFree ? 'true' : 'false');
        }

        const searchInput = document.getElementById('search-input');
        if (searchInput && searchInput.value !== state.query) {
            searchInput.value = state.query;
        }
    }

    function renderAll() {
        syncFilterControls();
        renderGoalTabs();
        const filtered = getFilteredItems(false);
        state.selectedSigla = pickInitialSelection(filtered);
        renderCards(filtered);
        renderActionPanel();
    }

    function clearFilters() {
        state.grade = 'todos';
        state.onlyFree = false;
        state.type = 'todas';
        state.goal = 'todas';
        state.query = '';
        renderAll();
    }

    // ─── Event Binding ───────────────────────────────────────────────────────
    function bindEvents() {
        document.querySelectorAll('[data-grade]').forEach((btn) => {
            btn.addEventListener('click', () => {
                state.grade = btn.dataset.grade || 'todos';
                renderAll();
            });
        });

        document.querySelectorAll('[data-school]').forEach((btn) => {
            btn.addEventListener('click', () => {
                state.school = btn.dataset.school || 'publica';
                syncFilterControls();
                renderActionPanel();
            });
        });

        document.querySelectorAll('[data-type]').forEach((btn) => {
            btn.addEventListener('click', () => {
                state.type = btn.dataset.type || 'todas';
                renderAll();
            });
        });

        document.getElementById('btn-only-free')?.addEventListener('click', () => {
            state.onlyFree = !state.onlyFree;
            renderAll();
        });

        const searchInput = document.getElementById('search-input');
        let searchTimer = null;
        searchInput?.addEventListener('input', () => {
            if (searchTimer) clearTimeout(searchTimer);
            searchTimer = setTimeout(() => {
                state.query = searchInput.value || '';
                renderAll();
            }, 80);
        });

        document.getElementById('btn-clear-filters')?.addEventListener('click', clearFilters);
        document.getElementById('btn-empty-clear')?.addEventListener('click', clearFilters);

        function captureInteractiveFocus() {
            const active = document.activeElement;
            if (!active) return null;
            if (active.id === 'panel-btn-save' || active.id === 'panel-btn-dossier' || active.id === 'panel-btn-whatsapp') {
                return { kind: 'id', value: active.id };
            }
            if (active.dataset && active.dataset.action && active.dataset.sigla) {
                return { kind: 'card-action', action: active.dataset.action, sigla: active.dataset.sigla };
            }
            return null;
        }

        function restoreInteractiveFocus(snapshot) {
            if (!snapshot) return;
            if (snapshot.kind === 'id') {
                document.getElementById(snapshot.value)?.focus();
                return;
            }
            if (snapshot.kind === 'card-action') {
                const match = Array.from(document.querySelectorAll('#cards-container [data-action][data-sigla]'))
                    .find((el) => el.dataset.action === snapshot.action && el.dataset.sigla === snapshot.sigla);
                match?.focus();
            }
        }

        document.addEventListener('co:rota-change', () => {
            const focusSnapshot = captureInteractiveFocus();
            const filtered = getFilteredItems(false);
            renderCards(filtered);
            renderActionPanel();
            restoreInteractiveFocus(focusSnapshot);
        });

        document.addEventListener('co:compare-change', () => {
            const focusSnapshot = captureInteractiveFocus();
            const filtered = getFilteredItems(false);
            renderCards(filtered);
            restoreInteractiveFocus(focusSnapshot);
        });
    }

    // ─── Boot ────────────────────────────────────────────────────────────────
    Shell.renderChrome('explorar');
    const searchIconSlot = document.getElementById('search-icon-slot');
    if (searchIconSlot) searchIconSlot.innerHTML = Shell.icon('search', 'icon--sm');

    const qParam = new URLSearchParams(window.location.search).get('q');
    if (qParam && qParam.trim()) {
        state.query = qParam.trim();
        const searchEl = document.getElementById('search-input');
        if (searchEl) searchEl.value = state.query;
    }

    renderStats();
    bindEvents();
    renderAll();
})();
