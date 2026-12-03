# Revisar validação de dados recebidos

OWASP **A05:2025 — Injection**. Vale para tudo que vem de fora: formulário,
URL, cabeçalho, upload, webhook, resposta de outra API.

A regra única: **dado de fora nunca é confiável**, mesmo que a tela já valide.

## Passos

1. **Procure query de banco montada por concatenação.** Qualquer trecho onde
   valor de usuário é somado à string SQL (`"SELECT ... WHERE id = " + id`) é
   achado GRAVE. O correto é consulta parametrizada — a biblioteca recebe o
   valor separado do comando.

2. **Procure execução de comando do sistema.** `exec`, `system`, `spawn`,
   `subprocess`, `eval`. Se qualquer parte vem do usuário, é achado GRAVE.
   Pergunte se dá para trocar por uma função da linguagem em vez de chamar o
   shell.

3. **Veja como conteúdo do usuário é exibido na tela.** Se um texto digitado
   por alguém é inserido como HTML (`innerHTML`, `dangerouslySetInnerHTML`,
   template sem escape), outra pessoa pode injetar script. Deve ser exibido
   como texto, não como HTML.

4. **Confira o upload de arquivo.** Verifique: limite de tamanho, tipos
   permitidos por lista fechada (não por lista de proibidos), nome do arquivo
   gerado pelo sistema e não pelo usuário, e arquivo salvo fora da pasta que o
   servidor executa.

5. **Verifique se existe validação de formato no servidor.** Campo de e-mail
   recebe e-mail? Número recebe número? Data recebe data? Validação só no
   navegador não conta — a requisição pode ser feita direto.

6. **Procure caminho de arquivo montado com dado do usuário.** Padrões como
   `pasta + nome_recebido`. Se o usuário mandar `../../` pode sair da pasta
   prevista e alcançar outro arquivo.

7. **Confira endereços chamados pelo servidor.** Se o sistema busca uma URL
   informada pelo usuário, ele pode ser induzido a acessar endereços internos
   da rede. Deve haver lista fechada de destinos permitidos.

## Como relatar

Para cada ponto: onde está, que tipo de dado chega ali, o que aconteceria se
alguém mandasse algo malicioso, e a correção. Priorize o que atinge banco de
dados e execução de comando — são os de consequência mais grave.
