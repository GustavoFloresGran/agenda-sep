## Montar um lugar seguro para testar

Comece sabendo qual é o problema de verdade, porque não é o que parece.

Não é que falte um ambiente de teste. É que, num projeto feito com IA, **o que está
no ar costuma SER o ambiente de teste**. A IA configurou o aplicativo contra o banco
de verdade, porque foi o único que existia, e ninguém disse que devia ser diferente.
Então "vou testar" significa gravar no banco onde estão os dados reais — e "vou
apagar para testar de novo" significa apagar os dados de alguém.

O que este roteiro faz é dar à pessoa um lugar onde ela possa **errar à vontade** —
separado do que está no ar, e sem um dado real dentro.

**Diga isso a ela no começo, em uma frase.** A maioria não sabe que está mexendo no
que está no ar, e essa informação muda o cuidado com que ela trabalha hoje à tarde.

### 1. Descubra onde o projeto está ligado agora

Antes de montar nada, olhe:

- os arquivos de configuração (`.env`, `firebase.json`, `.firebaserc`, o que houver);
- o endereço do banco, do storage e dos serviços que o código chama;
- se existe **um** conjunto de credenciais ou dois (produção e teste).

Diga o que encontrou, em português: *"hoje o projeto grava no banco que está no ar —
o mesmo que o site usa"*. Se já houver separação, diga isso também: talvez o
trabalho aqui seja só usá-la.

### 2. Ofereça o caminho que NÃO exige instalar nada

Este é o padrão, e é o certo para quase todo projeto deste público: **um segundo
lugar no mesmo serviço, só para testar**.

Se o projeto usa Firebase, isso quer dizer criar um **segundo projeto Firebase**,
com nome terminando em `-dev`, e apontar o `.env` para ele. Se usa um banco na
nuvem, é um segundo banco. Se usa storage, um segundo bucket.

Por que este caminho vem primeiro:

- **não instala nada.** Sem download, sem permissão de administrador, sem TI;
- **não muda a stack.** O projeto continua sendo o que era;
- **é o caminho que o próprio fornecedor recomenda**, e cabe no plano gratuito de
  quem está começando;
- e tem uma vantagem que o ambiente em contêiner **não** tem: as regras de
  segurança se comportam exatamente como no que está no ar. Emulador aceita coisa
  que a produção recusa, e recusa coisa que ela aceita — testar contra o emulador
  dá uma confiança que não se confirma.

Faça você mesmo o que der para fazer por linha de comando, e para o que exigir a
tela do fornecedor, escreva o passo a passo em português, na ordem, com o nome dos
botões.

**A conta é da pessoa e as credenciais são dela.** Peça que ela cole os valores no
`.env`; não peça que ela mande para você.

**Confira uma coisa antes de prometer este caminho:** criar projeto novo pede uma
conta com permissão para isso. Em conta corporativa, às vezes ela não tem. Se
esbarrar nisso, vá para o item 3 — não peça permissão a ninguém como primeiro
movimento.

### 3. Sem permissão para criar nada: use o que o projeto já tem

Aqui não se instala nada na máquina e não se pede nada a ninguém. A pergunta que
decide o caminho é **como o projeto guarda dado hoje**:

| Como o projeto guarda | O que fazer |
|---|---|
| Banco com SQL (Postgres, MySQL, SQLite) | um **arquivo de banco local** — a troca é uma linha de endereço no `.env` |
| Firebase, Firestore, Supabase e parecidos | **não troque a tecnologia.** Aqui só o item 2 serve; se ele não estiver disponível, vá para o item 4 |
| Planilha, arquivo `.json`, arquivo `.csv` | uma **cópia da estrutura, vazia**, num arquivo com outro nome |

O arquivo de banco local não é instalação: ele vem do que a máquina já tem para
rodar o projeto. Em Python, o `sqlite3` já vem com a linguagem. Em Node, é uma
dependência do projeto — entra em `node_modules`, dentro da pasta, sem senha de
administrador. E ele tem uma vantagem que nenhum outro caminho tem: **zerar o
ambiente é apagar um arquivo**.

Duas coisas para dizer com honestidade:

- **isto muda uma peça do projeto**, e é a única opção desta lista que mexe no
  código. Trate como pedido de verdade: siga o `entender-antes-de-construir` antes,
  e escreva a verificação antes de mexer (`provar-que-funciona`);
- **banco diferente se comporta diferente** em detalhe — data, ordenação,
  maiúscula. Serve para testar o que a pessoa faz na tela, não para provar que uma
  consulta complicada vai dar o mesmo resultado no ar.

**Se nada disso for possível**, existe um último recurso: separar **dentro do mesmo
banco**, com um prefixo em tudo (`teste_alunos` em vez de `alunos`, ou uma coleção
`teste`). Diga o que ele é: o mais fraco de todos, porque um nome errado grava no
lugar de verdade e não existe rede de proteção nenhuma. Antes de seguir por aqui,
garanta que existe **cópia dos dados reais** — e diga à pessoa, com essas palavras,
que aqui ela está trabalhando ao lado dos dados de verdade.

### 4. Contêiner, quando fizer sentido — e não dá para evitar a instalação

Contêiner com Podman vale quando o caminho de cima não serve: sem internet, sem
permissão de criar projeto novo, ou um banco comum (Postgres, MySQL) que roda local
sem esforço.

Aí o Podman precisa estar instalado, e **não há como nós entregarmos o binário**.
Vale saber por quê, para não perder tempo procurando:

- no **Linux**, o Podman sem privilégio depende de dois programas auxiliares
  (`newuidmap` e `newgidmap`) que precisam ser **setuid root** — só o sistema pode
  marcá-los assim. Um arquivo que a gente entregasse não teria essa marca e o
  Podman não conseguiria criar contêiner;
- no **Mac** e no **Windows**, o Podman roda dentro de uma máquina virtual (é o que
  o `podman machine` cria). O peso está na máquina virtual, não no binário —
  entregar o programa não pouparia a instalação.

Então, se for por aqui:

- **Windows e Mac:** Podman Desktop (podman-desktop.io). No Mac, ainda um
  `podman machine init` na primeira vez.
- **Linux:** o gerenciador de pacotes da distribuição.

E diga isto com clareza: **é o único procedimento do Vibe Better que pode precisar
do TI.** Se pedir senha de administrador, o pedido é curto e vale por escrito:
*"preciso do Podman para testar meu projeto sem mexer nos dados reais"*.

Se ela não conseguir agora, **volte aos itens 2 e 3** em vez de seguir sem
ambiente. Meio ambiente local é pior que nenhum: a pessoa acha que está testando
local e metade das chamadas continua indo para o que está no ar.

#### Suba só o que este projeto usa

Um contêiner por serviço que o projeto realmente chama. Nada além.

| O projeto usa | Suba localmente |
|---|---|
| Firebase / Firestore | o **Firebase Emulator Suite** — é o substituto oficial do Google |
| Postgres, MySQL | a imagem oficial do banco, na **mesma versão** do que está no ar |
| Storage de arquivo (S3, Cloud Storage) | **MinIO**, que fala a mesma língua do S3 |
| Envio de e-mail | **Mailpit** — recebe os e-mails e mostra numa tela, sem entregar a ninguém |

Duas regras ao escolher a imagem, e as duas são de segurança:

- **prefira a imagem oficial do projeto** — imagem de terceiro com nome parecido é
  uma das formas mais fáceis de rodar código de estranho na própria máquina;
- **fixe a versão** (`postgres:16-alpine`, não `postgres:latest`). Com `latest`, o
  ambiente muda sozinho de uma semana para a outra e ninguém entende por quê.

### 5. Se usou contêiner, não exponha nada — o detalhe que ninguém sabe

Ao publicar a porta de um contêiner, a forma óbvia deixa o serviço **aberto para a
rede**:

```
-p 8080:80          # QUALQUER pessoa na mesma rede alcança
-p 127.0.0.1:8080:80   # só esta máquina alcança
```

O primeiro formato entrega o banco de teste para o wifi do escritório, do café, do
hotel. Use **sempre** o segundo.

Confira depois de subir:

```
podman ps --format "{{.Names}}  {{.Ports}}"
```

**Toda linha tem de começar com `127.0.0.1`.** Se alguma mostrar `0.0.0.0`, aquele
serviço está exposto — derrube e suba de novo com o endereço na frente.

### 6. Aponte o projeto para o ambiente de teste, pelo `.env`

A troca acontece **no `.env`**, nunca no código.

Se o endereço do banco estiver escrito dentro de um arquivo `.js`, `.ts` ou `.py`,
mova para o `.env` primeiro. O motivo é prático: com o endereço no `.env`, trocar
entre local e real é editar uma linha; escrito no código, é editar o código e
arriscar commitar o endereço errado.

Mostre à pessoa as duas linhas — a de antes e a de depois — e diga qual está valendo
agora.

### 7. Dados de teste: invente

Não copie a planilha de verdade para o ambiente local. Copiar dado real "só para
testar" continua sendo dado real: ele passa a existir em mais um lugar, sem ninguém
saber, e a lei não faz essa distinção.

Gere alguns registros inventados, com nomes que sejam obviamente falsos. Se precisar
de volume, gere volume — inventado.

Se a pessoa insistir em usar a base real, siga o `revisar-dados-pessoais` antes.

### 8. Prove que funciona, e ensine a virar a chave

Rode o projeto contra o ambiente de teste e mostre funcionando.

Depois escreva, em duas ou três linhas que ela possa guardar: **como saber em qual
dos dois ela está** e **como trocar**. Se usou contêiner, inclua o ligar e desligar:

```
podman start <nomes>   # ligar o ambiente de teste
podman stop <nomes>    # desligar quando terminar
```

Sem isso, a pessoa fica com medo de ter "quebrado" o projeto e desfaz tudo. E o
risco real é o inverso: ela achar que está no ambiente de teste quando já voltou
para o que está no ar.

### 9. Feche o ciclo

- O `.env` **não** pode ir para o git — confira que ele está no `.gitignore`.
- Rode `bash .vibe-better/check` no fim.
- Se você criou arquivo de configuração novo (`podman-compose.yml`, script de
  subida), diga que ele pode ser commitado: ele **não** tem segredo dentro, e ajuda
  quem pegar o projeto depois.

### O que este ambiente não resolve

Diga isso, para não criar confiança falsa:

- **não prova que funciona no ar** — lá há latência, permissão de nuvem e
  configuração que o ambiente de teste não tem. Isso vale muito mais para o caminho
  em contêiner: um segundo projeto no mesmo serviço se comporta quase igual;
- **contêiner não substitui as regras de acesso do serviço real** — o emulador
  aceita coisas que a produção recusa, e o contrário também;
- **não é backup.** O que está no ambiente local desaparece quando o contêiner é
  removido, e isso é de propósito.

O que ele resolve é o mais importante: **errar sem consequência**.
