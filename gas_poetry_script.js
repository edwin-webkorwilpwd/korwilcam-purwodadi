/**
 * =========================================================================
 * GOOGLE APPS SCRIPT (GAS) - WEBHOOK UPLOAD PUISI KORWILCAM PURWODADI
 * =========================================================================
 *
 * Spreadsheet Target:
 * https://docs.google.com/spreadsheets/d/1rFcH0IrHT416cv0lN0UZ774-QW-m_YSZQ-cnk6t8iLQ/edit?gid=0#gid=0
 * GID: 0
 *
 * PEMETAAN KOLOM (sesuai form website):
 * Kolom A (1) : Nama Penulis
 * Kolom B (2) : Tahun Pembuatan
 * Kolom C (3) : Kontak Penulis
 * Kolom D (4) : Judul Puisi
 * Kolom E (5) : Isi Puisi
 * Kolom F (6) : Tema
 * Kolom G (7) : Sinopsis
 * Kolom H (8) : Gambar Sampul (Link Google Drive)
 *
 * -------------------------------------------------------------------------
 * CARA DEPLOY:
 * 1. Buka spreadsheet di atas.
 * 2. Menu Extensions (Ekstensi) -> Apps Script.
 * 3. Hapus seluruh isi Code.gs, lalu tempel seluruh kode ini.
 * 4. Simpan (Ctrl + S).
 * 5. Klik Deploy -> New deployment -> pilih "Web app".
 *    - Description      : Upload Puisi Korwilcam
 *    - Execute as       : Me (akun Anda)
 *    - Who has access   : Anyone (Siapa saja)
 * 6. Klik Deploy, lalu salin URL yang berakhiran /exec.
 * 7. Kirim URL tersebut ke pengembang untuk dipasang di website.
 * -------------------------------------------------------------------------
 * KEAMANAN TAMBAHAN (OPSIONAL):
 * 1. Buka Project Settings (ikon gerigi) -> Script properties.
 * 2. Tambahkan properti:
 *      Key   : POETRY_UPLOAD_TOKEN
 *      Value : kode-rahasia-panjang-yang-sulit-ditebak
 * 3. Isi token yang sama di website (lihat panduan di bawah).
 *
 * Jika POETRY_UPLOAD_TOKEN tidak diisi, webhook tetap berjalan tanpa token.
 * =========================================================================
 */

var SPREADSHEET_ID = '1rFcH0IrHT416cv0lN0UZ774-QW-m_YSZQ-cnk6t8iLQ';
var TARGET_GID = 0;

var MAX_AUTHOR = 120;
var MAX_YEAR = 4;
var MAX_CONTACT = 160;
var MAX_TITLE = 200;
var MAX_CONTENT = 20000;
var MAX_THEME = 120;
var MAX_SYNOPSIS = 3000;
var MAX_COVER = 500;

var MIN_FILL_MS = 3500;      // minimal waktu pengisian (anti-bot)
var RATE_LIMIT_MAX = 10;     // maksimal kiriman per kontak
var RATE_LIMIT_WINDOW = 600; // dalam detik (10 menit)

function doGet() {
  return ContentService
    .createTextOutput('Webhook Google Apps Script Upload Puisi Korwilcam Purwodadi aktif dan siap menerima data.')
    .setMimeType(ContentService.MimeType.TEXT);
}

function doPost(e) {
  var lock = LockService.getScriptLock();

  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ status: 'error', message: 'Payload data tidak ditemukan.' });
    }

    var data;
    try {
      data = JSON.parse(e.postData.contents);
    } catch (parseError) {
      return jsonResponse({ status: 'error', message: 'Format data tidak valid (bukan JSON).' });
    }

    // ---------------------------------------------------------------------
    // 1. Proteksi dasar: honeypot & waktu pengisian
    // ---------------------------------------------------------------------
    if (cleanString(data.website)) {
      return jsonResponse({ status: 'error', message: 'Permintaan ditolak.' });
    }

    if (typeof data.elapsedMs === 'number' && data.elapsedMs > 0 && data.elapsedMs < MIN_FILL_MS) {
      return jsonResponse({ status: 'error', message: 'Pengisian form terlalu cepat. Silakan coba lagi.' });
    }

    // ---------------------------------------------------------------------
    // 2. Token opsional
    // ---------------------------------------------------------------------
    var expectedToken = PropertiesService.getScriptProperties().getProperty('POETRY_UPLOAD_TOKEN');
    if (expectedToken && cleanString(data.token) !== expectedToken) {
      return jsonResponse({ status: 'error', message: 'Token keamanan tidak valid.' });
    }

    // ---------------------------------------------------------------------
    // 3. Ambil & validasi data
    // ---------------------------------------------------------------------
    var author = cleanString(data.author);
    var year = cleanString(data.year);
    var contact = cleanString(data.contact);
    var title = cleanString(data.title);
    var content = cleanString(data.content);
    var theme = cleanString(data.theme);
    var synopsis = cleanString(data.synopsis);
    var cover = cleanString(data.cover);

    if (!author) return jsonResponse({ status: 'error', message: 'Nama Penulis wajib diisi.' });
    if (!title) return jsonResponse({ status: 'error', message: 'Judul Puisi wajib diisi.' });
    if (!content) return jsonResponse({ status: 'error', message: 'Isi Puisi wajib diisi.' });
    if (!contact) return jsonResponse({ status: 'error', message: 'Kontak Penulis wajib diisi.' });

    if (author.length > MAX_AUTHOR) return jsonResponse({ status: 'error', message: 'Nama Penulis terlalu panjang.' });
    if (title.length > MAX_TITLE) return jsonResponse({ status: 'error', message: 'Judul Puisi terlalu panjang.' });
    if (content.length > MAX_CONTENT) return jsonResponse({ status: 'error', message: 'Isi Puisi terlalu panjang.' });
    if (contact.length > MAX_CONTACT) return jsonResponse({ status: 'error', message: 'Kontak Penulis terlalu panjang.' });
    if (theme.length > MAX_THEME) return jsonResponse({ status: 'error', message: 'Tema terlalu panjang.' });
    if (synopsis.length > MAX_SYNOPSIS) return jsonResponse({ status: 'error', message: 'Sinopsis terlalu panjang.' });
    if (cover.length > MAX_COVER) return jsonResponse({ status: 'error', message: 'Link gambar sampul terlalu panjang.' });

    if (year) {
      if (!/^\d{4}$/.test(year)) {
        return jsonResponse({ status: 'error', message: 'Tahun Pembuatan harus berupa 4 digit angka.' });
      }
      var yearNumber = Number(year);
      if (yearNumber < 1900 || yearNumber > 2100) {
        return jsonResponse({ status: 'error', message: 'Tahun Pembuatan tidak masuk akal.' });
      }
    }

    if (cover && !/drive\.google\.com|googleusercontent\.com/i.test(cover)) {
      return jsonResponse({ status: 'error', message: 'Gambar Sampul harus berupa link Google Drive.' });
    }

    // ---------------------------------------------------------------------
    // 4. Rate limit sederhana per kontak penulis
    // ---------------------------------------------------------------------
    if (isRateLimited(contact)) {
      return jsonResponse({
        status: 'error',
        message: 'Terlalu banyak pengiriman dari kontak ini. Silakan coba lagi beberapa menit kemudian.'
      });
    }

    // ---------------------------------------------------------------------
    // 5. Tulis ke spreadsheet
    // ---------------------------------------------------------------------
    lock.waitLock(15000);

    var sheet = getTargetSheet();
    var currentLastRow = sheet.getLastRow();

    if (currentLastRow > 0 && isDuplicatePoetry(sheet, currentLastRow, author, title)) {
      return jsonResponse({
        status: 'error',
        message: 'Puisi dengan judul dan penulis yang sama sudah ada di database.'
      });
    }

    var newRow = [
      author,
      year ? Number(year) : '',
      contact,
      title,
      content,
      theme,
      synopsis,
      cover
    ];

    sheet.appendRow(newRow);
    var targetRow = sheet.getLastRow();

    // Pastikan kontak tersimpan sebagai teks agar angka 0 di depan tidak hilang.
    sheet.getRange(targetRow, 3).setNumberFormat('@').setValue(contact);

    // Rapikan tampilan baris baru.
    var rowRange = sheet.getRange(targetRow, 1, 1, newRow.length);
    rowRange.setFontFamily('Arial');
    rowRange.setFontSize(10);
    rowRange.setVerticalAlignment('top');
    rowRange.setWrap(true);

    return jsonResponse({
      status: 'success',
      success: true,
      message: 'Puisi berhasil disimpan ke Google Spreadsheet!',
      row: targetRow
    });

  } catch (error) {
    return jsonResponse({
      status: 'error',
      message: error && error.toString ? error.toString() : 'Terjadi kesalahan pada server.'
    });
  } finally {
    try {
      lock.releaseLock();
    } catch (releaseError) {}
  }
}

/* =========================================================================
 * HELPER
 * ========================================================================= */

function cleanString(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/\r\n/g, '\n').trim();
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function getTargetSheet() {
  var ss = null;

  // Utamakan ID spreadsheet target agar data tidak salah masuk ke file lain.
  try {
    ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  } catch (openError) {
    ss = null;
  }

  if (!ss) {
    try {
      ss = SpreadsheetApp.getActiveSpreadsheet();
    } catch (activeError) {
      ss = null;
    }
  }

  if (!ss) {
    throw new Error('Spreadsheet target tidak dapat dibuka. Periksa ID spreadsheet dan izin akses.');
  }

  var sheets = ss.getSheets();
  for (var i = 0; i < sheets.length; i++) {
    if (sheets[i].getSheetId() === TARGET_GID) {
      return sheets[i];
    }
  }

  return ss.getSheets()[0];
}

function isDuplicatePoetry(sheet, lastRow, author, title) {
  if (lastRow < 1) return false;

  var values = sheet.getRange(1, 1, lastRow, 4).getValues();
  var targetAuthor = author.toLowerCase();
  var targetTitle = title.toLowerCase();
  var startIndex = looksLikeHeader(values[0]) ? 1 : 0;

  for (var i = startIndex; i < values.length; i++) {
    var rowAuthor = cleanString(values[i][0]).toLowerCase();
    var rowTitle = cleanString(values[i][3]).toLowerCase();
    if (rowAuthor === targetAuthor && rowTitle === targetTitle) {
      return true;
    }
  }

  return false;
}

function looksLikeHeader(row) {
  if (!row) return false;
  var joined = row.join(' ').toLowerCase();
  return (
    joined.indexOf('nama penulis') !== -1 ||
    joined.indexOf('judul puisi') !== -1 ||
    joined.indexOf('tahun pembuatan') !== -1 ||
    joined.indexOf('isi puisi') !== -1 ||
    joined.indexOf('gambar sampul') !== -1
  );
}

function isRateLimited(contact) {
  try {
    var cache = CacheService.getScriptCache();
    var key = 'poetry_rate_' + hashString(contact.toLowerCase());
    var current = Number(cache.get(key) || 0);

    if (current >= RATE_LIMIT_MAX) {
      return true;
    }

    cache.put(key, String(current + 1), RATE_LIMIT_WINDOW);
    return false;
  } catch (error) {
    return false;
  }
}

function hashString(value) {
  var hash = 0;
  for (var i = 0; i < value.length; i++) {
    hash = ((hash << 5) - hash) + value.charCodeAt(i);
    hash |= 0;
  }
  return String(hash);
}
