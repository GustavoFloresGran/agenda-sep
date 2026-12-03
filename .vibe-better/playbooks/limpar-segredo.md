# Tirar uma senha do código

OWASP **A04:2025 — Cryptographic Failures**.

Use quando o commit foi bloqueado com a mensagem *"possível senha ou chave no
código"*, ou quando encontrar uma credencial escrita no meio do código.

Fale com quem pediu como se a pessoa não fosse desenvolvedora — porque
provavelmente não é, e ela está travada.

## Passos

1. **Mostre o que foi encontrado.** Abra o arquivo e a linha apontados pela
   mensagem de bloqueio (ou pelo relatório em `.vibe-better/scan.json`).
   Explique em uma frase o que é aquele valor e o que alguém faria de posse
   dele.

2. **Antes de mover: isto é mesmo um segredo?** Nem tudo que o detector acusa é.
   Existem valores que **vão para o navegador de todo visitante por desenho** —
   são identificadores públicos, e escondê-los não protege nada.

   A pergunta que separa os dois, e serve para quem não é da área:
   **este valor precisa chegar ao navegador de quem abre o site?**

   | Parece segredo, mas é identificador público | É segredo de verdade |
   |---|---|
   | o bloco `firebaseConfig` (`apiKey`, `projectId`, `appId`) | arquivo de conta de serviço (`serviceAccountKey.json`) |
   | chave "publicável" de pagamento (`pk_live_…`, `pk_test_…`) | chave secreta de pagamento (`sk_live_…`) |
   | chave de mapa restrita por domínio | senha de banco, string de conexão |
   | ID de analytics | token de API de servidor |

   **Se for identificador público, NÃO mova para o `.env`.** Em site sem etapa de
   build isso quebra o app, e o `.env` nem chega ao navegador. A saída é marcar a
   linha com `gitleaks:allow` no comentário da linguagem, dizendo **por que** ela é
   pública:

   ```js
   apiKey: "AIza...",  // gitleaks:allow — identificador público do Firebase;
                       // quem protege os dados são as regras de acesso
   ```

   E aí o trabalho de verdade é outro: **quem protege esse projeto são as regras
   de acesso do banco**, não a chave. Siga o `revisar-firestore` (ou o
   `revisar-acesso`) na sequência, e diga isso à pessoa.

   Na dúvida, trate como segredo — e **nunca** use `--no-verify` em nenhum dos
   dois casos.

3. **Descubra se já foi para o histórico.** Rode `git log -S"<trecho>"`. É a
   pergunta que muda tudo:
   - **Ainda não foi** (o commit foi bloqueado): siga do passo 4.
   - **Já foi** em algum commit anterior: siga do passo 4 e depois o 8, que é
     obrigatório.

4. **Crie ou abra o arquivo `.env`** na raiz do projeto. Ele já está protegido
   pelo `.gitignore` — o que estiver ali nunca é enviado.

5. **Mova o valor.** No `.env`, escreva `NOME_DA_CHAVE=valor-real`. No código,
   troque o valor escrito por uma leitura de variável de ambiente
   (`process.env.NOME_DA_CHAVE`, `os.environ["NOME_DA_CHAVE"]`, conforme a
   linguagem).

6. **Atualize o `.env.example`.** Crie se não existir. Coloque
   `NOME_DA_CHAVE=` sem o valor. É como outra pessoa descobre quais chaves
   precisa ter, sem receber as suas.

7. **Confirme que o APP ainda funciona — não só o commit.** Esta é a parte que
   mais dá errado, e o erro é sempre o mesmo: a chave sai do código, o commit
   passa, e o site para de funcionar sem ninguém ligar uma coisa à outra.

   Rode o projeto e abra a tela que usa aquele valor. Três motivos comuns para
   quebrar, e todos são consertáveis na hora:

   - **nada carrega o `.env`.** Em Node, isso costuma exigir uma biblioteca de
     leitura de variáveis (ou o próprio framework fazendo isso). Confira que a
     leitura acontece antes do primeiro uso;
   - **o nome não bate** entre o `.env` e o código;
   - **o código roda no navegador.** Ali não existe variável de ambiente: o valor
     só chega se houver etapa de build que o injete, e quase sempre com um prefixo
     obrigatório. Se for esse o caso, volte ao passo 2 — provavelmente o valor era
     identificador público desde o começo.

   Só depois disso rode `git add -A && git commit` de novo.

8. **Se a chave já tinha ido para o histórico: ela precisa ser trocada.**
   Explique isto com clareza, porque é contraintuitivo — apagar do código
   **não** resolve. Quem tiver uma cópia do repositório continua com a chave.
   A única correção real é gerar uma nova no serviço de origem (o painel da
   AWS, do banco, do provedor de e-mail) e desativar a antiga. Reescrever o
   histórico do git é possível, mas complicado e não substitui a troca — não
   tente sem alguém de tecnologia junto.

## Como relatar

Diga o que era a chave, se foi ao histórico ou não, o que foi feito, e — se for
o caso do passo 8 — deixe explícito que **a chave antiga precisa ser desativada
no serviço**, e que isso ainda não está feito.
