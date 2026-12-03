# Painel da equipe no Google Apps Script (prova de conceito)

O painel usa a mesma interface do site, mas roda no Google: só abre com conta Google, o servidor (este script) confere quem é a pessoa e entrega só o que o perfil dela pode ver. Os dados ficam numa planilha-banco que ninguém abre direto.

| Perfil | O que recebe do servidor | O que pode gravar |
|---|---|---|
| Secretária | Tudo | Tudo (o histórico só cresce, nada é apagado) |
| Somente leitura | Tudo | Nada |
| Aluno | O próprio cadastro e os seus pacientes: nome, idade, responsável, status e sessões. **Sem** contato, renda, motivo, diagnóstico ou medicamento | Só telefone, disponibilidade e demandas do próprio cadastro |
| Conta não cadastrada | Nada ("Acesso não liberado") | Nada |

## Implantação (uma vez, ~10 minutos)

Use, de preferência, a conta institucional do SEP (não uma conta pessoal), porque o sistema fica no nome de quem implanta.

1. Abra https://script.google.com → **Novo projeto**. Renomeie para "Agenda SEP — painel".
2. Apague o conteúdo do editor e cole o arquivo `apps-script/Code.gs` inteiro. Salve.
3. Escolha a função **configurar** e clique em **Executar**. Autorize os acessos pedidos (Planilhas, Formulários, Drive, e-mail e acesso externo para baixar o painel aprovado do GitHub).
   - Ela cria a planilha **Agenda SEP — Banco de dados (SIGILOSO)**, o gatilho que avisa por e-mail sobre inscrições de risco e aprova a versão atual do painel.
4. **Implantar → Nova implantação →** tipo **App da Web**:
   - Executar como: **Eu**
   - Quem pode acessar: **Qualquer pessoa no [domínio do Gran]** (se não aparecer o domínio dos alunos, veja "Domínios" abaixo)
   - Copie o **URL do app da Web**.
5. Abra o URL. Na primeira vez aparece "Banco de dados vazio": clique em **Criar banco com dados fictícios**. Sua conta vira a Secretária.

## Testar os perfis

- **Aluno:** em Configurações → Usuários, troque o e-mail de um aluno fictício (ex.: Ana Beatriz Rocha) por uma conta real `@faculdadegran.edu.br` de teste e peça para a pessoa abrir o URL.
- **Conta sem cadastro:** abra o URL com outra conta do Gran: deve aparecer "Acesso não liberado".
- **Formulário:** responda o Forms e vá em **Importar inscrições**. As respostas são lidas direto da planilha. Ao colocar na fila, elas são apagadas da planilha e do próprio Forms.
- **Registro:** cada abertura e gravação aparece na aba `acessos` da planilha-banco, com o e-mail de quem fez.

## Formulário de cadastro de alunos

1. Cole o `Code.gs` atualizado e execute **criarFormularioAlunos**. Ele cria o formulário "Cadastro de estagiário — SEP Gran" e a planilha de respostas, coloca os dois na pasta do sistema e preenche as listas de supervisores e demandas a partir do banco.
2. O registro de execução mostra o link para enviar aos alunos.
3. O aluno responde logado na conta `@faculdadegran.edu.br`. O e-mail vem da conta, sem digitação.
4. Em **Cadastros de alunos**, a Secretária vê cada resposta já conferida pelo servidor e aprova ou recusa. Ao aprovar, o aluno e o acesso dele ao portal de estágio são criados. Aprovada ou recusada, a resposta sai da planilha e do formulário.
5. Quando mudar a lista de supervisores ou de categorias, execute **atualizarFormularioAlunos**.

## Dois links: equipe e alunos

Os e-mails dos alunos (`@faculdadegran.edu.br`) são de outra organização do Google, que não informa ao script qual conta está acessando. Por isso há duas implantações **do mesmo projeto**:

| Link | Quem pode acessar | Como a pessoa entra |
|---|---|---|
| Equipe | Qualquer pessoa em GRAN | Conta Google `@gran.com` (automático) |
| Alunos | Qualquer pessoa | Digita o e-mail institucional e recebe um código de 6 dígitos, enviado pela conta que implantou |

Regras do login por código:
- Só funciona para usuários cadastrados com perfil **Aluno** e liberados. Secretária e somente leitura entram só pelo link da equipe.
- A tela responde sempre a mesma coisa, sem revelar se o e-mail está cadastrado.
- O código vale 10 minutos e aceita 5 tentativas. São no máximo 4 pedidos por hora para cada e-mail.
- A sessão dura até 6 horas ou até o aluno clicar em Sair. Fechar a aba também encerra a sessão.
- Pedidos, códigos errados e entradas ficam na aba `acessos`.

Para o link dos alunos, use o endereço **sem** `/a/macros/gran.com/`, ou seja, `https://script.google.com/macros/s/<ID>/exec`. Esse formato evita o erro de "redirecionamento em excesso".

## Atualizar o painel

Mudanças no GitHub **não** chegam sozinhas à equipe. Depois de conferir a nova versão no site de testes, execute a função **aprovarVersaoDoPainel** no editor. Isso impede que uma alteração indevida no repositório chegue ao painel com dados reais.

Quando o `Code.gs` mudar, cole o arquivo novo no editor e salve. Depois, em **Implantar → Gerenciar implantações**, edite **cada** implantação (equipe e alunos) e escolha **Versão: Nova versão**. As implantações ficam presas à versão em que foram criadas.

## Google Sites (portal da equipe)

1. Execute a função **permitirIncorporarNoSites** uma vez.
2. No Google Sites (restrito ao domínio), **Inserir → Incorporar → Por URL** e cole o URL do app da Web.
3. Compartilhe o site só com a organização. O acesso aos dados continua controlado pelo script, não pelo site.

## Segurança: regras para quem mexer no código

- **Porta única, fechada por padrão.** Toda função sem `_` no fim pode ser chamada pela página por qualquer visitante, porque o portal dos alunos é público. As funções de dados terminam em `_` e só são alcançadas pela função `api`, que aceita apenas o que está em `ROTAS`. Uma função nova de dados nasce com `_` e entra em `ROTAS`. Se alguém esquecer de incluí-la, ela fica inacessível, nunca exposta.
- **Funções de administração** (`configurar`, `aprovarVersaoDoPainel`, `permitirIncorporarNoSites`, `testarAvisoDeRisco`) só rodam para o dono do script, pelo editor.
- **Testes:** `npm test` roda o servidor numa simulação do Google, cobrindo permissões, login por código, validação do aluno e exclusão LGPD. Ele roda também antes de cada publicação no GitHub.

## Rotinas

- **Todo mês:** execute **testarAvisoDeRisco** no editor e confirme que o e-mail chegou. Falhas de envio também aparecem na aba `acessos`, como "FALHA no aviso de risco".
- **Todo semestre:** em Configurações → Usuários, bloqueie os alunos que saíram e revise quem tem "Somente leitura", que vê os dados de saúde.
- **Se a planilha de respostas for apagada:** o painel abre com um aviso vermelho. Execute **recriarPlanilhaDeRespostas** no editor: ela cria uma planilha nova, liga ao formulário e o sistema passa a usá-la sozinho.
- **Pedido de exclusão (LGPD):** com o atendimento encerrado, abra o paciente e clique em **Excluir dados (LGPD)**. Use só depois da confirmação do Jurídico & DPO.

## Antes de usar com dados reais

- Mover a planilha-banco, a planilha de respostas e o projeto do script para um **Drive Compartilhado** do SEP.
- Apagar os dados fictícios (criar o banco vazio) e cadastrar os usuários reais.
- Verificação em duas etapas obrigatória nas contas (pedido ao TI).
- Revisar com o encarregado de dados (DPO) do Gran.
