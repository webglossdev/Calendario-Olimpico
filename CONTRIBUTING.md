# Como Contribuir com o Calendário Olímpico

Obrigado por ajudar a manter o **Calendário Olímpico** atualizado para estudantes e escolas de todo o Brasil!

O antigo painel administrativo não existe mais: **todas as atualizações acontecem por GitHub Issues ou Pull Requests**, deixando o histórico aberto e fácil de conferir.

Você pode contribuir de **duas maneiras**:

---

## Opção 1 — Sem programar (ideal para estudantes e professores)

1. Acesse a aba **Issues** deste repositório no GitHub.
2. Clique em **New issue** e escolha o formulário **"Propor ou corrigir data"**.
3. Preencha os campos com:
   - O tipo de atualização (`Atualizar edital 2027`, `Corrigir informação` ou `Adicionar nova olimpíada ou feira`).
   - A sigla e o nome completo da competição.
   - O **link oficial do edital ou regulamento (`https://`)**.
   - As datas, prazos ou correções necessárias.
   - Observações sobre custo para **escola pública x escola privada** (muitas competições são gratuitas apenas para a rede pública).
4. Envie a issue. A equipe ou a comunidade vai conferir o link oficial e atualizar a base de dados.

---

## Opção 2 — Enviando um Pull Request (para desenvolvedores e mantenedores)

1. Faça um fork e clone o repositório.
2. Edite **apenas** os arquivos-fonte:
   - `dados.json` (olimpíadas, feiras e maratonas — `schema 2027.1`)
   - `programas.json` (programas de incentivo, bolsas e vagas olímpicas)
   > **Atenção:** nunca edite `dados.js` manualmente. Ele é gerado automaticamente.
3. Sincronize e valide os dados localmente:
   ```bash
   npm run sync:data
   npm run validate:data
   ```
   Se houver algum erro de formato, campo obrigatório ou URL inválida, o validador mostrará exatamente o que corrigir.
4. Abra um **Pull Request** com:
   - O resumo claro do que foi alterado.
   - O **link oficial `https://`** do edital, site ou regulamento que comprova a informação.
   - A confirmação de que a regra de gratuidade/custo para escola pública x privada foi verificada.

---

## Padrões rápidos de qualidade

- Use sempre datas no formato ISO (`AAAA-MM-DD`).
- Use apenas URLs completas com `https://` (evite encurtadores e redes sociais como única fonte).
- Mantenha descrições em português brasileiro claro e direto, sem jargões desnecessários.
- Toda contribuição enviada passa a integrar o projeto sob a licença **GNU AGPLv3**.
