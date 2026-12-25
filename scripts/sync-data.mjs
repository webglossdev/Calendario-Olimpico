// Sincroniza dados.json + programas.json -> dados.js (bundle global para páginas estáticas)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const dadosPath = path.join(rootDir, 'dados.json');
const programasPath = path.join(rootDir, 'programas.json');
const outPath = path.join(rootDir, 'dados.js');

const olimpiadas = JSON.parse(fs.readFileSync(dadosPath, 'utf8'));
const programas = JSON.parse(fs.readFileSync(programasPath, 'utf8'));

const banner = [
  '// Arquivo gerado automaticamente por scripts/sync-data.mjs — não edite manualmente.',
  '// Fontes: dados.json e programas.json',
  "window.CALENDARIO_SCHEMA_VERSION = '2027.1';",
  `window.OLIMPIADAS_DATA = ${JSON.stringify(olimpiadas, null, 2)};`,
  `window.PROGRAMAS_CIENTIFICOS_DATA = ${JSON.stringify(programas, null, 2)};`,
  ''
].join('\n');

fs.writeFileSync(outPath, banner, 'utf8');
console.log(`Synced dados.js: ${olimpiadas.length} olimpiadas/feiras/maratonas, ${programas.length} programas (schema 2027.1).`);
