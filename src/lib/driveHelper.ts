/**
 * Utilitas untuk mengelola dan mengonversi tautan gambar Google Drive
 * Mendukung berbagai format tautan sharing:
 * - https://drive.google.com/file/d/[FILE_ID]/view?usp=sharing
 * - https://drive.google.com/open?id=[FILE_ID]
 * - https://drive.google.com/uc?id=[FILE_ID]
 * - https://lh3.googleusercontent.com/d/[FILE_ID]
 */

export function extractGoogleDriveId(url: string): string | null {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();

  // Lindungi Base64 data URI, blob URI, atau local path agar tidak salah dipotong
  if (trimmed.startsWith('data:') || trimmed.startsWith('blob:') || trimmed.startsWith('/')) {
    return null;
  }

  // 1. Format /file/d/{id} atau /d/{id}
  const matchFileD = trimmed.match(/\/(?:file\/)?d\/([a-zA-Z0-9_-]{15,})/);
  if (matchFileD && matchFileD[1]) return matchFileD[1];

  // 2. Format googleusercontent.com/d/{id}
  const matchLh3 = trimmed.match(/googleusercontent\.com\/d\/([a-zA-Z0-9_-]{15,})/);
  if (matchLh3 && matchLh3[1]) return matchLh3[1];

  // 3. Format id={id} pada query parameter
  const matchIdParam = trimmed.match(/[?&]id=([a-zA-Z0-9_-]{15,})/);
  if (matchIdParam && matchIdParam[1]) return matchIdParam[1];

  // 4. Fallback matching string panjang 15+ karakter setelah /d/ atau id=
  const matchGeneral = trimmed.match(/(?:\/d\/|id=)([a-zA-Z0-9_-]{15,})/);
  if (matchGeneral && matchGeneral[1]) return matchGeneral[1];

  return null;
}

export function isGoogleDriveUrl(url: string): boolean {
  if (!url || typeof url !== 'string') return false;
  if (url.startsWith('data:') || url.startsWith('blob:') || url.startsWith('/')) return false;
  return /drive\.google\.com|googleusercontent\.com\/d\//i.test(url);
}

/**
 * Mendeteksi tautan Google Drive yang menunjuk ke SATU file foto (bukan folder).
 * Format yang didukung:
 * - https://drive.google.com/file/d/[FILE_ID]/view?usp=sharing
 * - https://lh3.googleusercontent.com/d/[FILE_ID]
 * - https://drive.google.com/uc?export=view&id=[FILE_ID]
 * - https://drive.google.com/thumbnail?id=[FILE_ID]&sz=w1200
 */
export function isGoogleDriveFileUrl(url: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();

  if (/\/file\/d\/[a-zA-Z0-9_-]{15,}/i.test(trimmed)) return true;
  if (/googleusercontent\.com\/d\/[a-zA-Z0-9_-]{15,}/i.test(trimmed)) return true;

  const hasIdParam = /[?&]id=[a-zA-Z0-9_-]{15,}/.test(trimmed);
  if (hasIdParam && /drive\.google\.com\/(?:uc|thumbnail)\b/i.test(trimmed)) return true;

  return false;
}

/**
 * Mengonversi link Google Drive apa pun menjadi URL gambar langsung berkecepatan tinggi.
 * Jika parameter size diberikan, Google CDN akan mengompresi dan meresize gambar ke ukuran yang dibutuhkan
 * (mengurangi ukuran data hingga 95%+ dan mempercepat load secara dramatis).
 * Jika URL bukan Google Drive, mengembalikan URL asli apa adanya.
 */
export function formatGoogleDriveImageUrl(url: string, size?: number): string {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();

  // Jika berupa base64 data URI atau local path, kembalikan langsung
  if (trimmed.startsWith('data:') || trimmed.startsWith('blob:') || trimmed.startsWith('/')) {
    return trimmed;
  }

  const driveId = extractGoogleDriveId(trimmed);
  if (driveId) {
    // lh3.googleusercontent.com/d/{id} menyajikan gambar murni tanpa CORS atau batasan redirect
    if (size && size > 0) {
      return `https://lh3.googleusercontent.com/d/${driveId}=s${size}`;
    }
    return `https://lh3.googleusercontent.com/d/${driveId}`;
  }

  return trimmed;
}

/**
 * Mendapatkan daftar kandidat URL Google Drive langsung (multi-tier fallback dengan dukungan ukuran)
 */
export function getGoogleDriveCandidates(url: string, size?: number): string[] {
  if (!url || typeof url !== 'string') return [];
  const trimmed = url.trim();
  const driveId = extractGoogleDriveId(trimmed);
  if (!driveId) return [trimmed];
  const sizeParam = size && size > 0 ? `=s${size}` : '';
  const szParam = size && size > 0 ? `&sz=w${size}` : '&sz=w1200';
  return [
    `https://lh3.googleusercontent.com/d/${driveId}${sizeParam}`,
    `https://drive.google.com/thumbnail?id=${driveId}${szParam}`,
    `https://lh3.googleusercontent.com/u/0/d/${driveId}${sizeParam}`,
    `https://drive.google.com/uc?export=view&id=${driveId}`
  ];
}

/**
 * Prefetch gambar Google Drive ke dalam memori/cache browser sebelum komponen dibuka
 * sehingga gambar langsung tampil instan (0ms) saat pengunjung mengklik kartu/menu.
 */
export function prefetchGoogleDriveImage(url: string, size?: number): void {
  if (!url || typeof url !== 'string') return;
  const targetUrl = formatGoogleDriveImageUrl(url, size);
  if (!targetUrl || targetUrl === '#' || targetUrl.startsWith('data:')) return;
  try {
    const img = new Image();
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';
    img.src = targetUrl;
  } catch {}
}

/**
 * Mendapatkan URL Google Drive asli untuk tombol "Buka di Google Drive"
 */
export function getGoogleDriveViewUrl(url: string): string {
  if (!url) return '';
  const trimmed = url.trim();
  const driveId = extractGoogleDriveId(trimmed);
  if (driveId) {
    return `https://drive.google.com/file/d/${driveId}/view?usp=sharing`;
  }
  return trimmed;
}

/**
 * Mendapatkan URL thumbnail Google Drive resolusi tinggi
 */
export function getGoogleDriveThumbnailUrl(url: string, width = 2500): string {
  if (!url) return '';
  const trimmed = url.trim();
  const driveId = extractGoogleDriveId(trimmed);
  if (driveId) {
    return `https://drive.google.com/thumbnail?id=${driveId}&sz=w${width}`;
  }
  return trimmed;
}

/**
 * Mendapatkan URL preview iframe Google Drive
 */
export function getGoogleDrivePreviewUrl(url: string): string {
  if (!url) return '';
  const trimmed = url.trim();
  const driveId = extractGoogleDriveId(trimmed);
  if (driveId) {
    return `https://drive.google.com/file/d/${driveId}/preview`;
  }
  return trimmed;
}

/**
 * Mengekstrak Folder ID dari URL Google Drive Folder
 * Mendukung format:
 * - https://drive.google.com/drive/folders/[FOLDER_ID]
 * - https://drive.google.com/drive/u/0/folders/[FOLDER_ID]
 * - https://drive.google.com/open?id=[FOLDER_ID]
 */
export function extractGoogleDriveFolderId(url: string): string | null {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();

  const matchFolders = trimmed.match(/\/folders\/([a-zA-Z0-9_-]{15,})/);
  if (matchFolders && matchFolders[1]) return matchFolders[1];

  const matchIdParam = trimmed.match(/[?&]id=([a-zA-Z0-9_-]{15,})/);
  if (matchIdParam && matchIdParam[1]) return matchIdParam[1];

  return null;
}

export function isGoogleDriveFolderUrl(url: string): boolean {
  if (!url || typeof url !== 'string') return false;
  return /drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\//i.test(url) || extractGoogleDriveFolderId(url) !== null;
}

export function getGoogleDriveFolderViewUrl(url: string): string {
  if (!url) return '';
  const trimmed = url.trim();
  const folderId = extractGoogleDriveFolderId(trimmed);
  if (folderId) {
    return `https://drive.google.com/drive/folders/${folderId}`;
  }
  return trimmed;
}

/**
 * Mendapatkan URL Google Drive embedded folder view untuk ditampilkan dalam iframe
 */
export function getGoogleDriveEmbeddedFolderUrl(url: string): string {
  if (!url) return '';
  const trimmed = url.trim();
  const folderId = extractGoogleDriveFolderId(trimmed);
  if (folderId) {
    return `https://drive.google.com/embeddedfolderview?id=${folderId}#grid`;
  }
  return trimmed;
}

/**
 * Mengekstrak banyak URL / File ID Google Drive dari sebuah blok teks (multi-link/multi-line)
 * dan mengonversinya menjadi URL langsung berkecepatan tinggi.
 */
export function parseGoogleDriveImageLinks(text: string): string[] {
  if (!text || typeof text !== 'string') return [];
  
  // Pisahkan berdasarkan baris baru, spasi ganda, koma, titik koma, kutip, tanda kurung siku atau kurung biasa
  const rawTokens = text.split(/[\r\n,;\s"'\(\)\[\]]+/).map((t) => t.trim()).filter(Boolean);
  const result: string[] = [];
  const seenIds = new Set<string>();

  for (const token of rawTokens) {
    // Abaikan jika ini hanya folder link tanpa file
    if (token.includes('/drive/folders/') || token.includes('embeddedfolderview')) {
      continue;
    }

    const driveId = extractGoogleDriveId(token);
    if (driveId && !seenIds.has(driveId)) {
      seenIds.add(driveId);
      result.push(formatGoogleDriveImageUrl(token));
    } else if (!driveId && (token.startsWith('http://') || token.startsWith('https://') || token.startsWith('/'))) {
      if (!seenIds.has(token)) {
        seenIds.add(token);
        result.push(token);
      }
    }
  }

  return result;
}

/**
 * Normalisasi daftar URL foto slideshow hero dari Supabase / LocalStorage.
 * Menangani berbagai kemungkinan format penyimpanan database:
 * - Array string: ['https://drive.google.com/...', '...']
 * - JSON string: '["https://drive.google.com/..."]'
 * - Postgres Array: '{"https://drive.google.com/...","..."}'
 * - Multi-line string (dipisahkan baris baru)
 * - Comma-separated string (dipisahkan koma)
 * - Single URL string: 'https://drive.google.com/file/d/...'
 */
export function normalizeHeroSlideshowImages(raw: any): string[] {
  if (!raw) return [];

  // 1. Jika sudah berupa array
  if (Array.isArray(raw)) {
    return raw
      .map((item) => (typeof item === 'string' ? item.trim() : String(item || '').trim()))
      .filter((item) => item.length > 0);
  }

  // 2. Jika berupa string
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed || trimmed === '[]' || trimmed === '{}') return [];

    // Format JSON array
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed
            .map((item) => (typeof item === 'string' ? item.trim() : String(item || '').trim()))
            .filter((item) => item.length > 0);
        }
      } catch {
        // Abaikan jika bukan JSON valid
      }
    }

    // Format Postgres array: {"url1","url2"} atau {url1,url2}
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      const inner = trimmed.slice(1, -1);
      const parts = inner
        .split(',')
        .map((s) => s.trim().replace(/^["']|["']$/g, ''))
        .filter((s) => s.length > 0);
      if (parts.length > 0) return parts;
    }

    // Format baris baru (newline)
    if (trimmed.includes('\n')) {
      const lines = trimmed
        .split('\n')
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
      if (lines.length > 0) return lines;
    }

    // Format dipisahkan koma
    if (trimmed.includes(',')) {
      const items = trimmed
        .split(',')
        .map((s) => s.trim().replace(/^["']|["']$/g, ''))
        .filter((s) => s.length > 0);
      if (items.length > 0) return items;
    }

    // Single link string
    return [trimmed];
  }

  return [];
}

/**
 * Metadata Galeri Fallback untuk Supabase
 * Memungkinkan penyimpanan daftar foto (images) dan driveFolderUrl di dalam kolom description
 * sehingga data foto dokumentasi 100% aman tersimpan dan tidak hilang meskipun tabel Supabase
 * belum memiliki kolom `images` atau `drive_folder_url`.
 */
const META_START_TAG = '<!--DRIVE_META:';
const META_END_TAG = ':DRIVE_META-->';

export interface GalleryMetaPayload {
  driveFolderUrl?: string;
  images?: string[];
  authorId?: string;
  authorName?: string;
  authorRole?: string;
}

export function embedGalleryMetadata(description: string, meta: GalleryMetaPayload): string {
  const baseDesc = (description || '').replace(/<!--DRIVE_META:[\s\S]*?:DRIVE_META-->/g, '').trim();
  const hasMeta = Boolean(
    (meta.driveFolderUrl && meta.driveFolderUrl.trim()) || 
    (meta.images && meta.images.length > 0) ||
    (meta.authorName && meta.authorName.trim()) ||
    (meta.authorId && meta.authorId.trim()) ||
    (meta.authorRole && meta.authorRole.trim())
  );
  
  if (!hasMeta) return baseDesc;

  try {
    const jsonStr = JSON.stringify({
      driveFolderUrl: meta.driveFolderUrl?.trim() || '',
      images: Array.isArray(meta.images) ? meta.images : [],
      authorId: meta.authorId?.trim() || '',
      authorName: meta.authorName?.trim() || '',
      authorRole: meta.authorRole?.trim() || ''
    });
    return `${baseDesc ? baseDesc + '\n\n' : ''}${META_START_TAG}${jsonStr}${META_END_TAG}`;
  } catch {
    return baseDesc;
  }
}

export function extractGalleryMetadata(description: string): {
  cleanDescription: string;
  driveFolderUrl?: string;
  images?: string[];
  authorId?: string;
  authorName?: string;
  authorRole?: string;
} {
  if (!description || typeof description !== 'string') {
    return { cleanDescription: '' };
  }

  const match = description.match(/<!--DRIVE_META:([\s\S]*?):DRIVE_META-->/);
  const cleanDescription = description.replace(/<!--DRIVE_META:[\s\S]*?:DRIVE_META-->/g, '').trim();

  if (!match || !match[1]) {
    return { cleanDescription };
  }

  try {
    const parsed = JSON.parse(match[1]);
    return {
      cleanDescription,
      driveFolderUrl: typeof parsed.driveFolderUrl === 'string' ? parsed.driveFolderUrl : undefined,
      images: Array.isArray(parsed.images) ? parsed.images : undefined,
      authorId: typeof parsed.authorId === 'string' && parsed.authorId.trim() ? parsed.authorId.trim() : undefined,
      authorName: typeof parsed.authorName === 'string' && parsed.authorName.trim() ? parsed.authorName.trim() : undefined,
      authorRole: typeof parsed.authorRole === 'string' && parsed.authorRole.trim() ? parsed.authorRole.trim() : undefined
    };
  } catch {
    return { cleanDescription };
  }
}

/**
 * Mengambil daftar foto secara live dan dinamis langsung dari folder Google Drive
 * Menggunakan pendekatan multi-tier yang sangat andal:
 * 1. Cache Session (TTL 30 detik untuk menghindari overload & mempercepat navigasi)
 * 2. Internal Endpoint /api/drive-folder (Super cepat, aman, tanpa masalah CORS)
 * 3. Fallback Google Apps Script Webhook (Direct Cloud scanning)
 * 4. Fallback CORS Proxy ke embeddedfolderview
 */
export async function fetchLiveGoogleDriveFolderPhotos(folderUrlOrId: string): Promise<string[]> {
  const folderId = extractGoogleDriveFolderId(folderUrlOrId) || (folderUrlOrId && !folderUrlOrId.includes('/') ? folderUrlOrId.trim() : null);
  if (!folderId) return [];

  const cacheKey = `korwilcam_live_photos_${folderId}`;
  const cacheTimeKey = `${cacheKey}_time`;
  const CACHE_TTL_MS = 30 * 1000; // 30 detik TTL

  try {
    const cachedTime = sessionStorage.getItem(cacheTimeKey);
    const cachedData = sessionStorage.getItem(cacheKey);
    if (cachedTime && cachedData) {
      const age = Date.now() - parseInt(cachedTime, 10);
      if (age < CACHE_TTL_MS) {
        const parsed = JSON.parse(cachedData);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    }
  } catch {}

  const seenIds = new Set<string>();
  const images: string[] = [];

  const saveToCache = (imgs: string[]) => {
    try {
      if (imgs.length > 0) {
        sessionStorage.setItem(cacheKey, JSON.stringify(imgs));
        sessionStorage.setItem(cacheTimeKey, String(Date.now()));
      }
    } catch {}
  };

  // TIER 1: Panggil /api/drive-folder (Internal serverless / Vite dev middleware)
  try {
    const res = await fetch(`/api/drive-folder?folderId=${encodeURIComponent(folderId)}`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
      cache: 'no-store'
    });
    if (res.ok) {
      const data = await res.json();
      if (data && Array.isArray(data.images) && data.images.length > 0) {
        saveToCache(data.images);
        return data.images;
      }
    }
  } catch {}

  // TIER 2: Panggil Google Apps Script Webhook Galeri Publik jika tersedia
  try {
    const gasUrl = (typeof window !== 'undefined' && (window as any).__PUBLIC_GALLERY_GAS_URL) 
      || 'https://script.google.com/macros/s/AKfycbyyjBgEhMhbcHT3wEyAc1bQ-hmazdQBZGf-5B9FHsNzKVkMdsTG4Bgaap7ENN0e7TCY/exec';
    
    if (gasUrl) {
      const gasRes = await fetch(`${gasUrl}?action=getfolder&folderId=${encodeURIComponent(folderId)}`, {
        method: 'GET',
        cache: 'no-store'
      });
      if (gasRes.ok) {
        const gasData = await gasRes.json();
        if (gasData && Array.isArray(gasData.images) && gasData.images.length > 0) {
          saveToCache(gasData.images);
          return gasData.images;
        }
      }
    }
  } catch {}

  // TIER 3: CORS Proxy ke https://drive.google.com/embeddedfolderview
  try {
    const targetEmbed = `https://drive.google.com/embeddedfolderview?id=${folderId}`;
    const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(targetEmbed)}`;
    const proxyRes = await fetch(proxyUrl);
    if (proxyRes.ok) {
      const html = await proxyRes.text();
      const regexEntry = /entry-([a-zA-Z0-9_-]{20,})/g;
      let m: RegExpExecArray | null;
      while ((m = regexEntry.exec(html)) !== null) {
        const fid = m[1];
        if (!seenIds.has(fid)) {
          seenIds.add(fid);
          images.push(`https://lh3.googleusercontent.com/d/${fid}`);
        }
      }
      const regexFile = /\/file\/d\/([a-zA-Z0-9_-]{20,})/g;
      while ((m = regexFile.exec(html)) !== null) {
        const fid = m[1];
        if (!seenIds.has(fid)) {
          seenIds.add(fid);
          images.push(`https://lh3.googleusercontent.com/d/${fid}`);
        }
      }

      if (images.length > 0) {
        saveToCache(images);
        return images;
      }
    }
  } catch {}

  return [];
}



