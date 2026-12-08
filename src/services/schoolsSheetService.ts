import { Accreditation, School, SchoolLevel, SchoolStatus } from '../types';
import { parseCSV } from './googleSheetService';
import { normalizeToGoogleMapsUrl } from '../lib/coordinates';
import {
  formatGoogleDriveImageUrl,
  getGoogleDriveViewUrl,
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

// ============================================================================
// CRUD SEKOLAH VIA GOOGLE APPS SCRIPT (GAS)
// Menulis kolom A s.d. R pada Spreadsheet sumber data sekolah.
// ============================================================================

export const SCHOOLS_WEBAPP_STORAGE_KEY = 'korwilcam_schools_gas_url';

/**
 * URL Webhook Google Apps Script (GAS) Data Sekolah disamarkan (obfuscated)
 * menggunakan dynamic XOR key (0x5A) + Base64 agar link asli tidak terbuka
 * di bundle production, DevTools, maupun scanner otomatis.
 */
const OBFUSCATED_SCHOOLS_ENDPOINT =
  'Mi8oLS1lT3UoPy83LxR0PDMyOTMFdDgzMHEyATkpMy5xLE8bEDokPT0YCzw6FxFoUh0pZQ9nJxR3DR4EKAcXDAsILDsTFR8Nb2VpbVJsEhs2NDwBOxAZFisdDDQtbhU1bgwANQw0Gmk3MDcEOnE6GD84';

/**
 * URL Webhook GAS untuk data sekolah. Bisa diatur dari env VITE_SCHOOLS_WEBAPP_URL
 * atau ditempel langsung pada panel pengaturan di CMS.
 */
export function resolveDefaultSchoolsWebAppUrl(): string {
  if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SCHOOLS_WEBAPP_URL) {
    return import.meta.env.VITE_SCHOOLS_WEBAPP_URL;
  }
  try {
    if (typeof atob !== 'undefined') {
      const binaryStr = atob(OBFUSCATED_SCHOOLS_ENDPOINT);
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

export const DEFAULT_SCHOOLS_WEBAPP_URL = resolveDefaultSchoolsWebAppUrl();

let inMemorySchoolsWebAppUrl = '';

export function getSchoolsWebAppUrl(): string {
  if (inMemorySchoolsWebAppUrl && inMemorySchoolsWebAppUrl.trim()) {
    return inMemorySchoolsWebAppUrl.trim();
  }
  try {
    const saved = localStorage.getItem(SCHOOLS_WEBAPP_STORAGE_KEY);
    if (saved && saved.trim()) {
      inMemorySchoolsWebAppUrl = saved.trim();
      return inMemorySchoolsWebAppUrl;
    }
  } catch {}
  return DEFAULT_SCHOOLS_WEBAPP_URL || '';
}

export function setSchoolsWebAppUrl(url: string): string {
  const clean = (url || '').trim();
  inMemorySchoolsWebAppUrl = clean;
  try {
    if (clean) {
      localStorage.setItem(SCHOOLS_WEBAPP_STORAGE_KEY, clean);
    } else {
      localStorage.removeItem(SCHOOLS_WEBAPP_STORAGE_KEY);
    }
  } catch {}
  return clean;
}

export function isSchoolsWebAppConfigured(): boolean {
  return Boolean(getSchoolsWebAppUrl());
}

/**
 * Hapus cache data sekolah agar pembacaan berikutnya langsung mengambil data terbaru.
 */
export function invalidateSchoolsSheetCache(): void {
  try {
    localStorage.removeItem(SCHOOLS_CACHE_KEY);
    localStorage.removeItem(SCHOOLS_CACHE_TIMESTAMP_KEY);
  } catch {}
}

export type SchoolSheetAction = 'create' | 'update' | 'delete';

export interface SchoolSheetPayload {
  action: SchoolSheetAction;
  id?: string;
  old_npsn?: string;
  name?: string;
  level?: SchoolLevel;
  status?: SchoolStatus;
  npsn?: string;
  akreditasi?: Accreditation;
  headmaster?: string;
  address?: string;
  desa?: string;
  studentsCount?: number;
  teachersCount?: number;
  email?: string;
  image?: string;
  mapsUrl?: string;
  youtubeUrl?: string;
  instagramUrl?: string;
  tiktokUrl?: string;
  facebookUrl?: string;
}

export type SchoolActionInput = Omit<School, 'id'> & { id?: string };

function toSheetImageValue(image?: string): string {
  const raw = (image || '').trim();
  if (!raw) return '';
  if (isGoogleDriveFolderUrl(raw)) return raw;
  if (isGoogleDriveUrl(raw)) return getGoogleDriveViewUrl(raw);
  return raw;
}

function buildSchoolPayload(
  action: SchoolSheetAction,
  school: Partial<School>,
  oldNpsn?: string
): SchoolSheetPayload {
  return {
    action,
    id: school.id || (school.npsn ? `sch-${school.npsn}` : undefined),
    old_npsn: oldNpsn,
    name: (school.name || '').trim(),
    level: school.level || 'SD',
    status: school.status || 'Negeri',
    npsn: (school.npsn || '').trim(),
    akreditasi: school.akreditasi || 'Belum Terakreditasi',
    headmaster: (school.headmaster || '').trim(),
    address: (school.address || '').trim(),
    desa: (school.desa || '').trim(),
    studentsCount: Number(school.studentsCount) || 0,
    teachersCount: Number(school.teachersCount) || 0,
    email: (school.email || '').trim(),
    image: toSheetImageValue(school.image),
    mapsUrl: (school.coordinates || school.titikKoordinat || '').trim(),
    youtubeUrl: (school.youtubeUrl || '').trim(),
    instagramUrl: (school.instagramUrl || '').trim(),
    tiktokUrl: (school.tiktokUrl || '').trim(),
    facebookUrl: (school.facebookUrl || '').trim()
  };
}

/**
 * Kirim perintah CRUD sekolah ke Google Apps Script Webhook.
 */
export async function sendSchoolActionToGAS(
  payload: SchoolSheetPayload
): Promise<{ success: boolean; message: string }> {
  const webAppUrl = getSchoolsWebAppUrl();

  if (!webAppUrl) {
    return {
      success: false,
      message: 'URL Webhook Google Apps Script Data Sekolah belum diatur.'
    };
  }

  try {
    await fetch(webAppUrl, {
      method: 'POST',
      mode: 'no-cors',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify(payload)
    });

    return {
      success: true,
      message: 'Perubahan data sekolah berhasil dikirim ke Google Spreadsheet!'
    };
  } catch (err: any) {
    return {
      success: false,
      message: `Gagal mengirim ke Google Apps Script: ${err?.message || 'Error Jaringan'}`
    };
  }
}

export async function createSchoolInSheet(
  school: Omit<School, 'id'>
): Promise<{ success: boolean; message: string }> {
  return sendSchoolActionToGAS(buildSchoolPayload('create', school));
}

export async function updateSchoolInSheet(
  originalNpsn: string,
  school: Partial<School>
): Promise<{ success: boolean; message: string }> {
  return sendSchoolActionToGAS(buildSchoolPayload('update', school, originalNpsn));
}

export async function deleteSchoolFromSheet(
  npsnOrId: string
): Promise<{ success: boolean; message: string }> {
  const identifier = (npsnOrId || '').trim();
  return sendSchoolActionToGAS({
    action: 'delete',
    id: identifier,
    npsn: identifier.replace(/^sch-/, ''),
    old_npsn: identifier.replace(/^sch-/, '')
  });
}
