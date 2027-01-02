/* ═══════════════════════════════════════════════════════════════════════════
   Calendário Olímpico — Bolsas, Vagas e Programas Científicos
   Vanilla JS · Zero Dependencies · Strict XSS Hygiene · GNU AGPLv3
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
    'use strict';

    const state = {
        grade: 'todos',
        school: 'publica'
    };

    const GROUPS = [
        {
            key: 'bolsas',
            title: 'Bolsas em dinheiro',
            desc: 'Programas com bolsa mensal, apoio financeiro para estudar ou mentoria.'
        },
        {
            key: 'vagas',
            title: 'Vagas em universidades públicas',
            desc: 'Caminhos para usar suas medalhas em faculdades gratuitas sem depender só do vestibular tradicional.'
        },
        {
            key: 'cursos',
            title: 'Cursos e preparação gratuita',
            desc: 'Aulas, apostilas, semanas de imersão e guias feitos por professores e ex-medalhistas.'
        },
        {
            key: 'feiras',
            title: 'Feiras e seletivas',
            desc: 'Feiras nacionais de projetos e torneios que abrem mais espaço para diferentes perfis na ciência.'
        }
    ];

    const RELATED_SEARCH = {
        'pic-jr-obmep': 'OBMEP',
        'pibic-em-cnpq': 'ONC',
        'picme-impa': 'OBMEP',
        'impa-tech': 'OBMEP',
        'vagas-olimpicas-universidades': 'OBMEP',
        'vagas-olimpicas-federais': 'OBMEP',
        'inteli-bolsas': 'OBI',
        'ilum-cnpem': 'OBF',
        'poti-impa': 'OBMEP',
        'hotel-de-hilbert-semanas': 'OBI',
        'portal-matematica-clubes': 'OBMEP',
        'noic-olimpiadas': 'OBMEP',
        'apice-febrace': 'FEBRACE',
        'fundacao-behring': 'OBI',
        'instituto-ismart': 'OBMEP',
        'instituto-ponte': 'OBMEP',
        'lideres-estudar': 'OBMEP',
        'fgv-cdmc': 'OBMEP',
        'educationusa-oportunidades': 'OBMEP',
        'projeto-gauss': 'OBF',
        'instituto-semear': 'OBMEP',
        'bolsa-idor-obmep': 'OBMEP',
        'programa-bloomer': 'OBMEP',
        'instituto-sol': 'OBMEP',
        'instituto-ling': 'OBMEP',
        'lala-leadership': 'OBMEP',
        'obos-noic': 'OBO (NOIC)',
        'febrace-mostratec': 'OBR',
        'tm2-cf-obi-meninas': 'OBI',
        'premio-jovem-cientista': 'FEBRACE'
    };

    function matchesGrade(program, grade) {
        if (grade === 'todos') return true;
        const id = String(program.id || '');
        const text = Shell.normalize(`${program.publico || ''} ${program.o_que_faz || ''}`);

        if (grade === 'fund1') {
            return ['noic-olimpiadas'].includes(id) || text.includes('qualquer serie') || text.includes('fundamental i');
        }
        if (grade === 'fund2') {
            return [
                'pic-jr-obmep', 'poti-impa', 'portal-matematica-clubes', 'noic-olimpiadas',
                'obos-noic', 'apice-febrace', 'instituto-ismart', 'instituto-ponte',
                'instituto-sol', 'programa-bloomer', 'lala-leadership',
                'febrace-mostratec', 'tm2-cf-obi-meninas', 'hotel-de-hilbert-semanas', 'fundacao-behring'
            ].includes(id);
        }
        if (grade === 'medio') {
            return !['picme-impa', 'instituto-semear', 'bolsa-idor-obmep'].includes(id);
        }
        if (grade === 'superior') {
            return [
                'picme-impa', 'lideres-estudar', 'fundacao-behring', 'noic-olimpiadas',
                'obos-noic', 'educationusa-oportunidades', 'instituto-semear', 'bolsa-idor-obmep',
                'instituto-ling', 'lala-leadership', 'premio-jovem-cientista', 'apice-febrace'
            ].includes(id);
        }
        return true;
    }

    function renderCard(program) {
        const isPublicOnly = program.escola_publica_apenas === true;
        const isRestrictedForSchool = state.school === 'particular' && isPublicOnly;
        const mainUrl = Shell.safeUrl(program.site_oficial || (program.links && program.links[0] && program.links[0].url) || '#');
        const relatedQuery = RELATED_SEARCH[program.id] || '';
        const relatedHref = relatedQuery ? `index.html?q=${encodeURIComponent(relatedQuery)}` : 'index.html';

        const steps = Array.isArray(program.como_entrar)
            ? program.como_entrar
            : (program.como_entrar ? [String(program.como_entrar)] : []);

        const stepsHtml = steps.length
            ? `<ul class="prog-card__steps">${steps.map((s) => `<li>${Shell.escapeHtml(s)}</li>`).join('')}</ul>`
            : '';

        const extraBadges = [];
        if (isPublicOnly) {
            extraBadges.push('<span class="badge badge--amber">Apenas escola pública</span>');
        }
        if (Shell.normalize(program.custo).includes('gratuito')) {
            extraBadges.push('<span class="badge badge--emerald">Gratuito</span>');
        }

        const noteHtml = (isRestrictedForSchool && program.nota_elegibilidade)
            ? `<div class="alert-box alert-box--amber" style="padding:var(--space-3);font-size:var(--text-xs);">${Shell.icon('alert', 'icon--sm')}<span>${Shell.escapeHtml(program.nota_elegibilidade)}</span></div>`
            : '';

        return `
            <article class="card prog-card ${isRestrictedForSchool ? 'prog-card--muted' : ''}" data-program-id="${Shell.escapeHtml(program.id || '')}">
                <div class="prog-card__badges">
                    <span class="badge badge--cobalt">${Shell.escapeHtml(program.sigla || 'Programa')}</span>
                    ${extraBadges.join('')}
                </div>

                <div>
                    <h3 style="font-size:var(--text-lg);">${Shell.escapeHtml(program.nome || program.sigla)}</h3>
                    <p class="muted" style="font-size:var(--text-xs);margin-top:4px;font-weight:600;">${Shell.escapeHtml(program.instituicao || '')}</p>
                </div>

                <div class="prog-card__benefit">${Shell.escapeHtml(program.beneficio_destaque || '')}</div>

                <p class="muted" style="font-size:var(--text-sm);line-height:1.5;">${Shell.escapeHtml(program.o_que_faz || '')}</p>

                ${noteHtml}

                ${stepsHtml ? `
                    <div>
                        <div style="font-family:var(--font-display);font-size:var(--text-xs);font-weight:700;color:var(--text);margin-bottom:6px;text-transform:uppercase;letter-spacing:0.04em;">Como participar</div>
                        ${stepsHtml}
                    </div>
                ` : ''}

                <div class="prog-card__actions">
                    <a class="btn btn--primary" href="${Shell.escapeHtml(mainUrl)}" target="_blank" rel="noopener noreferrer">
                        <span>Site oficial<span class="sr-only"> (abre em nova aba)</span></span>
                        ${Shell.icon('external', 'icon--sm')}
                    </a>
                    <a class="btn btn--secondary" href="${Shell.escapeHtml(relatedHref)}">
                        <span>Ver provas relacionadas</span>
                    </a>
                </div>
            </article>
        `;
    }

    function render() {
        const container = document.getElementById('programas-groups');
        const warning = document.getElementById('particular-warning');
        const countBadge = document.getElementById('checker-count');
        if (!container) return;

        const allPrograms = Shell.getPrograms();
        const statTotal = document.getElementById('stat-prog-total');
        const statPublica = document.getElementById('stat-prog-publica');
        if (statTotal) statTotal.textContent = String(allPrograms.length);
        if (statPublica) statPublica.textContent = String(allPrograms.filter((p) => p.escola_publica_apenas === true).length);

        if (warning) {
            warning.hidden = state.school !== 'particular';
        }

        const matchedPrograms = allPrograms.filter((p) => matchesGrade(p, state.grade));
        const availableCount = matchedPrograms.filter((p) => !(state.school === 'particular' && p.escola_publica_apenas === true)).length;

        if (countBadge) {
            if (state.grade === 'todos' && state.school === 'publica') {
                countBadge.textContent = `Mostrando todos os ${allPrograms.length} programas`;
            } else {
                countBadge.textContent = `${availableCount} de ${matchedPrograms.length} disponíveis para seu perfil`;
            }
        }

        const groupsHtml = GROUPS.map((group) => {
            const items = matchedPrograms.filter((p) => (p.grupo || 'cursos') === group.key);
            if (!items.length) return '';

            return `
                <section class="prog-group" aria-labelledby="group-${Shell.escapeHtml(group.key)}">
                    <div class="prog-group__head">
                        <div>
                            <h2 id="group-${Shell.escapeHtml(group.key)}">${Shell.escapeHtml(group.title)}</h2>
                            <p class="prog-group__desc">${Shell.escapeHtml(group.desc)}</p>
                        </div>
                        <span class="badge badge--neutral tabular-nums">${items.length} ${items.length === 1 ? 'programa' : 'programas'}</span>
                    </div>
                    <div class="cards-grid">
                        ${items.map(renderCard).join('')}
                    </div>
                </section>
            `;
        }).filter(Boolean).join('');

        if (!groupsHtml) {
            container.innerHTML = `
                <div class="empty-state" style="margin-bottom:var(--space-6);">
                    <h2 class="empty-state__title">Nenhum programa para esse filtro</h2>
                    <p class="empty-state__desc">Escolha "Todos" no ano escolar para ver a lista completa de bolsas, vagas e cursos gratuitos.</p>
                    <button type="button" class="btn btn--secondary" id="prog-reset-btn">Ver todos os programas</button>
                </div>
            `;
            document.getElementById('prog-reset-btn')?.addEventListener('click', () => {
                state.grade = 'todos';
                syncButtons();
                render();
            });
            return;
        }

        container.innerHTML = groupsHtml;
    }

    function syncButtons() {
        document.querySelectorAll('[data-grade]').forEach((btn) => {
            btn.setAttribute('aria-pressed', btn.dataset.grade === state.grade ? 'true' : 'false');
        });
        document.querySelectorAll('[data-school]').forEach((btn) => {
            btn.setAttribute('aria-pressed', btn.dataset.school === state.school ? 'true' : 'false');
        });
    }

    function init() {
        if (!window.Shell) return;

        document.querySelectorAll('[data-grade]').forEach((btn) => {
            btn.addEventListener('click', () => {
                state.grade = btn.dataset.grade || 'todos';
                syncButtons();
                render();
            });
        });

        document.querySelectorAll('[data-school]').forEach((btn) => {
            btn.addEventListener('click', () => {
                state.school = btn.dataset.school || 'publica';
                syncButtons();
                render();
            });
        });

        syncButtons();
        render();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
