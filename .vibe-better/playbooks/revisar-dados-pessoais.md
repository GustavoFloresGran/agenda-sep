# Revisar dado de pessoa real

Cobre o risco que não aparece em teste nenhum: o projeto **funciona** e mesmo
assim expõe dado de gente real. Não é falha de código — é falha de decisão, e
quem paga é a empresa.

Aqui você não está procurando bug. Está respondendo três perguntas: **que dado de
pessoa existe neste projeto, quem consegue chegar nele, e ele precisava estar
aqui?**

## Passos

1. **Ache o dado pessoal que está dentro do projeto agora.** Procure arquivos
   `.csv`, `.xlsx`, `.json`, `.sql` e dumps. Abra os que encontrar e veja se há
   pessoa real: nome com e-mail, CPF, telefone, matrícula, endereço, nota,
   pagamento. Não confie no nome do arquivo — `teste.csv` costuma ser base real.

2. **Se achar base real, esse é o achado principal.** Diga em quantas pessoas ela
   contém, se está no histórico do git (`git log --oneline -- <arquivo>`) e o que
   precisa acontecer: substituir por dado fictício, e — se já entrou no histórico
   — seguir o `limpar-segredo.md`, porque apagar o arquivo agora não o remove do
   passado.

3. **Mapeie por onde dado pessoal entra.** Formulário, upload de planilha,
   integração, login. Para cada porta, liste **quais campos** são pedidos.

4. **Questione cada campo.** Para cada um, pergunte: o projeto usa isso? Se não
   usa, é coleta desnecessária, e isso é um achado — não uma observação. CPF e
   data de nascimento costumam estar ali só porque "pode ser útil".

5. **Descubra onde esse dado para.** Banco, coleção, planilha, arquivo, serviço
   de fora. Para cada destino, responda quem tem acesso hoje. Se for Firestore ou
   Storage, execute o `revisar-firestore.md` — é lá que o acesso realmente se
   decide.

6. **Procure dado pessoal em log e em mensagem de erro.** Busque `console.log`,
   `print`, `logger` perto de onde os dados são tratados. Registro com e-mail ou
   CPF é vazamento silencioso: fica gravado, ninguém revisa e costuma ir para
   fora junto com o log.

7. **Procure envio para terceiro.** Qualquer chamada externa que leve dado de
   pessoa — API de e-mail, planilha, webhook, serviço de IA. Liste cada uma
   dizendo **que dado sai** e **para quem**. Envio para fora precisa ser decisão
   consciente, não efeito colateral.

8. **Verifique se dá para apagar.** Se uma pessoa pedir a exclusão dos dados
   dela, o projeto consegue atender? Se não existe forma de apagar, registre —
   é obrigação legal, não recurso opcional.

9. **Verifique quem, na empresa, consegue ver tudo.** Painel administrativo,
   exportação, acesso direto ao banco. Acesso amplo demais para uso rotineiro é
   achado.

## Como relatar

Comece pelo que existe de dado real dentro do projeto — é o único item que pode
exigir ação hoje. Depois, para cada achado: **que dado**, **quem alcança**,
**por que isso importa para a pessoa** de quem é o dado.

Escreva pensando em alguém do Jurídico lendo: sem jargão técnico, e sempre
dizendo de quantas pessoas se trata quando souber.

Feche com uma frase direta sobre uma coisa só: **este projeto precisa passar pelo
Jurídico & DPO antes de publicar?** Se você encontrou dado pessoal de gente real
em qualquer etapa, a resposta é sim.


## Quando o aviso é falso positivo

A verificação acusa `dado-pessoal` por padrão de CPF no arquivo. Ela não sabe
distinguir dado de gente real de dado inventado — e é bom que não saiba, porque
errar para o lado do alarme aqui custa menos que o contrário.

**Um caso, e só um, é legítimo declarar como exceção:** arquivo de teste com dado
**comprovadamente fictício**. A pergunta que separa: *se este dado vazasse hoje,
existiria uma pessoa prejudicada?* Se você não tem certeza, a resposta é sim, e
não é exceção — é dado para trocar por fictício.

Nome inventado não basta: CPF com dígito verificador válido pertence a alguém,
mesmo que o nome ao lado seja "Fulano". Dado fictício de verdade tem dígito
verificador inválido de propósito.

Sendo o caso, acrescente em `.vibe-better/permitidos`:

    dado-pessoal  caminho/do/arquivo.csv  dado fictício de teste, CPF com dígito inválido

E **diga à pessoa** que você declarou a exceção e por quê. Ela continua no
relatório, com o motivo — quem receber pode discordar.
