/**
 * Penyelesai tautan lokasi sekolah (kolom N pada spreadsheet).
 *
 * Alur:
 *  1. Tautan panjang yang sudah memuat koordinat diurai langsung di browser
 *     (tanpa jaringan).
 *  2. Hasil resolusi di-cache di localStorage per URL, jadi tautan yang sama
 *     tidak perlu diselesaikan ulang.
 *  3. Tautan pendek (maps.app.goo.gl, share.google, tautan place tanpa
 *     koordinat, plus code, DMS, Bing) diserahkan ke /api/resolve-map karena
 *     Google memblokir permintaan lintas-origin dari browser.
 *
 * Dengan begitu, ketika admin mengganti isi kolom N, titik peta otomatis
 * mengikuti tautan baru tanpa perlu build ulang aplikasi.
 */

export interface ResolvedMapLink {
  lat: number;
  lng: number;
  method: string;
}

interface CacheEntry {
  lat?: number;
  lng?: number;
  method?: string;
  failed?: boolean;
  ts: number;
}

const CACHE_KEY = 'korwilcam_map_link_cache_v1';
const SUCCESS_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 hari
const FAILURE_TTL_MS = 10 * 60 * 1000; // 10 menit
const MAX_CACHE_ENTRIES = 400;

/** Batas area Kecamatan Purwodadi dan sekitarnya. */
const BBOX = { minLat: -7.3, maxLat: -6.9, minLng: 110.7, maxLng: 111.2 };

function inBox(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= BBOX.minLat &&
    lat <= BBOX.maxLat &&
    lng >= BBOX.minLng &&
    lng <= BBOX.maxLng
  );
}

function decode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function dmsToDecimal(deg: number, min: number, sec: number, hemi: string): number {
  let value = Math.abs(deg) + min / 60 + sec / 3600;
  if (/[SW]/i.test(hemi)) value = -value;
  return value;
}

/**
 * Urai koordinat yang sudah tertulis di dalam URL tautan (format Google Maps
 * panjang, `q=`, `@`, `cp=` Bing, DMS, atau "lat,lng" polos).
 */
export function parseMapUrlCoordinates(rawUrl: string): { lat: number; lng: number } | null {
  if (!rawUrl) return null;
  const text = decode(rawUrl);

  // Pin sebenarnya pada tautan place Google Maps.
  let m = text.match(/!8m2!3d(-?\d+\.?\d*)!4d(-?\d+\.?\d*)/);
  if (m) return finish(+m[1], +m[2]);
  m = text.match(/!3d(-?\d+\.?\d*)!4d(-?\d+\.?\d*)/);
  if (m) return finish(+m[1], +m[2]);

  // Query / pusat tampilan.
  m = text.match(/[?&](?:q|query|ll|center|destination|daddr)=(-?\d+\.?\d*)(?:,|%2C|~)(-?\d+\.?\d*)/i);
  if (m) return finish(+m[1], +m[2]);

  // Bing Maps: cp=lat~lng / pos=lat_lng.
  m = text.match(/(?:cp=|pos=|ppo[iI][sS]=)(-?\d+\.?\d*)[_~,](-?\d+\.?\d*)/);
  if (m) return finish(+m[1], +m[2]);

  // Pusat peta pada URL.
  m = text.match(/@(-?\d+\.?\d*),(-?\d+\.?\d*)/);
  if (m) return finish(+m[1], +m[2]);

  // DMS: 7°07'03.1"S 110°58'00.6"E
  m = text.match(
    /(\d{1,2})\s*[^\d\s]{0,3}\s*(\d{1,2})\s*[^\d\s]{0,3}\s*([\d.]+)\s*[^\dA-Z]{0,3}\s*([NS])[,\s]+(\d{1,3})\s*[^\d\s]{0,3}\s*(\d{1,2})\s*[^\d\s]{0,3}\s*([\d.]+)\s*[^\dA-Z]{0,3}\s*([EW])/i
  );
  if (m) return finish(dmsToDecimal(+m[1], +m[2], +m[3], m[4]), dmsToDecimal(+m[5], +m[6], +m[7], m[8]));

  // "lat, lng" polos (mis. isi kolom berupa koordinat).
  m = text.trim().match(/^(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)$/);
  if (m) return finish(+m[1], +m[2]);

  return null;

  function finish(lat: number, lng: number): { lat: number; lng: number } | null {
    return inBox(lat, lng) ? { lat, lng } : null;
  }
}

function readCache(): Record<string, CacheEntry> {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeCache(cache: Record<string, CacheEntry>): void {
  try {
    const keys = Object.keys(cache);
    if (keys.length > MAX_CACHE_ENTRIES) {
      keys
        .sort((a, b) => (cache[a].ts || 0) - (cache[b].ts || 0))
        .slice(0, keys.length - MAX_CACHE_ENTRIES)
        .forEach((key) => delete cache[key]);
    }
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Penyimpanan penuh / mode privat — abaikan, resolusi tetap berjalan.
  }
}

/**
 * Selesaikan sebuah tautan lokasi menjadi koordinat.
 * Mengembalikan null bila tautan tidak bisa diurai.
 */
export async function resolveMapLink(rawUrl: string): Promise<ResolvedMapLink | null> {
  const url = (rawUrl || '').trim();
  if (!url) return null;

  const direct = parseMapUrlCoordinates(url);
  if (direct) return { ...direct, method: 'url' };

  const now = Date.now();
  const cache = readCache();
  const cached = cache[url];
  if (cached) {
    if (cached.failed && now - cached.ts < FAILURE_TTL_MS) return null;
    if (
      !cached.failed &&
      typeof cached.lat === 'number' &&
      typeof cached.lng === 'number' &&
      now - cached.ts < SUCCESS_TTL_MS &&
      inBox(cached.lat, cached.lng)
    ) {
      return { lat: cached.lat, lng: cached.lng, method: cached.method || 'cache' };
    }
  }

  if (!/^https?:\/\//i.test(url)) return null;

  let lastError: unknown = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const res = await fetch(`/api/resolve-map?url=${encodeURIComponent(url)}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { lat?: unknown; lng?: unknown; method?: unknown };
      const lat = Number(data.lat);
      const lng = Number(data.lng);
      if (!inBox(lat, lng)) throw new Error('invalid coordinates');

      const method = typeof data.method === 'string' ? data.method : 'api';
      cache[url] = { lat, lng, method, ts: now };
      writeCache(cache);
      return { lat, lng, method };
    } catch (error) {
      lastError = error;
      if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 700));
    }
  }

  if (lastError) {
    cache[url] = { failed: true, ts: now };
    writeCache(cache);
  }
  return null;
}
