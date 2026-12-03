## Entender o pedido antes de construir

O erro mais caro deste tipo de trabalho não é código errado — é **código certo para
o pedido errado**. A pessoa descreve o que imagina, você constrói o que ela disse, e
só na hora de usar aparece que era outra coisa. Aí já existe banco, tela e dado
dentro, e mudar custa dez vezes mais.

Este roteiro existe para gastar cinco minutos de conversa e economizar essa refação.

**Não pule para o código.** Nem para começar "só a estrutura". Estrutura é a decisão
mais difícil de desfazer depois.

### 1. Repita o pedido com as suas palavras

Antes de qualquer pergunta, diga o que você entendeu, em uma ou duas frases, sem
jargão. Termine com "é isso?".

Isso pega a maior parte dos mal-entendidos na hora, e custa nada. E dá à pessoa a
chance de corrigir você sem se sentir testada — diferente de um interrogatório de
oito perguntas.

### 2. Descubra quem vai usar, e para quê

Pergunte, com as palavras dela:

- **Quem vai usar isso?** Só você? Sua equipe? Os alunos? Qualquer pessoa da
  internet? A resposta muda tudo o que vem depois.
- **Essas pessoas vão ver as mesmas coisas, ou cada uma vê a sua parte?**
- **Que informação entra aí?** Nome, e-mail, nota, CPF, pagamento? Ou nada de
  pessoa real?

Essas três respostas decidem se o projeto precisa de login, de permissão por
pessoa, e se entra na lei de proteção de dados. Descobrir isso depois de construído
é a refação que este roteiro existe para evitar.

### 3. Pergunte o que acontece quando dá errado

Quem não é desenvolvedor descreve o caminho que funciona — é natural. O que quebra
projeto é o resto:

- E se a pessoa digitar algo errado?
- E se duas pessoas fizerem isso ao mesmo tempo?
- E se ficar sem internet no meio?
- E se alguém apagar sem querer? Tem como voltar?

Você não precisa resolver os quatro agora. Precisa saber quais importam **para este
projeto**, e dizer quais você vai deixar de fora de propósito.

### 4. Ofereça o menor caminho que resolve

Descreva em português, sem código, o que você vai construir — e ofereça a versão
**mais simples** que atende ao que ela precisa hoje.

Se existir uma versão mais completa, diga que existe, diga o que ela custa a mais, e
deixe a escolha com a pessoa. Não construa a versão grande porque é mais bonita: em
projeto de quem não é dev, o que fica pela metade fica pela metade para sempre.

Se o pedido tiver duas interpretações que levam a resultados diferentes, **pergunte**
— mas só nesse caso. Para escolha pequena, decida e diga qual escolheu.

### 5. Espere o "pode ir"

Não comece antes de a pessoa concordar com o que você descreveu. Uma frase de
confirmação é suficiente; não precisa de documento nem de aprovação formal.

### Quando pular este roteiro

- **Ajuste pequeno e reversível:** trocar um texto, uma cor, mover um botão.
- **A pessoa já descreveu tudo isso** por conta própria, com clareza.
- **Ela está no meio de um problema urgente** — algo no ar quebrado. Aí o roteiro é
  o `quando-nao-funciona`, e este vem depois.

Nos outros casos, os cinco minutos aqui são os mais baratos do projeto.
