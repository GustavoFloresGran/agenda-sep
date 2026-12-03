# Revisar acesso ao banco (Firebase)

Este é o **A01:2025 — Broken Access Control** na forma em que ele aparece no
Firebase, e é a falha mais comum de projeto feito com IA nesta stack.

O motivo é estrutural: no Firebase o navegador fala direto com o banco. Não
existe rota de servidor para proteger, então nenhuma revisão de código encontra
o problema — ele mora no arquivo de regras, e o arquivo de regras normalmente
nunca foi lido por ninguém.

Se o projeto não usa Firebase, diga isso e pare aqui.

## Passos

1. **Abra o `firestore.rules` e o `storage.rules`.** Se não existirem no
   repositório, isso é o primeiro achado: as regras só existem no console, ninguém
   as revisa e um `firebase deploy` pode sobrescrevê-las. Peça à pessoa para
   copiar do console (Firestore → Regras) e continue a revisão com esse texto.

2. **Procure `if true`, e datas de "modo de teste".** Qualquer
   `allow read, write: if true` — ou a variação com
   `request.time < timestamp.date(...)` — significa banco aberto: hoje, ou no dia
   em que o prazo vencer. Achado **GRAVE**, relate primeiro.

3. **Procure `if request.auth != null` sozinho.** Depois confira no console
   (Authentication → Sign-in method) se há cadastro aberto por e-mail ou Google.
   Se houver, escreva na conclusão que **qualquer pessoa da internet** consegue
   se cadastrar e ler esses dados. Essa combinação é o achado que mais passa
   despercebido, porque cada metade parece razoável.

4. **Para cada coleção, confirme o vínculo com o dono.** A regra deve comparar
   `request.auth.uid` com um campo do documento (`ownerId`, `userId`) ou o dado
   deve morar sob `/usuarios/{uid}/...`. Sem essa comparação, um usuário logado
   lê os documentos de todos os outros.

5. **Verifique os wildcards.** Um `{document=**}` num caminho pai libera todas as
   subcoleções abaixo dele. Liste o que cada wildcard realmente alcança — quase
   sempre é mais do que quem escreveu imaginava.

6. **Separe leitura de escrita.** `write` cobre criar, editar e apagar. Confirme
   que apagar e editar exigem ser o dono, e que existe regra de `create` distinta
   de `update` onde isso importa.

7. **Procure campo que o cliente não deveria poder escrever.** `role`, `isAdmin`,
   `plano`, `pago`, `saldo`, `preco`, `status` de pedido. Como o navegador escreve
   direto, qualquer um desses sem validação em `request.resource.data` pode ser
   alterado pelo próprio usuário. Um campo `pago: true` gravável pelo cliente é
   achado grave, mesmo que a tela não ofereça o botão.

8. **Confira as regras do Storage.** Arquivo enviado por um usuário pode ser
   baixado por outro? Há limite de tamanho e de tipo? Upload sem limite é conta
   de armazenamento em aberto.

9. **Verifique o que roda com `firebase-admin`.** Esse código ignora todas as
   regras. Em cada Cloud Function e em cada rota de servidor, confirme que o
   código verifica de quem veio o pedido antes de ler ou gravar dados de alguém.

10. **Procure a conta de serviço no repositório.** Busque por
    `serviceAccountKey`, `firebase-adminsdk`, `private_key`. Se algum arquivo
    desses estiver versionado, pare a revisão e trate como incidente: siga o
    `limpar-segredo.md` e avise que a chave precisa ser **revogada** no console
    do Google Cloud, não apenas apagada.

## Como relatar

Para cada achado: qual coleção, o que **hoje** um estranho ou um usuário comum
consegue fazer com ela, e a regra corrigida escrita por extenso, pronta para
colar.

Fale em consequência, não em sintaxe: *"qualquer pessoa que se cadastre no site
consegue baixar a lista completa de alunos com telefone"* diz muito mais que
*"regra permissiva na coleção alunos"*.

Feche lembrando que regra corrigida só passa a valer depois de publicada
(`firebase deploy --only firestore:rules,storage`), e ofereça fazer isso.


## Quando o aviso é falso positivo

Regra de banco aberta é achado **grave**, e grave não é suprimível — nem por você,
nem por ela. Se for exemplo de curso ou arquivo que nunca vai ao ar, o certo é
dizer isso à pessoa e perguntar se aquele arquivo deveria estar no projeto.

Os avisos desta família **podem** virar exceção num caso só: regra em arquivo que
comprovadamente não é publicado — um exemplo dentro de `testes/` ou de
documentação. A pergunta que separa: *este arquivo é enviado no
`firebase deploy`?* Se for, ou se você não souber, não é exceção.

Sendo o caso, acrescente uma linha em `.vibe-better/permitidos`:

    banco-aberto  caminho/do/exemplo.rules  exemplo de documentação, não vai no deploy

Vale para o aviso, nunca para o grave — e diga à pessoa o que você declarou.
