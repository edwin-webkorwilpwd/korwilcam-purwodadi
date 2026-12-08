/**
 * ============================================================================
 * GOOGLE APPS SCRIPT - CRUD DATA SEKOLAH (KORWILCAM PURWODADI)
 * ============================================================================
 * Tempel kode ini ke editor Google Apps Script pada Spreadsheet sumber data:
 * https://docs.google.com/spreadsheets/d/1aI0j0Dg83ztW9y0AAmNNGk6fAKm7ucm4ahd89ykSMeU/edit
 *
 * LANGKAH PEMASANGAN:
 * 1. Buka Spreadsheet > menu Extensions (Ekstensi) > Apps Script.
 * 2. Hapus isi Code.gs, tempel seluruh kode ini, lalu Simpan.
 * 3. Klik Deploy > New deployment > pilih tipe "Web app".
 *    - Execute as       : Me (akun pemilik Spreadsheet)
 *    - Who has access   : Anyone (siapa saja)
 * 4. Salin URL Web App yang berakhiran /exec.
 * 5. Buka CMS > Direktori Sekolah > tempel URL pada kolom "Simpan URL GAS".
 *
 * STRUKTUR KOLOM SPREADSHEET (baris data mulai baris 2):
 * A Timestamp | B Nama Sekolah | C Jenjang | D Status | E NPSN | F Akreditasi
 * G Kepala Sekolah | H Alamat | I Desa | J Jumlah Siswa | K Jumlah Guru
 * L Email | M GDrive (foto) | N Maps | O Youtube | P Instagram | Q TikTok | R Facebook
 * ============================================================================
 */

var SPREADSHEET_ID = '1aI0j0Dg83ztW9y0AAmNNGk6fAKm7ucm4ahd89ykSMeU';
var SHEET_GID = 1876432194; // gid sheet data sekolah

// Index kolom (1-based) sesuai struktur di atas
var COL = {
  TIMESTAMP: 1,
  NAME: 2,
  LEVEL: 3,
  STATUS: 4,
  NPSN: 5,
  AKREDITASI: 6,
  HEADMASTER: 7,
  ADDRESS: 8,
  DESA: 9,
  STUDENTS: 10,
  TEACHERS: 11,
  EMAIL: 12,
  IMAGE: 13,
  MAPS: 14,
  YOUTUBE: 15,
  INSTAGRAM: 16,
  TIKTOK: 17,
  FACEBOOK: 18
};

/**
 * Endpoint GET sederhana untuk mengecek apakah Web App aktif.
 */
function doGet(e) {
  return jsonResponse({
    success: true,
    service: 'CRUD Data Sekolah Korwilcam Purwodadi',
    spreadsheetId: SPREADSHEET_ID,
    sheetGid: SHEET_GID,
    time: new Date().toISOString()
  });
}

/**
 * Endpoint POST untuk create / update / delete.
 * Body JSON:
 * { action: 'create'|'update'|'delete', ...data sekolah }
 */
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(30000);
  } catch (lockErr) {
    return jsonResponse({ success: false, message: 'Server sedang sibuk, coba lagi.' });
  }

  try {
    var payload = parsePayload_(e);
    var action = String(payload.action || '').toLowerCase();

    if (!action) {
      return jsonResponse({ success: false, message: 'Parameter "action" wajib diisi.' });
    }

    var sheet = getSchoolsSheet_();

    if (action === 'create') return createSchool_(sheet, payload);
    if (action === 'update') return updateSchool_(sheet, payload);
    if (action === 'delete') return deleteSchool_(sheet, payload);

    return jsonResponse({ success: false, message: 'Aksi tidak dikenal: ' + action });
  } catch (err) {
    return jsonResponse({ success: false, message: String(err && err.message ? err.message : err) });
  } finally {
    try { lock.releaseLock(); } catch (ignore) {}
  }
}

function parsePayload_(e) {
  if (e && e.postData && e.postData.contents) {
    return JSON.parse(e.postData.contents);
  }
  if (e && e.parameter) {
    return e.parameter;
  }
  return {};
}

function getSchoolsSheet_() {
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  var sheets = ss.getSheets();
  for (var i = 0; i < sheets.length; i++) {
    if (sheets[i].getSheetId() === SHEET_GID) return sheets[i];
  }
  // Fallback: sheet pertama bila gid berubah
  return ss.getSheets()[0];
}

function findRowByNpsn_(sheet, npsn) {
  var target = String(npsn || '').trim();
  if (!target) return -1;

  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return -1;

  var values = sheet.getRange(2, COL.NPSN, lastRow - 1, 1).getValues();
  for (var i = 0; i < values.length; i++) {
    if (String(values[i][0] || '').trim() === target) {
      return i + 2;
    }
  }
  return -1;
}

function rowValuesFromPayload_(payload) {
  return [
    payload.name || '',
    payload.level || 'SD',
    payload.status || 'Negeri',
    String(payload.npsn || '').trim(),
    payload.akreditasi || 'Belum Terakreditasi',
    payload.headmaster || '',
    payload.address || '',
    payload.desa || '',
    Number(payload.studentsCount) || 0,
    Number(payload.teachersCount) || 0,
    payload.email || '',
    payload.image || '',
    payload.mapsUrl || '',
    payload.youtubeUrl || '',
    payload.instagramUrl || '',
    payload.tiktokUrl || '',
    payload.facebookUrl || ''
  ];
}

function createSchool_(sheet, payload) {
  var npsn = String(payload.npsn || '').trim();
  var name = String(payload.name || '').trim();

  if (!name) return jsonResponse({ success: false, message: 'Nama sekolah wajib diisi.' });
  if (!npsn) return jsonResponse({ success: false, message: 'NPSN wajib diisi.' });
  if (findRowByNpsn_(sheet, npsn) !== -1) {
    return jsonResponse({ success: false, message: 'NPSN ' + npsn + ' sudah terdaftar di Spreadsheet.' });
  }

  var targetRow = Math.max(sheet.getLastRow() + 1, 2);
  var rowValues = [new Date()].concat(rowValuesFromPayload_(payload));
  sheet.getRange(targetRow, COL.TIMESTAMP, 1, rowValues.length).setValues([rowValues]);

  return jsonResponse({ success: true, message: 'Sekolah berhasil ditambahkan.', row: targetRow, npsn: npsn });
}

function updateSchool_(sheet, payload) {
  var npsn = String(payload.npsn || '').trim();
  var oldNpsn = String(payload.old_npsn || payload.oldNpsn || npsn).trim();

  var row = findRowByNpsn_(sheet, oldNpsn);
  if (row === -1 && npsn) row = findRowByNpsn_(sheet, npsn);
  if (row === -1) {
    return jsonResponse({ success: false, message: 'Data sekolah dengan NPSN ' + (oldNpsn || npsn) + ' tidak ditemukan.' });
  }

  if (npsn && npsn !== oldNpsn && findRowByNpsn_(sheet, npsn) !== -1) {
    return jsonResponse({ success: false, message: 'NPSN ' + npsn + ' sudah digunakan sekolah lain.' });
  }

  var rowValues = rowValuesFromPayload_(payload);
  sheet.getRange(row, COL.NAME, 1, rowValues.length).setValues([rowValues]);

  return jsonResponse({ success: true, message: 'Data sekolah berhasil diperbarui.', row: row, npsn: npsn });
}

function deleteSchool_(sheet, payload) {
  var npsn = String(payload.old_npsn || payload.npsn || payload.id || '').trim();
  npsn = npsn.replace(/^sch-/, '');

  var row = findRowByNpsn_(sheet, npsn);
  if (row === -1) {
    return jsonResponse({ success: false, message: 'Data sekolah dengan NPSN ' + npsn + ' tidak ditemukan.' });
  }

  sheet.deleteRow(row);
  return jsonResponse({ success: true, message: 'Data sekolah berhasil dihapus.', npsn: npsn });
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
