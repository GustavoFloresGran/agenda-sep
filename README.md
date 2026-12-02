# Agenda SEP

Sistema de agendamento do Serviço-Escola de Psicologia (SEP) do Gran: inscrição pública de pacientes, compatibilidade paciente × estagiário, agenda semanal, confirmações por WhatsApp, faltas, documentos e casos para a Secretária decidir.

> **Fase de testes.** Os dados são fictícios e ficam no navegador de quem usa (localStorage). Não cadastre pacientes reais nesta versão.

## O que já funciona

| Área | O que faz |
| --- | --- |
| Página pública (`#/agendar`) | Paciente marca dias e horários, preenche a inscrição em etapas (com foto) e entra na fila. Sem login. |
| Painel da Secretária (`#/admin`) | Início, Agenda semanal, Fila, Compatibilidade, Casos, Mensagens, Pacientes, Alunos, Supervisores, Configurações, Log de acesso. |
| Painel do aluno (`#/aluno`) | Status dos seus pacientes, próximas sessões, faltas, disponibilidade e demandas. |

Regras implementadas (em `src/rules.ts` e `src/actions.ts`):

- Abordagem sugerida pelas categorias de demanda (a principal de cada categoria pesa mais); categorias de risco marcam urgência alta e abrem Caso de triagem.
- Compatibilidade de 0 a 100: abordagem (+40), demandas que o aluno atende (até +40), horários em comum (até +20). Fica fora: aluno desabilitado, com 3 pacientes, que não atende alguma demanda, ou sem horário/sala livre.
- Menor de idade vai para a sala infantil quando ela está livre.
- Proposta ao paciente com prazo de 24h; sem resposta, o horário é liberado e o paciente volta para a fila na mesma posição.
- Ao confirmar, o aluno recebe e-mail e as sessões semanais entram na agenda (8 semanas à frente).
- Paciente: 2 faltas seguidas ou 3 no semestre sem justificativa → desabilitado, fim da fila, Caso aberto. Cancelamento com menos de 24h sem documento conta como falta.
- Aluno: 1ª falta → e-mail ao RT e ao supervisor + Caso; 2ª falta → cadastro desabilitado e um Caso de transferência para cada paciente.
- Documentos com checklist em cada cadastro e log de quem abriu ou alterou cada cadastro.

## Rodar no computador

```bash
npm install
npm run dev
```

## Publicar no GitHub Pages

1. Crie um repositório no GitHub e envie esta pasta (`git push` para a branch `main`).
2. No repositório: **Settings → Pages → Source: GitHub Actions**.
3. O workflow `.github/workflows/deploy.yml` gera o site a cada push. O endereço aparece na aba **Actions**.

Para uma prévia em arquivo único (tudo embutido num `index.html`): `npm run build:single`.

## Inscrição pelo Google Forms (em teste)

Para não abrir o sistema a pessoas de fora, a inscrição pública pode ser feita por um Google Forms. O sistema só lê as respostas.

1. Em https://script.google.com, crie um projeto, cole `google/criar-formulario.gs` e execute `criarFormulario`. O registro de execução mostra o link público, o link de edição e a planilha de respostas.
2. No Forms, personalize o tema (imagem de cabeçalho e cor). Não renomeie as perguntas: o importador usa os títulos.
3. No sistema, em **Configurações → Geral**, cole o link público. O botão de inscrição da página inicial passa a abrir o formulário.
4. Para importar: na planilha, **Arquivo → Fazer download → .csv**; no sistema, **Importar inscrições**. O arquivo é lido só no navegador. Respostas repetidas são ignoradas e a ordem da fila segue a hora do envio.
5. Depois de importar, apague as linhas da planilha e o .csv baixado.

Cuidados: deixe desligado "Ver resumo das respostas" no Forms e não compartilhe a planilha por link. A foto não é pedida no formulário (o upload de arquivo exige conta Google); ela fica para o primeiro atendimento.

## Próxima fase: dados de verdade

1. Criar um projeto gratuito no [Supabase](https://supabase.com) e rodar `supabase/schema.sql` no SQL Editor. Ele cria as tabelas, as permissões por perfil e a função pública de inscrição.
2. Ativar o login Google em **Authentication → Providers**, restrito ao domínio institucional.
3. Trocar a camada de dados (`src/store.ts` e `src/actions.ts`) para ler e gravar no Supabase. As telas não mudam.
4. E-mails automáticos: Google Apps Script com o Gmail institucional, ou uma Edge Function do Supabase.
5. WhatsApp automático: API oficial do WhatsApp Business (Meta), com o número do SEP. Até lá, a tela Mensagens abre a conversa pronta (wa.me).

Dados reais de pacientes só depois de a direção aprovar onde o sistema fica hospedado (LGPD).
