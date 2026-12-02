/**
 * Agenda SEP — cria o formulário público de inscrição (Google Forms) e a planilha de respostas.
 *
 * Como usar (uma vez só, com a conta institucional da Secretária ou do SEP):
 *   1. Abra https://script.google.com e clique em "Novo projeto".
 *   2. Apague o conteúdo do editor, cole este arquivo inteiro e salve.
 *   3. Escolha a função "criarFormulario" no menu de cima e clique em "Executar".
 *   4. Autorize o acesso pedido pelo Google (Forms, Planilhas e Drive da sua conta).
 *   5. Abra "Registro de execução": lá aparecem o link público do formulário,
 *      o link de edição e o link da planilha de respostas.
 *
 * Importante: os títulos das perguntas são lidos pelo sistema na importação.
 * Pode mudar textos de ajuda, cores e imagem à vontade, mas NÃO renomeie as perguntas
 * (se precisar, avise para ajustar o importador em src/importForm.ts).
 */

// Mantenha igual às categorias cadastradas no sistema (Configurações > Categorias).
var CATEGORIAS = [
  'Ansiedade, nervosismo ou crises de pânico',
  'Medos e fobias',
  'Tristeza, desânimo ou depressão',
  'Pensamentos ou rituais repetitivos',
  'Estresse com trabalho ou estudos',
  'Problemas de sono',
  'Raiva e impulsividade',
  'Autoestima e relacionamentos',
  'Luto e perdas',
  'Conflitos familiares',
  'Conflitos de casal',
  'Comportamento da criança ou do adolescente (birras, agressividade)',
  'Dificuldades escolares',
  'Uso de álcool ou outras drogas',
  'Pensamentos de morte ou de se machucar',
  'Violência sofrida ou violação de direitos',
  'Outro motivo (descrever)',
];

var RENDA = [
  'Até R$ 1.000',
  'De R$ 1.000 a R$ 2.000',
  'De R$ 2.000 a R$ 3.000',
  'De R$ 3.000 a R$ 4.000',
  'De R$ 4.000 a R$ 5.000',
  'Acima de R$ 5.000',
];
var GENEROS = ['Feminino', 'Masculino', 'Não binário', 'Outro', 'Prefiro não informar'];
var URGENCIA = ['Posso esperar', 'Gostaria de começar logo', 'Preciso com urgência'];

var AVISO_RISCO =
  'Se você está pensando em se machucar ou em tirar a própria vida, não espere pelo agendamento: ' +
  'ligue 188 (CVV, gratuito, 24 horas) ou 192 (SAMU), ou vá a um pronto-atendimento.';

function criarFormulario() {
  var form = FormApp.create('Inscrição para atendimento psicológico — SEP Gran');
  form.setDescription(
    'Serviço-Escola de Psicologia (SEP) do Gran · Rua Luiz Parigot de Souza, 961, Portão, Curitiba.\n\n' +
      'Atendimento gratuito feito por estagiários do 9º e 10º período, com supervisão de professores psicólogos. ' +
      'Sessões de até 50 minutos, uma vez por semana, de segunda a sexta, das 17h às 21h.\n\n' +
      'Não precisa ter conta Google. Leva cerca de 5 minutos.\n\n' + AVISO_RISCO
  );

  // ---------- Privacidade (LGPD) ----------
  form.setCollectEmail(false);
  form.setPublishingSummary(false); // NUNCA ligar: mostraria as respostas de todos a quem responder
  form.setAllowResponseEdits(false);
  form.setLimitOneResponsePerUser(false); // exigiria login Google
  form.setShowLinkToRespondAgain(false);
  form.setProgressBar(true);
  try {
    form.setRequireLogin(false); // contas Workspace: permite responder sem ser do domínio
  } catch (e) {
    Logger.log('Aviso: não foi possível liberar respostas de fora do domínio (' + e + '). Veja a nota no final.');
  }
  form.setConfirmationMessage(
    'Inscrição recebida. Você entrou na fila de atendimento.\n\n' +
      'Quando houver um(a) estagiário(a) disponível em um dos horários que você marcou, a secretaria vai mandar uma ' +
      'mensagem no seu WhatsApp com o dia, o horário e a sala. Você terá 24 horas para confirmar.\n\n' + AVISO_RISCO
  );

  var telefone = FormApp.createTextValidation()
    .setHelpText('Informe o telefone com DDD, só números. Ex.: 41 99999-9999')
    .requireTextMatchesPattern('^[0-9()+\\-\\s]{10,20}$')
    .build();

  // ---------- 1. Horários ----------
  form
    .addCheckboxGridItem()
    .setTitle('Quando você pode vir?')
    .setHelpText('Marque todos os horários possíveis. Quanto mais opções, mais rápido encontramos um horário para você.')
    .setRows(['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta'])
    .setColumns(['17h', '18h', '19h', '20h']);

  // ---------- 2. Seus dados ----------
  form.addPageBreakItem().setTitle('Seus dados');
  form.addTextItem().setTitle('Nome completo').setRequired(true);
  form.addDateItem().setTitle('Data de nascimento').setRequired(true);
  form
    .addTextItem()
    .setTitle('Telefone com WhatsApp')
    .setHelpText('Com DDD. É por aqui que vamos falar com você.')
    .setValidation(telefone)
    .setRequired(true);
  form
    .addTextItem()
    .setTitle('E-mail')
    .setValidation(FormApp.createTextValidation().requireTextIsEmail().build())
    .setRequired(true);
  form.addListItem().setTitle('Gênero').setChoiceValues(GENEROS).setRequired(true);
  form.addListItem().setTitle('Renda familiar mensal').setChoiceValues(RENDA).setRequired(true);
  form.addTextItem().setTitle('Contato de emergência: nome').setRequired(true);
  form
    .addTextItem()
    .setTitle('Contato de emergência: telefone')
    .setHelpText('Precisa ser diferente do seu telefone.')
    .setValidation(telefone)
    .setRequired(true);
  var menor = form.addMultipleChoiceItem().setTitle('Você tem menos de 18 anos?').setRequired(true);

  // ---------- 3. Responsável (só menores) ----------
  var pgResp = form
    .addPageBreakItem()
    .setTitle('Responsável legal')
    .setHelpText('Como você tem menos de 18 anos, o responsável assina os documentos no primeiro atendimento.');
  form.addTextItem().setTitle('Nome do responsável legal').setRequired(true);

  // ---------- 4. Aluno do Gran ----------
  var pgGran = form.addPageBreakItem().setTitle('Vínculo com o Gran');
  var gran = form.addMultipleChoiceItem().setTitle('Você é aluno(a) do Gran?').setRequired(true);

  var pgCurso = form.addPageBreakItem().setTitle('Seu curso no Gran');
  form.addTextItem().setTitle('Curso').setRequired(true);
  form.addTextItem().setTitle('Período').setHelpText('Ex.: 3º').setRequired(true);
  form.addListItem().setTitle('Turno').setChoiceValues(['Manhã', 'Tarde', 'Noite', 'EAD']).setRequired(true);

  // ---------- 5. Saúde e motivo ----------
  var pgSaude = form
    .addPageBreakItem()
    .setTitle('Saúde e motivo da procura')
    .setHelpText('Suas respostas são vistas apenas pela equipe do Serviço-Escola.\n\n' + AVISO_RISCO);
  form
    .addCheckboxItem()
    .setTitle('O que te traz até aqui?')
    .setHelpText('Marque o que mais combina com o que você está vivendo. Pode marcar mais de um.')
    .setChoiceValues(CATEGORIAS)
    .setRequired(true);
  form
    .addParagraphTextItem()
    .setTitle('Conte com suas palavras')
    .setHelpText('Opcional. Se marcou "Outro motivo", descreva aqui.');
  form.addMultipleChoiceItem().setTitle('Já fez atendimento psicológico?').setChoiceValues(['Sim', 'Não']).setRequired(true);
  form.addMultipleChoiceItem().setTitle('Já fez acompanhamento psiquiátrico?').setChoiceValues(['Sim', 'Não']).setRequired(true);
  form.addTextItem().setTitle('Tem algum diagnóstico?').setHelpText('Se tiver, escreva qual (de qualquer origem). Se não, deixe em branco.');
  form.addTextItem().setTitle('Usa algum medicamento?').setHelpText('Se usar, escreva qual. Se não, deixe em branco.');
  form
    .addTextItem()
    .setTitle('Foi encaminhado(a) por algum profissional ou instituição?')
    .setHelpText('Se sim, escreva quem (ex.: escola, UBS, Delegacia da Mulher, médico). Se não, deixe em branco.');
  form
    .addMultipleChoiceItem()
    .setTitle('Quanto você sente que precisa de atendimento agora?')
    .setChoiceValues(URGENCIA)
    .setRequired(true);

  // ---------- 6. Autorização ----------
  form.addPageBreakItem().setTitle('Autorização');
  form
    .addCheckboxItem()
    .setTitle('Autorização (LGPD)')
    .setChoiceValues([
      'Autorizo o Serviço-Escola de Psicologia a guardar estes dados para organizar meu atendimento, conforme a LGPD. ' +
        'Os dados são vistos apenas pela equipe do serviço. No primeiro atendimento vou assinar o contrato, o TCLE e o termo LGPD.',
    ])
    .setRequired(true);

  // ---------- Ramificações ----------
  menor.setChoices([menor.createChoice('Sim', pgResp), menor.createChoice('Não', pgGran)]);
  gran.setChoices([gran.createChoice('Sim', pgCurso), gran.createChoice('Não', pgSaude)]);
  // As demais seções seguem para a próxima (Responsável → Vínculo com o Gran; Curso → Saúde).

  // ---------- Planilha de respostas (fica só no seu Drive) ----------
  var planilha = SpreadsheetApp.create('Agenda SEP — Respostas da inscrição (DADOS SENSÍVEIS)');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, planilha.getId());

  Logger.log('Link público (para os pacientes): ' + form.getPublishedUrl());
  Logger.log('Link de edição do formulário: ' + form.getEditUrl());
  Logger.log('Planilha de respostas: ' + planilha.getUrl());
  Logger.log(
    'Próximos passos: (1) personalize o tema em Formulário > ícone de paleta (imagem de cabeçalho e cor #0D134C); ' +
      '(2) NÃO compartilhe a planilha com link; (3) cole o link público em Configurações > Geral no sistema.'
  );
}
