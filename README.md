# Calendário Olímpico

> **Portal brasileiro gratuito, sem anúncios e de código aberto para estudantes, professores e escolas acompanharem olimpíadas científicas, feiras, maratonas e bolsas de estudo.**

O **Calendário Olímpico** é um projeto educacional licenciado sob a **GNU Affero General Public License v3.0 (GNU AGPLv3)**. Todo o site funciona sem rastreadores, sem anúncios e com código estático leve (HTML5 semântico, CSS com tokens próprios, JavaScript ES6+ e uma única função serverless na Vercel para a API pública).

---

## Catálogo Atual (`schema 2027.1`)

- **60 competições em `dados.json`:** **50** olimpíadas científicas + **6** feiras científicas + **4** maratonas.
- **24 programas e bolsas em `programas.json`:** incentivos científicos, bolsas, premiações e vagas olímpicas.
- **`dados.js` gerado automaticamente:** espelho para carregamento síncrono no navegador (gerado por `npm run sync:data` — nunca edite manualmente).

---

## Páginas do Portal

| Página | Nome no menu | O que oferece |
|---|---|---|
| `index.html` | **Explorar** | Vitrine com busca, filtros por matéria/nível/modalidade/tipo/gratuidade e cartões de competição. |
| `calendario.html` | **Datas** | Linha do tempo e calendário de inscrições, fases de prova e resultados. |
| `provas.html` | **Provas** | Acervo organizado de provas anteriores, gabaritos e materiais oficiais. |
| `programas.html` | **Bolsas** | Guia de programas de incentivo científico, bolsas e vagas olímpicas (`programas.json`). |
| `glossario.html` | **Glossário e Dúvidas** | Explicações diretas sobre termos olímpicos, fases, taxas e dúvidas frequentes. |
| `privacidade.html` | **Privacidade** | Compromisso de zero rastreamento e uso exclusivamente local no navegador. |
| `404.html` | — | Página de retorno rápido quando um endereço não é encontrado. |

---

## Design e Funcionalidades

- **Tema Bento Season Pass (Claro/Escuro):** respeita automaticamente `prefers-color-scheme` e permite alternar entre **Sistema / Claro / Escuro** sem recarregar a página.
- **Ícones em sprite SVG inline:** carregamento instantâneo, sem dependência de fontes de ícones externas.
- **Minha Rota (local no navegador):** gaveta para salvar competições favoritas e montar seu plano pessoal — tudo fica salvo apenas no `localStorage` do seu aparelho.
- **Exportação `.ics`:** baixe as datas direto para Google Agenda, Apple Calendar ou Outlook.
- **Fichas A4 para impressão:** layout pronto para imprimir e colar no mural da escola ou no caderno.
- **Gerador de mensagem para WhatsApp:** texto pronto para compartilhar datas e links oficiais com turmas, famílias e grupos de estudo.
- **PWA com cache offline:** `manifest.json` e `sw.js` permitem instalar o site e consultar os dados mesmo com internet instável.

---

## API Pública REST (`GET /api/olimpiadas`)

Qualquer escola, aplicativo, projeto estudantil ou secretaria de educação pode consultar o catálogo atualizado pela rota serverless da Vercel:

- **Endpoint:** `GET /api/olimpiadas`
- **Filtros por query string:**
  - `?sigla=OBMEP` — filtra pela sigla exata.
  - `?materia=Matemática` — filtra por área/matéria (aceita correspondência parcial e ignora acentos).
  - `?nivel=Ensino Médio` — filtra por nível escolar (`Ensino Fundamental I`, `Ensino Fundamental II`, `Ensino Médio`, etc.).
  - `?modalidade=Presencial` — filtra por modalidade (`Presencial`, `Online`, `Híbrida`).
  - `?tipo=olimpiada|feira|maratona` — filtra pelo tipo de competição.
  - `?gratuita=true|false|sim|nao` — filtra por gratuidade (também aceita `1`/`0`).
  - `?search=astronomia` — busca textual em sigla, nome e descrição.
- **Descoberta para agentes e imagem social:** [llms.txt](llms.txt) (resumo em Markdown), [openapi.json](openapi.json) (especificação OpenAPI 3.1.0), [.well-known/api-catalog](.well-known/api-catalog) (RFC 9727 `linkset+json`), [og-cover.png](og-cover.png) e [og-cover.svg](og-cover.svg) (capas Open Graph).

### Exemplo de resposta

```json
{
  "api": "Calendário Olímpico REST API",
  "version": "2.0.0",
  "license": "GNU Affero General Public License v3.0 (GNU AGPLv3)",
  "terms_and_notice": "O uso desta API em serviços de rede exige que o serviço derivado mantenha seu código aberto sob a GNU AGPLv3 (Seção 13).",
  "total_items": 1,
  "results": [
    {
      "id": "obmep2026",
      "sigla": "OBMEP",
      "nome": "Olimpíada Brasileira de Matemática das Escolas Públicas e Privadas",
      "tipo": "olimpiada",
      "gratuita": false,
      "escola_publica_gratuita": true,
      "materias": ["Matemática"],
      "nivel_escolar": ["Ensino Fundamental II", "Ensino Médio"],
      "eventos": []
    }
  ]
}
```

> **Aviso de licença (Seção 13 da GNU AGPLv3):** qualquer serviço de rede que utilize ou estenda esta API deve disponibilizar o código-fonte correspondente sob a mesma licença GNU AGPLv3.

---

## Como Rodar e Validar Localmente

```bash
# 1. Clone o repositório
git clone https://github.com/SEU-USUARIO/Calendario-Olimpico.git
cd Calendario-Olimpico

# 2. Sirva a pasta com qualquer servidor estático
python -m http.server 8000
# ou
npx serve .
```

### Scripts disponíveis (`package.json`)

- `npm run sync:data` — regenera `dados.js` a partir de `dados.json`.
- `npm run validate:data` — valida a estrutura, tipos, datas e URLs de `dados.json` e `programas.json`.
- `npm run check:links` — verifica os links externos e referências do catálogo.

---

## Atualizações e Contribuições

O antigo painel administrativo (`admin.html`) foi **aposentado**. Agora **todas as atualizações, correções de datas e novas competições acontecem de forma aberta e rastreável por GitHub Issues ou Pull Requests**.

Consulte o guia passo a passo em [CONTRIBUTING.md](CONTRIBUTING.md) — tanto para quem quer enviar uma sugestão sem programar quanto para quem deseja abrir um Pull Request.

---

## Estrutura Principal do Projeto

```text
├── index.html              # Explorar (página inicial com busca e filtros)
├── calendario.html         # Datas (calendário e linha do tempo)
├── provas.html             # Provas (acervo de provas anteriores e gabaritos)
├── programas.html          # Bolsas (programas de incentivo e vagas olímpicas)
├── glossario.html          # Glossário e Dúvidas
├── privacidade.html        # Privacidade (zero rastreamento)
├── 404.html                # Página não encontrada
├── tokens.css              # Tokens de tema (Claro / Escuro)
├── styles.css              # Estilos Bento Season Pass e impressão A4
├── shared-shell.js         # Cabeçalho, tema, sprites SVG e gaveta Minha Rota
├── app.js                  # Lógica da página Explorar
├── calendario.js           # Lógica da página Datas
├── provas.js               # Lógica da página Provas
├── programas.js            # Lógica da página Bolsas
├── privacidade.js          # Lógica da página Privacidade
├── dados.json              # Fonte oficial das 60 competições (schema 2027.1)
├── dados.js                # Gerado por npm run sync:data (não editar à mão)
├── programas.json          # Fonte oficial dos 24 programas e bolsas
├── manifest.json           # Manifesto PWA
├── sw.js                   # Service Worker para cache offline
├── vercel.json             # Cabeçalhos e rotas na Vercel
├── api/
│   └── olimpiadas.js       # API REST pública (GET /api/olimpiadas)
└── scripts/
    ├── sync-data.mjs       # Sincroniza dados.json -> dados.js
    └── validate-data.mjs   # Valida integridade de dados.json e programas.json
```

---

## Licença — GNU AGPLv3

Este projeto é software livre sob a **GNU Affero General Public License v3.0 (GNU AGPLv3)**. Consulte o arquivo [LICENSE](LICENSE) para o texto completo.

Pela **Seção 13 (Interação Remota por Rede)**, qualquer plataforma web, aplicativo, API ou serviço online construído com este código, base de dados ou API deve manter todo o código-fonte correspondente público e livre sob a GNU AGPLv3.
