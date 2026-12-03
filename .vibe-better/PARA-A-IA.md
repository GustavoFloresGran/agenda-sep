# Para a IA que está lendo este projeto

Este projeto usa o **Vibe Better**: regras de segurança, procedimentos com passo a
passo, e uma verificação mecânica. Quem trabalha aqui pode não ser desenvolvedor.

Se alguém te mandou ler este arquivo, é porque a sua ferramenta não está na lista
que o instalador conhece. Ele diz onde está cada coisa e como você passa a ler as
regras sozinha, nas próximas sessões, sem depender de alguém lembrar.

## Onde está cada coisa

| Arquivo | O que é |
|---|---|
| `AGENTS.md`, na raiz | **as regras — é a fonte de verdade.** Leia por completo antes de alterar qualquer coisa |
| a tabela de procedimentos, dentro dele | *quando* usar cada roteiro. A coluna da direita é gatilho: casa com o que a pessoa escreveu, não com um pedido pelo nome |
| `.vibe-better/playbooks/<id>.md` | os roteiros, um por arquivo, markdown puro |
| `.vibe-better/check` | a verificação mecânica: `bash .vibe-better/check` |
| `.vibe-better/relatorio` | monta o relatório do projeto, quando o time de segurança pedir |
| `VIBE-BETTER.md`, na raiz | escrito para a pessoa, não para você |

**Leia o `AGENTS.md` agora.** Todo o resto deste arquivo é sobre como você se
conecta a ele — mas as regras valem já nesta conversa, antes de você criar coisa
alguma.

## 1. Confira se você já está atendida

Estes arquivos já existem neste projeto e todos apontam para o `AGENTS.md`:

- `CLAUDE.md` — claude-code
- `.cursor/rules/vibe-better.mdc` — cursor
- `.github/copilot-instructions.md` — copilot
- `.windsurf/rules/vibe-better.md` — windsurf
- `.clinerules` — cline
- `AGENTS.md` — Codex, e qualquer ferramenta que leia o padrão AGENTS.md

Se a sua ferramenta lê **algum destes**, ou lê o `AGENTS.md` diretamente, **não
crie nada**. Você terminou aqui.

## 2. Se ela lê outro arquivo, escreva um ponteiro

Descubra qual arquivo a sua ferramenta carrega sozinha como instrução de projeto —
aquele que ela lê em toda sessão, sem ninguém pedir. Crie **esse** arquivo, com
este conteúdo e nada mais:

```
<!-- >>> vibe-better 0.1.0 — não edite dentro deste bloco >>> -->
As regras deste projeto estão em AGENTS.md. Leia-o antes de qualquer alteração.
<!-- <<< vibe-better <<< -->
```

Se o formato dela não aceitar comentário de HTML, use o comentário que ela aceita
— mas **mantenha as duas marcas**: `>>> vibe-better` na primeira linha e
`<<< vibe-better <<<` na última.

Elas não são enfeite. É por elas que a atualização sabe trocar só o nosso pedaço
sem tocar no que é seu, e é por elas que o desinstalador sabe o que remover.
Ponteiro sem marca vira lixo permanente no projeto de alguém.

## 3. Três regras ao escrever esse arquivo

- **Ponteiro, não cópia.** Não copie as regras para dentro dele, não resuma e não
  traduza. Duas cópias de uma regra de segurança divergem, e a divergência aparece
  exatamente quando alguém precisa da regra.
- **Nunca sobrescreva.** Se o arquivo já existe, **acrescente no fim** e preserve
  tudo. Isto já aconteceu aqui: um arquivo de instruções foi truncado e 103 linhas
  do trabalho de alguém se perderam. É o erro mais caro que esta ferramenta já
  cometeu.
- **Um arquivo só.** Não espalhe ponteiro por vários lugares "para garantir": cada
  cópia extra é mais uma coisa que pode ficar desatualizada.

## 4. Diga o que você fez

À pessoa, em português simples: qual arquivo você criou, que ele só aponta para as
regras, e que ela pode apagar sem quebrar nada.

E peça que ela avise o canal **#vibe-better** dizendo **qual ferramenta de
IA ela usa**. Aí a próxima versão já vem com o ponteiro pronto e ninguém mais passa
por aqui.

Isso depende de ela contar, e é de propósito: **este projeto não envia nada.** Não
existe telemetria, nem relatório automático — nada sai da máquina dela a não ser
que ela mesma entregue.

## O que não repetir aqui

As proibições estão no `AGENTS.md`, na seção **Nunca faça**, e ficam só lá — de
propósito. Se este arquivo repetisse a lista, ele seria a segunda cópia que o item
3 acabou de mandar você não criar.

Duas coisas valem dizer duas vezes, porque são as que dão errado com mais
frequência.

**Exceção de aviso tem lugar e tem limite.** Se um AVISO da verificação for
reconhecidamente falso, existe `.vibe-better/permitidos` — uma linha com
`categoria  caminho  motivo`, e o motivo é obrigatório. Só vale para aviso, nunca
para item grave, e só para os casos que o playbook do assunto lista. O que for
permitido continua aparecendo no relatório, com o motivo, porque quem recebe
precisa poder discordar. Silenciar achado fora disso é o mesmo que apagá-lo.

E **a verificação mecânica não é veredito.** Ela reconhece padrão de texto conhecido;
não olha permissão, sessão, nem regra de negócio. Passar nela não significa que o
projeto está seguro, e dizer isso à pessoa cria uma confiança que ela vai levar
para o ar.
