/**
 * Agenda SEP — servidor do painel da equipe (Google Apps Script).
 *
 * O que este script faz:
 *  - Serve o painel (a mesma interface do site), mas só a versão que o administrador APROVOU.
 *  - Confere quem está logado com a conta Google e entrega só o que o perfil pode ver:
 *      Secretária: tudo · Somente leitura: tudo, sem alterar · Aluno: o próprio cadastro e os
 *      seus pacientes (nome, idade, status e sessões — sem dados de saúde).
 *  - Guarda os dados numa planilha-banco (uma aba por tipo de registro), que ninguém abre direto.
 *  - Lê as respostas do Google Forms e, depois da importação, apaga-as da planilha e do formulário.
 *  - Avisa por e-mail quando chega uma inscrição com categoria de risco (sem dados de saúde no e-mail).
 *  - Registra cada acesso e cada gravação na aba "acessos" (feita pelo servidor, não pela tela).
 *
 * Implantação: veja apps-script/LEIAME.md.
 */

// ---------- Configuração ----------
var URL_PAINEL = 'https://gustavofloresgran.github.io/agenda-sep/painel-gas.html';
var ID_FORM = '1r08QpTOFI-lBGK5dTqDz-kTOJ3RdTy_KWMRq89cSQTQ';

var COLECOES = ['abordagens', 'categorias', 'salas', 'supervisores', 'alunos', 'pacientes',
  'vinculos', 'sessoes', 'casos', 'mensagens', 'usuarios', 'logs'];
// Tipos dos campos (na planilha tudo é texto; estes voltam como número, verdadeiro/falso ou lista).
var CAMPOS_NUMERO = ['periodo', 'hora', 'numero', 'limitePacientesAluno', 'horasResposta', 'versao'];
var CAMPOS_SIMNAO = ['ativa', 'ativo', 'triagem', 'atendPsico', 'acompPsiq', 'abordagemManual',
  'justificada', 'lembreteEnviado', 'enviada'];
var CAMPOS_LISTA = ['abordagens', 'docs', 'disponibilidade', 'demandasAtende', 'demandasNaoAtende',
  'categorias', 'alunoGran'];
// Campos que o próprio aluno pode alterar no seu cadastro.
var CAMPOS_DO_ALUNO = ['telefone', 'disponibilidade', 'demandasAtende', 'demandasNaoAtende'];
var CATEGORIAS_RISCO = ['Uso de álcool ou outras drogas', 'Pensamentos de morte ou de se machucar',
  'Violência sofrida ou violação de direitos'];

var PROPS = PropertiesService.getScriptProperties();

// =====================================================================
// Funções para o administrador executar no editor
// =====================================================================

/** 1ª vez: cria a planilha-banco, o gatilho do formulário e aprova a versão atual do painel. */
function configurar() {
  exigirDono_();
  if (!PROPS.getProperty('BANCO_ID')) {
    var ss = SpreadsheetApp.create('Agenda SEP — Banco de dados (SIGILOSO)');
    COLECOES.concat(['config', 'acessos']).forEach(function (n) { ss.insertSheet(n); });
    ss.deleteSheet(ss.getSheets()[0]);
    ss.getSheetByName('acessos').appendRow(['em', 'email', 'acao', 'detalhe']);
    PROPS.setProperty('BANCO_ID', ss.getId());
    Logger.log('Planilha-banco criada: ' + ss.getUrl());
  } else {
    Logger.log('Planilha-banco já existe: ' + banco_().getUrl());
  }
  var existe = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'aoReceberInscricao'; });
  if (!existe) ScriptApp.newTrigger('aoReceberInscricao').forForm(ID_FORM).onFormSubmit().create();
  aprovarVersaoDoPainel();
  Logger.log('Pronto. Agora implante: Implantar > Nova implantação > App da Web (veja o LEIAME).');
}

/**
 * Baixa a versão atual do painel do GitHub e passa a servi-la.
 * Mudanças no GitHub só chegam à equipe quando alguém executa esta função.
 */
function aprovarVersaoDoPainel() {
  exigirDono_();
  var r = UrlFetchApp.fetch(URL_PAINEL + '?v=' + Date.now(), { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error('Não consegui baixar o painel (' + r.getResponseCode() + ').');
  var html = r.getContentText('UTF-8');
  if (html.indexOf('Agenda SEP') < 0) throw new Error('O arquivo baixado não parece ser o painel.');
  var id = PROPS.getProperty('PAINEL_ARQ');
  var arq;
  if (id) {
    arq = DriveApp.getFileById(id);
    arq.setContent(html);
  } else {
    arq = DriveApp.createFile('Agenda SEP — painel aprovado.html', html, MimeType.HTML);
    PROPS.setProperty('PAINEL_ARQ', arq.getId());
  }
  var hash = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, html, Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
  PROPS.setProperty('PAINEL_APROVADO_EM', new Date().toISOString());
  registrarAcesso_(Session.getEffectiveUser().getEmail(), 'Aprovou versão do painel', hash.slice(0, 16));
  Logger.log('Versão aprovada (' + Math.round(html.length / 1024) + ' KB, sha256 ' + hash.slice(0, 16) + '…).');
}

/** Libera o painel para ser incorporado no Google Sites (deixa de bloquear iframes). */
function permitirIncorporarNoSites() {
  exigirDono_();
  PROPS.setProperty('PERMITIR_IFRAME', 'sim');
  Logger.log('Incorporação liberada. Recarregue a página do Sites.');
}

// =====================================================================
// Página
// =====================================================================

function doGet() {
  var id = PROPS.getProperty('PAINEL_ARQ');
  if (!id) return HtmlService.createHtmlOutput('<p>O sistema ainda não foi configurado. Execute a função configurar no editor.</p>');
  var out = HtmlService.createHtmlOutput(DriveApp.getFileById(id).getBlob().getDataAsString('UTF-8'))
    .setTitle('Agenda SEP')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  if (PROPS.getProperty('PERMITIR_IFRAME') === 'sim') out.setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  return out;
}

// =====================================================================
// API chamada pelo painel. Entradas e saídas em texto JSON.
//
// PORTA ÚNICA, FECHADA POR PADRÃO: toda função sem "_" no fim pode ser chamada pela
// página por qualquer visitante (o portal dos alunos é público). Por isso as funções de
// dados terminam em "_" (privadas) e só são alcançadas por `api`, que aceita apenas o que
// está em ROTAS. Função nova de dados: crie com "_" e acrescente aqui — esquecer de
// acrescentar a deixa inacessível, nunca exposta.
// Cada função privada confere quem está acessando (quemEsta_, exigirSecretaria_).
// =====================================================================

var ROTAS = {
  carregar: function (j) { return carregar_(j); },
  inicializar: function (j) { return inicializar_(j); },
  salvar: function (j) { return salvar_(j); },
  respostasNovas: function (j) { return respostasNovas_(j); },
  removerRespostas: function (j) { return removerRespostas_(j); },
  excluirDadosPaciente: function (j) { return excluirDadosPaciente_(j); },
  pedirCodigo: function (j) { return pedirCodigo_(j); },
  confirmarCodigo: function (j) { return confirmarCodigo_(j); },
  sair: function (j) { return sair_(j); },
};

function api(fn, json) {
  if (typeof fn !== 'string' || !Object.prototype.hasOwnProperty.call(ROTAS, fn)) throw new Error('Operação desconhecida.');
  return ROTAS[fn](json);
}

// Toda chamada chega como {t: sessão do login por código (ou vazio), d: dados}.
function env_(json) {
  try { return JSON.parse(json || '{}'); } catch (e) { return {}; }
}

function carregar_(json) {
  var q = quemEsta_(env_(json).t);
  if (!ler_('usuarios').length) return JSON.stringify({ tipo: 'vazio', dono: q.dono, email: q.email });
  if (!q.usuario) {
    registrarAcesso_(q.email, 'Acesso negado', '');
    return JSON.stringify({ tipo: 'semAcesso', email: q.email });
  }
  var st = estadoCompleto_();
  var u = q.usuario;
  if (u.papel === 'aluno') st = filtrarParaAluno_(st, u.alunoId, u);
  registrarAcesso_(q.email, 'Abriu o painel', u.papel);
  var resp = u.papel === 'secretaria' ? situacaoRespostas_() : { pendentes: 0, riscoPendente: 0, problema: '' };
  return JSON.stringify({ tipo: 'ok', usuario: u, state: st, pendentes: resp.pendentes, riscoPendente: resp.riscoPendente, avisoRespostas: resp.problema });
}

/** Primeiro uso: grava o estado inicial (dados fictícios). Só o dono do script, e só com o banco vazio. */
function inicializar_(json) {
  var e = env_(json);
  var q = quemEsta_(e.t);
  if (!q.dono) throw new Error('Só o dono do sistema pode inicializar o banco.');
  if (ler_('usuarios').length) throw new Error('O banco já foi inicializado.');
  var st = e.d;
  var sec = st.usuarios.filter(function (x) { return x.papel === 'secretaria'; })[0];
  if (sec) sec.email = q.email;
  comTrava_(function () {
    COLECOES.forEach(function (c) { gravarColecao_(c, st[c] || [], []); });
    gravarConfig_(st.config);
  });
  registrarAcesso_(q.email, 'Inicializou o banco', 'dados fictícios');
  return JSON.stringify({ ok: true });
}

function salvar_(json) {
  var e = env_(json);
  var q = quemEsta_(e.t);
  if (!q.usuario) throw new Error('SEM_ACESSO');
  var d = e.d || {};
  var cols = d.colecoes || {};
  if (q.usuario.papel === 'secretaria') {
    comTrava_(function () {
      COLECOES.forEach(function (c) {
        if (!cols[c]) return;
        // O histórico (logs) só cresce: nada é apagado pela tela.
        gravarColecao_(c, cols[c].salvos || [], c === 'logs' ? [] : (cols[c].removidos || []));
      });
      if (d.config) gravarConfig_(d.config);
    });
    registrarAcesso_(q.email, 'Salvou', Object.keys(cols).map(function (c) {
      return c + ' ' + (cols[c].salvos || []).length + '/' + (cols[c].removidos || []).length;
    }).join(', '));
  } else if (q.usuario.papel === 'aluno') {
    var proprio = ((cols.alunos && cols.alunos.salvos) || []).filter(function (a) { return a.id === q.usuario.alunoId; })[0];
    if (!proprio) throw new Error('Alteração não permitida para o seu perfil.');
    comTrava_(function () {
      var atual = ler_('alunos').filter(function (a) { return a.id === q.usuario.alunoId; })[0];
      if (!atual) throw new Error('Cadastro não encontrado.');
      var limpo = validarCamposDoAluno_(proprio);
      CAMPOS_DO_ALUNO.forEach(function (k) { if (k in limpo) atual[k] = limpo[k]; });
      gravarColecao_('alunos', [atual], []);
    });
    registrarAcesso_(q.email, 'Aluno atualizou o próprio cadastro', CAMPOS_DO_ALUNO.join(', '));
  } else {
    throw new Error('Seu acesso é somente leitura.');
  }
  return JSON.stringify({ ok: true });
}

/** Respostas do formulário ainda não importadas (cabeçalho + linhas, como aparecem na planilha). */
function respostasNovas_(json) {
  exigirSecretaria_(env_(json).t);
  var sh = abaRespostas_();
  if (sh.getLastRow() < 1) return JSON.stringify([]);
  return JSON.stringify(sh.getDataRange().getDisplayValues());
}

/** Apaga da planilha de respostas e do próprio formulário o que já entrou no banco. */
function removerRespostas_(json) {
  var e = env_(json);
  var q = exigirSecretaria_(e.t);
  var ids = {};
  (e.d || []).forEach(function (id) { ids[id] = true; });
  var sh = abaRespostas_();
  var v = sh.getDataRange().getDisplayValues();
  var cab = v[0];
  var cTel = cab.indexOf('Telefone com WhatsApp');
  var apagadas = 0;
  var horarios = {};
  comTrava_(function () {
    for (var i = v.length - 1; i >= 1; i--) {
      var id = v[i][0] + '|' + String(v[i][cTel]).replace(/\D/g, '');
      if (ids[id]) {
        horarios[lerCarimbo_(v[i][0])] = String(v[i][cTel]).replace(/\D/g, '');
        sh.deleteRow(i + 1);
        apagadas++;
      }
    }
  });
  // O Forms guarda uma cópia própria das respostas: apaga também.
  var form = FormApp.openById(ID_FORM);
  var noForm = 0;
  form.getResponses().forEach(function (r) {
    var seg = Math.floor(r.getTimestamp().getTime() / 1000);
    var tel = horarios[seg];
    if (tel === undefined) return;
    var resp = r.getItemResponses().filter(function (x) { return x.getItem().getTitle() === 'Telefone com WhatsApp'; })[0];
    if (resp && String(resp.getResponse()).replace(/\D/g, '') === tel) {
      form.deleteResponse(r.getId());
      noForm++;
    }
  });
  registrarAcesso_(q.email, 'Apagou respostas importadas', apagadas + ' da planilha, ' + noForm + ' do formulário');
  return JSON.stringify({ planilha: apagadas, formulario: noForm });
}

/**
 * Pedido de exclusão (LGPD): apaga os dados pessoais do paciente e o que os repete.
 * Mantém só o que não identifica ninguém (sessões e vínculos, para a estatística do serviço).
 * Exige a Secretária e o nome digitado igual ao do cadastro.
 */
function excluirDadosPaciente_(json) {
  var e = env_(json);
  var q = exigirSecretaria_(e.t);
  var d = e.d || {};
  var id = String(d.id || '');
  var r = comTrava_(function () {
    var p = ler_('pacientes').filter(function (x) { return x.id === id; })[0];
    if (!p) throw new Error('Paciente não encontrado.');
    if (String(d.confirmacao || '').trim() !== String(p.nome || '').trim()) throw new Error('O nome digitado não confere com o cadastro.');
    var emAndamento = ler_('vinculos').some(function (v) { return v.pacienteId === id && (v.status === 'ativo' || v.status === 'aguardando'); });
    if (emAndamento) throw new Error('Encerre o atendimento deste paciente antes de excluir os dados.');
    var nome = String(p.nome || '');
    var tel = String(p.telefone || '').replace(/\D/g, '');
    var anonimo = { id: p.id, nome: 'Paciente excluído (LGPD)', nascimento: '1900-01-01', status: 'encerrado',
      criadoEm: p.criadoEm, entradaFila: p.entradaFila, urgencia: p.urgencia, categorias: [], disponibilidade: [], docs: [],
      telefone: '', email: '', genero: '', renda: '', emergNome: '', emergTel: '', motivo: '', atendPsico: false,
      acompPsiq: false, abordagemManual: false };
    // A linha é regravada inteira: toda coluna que não está no objeto anônimo fica vazia
    // (diagnóstico, medicamento, responsável, foto, contatos…).
    gravarColecao_('pacientes', [anonimo], []);
    var casos = ler_('casos').filter(function (c) { return c.pacienteId === id; }).map(function (c) { return c.id; });
    gravarColecao_('casos', [], casos);
    var msgs = ler_('mensagens').filter(function (m) {
      return (nome && m.nomePara === nome) || (tel && String(m.para || '').replace(/\D/g, '') === tel);
    }).map(function (m) { return m.id; });
    gravarColecao_('mensagens', [], msgs);
    // O histórico guarda o nome no campo "alvo": troca pelo identificador.
    var logs = ler_('logs').filter(function (l) { return nome && l.alvo === nome; });
    logs.forEach(function (l) { l.alvo = 'Paciente ' + id + ' (excluído)'; });
    if (logs.length) gravarColecao_('logs', logs, []);
    return { casos: casos.length, mensagens: msgs.length, historico: logs.length };
  });
  registrarAcesso_(q.email, 'Excluiu dados pessoais de paciente (LGPD)', id + ' · ' + r.casos + ' caso(s), ' + r.mensagens + ' mensagem(ns), ' + r.historico + ' linha(s) do histórico');
  return JSON.stringify(r);
}

// =====================================================================
// Login por código (alunos com e-mail de outra organização do Google)
// =====================================================================

var CODIGO_MINUTOS = 10;
var CODIGO_TENTATIVAS = 5;
var PEDIDOS_POR_HORA = 4;
var SESSAO_HORAS = 6; // máximo do cache do Apps Script
var PEDIDOS_GERAIS_POR_HORA = 40; // teto para todos os e-mails juntos (protege a cota de e-mails)

/** Espera aleatória nas respostas negativas, para o tempo de resposta não revelar se o e-mail existe. */
function esperaAleatoria_() {
  Utilities.sleep(700 + Math.floor(Math.random() * 700));
}

function hash_(t) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, t, Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}

/** Envia um código de 6 dígitos ao e-mail, se for de um aluno liberado. A resposta é sempre a mesma. */
function pedirCodigo_(json) {
  var email = String((env_(json).d || {}).email || '').trim().toLowerCase();
  var cache = CacheService.getScriptCache();
  var generica = JSON.stringify({ ok: true });
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return generica;
  // Já no limite? Responde na hora, sem trava e sem espera: uma enxurrada de pedidos não
  // pode ocupar as vagas de execução que o portal da equipe também usa.
  if (Number(cache.get('lim:geral') || 0) >= PEDIDOS_GERAIS_POR_HORA || Number(cache.get('lim:' + email) || 0) >= PEDIDOS_POR_HORA) {
    return generica;
  }
  // Contadores atualizados com trava, para pedidos simultâneos não escaparem do limite.
  var bloqueio = comTrava_(function () {
    var geral = Number(cache.get('lim:geral') || 0);
    var pedidos = Number(cache.get('lim:' + email) || 0);
    if (geral >= PEDIDOS_GERAIS_POR_HORA) return 'geral';
    if (pedidos >= PEDIDOS_POR_HORA) return 'email';
    cache.put('lim:geral', String(geral + 1), 3600);
    cache.put('lim:' + email, String(pedidos + 1), 3600);
    return '';
  });
  if (bloqueio) {
    registrarAcesso_(email, 'Código bloqueado (muitos pedidos)', bloqueio === 'geral' ? 'limite geral' : 'limite do e-mail');
    return generica;
  }
  var u = usuarioPorEmail_(email, true);
  if (!u) {
    registrarAcesso_(email, 'Pedido de código negado', 'e-mail sem acesso de aluno');
    esperaAleatoria_();
    return generica; // não revela quais e-mails estão cadastrados
  }
  var digitos = hash_(Utilities.getUuid() + Utilities.getUuid()).replace(/\D/g, '');
  var codigo = (digitos + '000000').slice(0, 6);
  cache.put('cod:' + email, JSON.stringify({ h: hash_(email + ':' + codigo), n: 0 }), CODIGO_MINUTOS * 60);
  try {
    // O código vai só no corpo: no assunto ele apareceria na notificação do celular.
    MailApp.sendEmail(email, 'SEP: seu código de acesso',
      'Seu código de acesso ao painel do Serviço-Escola de Psicologia é:\n\n' + codigo + '\n\n' +
      'Ele vale por ' + CODIGO_MINUTOS + ' minutos. Se não foi você que pediu, ignore este e-mail.\n\n' +
      'Mensagem automática do Agenda SEP.');
  } catch (e) {
    // Falha no envio: registra e responde igual (um erro aqui revelaria que o e-mail está cadastrado).
    registrarAcesso_(email, 'FALHA ao enviar código', String(e && e.message || e).slice(0, 200));
    return generica;
  }
  registrarAcesso_(email, 'Código enviado', '');
  return generica;
}

/** Confere o código e cria a sessão do aluno. */
function confirmarCodigo_(json) {
  var d = env_(json).d || {};
  var email = String(d.email || '').trim().toLowerCase();
  var codigo = String(d.codigo || '').replace(/\D/g, '');
  var cache = CacheService.getScriptCache();
  // Ler, contar e conferir a tentativa com trava: sem ela, tentativas simultâneas
  // leriam o mesmo contador e passariam do limite de 5.
  var r = comTrava_(function () {
    var salvo = cache.get('cod:' + email);
    if (!salvo) return 'expirado';
    salvo = JSON.parse(salvo);
    salvo.n++;
    if (salvo.h === hash_(email + ':' + codigo)) {
      cache.remove('cod:' + email);
      return 'ok';
    }
    if (salvo.n >= CODIGO_TENTATIVAS) {
      cache.remove('cod:' + email);
      return 'bloqueado';
    }
    cache.put('cod:' + email, JSON.stringify(salvo), CODIGO_MINUTOS * 60);
    return 'errado:' + salvo.n;
  });
  if (r === 'expirado') throw new Error('Código expirado ou inexistente. Peça um novo código.');
  if (r === 'bloqueado') {
    registrarAcesso_(email, 'Código bloqueado (tentativas)', '');
    throw new Error('Muitas tentativas. Peça um novo código.');
  }
  if (r !== 'ok') {
    registrarAcesso_(email, 'Código incorreto', 'tentativa ' + r.split(':')[1]);
    throw new Error('Código incorreto.');
  }
  var token = hash_(Utilities.getUuid() + Utilities.getUuid() + email);
  cache.put('ses:' + token, email, SESSAO_HORAS * 3600);
  registrarAcesso_(email, 'Entrou por código', '');
  return JSON.stringify({ token: token });
}

function sair_(json) {
  var t = env_(json).t;
  if (t) CacheService.getScriptCache().remove('ses:' + t);
  return JSON.stringify({ ok: true });
}

// =====================================================================
// Gatilho do formulário
// =====================================================================

function aoReceberInscricao(e) {
  // Só o gatilho do Forms entrega um objeto com métodos; chamadas vindas da página não.
  if (!e || !e.response || typeof e.response.getItemResponses !== 'function') return;
  var marcadas = [];
  e.response.getItemResponses().forEach(function (r) {
    if (r.getItem().getTitle() === 'O que te traz até aqui?') marcadas = r.getResponse() || [];
  });
  var risco = marcadas.some(function (m) { return CATEGORIAS_RISCO.indexOf(m) >= 0; });
  if (!risco) return;
  enviarAvisoDeRisco_('Chegou uma inscrição pelo formulário que marcou uma categoria de risco.');
}

/**
 * Avisa a equipe por e-mail (sem nome nem dados de saúde). Se o envio falhar, fica registrado em
 * "acessos" — e o painel mostra a contagem de inscrições de risco ainda não importadas de qualquer jeito.
 */
function enviarAvisoDeRisco_(motivo) {
  var cfg = lerConfig_();
  var para = cfg.emailSep || Session.getEffectiveUser().getEmail();
  try {
    if (MailApp.getRemainingDailyQuota() < 1) throw new Error('cota diária de e-mails esgotada');
    MailApp.sendEmail(para, 'SEP: nova inscrição com sinal de risco',
      motivo + '\n\nAbra o painel, importe as inscrições e avalie o Caso de triagem (POP 9.2):\n' +
      ScriptApp.getService().getUrl() + '\n\nMensagem automática do Agenda SEP.');
    registrarAcesso_(para, 'Aviso de risco enviado', '');
  } catch (e) {
    registrarAcesso_(para, 'FALHA no aviso de risco', String(e && e.message || e).slice(0, 200));
    throw e; // o Google também avisa o dono quando um gatilho falha
  }
}

/** Para o administrador conferir que o aviso chega (execute no editor). */
function testarAvisoDeRisco() {
  exigirDono_();
  enviarAvisoDeRisco_('TESTE: este é um teste do aviso de risco. Nenhuma inscrição nova chegou.');
  Logger.log('Aviso de teste enviado para ' + (lerConfig_().emailSep || Session.getEffectiveUser().getEmail()));
}

/** Quantas respostas ainda não importadas marcaram categoria de risco. */
function contarRiscoPendente_() {
  var sh = abaRespostas_();
  if (sh.getLastRow() < 2) return 0;
  var v = sh.getDataRange().getDisplayValues();
  var col = v[0].indexOf('O que te traz até aqui?');
  if (col < 0) return 0;
  return v.slice(1).filter(function (r) {
    return CATEGORIAS_RISCO.some(function (c) { return String(r[col]).indexOf(c) >= 0; });
  }).length;
}

// =====================================================================
// Identidade e permissões
// =====================================================================

/**
 * Quem está acessando. Duas formas:
 *  - conta Google da organização (equipe): o Google informa o e-mail;
 *  - login por código (alunos de outra organização): sessão criada por confirmarCodigo.
 * Pelo login por código só entram usuários com perfil Aluno.
 */
function quemEsta_(token) {
  var email = String(Session.getActiveUser().getEmail() || '').toLowerCase();
  var via = 'google';
  if (!email && token) {
    email = String(CacheService.getScriptCache().get('ses:' + token) || '');
    via = 'codigo';
  }
  // Vazio quando o Google não revela a conta (ex.: conta de outra organização) e não há sessão.
  if (!email) throw new Error('SEM_IDENTIDADE');
  var dono = via === 'google' && email === String(Session.getEffectiveUser().getEmail() || '').toLowerCase();
  // Pelo login por código só vale o acesso de Aluno (mesmo se o e-mail tiver outro acesso também).
  var u = usuarioPorEmail_(email, via === 'codigo');
  return { email: email, dono: dono, usuario: u, via: via };
}

function usuarioPorEmail_(email, soAluno) {
  var lista = ler_('usuarios').filter(function (x) {
    return String(x.email || '').toLowerCase() === email && x.ativo !== false && (!soAluno || x.papel === 'aluno');
  });
  // Se houver mais de um acesso para o mesmo e-mail, vale o de maior permissão.
  var ordem = { secretaria: 0, leitura: 1, aluno: 2 };
  var pos = function (x) { return x.papel in ordem ? ordem[x.papel] : 9; };
  lista.sort(function (a, b) { return pos(a) - pos(b); });
  if (!lista.length) return null;
  var u = lista[0];
  // Acesso de aluno sem cadastro de aluno correspondente não vale.
  if (u.papel === 'aluno' && !ler_('alunos').some(function (a) { return a.id === u.alunoId; })) return null;
  return u;
}

/**
 * Funções de administração (configurar, aprovar versão, liberar iframe) só podem ser executadas
 * pelo dono do script — no editor, ou logado com a própria conta. Toda função sem "_" no fim pode
 * ser chamada pela página, inclusive por visitantes do portal dos alunos; por isso a trava.
 */
function exigirDono_() {
  var ativo = String(Session.getActiveUser().getEmail() || '').toLowerCase();
  var dono = String(Session.getEffectiveUser().getEmail() || '').toLowerCase();
  if (!ativo || ativo !== dono) throw new Error('Função restrita ao administrador do sistema (execute pelo editor).');
}

/** O aluno é o único gravador que não é da equipe: o servidor confere o formato de tudo que ele manda. */
function validarCamposDoAluno_(a) {
  var out = {};
  if ('telefone' in a) {
    var t = String(a.telefone || '');
    if (t.length > 20 || !/^[0-9()+\-\s]*$/.test(t)) throw new Error('Telefone inválido.');
    out.telefone = t;
  }
  if ('disponibilidade' in a) {
    var d = a.disponibilidade;
    if (!Array.isArray(d) || d.length > 20 || !d.every(function (x) { return /^[1-5]-(17|18|19|20)$/.test(String(x)); })) {
      throw new Error('Disponibilidade inválida.');
    }
    out.disponibilidade = d.map(String).filter(function (x, i, arr) { return arr.indexOf(x) === i; });
  }
  var cats = {};
  ler_('categorias').forEach(function (c) { cats[c.id] = true; });
  ['demandasAtende', 'demandasNaoAtende'].forEach(function (k) {
    if (!(k in a)) return;
    var v = a[k];
    if (!Array.isArray(v) || v.length > 50 || !v.every(function (x) { return cats[String(x)]; })) throw new Error('Demandas inválidas.');
    out[k] = v.map(String).filter(function (x, i, arr) { return arr.indexOf(x) === i; });
  });
  return out;
}

function exigirSecretaria_(token) {
  var q = quemEsta_(token);
  if (!q.usuario || q.usuario.papel !== 'secretaria') throw new Error('Apenas a Secretária pode fazer isso.');
  return q;
}

function filtrarParaAluno_(st, alunoId, usuario) {
  var vinculos = st.vinculos.filter(function (v) { return v.alunoId === alunoId; });
  var idsV = {}, idsP = {};
  vinculos.forEach(function (v) { idsV[v.id] = true; idsP[v.pacienteId] = true; });
  return {
    versao: st.versao,
    config: st.config,
    abordagens: st.abordagens,
    categorias: st.categorias,
    salas: st.salas,
    supervisores: st.supervisores.map(function (s) {
      return { id: s.id, nome: s.nome, email: '', telefone: '', crp: '', abordagens: s.abordagens, ativo: s.ativo, docs: [] };
    }),
    alunos: st.alunos.filter(function (a) { return a.id === alunoId; }),
    // Só o necessário para acompanhar o atendimento: sem contato, renda ou dados de saúde.
    pacientes: st.pacientes.filter(function (p) { return idsP[p.id]; }).map(function (p) {
      return { id: p.id, nome: p.nome, nascimento: p.nascimento, responsavel: p.responsavel, foto: p.foto, status: p.status,
        categorias: [], disponibilidade: [], docs: [] };
    }),
    vinculos: vinculos,
    // Sem as observações da Secretária (podem citar atestados ou motivos de falta).
    sessoes: st.sessoes.filter(function (x) { return idsV[x.vinculoId]; }).map(function (x) {
      var c = JSON.parse(JSON.stringify(x)); delete c.obs; return c;
    }),
    casos: [], mensagens: [], logs: [],
    usuarios: [usuario],
  };
}

// =====================================================================
// Planilha-banco
// =====================================================================

function banco_() {
  var id = PROPS.getProperty('BANCO_ID');
  if (!id) throw new Error('O sistema ainda não foi configurado (execute configurar).');
  return SpreadsheetApp.openById(id);
}
function aba_(nome) {
  var ss = banco_();
  return ss.getSheetByName(nome) || ss.insertSheet(nome);
}
/**
 * A planilha de respostas é a que estiver ligada ao formulário agora (não um endereço fixo):
 * se ela for trocada ou recriada, o sistema acompanha.
 */
function abaRespostas_() {
  var form = FormApp.openById(ID_FORM);
  var ss = null;
  try {
    ss = SpreadsheetApp.openById(form.getDestinationId());
  } catch (e) {
    ss = null;
  }
  if (!ss) throw new Error('SEM_PLANILHA_RESPOSTAS');
  var url = form.getPublishedUrl().replace(/\/viewform.*$/, '');
  var aba = ss.getSheets().filter(function (sh) {
    try { return String(sh.getFormUrl() || '').indexOf(url) === 0; } catch (e) { return false; }
  })[0];
  return aba || ss.getSheets()[0];
}

/** Contagens para o painel; sem planilha de respostas, o painel abre e mostra o aviso. */
function situacaoRespostas_() {
  try {
    var sh = abaRespostas_();
    return { pendentes: Math.max(0, sh.getLastRow() - 1), riscoPendente: contarRiscoPendente_(), problema: '' };
  } catch (e) {
    registrarAcesso_('', 'Planilha de respostas indisponível', String(e && e.message || e).slice(0, 200));
    return { pendentes: 0, riscoPendente: 0, problema: 'A planilha de respostas do formulário não foi encontrada (foi apagada ou desligada do formulário). Novas inscrições não chegam ao sistema. Peça ao administrador para executar recriarPlanilhaDeRespostas no editor.' };
  }
}

/**
 * Cria uma planilha de respostas nova e liga ao formulário (execute no editor).
 * Use quando a planilha de respostas for apagada por engano.
 */
function recriarPlanilhaDeRespostas() {
  exigirDono_();
  var form = FormApp.openById(ID_FORM);
  try { form.removeDestination(); } catch (e) { /* já estava desligado */ }
  var ss = SpreadsheetApp.create('Agenda SEP — Respostas da inscrição (DADOS SENSÍVEIS)');
  // O Google às vezes recusa ligar uma planilha recém-criada: espera e tenta de novo.
  var ligou = false, ultimoErro = null;
  for (var i = 0; i < 4 && !ligou; i++) {
    try {
      if (i) { Utilities.sleep(3000); form = FormApp.openById(ID_FORM); }
      form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
      ligou = true;
    } catch (e) { ultimoErro = e; }
  }
  if (!ligou) {
    try { DriveApp.getFileById(ss.getId()).setTrashed(true); } catch (e) { /* sem permissão para limpar */ }
    throw new Error('O Google não deixou ligar a planilha pelo script (' + (ultimoErro && ultimoErro.message) + '). ' +
      'Faça pelo próprio formulário: Respostas > Vincular ao Planilhas > Criar uma nova planilha. O sistema passa a usá-la sozinho.');
  }
  registrarAcesso_(Session.getEffectiveUser().getEmail(), 'Recriou a planilha de respostas', ss.getId());
  Logger.log('Planilha de respostas recriada: ' + ss.getUrl() + '. Mova-a para a pasta do sistema e não a compartilhe.');
}
function comTrava_(fn) {
  var trava = LockService.getScriptLock();
  trava.waitLock(30000);
  try { return fn(); } finally { trava.releaseLock(); }
}

function estadoCompleto_() {
  var st = { versao: 1, config: lerConfig_() };
  COLECOES.forEach(function (c) { st[c] = ler_(c); });
  // O painel recebe só o histórico recente; a planilha guarda tudo.
  st.logs = st.logs.sort(function (a, b) { return String(b.em).localeCompare(String(a.em)); }).slice(0, 500);
  return st;
}

function codificar_(k, v) {
  if (v === null || v === undefined) return '';
  var t;
  if (CAMPOS_LISTA.indexOf(k) >= 0 || typeof v === 'object') t = JSON.stringify(v);
  else if (typeof v === 'boolean') t = v ? 'TRUE' : 'FALSE';
  else t = String(v);
  // Uma célula do Google Planilhas guarda até 50 mil caracteres; acima disso a gravação falharia pela metade.
  if (t.length > 45000) throw new Error('Valor grande demais no campo "' + k + '".');
  return t;
}
function decodificar_(k, v) {
  if (v === '' || v === null) return undefined;
  if (CAMPOS_NUMERO.indexOf(k) >= 0) return Number(v);
  if (CAMPOS_SIMNAO.indexOf(k) >= 0) return String(v).toUpperCase() === 'TRUE';
  if (CAMPOS_LISTA.indexOf(k) >= 0) { try { return JSON.parse(v); } catch (e) { return v; } }
  return String(v);
}

function ler_(c) {
  var sh = aba_(c);
  if (sh.getLastRow() < 2) return [];
  var v = sh.getDataRange().getDisplayValues();
  var cab = v[0];
  return v.slice(1).filter(function (r) { return r[0] !== ''; }).map(function (r) {
    var o = {};
    cab.forEach(function (k, i) {
      if (!k) return;
      var x = decodificar_(k, r[i]);
      if (x !== undefined) o[k] = x;
    });
    return o;
  });
}

/** Atualiza ou acrescenta registros (pelo id) e apaga os removidos. A 1ª coluna é sempre o id. */
function gravarColecao_(c, salvos, removidos) {
  var sh = aba_(c);
  var v = sh.getLastRow() ? sh.getDataRange().getDisplayValues() : [['id']];
  var cab = v[0].filter(function (k) { return k; });
  if (cab[0] !== 'id') cab = ['id'].concat(cab.filter(function (k) { return k !== 'id'; }));
  salvos.forEach(function (o) { Object.keys(o).forEach(function (k) { if (cab.indexOf(k) < 0) cab.push(k); }); });
  var linhaDe = {};
  for (var i = 1; i < v.length; i++) if (v[i][0]) linhaDe[v[i][0]] = i + 1;
  if (sh.getMaxColumns() < cab.length) sh.insertColumnsAfter(sh.getMaxColumns(), cab.length - sh.getMaxColumns());
  sh.getRange(1, 1, 1, cab.length).setNumberFormat('@').setValues([cab]).setFontWeight('bold');
  sh.setFrozenRows(1);
  var novas = [];
  salvos.forEach(function (o) {
    var linha = cab.map(function (k) { return codificar_(k, o[k]); });
    if (linhaDe[o.id]) sh.getRange(linhaDe[o.id], 1, 1, cab.length).setNumberFormat('@').setValues([linha]);
    else novas.push(linha);
  });
  if (novas.length) {
    var ini = Math.max(sh.getLastRow(), 1) + 1;
    if (sh.getMaxRows() < ini + novas.length - 1) sh.insertRowsAfter(sh.getMaxRows(), ini + novas.length - 1 - sh.getMaxRows());
    sh.getRange(ini, 1, novas.length, cab.length).setNumberFormat('@').setValues(novas);
  }
  removidos.map(function (id) { return linhaDe[id]; }).filter(Boolean)
    .sort(function (a, b) { return b - a; })
    .forEach(function (n) { sh.deleteRow(n); });
}

function lerConfig_() {
  var sh = aba_('config');
  var o = {};
  if (sh.getLastRow() < 1) return o;
  sh.getDataRange().getDisplayValues().forEach(function (r) {
    if (r[0]) { var x = decodificar_(r[0], r[1]); if (x !== undefined) o[r[0]] = x; }
  });
  return o;
}
function gravarConfig_(cfg) {
  var sh = aba_('config');
  var linhas = Object.keys(cfg).map(function (k) { return [k, codificar_(k, cfg[k])]; });
  sh.clearContents();
  if (linhas.length) sh.getRange(1, 1, linhas.length, 2).setNumberFormat('@').setValues(linhas);
}

function registrarAcesso_(email, acao, detalhe) {
  try {
    aba_('acessos').appendRow([new Date().toISOString(), email || '(desconhecido)', acao, detalhe || '']);
  } catch (e) { /* o banco pode não existir ainda */ }
}

/** "02/12/2026 15:10:43" (como aparece na planilha) -> segundos desde 1970. */
function lerCarimbo_(t) {
  var m = String(t).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2}):(\d{2})/);
  if (!m) return -1;
  var tz = abaRespostas_().getParent().getSpreadsheetTimeZone();
  var iso = m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2) + 'T' + ('0' + m[4]).slice(-2) + ':' + m[5] + ':' + m[6];
  return Math.floor(Utilities.parseDate(iso, tz, "yyyy-MM-dd'T'HH:mm:ss").getTime() / 1000);
}
