// Read-only bilingual export from the single Elemen sheet. Column lookup is by
// header name, not position; no deleted legacy tabs or private sheets are read.
function ligaSiteContent() {
  var cache = CacheService.getScriptCache();
  var saved = cache.get('liga-site-content-elemen-v2');
  if (saved) return ContentService.createTextOutput(saved).setMimeType(ContentService.MimeType.JSON);
  try {
    var book = SpreadsheetApp.openById(spreadsheetId());
    var sheet = book.getSheetByName('Elemen');
    if (!sheet) throw new Error('Missing editorial sheet');
    if (sheet.getLastRow() > 2001 || sheet.getLastColumn() > 100) throw new Error('Editorial sheet exceeds safety limits');
    var values = sheet.getDataRange().getDisplayValues();
    var headers = (values.shift() || []).map(function (value) { return value.trim().toUpperCase(); });
    var fields = ['SEKSYEN', 'KATEGORI', 'ELEMEN', 'PENERANGAN'];
    var english = [null, 'CATEGORY', 'ELEMENT', 'DESCRIPTION'];
    fields.concat(english.filter(Boolean)).forEach(function (field) {
      if (headers.indexOf(field) < 0 || headers.indexOf(field) !== headers.lastIndexOf(field)) throw new Error('Invalid editorial headers');
    });
    var cell = function (row, field) {
      var value = String(row[headers.indexOf(field)] || '').replace(/\r\n?/g, '\n').trim();
      if (value.length > 12000) throw new Error('Editorial cell too long');
      return value;
    };
    var rows = values.map(function (row) {
      var my = {};
      var en = {};
      fields.forEach(function (field, index) {
        my[field] = cell(row, field);
        if (english[index]) en[field] = cell(row, english[index]);
      });
      return { my: my, en: en };
    }).filter(function (row) {
      return fields.some(function (field) { return row.my[field]; })
        || Object.keys(row.en).some(function (field) { return row.en[field]; });
    });
    var output = JSON.stringify({ ok: true, version: 2, translation: 'sheet', sheets: { Elemen: rows } });
    if (output.length < 90000) cache.put('liga-site-content-elemen-v2', output, 60);
    return ContentService.createTextOutput(output).setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return reply({ ok: false, code: 'editorial_unavailable' });
  }
}
