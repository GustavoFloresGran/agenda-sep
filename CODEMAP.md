# Mapa do projeto — Agenda SEP

Sistema de agendamento do Serviço-Escola de Psicologia (SEP) do Gran. A interface é a mesma em dois lugares: o **site de testes** (GitHub Pages, dados fictícios no navegador) e o **painel da equipe** (Google Apps Script, dados na planilha-banco).

## Como roda

- `npm run dev`: site de testes em desenvolvimento.
- `npm test`: testes do servidor numa simulação do Google, que também rodam antes de cada publicação.
- `npm run build` gera o site de testes; `npm run build:gas` gera o arquivo único do painel (`painel-gas.html`).
- A publicação no GitHub Pages é automática a cada envio para `main` (`.github/workflows/deploy.yml`).
- O painel da equipe só muda depois que o administrador executa `aprovarVersaoDoPainel` no Apps Script (`apps-script/LEIAME.md`).

## Onde fica cada coisa

| Caminho | Para que serve |
|---|---|
| `apps-script/Code.gs` | Servidor no Google: login, permissões por perfil, planilha-banco, formulários, login por código dos alunos |
| `apps-script/LEIAME.md` | Implantação, rotinas e regras de segurança do servidor |
| `google/criar-formulario.gs` | Cria o Google Forms de inscrição de pacientes |
| `src/backend.ts` | Ponte da interface com o servidor (porta única `api`) |
| `src/store.ts` | Dados da interface: localStorage nos testes, servidor no painel da equipe |
| `src/Portao.tsx` | Entrada do painel: carregamento, acesso negado, login por código |
| `src/types.ts` · `src/rules.ts` · `src/actions.ts` | Modelo de dados, regras do POP (compatibilidade, faltas, fila), ações |
| `src/importForm.ts` | Lê as respostas do formulário de pacientes |
| `src/pages/` | Páginas públicas do site de testes |
| `src/admin/` | Painel da Secretária (Importar inscrições, Cadastros de alunos e demais telas) |
| `src/aluno/` | Painel do estagiário |
| `src/seed.ts` · `testes/estado-ficticio.json` | Dados fictícios |
| `testes/` | Testes do servidor e simulação dos serviços do Google |
| `supabase/` | Esquema antigo, não usado desde a decisão de ficar no Google Workspace |
| `AGENTS.md` · `.vibe-better/` | Regras e procedimentos do kit Vibe Better |

## Por onde entram dados de fora

- **Formulário de inscrição de pacientes** (Google Forms público) → planilha de respostas → "Importar inscrições".
- **Formulário de cadastro de alunos** (Google Forms, conta Google da faculdade) → planilha de cadastros → "Cadastros de alunos", com aprovação da Secretária.
- **Portal de estágio**: o aluno altera só telefone, disponibilidade e demandas do próprio cadastro, com validação no servidor.

## Login e permissões

- **Equipe:** conta `@gran.com`, identificada pelo Google.
- **Alunos:** código de 6 dígitos enviado ao e-mail `@faculdadegran.edu.br`.
- **Permissões:** conferidas no servidor (`apps-script/Code.gs`); a planilha-banco só é aberta pela conta dona do script.
