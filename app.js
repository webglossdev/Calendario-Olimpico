/* ═══════════════════════════════════════════════════════════════════════════
   Calendário Olímpico — app.js (Home Split Fit Matcher + Atlas Catalog)
   Drives the 10s Fit Matcher, 12-Month Season Radar, Subject Tablist,
   Calm 4-Tier Olympiad Cards, and Tabbed Dossier <dialog>.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
    'use strict';

    const Shell = window.CalendarioShell;
    const rawData = Array.isArray(window.OLIMPIADAS_DATA) ? window.OLIMPIADAS_DATA : [];

    const CURIOSIDADES = [
        'O Brasil já conquistou centenas de medalhas em olimpíadas internacionais de ciências, incluindo ouros históricos na IMO (Matemática), IPhO (Física) e IOI (Informática).',
        'Universidades públicas de ponta como USP, Unicamp e Unesp reservam centenas de vagas anuais de graduação exclusivas para medalhistas olímpicos sem precisar fazer o vestibular tradicional.',
        'Artur Avila, que conquistou a medalha de ouro na IMO pelo Brasil em 1995, recebeu a Medalha Fields (o Nobel da Matemática) em 2014.',
        'A Olimpíada Brasileira de Astronomia (OBA) e a MOBFOG ensinam estudantes a construírem foguetes com garrafas PET e propelentes de vinagre com bicarbonato que superam 200 metros de altitude.',
        'O Concurso Canguru de Matemática é aplicado simultaneamente em mais de 90 países para mais de 6 milhões de alunos ao redor do mundo.',
        'A Olimpíada Brasileira de Informática (OBI) qualifica os melhores programadores do país para a International Olympiad in Informatics (IOI), abrindo portas para grandes empresas de tecnologia.',
        'Medalhistas de ouro, prata e bronze da OBMEP no Ensino Fundamental e Médio têm direito a bolsas mensais de incentivo à iniciação científica do CNPq através do Programa OBMEP na Escola (PIC).',
        'A Olimpíada Brasileira de Linguística (OBL) desafia você a decifrar hieróglifos, línguas indígenas e sistemas de escrita ancestrais usando apenas dedução e lógica formal.',
        'Diferente de exames tradicionais, a Olimpíada Nacional de Ciências (ONC) testa o raciocínio interdisciplinar integrando Astronomia, Biologia, Física, Química e História em um único exame.',
        'No IYPT (International Young Physicists\' Tournament), a competição simula debates científicos internacionais com Lutas Físicas (Physics Fights) em inglês.',
        'A Olimpíada Brasileira de Robótica (OBR) conta com desafios práticos de resgate autônomo com sensores e programação em arena e desafios teóricos de ponta.',
        'A Olimpíada Nacional de Inteligência Artificial (ONIA) ensina modelos de aprendizado de máquina, redes neurais e processamento de linguagem natural desde a educação básica.',
        'A Olimpíada Brasileira de Sustentabilidade (OBSUST), promovida com a FGV EAESP Earth e o Ministério do Meio Ambiente, conecta os 17 ODS da ONU em desafios 100% online e gratuitos.'
    ];

    const state = {
        scope: 'todos', // 'todos' | 'reta_final'
        month: null, // 0..11 or null
        materia: 'Todas',
        nivel: 'Todas',
        modalidade: 'Todas',
        ordem: 'prazo',
        search: '',
        perks: new Set(), // 'usp', 'cnpq', 'intl', 'saved'
        view: loadInitialView(),
        fitNivel: 'Todas',
        fitArea: 'Todas',
        activeDossierId: null
    };

    function loadInitialView() {
        try {
            const isMobile = window.matchMedia('(max-width: 760px)').matches;
            const stored = localStorage.getItem(isMobile ? 'co_view_mobile' : 'co_view_desktop');
            return stored || (isMobile ? 'list' : 'cards');
        } catch (_) {
            return 'cards';
        }
    }

    function saveViewPref(mode) {
        try {
            const isMobile = window.matchMedia('(max-width: 760px)').matches;
            localStorage.setItem(isMobile ? 'co_view_mobile' : 'co_view_desktop', mode);
        } catch (_) {}
    }

    // ─── Enrich Data Once ────────────────────────────────────────────────────
    const items = rawData.map(o => ({
        ...o,
        _meta: Shell.getDisciplineMeta(o.materias),
        _status: Shell.getOlympiadStatus(o),
        _perks: Shell.derivePerks(o),
        _months: new Set(
            (o.eventos || [])
                .map(ev => Shell.parseIsoDate(ev['data-i'] || ev.data))
                .filter(Boolean)
                .map(d => d.getMonth())
        )
    }));

    function matchesSubjectFilter(o, materia) {
        if (!materia || materia === 'Todas') return true;
        const blob = (o.materias || []).join(' ').toLowerCase() + ' ' + (o.nome || '').toLowerCase();
        if (materia === 'Matemática') return blob.includes('matem') || blob.includes('lógic') || blob.includes('financ');
        if (materia === 'Física') return blob.includes('física');
        if (materia === 'Astronomia') return blob.includes('astron') || blob.includes('foguet');
        if (materia === 'Informática') return blob.includes('inform') || blob.includes('robót') || blob.includes('intelig') || blob.includes('quânt') || blob.includes('comput');
        if (materia === 'Química') return blob.includes('quím');
        if (materia === 'Biologia') return blob.includes('biolog') || blob.includes('ciênc') || blob.includes('saúde');
        if (materia === 'Linguística') return blob.includes('lingu') || blob.includes('hist') || blob.includes('filos') || blob.includes('geog') || blob.includes('portug');
        if (materia === 'Sustentabilidade') return blob.includes('sustent') || blob.includes('ambient') || blob.includes('agro') || blob.includes('oceano') || blob.includes('cartog');
        if (materia === 'Humanas') return blob.includes('lingu') || blob.includes('hist') || blob.includes('filos') || blob.includes('geog') || blob.includes('sustent') || blob.includes('agro') || blob.includes('econom');
        return blob.includes(materia.toLowerCase());
    }

    function matchesFitGroup(o, fitArea) {
        if (!fitArea || fitArea === 'Todas') return true;
        if (fitArea === 'Física') return matchesSubjectFilter(o, 'Física') || matchesSubjectFilter(o, 'Astronomia');
        if (fitArea === 'Química') return matchesSubjectFilter(o, 'Química') || matchesSubjectFilter(o, 'Biologia');
        return matchesSubjectFilter(o, fitArea);
    }

    function matchesLevelFilter(o, nivel) {
        if (!nivel || nivel === 'Todas') return true;
        return (o.nivel_escolar || []).some(n => n.toLowerCase() === nivel.toLowerCase());
    }

    // ─── Curiosities Rotator ─────────────────────────────────────────────────
    function initCuriosityNote() {
        const textEl = document.getElementById('texto-curiosidade');
        const nextBtn = document.getElementById('btn-next-curiosity');
        if (!textEl) return;

        let idx = Math.floor(Math.random() * CURIOSIDADES.length);
        textEl.textContent = CURIOSIDADES[idx];

        if (nextBtn) {
            nextBtn.addEventListener('click', () => {
                idx = (idx + 1) % CURIOSIDADES.length;
                textEl.textContent = CURIOSIDADES[idx];
            });
        }
    }

    // ─── 10-Second Fit Matcher ───────────────────────────────────────────────
    function initFitMatcher() {
        const levelGroup = document.getElementById('fit-level-chips');
        const areaGroup = document.getElementById('fit-subject-chips');
        const countEl = document.getElementById('fit-match-count');
        const labelEl = document.getElementById('fit-match-label');
        const rewardsEl = document.getElementById('fit-rewards-count');
        const topMatchesEl = document.getElementById('fit-top-matches');
        const statusPillEl = document.getElementById('hero-status-pill');
        const applyBtn = document.getElementById('btn-fit-apply');
        const routeBtn = document.getElementById('btn-fit-route');

        const activeTotal = items.filter(o => o._status.hasUpcoming).length;
        if (statusPillEl) {
            statusPillEl.textContent = `${activeTotal} ativas agora · ${items.length} no Atlas`;
        }

        const savedProfile = Shell.getStudentProfile();
        if (savedProfile.nivel) state.fitNivel = savedProfile.nivel;
        if (savedProfile.interesse) state.fitArea = savedProfile.interesse;

        function syncChipGroup(groupEl, attrName, activeValue) {
            if (!groupEl) return;
            groupEl.querySelectorAll('.choice-chip').forEach(btn => {
                const match = btn.getAttribute(attrName) === activeValue;
                btn.setAttribute('aria-pressed', match ? 'true' : 'false');
            });
        }

        function computeMatchCount() {
            const esc = Shell.escapeHtml;
            const matched = items.filter(o =>
                matchesLevelFilter(o, state.fitNivel) && matchesFitGroup(o, state.fitArea)
            );
            if (countEl) countEl.textContent = String(matched.length);
            const openCount = matched.filter(o => o._status.hasUpcoming).length;
            const rewardsCount = matched.filter(o => o._perks.usp || o._perks.cnpq).length;

            if (labelEl) {
                labelEl.textContent = openCount > 0
                    ? `competições compatíveis (${openCount} com datas abertas)`
                    : 'competições compatíveis com o seu perfil';
            }
            if (rewardsEl) {
                rewardsEl.textContent = rewardsCount > 0
                    ? `${rewardsCount} com Vagas Olímpicas ou Bolsa CNPq`
                    : 'Acervo completo com provas anteriores e cronograma';
            }
            if (topMatchesEl) {
                const sorted = matched.slice().sort((a, b) => {
                    const ra = a._status.hasUpcoming ? 0 : 1;
                    const rb = b._status.hasUpcoming ? 0 : 1;
                    if (ra !== rb) return ra - rb;
                    const pa = (a._perks.usp || a._perks.cnpq) ? 0 : 1;
                    const pb = (b._perks.usp || b._perks.cnpq) ? 0 : 1;
                    if (pa !== pb) return pa - pb;
                    return (a._status.daysLeft ?? 9999) - (b._status.daysLeft ?? 9999);
                });
                const topThree = sorted.slice(0, 3);
                topMatchesEl.innerHTML = topThree.length
                    ? topThree.map(o => {
                        const tag = o._status.state === 'open' ? 'Aberta' : (o._status.hasUpcoming ? 'Ativa' : 'Prep');
                        return `
                            <button type="button" class="fit-top-pill" data-open-dossier="${esc(o.id)}">
                                <span class="subj-dot" style="--dot-color: var(${o._meta.colorVar})" aria-hidden="true"></span>
                                <span>${esc(o.sigla)}</span>
                                <small>${tag}</small>
                            </button>
                        `;
                    }).join('')
                    : '<span class="muted-copy" style="font-size:0.78rem;color:var(--stage-ink-muted);">Ajuste os filtros acima para descobrir recomendações.</span>';
            }
            return matched.length;
        }

        syncChipGroup(levelGroup, 'data-fit-nivel', state.fitNivel);
        syncChipGroup(areaGroup, 'data-fit-area', state.fitArea);
        computeMatchCount();

        if (topMatchesEl) {
            topMatchesEl.addEventListener('click', (e) => {
                const btn = e.target.closest('[data-open-dossier]');
                if (btn) openDossierModal(btn.dataset.openDossier);
            });
        }

        if (levelGroup) {
            levelGroup.addEventListener('click', (e) => {
                const btn = e.target.closest('[data-fit-nivel]');
                if (!btn) return;
                state.fitNivel = btn.getAttribute('data-fit-nivel');
                syncChipGroup(levelGroup, 'data-fit-nivel', state.fitNivel);
                Shell.saveStudentProfile({ nivel: state.fitNivel, interesse: state.fitArea });
                computeMatchCount();
            });
        }

        if (areaGroup) {
            areaGroup.addEventListener('click', (e) => {
                const btn = e.target.closest('[data-fit-area]');
                if (!btn) return;
                state.fitArea = btn.getAttribute('data-fit-area');
                syncChipGroup(areaGroup, 'data-fit-area', state.fitArea);
                Shell.saveStudentProfile({ nivel: state.fitNivel, interesse: state.fitArea });
                computeMatchCount();
            });
        }

        if (applyBtn) {
            applyBtn.addEventListener('click', () => {
                state.nivel = state.fitNivel;
                const levelSelect = document.getElementById('select-nivel');
                if (levelSelect) levelSelect.value = state.nivel;

                // Map compound Fit Matcher buckets back to canonical catalog tabs
                const tabMap = {
                    Todas: 'Todas',
                    Matemática: 'Matemática',
                    Física: 'Física',
                    Informática: 'Informática',
                    Química: 'Química',
                    Humanas: 'Linguística'
                };
                state.materia = tabMap[state.fitArea] || 'Todas';
                syncSubjectTabs();

                // Reset month/search only if zero results would appear
                renderCatalog();
                const section = document.getElementById('provas-section');
                if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
                Shell.toast('Filtros do catálogo alinhados ao seu perfil.', 'info');
            });
        }

        if (routeBtn) {
            routeBtn.addEventListener('click', () => Shell.openRouteDrawer());
        }
    }

    // ─── 12-Month Season Radar Strip ─────────────────────────────────────────
    function initSeasonRadar() {
        const barsHost = document.getElementById('season-month-bars');
        const allCountEl = document.getElementById('count-scope-all');
        const activeCountEl = document.getElementById('count-scope-active');
        const scopeSwitch = document.getElementById('season-scope-switch');
        const statusText = document.getElementById('radar-status-text');

        const activeCount = items.filter(o => o._status.hasUpcoming).length;
        if (allCountEl) allCountEl.textContent = String(items.length);
        if (activeCountEl) activeCountEl.textContent = String(activeCount);

        const monthCounts = Array.from({ length: 12 }, () => 0);
        for (const o of items) {
            for (const ev of (o.eventos || [])) {
                const d = Shell.parseIsoDate(ev['data-i'] || ev.data);
                if (d) monthCounts[d.getMonth()] += 1;
            }
        }
        const maxCount = Math.max(1, ...monthCounts);
        const currentMonth = new Date().getMonth();

        function renderMonthBars() {
            if (!barsHost) return;
            barsHost.innerHTML = Shell.MONTHS_PT.map((label, mIdx) => {
                const count = monthCounts[mIdx];
                const pct = Math.max(14, Math.round((count / maxCount) * 100));
                const isCurr = mIdx === currentMonth;
                const isSelected = state.month === mIdx;
                return `
                    <button type="button"
                        class="month-bar-btn${isCurr ? ' is-current' : ''}"
                        data-month="${mIdx}"
                        aria-pressed="${isSelected ? 'true' : 'false'}"
                        title="${Shell.MONTHS_FULL[mIdx]}: ${count} marcos no calendário">
                        <span class="month-bar__meter" aria-hidden="true">
                            <span class="month-bar__fill" style="height:${pct}%"></span>
                        </span>
                        <span class="month-bar__name">${label}</span>
                        <span class="month-bar__count">${count}</span>
                    </button>
                `;
            }).join('');
        }

        renderMonthBars();

        if (barsHost) {
            barsHost.addEventListener('click', (e) => {
                const btn = e.target.closest('[data-month]');
                if (!btn) return;
                const clickedMonth = Number(btn.dataset.month);
                state.month = state.month === clickedMonth ? null : clickedMonth;
                renderMonthBars();
                if (statusText) {
                    statusText.textContent = state.month === null
                        ? 'Clique em um mês para filtrar o catálogo'
                        : `Filtrando eventos de ${Shell.MONTHS_FULL[state.month]} (clique novamente para limpar)`;
                }
                renderCatalog();
            });
        }

        if (scopeSwitch) {
            scopeSwitch.addEventListener('click', (e) => {
                const btn = e.target.closest('[data-scope]');
                if (!btn) return;
                state.scope = btn.dataset.scope;
                scopeSwitch.querySelectorAll('[data-scope]').forEach(b => {
                    b.setAttribute('aria-pressed', b.dataset.scope === state.scope ? 'true' : 'false');
                });
                renderCatalog();
            });
        }
    }

    // ─── Subject Tablist + Arrow Keyboard Nav ────────────────────────────────
    function syncSubjectTabs() {
        const tablist = document.getElementById('subject-tablist');
        if (!tablist) return;
        tablist.querySelectorAll('[role="tab"]').forEach(tab => {
            const active = tab.dataset.materia === state.materia;
            tab.setAttribute('aria-selected', active ? 'true' : 'false');
            tab.tabIndex = active ? 0 : -1;
        });
    }

    function initSubjectTablist() {
        const tablist = document.getElementById('subject-tablist');
        if (!tablist) return;

        syncSubjectTabs();

        tablist.addEventListener('click', (e) => {
            const tab = e.target.closest('[role="tab"]');
            if (!tab) return;
            state.materia = tab.dataset.materia || 'Todas';
            syncSubjectTabs();
            renderCatalog();
        });

        // Keyboard fallback where focusgroup isn't natively active
        tablist.addEventListener('keydown', (e) => {
            const tabs = [...tablist.querySelectorAll('[role="tab"]')];
            const idx = tabs.indexOf(document.activeElement);
            if (idx === -1) return;

            let next = -1;
            if (e.key === 'ArrowRight') next = (idx + 1) % tabs.length;
            else if (e.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
            else if (e.key === 'Home') next = 0;
            else if (e.key === 'End') next = tabs.length - 1;

            if (next !== -1) {
                e.preventDefault();
                tabs[next].focus();
                tabs[next].click();
            }
        });
    }

    // ─── Command Bar & View Switcher ─────────────────────────────────────────
    function initCommandBar() {
        const searchInput = document.getElementById('search-bar');
        const levelSelect = document.getElementById('select-nivel');
        const modalitySelect = document.getElementById('select-modalidade');
        const sortSelect = document.getElementById('select-ordem');
        const btnCards = document.getElementById('btn-view-cards');
        const btnList = document.getElementById('btn-view-list');
        const resetBtn = document.getElementById('btn-quick-reset');

        if (searchInput) {
            searchInput.addEventListener('input', () => {
                state.search = searchInput.value.trim();
                renderCatalog();
            });
        }
        if (levelSelect) {
            levelSelect.addEventListener('change', () => {
                state.nivel = levelSelect.value;
                renderCatalog();
            });
        }
        if (modalitySelect) {
            modalitySelect.addEventListener('change', () => {
                state.modalidade = modalitySelect.value;
                renderCatalog();
            });
        }
        if (sortSelect) {
            sortSelect.addEventListener('change', () => {
                state.ordem = sortSelect.value;
                renderCatalog();
            });
        }

        function syncViewButtons() {
            if (btnCards) btnCards.setAttribute('aria-pressed', state.view === 'cards' ? 'true' : 'false');
            if (btnList) btnList.setAttribute('aria-pressed', state.view === 'list' ? 'true' : 'false');
        }
        syncViewButtons();

        if (btnCards) {
            btnCards.addEventListener('click', () => {
                state.view = 'cards';
                saveViewPref('cards');
                syncViewButtons();
                renderCatalog();
            });
        }
        if (btnList) {
            btnList.addEventListener('click', () => {
                state.view = 'list';
                saveViewPref('list');
                syncViewButtons();
                renderCatalog();
            });
        }

        document.querySelectorAll('.quick-perks [data-perk]').forEach(btn => {
            btn.addEventListener('click', () => {
                const key = btn.dataset.perk;
                if (state.perks.has(key)) state.perks.delete(key);
                else state.perks.add(key);
                btn.setAttribute('aria-pressed', state.perks.has(key) ? 'true' : 'false');
                renderCatalog();
            });
        });

        if (resetBtn) {
            resetBtn.addEventListener('click', resetAllFilters);
        }
    }

    function resetAllFilters() {
        state.scope = 'todos';
        state.month = null;
        state.materia = 'Todas';
        state.nivel = 'Todas';
        state.modalidade = 'Todas';
        state.search = '';
        state.perks.clear();

        const searchInput = document.getElementById('search-bar');
        const levelSelect = document.getElementById('select-nivel');
        const modalitySelect = document.getElementById('select-modalidade');
        if (searchInput) searchInput.value = '';
        if (levelSelect) levelSelect.value = 'Todas';
        if (modalitySelect) modalitySelect.value = 'Todas';

        document.querySelectorAll('.quick-perks [data-perk]').forEach(b => b.setAttribute('aria-pressed', 'false'));
        document.querySelectorAll('#season-scope-switch [data-scope]').forEach(b => {
            b.setAttribute('aria-pressed', b.dataset.scope === 'todos' ? 'true' : 'false');
        });
        document.querySelectorAll('#season-month-bars [data-month]').forEach(b => b.setAttribute('aria-pressed', 'false'));
        const statusText = document.getElementById('radar-status-text');
        if (statusText) statusText.textContent = 'Clique em um mês para filtrar o catálogo';

        syncSubjectTabs();
        renderCatalog();
    }

    // ─── Filtering, Sorting & Calm 4-Tier Card Renderer ──────────────────────
    function getFilteredItems() {
        const favSet = new Set(Shell.getFavorites());
        const q = state.search.toLowerCase();

        const filtered = items.filter(o => {
            if (state.scope === 'reta_final' && !o._status.hasUpcoming) return false;
            if (state.month !== null && !o._months.has(state.month)) return false;
            if (!matchesSubjectFilter(o, state.materia)) return false;
            if (!matchesLevelFilter(o, state.nivel)) return false;
            if (state.modalidade !== 'Todas' && (o.modalidade || '').toLowerCase() !== state.modalidade.toLowerCase()) return false;
            if (state.perks.has('usp') && !o._perks.usp) return false;
            if (state.perks.has('cnpq') && !o._perks.cnpq) return false;
            if (state.perks.has('intl') && !o._perks.intl) return false;
            if (state.perks.has('saved') && !favSet.has(o.id)) return false;

            if (q) {
                const hay = [
                    o.sigla,
                    o.nome,
                    o.descricao,
                    o.incentivo,
                    ...(o.materias || []),
                    ...(o.premiacoes_resumo || [])
                ].join(' ').toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });

        filtered.sort((a, b) => {
            if (state.ordem === 'nome') {
                return (a.sigla || '').localeCompare(b.sigla || '', 'pt-BR');
            }
            if (state.ordem === 'materiais') {
                return (b.materiais_estudo?.length || 0) - (a.materiais_estudo?.length || 0);
            }
            // 'prazo': open & upcoming first by daysLeft, then alphabetical
            const rank = (x) => {
                if (x._status.state === 'open') return 0;
                if (x._status.state === 'soon') return 1;
                if (x._status.state === 'active') return 2;
                return 3;
            };
            const ra = rank(a);
            const rb = rank(b);
            if (ra !== rb) return ra - rb;
            const da = a._status.daysLeft ?? 9999;
            const db = b._status.daysLeft ?? 9999;
            if (da !== db) return da - db;
            return (a.sigla || '').localeCompare(b.sigla || '', 'pt-BR');
        });

        return filtered;
    }

    function summarizeLevels(niveis) {
        if (!niveis || !niveis.length) return 'Todos os níveis';
        return niveis.map(n => n
            .replace('Ensino Fundamental I', 'Fund. I')
            .replace('Ensino Fundamental II', 'Fund. II')
            .replace('Ensino Médio', 'Médio')
        ).join(' · ');
    }

    function buildPerksMarkup(perks) {
        const pills = [];
        if (perks.usp) pills.push('<span class="perk-badge perk-badge--usp">Vagas USP / Unicamp</span>');
        if (perks.cnpq) pills.push('<span class="perk-badge perk-badge--cnpq">Bolsa CNPq / PIC</span>');
        if (perks.intl && pills.length < 2) pills.push('<span class="perk-badge perk-badge--intl">Seletiva Internacional</span>');
        if (!pills.length && perks.free) pills.push('<span class="perk-badge perk-badge--intl">100% Gratuita</span>');
        return pills.slice(0, 2).join('');
    }

    function renderSpotlightItem(o, isSaved, idx = 0) {
        const esc = Shell.escapeHtml;
        const primarySubj = (o.materias && o.materias[0]) || 'Científica';
        const hook = o.incentivo || o.descricao || 'Competição científica com certificação nacional.';
        const perksHtml = buildPerksMarkup(o._perks);
        const iconId = isSaved ? 'i-bookmark-fill' : 'i-bookmark';
        const motifId = o._meta.motif || o._meta.icon;
        const serial = String(idx + 1).padStart(2, '0');

        return `
            <article class="bezel-outer bento-card" data-id="${esc(o.id)}">
                <div class="bezel-inner bento-card__inner" style="--card-subj: var(${o._meta.colorVar}); --card-ink: var(${o._meta.inkVar});">
                    <svg class="olympic-card__motif" aria-hidden="true"><use href="#${esc(motifId)}"/></svg>
                    <div class="olympic-card__top bento-card__band">
                        <span class="bento-card__kicker">
                            <svg class="icon icon--sm" aria-hidden="true"><use href="#${esc(o._meta.icon)}"/></svg>
                            <span>#${serial} // ${esc(o._meta.tag || primarySubj)} · DESTAQUE</span>
                        </span>
                        <div class="olympic-card__controls">
                            <span class="status-pill status-pill--${o._status.state}">${esc(o._status.label)}</span>
                            <button type="button"
                                class="btn-bookmark"
                                data-bookmark-id="${esc(o.id)}"
                                data-sigla="${esc(o.sigla)}"
                                aria-pressed="${isSaved ? 'true' : 'false'}"
                                aria-label="${isSaved ? `Remover ${esc(o.sigla)} da Minha Rota` : `Salvar ${esc(o.sigla)} na Minha Rota`}">
                                <svg class="icon icon--sm" aria-hidden="true"><use href="#${iconId}"/></svg>
                            </button>
                        </div>
                    </div>

                    <div class="bento-card__body">
                        <div>
                            <button type="button" class="olympic-card__title-btn" data-open-dossier="${esc(o.id)}">
                                <span class="bento-card__title">${esc(o.sigla)}</span>
                                <span class="olympic-card__name">${esc(o.nome)}</span>
                            </button>
                            <p class="olympic-card__hook" style="margin-block-start:var(--space-2);">${esc(hook)}</p>
                        </div>

                        <footer class="bento-card__foot">
                            <div class="olympic-card__perks">
                                ${perksHtml || `<span class="badge-pill">${esc(summarizeLevels(o.nivel_escolar))}</span>`}
                            </div>
                            <button type="button" class="btn btn--prominent btn--small" data-open-dossier="${esc(o.id)}">
                                <span>Ver Missão</span>
                                <svg class="icon icon--sm" aria-hidden="true"><use href="#i-arrow-up-right"/></svg>
                            </button>
                        </footer>
                    </div>
                </div>
            </article>
        `;
    }

    function renderCardItem(o, isSaved, idx = 99, displayNum = idx + 1) {
        const esc = Shell.escapeHtml;
        const primarySubj = (o.materias && o.materias[0]) || 'Científica';
        const hook = o.incentivo || o.descricao || 'Competição científica com certificação nacional.';
        const matsCount = (o.materiais_estudo || []).length;
        const perksHtml = buildPerksMarkup(o._perks);
        const iconId = isSaved ? 'i-bookmark-fill' : 'i-bookmark';
        const motifId = o._meta.motif || o._meta.icon;
        const staggerAttr = idx < 8 ? ` --stagger-idx: ${idx};` : '';
        const staggerCls = idx < 8 ? ' is-staggered' : '';
        const serial = String(displayNum).padStart(2, '0');

        return `
            <article class="olympic-card${staggerCls}" data-id="${esc(o.id)}" style="--card-subj: var(${o._meta.colorVar}); --card-ink: var(${o._meta.inkVar});${staggerAttr}">
                <svg class="olympic-card__motif" aria-hidden="true"><use href="#${esc(motifId)}"/></svg>
                <div class="olympic-card__top olympic-card__band">
                    <span class="olympic-card__subj">
                        <svg class="icon icon--sm" aria-hidden="true"><use href="#${esc(o._meta.icon)}"/></svg>
                        <span>#${serial} // ${esc(o._meta.tag || primarySubj)}</span>
                    </span>
                    <div class="olympic-card__controls">
                        <span class="status-pill status-pill--${o._status.state}">${esc(o._status.label)}</span>
                        <button type="button"
                            class="btn-bookmark"
                            data-bookmark-id="${esc(o.id)}"
                            data-sigla="${esc(o.sigla)}"
                            aria-pressed="${isSaved ? 'true' : 'false'}"
                            aria-label="${isSaved ? `Remover ${esc(o.sigla)} da Minha Rota` : `Salvar ${esc(o.sigla)} na Minha Rota`}"
                            title="${isSaved ? 'Remover da Minha Rota' : 'Salvar na Minha Rota'}">
                            <svg class="icon icon--sm" aria-hidden="true"><use href="#${iconId}"/></svg>
                        </button>
                    </div>
                </div>

                <div class="olympic-card__body">
                    <div class="stack-sm">
                        <button type="button" class="olympic-card__title-btn" data-open-dossier="${esc(o.id)}">
                            <span class="olympic-card__sigla">${esc(o.sigla)}</span>
                            <span class="olympic-card__name">${esc(o.nome)}</span>
                        </button>

                        <p class="olympic-card__hook">${esc(hook)}</p>
                    </div>

                    <div class="stack-sm">
                        <div class="olympic-card__anchor">
                            <div class="olympic-card__date">
                                <span>${esc(o._status.nextEv ? (o._status.nextEv.tipo || 'Marco') : 'Calendário')}</span>
                                <span class="tabular">${esc(o._status.dateLabel)}</span>
                            </div>
                            ${perksHtml ? `<div class="olympic-card__perks">${perksHtml}</div>` : ''}
                        </div>

                        <footer class="olympic-card__foot">
                            <span>${esc(summarizeLevels(o.nivel_escolar))}</span>
                            <div class="olympic-card__actions">
                                <a class="card-link-action" href="provas.html?q=${encodeURIComponent(o.sigla)}">Provas (${matsCount})</a>
                                <button type="button" class="card-link-action" data-open-dossier="${esc(o.id)}">Dossiê &rarr;</button>
                            </div>
                        </footer>
                    </div>
                </div>
            </article>
        `;
    }

    function renderRowItem(o, isSaved) {
        const esc = Shell.escapeHtml;
        const matsCount = (o.materiais_estudo || []).length;
        const iconId = isSaved ? 'i-bookmark-fill' : 'i-bookmark';
        return `
            <article class="olympic-row" data-id="${esc(o.id)}" style="--card-subj: var(${o._meta.colorVar}); --card-ink: var(${o._meta.inkVar});">
                <span class="subj-tag-chip">${esc(o._meta.tag || 'OLIMP')}</span>
                <div>
                    <button type="button" class="olympic-card__title-btn" data-open-dossier="${esc(o.id)}">
                        <strong style="font-family:var(--font-display);font-size:1.05rem;">${esc(o.sigla)}</strong>
                        <span style="color:var(--ink-muted);font-size:var(--text-foot);"> — ${esc(o.nome)}</span>
                    </button>
                </div>
                <span class="status-pill status-pill--${o._status.state}">${esc(o._status.label)}</span>
                <span class="tabular" style="font-size:var(--text-foot);color:var(--ink-muted);">${esc(o._status.dateLabel)}</span>
                <div class="olympic-card__controls">
                    <a class="btn btn--tinted btn--small" href="provas.html?q=${encodeURIComponent(o.sigla)}">Provas (${matsCount})</a>
                    <button type="button"
                        class="btn-bookmark"
                        data-bookmark-id="${esc(o.id)}"
                        data-sigla="${esc(o.sigla)}"
                        aria-pressed="${isSaved ? 'true' : 'false'}"
                        aria-label="${isSaved ? `Remover ${esc(o.sigla)} da Minha Rota` : `Salvar ${esc(o.sigla)} na Minha Rota`}">
                        <svg class="icon icon--sm" aria-hidden="true"><use href="#${iconId}"/></svg>
                    </button>
                </div>
            </article>
        `;
    }

    function renderCatalog() {
        const spotlightHost = document.getElementById('featured-spotlights');
        const container = document.getElementById('lista-olimpiadas');
        const countEl = document.getElementById('contagem-resultados');
        const resetBtn = document.getElementById('btn-quick-reset');
        const savedChipCount = document.getElementById('chip-saved-count');

        const favs = Shell.getFavorites();
        const favSet = new Set(favs);
        if (savedChipCount) savedChipCount.textContent = String(favs.length);

        const filtered = getFilteredItems();

        const hasActiveFilter = state.scope !== 'todos' || state.month !== null ||
            state.materia !== 'Todas' || state.nivel !== 'Todas' ||
            state.modalidade !== 'Todas' || state.search !== '' || state.perks.size > 0;
        if (resetBtn) resetBtn.hidden = !hasActiveFilter;

        const showSpotlights = !hasActiveFilter && state.view === 'cards' && filtered.length >= 4;
        if (spotlightHost) {
            if (showSpotlights) {
                const spotlights = filtered.slice(0, 2);
                spotlightHost.hidden = false;
                spotlightHost.innerHTML = spotlights.map((o, i) => renderSpotlightItem(o, favSet.has(o.id), i)).join('');
            } else {
                spotlightHost.hidden = true;
                spotlightHost.innerHTML = '';
            }
        }

        const gridItems = showSpotlights ? filtered.slice(2) : filtered;
        if (countEl) {
            countEl.textContent = showSpotlights
                ? `2 em destaque + ${gridItems.length} no catálogo · ${items.length} competições`
                : `${filtered.length} ${filtered.length === 1 ? 'competição exibida' : 'competições exibidas'} de ${items.length}`;
        }

        if (!container) return;
        container.className = state.view === 'list' ? 'cards-list' : 'cards-grid';

        if (!gridItems.length) {
            container.innerHTML = `
                <div class="empty-state" style="grid-column: 1 / -1;">
                    <h3>Nenhuma competição encontrada com esses filtros</h3>
                    <p class="muted-copy">Limpe os filtros ativos ou amplie o recorte para visualizar todas as 31 olimpíadas científicas.</p>
                    <button type="button" id="btn-empty-reset" class="btn btn--prominent btn--small">Mostrar todas as olimpíadas</button>
                </div>
            `;
            const emptyReset = document.getElementById('btn-empty-reset');
            if (emptyReset) emptyReset.addEventListener('click', resetAllFilters);
            return;
        }

        container.innerHTML = gridItems.map((o, idx) =>
            state.view === 'list' ? renderRowItem(o, favSet.has(o.id)) : renderCardItem(o, favSet.has(o.id), idx, idx + (showSpotlights ? 3 : 1))
        ).join('');
    }

    // ─── 4-Tab Dossier Modal (<dialog closedby="any">) ────────────────────────
    function openDossierModal(id) {
        const o = items.find(x => x.id === id);
        const dialog = document.getElementById('olympic-sheet-modal');
        if (!o || !dialog) return;

        state.activeDossierId = o.id;
        const esc = Shell.escapeHtml;
        const isSaved = Shell.getFavorites().includes(o.id);
        const studied = Shell.getStudiedSet();

        if (window.CalendarioTelemetry) {
            window.CalendarioTelemetry.trackCompetitionInteraction('open_details', o.id, o.sigla);
        }

        const como = o.como_funciona || {};
        const eventos = (o.eventos || []).slice().sort((a, b) =>
            (a['data-i'] || a.data || '').localeCompare(b['data-i'] || b.data || '')
        );
        const premiacoesFases = o.premiacoes_fases || [];
        const premiacoesResumo = o.premiacoes_resumo || [];
        const materiais = o.materiais_estudo || [];
        const fontes = o.fontes_oficiais || [];

        dialog.innerHTML = `
            <div class="co-dialog__surface">
                <header class="co-dialog__header">
                    <div class="co-dialog__title-wrap">
                        <span class="co-dialog__eyebrow">${esc((o.materias || []).join(' · ') || 'Competição Científica')}</span>
                        <h2 id="sheet-modal-title" class="co-dialog__title">${esc(o.sigla)} — ${esc(o.nome)}</h2>
                    </div>
                    <button type="button" class="btn-icon-close" data-close-dossier aria-label="Fechar dossiê">
                        <svg class="icon icon--sm" aria-hidden="true"><use href="#i-xmark"/></svg>
                    </button>
                </header>

                <div class="tabs-shell" style="display:grid;grid-template-rows:auto 1fr;overflow:hidden;">
                    <div class="dossier-tabs scroll-fade-x" role="tablist" focusgroup="tablist nomemory" aria-label="Seções do dossiê">
                        <button type="button" class="dossier-tab" role="tab" id="dtab-visao" aria-controls="dpanel-visao" aria-selected="true">Visão Geral</button>
                        <button type="button" class="dossier-tab" role="tab" id="dtab-agenda" aria-controls="dpanel-agenda" aria-selected="false" tabindex="-1">Cronograma (${eventos.length})</button>
                        <button type="button" class="dossier-tab" role="tab" id="dtab-premios" aria-controls="dpanel-premios" aria-selected="false" tabindex="-1">Premiações &amp; Fases</button>
                        <button type="button" class="dossier-tab" role="tab" id="dtab-provas" aria-controls="dpanel-provas" aria-selected="false" tabindex="-1">Provas (${materiais.length})</button>
                    </div>

                    <div class="co-dialog__body">
                        <section id="dpanel-visao" class="dossier-panel-inner" role="tabpanel" aria-labelledby="dtab-visao">
                            <p class="muted-copy">${esc(o.descricao || 'Competição acadêmica oficial do calendário brasileiro.')}</p>

                            ${o.incentivo ? `
                                <div class="incentive-callout">
                                    <strong>
                                        <svg class="icon icon--sm" aria-hidden="true"><use href="#i-trophy"/></svg>
                                        <span>Por que participar</span>
                                    </strong>
                                    <p style="font-size:var(--text-foot);color:var(--ink);">${esc(o.incentivo)}</p>
                                </div>
                            ` : ''}

                            <div class="facts-grid">
                                <div class="fact-cell">
                                    <span>Etapas elegíveis</span>
                                    <strong>${esc((o.nivel_escolar || []).join(', ') || 'Todos os níveis')}</strong>
                                </div>
                                <div class="fact-cell">
                                    <span>Modalidade</span>
                                    <strong>${esc(o.modalidade || 'Presencial / Online')}</strong>
                                </div>
                                <div class="fact-cell">
                                    <span>Taxa / Custo</span>
                                    <strong>${esc(como.custo || 'Consultar regulamento oficial')}</strong>
                                </div>
                                <div class="fact-cell">
                                    <span>Inscrição</span>
                                    <strong>${esc(como.inscricao || 'Via escola ou coordenação')}</strong>
                                </div>
                            </div>

                            ${como.formato ? `<p class="muted-copy"><strong>Formato:</strong> ${esc(como.formato)}</p>` : ''}
                            ${como.seletiva_internacional ? `<p class="muted-copy"><strong>Seletivas / Projeção:</strong> ${esc(como.seletiva_internacional)}</p>` : ''}
                        </section>

                        <section id="dpanel-agenda" class="dossier-panel-inner" role="tabpanel" aria-labelledby="dtab-agenda" hidden="until-found">
                            ${eventos.length ? `
                                <div class="stack-sm">
                                    ${eventos.map(ev => `
                                        <div class="study-item">
                                            <div>
                                                <span class="badge-pill">${esc(ev.tipo || 'Marco')}</span>
                                                <p style="font-size:var(--text-foot);margin-block-start:4px;">${esc(ev.descricao || o.nome)}</p>
                                            </div>
                                            <strong class="tabular" style="font-size:var(--text-foot);white-space:nowrap;">${esc(Shell.formatRangeBr(ev) || 'A confirmar')}</strong>
                                        </div>
                                    `).join('')}
                                </div>
                                <div>
                                    <button type="button" class="btn btn--tinted btn--small" id="dossier-export-ics">
                                        <svg class="icon icon--sm" aria-hidden="true"><use href="#i-download"/></svg>
                                        <span>Baixar .ics apenas da ${esc(o.sigla)}</span>
                                    </button>
                                </div>
                            ` : '<p class="muted-copy">Cronograma detalhado aguardando publicação oficial da comissão organizadora.</p>'}
                        </section>

                        <section id="dpanel-premios" class="dossier-panel-inner" role="tabpanel" aria-labelledby="dtab-premios" hidden="until-found">
                            ${premiacoesResumo.length ? `
                                <div class="chip-row">
                                    ${premiacoesResumo.map(p => `<span class="badge-pill badge-pill--gold">${esc(p)}</span>`).join('')}
                                </div>
                            ` : ''}
                            ${premiacoesFases.length ? `
                                <div class="prize-ladder">
                                    ${premiacoesFases.map(pf => {
                                        const stepItems = pf.premios || pf.itens || [];
                                        return `
                                        <article class="prize-step">
                                            <span class="prize-step__icon" aria-hidden="true">
                                                <svg class="icon icon--sm"><use href="#i-trophy"/></svg>
                                            </span>
                                            <div>
                                                <span class="prize-step__phase">${esc(pf.etapa || pf.fase || 'Premiação')}</span>
                                                <strong class="prize-step__title">${esc(pf.titulo || 'Reconhecimento Olímpico')}</strong>
                                                ${Array.isArray(stepItems) && stepItems.length ? `
                                                    <ul class="prize-step__list">
                                                        ${stepItems.map(item => `<li>${esc(item)}</li>`).join('')}
                                                    </ul>
                                                ` : ''}
                                            </div>
                                        </article>`;
                                    }).join('')}
                                </div>
                            ` : '<p class="muted-copy">Consulte o regulamento oficial da edição para os critérios de corte e medalhas.</p>'}
                        </section>

                        <section id="dpanel-provas" class="dossier-panel-inner" role="tabpanel" aria-labelledby="dtab-provas" hidden="until-found">
                            ${materiais.length ? `
                                <div class="study-checklist">
                                    ${materiais.map(m => {
                                        const done = studied.has(`${o.id}::${m.url}`);
                                        return `
                                            <div class="study-item${done ? ' is-done' : ''}">
                                                <div>
                                                    <strong style="font-size:var(--text-foot);">${esc(m.titulo)}</strong>
                                                    ${done ? '<span class="badge-pill badge-pill--live" style="margin-inline-start:6px;">Concluído</span>' : ''}
                                                </div>
                                                <a class="btn btn--tinted btn--small" href="${esc(m.url)}" target="_blank" rel="noopener noreferrer">
                                                    Acessar
                                                    <svg class="icon icon--sm" aria-hidden="true"><use href="#i-arrow-up-right"/></svg>
                                                </a>
                                            </div>
                                        `;
                                    }).join('')}
                                </div>
                            ` : '<p class="muted-copy">Nenhum caderno cadastrado diretamente ainda.</p>'}

                            ${fontes.length ? `
                                <div class="stack-sm">
                                    <span class="matcher-group__label">Fontes e Editais Oficiais</span>
                                    ${fontes.map(f => `
                                        <a href="${esc(f.url)}" target="_blank" rel="noopener noreferrer" style="font-size:var(--text-foot);">
                                            ${esc(f.titulo)} &rarr;
                                        </a>
                                    `).join('')}
                                </div>
                            ` : ''}
                        </section>
                    </div>
                </div>

                <footer class="co-dialog__footer">
                    <button type="button" id="dossier-fav-btn" class="btn btn--tinted">
                        <svg class="icon icon--sm" aria-hidden="true"><use href="#${isSaved ? 'i-bookmark-fill' : 'i-bookmark'}"/></svg>
                        <span>${isSaved ? 'Salva na Minha Rota' : 'Salvar na Minha Rota'}</span>
                    </button>
                    <a class="btn btn--tinted" href="provas.html?q=${encodeURIComponent(o.sigla)}">Abrir Roteiro de Estudo</a>
                    ${o.site_oficial ? `
                        <a class="btn btn--prominent" href="${esc(o.site_oficial)}" target="_blank" rel="noopener noreferrer">
                            Site Oficial
                            <svg class="icon icon--sm" aria-hidden="true"><use href="#i-arrow-up-right"/></svg>
                        </a>
                    ` : ''}
                </footer>
            </div>
        `;

        Shell.bindDialogAccessibility(dialog);

        const closeBtn = dialog.querySelector('[data-close-dossier]');
        if (closeBtn) closeBtn.addEventListener('click', () => Shell.closeDialog(dialog));

        const favBtn = dialog.querySelector('#dossier-fav-btn');
        if (favBtn) {
            favBtn.addEventListener('click', () => {
                const nowSaved = Shell.toggleFavorite(o.id, o.sigla);
                favBtn.innerHTML = `
                    <svg class="icon icon--sm" aria-hidden="true"><use href="#${nowSaved ? 'i-bookmark-fill' : 'i-bookmark'}"/></svg>
                    <span>${nowSaved ? 'Salva na Minha Rota' : 'Salvar na Minha Rota'}</span>
                `;
            });
        }

        const icsBtn = dialog.querySelector('#dossier-export-ics');
        if (icsBtn) {
            icsBtn.addEventListener('click', () => {
                Shell.exportOlimpiadasIcs([o], `${o.id}-cronograma.ics`);
                if (window.CalendarioTelemetry) {
                    window.CalendarioTelemetry.trackCompetitionInteraction('download_ics', o.id, o.sigla);
                }
            });
        }

        // Dossier tab switching + beforematch Ctrl+F panel auto-reveal
        const tabs = [...dialog.querySelectorAll('.dossier-tab[role="tab"]')];
        const panels = [...dialog.querySelectorAll('[role="tabpanel"]')];

        function activateDossierTab(tabEl) {
            tabs.forEach(t => {
                const on = t === tabEl;
                t.setAttribute('aria-selected', on ? 'true' : 'false');
                t.tabIndex = on ? 0 : -1;
            });
            panels.forEach(p => {
                if (p.id === tabEl.getAttribute('aria-controls')) {
                    p.removeAttribute('hidden');
                } else {
                    p.setAttribute('hidden', 'until-found');
                }
            });
        }

        tabs.forEach((tabEl, idx) => {
            tabEl.addEventListener('click', () => activateDossierTab(tabEl));
            tabEl.addEventListener('keydown', (e) => {
                let targetIdx = -1;
                if (e.key === 'ArrowRight') targetIdx = (idx + 1) % tabs.length;
                else if (e.key === 'ArrowLeft') targetIdx = (idx - 1 + tabs.length) % tabs.length;
                else if (e.key === 'Home') targetIdx = 0;
                else if (e.key === 'End') targetIdx = tabs.length - 1;
                if (targetIdx !== -1) {
                    e.preventDefault();
                    tabs[targetIdx].focus();
                    activateDossierTab(tabs[targetIdx]);
                }
            });
        });

        panels.forEach(panel => {
            panel.addEventListener('beforematch', () => {
                const ownerTab = tabs.find(t => t.getAttribute('aria-controls') === panel.id);
                if (ownerTab) activateDossierTab(ownerTab);
            });
        });

        Shell.openDialog(dialog);
        Shell.initScrollFadeObservers();
    }

    // ─── Event Delegation, Pointer Spotlight & Cross-Store Reactivity ───────
    function initCatalogInteractions() {
        const handleCatalogClick = (e) => {
            const bookmarkBtn = e.target.closest('[data-bookmark-id]');
            if (bookmarkBtn) {
                e.stopPropagation();
                Shell.toggleFavorite(bookmarkBtn.dataset.bookmarkId, bookmarkBtn.dataset.sigla);
                return;
            }
            const openTrigger = e.target.closest('[data-open-dossier]');
            if (openTrigger) {
                openDossierModal(openTrigger.dataset.openDossier);
            }
        };

        const listEl = document.getElementById('lista-olimpiadas');
        const spotlightEl = document.getElementById('featured-spotlights');
        if (listEl) listEl.addEventListener('click', handleCatalogClick);
        if (spotlightEl) spotlightEl.addEventListener('click', handleCatalogClick);

        if (listEl && window.matchMedia('(hover: hover) and (pointer: fine)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            let rafId = 0;
            listEl.addEventListener('pointermove', (e) => {
                const card = e.target.closest('.olympic-card');
                if (!card || rafId) return;
                rafId = requestAnimationFrame(() => {
                    const rect = card.getBoundingClientRect();
                    card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
                    card.style.setProperty('--my', `${e.clientY - rect.top}px`);
                    rafId = 0;
                });
            }, { passive: true });
        }

        window.addEventListener('co:favorites-changed', renderCatalog);

        // Deep-link ?open=<id> from Minha Rota or other pages
        try {
            const params = new URLSearchParams(window.location.search);
            const openId = params.get('open');
            if (openId) openDossierModal(openId);
        } catch (_) {}
    }

    function bootHome() {
        if (!Shell) return;
        initCuriosityNote();
        initFitMatcher();
        initSeasonRadar();
        initSubjectTablist();
        initCommandBar();
        initCatalogInteractions();
        renderCatalog();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootHome);
    } else {
        bootHome();
    }
})();
