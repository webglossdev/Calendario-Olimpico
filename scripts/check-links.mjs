// Verifica links externos (site_oficial e materiais_estudo[].url) de dados.json e programas.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const MAX_CONCURRENCY = 8;
const TIMEOUT_MS = 8000;
const FALLBACK_GET_STATUSES = new Set([400, 403, 405, 501]);
const STRICT = process.argv.includes('--strict');

const HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7'
};

function addRef(map, rawUrl, ref) {
  if (typeof rawUrl !== 'string') return;
  const url = rawUrl.trim();
  if (!url) return;
  if (!map.has(url)) map.set(url, new Set());
  map.get(url).add(ref);
}

function collectUrls() {
  const urlMap = new Map();
  const dados = JSON.parse(fs.readFileSync(path.join(rootDir, 'dados.json'), 'utf8'));
  const programas = JSON.parse(fs.readFileSync(path.join(rootDir, 'programas.json'), 'utf8'));

  for (const item of dados) {
    const ref = item.sigla || item.id || '(sem sigla)';
    addRef(urlMap, item.site_oficial, ref);
    if (Array.isArray(item.materiais_estudo)) {
      for (const mat of item.materiais_estudo) {
        addRef(urlMap, mat?.url, ref);
      }
    }
  }

  for (const prog of programas) {
    const ref = `programa:${prog.sigla || prog.id || '(sem sigla)'}`;
    addRef(urlMap, prog.site_oficial, ref);
    if (Array.isArray(prog.links)) {
      for (const link of prog.links) {
        addRef(urlMap, link?.url, ref);
      }
    }
  }

  const provasJsPath = path.join(rootDir, 'provas.js');
  if (fs.existsSync(provasJsPath)) {
    const provasJs = fs.readFileSync(provasJsPath, 'utf8');
    const urlMatches = provasJs.match(/https:\/\/[^\s'"`]+/g) || [];
    for (const u of urlMatches) {
      addRef(urlMap, u, 'provas.js');
    }
  }

  return urlMap;
}

function isCloudflareOrBotBlock(res) {
  if (res.status === 403 || res.status === 429) return true;
  if (res.headers.get('cf-mitigated') === 'challenge') return true;
  const server = (res.headers.get('server') || '').toLowerCase();
  if (server.includes('cloudflare') && (res.status === 503 || res.status >= 520)) {
    return true;
  }
  return false;
}

function classifyStatus(res) {
  if (res.status >= 200 && res.status <= 399) {
    return { category: 'OK', detail: `HTTP ${res.status}` };
  }
  if (res.status === 404 || res.status === 410) {
    return { category: 'BROKEN', detail: `HTTP ${res.status}` };
  }
  if (isCloudflareOrBotBlock(res)) {
    return { category: 'BOT_BLOCKED', detail: `HTTP ${res.status}` };
  }
  return { category: 'NETWORK_ERROR', detail: `HTTP ${res.status}` };
}

function classifyError(err) {
  const code = err?.code || err?.cause?.code || '';
  const name = err?.name || '';
  const msg = err?.cause?.message || err?.message || String(err);

  if (code === 'ENOTFOUND' || /ENOTFOUND/i.test(msg)) {
    return { category: 'BROKEN', detail: `DNS ENOTFOUND (${msg})` };
  }
  if (name === 'TimeoutError' || name === 'AbortError' || /timeout|aborted/i.test(msg)) {
    return { category: 'TIMEOUT', detail: `Timeout após ${TIMEOUT_MS}ms` };
  }
  return { category: 'NETWORK_ERROR', detail: code ? `${code}: ${msg}` : msg };
}

async function doFetch(url, method) {
  const res = await fetch(url, {
    method,
    redirect: 'follow',
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: HEADERS
  });
  try {
    await res.body?.cancel();
  } catch {
    // ignora falha ao fechar stream
  }
  return res;
}

async function checkUrl(url, refs) {
  const refList = Array.from(refs);
  try {
    let res = await doFetch(url, 'HEAD');
    let method = 'HEAD';

    if (FALLBACK_GET_STATUSES.has(res.status)) {
      res = await doFetch(url, 'GET');
      method = 'GET';
    }

    const { category, detail } = classifyStatus(res);
    return { url, refs: refList, category, detail: `${detail} (${method})`, finalUrl: res.url };
  } catch (err) {
    const { category, detail } = classifyError(err);
    return { url, refs: refList, category, detail, finalUrl: null };
  }
}

async function runPool(entries, concurrency) {
  const results = new Array(entries.length);
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < entries.length) {
      const idx = nextIndex++;
      const [url, refs] = entries[idx];
      results[idx] = await checkUrl(url, refs);
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, entries.length) }, () => worker());
  await Promise.all(workers);
  return results;
}

async function main() {
  const urlMap = collectUrls();
  const entries = Array.from(urlMap.entries());

  console.log(`Verificando ${entries.length} URLs únicas (concorrência máx: ${MAX_CONCURRENCY}, timeout: ${TIMEOUT_MS}ms)...\n`);

  const results = await runPool(entries, MAX_CONCURRENCY);

  const buckets = {
    OK: [],
    BOT_BLOCKED: [],
    TIMEOUT: [],
    NETWORK_ERROR: [],
    BROKEN: []
  };

  for (const r of results) {
    buckets[r.category].push(r);
  }

  console.log('=== RESUMO DA VERIFICAÇÃO DE LINKS ===');
  console.log(`┌─────────────────┬────────┐`);
  console.log(`│ Status          │ Qtd    │`);
  console.log(`├─────────────────┼────────┤`);
  console.log(`│ OK              │ ${String(buckets.OK.length).padStart(6)} │`);
  console.log(`│ BOT_BLOCKED     │ ${String(buckets.BOT_BLOCKED.length).padStart(6)} │`);
  console.log(`│ TIMEOUT         │ ${String(buckets.TIMEOUT.length).padStart(6)} │`);
  console.log(`│ NETWORK_ERROR   │ ${String(buckets.NETWORK_ERROR.length).padStart(6)} │`);
  console.log(`│ BROKEN          │ ${String(buckets.BROKEN.length).padStart(6)} │`);
  console.log(`├─────────────────┼────────┤`);
  console.log(`│ TOTAL           │ ${String(results.length).padStart(6)} │`);
  console.log(`└─────────────────┴────────┘`);

  if (buckets.BROKEN.length > 0) {
    console.log('\n[BROKEN] Links quebrados (404/410/ENOTFOUND):');
    for (const r of buckets.BROKEN) {
      console.log(`  - ${r.url}`);
      console.log(`    Detalhe: ${r.detail} | Refs: ${r.refs.join(', ')}`);
    }
  }

  if (buckets.BOT_BLOCKED.length > 0) {
    console.log('\n[BOT_BLOCKED] Bloqueio anti-bot / 403 / 429 (informativo):');
    for (const r of buckets.BOT_BLOCKED) {
      console.log(`  - ${r.url} (${r.detail}) | Refs: ${r.refs.join(', ')}`);
    }
  }

  if (buckets.TIMEOUT.length > 0) {
    console.log('\n[TIMEOUT] Tempo esgotado (aviso informativo):');
    for (const r of buckets.TIMEOUT) {
      console.log(`  - ${r.url} (${r.detail}) | Refs: ${r.refs.join(', ')}`);
    }
  }

  if (buckets.NETWORK_ERROR.length > 0) {
    console.log('\n[NETWORK_ERROR] Erros de rede / status inesperado (aviso informativo):');
    for (const r of buckets.NETWORK_ERROR) {
      console.log(`  - ${r.url} (${r.detail}) | Refs: ${r.refs.join(', ')}`);
    }
  }

  if (STRICT && buckets.BROKEN.length > 0) {
    console.error(`\nModo --strict: falhando com ${buckets.BROKEN.length} link(s) BROKEN.`);
    process.exit(1);
  }
}

main().catch(err => {
  console.error('Erro inesperado ao verificar links:', err);
  process.exit(1);
});
