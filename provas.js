/* ═══════════════════════════════════════════════════════════════════════════
   Calendário Olímpico — Provas Anteriores e Guias Gratuitos
   Vanilla JS · Zero Dependencies · Strict XSS Hygiene · GNU AGPLv3
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
    'use strict';

    const state = {
        query: '',
        nivel: '',
        area: '',
        onlyRota: false,
        selectedSigla: null,
        activeTab: 'tab-provas'
    };

    const STUDY_TRACKS = [
        {
            badge: 'Matemática · Iniciante',
            badgeTone: 'cobalt',
            title: 'Trilha OBMEP e OBM (do zero à 2ª Fase)',
            desc: 'Roteiro feito por medalhistas explicando aritmética, geometria e combinatória sem decorar fórmulas, com banco de questões e artigos da Revista Eureka!.',
            links: [
                { titulo: 'Guia de Estudos OBMEP (NOIC)', url: 'https://noic.com.br/olimpiadas/matematica/guia-obmep/' },
                { titulo: 'Banco de Questões OBMEP', url: 'https://www.obmep.org.br/banco.htm' },
                { titulo: 'Revista Eureka! (OBM / SBM)', url: 'https://www.obm.org.br/revista-eureka/' },
                { titulo: 'Apostilas e Aulas do POTI', url: 'https://poti.impa.br/index.php/site/material' }
            ]
        },
        {
            badge: 'Programação · Lógica',
            badgeTone: 'emerald',
            title: 'Trilha OBI e Maratonas (Lógica e Algoritmos)',
            desc: 'Comece pela modalidade Iniciação (sem precisar saber programar) e avance para C++, Python e estruturas de dados clássicas.',
            links: [
                { titulo: 'Portal Oficial da OBI (IC-Unicamp)', url: 'https://olimpiada.ic.unicamp.br/' },
                { titulo: 'OBI Pratique (Problemas Anteriores)', url: 'https://olimpiada.ic.unicamp.br/pratique/' },
                { titulo: 'Guia de Informática (NOIC)', url: 'https://noic.com.br/olimpiadas/informatica/' },
                { titulo: 'Guia de IA (NOIC)', url: 'https://noic.com.br/olimpiadas/inteligencia-artificial/' },
                { titulo: 'Guia de Robótica (NOIC)', url: 'https://noic.com.br/olimpiadas/robotica/' },
                { titulo: 'CSES Problem Set (Algoritmos)', url: 'https://cses.fi/problemset/' }
            ]
        },
        {
            badge: 'Física · Química · Ciências',
            badgeTone: 'amber',
            title: 'Trilha de Ciências da Natureza (OBF, OBQ, ONC e OBC)',
            desc: 'Dicas de como responder questões discursivas, organizar unidades de medida e treinar com provas anteriores oficiais.',
            links: [
                { titulo: 'Edições e Provas Anteriores OBF (SBF)', url: 'https://www1.fisica.org.br/olimpiada/' },
                { titulo: 'Guia de Ciências (NOIC)', url: 'https://noic.com.br/olimpiadas/ciencias/' },
                { titulo: 'Guia de Física (NOIC)', url: 'https://noic.com.br/olimpiadas/fisica/' },
                { titulo: 'Guia de Química (NOIC)', url: 'https://noic.com.br/olimpiadas/quimica/' }
            ]
        },
        {
            badge: 'Astronomia · Linguística · Humanas',
            badgeTone: 'cobalt',
            title: 'Trilha Exploradora e Humanas (OBA, OBL, OBECON e ONFIL)',
            desc: 'Ótima porta de entrada para quem está no Fundamental ou gosta de economia, filosofia, linguística e astronomia.',
            links: [
                { titulo: 'Guia de Astronomia (NOIC)', url: 'https://noic.com.br/olimpiadas/astronomia/' },
                { titulo: 'Guia de Linguística (NOIC)', url: 'https://noic.com.br/olimpiadas/linguistica/' },
                { titulo: 'Guia de Economia (NOIC)', url: 'https://noic.com.br/olimpiadas/economia/' },
                { titulo: 'Guia de Filosofia (NOIC)', url: 'https://noic.com.br/olimpiadas/filosofia/' }
            ]
        },
        {
            badge: 'Biologia · Saúde · Biotecnologia',
            badgeTone: 'emerald',
            title: 'Trilha de Biologia, Biotecnologia e Neurociências (OBB, OBBiotec e OBN)',
            desc: 'Materiais oficiais e roteiros para quem gosta de genética, imunologia, biotecnologia, ecologia e neurociências.',
            links: [
                { titulo: 'Guia de Biologia (NOIC)', url: 'https://noic.com.br/olimpiadas/biologia/' },
                { titulo: 'Guia de Neurociências (NOIC)', url: 'https://noic.com.br/olimpiadas/neurociencia/' },
                { titulo: 'Portal OBB (Instituto Butantan)', url: 'https://olimpiadasdebiologia.butantan.gov.br/' },
                { titulo: 'Portal Oficial OBBiotec (UFVJM)', url: 'https://www.obbiotec.com.br/' }
            ]
        },
        {
            badge: 'Feiras Científicas · Pesquisa',
            badgeTone: 'amber',
            title: 'Trilha de Feiras Científicas e Pesquisa na Escola',
            desc: 'Aprenda metodologia científica do zero para inscrever projetos em FEBRACE, MOSTRATEC, FEBIC, FEMIC e FIciências.',
            links: [
                { titulo: 'APICE — Curso Gratuito de Metodologia (USP)', url: 'https://apice.febrace.org.br/' },
                { titulo: 'Portal Oficial da FEBRACE (Poli-USP)', url: 'https://febrace.org.br/' },
                { titulo: 'Portal Oficial da FIciências', url: 'https://ficiencias.org/' }
            ]
        }
    ];

    const SITES_SIMULADOS = [
        {
            sigla: 'Neps Academy',
            tag: 'Programação',
            tone: 'emerald',
            desc: 'Plataforma brasileira com aulas curtas, exercícios de lógica e correção na hora dos exercícios de programação para treinar para a OBI.',
            url: 'https://neps.academy/',
            cta: 'Abrir Neps Academy'
        },
        {
            sigla: 'POTI',
            tag: 'Matemática',
            tone: 'cobalt',
            desc: 'Polos Olímpicos de Treinamento Intensivo do IMPA com aulas semanais e apostilas gratuitas para OBMEP e OBM.',
            url: 'https://poti.impa.br/',
            cta: 'Abrir POTI'
        },
        {
            sigla: 'Portal da OBMEP',
            tag: 'Matemática',
            tone: 'cobalt',
            desc: 'Videoaulas curtas, cadernos de exercícios e banco de provas anteriores com soluções comentadas em vídeo.',
            url: 'https://portaldaobmep.impa.br/',
            cta: 'Abrir Portal da OBMEP'
        },
        {
            sigla: 'NOIC',
            tag: 'Multidisciplinar',
            tone: 'amber',
            desc: 'Núcleo Olímpico feito por ex-medalhistas com guias gratuitos para mais de 15 olimpíadas científicas brasileiras.',
            url: 'https://noic.com.br/',
            cta: 'Abrir NOIC'
        },
        {
            sigla: 'Khan Academy Brasil',
            tag: 'Base Escolar',
            tone: 'emerald',
            desc: 'Exercícios interativos gratuitos de Matemática, Ciências e Computação para reforçar a base antes dos simulados.',
            url: 'https://pt.khanacademy.org/',
            cta: 'Abrir Khan Academy'
        },
        {
            sigla: 'OBA Simulados',
            tag: 'Astronomia',
            tone: 'cobalt',
            desc: 'Portal oficial da Olimpíada Brasileira de Astronomia e Astronáutica com informações, edições e simulados.',
            url: 'https://www.oba.org.br/',
            cta: 'Abrir site da OBA'
        },
        {
            sigla: 'OBI Pratique',
            tag: 'Programação',
            tone: 'emerald',
            desc: 'Ambiente oficial do IC-Unicamp para resolver e testar soluções de provas anteriores da OBI diretamente no navegador.',
            url: 'https://olimpiada.ic.unicamp.br/pratique/',
            cta: 'Abrir OBI Pratique'
        },
        {
            sigla: 'Banco de Questões OBMEP',
            tag: 'Matemática',
            tone: 'cobalt',
            desc: 'Acervo oficial do IMPA com centenas de problemas divididos por nível escolar e soluções detalhadas.',
            url: 'https://www.obmep.org.br/banco.htm',
            cta: 'Abrir Banco OBMEP'
        },
        {
            sigla: 'Clubes de Matemática OBMEP',
            tag: 'Matemática',
            tone: 'cobalt',
            desc: 'Salas de estudo, desafios em grupo e atividades lúdicas mantidas pela OBMEP para estudantes e professores.',
            url: 'https://clubes.obmep.org.br/',
            cta: 'Abrir Clubes OBMEP'
        },
        {
            sigla: 'Revista Eureka! (OBM)',
            tag: 'Matemática',
            tone: 'amber',
            desc: 'Publicação oficial da OBM e da SBM com artigos teóricos, problemas propostos e resoluções de nível olímpico.',
            url: 'https://www.obm.org.br/revista-eureka/',
            cta: 'Abrir Revista Eureka!'
        },
        {
            sigla: 'APICE · FEBRACE (USP)',
            tag: 'Metodologia Científica',
            tone: 'amber',
            desc: 'Cursos online gratuitos da Poli-USP com certificado para planejar, executar e apresentar projetos em feiras científicas.',
            url: 'https://apice.febrace.org.br/',
            cta: 'Abrir APICE'
        },
        {
            sigla: 'CSES Problem Set',
            tag: 'Algoritmos',
            tone: 'emerald',
            desc: 'Lista clássica internacional de problemas de algoritmos e estruturas de dados para quem treina para OBI, MFP e Maratona SBC.',
            url: 'https://cses.fi/problemset/',
            cta: 'Abrir CSES'
        },
        {
            sigla: 'OBOs do NOIC',
            tag: 'Simulados',
            tone: 'cobalt',
            desc: 'Cerca de 15 Olimpíadas Brasileiras Online gratuitas e individuais para treinar em ritmo de prova em várias áreas do conhecimento.',
            url: 'https://noic.com.br/obo/',
            cta: 'Abrir OBOs (NOIC)'
        },
        {
            sigla: 'Problemas da Semana (NOIC)',
            tag: 'Multidisciplinar',
            tone: 'amber',
            desc: 'Desafios semanais gratuitos e comentados por ex-medalhistas em Matemática, Física, Química, Biologia, Informática, Astronomia e mais.',
            url: 'https://noic.com.br/problemas-da-semana/',
            cta: 'Abrir Problemas da Semana'
        }
    ];

    function buildStudyItems(item) {
        const sigla = String(item.sigla || item.id || 'OLY').toUpperCase();
        const items = [];
        const seen = new Set();

        const materiais = Array.isArray(item.materiais_estudo) ? item.materiais_estudo : [];
        materiais.forEach((mat, idx) => {
            const url = Shell.safeUrl(mat.url);
            if (url === '#' || seen.has(url)) return;
            seen.add(url);
            items.push({
                key: `${sigla}:mat:${idx}`,
                title: mat.titulo || `Material ${idx + 1}`,
                url
            });
        });

        const site = Shell.safeUrl(item.site_oficial);
        if (site !== '#' && !seen.has(site)) {
            items.unshift({
                key: `${sigla}:site`,
                title: `Site oficial (${sigla})`,
                url: site
            });
        }

        return items;
    }

    function getItemProgress(item, progressMap) {
        const studyItems = buildStudyItems(item);
        const total = studyItems.length;
        const done = studyItems.filter((it) => Boolean(progressMap[it.key])).length;
        const pct = total > 0 ? Math.round((done / total) * 100) : 0;
        return { studyItems, done, total, pct };
    }

    function getAllStudyData() {
        return Shell.getData().filter((item) => buildStudyItems(item).length > 0);
    }

    function matchesNivel(item, nivelFilter) {
        if (!nivelFilter) return true;
        const normTarget = Shell.normalize(nivelFilter);
        const niveis = (item.nivel_escolar || []).map((n) => Shell.normalize(n));
        if (normTarget === 'livre') {
            return niveis.some((n) => n.includes('livre') || n.includes('todos') || n.includes('superior') || n.includes('graduacao'));
        }
        return niveis.some((n) => n === normTarget || n.includes(normTarget));
    }

    function getFilteredItems() {
        const rotaSet = new Set(Shell.getRota().map((s) => s.toUpperCase()));
        const q = Shell.normalize(state.query);
        const area = Shell.normalize(state.area);

        return getAllStudyData().filter((item) => {
            if (state.onlyRota && !rotaSet.has(String(item.sigla || '').toUpperCase())) {
                return false;
            }
            if (!matchesNivel(item, state.nivel)) {
                return false;
            }
            if (area) {
                const mats = (item.materias || []).map((m) => Shell.normalize(m));
                if (!mats.some((m) => m === area || m.includes(area))) return false;
            }
            if (q) {
                const hay = Shell.normalize([
                    item.sigla,
                    item.nome,
                    (item.materias || []).join(' '),
                    (item.nivel_escolar || []).join(' '),
                    (item.materiais_estudo || []).map((m) => m.titulo).join(' ')
                ].join(' '));
                if (!hay.includes(q)) return false;
            }
            return true;
        });
    }

    function populateAreas() {
        const select = document.getElementById('provas-area');
        if (!select) return;
        const areas = new Set();
        getAllStudyData().forEach((item) => {
            (item.materias || []).forEach((m) => {
                if (m && String(m).trim()) areas.add(String(m).trim());
            });
        });
        const sorted = Array.from(areas).sort((a, b) => a.localeCompare(b, 'pt-BR'));
        sorted.forEach((area) => {
            const opt = document.createElement('option');
            opt.value = area;
            opt.textContent = area;
            select.appendChild(opt);
        });
    }

    function updateStats() {
        const allItems = getAllStudyData();
        const progress = Shell.getProgress();
        let totalLinks = 0;
        let doneLinks = 0;

        allItems.forEach((item) => {
            const info = getItemProgress(item, progress);
            totalLinks += info.total;
            doneLinks += info.done;
        });

        const elProvas = document.getElementById('stat-provas-total');
        const elMateriais = document.getElementById('stat-materiais-total');
        const elDone = document.getElementById('stat-concluidos-total');
        if (elProvas) elProvas.textContent = String(allItems.length);
        if (elMateriais) elMateriais.textContent = String(totalLinks);
        if (elDone) elDone.textContent = String(doneLinks);

        const rotaCount = Shell.getRota().length;
        const rotaLabel = document.getElementById('provas-rota-label');
        if (rotaLabel) rotaLabel.textContent = `Só Minha Rota (${rotaCount})`;
    }

    function renderList(filtered) {
        const listEl = document.getElementById('provas-list');
        const splitEl = document.getElementById('study-split');
        const emptyEl = document.getElementById('provas-empty');
        const countEl = document.getElementById('provas-count');
        if (!listEl || !splitEl || !emptyEl || !countEl) return;

        countEl.textContent = filtered.length === 1
            ? '1 olimpíada encontrada'
            : `${filtered.length} olimpíadas encontradas`;

        if (!filtered.length) {
            splitEl.hidden = true;
            emptyEl.hidden = false;
            return;
        }

        splitEl.hidden = false;
        emptyEl.hidden = true;

        const stillExists = filtered.some((it) => String(it.sigla).toUpperCase() === String(state.selectedSigla || '').toUpperCase());
        if (!stillExists) {
            state.selectedSigla = String(filtered[0].sigla).toUpperCase();
        }

        const progress = Shell.getProgress();
        const rotaSet = new Set(Shell.getRota().map((s) => s.toUpperCase()));

        listEl.innerHTML = filtered.map((item) => {
            const sigla = String(item.sigla || '').toUpperCase();
            const isSelected = sigla === state.selectedSigla;
            const saved = rotaSet.has(sigla);
            const prog = getItemProgress(item, progress);
            const materias = (item.materias || []).slice(0, 2);

            return `
                <div role="listitem">
                    <button type="button"
                        class="card card--interactive study-card ${isSelected ? 'card--selected' : ''}"
                        data-select-sigla="${Shell.escapeHtml(sigla)}"
                        aria-pressed="${isSelected ? 'true' : 'false'}">
                        <div class="study-card__top">
                            <div style="min-width:0;">
                                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                                    <span class="study-card__sigla">${Shell.escapeHtml(item.sigla)}</span>
                                    ${saved ? '<span class="badge badge--cobalt">Na Minha Rota</span>' : ''}
                                </div>
                                <p class="study-card__name">${Shell.escapeHtml(item.nome)}</p>
                            </div>
                            <span class="badge badge--neutral tabular-nums">${prog.pct}%</span>
                        </div>
                        <div style="display:flex;flex-wrap:wrap;gap:6px;">
                            ${materias.map((m) => `<span class="badge badge--emerald">${Shell.escapeHtml(m)}</span>`).join('')}
                            <span class="badge badge--neutral">${prog.total} ${prog.total === 1 ? 'material' : 'materiais'}</span>
                        </div>
                        <div class="study-card__progress">
                            <div class="study-card__progress-meta">
                                <span>Seu progresso</span>
                                <span class="tabular-nums">${prog.done}/${prog.total}</span>
                            </div>
                            <div class="progressbar" role="progressbar" aria-label="Progresso em ${Shell.escapeHtml(item.sigla)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${prog.pct}">
                                <div class="progressbar__fill" style="width:${prog.pct}%;"></div>
                            </div>
                        </div>
                    </button>
                </div>
            `;
        }).join('');

        listEl.querySelectorAll('[data-select-sigla]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const sigla = btn.dataset.selectSigla;
                state.selectedSigla = sigla;
                renderList(filtered);
                renderStudyPanel(filtered);
                const nextSelected = Array.from(listEl.querySelectorAll('[data-select-sigla]'))
                    .find((el) => el.dataset.selectSigla === sigla);
                if (window.innerWidth <= 960) {
                    document.getElementById('study-panel')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                } else {
                    nextSelected?.focus();
                }
            });
        });
    }

    function renderStudyPanel(filtered) {
        const panelEl = document.getElementById('study-panel');
        if (!panelEl) return;

        const item = filtered.find((it) => String(it.sigla).toUpperCase() === String(state.selectedSigla || '').toUpperCase());
        if (!item) {
            panelEl.innerHTML = `
                <div class="empty-state" style="border-style:solid;padding:var(--space-6) var(--space-4);">
                    <p class="empty-state__title">Escolha uma olimpíada</p>
                    <p class="empty-state__desc">Toque em uma olimpíada ao lado para abrir provas, marcar o que já fez e enviar seu roteiro pelo WhatsApp.</p>
                </div>
            `;
            return;
        }

        const sigla = String(item.sigla || '').toUpperCase();
        const saved = Shell.isSaved(sigla);
        const progress = Shell.getProgress();
        const prog = getItemProgress(item, progress);
        const niveis = (item.nivel_escolar || []).join(' · ') || 'Consulte o edital';

        const checklistHtml = prog.studyItems.map((studyItem) => {
            const checked = Boolean(progress[studyItem.key]);
            const inputId = `chk-${studyItem.key.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
            return `
                <li class="checklist-item ${checked ? 'checklist-item--done' : ''}">
                    <label class="checklist-item__label" for="${Shell.escapeHtml(inputId)}">
                        <input type="checkbox"
                            id="${Shell.escapeHtml(inputId)}"
                            class="checklist-item__check"
                            data-study-key="${Shell.escapeHtml(studyItem.key)}"
                            ${checked ? 'checked' : ''}>
                        <span class="checklist-item__text">${Shell.escapeHtml(studyItem.title)}</span>
                    </label>
                    <a href="${Shell.escapeHtml(studyItem.url)}"
                        class="checklist-item__open"
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Abrir ${Shell.escapeHtml(studyItem.title)} em nova aba"
                        title="Abrir link oficial">
                        ${Shell.icon('external', 'icon--sm')}
                    </a>
                </li>
            `;
        }).join('');

        panelEl.innerHTML = `
            <div class="action-panel__head">
                <div style="min-width:0;">
                    <h2 style="font-size:var(--text-xl);">${Shell.escapeHtml(item.sigla)}</h2>
                    <p class="muted" style="font-size:var(--text-sm);margin-top:2px;">${Shell.escapeHtml(item.nome)}</p>
                </div>
                <button type="button" class="btn btn--secondary btn--sm" data-panel-save="${Shell.escapeHtml(sigla)}" aria-pressed="${saved ? 'true' : 'false'}">
                    ${Shell.icon(saved ? 'bookmark-filled' : 'bookmark', 'icon--sm')}
                    <span>${saved ? 'Salva' : 'Salvar'}</span>
                </button>
            </div>

            <div class="info-grid">
                <div class="info-cell">
                    <div class="info-cell__label">Níveis aceitos</div>
                    <div class="info-cell__value">${Shell.escapeHtml(niveis)}</div>
                </div>
                <div class="info-cell">
                    <div class="info-cell__label">Seu progresso</div>
                    <div class="info-cell__value tabular-nums">${prog.done} de ${prog.total} concluídos (${prog.pct}%)</div>
                </div>
            </div>

            <div class="progressbar" role="progressbar" aria-label="Progresso total em ${Shell.escapeHtml(item.sigla)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${prog.pct}">
                <div class="progressbar__fill" style="width:${prog.pct}%;"></div>
            </div>

            <div>
                <h3 style="font-size:var(--text-sm);margin-bottom:var(--space-2);">Lista de provas e materiais</h3>
                <p class="muted" style="font-size:var(--text-xs);margin-bottom:var(--space-3);">
                    Marque a caixinha ao terminar cada material ou toque no ícone ao lado para abrir o site oficial.
                </p>
                <ul class="checklist-list">
                    ${checklistHtml}
                </ul>
            </div>

            <div class="action-panel__actions">
                <button type="button" class="btn btn--whatsapp btn--block" data-panel-whatsapp="${Shell.escapeHtml(sigla)}">
                    ${Shell.icon('whatsapp', 'icon--sm')}
                    <span>Enviar no WhatsApp</span>
                </button>
                <button type="button" class="btn btn--ghost btn--sm btn--block" data-panel-dossier="${Shell.escapeHtml(sigla)}">
                    ${Shell.icon('info', 'icon--sm')}
                    <span>Ver ficha completa</span>
                </button>
            </div>
        `;

        panelEl.querySelectorAll('[data-study-key]').forEach((input) => {
            input.addEventListener('change', () => {
                Shell.toggleStudyItem(input.dataset.studyKey);
            });
        });

        panelEl.querySelector('[data-panel-save]')?.addEventListener('click', () => {
            Shell.toggleRota(sigla);
        });

        panelEl.querySelector('[data-panel-whatsapp]')?.addEventListener('click', () => {
            Shell.openWhatsAppModal([sigla]);
        });

        panelEl.querySelector('[data-panel-dossier]')?.addEventListener('click', () => {
            Shell.openDossier(sigla);
        });
    }

    function renderTracks() {
        const grid = document.getElementById('guias-grid');
        if (!grid) return;

        grid.innerHTML = STUDY_TRACKS.map((track) => `
            <article class="card track-card">
                <div>
                    <span class="badge badge--${Shell.escapeHtml(track.badgeTone)}">${Shell.escapeHtml(track.badge)}</span>
                </div>
                <h2 style="font-size:var(--text-lg);">${Shell.escapeHtml(track.title)}</h2>
                <p class="muted" style="font-size:var(--text-sm);line-height:1.55;">${Shell.escapeHtml(track.desc)}</p>
                <div style="display:flex;flex-direction:column;gap:var(--space-2);margin-top:auto;">
                    ${track.links.map((lk) => `
                        <a class="link-row" href="${Shell.escapeHtml(Shell.safeUrl(lk.url))}" target="_blank" rel="noopener noreferrer">
                            <span>${Shell.escapeHtml(lk.titulo)}<span class="sr-only"> (abre em nova aba)</span></span>
                            ${Shell.icon('external', 'icon--sm')}
                        </a>
                    `).join('')}
                </div>
            </article>
        `).join('');
    }

    function renderSites() {
        const grid = document.getElementById('sites-grid');
        if (!grid) return;

        grid.innerHTML = SITES_SIMULADOS.map((site) => `
            <article class="card track-card">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                    <h2 style="font-size:var(--text-lg);">${Shell.escapeHtml(site.sigla)}</h2>
                    <span class="badge badge--${Shell.escapeHtml(site.tone)}">${Shell.escapeHtml(site.tag)}</span>
                </div>
                <p class="muted" style="font-size:var(--text-sm);line-height:1.55;">${Shell.escapeHtml(site.desc)}</p>
                <div class="track-card__footer">
                    <a class="btn btn--secondary btn--block" href="${Shell.escapeHtml(Shell.safeUrl(site.url))}" target="_blank" rel="noopener noreferrer">
                        <span>${Shell.escapeHtml(site.cta)}<span class="sr-only"> (abre em nova aba)</span></span>
                        ${Shell.icon('external', 'icon--sm')}
                    </a>
                </div>
            </article>
        `).join('');
    }

    function captureStudyFocus() {
        const active = document.activeElement;
        if (!active) return null;
        if (active.dataset && active.dataset.studyKey) {
            return { attr: 'data-study-key', value: active.dataset.studyKey };
        }
        if (active.dataset && active.dataset.panelSave) {
            return { attr: 'data-panel-save', value: active.dataset.panelSave };
        }
        if (active.dataset && active.dataset.selectSigla) {
            return { attr: 'data-select-sigla', value: active.dataset.selectSigla };
        }
        return null;
    }

    function restoreStudyFocus(snapshot) {
        if (!snapshot) return;
        const match = Array.from(document.querySelectorAll(`[${snapshot.attr}]`))
            .find((el) => el.getAttribute(snapshot.attr) === snapshot.value);
        match?.focus();
    }

    function renderAll() {
        const focusSnapshot = captureStudyFocus();
        updateStats();
        const filtered = getFilteredItems();
        renderList(filtered);
        renderStudyPanel(filtered);
        restoreStudyFocus(focusSnapshot);
    }

    function resetFilters() {
        state.query = '';
        state.nivel = '';
        state.area = '';
        state.onlyRota = false;

        const searchEl = document.getElementById('provas-search');
        const nivelEl = document.getElementById('provas-nivel');
        const areaEl = document.getElementById('provas-area');
        const rotaBtn = document.getElementById('provas-rota-toggle');
        if (searchEl) searchEl.value = '';
        if (nivelEl) nivelEl.value = '';
        if (areaEl) areaEl.value = '';
        if (rotaBtn) rotaBtn.setAttribute('aria-pressed', 'false');

        renderAll();
    }

    function setupTabs() {
        const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
        const activateTab = (tab, moveFocus) => {
            tabs.forEach((t) => {
                const isActive = t === tab;
                t.setAttribute('aria-selected', isActive ? 'true' : 'false');
                t.setAttribute('tabindex', isActive ? '0' : '-1');
                const panel = document.getElementById(t.getAttribute('aria-controls'));
                if (panel) panel.hidden = !isActive;
            });
            state.activeTab = tab.id;
            if (moveFocus) tab.focus();
        };

        tabs.forEach((tab, idx) => {
            tab.addEventListener('click', () => activateTab(tab, false));
            tab.addEventListener('keydown', (e) => {
                let nextIdx = -1;
                if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
                if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
                if (e.key === 'Home') nextIdx = 0;
                if (e.key === 'End') nextIdx = tabs.length - 1;
                if (nextIdx >= 0) {
                    e.preventDefault();
                    activateTab(tabs[nextIdx], true);
                }
            });
        });
    }

    function init() {
        if (!window.Shell) return;

        populateAreas();
        renderTracks();
        renderSites();
        setupTabs();

        const params = new URLSearchParams(window.location.search);
        const initialQ = params.get('q') || '';
        const searchEl = document.getElementById('provas-search');
        if (initialQ) {
            state.query = initialQ;
            if (searchEl) searchEl.value = initialQ;
            const exact = getAllStudyData().find((it) => Shell.normalize(it.sigla) === Shell.normalize(initialQ));
            if (exact) state.selectedSigla = String(exact.sigla).toUpperCase();
        }

        searchEl?.addEventListener('input', (e) => {
            state.query = e.target.value;
            renderAll();
        });

        document.getElementById('provas-nivel')?.addEventListener('change', (e) => {
            state.nivel = e.target.value;
            renderAll();
        });

        document.getElementById('provas-area')?.addEventListener('change', (e) => {
            state.area = e.target.value;
            renderAll();
        });

        const rotaBtn = document.getElementById('provas-rota-toggle');
        rotaBtn?.addEventListener('click', () => {
            state.onlyRota = !state.onlyRota;
            rotaBtn.setAttribute('aria-pressed', state.onlyRota ? 'true' : 'false');
            renderAll();
        });

        document.getElementById('provas-clear-btn')?.addEventListener('click', resetFilters);
        document.getElementById('provas-empty-reset')?.addEventListener('click', resetFilters);

        document.addEventListener('co:rota-change', renderAll);
        document.addEventListener('co:progress-change', renderAll);

        renderAll();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
