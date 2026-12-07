import { getGoogleDriveCandidates, isGoogleDriveUrl } from './driveHelper';

export interface SchoolShareInfo {
  name: string;
  npsn?: string;
  level?: string;
  status?: string;
  akreditasi?: string;
  headmaster?: string;
  address?: string;
  desa?: string;
  studentsCount?: number;
  teachersCount?: number;
  email?: string;
}

type ToastFn = (message: string, type?: 'info' | 'success' | 'error') => void;

/** Membangun tautan publik profil sekolah (deep link berbasis NPSN). */
export function buildSchoolShareUrl(npsnOrId: string): string {
  const key = (npsnOrId || '').trim();
  if (typeof window === 'undefined') return `/sekolah?npsn=${encodeURIComponent(key)}&src=wa`;
  return `${window.location.origin}/sekolah?npsn=${encodeURIComponent(key)}&src=wa`;
}

/** Ringkasan data sekolah untuk deskripsi WhatsApp. */
export function buildSchoolShareCaption(school: SchoolShareInfo, shareUrl: string): string {
  const level = school.level === 'PAUD' ? 'KB' : school.level || '-';
  const lines: string[] = [
    '*PROFIL SATUAN PENDIDIKAN*',
    '*Korwilcam Bidang Pendidikan Kecamatan Purwodadi*',
    '',
    `🏫 *${school.name || 'Sekolah'}*`,
    `🎓 *Jenjang:* ${level}  |  🏛️ *Status:* ${school.status || '-'}`,
    `🆔 *NPSN:* ${school.npsn || '-'}  |  ⭐ *Akreditasi:* ${school.akreditasi || '-'}`,
  ];

  if (school.headmaster && school.headmaster !== '-') {
    lines.push(`👨‍🏫 *Kepala Sekolah:* ${school.headmaster}`);
  }
  if (typeof school.studentsCount === 'number') {
    lines.push(
      `👥 *Peserta Didik:* ${school.studentsCount} siswa  |  🧑‍🏫 *Tenaga Guru:* ${school.teachersCount ?? 0} guru`
    );
  }

  const alamatParts = [school.address, school.desa ? `Desa/Kel. ${school.desa}` : '']
    .filter(Boolean)
    .join(', ');
  if (alamatParts) {
    let alamat = alamatParts;
    if (!/purwodadi|kecamatan/i.test(alamat)) alamat += ', Kecamatan Purwodadi';
    if (!/grobogan/i.test(alamat)) alamat += ', Kabupaten Grobogan';
    lines.push(`📍 *Alamat:* ${alamat}`);
  }

  lines.push('', '🔗 *Lihat profil lengkap sekolah:*', shareUrl);
  return lines.join('\n');
}

/** Mengambil gambar sampul (foto utama yang tampil di detail sekolah) sebagai Blob. */
async function fetchCoverBlob(coverImageUrl: string, rawImageUrl?: string): Promise<Blob | null> {
  const candidates: string[] = [];
  if (coverImageUrl) candidates.push(coverImageUrl);
  if (rawImageUrl && isGoogleDriveUrl(rawImageUrl)) {
    candidates.push(...getGoogleDriveCandidates(rawImageUrl, 1600));
  }

  for (const url of Array.from(new Set(candidates.filter(Boolean)))) {
    try {
      const res = await fetch(url, { mode: 'cors', credentials: 'omit', cache: 'force-cache' });
      if (!res.ok) continue;
      const blob = await res.blob();
      if (blob.size > 0 && (blob.type.startsWith('image/') || blob.type === 'application/octet-stream')) {
        return blob;
      }
    } catch {
      // Coba kandidat URL berikutnya.
    }
  }
  return null;
}

/** Mengonversi gambar sampul menjadi JPEG (diperkecil agar ringan saat dibagikan). */
async function convertToShareJpeg(blob: Blob, maxWidth = 1600, quality = 0.9): Promise<Blob> {
  if (typeof document === 'undefined') return blob;
  const objectUrl = URL.createObjectURL(blob);

  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.decoding = 'async';
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Gagal memuat gambar sampul'));
      el.src = objectUrl;
    });

    const naturalWidth = image.naturalWidth || maxWidth;
    const naturalHeight = image.naturalHeight || maxWidth;
    const scale = Math.min(1, maxWidth / naturalWidth);
    const width = Math.max(1, Math.round(naturalWidth * scale));
    const height = Math.max(1, Math.round(naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return blob;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(image, 0, 0, width, height);

    const jpeg = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', quality)
    );
    return jpeg && jpeg.size > 0 ? jpeg : blob;
  } catch {
    return blob;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function isMobileShareSupported(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPad|iPod|Mobile|Windows Phone/i.test(navigator.userAgent);
}

/**
 * Membagikan profil sekolah ke WhatsApp.
 * 1. Di HP (Android/iOS), foto utama detail sekolah dikonversi menjadi JPEG lalu
 *    dibagikan bersama deskripsi melalui lembar berbagi WhatsApp (tanpa unduh file).
 * 2. Di desktop, WhatsApp langsung dibuka dengan deskripsi profil sekolah.
 *    Tidak ada proses pengunduhan berkas apa pun.
 */
export async function shareSchoolToWhatsApp(
  school: SchoolShareInfo,
  coverImageUrl: string,
  shareUrl: string,
  showToast?: ToastFn
): Promise<void> {
  const caption = buildSchoolShareCaption(school, shareUrl);
  const safeName = (school.name || 'Sekolah').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  const filename = `Profil-${safeName || 'Sekolah'}-${(school.npsn || '').trim() || 'Korwilcam'}.jpg`;

  if (isMobileShareSupported()) {
    showToast?.('Menyiapkan gambar sampul sekolah...', 'info');

    const coverBlob = await fetchCoverBlob(coverImageUrl, coverImageUrl);
    let file: File | null = null;
    if (coverBlob) {
      try {
        const jpeg = await convertToShareJpeg(coverBlob);
        file = new File([jpeg], filename, { type: 'image/jpeg' });
      } catch {
        file = null;
      }
    }

    if (file) {
      let canShareFile = false;
      try {
        canShareFile = Boolean(navigator.canShare && navigator.canShare({ files: [file] }));
      } catch {
        canShareFile = false;
      }

      if (canShareFile) {
        try {
          await navigator.share({ files: [file], title: school.name, text: caption });
          showToast?.('Profil sekolah beserta gambar sampul berhasil dibagikan!', 'success');
          return;
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          console.warn('Web Share gagal, membuka WhatsApp langsung:', err);
        }
      }
    }
  }

  // Desktop / perangkat tanpa Web Share: langsung buka WhatsApp, tanpa unduh berkas.
  window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(caption)}`, '_blank');
  showToast?.('WhatsApp dibuka dengan info profil sekolah.', 'success');
}
