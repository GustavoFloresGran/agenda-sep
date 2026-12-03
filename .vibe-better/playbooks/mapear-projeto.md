# Criar ou refazer o mapa do projeto

Produz o `CODEMAP.md` da raiz. Rode isto quando o mapa não existe, quando ele
não bate mais com o projeto, ou depois de uma mudança grande.

O mapa serve para duas coisas ao mesmo tempo: a pessoa entender o próprio
projeto, e a IA localizar código sem varrer tudo de novo a cada conversa. Se ele
não servir às duas, está errado.

## Passos

0. **Se o `CODEMAP.md` já existe, leia-o inteiro ANTES de escrever qualquer coisa.**

   Este playbook também dispara com "o que tem nesse projeto?", que é pedido de
   **leitura** — e aí escrever por cima é a pior resposta possível.

   Separe o que está lá em duas partes:

   - o que **dá** para re-derivar do código: lista de arquivos, como rodar, modelo
     de dados. Isto você pode reescrever à vontade;
   - o que **não dá**: decisão tomada de propósito, armadilha que já custou caro,
     motivo de algo parecer errado e estar certo, número que alguém mediu. Isto
     você **preserva** — reescrever o mapa nunca é motivo para apagá-lo, e é a
     única parte que ninguém recupera.

   Se concluir que algo da segunda parte precisa sair, diga qual e por quê na
   entrega. Não remova em silêncio.

1. **Levante o que existe.** Liste os arquivos do projeto, ignorando
   `node_modules/`, `vendor/`, `dist/`, `build/` e `.vibe-better/`. Se sobrarem
   dezenas de arquivos, agrupe por pasta em vez de listar um por um.

2. **Descubra por onde o projeto começa.** Qual arquivo roda primeiro:
   `index.html`, `main.js`, `app.py`, `package.json` → campo `scripts`. É a
   primeira coisa que alguém precisa saber e quase nunca é óbvia.

3. **Descubra como rodar e como publicar.** O comando exato. Teste se ele
   funciona antes de escrever: comando errado no mapa custa mais caro que
   comando ausente.

4. **Para cada arquivo ou pasta, escreva uma linha do que ele faz.** Em
   português, em termos do que aquilo resolve — "tela de matrícula", "envia o
   e-mail de confirmação" — não em termos técnicos do arquivo.

5. **Localize as quatro coisas que sempre se procura depois.** Onde ficam as
   configurações e variáveis de ambiente; por onde entram dados de fora
   (formulário, upload, webhook, API); onde está o login e o controle de acesso;
   e onde os dados são gravados (banco, coleção, planilha, arquivo).

6. **Descreva o modelo de dados em uma linha por entidade.** Nome e para que
   serve — "`alunos`: cadastro, um documento por matrícula". Sem lista de campos:
   campo muda, e a lista vira mentira.

7. **Anote o que é intencional e parece errado.** Se houver decisão estranha de
   propósito, registre com o motivo. É o que impede a próxima IA (ou pessoa) de
   "consertar" e quebrar.

8. **Escreva o arquivo — somando ao que já havia, não no lugar dele.** A estrutura
   abaixo é para um mapa que está nascendo; num que já existe, encaixe o que
   levantou na organização que ele já tem, em vez de trocar a organização dele.

   Sugestão de estrutura:

   ```markdown
   # Mapa do projeto <nome>

   ## O que este projeto faz
   Um parágrafo, em português comum.

   ## Como rodar
   Comando testado.

   ## Onde está cada coisa
   | Arquivo ou pasta | Para que serve |

   ## Configuração e dados
   Variáveis de ambiente · por onde entram dados de fora · onde grava · login.

   ## Decisões que parecem estranhas e são de propósito
   ```

9. **Confirme cada caminho citado.** Todo arquivo e pasta mencionado precisa
   existir de fato. Um mapa com caminho inventado é pior que nenhum mapa. Se você
   não conseguiu confirmar algo, escreva no mapa que não confirmou.

10. **Não descreva o que você não leu.** Se um arquivo ficou de fora, diga na
    entrega quais foram e por quê — nunca preencha por suposição a partir do
    nome do arquivo.

## Como relatar

Diga em quantos arquivos o mapa se baseia, quais ficaram de fora, e o que você
descobriu que a pessoa provavelmente não sabia sobre o próprio projeto — essa
última parte é a mais útil da tarefa.

Lembre também que, daqui para frente, o mapa precisa ser atualizado junto com as
mudanças, e que você fará isso automaticamente.
