# Revisar tratamento de falhas

OWASP **A10:2025 — Mishandling of Exceptional Conditions** (categoria nova em
2025) e **A09:2025 — Security Logging and Alerting Failures**.

Há dois erros opostos, e código gerado por IA comete os dois: **engolir a
falha** (ninguém fica sabendo) e **expor demais** (o usuário recebe detalhe
interno do sistema).

## Passos

1. **Procure falha engolida em silêncio.** Padrões: `except: pass`,
   `catch (e) {}`, `.catch(() => null)`, `try` sem nada no `catch`. Cada um é
   um problema que acontece e ninguém descobre. Deve, no mínimo, registrar.

2. **Veja o que o usuário recebe quando algo quebra.** Mensagem de erro não
   pode conter: trecho de código, caminho de arquivo do servidor, nome de
   tabela, query, versão de biblioteca, endereço interno. O usuário recebe uma
   frase compreensível; o detalhe vai para o registro interno.

3. **Verifique se o modo de depuração está desligado.** `DEBUG=True`,
   `APP_DEBUG`, `NODE_ENV=development` em ambiente publicado é achado GRAVE:
   a tela de erro padrão costuma expor variáveis e configuração inteira.

4. **Confira o que falha aberto e o que falha fechado.** Quando a verificação
   de permissão dá erro, o sistema **nega** ou **libera**? Deve negar. Este é o
   ponto mais importante desta categoria: uma verificação que libera ao falhar
   equivale a não ter verificação.

5. **Procure dado sensível em registro.** Senha, token, cartão, CPF completo ou
   corpo inteiro de requisição indo para `console.log` ou arquivo de log. Log é
   copiado, exportado e lido por muita gente.

6. **Verifique se eventos de segurança são registrados.** Login recusado,
   acesso negado, alteração de permissão e falha de pagamento devem deixar
   rastro com data, usuário e origem. Sem isso não há como investigar depois.

7. **Confira o comportamento quando um serviço externo não responde.** API de
   terceiro fora do ar, banco indisponível: o sistema mostra erro claro, ou
   trava, ou finge que deu certo? Fingir que deu certo é o pior caso.

## Como relatar

Separe em **engolindo falha**, **expondo demais**, **falhando aberto** e
**faltando registro**. Comece pelos que falham aberto — são os que viram brecha
de acesso.
