## Provar que funciona, de um jeito que dá para repetir

Hoje "está funcionando" quer dizer *"eu abri, cliquei e pareceu certo"*. É a única
forma de conferência que existe num projeto assim — e ela tem três furos que
aparecem sempre:

- **não se repete.** Na próxima mudança, ninguém clica tudo de novo;
- **não cobre o que ninguém pensou em clicar** — e é aí que mora o problema;
- **não protege o que já estava pronto.** A alteração de hoje quebra a tela do mês
  passado, e a descoberta vem de quem usa.

O que resolve é um teste automático: um arquivo que **você** escreve e que a pessoa
pode rodar quantas vezes quiser, sem entender de código. É o que transforma "acho
que está ok" em "rodei e passou".

**Quem escreve é você.** A pessoa não precisa aprender a escrever teste — precisa
poder rodar.

### 1. Antes de mudar o código, escreva a verificação

Esta ordem parece burocracia e é o ponto todo.

Teste escrito **depois** é você conferindo o seu próprio trabalho: ele nasce
passando, porque foi escrito olhando o que você acabou de construir. Ele confirma o
que existe, não o que foi pedido.

Teste escrito **antes** descreve o que a pessoa pediu, e **falha** — porque o que
ele espera ainda não existe. Aí você tem uma prova de duas pontas: falhava antes,
passa depois. Sem isso, você não sabe se o teste testa alguma coisa.

Diga à pessoa, em uma linha, o que o teste vai verificar. Em português, sem código:
*"vou escrever uma verificação de que só o professor consegue abrir as notas"*. Se
ela disser "não é isso", você economizou a implementação inteira.

### 2. Veja o teste falhar

Rode. Ele tem de falhar, e por **falta do que foi pedido** — não por erro de
digitação nem por arquivo que não existe.

Teste que passa na primeira execução, antes de você escrever o código, não está
testando nada. Isso acontece mais do que parece, e é sempre por um destes motivos:
ele verifica algo que já existia, ou não verifica nada.

### 3. Escreva o mínimo que faz passar

Só o suficiente. Não aproveite a viagem para melhorar outras coisas: se o teste
passar por causa de outra alteração, você perde a informação de qual mudança
resolveu.

### 4. Rode tudo, não só o teste novo

O teste novo passando prova que o pedido foi atendido. Os antigos passando provam
que **você não quebrou o que já funcionava** — e essa é a parte que ninguém confere
manualmente, porque exigiria reclicar o projeto inteiro.

Se um teste antigo falhar, pare. Não o altere para passar: ele está avisando de algo
real. Um teste ajustado para acomodar código novo deixa de proteger o que protegia.

### 5. Ensine a pessoa a rodar

Termine dizendo o comando, uma linha só, e o que ela deve esperar ver. Algo como:

```
npm test
```

E diga o que significa: *"se aparecer tudo verde, o que a gente combinou continua
funcionando. Se aparecer vermelho, algo quebrou — me manda essa tela."*

Isso é o que faz o teste valer para além desta conversa. Um teste que só você sabe
rodar morre na próxima sessão.

### Onde não vale o esforço

Seja honesto sobre isso, senão o roteiro vira ritual:

- **texto, cor, espaçamento, posição de botão.** O olho confere melhor e mais
  rápido, e teste de aparência quebra a cada ajuste sem indicar defeito nenhum;
- **experimento que vai ser jogado fora** em uma hora;
- **projeto que ainda não tem forma** — quando o pedido muda a cada dez minutos, o
  teste envelhece antes de servir. Aí use o `entender-antes-de-construir` primeiro.

Onde vale sempre: **dinheiro, permissão, dado de pessoa e cálculo**. São os quatro
lugares em que o erro é silencioso e caro — e os três primeiros são exatamente o
que este projeto existe para proteger.

### Se o projeto não tem testes hoje

Não pare para criar teste de tudo: isso não termina, e a pessoa desiste no meio.

Comece pelo que você está mexendo agora. Um teste que cobre a alteração de hoje vale
mais que um plano de cobrir o projeto inteiro — e, alteração após alteração, a rede
cresce onde o risco realmente está.
