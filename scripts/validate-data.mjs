// Valida dados.json, programas.json e consistência com dados.js
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const errors = [];
const assert = (cond, msg) => {
  if (!cond) errors.push(msg);
};

const isHttps = url => {
  if (typeof url !== 'string' || !/^https:\/\/[^\s]+$/i.test(url)) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
};
const isIsoDate = d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d + 'T00:00:00Z'));

const dados = JSON.parse(fs.readFileSync(path.join(rootDir, 'dados.json'), 'utf8'));
const programas = JSON.parse(fs.readFileSync(path.join(rootDir, 'programas.json'), 'utf8'));
const dadosJsRaw = fs.readFileSync(path.join(rootDir, 'dados.js'), 'utf8');

// 1. Contagens exatas
assert(Array.isArray(dados), 'dados.json deve ser um array.');
assert(dados.length === 98, `dados.json deve ter exatamente 98 entradas (encontrado: ${dados.length}).`);
assert(Array.isArray(programas), 'programas.json deve ser um array.');
assert(programas.length === 30, `programas.json deve ter exatamente 30 entradas (encontrado: ${programas.length}).`);

// 2. Unicidade e campos obrigatórios de dados.json
const seenIds = new Set();
const seenSiglas = new Set();
const validTipos = new Set(['olimpiada', 'feira', 'maratona']);
const requiredBoolFields = [
  'gratuita',
  'escola_publica_gratuita',
  'inscricao_individual',
  'equipe',
  'bolsa_cnpq',
  'vagas_olimpicas'
];

for (const item of dados) {
  const label = item?.id || item?.sigla || '(sem id)';
  assert(typeof item.id === 'string' && item.id.trim().length > 0, `${label}: id obrigatório.`);
  assert(!seenIds.has(item.id), `id duplicado em dados.json: ${item.id}`);
  seenIds.add(item.id);

  assert(typeof item.sigla === 'string' && item.sigla.trim().length > 0, `${label}: sigla obrigatória.`);
  const siglaKey = item.sigla.trim().toLowerCase();
  assert(!seenSiglas.has(siglaKey), `sigla duplicada em dados.json: ${item.sigla}`);
  seenSiglas.add(siglaKey);

  assert(typeof item.nome === 'string' && item.nome.trim().length > 0, `${label}: nome obrigatório.`);
  assert(validTipos.has(item.tipo), `${label}: tipo inválido (${item.tipo}).`);
  assert(isHttps(item.site_oficial), `${label}: site_oficial deve ser https:// válido (${item.site_oficial}).`);
  assert(typeof item.last_verified_at === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.last_verified_at), `${label}: last_verified_at inválido.`);
  assert(Array.isArray(item.nivel_escolar) && item.nivel_escolar.length > 0, `${label}: nivel_escolar obrigatório.`);
  assert(Array.isArray(item.materias) && item.materias.length > 0, `${label}: materias obrigatório.`);
  assert(Array.isArray(item.eventos) && item.eventos.length > 0, `${label}: eventos obrigatório.`);
  if (Array.isArray(item.eventos)) {
    for (const ev of item.eventos) {
      if (ev.data) assert(isIsoDate(ev.data), `${label}: data inválida (${ev.data}).`);
      if (ev['data-i']) assert(isIsoDate(ev['data-i']), `${label}: data-i inválida (${ev['data-i']}).`);
      if (ev['data-f']) assert(isIsoDate(ev['data-f']), `${label}: data-f inválida (${ev['data-f']}).`);
      if (ev['data-i'] && ev['data-f']) {
        assert(ev['data-i'] <= ev['data-f'], `${label}: data-i maior que data-f (${ev['data-i']} > ${ev['data-f']}).`);
      }
    }
  }

  for (const field of requiredBoolFields) {
    assert(typeof item[field] === 'boolean', `${label}: campo ${field} deve ser booleano.`);
  }

  if (Array.isArray(item.materiais_estudo)) {
    for (const mat of item.materiais_estudo) {
      assert(isHttps(mat.url), `${label}: material url deve ser https:// (${mat.url}).`);
    }
  }
}

// 3. Checagens factuais OBMEP, OBI, ONIA, OBF
const bySigla = new Map(dados.map(x => [x.sigla.toUpperCase(), x]));

const obmep = bySigla.get('OBMEP');
assert(obmep, 'OBMEP não encontrada.');
if (obmep) {
  assert(obmep.nome === 'Olimpíada Brasileira de Matemática das Escolas Públicas e Privadas', `OBMEP nome incorreto: ${obmep.nome}`);
  assert(obmep.gratuita === false, 'OBMEP deve ter gratuita: false.');
  assert(obmep.escola_publica_gratuita === true, 'OBMEP deve ter escola_publica_gratuita: true.');
  assert(obmep.inscricao_individual === false, 'OBMEP deve ter inscricao_individual: false.');
  assert(obmep.bolsa_cnpq === true, 'OBMEP deve ter bolsa_cnpq: true.');
  assert(typeof obmep.bolsa_nota === 'string' && /300/.test(obmep.bolsa_nota) && /p[uú]blica/i.test(obmep.bolsa_nota), 'OBMEP deve ter bolsa_nota explícita sobre R$ 300/mês apenas para escola pública.');
}

const obi = bySigla.get('OBI');
assert(obi, 'OBI não encontrada.');
if (obi) {
  assert(obi.gratuita === true, 'OBI deve ter gratuita: true.');
  assert(obi.escola_publica_gratuita === true, 'OBI deve ter escola_publica_gratuita: true.');
  assert(obi.inscricao_individual === false, 'OBI deve ter inscricao_individual: false.');
  assert(obi.como_funciona?.inscricao === 'Pela escola ou polo credenciado no sistema da Unicamp (março a junho)', `OBI inscricao incorreta: ${obi.como_funciona?.inscricao}`);
  for (const n of ['Ensino Fundamental I', 'Ensino Fundamental II', 'Ensino Médio', 'Livre']) {
    assert(obi.nivel_escolar.includes(n), `OBI deve incluir nível ${n}.`);
  }
}

const onia = bySigla.get('ONIA');
assert(onia, 'ONIA não encontrada.');
if (onia) {
  assert(onia.gratuita === true, 'ONIA deve ter gratuita: true.');
  assert(onia.inscricao_individual === true, 'ONIA deve ter inscricao_individual: true.');
  for (const n of ['Ensino Fundamental II', 'Ensino Médio', 'Livre']) {
    assert(onia.nivel_escolar.includes(n), `ONIA deve incluir nível ${n}.`);
  }
}

const obf = bySigla.get('OBF');
assert(obf, 'OBF não encontrada.');
if (obf) {
  assert(obf.gratuita === false, 'OBF deve ter gratuita: false.');
}

const obc = bySigla.get('OBC');
assert(obc && obc.gratuita === false && obc.escola_publica_gratuita === false && obc.vagas_olimpicas === true, 'OBC deve existir com gratuita: false, escola_publica_gratuita: false e vagas_olimpicas: true.');

const obbiotec = bySigla.get('OBBIOTEC');
assert(obbiotec && obbiotec.gratuita === true && obbiotec.inscricao_individual === true && obbiotec.bolsa_cnpq === true, 'OBBiotec deve existir com gratuita: true, inscricao_individual: true e bolsa_cnpq: true.');

const quimeninas = bySigla.get('QUIMENINAS');
assert(quimeninas && quimeninas.gratuita === true && quimeninas.modalidade === 'Online', 'Quimeninas deve existir com gratuita: true e modalidade Online.');

const tfm = bySigla.get('TFM');
assert(tfm && tfm.gratuita === true && tfm.inscricao_individual === true, 'TFM deve existir com gratuita: true e inscricao_individual: true.');

const mfp = bySigla.get('MFP');
assert(mfp && mfp.tipo === 'maratona' && mfp.gratuita === true && mfp.inscricao_individual === true, 'MFP deve existir como maratona gratuita e individual.');

const maratonaTech = bySigla.get('MARATONA TECH');
assert(maratonaTech && maratonaTech.tipo === 'maratona' && maratonaTech.gratuita === true && maratonaTech.inscricao_individual === false, 'Maratona Tech deve existir como maratona gratuita com inscrição pela escola.');

const obapo = bySigla.get('OBAPO');
assert(obapo && obapo.inscricao_individual === true && obapo.gratuita === false, 'OBAPO deve existir com inscricao_individual: true e gratuita: false.');

const obmf = bySigla.get('OBMF');
assert(obmf && obmf.gratuita === false && obmf.escola_publica_gratuita === true, 'OBMF deve existir gratuita para escola pública.');

const obmlibras = bySigla.get('OBMLIBRAS');
assert(obmlibras && obmlibras.gratuita === true, 'OBMLibras deve existir com gratuita: true.');

const obe = bySigla.get('OBE');
assert(obe && obe.escola_publica_gratuita === true && obe.equipe === true, 'OBE deve existir gratuita para escola pública e em equipe.');

const obsc = bySigla.get('OBSC');
assert(obsc && obsc.gratuita === true && obsc.inscricao_individual === true, 'OBSC deve existir gratuita e individual.');

const onano = bySigla.get('ONANO');
assert(onano && onano.gratuita === true && onano.inscricao_individual === true, 'ONANO deve existir gratuita e individual.');

const jacobPalis = bySigla.get('JACOB PALIS');
assert(jacobPalis && jacobPalis.gratuita === true, 'Jacob Palis deve existir com gratuita: true.');

const vitalis = bySigla.get('VITALIS');
assert(vitalis && vitalis.gratuita === true && vitalis.inscricao_individual === true, 'Vitalis deve existir gratuita e individual.');

// 4. Validação de programas.json
const progIds = new Set();
const validGrupos = new Set(['bolsas', 'vagas', 'cursos', 'feiras']);
for (const prog of programas) {
  const label = prog?.id || prog?.sigla || '(sem id)';
  assert(typeof prog.id === 'string' && prog.id.trim().length > 0, `Programa ${label}: id obrigatório.`);
  assert(!progIds.has(prog.id), `Programa id duplicado: ${prog.id}`);
  progIds.add(prog.id);
  assert(validGrupos.has(prog.grupo), `Programa ${label}: grupo inválido (${prog.grupo}).`);
  assert(typeof prog.escola_publica_apenas === 'boolean', `Programa ${label}: escola_publica_apenas deve ser booleano.`);
  assert(isHttps(prog.site_oficial), `Programa ${label}: site_oficial deve ser https:// (${prog.site_oficial}).`);
  if (Array.isArray(prog.links)) {
    for (const l of prog.links) {
      assert(isHttps(l.url), `Programa ${label}: link url deve ser https:// (${l.url}).`);
    }
  }
}

const picJr = programas.find(p => p.id === 'pic-jr-obmep');
assert(picJr && picJr.escola_publica_apenas === true && typeof picJr.nota_elegibilidade === 'string' && picJr.nota_elegibilidade.length > 0, 'PIC Jr. deve ter escola_publica_apenas: true e nota_elegibilidade.');

const ismart = programas.find(p => p.id === 'instituto-ismart');
assert(ismart && ismart.escola_publica_apenas === true && typeof ismart.nota_elegibilidade === 'string' && ismart.nota_elegibilidade.length > 0, 'Ismart deve ter escola_publica_apenas: true e nota_elegibilidade.');

const fgvCdmc = programas.find(p => p.id === 'fgv-cdmc');
assert(fgvCdmc && fgvCdmc.escola_publica_apenas === true && typeof fgvCdmc.nota_elegibilidade === 'string' && fgvCdmc.nota_elegibilidade.length > 0, 'FGV CDMC deve ter escola_publica_apenas: true e nota_elegibilidade.');

const projetoGauss = programas.find(p => p.id === 'projeto-gauss');
assert(projetoGauss && projetoGauss.escola_publica_apenas === true && typeof projetoGauss.nota_elegibilidade === 'string' && projetoGauss.nota_elegibilidade.length > 0, 'Projeto Gauss deve ter escola_publica_apenas: true e nota_elegibilidade.');

const vagasFederais = programas.find(p => p.id === 'vagas-olimpicas-federais');
assert(vagasFederais && vagasFederais.grupo === 'vagas' && Array.isArray(vagasFederais.links) && vagasFederais.links.length >= 5, 'vagas-olimpicas-federais deve existir no grupo vagas com 5+ links oficiais (incl. UFC).');

const bolsaIdor = programas.find(p => p.id === 'bolsa-idor-obmep');
assert(bolsaIdor && bolsaIdor.grupo === 'bolsas', 'bolsa-idor-obmep deve existir no grupo bolsas.');

const institutoSol = programas.find(p => p.id === 'instituto-sol');
assert(institutoSol && institutoSol.escola_publica_apenas === true && typeof institutoSol.nota_elegibilidade === 'string' && institutoSol.nota_elegibilidade.length > 0, 'Instituto Sol deve ter escola_publica_apenas: true e nota_elegibilidade.');

const programaBloomer = programas.find(p => p.id === 'programa-bloomer');
assert(programaBloomer && programaBloomer.grupo === 'bolsas', 'programa-bloomer deve existir no grupo bolsas.');

// 5. Consistência de dados.js com dados.json + programas.json
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(dadosJsRaw, sandbox);
assert(sandbox.window.CALENDARIO_SCHEMA_VERSION === '2027.1', `dados.js CALENDARIO_SCHEMA_VERSION deve ser '2027.1'.`);
assert(JSON.stringify(sandbox.window.OLIMPIADAS_DATA) === JSON.stringify(dados), 'dados.js OLIMPIADAS_DATA difere de dados.json. Execute npm run sync:data.');
assert(JSON.stringify(sandbox.window.PROGRAMAS_CIENTIFICOS_DATA) === JSON.stringify(programas), 'dados.js PROGRAMAS_CIENTIFICOS_DATA difere de programas.json. Execute npm run sync:data.');

if (errors.length > 0) {
  console.error(`VALIDAÇÃO FALHOU (${errors.length} erro(s)):`);
  for (const e of errors) console.error(' - ' + e);
  process.exit(1);
}

const countsByTipo = dados.reduce((acc, x) => {
  acc[x.tipo] = (acc[x.tipo] || 0) + 1;
  return acc;
}, {});
console.log(`VALIDAÇÃO OK: ${dados.length} entradas em dados.json (${JSON.stringify(countsByTipo)}), ${programas.length} programas em programas.json, dados.js sincronizado.`);
