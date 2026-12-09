import type { IncomingMessage, ServerResponse } from 'http';

/**
 * Penyelesai tautan lokasi Google Maps / Bing menjadi koordinat.
 *
 * Dipakai oleh halaman Peta Persebaran Sekolah agar titik peta mengikuti isi
 * kolom N ("Link Titik Lokasi Sekolahan") pada spreadsheet. Tautan pendek
 * seperti maps.app.goo.gl dan share.google tidak bisa diikuti dari browser
 * karena kebijakan CORS Google, sehingga penyelesaiannya dilakukan di server.
 *
 * Urutan penyelesaian:
 *  1. Koordinat yang sudah tertulis di URL (!8m2!3d…!4d…, !3d…!4d…, q=, cp=…).
 *  2. Ikuti pengalihan tautan, lalu periksa URL akhir.
 *  3. Ambil JSON /maps/preview/place dari halaman place (paling akurat).
 *  4. Ambil JSON /search?tbm=map dari halaman hasil pencarian.
 *  5. Untuk share.google / tautan pencarian: cari nama tempat lewat Google Maps.
 *
 * Tidak ada data spreadsheet yang ditulis; endpoint ini hanya membaca tautan.
 */

const BBOX = { minLat: -7.3, maxLat: -6.9, minLng: 110.7, maxLng: 111.2 };
const MAX_URL_LENGTH = 2048;
const TOTAL_BUDGET_MS = 8200;

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

const ALLOWED_HOSTS = new Set([
  'maps.app.goo.gl',
  'goo.gl',
  'share.google',
  'maps.google.com',
  'www.google.com',
  'google.com',
  'maps.google.co.id',
  'www.google.co.id',
  'google.co.id',
  'www.bing.com',
  'bing.com',
  'maps.bing.com',
]);

interface FetchResult {
  status: number;
  finalUrl: string;
  text: string;
}

interface FoundPoint {
  lat: number;
  lng: number;
  method: string;
}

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

function isAllowedHost(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    return ALLOWED_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

function decodeEntities(value: string): string {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&#38;/g, '&')
    .replace(/&#x26;/gi, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function decodeUrl(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** Pastikan tautan relatif (mis. /maps/preview/place?…) menjadi absolut. */
function absoluteGoogleUrl(href: string): string {
  const decoded = decodeEntities(href);
  if (/^https?:\/\//i.test(decoded)) return decoded;
  return `https://www.google.com${decoded.startsWith('/') ? '' : '/'}${decoded}`;
}

function dmsToDecimal(deg: number, min: number, sec: number, hemi: string): number {
  let result = Math.abs(deg) + min / 60 + sec / 3600;
  if (/[SW]/i.test(hemi)) result = -result;
  return result;
}

/** Urai koordinat dari sebuah URL/teks. Kandidat terbaik (pin) didahulukan. */
function parseCoords(text: string): { lat: number; lng: number; kind: string } | null {
  if (!text) return null;
  const value = decodeUrl(text);
  const candidates: Array<{ lat: number; lng: number; kind: string }> = [];

  const push = (pattern: RegExp, kind: string) => {
    const match = value.match(pattern);
    if (!match) return;
    const lat = Number(match[1]);
    const lng = Number(match[2]);
    if (inBox(lat, lng)) candidates.push({ lat, lng, kind });
  };

  // Pin sebenarnya pada tautan place Google Maps.
  push(/!8m2!3d(-?\d+\.?\d*)!4d(-?\d+\.?\d*)/, 'pin');
  push(/!3d(-?\d+\.?\d*)!4d(-?\d+\.?\d*)/, 'pin');

  // Pusat tampilan peta.
  push(/@(-?\d+\.?\d*),(-?\d+\.?\d*)/, 'view');

  // Parameter query / pusat tampilan.
  push(/[?&](?:q|query|ll|center|destination|daddr)=(-?\d+\.?\d*)(?:,|%2C|~)(-?\d+\.?\d*)/i, 'query');

  // Bing Maps: cp=lat~lng / pos=lat_lng.
  push(/(?:cp=|pos=|ppo[iI][sS]=)(-?\d+\.?\d*)[_~,](-?\d+\.?\d*)/, 'bing');

  // DMS: 7°07'03.1"S 110°58'00.6"E
  const dms = value.match(
    /(\d{1,2})\s*[^\d\s]{0,3}\s*(\d{1,2})\s*[^\d\s]{0,3}\s*([\d.]+)\s*[^\dA-Z]{0,3}\s*([NS])[,\s]+(\d{1,3})\s*[^\d\s]{0,3}\s*(\d{1,2})\s*[^\d\s]{0,3}\s*([\d.]+)\s*[^\dA-Z]{0,3}\s*([EW])/i
  );
  if (dms) {
    const lat = dmsToDecimal(+dms[1], +dms[2], +dms[3], dms[4]);
    const lng = dmsToDecimal(+dms[5], +dms[6], +dms[7], dms[8]);
    if (inBox(lat, lng)) candidates.push({ lat, lng, kind: 'dms' });
  }

  // "lat, lng" polos (mis. isi kolom berupa koordinat).
  const plain = value.trim().match(/^(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)$/);
  if (plain && inBox(+plain[1], +plain[2])) {
    candidates.push({ lat: +plain[1], lng: +plain[2], kind: 'numeric' });
  }

  return candidates[0] || null;
}

/** Ambil koordinat dari JSON preview/place atau JSON hasil pencarian Maps. */
function findJsonPin(text: string): { lat: number; lng: number } | null {
  if (!text) return null;

  const pin = text.match(/\[null,null,(-?\d+\.\d+),(-?\d+\.\d+)\]/);
  if (pin && inBox(+pin[1], +pin[2])) return { lat: +pin[1], lng: +pin[2] };

  // Beberapa respons preview memakai [zoom, lng, lat] atau [lng, lat].
  const triplet = text.match(/\[\[\d+(?:\.\d+)?,(-?\d{2,3}\.\d{3,}),(-?\d{1,2}\.\d{3,})\]/);
  if (triplet && inBox(+triplet[2], +triplet[1])) return { lat: +triplet[2], lng: +triplet[1] };

  return null;
}

async function fetchText(url: string, budgetMs: number): Promise<FetchResult | null> {
  const timeout = Math.max(1200, Math.min(budgetMs, 6000));
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': USER_AGENT,
        'Accept-Language': 'id-ID,id;q=0.9,en;q=0.8',
        Accept: 'text/html,application/json;q=0.9,*/*;q=0.8',
      },
    });
    const text = await res.text();
    return { status: res.status, finalUrl: res.url, text };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function remaining(deadline: number): number {
  return deadline - Date.now();
}

/** Cari tempat lewat Google Maps berdasarkan nama (untuk share.google). */
async function searchPlace(query: string, deadline: number): Promise<FoundPoint | null> {
  const targets = [
    `https://www.google.com/maps/search/${encodeURIComponent(query)}?hl=id`,
    `https://www.google.com/maps?q=${encodeURIComponent(query)}&hl=id`,
  ];

  for (const target of targets) {
    if (remaining(deadline) < 2200) break;
    const page = await fetchText(target, remaining(deadline) - 1200);
    if (!page) continue;

    const preview = page.text.match(/<link href="(\/maps\/preview\/place\?[^"]+)"/i);
    if (preview) {
      const json = await fetchText(absoluteGoogleUrl(preview[1]), remaining(deadline) - 800);
      const pin = json ? findJsonPin(json.text) : null;
      if (pin) return { ...pin, method: 'search-preview' };
    }

    const searchJson = page.text.match(/<link href="(\/search\?tbm=map[^"]+)"/i);
    if (searchJson) {
      const json = await fetchText(absoluteGoogleUrl(searchJson[1]), remaining(deadline) - 800);
      const pin = json ? findJsonPin(json.text) : null;
      if (pin) return { ...pin, method: 'search-json' };
    }

    const direct = parseCoords(page.finalUrl);
    if (direct && direct.kind !== 'view') return { lat: direct.lat, lng: direct.lng, method: `search-${direct.kind}` };
  }

  return null;
}

async function resolveUrl(rawUrl: string): Promise<FoundPoint | null> {
  const deadline = Date.now() + TOTAL_BUDGET_MS;

  const direct = parseCoords(rawUrl);
  if (direct) return { lat: direct.lat, lng: direct.lng, method: `url-${direct.kind}` };

  const page = await fetchText(rawUrl, 5000);
  if (!page) return null;

  // Tautan place biasanya sudah memuat pin di URL akhirnya.
  const fromFinal = parseCoords(page.finalUrl);
  if (fromFinal && fromFinal.kind === 'pin') {
    return { lat: fromFinal.lat, lng: fromFinal.lng, method: 'final-pin' };
  }

  // JSON preview/place: sumber koordinat paling akurat untuk halaman place.
  const preview = page.text.match(/<link href="(\/maps\/preview\/place\?[^"]+)"/i);
  if (preview && remaining(deadline) > 2200) {
    const json = await fetchText(absoluteGoogleUrl(preview[1]), remaining(deadline) - 600);
    const pin = json ? findJsonPin(json.text) : null;
    if (pin) return { ...pin, method: 'preview' };
  }

  // JSON hasil pencarian (halaman /maps/search atau /maps?q=).
  const searchJson = page.text.match(/<link href="(\/search\?tbm=map[^"]+)"/i);
  if (searchJson && remaining(deadline) > 2200) {
    const json = await fetchText(absoluteGoogleUrl(searchJson[1]), remaining(deadline) - 600);
    const pin = json ? findJsonPin(json.text) : null;
    if (pin) return { ...pin, method: 'search-json' };
  }

  // share.google / hasil pencarian Google: cari nama tempat lewat Maps.
  if (/google\.[a-z.]+\/search/i.test(page.finalUrl)) {
    const query = page.finalUrl.match(/[?&]q=([^&]+)/);
    if (query) {
      const found = await searchPlace(decodeUrl(query[1]).replace(/\+/g, ' '), deadline);
      if (found) return found;
    }
  }

  // Terakhir: pakai pusat tampilan dari URL akhir (kurang presisi, tapi lebih
  // baik daripada tidak ada titik sama sekali).
  if (fromFinal) {
    return { lat: fromFinal.lat, lng: fromFinal.lng, method: `final-${fromFinal.kind}` };
  }

  return null;
}

export default async function handler(
  req: IncomingMessage & { query?: Record<string, string | string[]> },
  res: ServerResponse
): Promise<void> {
  if (req.method && req.method !== 'GET' && req.method !== 'HEAD') {
    res.statusCode = 405;
    res.setHeader('Allow', 'GET');
    res.end(JSON.stringify({ error: 'method-not-allowed' }));
    return;
  }

  const rawQuery = req.query?.url;
  const target = Array.isArray(rawQuery) ? rawQuery[0] : rawQuery;

  if (!target || target.length > MAX_URL_LENGTH || !/^https?:\/\//i.test(target)) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify({ error: 'invalid-url' }));
    return;
  }

  if (!isAllowedHost(target)) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify({ error: 'host-not-allowed' }));
    return;
  }

  try {
    const point = await resolveUrl(target);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    if (!point) {
      res.statusCode = 404;
      res.setHeader('Cache-Control', 'public, s-maxage=3600');
      res.end(JSON.stringify({ error: 'not-found', url: target }));
      return;
    }

    res.statusCode = 200;
    res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
    res.end(
      JSON.stringify({
        lat: Number(point.lat.toFixed(7)),
        lng: Number(point.lng.toFixed(7)),
        method: point.method,
      })
    );
  } catch (error) {
    res.statusCode = 502;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify({ error: 'resolve-failed', message: String(error).slice(0, 160) }));
  }
}
