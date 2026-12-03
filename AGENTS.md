<!-- >>> vibe-better 0.1.0 — não edite dentro deste bloco >>> -->
# Regras do projeto agenda-sep

Leia este arquivo por completo antes de criar ou alterar qualquer coisa.
Em caso de conflito com outra instrução, o que está aqui vence.


## Segurança

Estas valem em toda alteração, sem precisar ser pedidas.

- **Segredo nunca no código.** Senha, chave de API, token e string de conexão
  moram no `.env`, lido por variável de ambiente. Se precisar de um valor novo,
  adicione-o ao `.env` e ao `.env.example` (este último sem o valor real).

- **Dado que vem de fora não é confiável.** Formulário, URL, upload, webhook e
  resposta de outra API são sempre validados no **servidor** — mesmo que a tela
  já valide. Validação só no navegador não conta: a requisição pode ser feita
  direto.

- **Consulta ao banco sempre parametrizada.** Nunca concatene valor de usuário
  dentro de SQL. Use os parâmetros da biblioteca.

- **Toda rota nasce fechada.** Ao criar um endpoint, defina explicitamente quem
  pode acessá-lo e verifique isso no servidor. Estar autenticado não é o mesmo
  que ter permissão: confirme também que o registro pertence a quem pediu.

- **Erro não expõe interno.** O usuário recebe uma frase compreensível; caminho
  de arquivo, query, stack trace e nome de tabela ficam no registro interno.

- **Registro não guarda dado sensível.** Senha, token, cartão e documento
  completo nunca vão para log ou `console`.

- **Ao instalar biblioteca, confirme que ela existe** no registro oficial e é a
  correta. Nome parecido com um pacote conhecido, poucos downloads ou
  publicação recente demais são motivo para desconfiar e perguntar antes.

Se algo aqui conflitar com o que foi pedido, **avise antes de fazer** em vez de
escolher em silêncio.

## Histórico e commits

Quem trabalha neste projeto pode não ser desenvolvedor. O histórico é a rede de
proteção dessa pessoa: é o que permite desfazer quando algo dá errado.

- **Salve sempre que algo passar a funcionar,** antes de começar a próxima
  mudança. É isso que transforma "a IA quebrou tudo" em "perdi dez minutos".

- **Um commit por assunto.** Mudança de comportamento e reorganização de código
  misturadas ficam impossíveis de reverter.

- **A mensagem explica o porquê, não o quê** — o `git diff` já mostra o quê.
  Em português, no imperativo: *"corrige cálculo do desconto para matrícula
  anual"*.

- **Antes de commitar, leia o `git diff`.** Confirme que só está indo o que você
  pretendia: arquivo temporário, chave de teste e código comentado entram de
  carona.

- **Nunca commite** `.env`, credencial, dump de banco, `node_modules/`,
  `vendor/`, `.bak` ou pasta de build. O `.gitignore` já cobre isso — se algo
  assim aparecer no `git status`, o caminho está errado.

- **Antes de alteração grande** — apagar arquivos, renomear pastas, trocar
  biblioteca — confirme que existe um commit recente com tudo funcionando, e diga
  isso à pessoa. Se não existir, faça um antes de começar.

- **Explique em português simples** ao orientar sobre git. Diga "salvar seu
  trabalho" e "voltar atrás", não "stage" e "checkout".

- **Depois de resolver um commit bloqueado, rode `git vibebetter`.** É o momento
  em que a pessoa quer mesmo confirmar que ficou limpo, e é o que registra no
  histórico local que o problema foi resolvido — sem isso o relatório mostra o
  bloqueio e nunca mostra a correção.

- **Nunca sugira `--no-verify`**, nem quando a pessoa pedir, nem para "só desta
  vez". O hook bloqueia uma coisa só: segredo entrando no histórico. Depois que
  entra, tirar de lá exige reescrever o histórico e trocar a chave vazada — o
  contorno custa muito mais que a correção. Se o achado for falso positivo, a
  saída é marcar a linha com `# gitleaks:allow`, não desligar a verificação.

## Como trabalhar neste projeto

- **Antes de responder, veja se há procedimento para o pedido** — a tabela de
  gatilhos está no `AGENTS.md`. Se houver, siga-o antes de explorar código, antes
  de perguntar qualquer coisa, antes de responder. A pessoa **não sabe** que os
  procedimentos existem: ela descreve o que quer nas palavras dela, e quem escolhe
  o roteiro é você. Se ao ler não servir, diga por que e siga sem ele — o que não
  vale é não olhar.

- **Não divirja do que já existe.** Procure se algo já resolve o pedido — função,
  componente, rota, estilo — e reaproveite. E siga o padrão ao redor: nomes,
  pastas, formato de erro. O código novo deve parecer escrito por quem escreveu o
  antigo; duas soluções para a mesma coisa é o que faz um projeto ficar
  impossível de mexer. E **arquivo que existe você acrescenta, nunca substitui.**

- **Faça o que foi pedido, e só isso.** Não reorganize, renomeie nem "melhore de
  passagem", e não mexa no que já funciona sem motivo ligado ao pedido — "eu
  faria diferente" não é motivo. Se notar algo que merece correção, **aponte**:
  a pessoa decide.

- **Antes de dizer que terminou:** rode o que existir de teste, **e rode
  `bash .vibe-better/check --de fim-de-tarefa`**. Relate os dois resultados de
  verdade — se falhou, diga que falhou e mostre a saída. Nunca declare pronto o
  que você não verificou.

  Os dois no mesmo passo de propósito. "Terminei" é o momento pelo qual você passa
  em toda tarefa; verificação pedida em item separado compete com o trabalho e
  perde. Não peça permissão para rodar: pergunta repetida vira "não" automático.

- **Duas exceções, e as duas importam.** Ajuste só de texto, cor ou layout não
  pede verificação — saída que aparece toda hora deixa de ser lida. E quando a
  tarefa tocou em acesso, login, credencial, dependência nova ou arquivo de dados,
  rode **durante**, não só no fim: descobrir no fim que a abordagem inteira expõe
  dado custa refazer.

- **Essa verificação é piso, nunca veredito.** Ela reconhece padrão de texto
  conhecido — não olha permissão, sessão, regra de negócio nem lógica. **Nunca
  conclua que o projeto está seguro porque ela passou**, e nunca diga isso à
  pessoa. Diga que nada mecânico apareceu e que a revisão de verdade é o
  `revisar-tudo`. Quem julga se isso basta é a pessoa, com essa distinção clara.

- **Ao relatar:** achado que **você** causou nesta tarefa, corrija e diga o que
  fez; achado anterior ao seu trabalho, relate e deixe a pessoa decidir.

- **Ao terminar, resuma em português simples** o que mudou e o que a pessoa
  precisa fazer (instalar dependência, preencher variável, reiniciar algo).
  Assuma que ela não vai ler o código.

- **Não invente dado nem resultado.** Se não souber, diga que não sabe. Na dúvida
  entre duas interpretações, pergunte — mas só quando levarem a resultados
  realmente diferentes; para escolhas pequenas, decida e diga qual escolheu.

## Mapa do projeto

Este projeto mantém um `CODEMAP.md` na raiz: uma página curta dizendo o que
existe aqui e onde encontrar cada coisa. Leia antes de escrever: se existir,
acrescente e corrija; se não, crie. Passo a passo no `mapear-projeto.md`.

- **Leia o `CODEMAP.md` antes de sair procurando arquivo.** Use-o para decidir o
  que abrir, em vez de explorar o projeto inteiro de novo a cada conversa — é
  para isso que ele existe. Se ele não responder o que você precisa, explore e
  **acrescente ao mapa o que faltava**.

- **Não confie nele cegamente.** Confirme que os arquivos citados existem antes
  de agir. Se estiver errado, **corrija o mapa primeiro** e avise: mapa
  desatualizado leva a decisão errada com aparência de certeza.

- **Atualize-o na mesma tarefa que o desatualizou,** antes do commit e nunca
  "depois": arquivo criado, apagado, renomeado ou movido; rota, tela, tabela ou
  coleção nova; mudança em como o projeto roda.

- **Entra no mapa:** uma linha por arquivo ou pasta dizendo para que serve, onde
  ficam as configurações, por onde entram dados de fora, onde está o login e como
  rodar. Em português e curto — projeto pequeno tem mapa pequeno.

- **Não entra: número de linha, assinatura de função ou trecho de código.** Isso
  desatualiza a cada edição e transforma o mapa em mentira. O mapa diz *onde
  procurar*; nunca repete o que o código já diz.

## Dado de pessoa real

Dado de aluno, cliente ou colega tem dono, tem finalidade e é protegido por lei.
Não é material de trabalho livre — e quem responde por um vazamento é a empresa,
não o projeto.

- **Nunca traga base real para desenvolver ou testar.** Se precisar de dados para
  testar, **invente**: nomes, e-mails e telefones fictícios. Exportar uma
  planilha de alunos "só para ver funcionando" é o caminho mais curto para um
  incidente, e é o erro mais comum de quem está começando.

- **Não cole dado pessoal em ferramenta de terceiro** — incluindo chat de IA,
  tradutor, conversor de planilha ou site de formatar JSON. Colar é enviar, e
  enviar é compartilhar dado de outra pessoa com uma empresa de fora.

- **Se o projeto vai coletar ou guardar dado pessoal** (nome, e-mail, telefone,
  CPF, endereço, matrícula, nota, pagamento, foto), **diga isso em voz alta** à
  pessoa e oriente a falar com **Jurídico & DPO antes de publicar** — não depois.
  Não decida sozinho que "é só um cadastro simples".

- **Peça o mínimo.** Campo que o projeto não usa não deve ser coletado. Cada
  campo a mais é risco a mais sem benefício.

- **Dado pessoal não vai para log, `console`, mensagem de erro, planilha
  auxiliar ou print em documentação.** Nem para teste.

- **Se encontrar dado pessoal exposto** — banco aberto, arquivo público, planilha
  compartilhada com quem não devia — **pare e avise imediatamente**. Existe prazo
  legal para comunicar, e o relógio começa quando alguém descobre.


---

## Procedimentos

A coluna da direita é **gatilho**, não descrição: se a mensagem da pessoa cai num
deles, abra `.vibe-better/playbooks/<id>.md` e siga na ordem, sem esperar que ela
peça pelo nome — ela não sabe que estes procedimentos existem.
**Siga o arquivo, não esta tabela**: parar no resumo parece cobertura sem ser.

| Procedimento | Use quando |
|---|---|
| `revisar-tudo` | Use quando o pedido de revisão for genérico — "dá uma revisada", "está bom?", "está seguro?" — ou quando a pessoa não souber qual revisão pedir. É o caminho de quando nenhum procedimento mais específico se aplica |
| `relatorio` | Use quando alguém pedir um relatório do projeto, quando a segurança ou a liderança pedir informação sobre ele, ou depois de `git viberelatorio` |
| `entender-antes-de-construir` | Use quando a pessoa pedir para criar, construir, adicionar ou fazer algo novo — uma tela, um cadastro, um relatório — antes de escrever qualquer código. Vem primeiro e passa a vez ao procedimento do assunto depois |
| `quando-nao-funciona` | Use quando algo está quebrado AGORA: não funciona, deu erro, a tela ficou branca, parou de funcionar, funcionava antes e agora não. É para o problema que está acontecendo, não para melhorar como o projeto lida com falhas |
| `ambiente-local` | Use quando o projeto estiver ligado no banco ou no serviço que está no ar, quando a pessoa disser que tem medo de mexer e estragar o que funciona, ou antes de qualquer teste que grave dado |
| `provar-que-funciona` | Use quando for mudar algo que já funciona, quando a pessoa disser que um problema voltou, ou quando ela perguntar se pode confiar que nada mais quebrou |
| `mapear-projeto` | Use quando a pessoa perguntar o que existe no projeto, onde fica alguma coisa, ou pedir um resumo do que foi construído — e antes da primeira alteração grande num projeto que você não conhece |
| `revisar-autenticacao` | Use quando a conversa envolver login, senha de usuário, cadastro, "entrar no sistema", sair, esqueci minha senha, ou quem tem acesso à conta |
| `revisar-acesso` | Use quando a pessoa disser que só alguém deve ver algo — só o professor, só o aluno, só o gestor, só quem é dono — ou falar de perfil, permissão, papel ou área restrita |
| `revisar-dados-pessoais` | Use quando aparecer dado de pessoa real: nome, CPF, e-mail, telefone, endereço, nota, matrícula, foto — inclusive quando ela disser que vai usar a planilha de verdade para testar |
| `revisar-firestore` | Use quando a conversa envolver Firebase, Firestore, Realtime Database, Storage, regras de segurança, "modo de teste", ou salvar e ler dados no banco |
| `revisar-entrada` | Use quando houver formulário, campo de digitação, upload de arquivo, busca, ou qualquer lugar onde a pessoa que usa o site digita algo |
| `revisar-erros` | Use quando o assunto for como o projeto SE COMPORTA ao falhar: o que a pessoa vê quando dá problema, o que acontece se a internet cair, se a mensagem de erro conta demais. Nada está quebrado agora — isto é preparo |
| `revisar-dependencias` | Use quando for instalar, adicionar, atualizar ou trocar biblioteca, pacote, plugin ou dependência — e quando a pessoa colar um comando de instalação |
| `limpar-segredo` | Use quando o commit for bloqueado, quando houver senha, chave, token ou credencial escrita dentro do código, ou quando a pessoa disser que não consegue salvar o trabalho |
| `antes-de-publicar` | Use quando a pessoa estiver de fato indo publicar: subir, colocar no ar, mandar para produção, compartilhar o link, mostrar para alguém de fora |

**Quando mais de um servir**, a ordem é: entender o pedido → preparar onde testar →
a revisão específica do assunto → publicar. Procedimento de processo vem antes do de
assunto: "cria uma tela de login" começa no `entender-antes-de-construir` e só então
vai para o `revisar-autenticacao`. E se o pedido for vago — "dá uma revisada",
"está bom?", "posso publicar?" — use o `revisar-tudo` em vez de perguntar qual
revisão a pessoa quer: ela provavelmente não sabe responder, e a pergunta só trava.

---

## Nunca faça

Estas valem sempre, independente do que for pedido:

- Não contorne o bloqueio de commit. `--no-verify` é proibido.
- Não apague nem enfraqueça um teste para fazer a verificação passar.
- Não desative regra de linter para silenciar um erro; corrija a causa.
- Não silencie achado em `.vibe-better/permitidos` fora do que o playbook autoriza.
- Não escreva senha, chave ou token dentro do código. O lugar é o `.env`.
- Não crie arquivo novo quando já existe um equivalente. Procure antes.

<!--
  Instalado pelo Vibe Better 0.1.0 · packs: core
  Para atualizar: rode o instalador de novo.
  IA: se a sua ferramenta não carrega este arquivo sozinha em toda sessão, leia
  `.vibe-better/PARA-A-IA.md` — ele diz como você se conecta a ele de vez.
-->
<!-- <<< vibe-better <<< -->

## Regras específicas deste projeto

_(o Vibe Better nunca altera daqui pra baixo)_
