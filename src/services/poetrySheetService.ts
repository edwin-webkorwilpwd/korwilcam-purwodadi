import { parseCSV } from './googleSheetService';
import { extractGoogleDriveId, formatGoogleDriveImageUrl } from '../lib/driveHelper';

/**
 * =========================================================================
 * LAYANAN DATA PUISI - KARYAKU KORWILCAM PURWODADI
 * =========================================================================
 * Sumber data: Google Spreadsheet "Puisi"
 * ID Spreadsheet : 1rFcH0IrHT416cv0lN0UZ774-QW-m_YSZQ-cnk6t8iLQ
 * GID            : 0
 *
 * Pemetaan kolom sesuai spreadsheet:
 * - Kolom A (0) : Nama Penulis
 * - Kolom B (1) : Tahun Pembuatan
 * - Kolom C (2) : Kontak Penulis
 * - Kolom D (3) : Judul Puisi
 * - Kolom E (4) : Isi Puisi
 * - Kolom F (5) : Tema
 * - Kolom G (6) : Sinopsis
 * - Kolom H (7) : Gambar Sampul
 * =========================================================================
 */

export const POETRY_SPREADSHEET_ID = '1rFcH0IrHT416cv0lN0UZ774-QW-m_YSZQ-cnk6t8iLQ';
export const POETRY_SHEET_GID = '0';
export const POETRY_CSV_URL = `https://docs.google.com/spreadsheets/d/${POETRY_SPREADSHEET_ID}/export?format=csv&gid=${POETRY_SHEET_GID}`;
export const POETRY_GVIZ_URL = `https://docs.google.com/spreadsheets/d/${POETRY_SPREADSHEET_ID}/gviz/tq?tqx=out:csv&gid=${POETRY_SHEET_GID}`;
export const POETRY_SPREADSHEET_URL = `https://docs.google.com/spreadsheets/d/${POETRY_SPREADSHEET_ID}/edit?gid=${POETRY_SHEET_GID}#gid=${POETRY_SHEET_GID}`;

export const POETRY_CACHE_KEY = 'korwilcam_poetry_sheet_cache_v1';
export const POETRY_CACHE_TIMESTAMP_KEY = 'korwilcam_poetry_sheet_last_fetch_v1';
export const POETRY_CACHE_TTL_MS = 3 * 60 * 1000; // 3 menit

/**
 * Konfigurasi Webhook Google Apps Script (GAS) untuk form upload puisi.
 * URL asli disamarkan (obfuscated) dengan dynamic XOR key (0x5A + i % 7)
 * lalu di-encode Base64 agar tidak terbaca mentah di bundle production.
 */
export const POETRY_WEBAPP_STORAGE_KEY = 'korwilcam_poetry_gas_url';
export const POETRY_WEBAPP_TOKEN_KEY = 'korwilcam_poetry_gas_token';

const OBFUSCATED_POETRY_ENDPOINT =
  'Mi8oLS1lT3UoPy83LxR0PDMyOTMFdDgzMHEyATkpMy5xLE8bEDokPT0aGA8yLAQbUDgTMC5zOwUFFDAHHWcmLWtvMgg6DWsfHx5sPTgDFSgUMjkpGXZxKRcwNw8QDS0kPC8qOT8FOXJQaG5xOnE6GD84';

export function resolveDefaultPoetryWebAppUrl(): string {
  if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_POETRY_WEBAPP_URL) {
    return import.meta.env.VITE_POETRY_WEBAPP_URL;
  }
  try {
    if (typeof atob !== 'undefined') {
      const binaryStr = atob(OBFUSCATED_POETRY_ENDPOINT);
      const len = binaryStr.length;
      const chars = new Array(len);
      for (let i = 0; i < len; i++) {
        chars[i] = String.fromCharCode(binaryStr.charCodeAt(i) ^ (0x5A + (i % 7)));
      }
      return chars.join('');
    }
  } catch {}
  return '';
}

export const DEFAULT_POETRY_WEBAPP_URL = resolveDefaultPoetryWebAppUrl();

export const DEFAULT_POETRY_WEBAPP_TOKEN =
  (import.meta.env.VITE_POETRY_WEBAPP_TOKEN as string) || '';

let inMemoryPoetryWebAppUrl = '';

export function getPoetryWebAppUrl(): string {
  if (inMemoryPoetryWebAppUrl && inMemoryPoetryWebAppUrl.trim()) {
    return inMemoryPoetryWebAppUrl.trim();
  }
  try {
    const saved = localStorage.getItem(POETRY_WEBAPP_STORAGE_KEY);
    if (saved && saved.trim()) {
      inMemoryPoetryWebAppUrl = saved.trim();
      return inMemoryPoetryWebAppUrl;
    }
  } catch {}
  return DEFAULT_POETRY_WEBAPP_URL.trim();
}

export function setPoetryWebAppUrl(url: string): void {
  const clean = (url || '').trim();
  inMemoryPoetryWebAppUrl = clean;
  try {
    if (clean) {
      localStorage.setItem(POETRY_WEBAPP_STORAGE_KEY, clean);
    } else {
      localStorage.removeItem(POETRY_WEBAPP_STORAGE_KEY);
    }
  } catch {}
}

export function getPoetryWebAppToken(): string {
  try {
    const saved = localStorage.getItem(POETRY_WEBAPP_TOKEN_KEY);
    if (saved && saved.trim()) return saved.trim();
  } catch {}
  return DEFAULT_POETRY_WEBAPP_TOKEN.trim();
}

export function setPoetryWebAppToken(token: string): void {
  const clean = (token || '').trim();
  try {
    if (clean) {
      localStorage.setItem(POETRY_WEBAPP_TOKEN_KEY, clean);
    } else {
      localStorage.removeItem(POETRY_WEBAPP_TOKEN_KEY);
    }
  } catch {}
}

export interface PoetrySubmitPayload {
  author: string;   // Kolom A: Nama Penulis
  year: string;     // Kolom B: Tahun Pembuatan
  contact: string;  // Kolom C: Kontak Penulis
  title: string;    // Kolom D: Judul Puisi
  content: string;  // Kolom E: Isi Puisi
  theme: string;    // Kolom F: Tema
  synopsis: string; // Kolom G: Sinopsis
  cover: string;    // Kolom H: Link Gambar Sampul Google Drive
  elapsedMs?: number; // Lama waktu pengisian form (anti-bot)
}

export interface PoetryItem {
  id: string;
  author: string;
  year: string;
  contact: string;
  title: string;
  content: string;
  theme: string;
  synopsis: string;
  cover: string;
}

const cleanCell = (value?: string): string => (value || '').replace(/\r\n/g, '\n').trim();

const looksLikeHeader = (row: string[]): boolean => {
  const cells = row.map((cell) => (cell || '').toLowerCase().trim());
  if (
    cells.includes('judul') ||
    cells.includes('judul puisi') ||
    cells.includes('tema') ||
    cells.includes('sinopsis') ||
    cells.includes('penulis') ||
    cells.includes('nama penulis')
  ) {
    return true;
  }
  const joined = cells.join(' ');
  return (
    joined.includes('judul puisi') ||
    joined.includes('nama penulis') ||
    joined.includes('tahun pembuatan') ||
    joined.includes('kontak penulis') ||
    joined.includes('isi puisi') ||
    joined.includes('gambar sampul')
  );
};

const slugifyPart = (value: string, fallback: string): string => {
  const slug = (value || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70);
  return slug || fallback;
};

/**
 * Membuat slug URL publik untuk sebuah puisi.
 * Format: "{judul-puisi}-{nama-pengarang}"
 * Contoh: "akui-edwin"
 */
export function createPoetrySlug(title: string, author: string): string {
  return `${slugifyPart(title, 'puisi')}-${slugifyPart(author, 'anonim')}`;
}

/**
 * Membuat peta id puisi -> slug unik. Jika ada judul & penulis yang sama,
 * puisi berikutnya mendapat akhiran -2, -3, dan seterusnya agar setiap
 * karya tetap memiliki tautan sendiri.
 */
export function buildPoetrySlugMap(items: PoetryItem[]): Map<string, string> {
  const slugMap = new Map<string, string>();
  const usedSlugs = new Map<string, number>();

  for (const item of items) {
    const baseSlug = createPoetrySlug(item.title, item.author);
    const usedCount = usedSlugs.get(baseSlug) || 0;
    usedSlugs.set(baseSlug, usedCount + 1);
    const uniqueSlug = usedCount === 0 ? baseSlug : `${baseSlug}-${usedCount + 1}`;
    slugMap.set(item.id, uniqueSlug);
  }

  return slugMap;
}

export function findPoetryBySlug(items: PoetryItem[], slug: string): PoetryItem | null {
  const normalized = (slug || '').trim().replace(/\/+$/, '');
  if (!normalized) return null;

  const slugMap = buildPoetrySlugMap(items);
  for (const item of items) {
    if (slugMap.get(item.id) === normalized) return item;
  }
  return null;
}

const createPoetryId = (title: string, author: string, index: number): string => {
  const slug = slugifyPart(title || author, 'puisi').slice(0, 60);
  return `${slug}-${index}`;
};

export function getCachedPoetryItems(): PoetryItem[] {
  try {
    const raw = localStorage.getItem(POETRY_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is PoetryItem => Boolean(item && item.title));
  } catch {
    return [];
  }
}

function setCachedPoetryItems(items: PoetryItem[]): void {
  try {
    localStorage.setItem(POETRY_CACHE_KEY, JSON.stringify(items));
    localStorage.setItem(POETRY_CACHE_TIMESTAMP_KEY, String(Date.now()));
  } catch {}
}

/**
 * Mengambil daftar puisi dari Google Spreadsheet.
 * Urutan percobaan: cache -> CSV export -> GVIZ CSV.
 */
export async function fetchPoetryItems(forceRefresh = false): Promise<PoetryItem[]> {
  const cached = getCachedPoetryItems();
  const lastFetchStr = (() => {
    try {
      return localStorage.getItem(POETRY_CACHE_TIMESTAMP_KEY);
    } catch {
      return null;
    }
  })();
  const now = Date.now();

  if (!forceRefresh && cached.length > 0 && lastFetchStr) {
    const lastFetch = parseInt(lastFetchStr, 10);
    if (Number.isFinite(lastFetch) && now - lastFetch < POETRY_CACHE_TTL_MS) {
      return cached;
    }
  }

  const cacheBust = `&_t=${now}`;
  let csvText = '';
  let lastStatus = 0;

  for (const endpoint of [POETRY_CSV_URL, POETRY_GVIZ_URL]) {
    try {
      const res = await fetch(`${endpoint}${cacheBust}`, {
        method: 'GET',
        cache: 'no-store',
      });
      lastStatus = res.status;
      if (!res.ok) continue;
      const txt = await res.text();
      if (txt && !txt.includes('<!DOCTYPE html>') && !txt.includes('google-site-verification')) {
        csvText = txt;
        break;
      }
    } catch {
      // lanjut ke endpoint berikutnya
    }
  }

  if (!csvText) {
    if (cached.length > 0) return cached;
    if (lastStatus === 401 || lastStatus === 403) {
      throw new Error(
        'Spreadsheet puisi belum dapat diakses publik. Pastikan spreadsheet sudah dibagikan dengan opsi "Siapa saja yang memiliki tautan" sebagai Penglihat.'
      );
    }
    throw new Error('Gagal memuat data puisi. Periksa koneksi internet lalu coba lagi.');
  }

  const rows = parseCSV(csvText);
  if (!rows || rows.length === 0) {
    return cached;
  }

  let startIndex = 0;
  if (looksLikeHeader(rows[0])) {
    startIndex = 1;
  }

  const items: PoetryItem[] = [];

  for (let i = startIndex; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.length < 2) continue;

    const author = cleanCell(row[0]);
    const year = cleanCell(row[1]);
    const contact = cleanCell(row[2]);
    const title = cleanCell(row[3]);
    const content = cleanCell(row[4]);
    const theme = cleanCell(row[5]);
    const synopsis = cleanCell(row[6]);
    const rawCover = cleanCell(row[7]);

    // Baris tanpa judul dan isi dianggap baris kosong / pemisah.
    if (!title && !content) continue;

    items.push({
      id: createPoetryId(title, author, i),
      author,
      year,
      contact,
      title: title || 'Puisi Tanpa Judul',
      content,
      theme,
      synopsis,
      cover: rawCover ? formatGoogleDriveImageUrl(rawCover, 900) : '',
    });
  }

  if (items.length > 0) {
    setCachedPoetryItems(items);
  }

  return items;
}

/**
 * Membersihkan timestamp cache agar daftar puisi langsung menarik data terbaru
 * setelah pengunjung berhasil mengirim puisi baru.
 */
export function invalidatePoetryCache(): void {
  try {
    localStorage.removeItem(POETRY_CACHE_TIMESTAMP_KEY);
  } catch {}
}

/**
 * Validasi link gambar sampul. Form hanya menerima link file Google Drive
 * (bukan link folder) agar gambar dapat ditampilkan di kartu dan detail puisi.
 */
export function validatePoetryCoverLink(value: string): string {
  const trimmed = (value || '').trim();
  if (!trimmed) return '';
  if (/\/(?:drive\/)?folders\//i.test(trimmed) || /embeddedfolderview/i.test(trimmed)) {
    return 'Link gambar sampul tidak boleh berupa link folder Google Drive. Gunakan link file gambar.';
  }
  if (!extractGoogleDriveId(trimmed)) {
    return 'Link gambar sampul harus berupa link file Google Drive yang valid.';
  }
  return '';
}

/**
 * Mengirim data puisi baru ke Google Spreadsheet melalui Webhook GAS.
 * Pemetaan kolom: A=Penulis, B=Tahun, C=Kontak, D=Judul, E=Isi,
 * F=Tema, G=Sinopsis, H=Gambar Sampul.
 */
export async function submitPoetryToSheet(
  payload: PoetrySubmitPayload
): Promise<{ success: boolean; message: string }> {
  const webAppUrl = getPoetryWebAppUrl();

  if (!webAppUrl) {
    return {
      success: false,
      message:
        'Form upload puisi belum terhubung ke server. URL Google Apps Script (GAS) belum dikonfigurasi.',
    };
  }

  const bodyData = {
    action: 'submit',
    author: (payload.author || '').trim(),
    year: (payload.year || '').trim(),
    contact: (payload.contact || '').trim(),
    title: (payload.title || '').trim(),
    content: (payload.content || '').replace(/\r\n/g, '\n').trim(),
    theme: (payload.theme || '').trim(),
    synopsis: (payload.synopsis || '').replace(/\r\n/g, '\n').trim(),
    cover: (payload.cover || '').trim(),
    token: getPoetryWebAppToken(),
    website: '', // Honeypot anti-bot, harus selalu kosong
    elapsedMs: Math.max(0, Number(payload.elapsedMs) || 0),
  };

  try {
    const res = await fetch(webAppUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(bodyData),
    });

    if (res.ok) {
      const resText = await res.text();
      try {
        const json = JSON.parse(resText);
        if (json.status === 'success' || json.success) {
          invalidatePoetryCache();
          return {
            success: true,
            message: json.message || 'Puisi berhasil dikirim dan disimpan ke database!',
          };
        }
        return {
          success: false,
          message: json.message || 'Gagal menyimpan puisi ke Google Spreadsheet.',
        };
      } catch {
        invalidatePoetryCache();
        return {
          success: true,
          message: 'Puisi berhasil dikirim dan disimpan ke database!',
        };
      }
    }

    return {
      success: false,
      message: `Server Google merespons dengan status error: ${res.status}`,
    };
  } catch {
    return {
      success: false,
      message:
        'Gagal terhubung ke server Google Apps Script. Periksa koneksi internet, pastikan URL Web App sudah benar dan dapat diakses publik, lalu coba lagi.',
    };
  }
}

