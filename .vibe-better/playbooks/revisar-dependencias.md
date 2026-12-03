# Revisar bibliotecas instaladas

OWASP **A03:2025 — Software Supply Chain Failures** (subiu para 3º na lista de
2025) e **A08:2025 — Software or Data Integrity Failures**.

Risco específico de vibecoding: **a IA às vezes sugere um pacote que não
existe.** Quando isso acontece e alguém publica um pacote com aquele nome
inventado, quem instalar recebe código de terceiro sem perceber.

## Passos

1. **Abra o arquivo de dependências** (`package.json`, `requirements.txt`,
   `composer.json`, `go.mod`, `Gemfile`). Liste tudo que está declarado.

2. **Confirme que cada pacote existe de verdade e é o certo.** Procure o nome
   no registro oficial. Desconfie de: nome parecido com um pacote famoso mas
   com uma letra trocada, pacote com poucos downloads, pacote publicado há
   poucos meses fazendo algo que uma biblioteca conhecida já faz.

3. **Verifique se cada dependência é usada.** Pacote declarado e nunca
   importado é superfície de risco sem contrapartida. Sugira remover.

4. **Rode o verificador de vulnerabilidades da linguagem** e relate o
   resultado: `npm audit`, `pip-audit`, `composer audit`, `govulncheck`. Se não
   houver ferramenta disponível, diga que não foi possível verificar.

5. **Veja a data da última atualização de cada dependência principal.**
   Biblioteca sem atualização há anos, ou com aviso de arquivamento, é achado
   de ATENÇÃO — não quebra hoje, mas não terá correção quando quebrar.

6. **Confira se as versões estão travadas.** Deve existir arquivo de trava
   (`package-lock.json`, `poetry.lock`, `composer.lock`) e ele deve estar no
   git. Sem isso, cada instalação pode trazer código diferente.

7. **Procure instalação vinda de fora do registro oficial.** Dependência
   apontando para URL de git, endereço direto, ou script `curl ... | sh` dentro
   do processo de build. Cada uma dessas é código executando sem revisão.

## Como relatar

Separe em: **pacote suspeito ou inexistente** (grave, verifique antes de
qualquer coisa), **vulnerabilidade conhecida** (com a versão que corrige),
**abandonado** e **não utilizado**. Para os dois primeiros, informe a ação
concreta: remover, atualizar para a versão X, ou substituir por Y.


## Quando o aviso é falso positivo

`dependencia-suspeita` acusa pacote declarado que não aparece no arquivo de trava.
Isso é sinal de pacote inventado pela IA, mas também é o estado normal de uma
dependência recém-adicionada e ainda não instalada.

**Caso legítimo de exceção:** pacote **interno da empresa**, publicado num
registro privado que não entra na trava pública. A pergunta que separa: *este
nome existe no registro oficial, ou no nosso registro interno?* Se você não
conseguiu confirmar em nenhum dos dois, **não é exceção** — é justamente o achado
que este aviso existe para pegar.

Sendo o caso, acrescente uma linha em `.vibe-better/permitidos`:

    dependencia-suspeita  nome-do-pacote  pacote interno, publicado no registro privado

Rodar a instalação para gerar a trava resolve o caso comum, e é melhor que a
exceção. Diga à pessoa o que você escolheu.
