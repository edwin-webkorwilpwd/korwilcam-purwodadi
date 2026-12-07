import { Accreditation, School, SchoolLevel, SchoolStatus } from '../types';
import { parseCSV } from './googleSheetService';
import { normalizeToGoogleMapsUrl } from '../lib/coordinates';
import {
  formatGoogleDriveImageUrl,
  isGoogleDriveFolderUrl,
  isGoogleDriveUrl
} from '../lib/driveHelper';

export const SCHOOLS_SPREADSHEET_ID = '1aI0j0Dg83ztW9y0AAmNNGk6fAKm7ucm4ahd89ykSMeU';
export const SCHOOLS_SHEET_GID = '1876432194';

export const SCHOOLS_GVIZ_CSV_URL = `https://docs.google.com/spreadsheets/d/${SCHOOLS_SPREADSHEET_ID}/gviz/tq?tqx=out:csv&gid=${SCHOOLS_SHEET_GID}`;
export const SCHOOLS_EXPORT_CSV_URL = `https://docs.google.com/spreadsheets/d/${SCHOOLS_SPREADSHEET_ID}/export?format=csv&gid=${SCHOOLS_SHEET_GID}`;

export const SCHOOLS_CACHE_KEY = 'korwilcam_schools_sheet_cache_v2';
export const SCHOOLS_CACHE_TIMESTAMP_KEY = 'korwilcam_schools_sheet_last_fetch_v2';
export const SCHOOLS_CACHE_TTL_MS = 60 * 1000; // 1 Menit Cache TTL

function normalizeLevel(raw: string): SchoolLevel {
  const upper = (raw || '').trim().toUpperCase();
  if (upper === 'PAUD' || upper === 'KB' || upper.includes('KELOMPOK BERMAIN')) return 'KB';
  if (upper === 'TK' || upper.includes('TAMAN KANAK')) return 'TK';
  return 'SD';
}

function normalizeStatus(raw: string): SchoolStatus {
  const lower = (raw || '').trim().toLowerCase();
  if (lower.includes('swasta')) return 'Swasta';
  return 'Negeri';
}

function normalizeAkreditasi(raw: string): Accreditation {
  const clean = (raw || '').trim().toUpperCase();
  if (clean === 'A') return 'A';
  if (clean === 'B') return 'B';
  if (clean === 'C') return 'C';
  return 'Belum Terakreditasi';
}

function parseIntegerCount(raw: string): number {
  const digits = (raw || '').replace(/[^\d]/g, '');
  if (!digits) return 0;
  const parsed = parseInt(digits, 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

function normalizeSocialUrl(raw: string): string | undefined {
  const trimmed = (raw || '').trim();
  if (!trimmed || trimmed === '-' || trimmed === '#') return undefined;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^(www\.)?(youtube\.com|youtu\.be|instagram\.com|tiktok\.com|facebook\.com|fb\.com|m\.facebook\.com)/i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return undefined;
}

function normalizeSchoolImage(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed || trimmed === '-' || trimmed === '#' || trimmed.includes('photo-1580582932707')) {
    return '';
  }
  // Jika berupa link folder Google Drive, pertahankan apa adanya agar SchoolCard & SchoolDetailPage bisa memindai semua foto di dalamnya
  if (isGoogleDriveFolderUrl(trimmed)) {
    return trimmed;
  }
  if (isGoogleDriveUrl(trimmed)) {
    return formatGoogleDriveImageUrl(trimmed);
  }
  return trimmed;
}

/**
 * Mengambil seluruh data sekolah (Read-Only) dari Google Spreadsheet
 * Membaca kolom B sampai R (index 1 s.d. 17)
 */
export async function fetchSchoolsFromSheet(force: boolean = false): Promise<School[]> {
  const now = Date.now();

  if (!force) {
    try {
      const cachedTime = localStorage.getItem(SCHOOLS_CACHE_TIMESTAMP_KEY);
      const cachedData = localStorage.getItem(SCHOOLS_CACHE_KEY);
      if (cachedTime && cachedData) {
        const age = now - parseInt(cachedTime, 10);
        if (age < SCHOOLS_CACHE_TTL_MS) {
          const parsed = JSON.parse(cachedData);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed;
          }
        }
      }
    } catch {}
  }

  const cacheBuster = force ? `&_t=${now}` : '';
  const endpoints = [
    `${SCHOOLS_GVIZ_CSV_URL}${cacheBuster}`,
    `${SCHOOLS_EXPORT_CSV_URL}${cacheBuster}`
  ];

  for (const endpoint of endpoints) {
    try {
      const res = await fetch(endpoint, {
        method: 'GET',
        cache: force ? 'no-store' : 'default'
      });

      if (!res.ok) continue;

      const csvText = await res.text();
      if (!csvText || csvText.trim().startsWith('<')) continue;

      const rows = parseCSV(csvText);
      if (!rows || rows.length <= 1) continue;

      const schools: School[] = [];

      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        if (!row || row.length < 2) continue;

        // Kolom B (index 1): Nama Sekolah
        const name = (row[1] || '').trim();
        if (!name) continue;

        // Lewati baris header
        const nameLower = name.toLowerCase();
        if (
          nameLower.startsWith('nama sekolah') ||
          nameLower === 'nama' ||
          (i === 0 && (row[2] || '').trim().toLowerCase() === 'jenjang')
        ) {
          continue;
        }

        // Kolom C - R (index 2 s.d. 17)
        const level = normalizeLevel(row[2] || '');
        const status = normalizeStatus(row[3] || '');
        const npsn = (row[4] || '').trim();
        const akreditasi = normalizeAkreditasi(row[5] || '');
        const headmaster = (row[6] || '').trim();
        const address = (row[7] || '').trim();
        const desa = (row[8] || '').trim();
        const studentsCount = parseIntegerCount(row[9] || '');
        const teachersCount = parseIntegerCount(row[10] || '');
        const email = (row[11] || '').trim();
        const image = normalizeSchoolImage(row[12] || '');
        const rawCoords = (row[13] || '').trim();
        const normalizedCoords = rawCoords ? normalizeToGoogleMapsUrl(rawCoords) : '';
        const youtubeUrl = normalizeSocialUrl(row[14] || '');
        const instagramUrl = normalizeSocialUrl(row[15] || '');
        const tiktokUrl = normalizeSocialUrl(row[16] || '');
        const facebookUrl = normalizeSocialUrl(row[17] || '');

        const id = npsn ? `sch-${npsn}` : `sch-row-${i + 1}`;

        schools.push({
          id,
          name,
          level,
          status,
          npsn,
          akreditasi,
          headmaster,
          address,
          desa,
          studentsCount,
          teachersCount,
          phone: '-',
          email,
          image,
          coordinates: normalizedCoords,
          titikKoordinat: normalizedCoords,
          youtubeUrl,
          instagramUrl,
          tiktokUrl,
          facebookUrl
        });
      }

      if (schools.length > 0) {
        try {
          localStorage.setItem(SCHOOLS_CACHE_KEY, JSON.stringify(schools));
          localStorage.setItem(SCHOOLS_CACHE_TIMESTAMP_KEY, String(now));
          localStorage.setItem('korwilcam_schools', JSON.stringify(schools));
        } catch {}
        return schools;
      }
    } catch (err) {
      console.warn(`Gagal membaca data sekolah dari endpoint ${endpoint}:`, err);
    }
  }

  // Fallback ke cache lokal jika jaringan sedang bermasalah
  try {
    const cached = localStorage.getItem(SCHOOLS_CACHE_KEY) || localStorage.getItem('korwilcam_schools');
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {}

  return [];
}
