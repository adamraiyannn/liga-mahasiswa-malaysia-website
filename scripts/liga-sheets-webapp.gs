// Liga v2 — Google Apps Script web app for /daftar submissions.
//
// DEPLOYMENT (one-time, free, no credit card):
// 1. Open https://script.google.com/
// 2. New project. Paste this code. Replace SPREADSHEET_ID below with your
//    Google Sheets ID (the long id in the Sheets URL), or store it once as the
//    SHEET_ID script property in Project Settings → Script Properties.
// 3. Deploy as web app: Execute as "Me", Who has access: "Anyone".
// 4. Copy the deployed web app URL into .env as VITE_SHEETS_WEBAPP_URL,
//    then redeploy the website.
// 5. Share the Google Sheet (Viewer or Editor) with the Google account that
//    deployed this script if it is not already owned by that account.
//
// The script appends one row per registration to the sheet named "Ahli".
// Before a row is written the applicant must open a one-time link that this
// script emails them, so every row carries an address that was proven to exist.
// Sheet columns (row 1):
// REKOD | ID | WAKTU | NAMA | EMEL | TELEFON | INSTAGRAM | TEMPAT | INSTITUSI |
// AKRONIM | CAWANGAN | FAKULTI | KURSUS | PERINGKAT | TAHUN | STATUS |
// MEMULAKAN | PENGLIBATAN | PENGALAMAN | MOTIVASI | KEPAKARAN | JAWATAN | KEBANGSAAN

// The repository copy keeps a placeholder so no live id is committed. The
// deployed project either substitutes the id here or stores it once as the
// SHEET_ID script property (Project Settings → Script Properties).
const SPREADSHEET_ID = 'REPLACE_ME_WITH_YOUR_SHEET_ID';
const SHEET_NAME = 'Ahli';

// Email verification. The form asks for an address, then emails a one-time
// link. Opening it proves the address belongs to the applicant and stamps it as
// verified for twelve hours, so the form can be finished at an unhurried pace —
// and a row is only written for a confirmed address. Tokens and stamps live in
// script properties (never in the sheet) and MailApp's free quota is 100
// recipients per day.
const VERIFY_BASE = 'https://ligamahasiswa.pages.dev/sahkan/';
// The sender name is the organisation, not the short wordmark, so the inbox
// line and the "from" column read the same as the site's own footer.
const SENDER_NAME = 'Liga Mahasiswa Malaysia';
const LINK_TTL_MS = 30 * 60 * 1000;
const LINK_TTL_MINUTES = Math.round(LINK_TTL_MS / 60000);
// A stamp outlives a single sitting at the form, but not much more: the address
// must be re-proved after half a day, which keeps a share device from leaving a
// confirmed address behind for long. It is single use either way.
const VERIFIED_MS = 12 * 60 * 60 * 1000;
const LINK_COOLDOWN_MS = 60 * 1000;
const LINK_MAX_SENDS_PER_HOUR = 5;
const TOKEN_PREFIX = 'vlink_';
const REQUEST_PREFIX = 'vreq_';
const VERIFIED_PREFIX = 'vok_';

const COLUMN_ORDER = [
  'REKOD', 'ID', 'WAKTU', 'NAMA', 'EMEL', 'TELEFON', 'INSTAGRAM', 'TEMPAT',
  'INSTITUSI', 'AKRONIM', 'CAWANGAN', 'FAKULTI', 'KURSUS', 'PERINGKAT', 'TAHUN',
  'STATUS', 'MEMULAKAN', 'PENGLIBATAN', 'PENGALAMAN', 'MOTIVASI', 'KEPAKARAN',
  'JAWATAN', 'KEBANGSAAN',
];

function doGet(e) {
  if (e && e.parameter && e.parameter.action === 'site-content') return ligaSiteContent();
  return ContentService.createTextOutput('Liga v2 registration web app is running.')
    .setMimeType(ContentService.MimeType.TEXT);
}

function reply(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

// Cache only the card projection, never the full private registration rows.
function publicMemberRows(sheet, campuses) {
  campuses = campuses || [];
  const rows = sheet.getDataRange().getValues();
  const headers = (rows.shift() || []).map(value => String(value).trim().toUpperCase());
  const get = (row, key) => {
    const index = headers.indexOf(key);
    return String(row[index < 0 ? COLUMN_ORDER.indexOf(key) : index] || '').trim();
  };
  return rows.filter(row => {
    const id = get(row, 'ID');
    const name = get(row, 'NAMA');
    return /^\d+$/.test(id) && name;
  }).map(row => {
    const national = get(row, 'KEBANGSAAN').toLowerCase() === 'yes';
    const campus = campuses.find(value => national ? value.national : value.institution.toLowerCase() === get(row, 'INSTITUSI').toLowerCase());
    return {
      id: Number(get(row, 'ID')), name: get(row, 'NAMA'),
      branch: national ? 'Liga Mahasiswa Malaysia' : campus ? campus.shortName : memberBranch(get(row, 'AKRONIM'), get(row, 'INSTITUSI')),
      category: get(row, 'JAWATAN') || (get(row, 'STATUS').toLowerCase() === 'alumni' ? 'Alumni' : 'Ahli'),
      national,
      ...(campus ? { campusId: campus.id } : {}),
      email: get(row, 'EMEL'), instagram: get(row, 'INSTAGRAM'),
    };
  });
}

function filterMemberRows(members, query) {
  query = String(query || '').trim().toLocaleLowerCase('ms-MY');
  if (!query || query.length > 150) return { ok: false, code: 'invalid' };
  const numeric = /^#?\d+$/.test(query);
  return { ok: true, members: members.filter(member => numeric
    ? member.id === Number(query.replace('#', ''))
    : member.name.toLocaleLowerCase('ms-MY').includes(query)
      || member.name.replace(/(^|\s)(?:binti|bin|a\s*\/\s*[lp])(?=\s|$)/gi, ' ').replace(/\s+/g, ' ').trim().toLocaleLowerCase('ms-MY').includes(query)) };
}

function searchMembers(sheet, query) {
  return filterMemberRows(publicMemberRows(sheet), query);
}

function cachedMemberSearch(query) {
  query = String(query || '').trim();
  if (!query || query.length > 150) return { ok: false, code: 'invalid' };
  let cache;
  let members;
  try {
    cache = CacheService.getScriptCache();
    const saved = cache.get('public_member_cards_v2');
    if (saved) members = JSON.parse(saved);
  } catch (_) { /* A cache failure must never disable lookup. */ }
  if (!Array.isArray(members)) {
    members = publicMemberRows(getSheet());
    const json = JSON.stringify(members);
    // Conservative bound for CacheService's 100 KB per-value limit, including
    // multi-byte names. Larger directories simply use the uncached path.
    if (cache && json.length < 30000) {
      try { cache.put('public_member_cards_v2', json, 30); } catch (_) { /* Optional. */ }
    }
  }
  return filterMemberRows(members, query);
}

function memberBranch(acronym, institution) {
  const code = String(acronym || '').trim();
  if (code.toUpperCase() === 'UTEM') return 'SPARC UTeM';
  return 'Liga Mahasiswa ' + (code || String(institution || '').trim() || 'Malaysia');
}

function publicCampusRows() {
  const sheet = SpreadsheetApp.openById(spreadsheetId()).getSheetByName('Kampus');
  if (!sheet) throw new Error('Missing Kampus sheet');
  const rows = sheet.getDataRange().getDisplayValues();
  const headers = (rows.shift() || []).map(value => String(value).trim().toUpperCase());
  const required = ['INSTITUSI', 'NAMA PENUH', 'NAMA PENDEK', 'TERAS', 'SLOGAN', 'INSTAGRAM'];
  if (required.some(key => headers.indexOf(key) < 0)) throw new Error('Invalid Kampus headers');
  const get = (row, key) => String(row[headers.indexOf(key)] || '').trim();
  const ids = {};
  return rows.filter(row => row.some(value => String(value).trim())).map(row => {
    const institution = get(row, 'INSTITUSI');
    const name = get(row, 'NAMA PENUH');
    const shortName = get(row, 'NAMA PENDEK');
    if (!institution || !name || !shortName) throw new Error('Incomplete Kampus row');
    const national = institution.toLowerCase() === 'malaysia';
    const id = shortName === 'SPARC UTeM' ? 'sparc' : shortName.replace(/^Liga Mahasiswa\s+/i, '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (!id || ids[id]) throw new Error('Duplicate Kampus short name');
    ids[id] = true;
    return { id, institution, name, shortName, principles: get(row, 'TERAS').split(',').map(value => value.trim()).filter(Boolean), slogan: get(row, 'SLOGAN'), instagram: get(row, 'INSTAGRAM').replace(/^@/, ''), national };
  });
}

// Installed owner-authorized triggers publish only the public projection.
// The bearer secret is a script property, never frontend code or source control.
function syncPublicDirectory() {
  const properties = PropertiesService.getScriptProperties();
  const secret = properties.getProperty('DIRECTORY_SYNC_KEY');
  const target = properties.getProperty('DIRECTORY_SYNC_URL');
  if (!secret || !target) return;
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) { properties.setProperty('DIRECTORY_DIRTY', '1'); return; }
  try {
    if (Date.now() - Number(properties.getProperty('DIRECTORY_LAST_SYNC') || 0) < 1500) { properties.setProperty('DIRECTORY_DIRTY', '1'); return; }
    const campuses = publicCampusRows();
    const payload = JSON.stringify({ campuses, members: publicMemberRows(getSheet(), campuses) });
    const digest = Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, payload));
    if (digest !== properties.getProperty('DIRECTORY_LAST_HASH')) {
      const response = UrlFetchApp.fetch(target, { method: 'post', contentType: 'application/json', headers: { Authorization: 'Bearer ' + secret }, payload, muteHttpExceptions: true });
      if (response.getResponseCode() !== 200) throw new Error('Edge sync HTTP ' + response.getResponseCode());
      if (!JSON.parse(response.getContentText()).ok) throw new Error('Edge sync rejected the public projection');
      properties.setProperty('DIRECTORY_LAST_HASH', digest);
      properties.setProperty('DIRECTORY_LAST_SYNC', String(Date.now()));
    }
    properties.deleteProperty('DIRECTORY_DIRTY');
    properties.deleteProperty('DIRECTORY_SYNC_ERROR');
  } catch (error) {
    properties.setProperty('DIRECTORY_DIRTY', '1');
    properties.setProperty('DIRECTORY_SYNC_ERROR', String(error).split(secret).join('[redacted]').slice(0,300));
  }
  finally { lock.releaseLock(); }
}

function directorySheetChanged(event) {
  if (event && event.range && ['Ahli', 'Kampus'].indexOf(event.range.getSheet().getName()) < 0) return;
  PropertiesService.getScriptProperties().setProperty('DIRECTORY_DIRTY', '1');
  syncPublicDirectory();
}

function retryDirectorySync() {
  if (PropertiesService.getScriptProperties().getProperty('DIRECTORY_DIRTY') === '1') syncPublicDirectory();
}

function installDirectorySync() {
  const triggers = ScriptApp.getProjectTriggers();
  // One edit trigger, one structural/order trigger and one cheap retry timer.
  if (!triggers.some(trigger => trigger.getHandlerFunction() === 'directorySheetChanged' && trigger.getEventType() === ScriptApp.EventType.ON_EDIT)) ScriptApp.newTrigger('directorySheetChanged').forSpreadsheet(spreadsheetId()).onEdit().create();
  if (!triggers.some(trigger => trigger.getHandlerFunction() === 'directorySheetChanged' && trigger.getEventType() === ScriptApp.EventType.ON_CHANGE)) ScriptApp.newTrigger('directorySheetChanged').forSpreadsheet(spreadsheetId()).onChange().create();
  if (!triggers.some(trigger => trigger.getHandlerFunction() === 'retryDirectorySync')) ScriptApp.newTrigger('retryDirectorySync').timeBased().everyMinutes(1).create();
  PropertiesService.getScriptProperties().setProperty('DIRECTORY_DIRTY', '1');
  syncPublicDirectory();
}

function doPost(e) {
  let registrationLock;
  try {
    let body;
    if (e.postData && e.postData.contents) {
      if (e.postData.contents.length > 32768) return reply({ ok: false, code: 'tooLarge' });
      body = JSON.parse(e.postData.contents);
    } else {
      body = e.parameter || {};
    }

    if (!body || typeof body !== 'object' || Array.isArray(body)) return reply({ ok: false, code: 'invalid' });
    const emel = String(body.emel || '').trim().toLowerCase();
    const action = String(body.action || 'daftar');
    // Public search is served by the rate-limited edge index, not this URL.
    if (action === 'ahli') return reply({ ok: false, code: 'disabled' });
    if (['daftar', 'pautan', 'status', 'sahkan'].indexOf(action) < 0) return reply({ ok: false, code: 'invalid' });

    // The link and the status poll only read or write token and stamp
    // properties, so they never open the sheet.
    if (action === 'sahkan') return reply(consumeLink(body.token));
    if (action === 'status') {
      const expiresAt = readVerified(emel);
      return reply({ ok: true, verified: Boolean(expiresAt), expiresAt: expiresAt || 0 });
    }

    const sheet = getSheet();

    // One member per email address and one member per phone number. The check
    // runs before ID/REKOD allocation so a rejected attempt leaves no gap, and
    // before a link is emailed so quota is never spent on an existing member.
    const duplicate = findDuplicate(sheet, emel, body.telefon);
    if (duplicate) {
      return reply({ ok: false, code: 'duplicate', field: duplicate });
    }

    if (action === 'pautan') {
      const sent = sendLink(emel, body.bahasa);
      if (!sent.ok) {
        return reply({ ok: false, code: 'verify', reason: sent.reason, retryAfter: sent.retryAfter || 0 });
      }
      return reply({ ok: true, sent: true, expiresIn: Math.round(LINK_TTL_MS / 1000) });
    }

    if (!readVerified(emel)) {
      return reply({ ok: false, code: 'verify', reason: 'unverified' });
    }

    registrationLock = LockService.getScriptLock();
    if (!registrationLock.tryLock(5000)) return reply({ ok: false, code: 'busy' });
    // Recheck inside the same lock as allocation and append.
    const concurrentDuplicate = findDuplicate(sheet, emel, body.telefon);
    if (concurrentDuplicate) return reply({ ok: false, code: 'duplicate', field: concurrentDuplicate });
    if (!readVerified(emel)) return reply({ ok: false, code: 'verify', reason: 'unverified' });
    const now = new Date();
    const waktu = Utilities.formatDate(now, 'Asia/Kuala_Lumpur', 'dd/MM/yyyy HH:mm:ss');
    const rekod = nextRekod(sheet);
    const memberId = nextMemberId(sheet);

    const values = {};
    values['REKOD'] = rekod;
    values['ID'] = memberId;
    values['WAKTU'] = waktu;
    values['NAMA'] = databaseName(body.nama);
    values['EMEL'] = emel;
    values['TELEFON'] = String(body.telefon || '').replace(/\D/g, '').replace(/^0+/, '');
    values['INSTAGRAM'] = body.instagram || '';
    // Old open forms still send alamat; new forms request only the locality.
    values['TEMPAT'] = body.tempat || body.alamat || '';
    values['INSTITUSI'] = body.institusi || '';
    values['AKRONIM'] = body.akronim || '';
    values['CAWANGAN'] = body.cawangan || body.kampus || '';
    values['FAKULTI'] = body.fakulti || '';
    values['KURSUS'] = body.kursus || '';
    values['PERINGKAT'] = body.peringkat || '';
    values['TAHUN'] = body.tahun || '';
    values['STATUS'] = body.status || '';
    values['MEMULAKAN'] = body.memulakan || '';
    values['PENGLIBATAN'] = body.penglibatan || '';
    values['PENGALAMAN'] = body.pengalaman || '';
    values['MOTIVASI'] = body.motivasi || '';
    values['KEPAKARAN'] = body.kepakaran || '';

    // JAWATAN and KEBANGSAAN are staff-only sheet columns. New rows leave them
    // empty regardless of anything a public client sends in its payload.
    const row = COLUMN_ORDER.map(col => safeSheetValue(values[col] || ''));
    sheet.appendRow(row);
    try { CacheService.getScriptCache().remove('public_member_cards_v2'); } catch (_) { /* Optional cache. */ }
    // Keep WAKTU as plain text so the dd/MM/yyyy order never depends on the
    // spreadsheet locale (a parsed date could flip day and month).
    const appendedRow = sheet.getLastRow();
    sheet.getRange(appendedRow, COLUMN_ORDER.indexOf('WAKTU') + 1)
      .setNumberFormat('@')
      .setValue(waktu);

    // The stamp is single use: another registration from this address needs a
    // fresh link, which also keeps the duplicate guard honest.
    clearVerification(emel);
    SpreadsheetApp.flush();
    registrationLock.releaseLock();
    registrationLock = null;
    // A sync outage must not undo a successful registration; the dirty retry
    // trigger will publish it later without emailing or resubmitting anything.
    try { directorySheetChanged(); } catch (_) { /* Owner trigger retries. */ }
    return reply({ ok: true, rekod, id: memberId, waktu });
  } catch (err) {
    return reply({ ok: false, code: 'server' });
  } finally { if (registrationLock && registrationLock.hasLock()) registrationLock.releaseLock(); }
}

function databaseName(value) {
  return String(value || '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('ms-MY')
    .replace(/(^|[^\p{L}\p{M}])(\p{L})/gu, function (_match, prefix, letter) { return prefix + letter.toLocaleUpperCase('ms-MY'); });
}

function safeSheetValue(value) {
  // Untrusted text must never become a Sheets formula or an external data fetch.
  return typeof value === 'string' && /^[=+\-@\t\r]/.test(value) ? "'" + value : value;
}

function spreadsheetId() {
  const configured = String(SPREADSHEET_ID || '');
  if (configured && configured.indexOf('REPLACE_ME') !== 0) return configured;
  const stored = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  if (stored) return stored;
  throw new Error('Set SPREADSHEET_ID in the script or a SHEET_ID script property.');
}

function getSheet() {
  const ss = SpreadsheetApp.openById(spreadsheetId());
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(COLUMN_ORDER);
  }
  // One-cell migration: preserve all historical responses and column positions.
  const properties = PropertiesService.getScriptProperties();
  if (properties.getProperty('SCHEMA_TEMPAT') !== '1') {
    const placeHeader = sheet.getRange(1, COLUMN_ORDER.indexOf('TEMPAT') + 1);
    const header = String(placeHeader.getValue()).trim().toUpperCase();
    if (header === 'ALAMAT') placeHeader.setValue('TEMPAT');
    if (header === 'ALAMAT' || header === 'TEMPAT') properties.setProperty('SCHEMA_TEMPAT', '1');
  }
  if (properties.getProperty('SCHEMA_CAWANGAN') !== '1') {
    const cell = sheet.getRange(1, COLUMN_ORDER.indexOf('CAWANGAN') + 1);
    const header = String(cell.getValue()).trim().toUpperCase();
    if (header === 'KAMPUS') cell.setValue('CAWANGAN');
    if (header === 'KAMPUS' || header === 'CAWANGAN') properties.setProperty('SCHEMA_CAWANGAN', '1');
  }
  return sheet;
}

// Script properties are keyed by a SHA-256 hash, so neither the sheet nor a
// property name ever contains the address or the token itself.
function hashKey(value) {
  const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(value).trim().toLowerCase());
  return digest.map(function (byte) {
    return ((byte & 0xff) + 0x100).toString(16).slice(1);
  }).join('');
}

function readRecord(key) {
  try {
    const raw = PropertiesService.getScriptProperties().getProperty(key);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    return null;
  }
}

function verifLink(token, lang) {
  return VERIFY_BASE + '?t=' + encodeURIComponent(token) + '&b=' + (String(lang).toUpperCase() === 'EN' ? 'EN' : 'MY');
}

// The email speaks the language the visitor chose on the site: the form sends
// `bahasa` with the request, so an English reader never gets Malay copy.
function verifCopy(lang) {
  const minutes = LINK_TTL_MINUTES;
  if (String(lang).toUpperCase() === 'EN') {
    return {
      html: 'en',
      eyebrow: 'Email verification',
      title: 'Verify your email',
      lead: 'Press the button below to confirm this address and go back to your registration.',
      expiry: 'This link is valid for ' + minutes + ' minutes.',
      action: 'Verify my email',
      ignore: 'If you did not request this link, ignore this email.',
      subject: 'Verify Your Email',
      // Read by the inbox list and the phone's push notification, where a long
      // run of wordmark text used to crowd out any useful sentence. It is long
      // enough to fill the preview on its own, so the card's wordmark never
      // trails after it.
      preheader: 'Confirm this address to continue your Liga Mahasiswa Malaysia registration. The link is valid for ' + minutes + ' minutes and can be used once. If you did not request this link, ignore this email.',
    };
  }
  return {
    html: 'ms',
    eyebrow: 'Pengesahan emel',
    title: 'Sahkan emel anda',
    lead: 'Tekan butang di bawah untuk mengesahkan emel ini dan kembali kepada pendaftaran anda.',
    expiry: 'Pautan ini sah selama ' + minutes + ' minit.',
    action: 'Sahkan emel saya',
    ignore: 'Jika anda tidak meminta pautan ini, abaikan emel ini.',
    subject: 'Sahkan Emel Anda',
    preheader: 'Sahkan emel ini untuk meneruskan pendaftaran Liga Mahasiswa Malaysia. Pautan ini sah selama ' + minutes + ' minit dan hanya boleh digunakan sekali. Jika anda tidak meminta pautan ini, abaikan emel ini.',
  };
}

// Plain-text fallback for clients that refuse HTML. The raw URL is the only way
// a text-only reader can open the link, so it is printed here and nowhere else.
// It opens with the same sentence the HTML preheader carries, so a text-only
// preview still says something useful.
function verifMessage(token, lang) {
  const copy = verifCopy(lang);
  return [
    copy.preheader,
    '',
    copy.lead,
    verifLink(token, lang),
    '',
    copy.expiry,
    '',
    copy.ignore,
  ].join('\n');
}

// Monochrome, table-based email built from the site's own tokens: Ink #141414
// for text and the button, Graphite #404040 for secondary copy, Silver #BDBDBD
// for rules and Paper #F2F2F2 for the button row. No web fonts, images or
// scripts, and the address is never printed as text — only the href carries it.
function verifHtml(token, lang) {
  const copy = verifCopy(lang);
  const url = verifLink(token, lang);
  const rule = '<div style="height:1px;background:#BDBDBD;line-height:1px;font-size:0;">&nbsp;</div>';
  // Inbox lists and phone notifications show the first line of the body, so the
  // card's own wordmark must not be it. This hidden line is read first, and the
  // filler after it stops the client padding the preview with the card's text.
  const filler = '&#8199;&#65279;&#847;&zwnj;'.repeat(8);
  const preheader = '<div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;color:#F2F2F2;">' + copy.preheader + filler + '</div>';
  return `<!doctype html>
<html lang="${copy.html}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><title>${copy.title}</title></head>
<body style="margin:0;padding:0;background:#F2F2F2;">
${preheader}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#F2F2F2;padding:40px 16px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background:#FFFFFF;border:1px solid #BDBDBD;border-radius:4px;">
<tr><td style="padding:40px 40px 0 40px;">
<p style="margin:0;font:700 24px/1 Arial,Helvetica,sans-serif;letter-spacing:-.045em;color:#141414;">LIGA</p>
<p style="margin:8px 0 0 0;font:400 12px/1.6 Arial,Helvetica,sans-serif;color:#404040;">Liga Mahasiswa Malaysia</p>
</td></tr>
<tr><td style="padding:28px 40px 0 40px;">${rule}</td></tr>
<tr><td style="padding:32px 40px 0 40px;">
<p style="margin:0 0 12px 0;font:400 12px/1.6 Arial,Helvetica,sans-serif;color:#404040;">${copy.eyebrow}</p>
<h1 style="margin:0;font:700 32px/1.15 Arial,Helvetica,sans-serif;letter-spacing:-.035em;color:#141414;">${copy.title}</h1>
</td></tr>
<tr><td style="padding:24px 40px 0 40px;">
<p style="margin:0;font:400 17px/1.6 Arial,Helvetica,sans-serif;color:#404040;">${copy.lead}</p>
</td></tr>
<tr><td style="padding:28px 40px 0 40px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="#141414" align="center" style="border-radius:4px;">
<a href="${url}" style="display:block;padding:17px 24px;font:500 18px/1.2 Arial,Helvetica,sans-serif;color:#FFFFFF;text-decoration:none;text-align:center;">${copy.action}</a>
</td></tr></table>
<p style="margin:14px 0 0 0;font:400 14px/1.6 Arial,Helvetica,sans-serif;color:#404040;text-align:center;">${copy.expiry}</p>
</td></tr>
<tr><td style="padding:32px 40px 0 40px;">${rule}</td></tr>
<tr><td style="padding:24px 40px 40px 40px;">
<p style="margin:0;font:400 13px/1.7 Arial,Helvetica,sans-serif;color:#404040;">${copy.ignore}</p>
</td></tr>
</table>
</td></tr>
</table>
</body></html>`;
}

// One live link per address. Sending another retires the previous token, so an
// older message in the inbox cannot be used once a newer one has been sent.
function sendLink(emel, lang) {
  const address = String(emel || '').trim();
  if (!/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(address)) return { ok: false, reason: 'invalidEmail' };

  const now = Date.now();
  const properties = PropertiesService.getScriptProperties();
  const requestKey = REQUEST_PREFIX + hashKey(address);
  const previous = readRecord(requestKey);

  if (previous && previous.sentAt && now - previous.sentAt < LINK_COOLDOWN_MS) {
    return { ok: false, reason: 'throttled', retryAfter: Math.ceil((LINK_COOLDOWN_MS - (now - previous.sentAt)) / 1000) };
  }
  const withinWindow = previous && previous.windowStart && now - previous.windowStart < 60 * 60 * 1000;
  const sends = withinWindow ? Number(previous.sends || 0) : 0;
  if (sends >= LINK_MAX_SENDS_PER_HOUR) {
    return { ok: false, reason: 'throttled', retryAfter: Math.ceil((previous.windowStart + 60 * 60 * 1000 - now) / 1000) };
  }

  if (previous && previous.token) properties.deleteProperty(TOKEN_PREFIX + hashKey(previous.token));

  const token = Utilities.getUuid().replace(/-/g, '');
  const expiresAt = now + LINK_TTL_MS;
  properties.setProperty(TOKEN_PREFIX + hashKey(token), JSON.stringify({ emel: address, expiresAt: expiresAt }));

  const copy = verifCopy(lang);
  try {
    MailApp.sendEmail({
      to: address,
      subject: copy.subject,
      body: verifMessage(token, lang),
      htmlBody: verifHtml(token, lang),
      name: SENDER_NAME,
    });
  } catch (err) {
    properties.deleteProperty(TOKEN_PREFIX + hashKey(token));
    return { ok: false, reason: 'sendFailed' };
  }
  // MailApp files a copy in Sent that only the Liga inbox can see, and nobody
  // needs to reread a machine message. It is moved to Trash right away; a
  // failure here must never cost the visitor their link.
  hideSentCopy(address, copy.subject);

  properties.setProperty(requestKey, JSON.stringify({
    token: token,
    sentAt: now,
    expiresAt: expiresAt,
    sends: sends + 1,
    windowStart: withinWindow ? previous.windowStart : now,
  }));
  pruneVerification(now);
  return { ok: true };
}

// The Sent copy can take a moment to appear, so this looks a few times. Matching
// on recipient and subject means an older verification mail to the same address
// is the only thing that could be caught, and moving it to Trash is recoverable
// for thirty days anyway.
//
// A message sent to the Liga address or one of its aliases is threaded with the
// copy that lands in the inbox, so those message ids are collected first and
// left alone: only the sent message leaves Sent.
function hideSentCopy(address, subject) {
  try {
    const target = String(address || '').toLowerCase();
    const match = 'subject:("' + subject + '") newer_than:1d';
    for (let attempt = 0; attempt < 4; attempt++) {
      const keep = {};
      GmailApp.search('in:inbox ' + match, 0, 10).forEach(function (thread) {
        thread.getMessages().forEach(function (message) { keep[message.getId()] = true; });
      });
      let removed = 0;
      GmailApp.search('in:sent to:(' + target + ') ' + match, 0, 5).forEach(function (thread) {
        thread.getMessages().forEach(function (message) {
          if (keep[message.getId()]) return;
          if (message.getSubject() !== subject) return;
          if (String(message.getTo() || '').toLowerCase().indexOf(target) === -1) return;
          message.moveToTrash();
          removed++;
        });
      });
      if (removed) return;
      Utilities.sleep(1500);
    }
  } catch (err) {
    // A lingering Sent copy is harmless; never fail a send because of it.
  }
}

// Run this once from the editor after the Gmail scope is added: the web app
// executes as the owner, so the owner is the one who must grant it.
function authorizeGmail() {
  return GmailApp.getAliases();
}

// A link works once. The token is deleted before the stamp is written, so a
// refresh of the confirmation page reports "used" instead of verifying again.
function consumeLink(token) {
  const clean = String(token || '').trim();
  if (!/^[a-f0-9]{32}$/.test(clean)) return { ok: false, code: 'verify', reason: 'invalid' };

  const properties = PropertiesService.getScriptProperties();
  const tokenKey = TOKEN_PREFIX + hashKey(clean);
  const record = readRecord(tokenKey);
  if (!record) return { ok: false, code: 'verify', reason: 'invalid' };
  if (!record.expiresAt || Date.now() > record.expiresAt) {
    properties.deleteProperty(tokenKey);
    return { ok: false, code: 'verify', reason: 'expired' };
  }

  properties.deleteProperty(tokenKey);
  const address = String(record.emel || '').trim();
  if (!address) return { ok: false, code: 'verify', reason: 'invalid' };
  properties.setProperty(VERIFIED_PREFIX + hashKey(address), JSON.stringify({ till: Date.now() + VERIFIED_MS }));
  return { ok: true, emel: address, verified: true };
}

function readVerified(emel) {
  const key = VERIFIED_PREFIX + hashKey(emel);
  const record = readRecord(key);
  if (!record || !record.till) return false;
  if (Date.now() > record.till) {
    PropertiesService.getScriptProperties().deleteProperty(key);
    return false;
  }
  return record.till;
}

// The stamp is spent by the registration it verified, so the same link cannot
// be reused for a second row and the throttle starts clean next time.
function clearVerification(emel) {
  const properties = PropertiesService.getScriptProperties();
  properties.deleteProperty(VERIFIED_PREFIX + hashKey(emel));
  properties.deleteProperty(REQUEST_PREFIX + hashKey(emel));
}

// Script properties have no expiry of their own, so abandoned links, stamps and
// throttle records are dropped whenever a new link is written.
function pruneVerification(now) {
  const properties = PropertiesService.getScriptProperties();
  const all = properties.getProperties();
  Object.keys(all).forEach(function (key) {
    const prefix = key.slice(0, key.indexOf('_') + 1);
    if (prefix !== TOKEN_PREFIX && prefix !== REQUEST_PREFIX && prefix !== VERIFIED_PREFIX) return;
    try {
      const record = JSON.parse(all[key]);
      let expiry;
      if (prefix === TOKEN_PREFIX) expiry = record && record.expiresAt;
      else if (prefix === VERIFIED_PREFIX) expiry = record && record.till;
      else expiry = Number(record && record.windowStart || 0) + 60 * 60 * 1000;
      if (!expiry || expiry < now) properties.deleteProperty(key);
    } catch (err) {
      properties.deleteProperty(key);
    }
  });
}

// Returns 'emel', 'telefon' or null. Emails compare case-insensitively and
// phone numbers compare as digits with any trunk zero removed, so the same
// person cannot register twice with different formatting.
function findDuplicate(sheet, emel, telefon) {
  const email = String(emel || '').trim().toLowerCase();
  const phone = String(telefon || '').replace(/\D/g, '').replace(/^0+/, '');
  if (!email && !phone) return null;
  const last = sheet.getLastRow();
  if (last < 2) return null;
  const columns = COLUMN_ORDER.length;
  const emelColumn = COLUMN_ORDER.indexOf('EMEL');
  const telefonColumn = COLUMN_ORDER.indexOf('TELEFON');
  const rows = sheet.getRange(2, 1, last - 1, columns).getValues();
  for (let i = 0; i < rows.length; i++) {
    if (email && String(rows[i][emelColumn]).trim().toLowerCase() === email) return 'emel';
    if (phone && String(rows[i][telefonColumn]).replace(/\D/g, '').replace(/^0+/, '') === phone) return 'telefon';
  }
  return null;
}

// Numeric record code: YYMMDD plus a three-digit daily sequence (9 digits).
// The lowest free sequence is reused so a deleted row never leaves a gap.
function nextRekod(sheet) {
  const datePart = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyMMdd');
  const last = sheet.getLastRow();
  const used = {};
  if (last >= 2) {
    sheet.getRange(2, 1, last - 1, 1).getValues().forEach(function (row) {
      const value = String(row[0]).trim();
      if (value) used[value] = true;
    });
  }
  for (let seq = 1; seq <= 9999; seq++) {
    const candidate = datePart + String(seq).padStart(3, '0');
    if (!used[candidate]) return candidate;
  }
  throw new Error('Unable to allocate a unique REKOD');
}

// Allocate above the highest existing ID; never fill gaps or renumber members.
// Called inside doPost's script lock, covering allocation and append together.
function nextMemberId(sheet) {
  const last = sheet.getLastRow();
  let highest = 0;
  if (last >= 2) {
    sheet.getRange(2, 2, last - 1, 1).getValues().forEach(function (row) {
      const value = Number(String(row[0]).trim());
      if (Number.isSafeInteger(value) && value > highest) highest = value;
    });
  }
  if (highest >= Number.MAX_SAFE_INTEGER) throw new Error('Member ID limit reached');
  return highest + 1;
}
