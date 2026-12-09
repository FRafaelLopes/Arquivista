# Como contribuir

Este guia mostra o caminho de uma mudança no Arquivista, do código até uma nova versão publicada. Para instalar e rodar o projeto pela primeira vez, veja o [README](README.md).

## 1. Crie uma branch a partir do main atualizado

```bash
git switch main
git pull
git switch -c feat/nome-da-mudanca   # ou fix/... para correções
```

## 2. Programe e confira localmente

```bash
pnpm iniciar   # confere o .env, atualiza o banco, sobe em http://localhost:3000 e abre o navegador
```

Também dá para rodar só `pnpm dev`.

Antes de fazer o commit, rode as mesmas verificações do CI:

```bash
pnpm lint
pnpm format      # corrige a formatação
pnpm typecheck
pnpm test
```

## 3. Faça o commit no padrão Conventional Commits

Formato: `tipo(escopo): descrição em minúsculas`, em português. O commitlint recusa mensagens fora do padrão.

| Tipo       | Quando usar                     |
| ---------- | ------------------------------- |
| `feat`     | nova funcionalidade             |
| `fix`      | correção de bug                 |
| `docs`     | documentação                    |
| `refactor` | mudança interna sem novo efeito |
| `test`     | testes                          |
| `chore`    | manutenção e configuração       |

O escopo é opcional. Os escopos aceitos são `app`, `chat`, `docs-api`, `pdf`, `chunker`, `db`, `ai`, `llm`, `ui`, `deps`, `readme` e `spec`.

```bash
git add .
git commit -m "feat(chat): mantém o histórico da conversa"
```

## 4. Envie e abra um pull request

```bash
git push -u origin feat/nome-da-mudanca
```

Abra o PR para `main` no GitHub e espere o CI ficar verde (lint, formatação, tipos, testes e build). Depois faça o merge com **Rebase and merge**. Esse modo leva os commits para o `main` sem criar um commit de merge. Com **Create a merge commit**, o título do PR entra de novo no histórico e aparece repetido no `CHANGELOG.md`.

## 5. Publique a versão

Depois do merge, o [release-please](https://github.com/googleapis/release-please) abre um PR chamado **"chore: release x.y.z"**:

- um `fix` gera uma versão de correção (0.1.0 → 0.1.1);
- um `feat` gera uma versão nova (0.1.0 → 0.2.0).

Confira o `CHANGELOG.md` no PR e faça o merge. A tag e o release no GitHub são criados automaticamente.

## 6. Limpe a branch

```bash
git switch main
git pull
git branch -d feat/nome-da-mudanca
```

## Atualizações automáticas (Dependabot)

Toda segunda-feira, o Dependabot confere se saiu versão nova das bibliotecas e abre um PR com o título `chore(deps): ...`. As atualizações pequenas (minor e patch) vêm juntas num PR só. As grandes (major, como Next.js 16 → 17) vêm em PRs separados. Uma vez por mês ele faz o mesmo com as ações do CI.

- **CI verde:** faça o merge com **Rebase and merge**. Esses PRs não geram versão nova do Arquivista.
- **CI vermelho:** a atualização quebrou algo. Deixe o PR aberto e corrija numa branch, ou feche o PR para pular essa versão.
- **Major do Next.js:** antes do merge, leia o guia de atualização em `node_modules/next/dist/docs/`, como pede o `AGENTS.md`.

## Cuidados

- **Nunca envie o `.env`.** Ele guarda as chaves do Groq e do banco e já está no `.gitignore`.
- **Mudanças no banco:** se você editar `prisma/schema.prisma`, gere a migration com `pnpm prisma migrate dev --name descricao` e inclua a pasta criada em `prisma/migrations/` no commit. O comando `pnpm db:migrate` só aplica migrations que já existem. Depois de mudar o banco, pare e inicie de novo o `pnpm dev`, porque o servidor que já estava rodando continua com a versão antiga do cliente do Prisma e dá erro nas tabelas novas.
- **Embeddings:** a coluna do banco é `vector(768)`. Se trocar o modelo, mantenha 768 dimensões ou crie uma migration nova. Os documentos já enviados precisam ser processados de novo.
- **Custo zero:** o projeto usa apenas os planos gratuitos do Groq e do Neon. Não adicione serviços pagos.

## Ideias para próximas versões

- **Login:** junto com a hospedagem online, separando documentos e conversas por pessoa.
- **Outros formatos:** DOCX e TXT, além de PDF.
- **Perguntar a vários documentos de uma vez:** hoje o filtro aceita um documento ou todos.
- **Renomear documentos.**
- **Versão de celular:** como PWA. Hoje o layout já se adapta a telas pequenas.
