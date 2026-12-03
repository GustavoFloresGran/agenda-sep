# Revisar tudo

Ponto de entrada. Quem pediu esta revisão pode não ser desenvolvedor — talvez
tenha dito só "dá uma revisada" ou "posso publicar?".

Cobre as categorias do OWASP Top 10:2025 aplicáveis ao projeto.

## Como executar

**Comece rodando `bash .vibe-better/check --de revisar-tudo`** e inclua o resultado no relatório.
Ele cobre em segundos o que é mecânico — banco aberto, chave de acesso total,
`.env` versionado, CPF em arquivo — e evita que você gaste a revisão inteira
procurando à mão o que um `grep` acha. O que ele **não** cobre é tudo abaixo.

Depois execute os blocos **na ordem, um de cada vez**. Conclua e relate cada um
antes de começar o próximo. Não junte tudo no fim: revisão feita "toda de uma
vez" sai superficial e achado some no resumo.

1. `.vibe-better/playbooks/revisar-acesso.md` — quem pode ver o quê (A01)
2. `.vibe-better/playbooks/revisar-firestore.md` — regras do banco (A01), **só
   se o projeto usa Firebase**. Se usa, este bloco é obrigatório: aqui o banco
   fica exposto sem que exista rota de servidor onde o problema apareça.
3. `.vibe-better/playbooks/revisar-autenticacao.md` — login e sessão (A07, A04)
4. `.vibe-better/playbooks/revisar-entrada.md` — dados recebidos de fora (A05)
5. `.vibe-better/playbooks/revisar-dependencias.md` — bibliotecas (A03, A08)
6. `.vibe-better/playbooks/revisar-erros.md` — falhas e registros (A10, A09)
7. `.vibe-better/playbooks/revisar-dados-pessoais.md` — dado de pessoa real
   (LGPD). Não é OWASP: é o risco de o projeto funcionar perfeitamente e ainda
   assim expor dado de aluno. Pule só se não houver dado de pessoa nenhum.
8. `.vibe-better/playbooks/antes-de-publicar.md` — configuração (A02)

## Regras desta execução

- **Não altere nada.** Esta revisão só relata. Corrigir é um pedido separado,
  e a pessoa precisa decidir o que corrigir primeiro.
- **Pule em voz alta.** Se o projeto não tem login, diga *"pulei a autenticação
  porque não há login neste projeto"*. Nunca omita em silêncio: quem lê não
  consegue distinguir "não achei problema" de "não verifiquei".
- **Sem jargão.** Escreva "qualquer pessoa consegue abrir o pedido de outro
  cliente", não "IDOR em `/api/order/:id`". Cite o arquivo e a linha depois da
  explicação, não no lugar dela.
- **Não invente problema.** Se algo está correto, não force um achado para
  parecer produtivo. Uma revisão limpa é um resultado válido.

## Também verifique — A06:2025, Design Inseguro

Além dos blocos acima, pergunte-se uma vez, sobre o projeto como um todo: *o
que acontece se alguém usar isto de má-fé?* Exemplos: dá para pedir 10.000
vezes seguidas? dá para pular uma etapa do fluxo indo direto na URL da etapa
seguinte? o preço é calculado no navegador?

Isso não é uma checagem mecânica — é a única parte que exige pensar no fluxo.

## Relatório final

Termine com uma lista única, ordenada por gravidade:

```
GRAVE      — precisa ser corrigido antes de publicar
ATENÇÃO    — corrija em breve
OBSERVAÇÃO — vale melhorar quando der
```

Para cada item: **o que é**, **onde está** (arquivo e linha), **por que
importa** em uma frase, e **o que fazer**.

Feche informando quantos blocos foram executados e quantos foram pulados, e
por quê.
