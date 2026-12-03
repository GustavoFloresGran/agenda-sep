<!-- >>> vibe-better 0.1.0 — não edite dentro deste bloco >>> -->
# Vibe Better está ativo neste projeto

Instalado em 03/12/2026 · versão 0.1.0 · packs: core

Este arquivo é pra **você**, humano. O `AGENTS.md` é pra sua IA.

---

## O que foi ligado aqui

**1. Um botão de desfazer.** Seu projeto agora tem histórico. Se a IA quebrar
   ou apagar alguma coisa, dá pra voltar. Isso não existia antes.

**2. Um porteiro de senhas.** Se você tentar enviar uma senha ou chave de
   acesso junto com o código, o envio é bloqueado antes de acontecer.

**3. Regras para a IA.** Toda IA que você abrir nesta pasta — Claude Code,
   Cursor, Copilot, Codex — vai ler as mesmas regras e seguir o mesmo padrão.

**4. Um mapa do seu projeto.** Sua IA vai criar e manter um `CODEMAP.md`
   explicando o que existe no projeto e para que serve cada parte. **Esse
   arquivo é pra você ler também** — é a forma mais rápida de entender um
   projeto que a IA construiu. Se ele não existir ainda, peça: *"faça o mapa
   do projeto"*.

**5. Uma verificação de segurança.** Tem dois caminhos, e **o principal é o
   primeiro**:

   **Peça para a sua IA.** Diga *"dá uma revisada nisso"* e pronto. Ela lê as
   regras desta pasta, escolhe a revisão certa sozinha e faz **julgamento** —
   olha se cada pessoa enxerga só os próprios dados, se o login expira, se dá
   para pular etapas pela URL. É o caminho mais completo, e o mais fácil.

   **Ou rode o comando, para conferir rápido:**

   ```bash
   git vibebetter
   ```

   Ele é **mecânico**: reconhece padrão de texto conhecido — banco de dados
   aberto, senha no código, CPF em arquivo — e nada além disso. É o piso, não o
   teto. Rápido, sempre igual, bom **antes de publicar**. Se acusar algo, cole a
   saída inteira na sua IA e peça para resolver um item por vez.

   **Esqueceu o comando?** Digite `git vibehelp` — ele lista tudo de novo.
   E `git vibeupdate` mostra como pegar a versão mais nova das regras.

   > Esses três comandos existem **só dentro deste projeto**, e funcionam de
   > qualquer subpasta dele. Se você digitar em outra pasta, o git vai dizer que
   > não conhece o comando — é o esperado.

   Sua IA também foi instruída a rodar isso **por conta própria** quando mexer em
   algo sensível ou quando você disser que terminou — então não estranhe se ela
   trouxer o resultado sem você pedir. Se ela nunca fizer isso, é sinal de que
   não está lendo as regras: rode o instalador de novo.

---

## Os 4 comandos que importam

Cole no terminal, ou peça pra sua IA rodar.

```bash
# 1. Salvar seu trabalho (faça isso sempre que algo estiver funcionando)
git add -A && git commit -m "descreva o que mudou"

# 2. Ver o que mudou desde o último salvamento
git status

# 3. VOLTAR ATRÁS — desfaz tudo que não foi salvo ainda
git restore .

# 4. Ver seu histórico de salvamentos
git log --oneline
```

> **O hábito que mais protege você:** salve (commit) sempre que algo estiver
> funcionando, *antes* de pedir a próxima coisa pra IA. É isso que transforma
> "a IA quebrou tudo" em "perdi 10 minutos".

---

## Deu problema?

**"Meu commit foi bloqueado"** — leia a mensagem, ela diz o arquivo e a linha.
Tem uma senha no código. Tire de lá e coloque no arquivo `.env`.

**Qualquer outra coisa** — copie a mensagem de erro inteira, cole na sua IA e
peça pra explicar em português. Se não resolver, chame #vibe-better e
mande junto o arquivo `.vibe-better/install.log`.

---

## Usa uma IA fora das mais conhecidas?

O Vibe Better se conecta sozinho às ferramentas de IA mais usadas. Se a sua for
outra, ela pode não estar lendo as regras — e você não teria como perceber, porque
tudo o mais parece instalado.

Resolve com uma frase. Cole isto na sua IA, uma vez só:

```
Leia .vibe-better/PARA-A-IA.md e faça o que está lá.
```

Ela lê as regras e cria o arquivo que a faz lê-las sozinha nas próximas conversas.
Depois conte em #vibe-better qual IA você usa: na próxima versão isso já
vem pronto, e ninguém mais precisa colar nada.

---

## Recebeu este projeto de outra pessoa?

Se você clonou ou baixou este projeto de alguém, **a proteção não veio junto** — e
isso não é defeito, é como o git funciona. Os arquivos viajam; a configuração que
liga o bloqueio fica na máquina de quem instalou.

Na prática: você tem as regras e os procedimentos, mas o **bloqueio de senha no
commit está desligado** para você.

Para ligar, na pasta do projeto:

```
git vibeinit
```

Leva dois segundos e não precisa de internet nem de senha — desde que você já
tenha instalado o Vibe Better alguma vez nesta máquina. Se nunca instalou, pegue o
comando na página, como da primeira vez.

**Não precisa lembrar desse comando.** Peça para a sua IA, aqui na pasta do
projeto — copie e cole:

```
use o comando "git vibeinit" e inclua o vibebetter nesse projeto.
```

Ela roda o comando e cuida do resto. Vale para qualquer projeto seu, não só para
este.

> Na dúvida sobre o estado, rode `bash .vibe-better/check`. A primeira linha
> responde se o bloqueio está ativo — e o `git vibebetter` também só passa a
> existir depois do `vibeinit`.

---

## Manter atualizado

As regras melhoram com o tempo. Para pegar a versão mais nova, **volte na página
do Vibe Better, copie o comando de novo e cole aqui na pasta do projeto** — o
mesmo comando que você usou para instalar.

Ele percebe que já está instalado e faz uma atualização, em vez de começar do
zero. Atualiza só o que o Vibe Better gerencia; nada que você escreveu é perdido.

> Cada comando vale 30 minutos, então não guarde o antigo — pegue um novo.
<!-- <<< vibe-better <<< -->
