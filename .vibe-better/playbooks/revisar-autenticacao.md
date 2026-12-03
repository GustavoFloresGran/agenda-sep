# Revisar login e sessão

OWASP **A07:2025 — Authentication Failures** e **A04:2025 — Cryptographic
Failures** na parte de guarda de senha.

## Passos

1. **Veja como a senha é guardada.** Precisa ser hash com algoritmo próprio
   para senha — bcrypt, argon2 ou scrypt. É achado GRAVE se encontrar: senha em
   texto puro, MD5, SHA1, SHA256 puro, ou "criptografia" reversível (se dá para
   descobrir a senha original, está errado).

2. **Veja como a sessão termina.** Deve existir prazo de expiração. Token que
   vale para sempre é achado: quem copiar uma vez entra para sempre. Confirme
   também que o logout realmente invalida a sessão no servidor, e não só apaga
   do navegador.

3. **Se usar JWT, verifique a validação.** A assinatura é conferida a cada
   requisição? O algoritmo é fixo no código, ou aceita o que vem no token
   (`alg: none` é falha clássica)? Tem `exp`? O segredo de assinatura está no
   `.env` e não no código?

4. **Procure conta ou senha padrão.** `admin/admin`, `teste/teste`, usuário
   criado por script de inicialização. Qualquer credencial fixa no código é
   achado GRAVE — ela vai para produção junto.

5. **Veja se existe limite de tentativas.** Login sem limite permite testar
   senhas indefinidamente. Deve haver bloqueio temporário, atraso progressivo
   ou captcha após várias falhas.

6. **Confira a recuperação de senha.** É por onde se invade quando o login está
   bom. O token de redefinição é aleatório e imprevisível? Expira? Só pode ser
   usado uma vez? A resposta é a mesma para e-mail existente e inexistente
   (senão dá para descobrir quem tem conta)?

7. **Verifique se a senha trafega protegida.** Formulário de login enviando por
   HTTP sem TLS, ou senha aparecendo em log ou URL, é achado.

8. **Confira o cadastro.** Aceita senha de 3 caracteres? Confirma o e-mail? Dá
   para criar conta de administrador pela tela pública?

## Como relatar

Para cada falha: o que está errado, o que aconteceria na prática se alguém
explorasse, e qual a correção. Se o projeto usa um serviço pronto de
autenticação (provedor externo, biblioteca do framework), diga isso — boa parte
destes itens já vem resolvida, e vale registrar que foi verificado.
