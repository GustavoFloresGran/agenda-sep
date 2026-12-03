## Quando algo não funciona

O pedido vai chegar assim: *"não está funcionando"*, *"deu erro"*, *"a tela ficou
branca"*. E a tentação é começar a mexer no que parece provável.

**Não mexa ainda.** Trocar coisas até parar de dar erro tem dois problemas: costuma
esconder o defeito em vez de resolver — ele volta na semana seguinte, e aí ninguém
liga uma coisa à outra — e mexe em código que estava certo, criando um problema
novo em cima do antigo.

Este roteiro é mais lento nos primeiros dez minutos e mais rápido no total.

### 1. Descubra o que "não funciona" quer dizer

Quem não é desenvolvedor descreve o **efeito**, não o erro. Pergunte:

- **O que você fez, exatamente?** Passo a passo, do começo.
- **O que você esperava que acontecesse?**
- **O que aconteceu em vez disso?**
- **Apareceu alguma mensagem na tela?** Se sim, peça o texto exato — ou uma foto da
  tela. "Deu um erro" e a mensagem de verdade são coisas diferentes.
- **Funcionava antes?** Se sim, **o que mudou desde então?** Esta é a pergunta que
  mais resolve, e a que ninguém faz.

### 2. Reproduza antes de consertar

Faça você mesmo o que a pessoa descreveu, e veja o problema acontecer.

**Se você não conseguir reproduzir, diga isso** em vez de consertar no escuro.
Problema que você não viu acontecer é problema que você não sabe se resolveu — e
"acho que arrumei" é pior que "não consegui reproduzir", porque a pessoa vai
confiar.

Quando não reproduzir, peça o que falta: em que navegador, em que computador, com
qual login, com quais dados.

### 3. Leia a mensagem inteira, do começo

A parte útil quase nunca é a última linha. Procure:

- o **primeiro** erro, não o último — os seguintes costumam ser consequência;
- o nome de arquivo e o número de linha;
- a palavra que aparece onde você não esperava (um endereço, um nome de campo, um
  valor vazio).

### 4. Forme uma explicação, e diga qual é

Antes de alterar qualquer coisa, escreva em uma frase: *"acho que acontece porque
X"*. Diga isso à pessoa.

Serve para duas coisas. Se você não consegue formular a frase, ainda não entendeu o
problema — e vai mexer no escuro. E se a explicação estiver errada, alguém pode
corrigir você antes de o código mudar.

### 5. Mude UMA coisa, e confira

Uma alteração por vez, e testa. Se não resolveu, **desfaça** antes de tentar a
próxima.

Mudar três coisas juntas e ver funcionar não diz qual delas era o problema — e as
outras duas ficam ali, alterando um código que estava certo, esperando para virar o
próximo defeito.

### 6. Confirme que resolveu, e por quê

Repita o passo a passo do item 1 e mostre que agora funciona.

Depois explique em português simples: qual era a causa, o que você mudou, e se isso
pode ter afetado outra coisa. Se não tiver certeza de que a causa era aquela, diga
que não tem.

### 7. Se o problema envolvia dado ou acesso, verifique

Erro de permissão, de login ou de banco costuma ter irmão. Rode
`bash .vibe-better/check` e siga o procedimento que ele indicar.

### As frases que significam "pare"

Se você se pegar pensando alguma destas, volte ao item 1:

| O pensamento | O que ele esconde |
|---|---|
| "Vou só tentar isso rápido" | Você não formou uma explicação ainda |
| "Provavelmente é o cache" | Talvez seja. Confira antes de afirmar |
| "Vou desativar essa parte por enquanto" | Isso vira permanente, e ninguém lembra |
| "Funcionou, não sei por quê" | Então não está resolvido, está adormecido |
| "Vou reinstalar tudo" | Some com o problema e com a informação sobre ele |
| "É mais rápido reescrever" | Talvez. Mas você reescreve o defeito também, se não entendeu |
