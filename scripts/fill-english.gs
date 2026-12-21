// One-time administrative helper, never exposed by the normal content export.
// It only fills blank English cells after validating every Malay source row.
function ligaFillEnglish(seed, commit) {
  var book = SpreadsheetApp.openById(spreadsheetId());
  var allowed = {
    '/utama': ['SECTION', 'TITLE', 'DESCRIPTION'],
    '/sejarah': ['TITLE', 'DESCRIPTION'],
    Elemen: ['CATEGORY', 'ELEMENT', 'DESCRIPTION'],
  };
  var changes = [];
  var backup = {};
  var preserved = 0;
  Object.keys(allowed).forEach(function (name) {
    var sheet = book.getSheetByName(name);
    if (!sheet || !seed.sheets[name]) throw new Error('Missing editorial sheet');
    var values = sheet.getDataRange().getDisplayValues();
    var headers = values[0].map(function (value) { return value.trim().toUpperCase(); });
    var rows = seed.sheets[name];
    if (values.slice(rows.length + 1).some(function (row) { return row.some(function (value) { return String(value).trim(); }); })) throw new Error('Rows changed; review required');
    backup[name] = [];
    rows.forEach(function (entry, index) {
      var row = values[index + 1] || [];
      Object.keys(entry.expectedMalay).forEach(function (field) {
        var col = headers.indexOf(field);
        if (col < 0 || headers.lastIndexOf(field) !== col) throw new Error('Invalid Malay header');
        var actual = String(row[col] || '').replace(/\r\n?/g, '\n').trim();
        if (actual !== entry.expectedMalay[field]) throw new Error('Malay source changed; review required');
      });
      var saved = {};
      allowed[name].forEach(function (field) {
        var col = headers.indexOf(field);
        if (col < 0 || headers.lastIndexOf(field) !== col) throw new Error('Invalid English header');
        var cell = sheet.getRange(index + 2, col + 1);
        saved[field] = { value: cell.getValue(), formula: cell.getFormula() };
        if (String(row[col] || '').trim() || cell.getFormula()) { preserved++; return; }
        var text = entry.english[field];
        if (typeof text !== 'string' || text.length > 12000 || /^[=+@]/.test(text)) throw new Error('Invalid reviewed English');
        if (text) changes.push({ sheet: sheet, row: index + 2, col: col + 1, value: text });
      });
      backup[name].push(saved);
    });
  });
  if (commit) {
    // Recheck all target cells before the first write. Never replace user copy.
    changes.forEach(function (change) {
      var cell = change.sheet.getRange(change.row, change.col);
      if (cell.getValue() !== '' || cell.getFormula()) throw new Error('English edited concurrently; retry review');
    });
    changes.forEach(function (change) { change.sheet.getRange(change.row, change.col).setValue(change.value); });
    SpreadsheetApp.flush();
    CacheService.getScriptCache().remove('liga-site-content-manual-v1');
  }
  return { ok: true, committed: !!commit, filled: changes.length, preserved: preserved, backup: backup };
}
