# Revisar quem pode ver o quê

OWASP **A01:2025 — Broken Access Control**. É o risco número 1 da lista, e o
que mais escapa em código gerado por IA: o login costuma ser testado ("consigo
entrar?"), a permissão não, porque testar exige ser *outra* pessoa.

Estar logado **não é** ter permissão.

## Passos

1. **Liste as rotas/endpoints do projeto.** Para cada uma, responda: quem
   deveria poder acessar? Qualquer visitante, qualquer usuário logado, só o
   dono do registro, ou só administrador?

2. **Procure identificador vindo da URL ou do corpo da requisição.** Padrões
   como `/pedido/123`, `?user_id=`, `/api/documento/<id>`. Para cada um,
   verifique se o código confere que **aquele registro pertence a quem está
   pedindo**. Trocar o número na URL não pode devolver o dado de outra pessoa.

3. **Verifique se a permissão é checada no servidor.** Esconder um botão no
   frontend não protege nada — a rota continua acessível direto. Procure
   verificação no código do servidor, não só na tela.

4. **Procure rotas administrativas sem proteção.** Busque por `admin`,
   `dashboard`, `gerenciar`, `/interno`. Confirme que cada uma exige papel de
   administrador, e não apenas estar logado.

5. **Verifique o padrão de acesso.** Uma rota nova, criada sem se lembrar da
   verificação, deve ficar **fechada** por padrão. Se o projeto libera por
   omissão, isso é um achado por si só — qualquer código futuro nasce exposto.

6. **Confira operações de escrita e exclusão.** Editar e apagar costumam ter
   menos verificação que ler. Confirme que `PUT`, `PATCH` e `DELETE` checam
   dono e papel.

7. **Verifique upload e download de arquivo.** Arquivo enviado por um usuário
   pode ser baixado por outro adivinhando o nome? Nome sequencial ou previsível
   é um achado.

## Como relatar

Para cada falha: qual rota, quem consegue acessar hoje, quem deveria, e o que
um curioso conseguiria ver ou fazer. Descreva em termos de consequência real —
"qualquer cliente logado consegue baixar a nota fiscal de qualquer outro" — não
em termos técnicos.
