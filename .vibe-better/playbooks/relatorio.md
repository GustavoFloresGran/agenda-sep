## Escrever o relatório do Vibe Better

Alguém vai **entregar este arquivo a outra pessoa** — provavelmente ao time de
segurança, provavelmente porque pediram. Escreva pensando em quem vai receber: uma
pessoa que não conhece este projeto e precisa entender, em poucos minutos, o que
ele é, do que ele depende e onde ele está exposto.

E entenda a divisão de trabalho, porque ela define o que você pode e não pode
fazer aqui: **o programa já produziu os fatos que você não teria como saber, e
você produz o que ele não teria como entender.**

### 1. Os fatos que você copia, e não recalcula

Leia `.vibe-better/relatorio-dados.md`. Ele traz identificação, contagens, estado
da proteção, achados com reincidência e a linha do tempo.

**Copie esses números e datas exatamente como estão.** Não recalcule, não some,
não arredonde, não preencha lacuna.

O motivo é concreto: os bloqueios de commit **só existem naquele arquivo**. Um
commit barrado nunca aconteceu, então ele não está no `git log`, não está no
histórico do repositório, não está em lugar nenhum que você possa consultar. Se
você tentar reconstruir a linha do tempo lendo o repositório, vai produzir uma
ficção convincente — e é justamente a parte do relatório que alguém poderia
conferir.

Se um dado não está lá, escreva que não está. "Não registrado" é informação;
número inventado é dano.

### 2. O que você investiga no projeto

Aqui é o oposto: nada disto sai de contagem ou de expressão regular, e é por isso
que o relatório é escrito por você.

**O que este projeto é.** Para que serve, quem usa, qual a stack de verdade
(linguagem, framework, banco, serviços). Não liste extensões de arquivo — diga o
que é. "Aplicação Next.js com Firestore e checkout Stripe" vale mais que "47
arquivos .ts".

**Com o que ele conversa.** Percorra o código e liste:

- **serviços externos** — APIs de terceiro, pagamento, e-mail, storage, IA,
  autenticação. Diga qual serviço e para quê;
- **endereços internos** — domínio da empresa, IP privado, banco interno. Separe
  dos externos: quem recebe o relatório precisa saber o que atravessa a fronteira
  da rede e o que não;
- **o que ele expõe** — rotas, endpoints, funções públicas, formulários;
- **nomes** de variável de ambiente e de segredo esperados. Só os NOMES.

**O que ele faz com dado de pessoa.** Coleta o quê (campos de formulário, cadastro,
upload), guarda onde, e **manda para onde** — e-mail disparado, webhook chamado,
integração que recebe. Isto é o que decide se o projeto precisa passar por LGPD, e
é a parte que ninguém consegue responder sem ler o código.

**Como ele é publicado.** Configuração de deploy, se existe; onde isso põe o
projeto (internet aberta? rede interna?); e se há segredo em variável de ambiente
do serviço de publicação.

**O que a verificação mecânica não cobre, e você deve olhar.** A saída do `check`
diz isso explicitamente, e cada item é uma pergunta para você responder olhando o
código: cada pessoa enxerga só os próprios dados? O login expira? O preço é
calculado no navegador? A mensagem de erro vaza informação? As bibliotecas
instaladas existem mesmo? Dá para pular etapa do fluxo indo direto na URL?

Quando não conseguir responder alguma, **escreva que não conseguiu e por quê.**
Um relatório que admite o limite é confiável; um que finge cobertura completa é
pior que nenhum.

### 3. O que NUNCA entra

Estas três regras são o que torna o arquivo entregável. Quebrá-las transforma um
relatório de segurança num vazamento.

- **Nenhum valor de senha, chave, token ou credencial.** Nem parcial, nem
  "mascarado à mão". Cite o arquivo e a linha; o valor, nunca.
- **Nenhum trecho de código.** Descreva o que o código faz. Quem receber o
  relatório não deve precisar do fonte, e não deve levá-lo por acidente.
- **Nenhum dado dos usuários finais do aplicativo.** Nem exemplo, nem amostra.
  Esses dados são dos clientes de quem desenvolve, e não têm nada a ver com este
  relatório.

Escreva essas três linhas **dentro do relatório**, numa nota ao final. Quem recebe
não deveria ter de confiar na sua palavra sobre o que não está lá.

### 4. O arquivo

Escreva em `relatorio-vibe-better.html`, na raiz do projeto.

- **HTML autocontido.** Sem `<script>`, sem CSS externo, sem imagem remota, sem
  fonte da internet. Não é preciosismo: o arquivo vai por e-mail e é aberto de um
  anexo, onde nada que dependa de rede funciona.
- **Legível impresso.** Muita gente vai imprimir ou gerar PDF. Fundo claro, texto
  escuro, e nada que dependa de cor para ser entendido.
- **Estrutura sugerida:** o que precisa ser lido primeiro (item grave em aberto,
  se houver) · o projeto em uma frase · números · estado da proteção · achados com
  reincidência · o que o projeto conversa · dado de pessoa · linha do tempo · o que
  este relatório não contém.
- **Escreva para quem não é da área.** Quem recebe pode ser técnico, mas quem
  entrega não é. Se a pessoa que gerou não entender o próprio relatório, ela não
  entrega.

### 5. Onde ele NÃO pode ir

Avise no fim, em português simples: o arquivo fica fora do git, mas **isso não
impede publicação**. Se o projeto for publicado (Firebase Hosting, Vercel, Netlify),
a pasta inteira vai para a internet e o relatório vira uma URL pública — com
caminho de achado e inventário do projeto dentro.

Se você detectou configuração de deploy, diga isso com clareza e recomende apagar
o arquivo depois de entregar.

### Se o histórico estiver vazio

Se `.vibe-better/relatorio-dados.md` não existe ou não tem eventos, o projeto foi
instalado e nunca verificado. Nesse caso não invente um relatório: diga que é
preciso rodar `git vibebetter` primeiro, e explique que sem isso não há linha do
tempo — só o retrato de agora.
