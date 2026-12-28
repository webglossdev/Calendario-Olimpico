// ═══════════════════════════════════════════════════════════════
// Calendário Olímpico — api/olimpiadas.js (Public REST API)
// Licença: GNU Affero General Public License v3.0 (GNU AGPLv3)
//
// Permite que qualquer serviço, aplicativo ou escola consulte a base
// de dados consolidada de olimpíadas científicas brasileiras.
//
// Cláusula de Rede (Seção 13 da AGPLv3):
// Qualquer serviço de rede que utilizar ou estender esta API deve
// obrigatoriamente disponibilizar seu código-fonte correspondente.
// ═══════════════════════════════════════════════════════════════

import fs from 'fs';
import path from 'path';

const first = v => (Array.isArray(v) ? v[0] : v);

const norm = s =>
    String(s ?? '')
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')
        .toLowerCase()
        .trim();

export default async function handler(req, res) {
    // Cabeçalhos CORS Públicos para permitir consumo por qualquer site ou app
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');
    res.setHeader('X-License', 'GNU AGPLv3 - Section 13 Network Copyleft');
    res.setHeader('Link', '</openapi.json>; rel="service-desc", </llms.txt>; rel="service-doc"');

    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    if (req.method !== 'GET') {
        res.setHeader('Allow', 'GET, OPTIONS');
        return res.status(405).json({
            error: 'Método não permitido',
            allowed: ['GET']
        });
    }

    try {
        let items = [];
        const filePath = path.join(process.cwd(), 'dados.json');

        if (!fs.existsSync(filePath)) {
            console.error('[API Olimpíadas Error]: dados.json não encontrado em', filePath);
            return res.status(500).json({ error: 'Base de dados indisponível' });
        }

        const raw = fs.readFileSync(filePath, 'utf8');
        items = JSON.parse(raw);

        // Filtros via Query Parameters (aceitam string ou array):
        // ?sigla=OBMEP
        // ?materia=Matemática
        // ?nivel=Ensino Fundamental I
        // ?modalidade=Presencial
        // ?tipo=olimpiada|feira|maratona
        // ?gratuita=true
        // ?search=termo
        const query = req.query || {};
        const sigla = first(query.sigla);
        const materia = first(query.materia);
        const nivel = first(query.nivel);
        const modalidade = first(query.modalidade);
        const tipo = first(query.tipo);
        const gratuita = first(query.gratuita);
        const search = first(query.search);

        let filtered = items;

        if (sigla) {
            const qSigla = norm(sigla);
            filtered = filtered.filter(item => norm(item.sigla) === qSigla);
        }

        if (materia) {
            const qMateria = norm(materia);
            filtered = filtered.filter(item =>
                Array.isArray(item.materias) &&
                item.materias.some(m => norm(m).includes(qMateria))
            );
        }

        if (nivel) {
            const qNivel = norm(nivel);
            filtered = filtered.filter(item =>
                Array.isArray(item.nivel_escolar) &&
                item.nivel_escolar.some(n => norm(n) === qNivel)
            );
        }

        if (modalidade) {
            const qModalidade = norm(modalidade);
            filtered = filtered.filter(item => norm(item.modalidade) === qModalidade);
        }

        if (tipo) {
            const qTipo = norm(tipo);
            filtered = filtered.filter(item => norm(item.tipo) === qTipo);
        }

        if (gratuita !== undefined && gratuita !== '') {
            const gNorm = norm(gratuita);
            if (gNorm === 'true' || gNorm === '1' || gNorm === 'sim') {
                filtered = filtered.filter(item => Boolean(item.gratuita) === true);
            } else if (gNorm === 'false' || gNorm === '0' || gNorm === 'nao') {
                filtered = filtered.filter(item => Boolean(item.gratuita) === false);
            } else {
                return res.status(400).json({
                    error: 'Parâmetro gratuita inválido. Use true/false, 1/0 ou sim/nao.'
                });
            }
        }

        if (search) {
            const q = norm(search);
            filtered = filtered.filter(item =>
                norm(item.sigla).includes(q) ||
                norm(item.nome).includes(q) ||
                norm(item.descricao).includes(q)
            );
        }

        return res.status(200).json({
            api: 'Calendário Olímpico REST API',
            version: '2.0.0',
            license: 'GNU Affero General Public License v3.0 (GNU AGPLv3)',
            terms_and_notice: 'O uso desta API em serviços de rede exige que o serviço derivado mantenha seu código aberto sob a GNU AGPLv3 (Seção 13).',
            total_items: filtered.length,
            results: filtered
        });
    } catch (err) {
        console.error('[API Olimpíadas Error]:', err);
        return res.status(500).json({ error: 'Erro interno ao consultar olimpíadas' });
    }
}
