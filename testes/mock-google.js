// Simulação mínima dos serviços do Google Apps Script, para testar apps-script/Code.gs fora do Google.
(function (G) {
  function Sheet(name, parent) { this.name = name; this.parent = parent; this.rows = []; this.maxR = 1000; this.maxC = 26; }
  Sheet.prototype.getName = function () { return this.name; };
  Sheet.prototype.getFormUrl = function () { return null; };
  Sheet.prototype.getParent = function () { return this.parent; };
  Sheet.prototype.getLastRow = function () { var n = 0; this.rows.forEach(function (r, i) { if (r && r.some(function (x) { return x !== ''; })) n = i + 1; }); return n; };
  Sheet.prototype.getLastColumn = function () { var n = 0; this.rows.forEach(function (r) { if (r) r.forEach(function (x, j) { if (x !== '') n = Math.max(n, j + 1); }); }); return n; };
  Sheet.prototype.getMaxRows = function () { return this.maxR; };
  Sheet.prototype.getMaxColumns = function () { return this.maxC; };
  Sheet.prototype.insertRowsAfter = function (a, n) { this.maxR += n; };
  Sheet.prototype.insertColumnsAfter = function (a, n) { this.maxC += n; };
  Sheet.prototype.setFrozenRows = function () {};
  Sheet.prototype.clearContents = function () { this.rows = []; };
  Sheet.prototype.deleteRow = function (n) { this.rows.splice(n - 1, 1); };
  Sheet.prototype.appendRow = function (r) { this.rows[this.getLastRow()] = r.map(String); };
  Sheet.prototype.getDataRange = function () { return this.getRange(1, 1, Math.max(1, this.getLastRow()), Math.max(1, this.getLastColumn())); };
  Sheet.prototype.getRange = function (r, c, nr, nc) {
    var sh = this; nr = nr || 1; nc = nc || 1;
    if (r + nr - 1 > sh.maxR || c + nc - 1 > sh.maxC) throw new Error('Range fora dos limites: ' + [r, c, nr, nc, sh.maxR, sh.maxC]);
    var rg = {
      setNumberFormat: function () { return rg; }, setFontWeight: function () { return rg; },
      setValues: function (vals) {
        if (vals.length !== nr || vals[0].length !== nc) throw new Error('Tamanho incompatível');
        for (var i = 0; i < nr; i++) { sh.rows[r - 1 + i] = sh.rows[r - 1 + i] || []; for (var j = 0; j < nc; j++) sh.rows[r - 1 + i][c - 1 + j] = String(vals[i][j]); }
        return rg;
      },
      getDisplayValues: function () {
        var out = [];
        for (var i = 0; i < nr; i++) { var row = []; for (var j = 0; j < nc; j++) { var x = (sh.rows[r - 1 + i] || [])[c - 1 + j]; row.push(x === undefined || x === null ? '' : String(x)); } out.push(row); }
        return out;
      },
    };
    rg.getValues = rg.getDisplayValues;
    return rg;
  };
  function SS(id, name) { this.id = id; this.name = name; this.sheets = [new Sheet('Página1', this)]; }
  SS.prototype.getId = function () { return this.id; };
  SS.prototype.getUrl = function () { return 'https://sheets/' + this.id; };
  SS.prototype.getSheets = function () { return this.sheets; };
  SS.prototype.getSheetByName = function (n) { return this.sheets.filter(function (s) { return s.name === n; })[0] || null; };
  SS.prototype.insertSheet = function (n) { var s = new Sheet(n, this); this.sheets.push(s); return s; };
  SS.prototype.deleteSheet = function (s) { this.sheets = this.sheets.filter(function (x) { return x !== s; }); };
  SS.prototype.getSpreadsheetTimeZone = function () { return 'America/Sao_Paulo'; };

  var planilhas = {};
  G.__apagadas = [];
  G.__destino = 'respostas';
  G.__planilhas = planilhas;
  G.__usuarioAtivo = 'secretaria@gran.com';
  G.__dono = 'secretaria@gran.com';
  G.SpreadsheetApp = {
    create: function (n) { var id = 'ss' + Object.keys(planilhas).length; return (planilhas[id] = new SS(id, n)); },
    openById: function (id) { if (!id || G.__apagadas.indexOf(id) >= 0) throw new Error('Documento ' + id + ' ausente'); if (!planilhas[id]) planilhas[id] = new SS(id, id); return planilhas[id]; },
  };
  var props = {}; G.__props = props;
  G.PropertiesService = { getScriptProperties: function () { return { getProperty: function (k) { return props[k] || null; }, setProperty: function (k, v) { props[k] = v; } }; } };
  G.Session = {
    getActiveUser: function () { return { getEmail: function () { return G.__usuarioAtivo; } }; },
    getEffectiveUser: function () { return { getEmail: function () { return G.__dono; } }; },
    getScriptTimeZone: function () { return 'America/Sao_Paulo'; },
  };
  G.LockService = { getScriptLock: function () { return { waitLock: function () {}, releaseLock: function () {} }; } };
  var arquivos = {};
  G.DriveApp = {
    createFile: function (n, c) { var id = 'f' + Object.keys(arquivos).length; arquivos[id] = c; return { getId: function () { return id; } }; },
    getFileById: function (id) { return { setTrashed: function () {}, setContent: function (c) { arquivos[id] = c; }, getBlob: function () { return { getDataAsString: function () { return arquivos[id]; } }; } }; },
  };
  G.MimeType = { HTML: 'text/html' };
  G.__html = '<html>Agenda SEP</html>';
  G.UrlFetchApp = { fetch: function () { return { getResponseCode: function () { return 200; }, getContentText: function () { return G.__html; } }; } };
  G.Utilities = {
    DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 }, sleep: function () {},
    computeDigest: function (alg, t) { var out = []; var h = 2166136261; for (var r = 0; r < 32; r++) { for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i) + r; h = Math.imul(h, 16777619) >>> 0; } out.push((h & 255) > 127 ? (h & 255) - 256 : (h & 255)); } return out; },
    getUuid: function () { return (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : String(Math.random()); },
    parseDate: function (iso) { return new Date(iso + '-03:00'); },
  };
  G.__triggers = [];
  G.ScriptApp = {
    getProjectTriggers: function () { return G.__triggers; },
    newTrigger: function (f) { var t = { getHandlerFunction: function () { return f; } }; var b = { forForm: function () { return b; }, onFormSubmit: function () { return b; }, create: function () { G.__triggers.push(t); } }; return b; },
    getService: function () { return { getUrl: function () { return 'https://script.google.com/a/macros/exec'; } }; },
  };
  G.__emails = [];
  G.__falharEmail = false;
  G.MailApp = { getRemainingDailyQuota: function () { return 100; }, sendEmail: function (a, b, c) { if (G.__falharEmail) throw new Error('falha simulada'); G.__emails.push([a, b, c]); } };
  G.__formResponses = [];
  G.__fstate = {};
  G.FormApp = {
    DestinationType: { SPREADSHEET: 1 },
    EmailCollectionType: { VERIFIED: 1 },
    openById: function (id) {
      var st = G.__fstate[id];
      return {
        getId: function () { return id; },
        getDestinationId: function () { return st ? st.destino : G.__destino; },
        getPublishedUrl: function () { return 'https://docs.google.com/forms/d/e/' + id + '/viewform'; },
        removeDestination: function () { if (st) st.destino = null; else G.__destino = null; },
        setDestination: function (t, d) { if (st) st.destino = d; else G.__destino = d; },
        getResponses: function () { return st ? st.respostas : G.__formResponses; },
        deleteResponse: function (rid) {
          if (st) st.respostas = st.respostas.filter(function (r) { return r.getId() !== rid; });
          else G.__formResponses = G.__formResponses.filter(function (r) { return r.getId() !== rid; });
        },
      };
    },
  };
  var cache = {};
  G.CacheService = { getScriptCache: function () { return { get: function (k) { return k in cache ? cache[k] : null; }, put: function (k, v) { cache[k] = String(v); }, remove: function (k) { delete cache[k]; } }; } };
  G.__cache = cache;
  G.Logger = { log: function () {} };
  G.HtmlService = { XFrameOptionsMode: { ALLOWALL: 1 } };
})(typeof window !== 'undefined' ? window : globalThis);
