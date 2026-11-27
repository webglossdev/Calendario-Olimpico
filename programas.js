/* ═══════════════════════════════════════════════════════════════════════════
   Calendário Olímpico — programas.js (Eligibility Simulator & Programs Atlas)
   Powers the 16 scientific incentives, scholarships, and olympic admissions.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
    'use strict';

    const Shell = window.CalendarioShell;
    const rawPrograms = Array.isArray(window.PROGRAMAS_CIENTIFICOS_DATA)
        ? window.PROGRAMAS_CIENTIFICOS_DATA
        : [];

    const state = {
        cat: 'Todas',
        search: '',
        simLevel: 'Todas',
        simRede: 'Todas'
    };

    function matchesSimulator(p) {
        const blob = `${p.publico || ''} ${p.categoria || ''} ${p.beneficio_destaque || ''} ${p.como_entrar || ''} ${p.o_que_faz || ''}`.toLowerCase();

        let levelOk = true;
        if (state.simLevel === 'fundamental') {
            levelOk = /fundamental|6º|7º|8º|9º|poti|pic\b|educação básica|todos/.test(blob);
        } else if (state.simLevel === 'medio') {
            levelOk = /médio|2ª|3ª|ensino médio|técnico|educação básica/.test(blob);
        } else if (state.simLevel === 'graduacao') {
            levelOk = /concluint|graduação|vestibular|impa tech|ilum|picme|universit|vagas olímpicas/.test(blob);
        }

        let redeOk = true;
        if (state.simRede === 'publica') {
            redeOk = /pública|baixa renda|equidade|qualquer rede|todos|universal|gratuit/.test(blob);
        } else if (state.simRede === 'geral') {
            redeOk = !/exclusivo.*baixa renda/.test(blob);
        }

        return levelOk && redeOk;
    }

    function renderPrograms() {
        const host = document.getElementById('lista-programas');
        const countEl = document.getElementById('contagem-programas');
        const simSummary = document.getElementById('sim-summary');
        const resetBtn = document.getElementById('btn-reset-programas');
        const esc = Shell.escapeHtml;

        const q = state.search.toLowerCase();
        const filtered = rawPrograms.filter(p => {
            if (state.cat !== 'Todas' && p.categoria !== state.cat) return false;
            if (q) {
                const hay = [
                    p.sigla,
                    p.nome,
                    p.instituicao,
                    p.categoria,
                    p.beneficio_destaque,
                    p.o_que_faz,
                    p.publico
                ].join(' ').toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });

        const simActive = state.simLevel !== 'Todas' || state.simRede !== 'Todas';
        const simMatchCount = filtered.filter(matchesSimulator).length;

        if (simSummary) {
            simSummary.textContent = simActive
                ? `${simMatchCount} de ${filtered.length} programas compatíveis com sua seleção`
                : `${rawPrograms.length} programas mapeados no país`;
        }

        const hasFilter = state.cat !== 'Todas' || state.search !== '' || simActive;
        if (resetBtn) resetBtn.hidden = !hasFilter;

        if (countEl) {
            countEl.textContent = `${filtered.length} ${filtered.length === 1 ? 'programa exibido' : 'programas exibidos'}`;
        }

        if (!host) return;
        if (!filtered.length) {
            host.innerHTML = `
                <div class="empty-state" style="grid-column: 1 / -1;">
                    <h3>Nenhum programa encontrado</h3>
                    <p class="muted-copy">Limpe os filtros para visualizar todas as bolsas e vagas olímpicas.</p>
                    <button type="button" id="btn-empty-prog-reset" class="btn btn--prominent btn--small">Mostrar todos</button>
                </div>
            `;
            document.getElementById('btn-empty-prog-reset')?.addEventListener('click', resetFilters);
            return;
        }

        function getProgramTone(cat) {
            const c = (cat || '').toLowerCase();
            if (c.includes('bolsa') || c.includes('pesquisa')) return { bg: '--subj-bio', ink: '--subj-bio-ink' };
            if (c.includes('gradua')) return { bg: '--subj-math', ink: '--subj-math-ink' };
            if (c.includes('trein') || c.includes('forma')) return { bg: '--subj-physics', ink: '--subj-physics-ink' };
            if (c.includes('feira') || c.includes('intern')) return { bg: '--subj-astro', ink: '--subj-astro-ink' };
            return { bg: '--subj-eco', ink: '--subj-eco-ink' };
        }

        host.innerHTML = filtered.map((p, idx) => {
            const isSimMatch = simActive && matchesSimulator(p);
            const cardClass = simActive
                ? (isSimMatch ? 'programa-card is-match' : 'programa-card is-dimmed')
                : 'programa-card';
            const links = p.links || [];
            const tone = getProgramTone(p.categoria);
            const serial = String(idx + 1).padStart(2, '0');

            return `
                <article class="${cardClass}" id="prog-${esc(p.id)}" style="--prog-color: var(${tone.bg}); --prog-ink: var(${tone.ink});">
                    <div class="programa-card__band">
                        <span class="programa-card__serial">#${serial} // ${esc((p.categoria || 'INCENTIVO').toUpperCase())}</span>
                        <span class="programa-card__status-tag${isSimMatch ? ' is-volt' : ''}">
                            ${isSimMatch ? 'COMPATÍVEL' : esc((p.custo || 'GRATUITO').toUpperCase())}
                        </span>
                    </div>
                    <div class="programa-card__body">
                        <div class="stack-sm">
                            <div>
                                <h3 style="font-size:1.3rem;">${esc(p.sigla)}</h3>
                                <p style="font-size:var(--text-foot);color:var(--ink-muted);font-weight:600;">${esc(p.nome)} · ${esc(p.instituicao || '')}</p>
                            </div>

                            <div class="incentive-callout">
                                <strong>${esc(p.beneficio_destaque || 'Oportunidade Científica')}</strong>
                                <p style="font-size:var(--text-foot);color:var(--ink);">${esc(p.o_que_faz || '')}</p>
                            </div>

                            <p class="muted-copy"><strong>Público:</strong> ${esc(p.publico || '')}</p>
                            <p class="muted-copy"><strong>Como ingressar:</strong> ${esc(p.como_entrar || '')}</p>
                        </div>

                        ${links.length ? `
                            <footer style="display:flex;flex-wrap:wrap;gap:var(--space-2);padding-block-start:var(--space-3);border-block-start:2px solid var(--border-hard);">
                                ${links.map(l => `
                                    <a class="btn btn--tinted btn--small" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">
                                        <span>${esc(l.titulo || 'Site oficial')}</span>
                                        <svg class="icon icon--sm" aria-hidden="true"><use href="#i-arrow-up-right"/></svg>
                                    </a>
                                `).join('')}
                            </footer>
                        ` : ''}
                    </div>
                </article>
            `;
        }).join('');
    }

    function resetFilters() {
        state.cat = 'Todas';
        state.search = '';
        state.simLevel = 'Todas';
        state.simRede = 'Todas';

        const searchEl = document.getElementById('programas-search');
        const simLevelEl = document.getElementById('sim-level-select');
        const simRedeEl = document.getElementById('sim-rede-select');
        if (searchEl) searchEl.value = '';
        if (simLevelEl) simLevelEl.value = 'Todas';
        if (simRedeEl) simRedeEl.value = 'Todas';

        document.querySelectorAll('#prog-cat-chips [data-prog-cat]').forEach(b => {
            b.setAttribute('aria-pressed', b.dataset.progCat === 'Todas' ? 'true' : 'false');
        });
        renderPrograms();
    }

    function bindEvents() {
        document.getElementById('prog-cat-chips')?.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-prog-cat]');
            if (!btn) return;
            state.cat = btn.dataset.progCat;
            document.querySelectorAll('#prog-cat-chips [data-prog-cat]').forEach(b => {
                b.setAttribute('aria-pressed', b.dataset.progCat === state.cat ? 'true' : 'false');
            });
            renderPrograms();
        });

        document.getElementById('programas-search')?.addEventListener('input', (e) => {
            state.search = e.target.value.trim();
            renderPrograms();
        });

        document.getElementById('sim-level-select')?.addEventListener('change', (e) => {
            state.simLevel = e.target.value;
            renderPrograms();
        });

        document.getElementById('sim-rede-select')?.addEventListener('change', (e) => {
            state.simRede = e.target.value;
            renderPrograms();
        });

        document.getElementById('btn-reset-programas')?.addEventListener('click', resetFilters);
    }

    function bootProgramas() {
        if (!Shell) return;
        bindEvents();
        renderPrograms();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootProgramas);
    } else {
        bootProgramas();
    }
})();
