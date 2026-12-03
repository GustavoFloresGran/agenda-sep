# Checagem antes de publicar

OWASP **A02:2025 — Security Misconfiguration** (subiu de 5º para 2º na lista de
2025). É a conferência final: o código pode estar correto e a configuração
colocar tudo a perder.

## Passos

1. **Confirme que o modo de depuração está desligado.** `DEBUG`, `APP_DEBUG`,
   `NODE_ENV`. Em ambiente publicado deve ser produção.

2. **Rode `bash .vibe-better/check --de antes-de-publicar` e relate a saída.** Ele cobre em segundos o
   que é mecânico: senha nos arquivos, banco aberto, chave de conta de serviço,
   `.env` versionado, CPF em arquivo, e se a própria proteção do commit está de
   pé. **Item GRAVE ali é motivo suficiente para "NÃO PUBLIQUE AINDA"** — resolva
   antes de continuar a lista.

   O inverso **não** vale: ele passar não autoriza publicar. Essa verificação não
   olha permissão, sessão nem regra de negócio, e é justamente por isso que ela é
   o passo 2 de uma lista de dez, e não a lista inteira.

3. **Confira o `.env.example`.** Deve listar todas as chaves necessárias,
   **sem valores**. Confirme também que o `.env` de verdade não está no git:
   `git ls-files | grep -i env`.

4. **Verifique senha padrão em qualquer serviço.** Banco com `root/root`,
   painel com `admin/admin`, chave de exemplo copiada da documentação.

5. **Confira o que está exposto na rede.** No `docker-compose` ou na
   configuração do servidor, portas de banco e de administração devem estar
   em `127.0.0.1`, não em `0.0.0.0`. Confirme que só a aplicação está pública.

6. **Verifique CORS e cabeçalhos.** `Access-Control-Allow-Origin: *` em API com
   autenticação é achado. Confirme HTTPS obrigatório e cookies com `Secure`,
   `HttpOnly` e `SameSite`.

7. **Confira permissões de arquivo e listagem de diretório.** O servidor não
   pode listar o conteúdo das pastas, e arquivos como `.git`, `.env`,
   `backup.sql` e `*.bak` não podem ser acessíveis pela web. Teste abrindo
   `/.env` e `/.git/config` no navegador.

8. **Rode os testes existentes**, se houver, e relate o resultado. Se não
   houver teste nenhum, registre isso como OBSERVAÇÃO — não bloqueia, mas é bom
   que quem publica saiba.

9. **Confirme que existe um jeito de voltar atrás.** Há commit recente com tudo
   funcionando? Se der errado depois de publicar, dá para reverter?

10. **Se o projeto usa Firebase ou Google Cloud**, confirme três coisas antes de
    liberar: as regras de acesso foram revisadas (`revisar-firestore.md`) e
    **publicadas**; existe orçamento com alerta no Google Cloud Billing; as Cloud
    Functions têm `maxInstances` definido. Sem orçamento e sem teto de
    instâncias, um laço acidental não tem limite de gasto — e neste modelo a
    fatura é o incidente mais provável depois do banco aberto.

## Como relatar

Termine com um veredito claro e uma frase de justificativa:

```
PODE PUBLICAR        — nada grave encontrado
PUBLIQUE COM RESSALVA — itens de atenção listados abaixo
NÃO PUBLIQUE AINDA   — há item grave, listado abaixo
```

Se for "não publique", deixe o motivo na primeira linha, sem rodeio.
