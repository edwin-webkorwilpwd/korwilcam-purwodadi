import { DocumentDownload } from '../types';
import { extractGoogleDriveId } from './driveHelper';

/**
 * Helper untuk pembuatan slug dan URL detail dokumen / unduh berkas
 */

export const generateDocumentSlug = (title: string): string => {
  return (title || '')
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/--+/g, '-')
    .replace(/^-+|-+$/g, '');
};

export const getDocumentSlug = (item: { title: string; slug?: string; id?: string }): string => {
  if (item.slug && item.slug.trim()) {
    return item.slug.trim();
  }
  return generateDocumentSlug(item.title) || item.id || 'berkas';
};

export const getDocumentDetailPath = (item: { title: string; slug?: string; id?: string }): string => {
  const slug = getDocumentSlug(item);
  return `/layanan/unduh-berkas/${encodeURIComponent(slug)}`;
};

const DOCUMENT_MONTHS: Record<string, number> = {
  januari: 0, februari: 1, maret: 2, april: 3, mei: 4, juni: 5,
  juli: 6, agustus: 7, september: 8, oktober: 9, november: 10, desember: 11,
  jan: 0, feb: 1, mar: 2, apr: 3, jun: 5, jul: 6, agu: 7, agt: 7, ags: 7,
  sep: 8, sept: 8, okt: 9, nov: 10, des: 11,
  january: 0, february: 1, march: 2, may: 4, june: 5, july: 6, august: 7,
  october: 9, december: 11,
};

/**
 * Mengubah teks tanggal dokumen (kolom G spreadsheet) menjadi timestamp untuk pengurutan.
 * Mendukung format "3 Desember 2026", "2026-12-03", "03/12/2026", dan serial tanggal Google Sheets.
 * Mengembalikan 0 bila tanggal tidak dikenali.
 */
export const parseDocumentDate = (value: string | number | Date | null | undefined): number => {
  if (value === null || value === undefined || value === '') return 0;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? 0 : value.getTime();

  if (typeof value === 'number') {
    // Serial tanggal Google Sheets (basis 30 Desember 1899)
    if (value > 20000 && value < 80000) {
      return Date.UTC(1899, 11, 30) + Math.round(value) * 86400000;
    }
    return 0;
  }

  const raw = String(value).trim();
  if (!raw) return 0;

  // Format ISO: 2026-12-03 atau 2026-12-03T10:30:00
  const iso = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (iso) {
    return Date.UTC(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
  }

  // Format "3 Desember 2026" / "3 Dec 2026"
  const dayMonthYear = raw.match(/(\d{1,2})[\s./-]+([A-Za-z]+)[\s./,-]+(\d{4})/);
  if (dayMonthYear) {
    const month = DOCUMENT_MONTHS[dayMonthYear[2].toLowerCase()];
    if (month !== undefined) {
      return Date.UTC(Number(dayMonthYear[3]), month, Number(dayMonthYear[1]));
    }
  }

  // Format "December 3, 2026"
  const monthDayYear = raw.match(/([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})/);
  if (monthDayYear) {
    const month = DOCUMENT_MONTHS[monthDayYear[1].toLowerCase()];
    if (month !== undefined) {
      return Date.UTC(Number(monthDayYear[3]), month, Number(monthDayYear[2]));
    }
  }

  // Format numerik: 03/12/2026 (hari/bulan/tahun) atau 12/03/2026 (bulan/hari/tahun)
  const numeric = raw.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})$/);
  if (numeric) {
    let day = Number(numeric[1]);
    let month = Number(numeric[2]);
    let year = Number(numeric[3]);
    if (year < 100) year += 2000;
    if (day <= 12 && month <= 12) {
      // Ambigu: ikuti format Indonesia (hari lebih dulu)
    } else if (month > 12 && day <= 31) {
      [day, month] = [month, day];
    }
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return Date.UTC(year, month - 1, day);
    }
  }

  const fallback = Date.parse(raw);
  return Number.isNaN(fallback) ? 0 : fallback;
};

/**
 * Menghasilkan nama file yang bersih dan sesuai dengan judul serta format dokumen
 * Contoh: "Syarat Cuti Terbaru" + "DOCX" -> "Syarat Cuti Terbaru.docx"
 */
export const getCleanDocumentFileName = (title: string, fileType?: string): string => {
  let cleanTitle = (title || 'Dokumen_Resmi_Korwilcam').trim().replace(/[/\\?%*:|"<>]/g, ' ');
  const ext = (fileType || 'pdf').toLowerCase().replace(/^\./, '');

  // Jika judul sudah memiliki ekstensi yang sama di belakangnya
  if (cleanTitle.toLowerCase().endsWith(`.${ext}`)) {
    return cleanTitle;
  }

  // Jika judul sudah memiliki salah satu ekstensi file umum yang valid
  const knownExtensions = ['pdf', 'docx', 'doc', 'xlsx', 'xls', 'pptx', 'ppt', 'zip', 'rar', 'csv', 'txt'];
  for (const known of knownExtensions) {
    if (cleanTitle.toLowerCase().endsWith(`.${known}`)) {
      return cleanTitle;
    }
  }

  return `${cleanTitle}.${ext}`;
};

/**
 * Mendapatkan URL unduh langsung dari sistem internal website tanpa beralih ke Google Drive
 */
export const getDirectDocumentDownloadUrl = (doc: DocumentDownload): string => {
  const fileName = getCleanDocumentFileName(doc.title, doc.fileType);
  const driveId = extractGoogleDriveId(doc.downloadUrl || '');

  if (driveId) {
    return `/api/download-document?id=${encodeURIComponent(driveId)}&filename=${encodeURIComponent(fileName)}`;
  }

  if (doc.downloadUrl && doc.downloadUrl !== '#' && (doc.downloadUrl.startsWith('http://') || doc.downloadUrl.startsWith('https://'))) {
    return `/api/download-document?url=${encodeURIComponent(doc.downloadUrl)}&filename=${encodeURIComponent(fileName)}`;
  }

  return doc.downloadUrl || '#';
};

/**
 * Mengunduh dokumen secara langsung dari website (Direct Download)
 * - File terunduh langsung ke perangkat pengunjung (tidak berpindah ke halaman Google Drive)
 * - Penamaan file otomatis sesuai nama dokumen resmi dan ekstensi filenya
 */
export const triggerDocumentDownload = async (doc: DocumentDownload): Promise<void> => {
  const fileName = getCleanDocumentFileName(doc.title, doc.fileType);

  // 1. Jika URL berupa Base64 Data URI
  if (doc.downloadUrl && doc.downloadUrl !== '#' && doc.downloadUrl.startsWith('data:')) {
    const link = document.createElement('a');
    link.href = doc.downloadUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return;
  }

  // 2. Jika tautan berupa Google Drive atau URL HTTP(S) publik
  if (doc.downloadUrl && doc.downloadUrl !== '#' && (doc.downloadUrl.startsWith('http://') || doc.downloadUrl.startsWith('https://'))) {
    const downloadApiUrl = getDirectDocumentDownloadUrl(doc);

    try {
      // Ambil file via API endpoint internal
      const response = await fetch(downloadApiUrl);
      if (!response.ok) {
        throw new Error(`Gagal mengunduh berkas (Status ${response.status})`);
      }

      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Bebaskan memori blob setelah unduhan dimulai
      setTimeout(() => {
        URL.revokeObjectURL(blobUrl);
      }, 15000);
      return;
    } catch (fetchErr) {
      console.warn('Fetch langsung menemui kendala, mengaktifkan unduhan native attachment:', fetchErr);
      
      // Fallback: Unduh via elemen <a> dengan endpoint attachment (tetap di website ini tanpa pindah halaman)
      const link = document.createElement('a');
      link.href = downloadApiUrl;
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    }
  }

  // 3. Fallback jika berkas belum memiliki tautan biner di spreadsheet: buat berkas teks terstruktur resmi
  const content = `==========================================================\nPORTAL RESMI KORWILCAM BIDANG PENDIDIKAN PURWODADI\nDINAS PENDIDIKAN KABUPATEN GROBOGAN\n==========================================================\n\nJudul Dokumen  : ${doc.title}\nKategori       : ${doc.category}\nFormat Berkas  : ${doc.fileType}\nUkuran Berkas  : ${doc.fileSize}\nTanggal Rilis  : ${doc.date}\n\nKETERANGAN / DESKRIPSI:\n${doc.description}\n\n----------------------------------------------------------\nDokumen ini merupakan arsip digital resmi yang diterbitkan oleh Kantor Koordinator Wilayah Bidang Pendidikan Kecamatan Purwodadi untuk satuan pendidikan SD, TK, dan KB.\n----------------------------------------------------------`;
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
};
