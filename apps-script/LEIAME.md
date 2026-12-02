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

## Domínios (`@gran.com` × `@faculdadegran.edu.br`)

Se os dois domínios forem da **mesma organização** no Google Workspace, tudo funciona como acima.

Se forem **organizações separadas**, o aluno verá: "O Google não informou ao sistema qual conta está acessando". Isso é uma proteção do Google, e há duas saídas: (a) o TI coloca os dois domínios na mesma organização ou (b) montamos uma página separada para o aluno, que confirma a identidade de outro jeito. O primeiro teste com uma conta de aluno responde essa dúvida.

## Atualizar o painel

Mudanças no GitHub **não** chegam sozinhas à equipe. Depois de conferir a nova versão no site de testes, execute a função **aprovarVersaoDoPainel** no editor. Isso impede que uma alteração indevida no repositório chegue ao painel com dados reais.

## Google Sites (portal da equipe)

1. Execute a função **permitirIncorporarNoSites** uma vez.
2. No Google Sites (restrito ao domínio), **Inserir → Incorporar → Por URL** e cole o URL do app da Web.
3. Compartilhe o site só com a organização. O acesso aos dados continua controlado pelo script, não pelo site.

## Antes de usar com dados reais

- Mover a planilha-banco, a planilha de respostas e o projeto do script para um **Drive Compartilhado** do SEP.
- Apagar os dados fictícios (criar o banco vazio) e cadastrar os usuários reais.
- Verificação em duas etapas obrigatória nas contas (pedido ao TI).
- Revisar com o encarregado de dados (DPO) do Gran.
