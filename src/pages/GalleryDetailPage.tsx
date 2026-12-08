import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { 
  ArrowLeft, 
  Share2, 
  Download, 
  Images, 
  FolderOpen,
  ChevronLeft, 
  ChevronRight, 
  Maximize2, 
  X, 
  Check, 
  ExternalLink,
  ArrowRight,
  AlertCircle,
  Loader2
} from 'lucide-react';
import { GalleryItem } from '../types';
import { getGallerySlug } from '../lib/galleryHelper';
import { GalleryCard } from '../components/GalleryCard';
import { 
  isGoogleDriveFolderUrl, 
  isGoogleDriveFileUrl,
  isGoogleDriveUrl,
  formatGoogleDriveImageUrl,
  getGoogleDriveFolderViewUrl,
  getGoogleDriveEmbeddedFolderUrl,
  extractGalleryMetadata,
  fetchLiveGoogleDriveFolderPhotos,
  extractGoogleDriveId
} from '../lib/driveHelper';
import { syncPublicFolderToSheetInBackground } from '../services/publicGallerySheetService';
import { initialGallery } from '../data/initialData';

export const GalleryDetailPage: React.FC = () => {
  const { 
    selectedGallery, 
    setSelectedGallery, 
    gallery, 
    setActiveTab, 
    showToast,
    updateGalleryPhotosSilently
  } = useApp();

  const [activePhotoIndex, setActivePhotoIndex] = useState<number>(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [livePhotos, setLivePhotos] = useState<string[] | null>(null);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);

  // Scroll to top when gallery detail opens
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    setActivePhotoIndex(0);
  }, [selectedGallery?.id]);

  // Ekstrak metadata terkemas dari deskripsi jika ada
  const meta = useMemo(() => {
    return extractGalleryMetadata(selectedGallery?.description || '');
  }, [selectedGallery?.description]);

  const cleanDescription = meta.cleanDescription || selectedGallery?.description || '';

  // Deteksi tautan folder database Google Drive jika ada (link file foto tunggal tidak dipindai sebagai folder)
  const folderUrl = useMemo(() => {
    if (!selectedGallery) return '';
    const sourceUrl = selectedGallery.driveFolderUrl || meta.driveFolderUrl || '';
    if (sourceUrl) {
      return isGoogleDriveFileUrl(sourceUrl) ? '' : sourceUrl;
    }
    if (isGoogleDriveFolderUrl(selectedGallery.image) && !isGoogleDriveFileUrl(selectedGallery.image)) {
      return selectedGallery.image;
    }
    return '';
  }, [selectedGallery, meta]);

  // Daftar foto dasar dari database/snapshot awal
  const baseAlbumPhotos = useMemo(() => {
    if (!selectedGallery) return [];

    // Cari item yang sesuai di array gallery context jika ada data yang lebih segar
    const galleryMatch = gallery.find((g) => g.id === selectedGallery.id);
    const initialMatch = initialGallery.find((init) => init.id === selectedGallery.id);
    const filterValid = (arr: any) => (Array.isArray(arr) ? arr : [])
      .filter((img): img is string => typeof img === 'string' && img.trim().length > 0 && img !== '#' && !img.includes('unsplash.com') && !isGoogleDriveFolderUrl(img) && !img.includes('/drive/folders'));

    const rawImages = filterValid(selectedGallery.images);
    const matchImages = filterValid(galleryMatch?.images);
    const metaImages = filterValid(meta.images);
    const matchMeta = galleryMatch ? extractGalleryMetadata(galleryMatch.description || '') : null;
    const matchMetaImages = filterValid(matchMeta?.images);
    const initImages = filterValid(initialMatch?.images);

    // Kumpulkan seluruh kandidat daftar foto dan urutkan berdasarkan jumlah foto terbanyak
    const candidates = [rawImages, matchImages, metaImages, matchMetaImages, initImages];
    candidates.sort((a, b) => b.length - a.length);

    let list: string[] = candidates[0] && candidates[0].length > 0 ? [...candidates[0]] : [];

    if (list.length === 0 && selectedGallery.image && selectedGallery.image !== '#' && !selectedGallery.image.includes('unsplash.com')) {
      list = [selectedGallery.image];
    } else if (list.length === 0 && initialMatch?.image && !initialMatch.image.includes('unsplash.com')) {
      list = [initialMatch.image];
    }

    return list.map((img) => (isGoogleDriveUrl(img) ? formatGoogleDriveImageUrl(img) : img));
  }, [selectedGallery, meta, gallery]);

  // Seluruh daftar foto dokumentasi untuk Slide Show (memprioritaskan pemindaian live real-time dari Google Drive)
  const albumPhotos = useMemo(() => {
    if (livePhotos && livePhotos.length > 0) {
      return livePhotos.map((img) => (isGoogleDriveUrl(img) ? formatGoogleDriveImageUrl(img) : img));
    }
    return baseAlbumPhotos;
  }, [livePhotos, baseAlbumPhotos]);

  // Otomatis memindai dan mendeteksi penambahan atau penghapusan foto secara live di folder Google Drive
  useEffect(() => {
    if (!folderUrl) {
      setLivePhotos(null);
      return;
    }

    let isMounted = true;

    fetchLiveGoogleDriveFolderPhotos(folderUrl)
      .then((scannedPhotos) => {
        if (!isMounted) return;
        if (scannedPhotos && scannedPhotos.length > 0) {
          setLivePhotos(scannedPhotos);

          // Jika jumlah foto bertambah atau berkurang dibandingkan snapshot awal, perbarui AppContext & Spreadsheet
          if (scannedPhotos.length !== baseAlbumPhotos.length || JSON.stringify(scannedPhotos) !== JSON.stringify(baseAlbumPhotos)) {
            if (selectedGallery?.id) {
              updateGalleryPhotosSilently?.(selectedGallery.id, scannedPhotos);
            }
            // Kirim sinyal sinkronisasi di background ke Spreadsheet agar tersimpan permanen
            syncPublicFolderToSheetInBackground(folderUrl, scannedPhotos).catch(() => {});
          }
        }
      })
      .catch((err) => {
        console.warn('Gagal memindai live folder foto Google Drive:', err);
      });

    return () => {
      isMounted = false;
    };
  }, [folderUrl, selectedGallery?.id, baseAlbumPhotos.length]);

  const totalPhotos = albumPhotos.length;
  const currentPhoto = albumPhotos[activePhotoIndex] || albumPhotos[0] || '';

  // URL Kanonikal resmi untuk sharing album foto ke WhatsApp / Sosial Media
  const canonicalShareUrl = useMemo(() => {
    if (!selectedGallery) return 'https://korwilcampurwodadi.web.id/galeri';
    const slug = getGallerySlug(selectedGallery);
    return `https://korwilcampurwodadi.web.id/galeri/${encodeURIComponent(slug)}`;
  }, [selectedGallery]);

  // Varian gambar sampul terkompresi otomatis (< 150KB) untuk pratinjau WhatsApp
  const compressedCoverUrl = useMemo(() => {
    const raw = albumPhotos[0] || selectedGallery?.image || '';
    if (!raw || raw === '#' || raw.includes('/drive/folders')) {
      return 'https://korwilcampurwodadi.web.id/logo.png';
    }
    if (isGoogleDriveUrl(raw)) {
      // Gunakan Google CDN =s640 (~90-130KB, di bawah batas maksimal 300KB WhatsApp)
      return formatGoogleDriveImageUrl(raw, 640);
    }
    if (raw.startsWith('http')) {
      return raw;
    }
    if (raw.startsWith('/')) {
      return `https://korwilcampurwodadi.web.id${raw}`;
    }
    return raw;
  }, [albumPhotos, selectedGallery]);

  // Sinkronisasi tag Open Graph & judul dinamis ke <head> dokumen
  useEffect(() => {
    if (!selectedGallery) return;
    const prevTitle = document.title;
    document.title = `${selectedGallery.title} - Galeri Foto Korwilcam Purwodadi`;

    const updateMeta = (prop: string, val: string) => {
      let el = document.querySelector(`meta[property="${prop}"]`) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute('property', prop);
        document.head.appendChild(el);
      }
      el.setAttribute('content', val);
    };

    const updateNameMeta = (name: string, val: string) => {
      let el = document.querySelector(`meta[name="${name}"]`) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute('name', name);
        document.head.appendChild(el);
      }
      el.setAttribute('content', val);
    };

    updateMeta('og:title', `${selectedGallery.title} - Dokumentasi Foto Kegiatan`);
    updateMeta('og:description', cleanDescription || `Dokumentasi foto kegiatan ${selectedGallery.title} di lingkungan Korwilcam Purwodadi.`);
    updateMeta('og:url', canonicalShareUrl);
    updateMeta('og:image', compressedCoverUrl);
    updateMeta('og:image:secure_url', compressedCoverUrl);
    updateMeta('og:image:type', 'image/jpeg');
    updateMeta('og:image:width', '640');
    updateMeta('og:image:height', '420');
    updateMeta('og:type', 'article');
    updateMeta('og:site_name', 'Portal Resmi Korwilcam Purwodadi');

    updateNameMeta('twitter:card', 'summary_large_image');
    updateNameMeta('twitter:title', `${selectedGallery.title} - Dokumentasi Foto Kegiatan`);
    updateNameMeta('twitter:description', cleanDescription || `Dokumentasi foto kegiatan ${selectedGallery.title} di lingkungan Korwilcam Purwodadi.`);
    updateNameMeta('twitter:image', compressedCoverUrl);

    // Preload gambar ke cache memori browser
    if (compressedCoverUrl && compressedCoverUrl.startsWith('http')) {
      const img = new Image();
      img.src = compressedCoverUrl;
    }

    return () => {
      document.title = prevTitle;
    };
  }, [selectedGallery, canonicalShareUrl, compressedCoverUrl, cleanDescription]);

  // Keyboard navigation for lightbox
  useEffect(() => {
    if (!isLightboxOpen || albumPhotos.length === 0) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        setActivePhotoIndex((prev) => (prev > 0 ? prev - 1 : albumPhotos.length - 1));
      } else if (e.key === 'ArrowRight') {
        setActivePhotoIndex((prev) => (prev < albumPhotos.length - 1 ? prev + 1 : 0));
      } else if (e.key === 'Escape') {
        setIsLightboxOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isLightboxOpen, albumPhotos]);

  if (!selectedGallery) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold text-slate-800">Album Galeri Tidak Ditemukan</h2>
        <p className="text-slate-600 text-sm max-w-md mx-auto">
          Album dokumentasi kegiatan yang Anda cari mungkin telah dipindahkan atau tautan yang dimasukkan keliru.
        </p>
        <button
          onClick={() => {
            setSelectedGallery(null);
            setActiveTab('gallery', '/galeri');
          }}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white font-bold text-sm shadow-md hover:bg-blue-700 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Galeri Kegiatan</span>
        </button>
      </div>
    );
  }

  const handleCopyLink = () => {
    navigator.clipboard.writeText(canonicalShareUrl);
    setCopied(true);
    showToast('Tautan album galeri berhasil disalin!', 'success');
    setTimeout(() => setCopied(false), 2500);
  };

  const handleShareWhatsApp = () => {
    const authorText = selectedGallery.authorName 
      ? `Diunggah oleh: ${selectedGallery.authorName}${selectedGallery.authorRole ? ` (${selectedGallery.authorRole})` : ''}\n` 
      : '';
    const albumSourceText = `Jumlah Foto: ${totalPhotos} Foto Dokumentasi\n`;

    // Pastikan gambar sampul terkompresi diprefetch sebelum WhatsApp crawler mengambilnya
    if (compressedCoverUrl && compressedCoverUrl.startsWith('http')) {
      const imgPreload = new Image();
      imgPreload.src = compressedCoverUrl;
    }

    const text = encodeURIComponent(
      `*DOKUMENTASI KEGIATAN KORWILCAM PURWODADI*\n\n` +
      `*${selectedGallery.title}*\n` +
      `Kategori: ${selectedGallery.category} | Tanggal: ${selectedGallery.date}\n` +
      albumSourceText +
      authorText +
      `\nKeterangan:\n${cleanDescription || 'Dokumentasi kegiatan pendidikan se-Kecamatan Purwodadi.'}\n\n` +
      `Lihat seluruh slide show foto lengkapnya pada tautan resmi berikut:\n${canonicalShareUrl}`
    );
    window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
  };

  const handleDownloadPhoto = async (photoUrl: string, index: number) => {
    if (!photoUrl || isDownloading) return;

    const cleanTitle = (selectedGallery.title || 'foto-galeri')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '-')
      .replace(/--+/g, '-')
      .replace(/^-+|-+$/g, '');
    const filename = `${cleanTitle}-foto-${index + 1}.jpg`;

    setIsDownloading(true);
    showToast(`Memulai pengunduhan foto ${index + 1}...`, 'info');

    // TIER 1: Fetch langsung sebagai Blob (CORS Google lh3 mendukung Access-Control-Allow-Origin: *)
    // Menggunakan blob: URL menjamin browser mengeksekusi download otomatis tanpa pernah membuka tab baru
    try {
      const res = await fetch(photoUrl, {
        method: 'GET',
        mode: 'cors',
        cache: 'no-cache'
      });

      if (res.ok) {
        const blob = await res.blob();
        const blobUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.style.display = 'none';
        link.href = blobUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
        showToast(`Foto ${index + 1} berhasil diunduh!`, 'success');
        setIsDownloading(false);
        return;
      }
    } catch (blobErr) {
      console.warn('Gagal unduh langsung via blob, mencoba endpoint proxy:', blobErr);
    }

    // TIER 2: Gunakan endpoint Same-Origin Proxy (/api/download-document)
    const driveId = extractGoogleDriveId(photoUrl);
    if (driveId) {
      try {
        const proxyUrl = `/api/download-document?id=${encodeURIComponent(driveId)}&filename=${encodeURIComponent(filename)}`;
        const res = await fetch(proxyUrl);
        if (res.ok) {
          const blob = await res.blob();
          const blobUrl = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.style.display = 'none';
          link.href = blobUrl;
          link.download = filename;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
          showToast(`Foto ${index + 1} berhasil diunduh!`, 'success');
          setIsDownloading(false);
          return;
        }
      } catch (proxyErr) {
        console.warn('Gagal unduh via proxy internal:', proxyErr);
      }
    }

    // TIER 3: Fallback hidden iframe Google Drive direct attachment download
    if (driveId) {
      try {
        const iframe = document.createElement('iframe');
        iframe.style.display = 'none';
        iframe.src = `https://drive.usercontent.google.com/download?id=${encodeURIComponent(driveId)}&export=download`;
        document.body.appendChild(iframe);
        setTimeout(() => {
          try { document.body.removeChild(iframe); } catch {}
        }, 6000);
        showToast(`Mengunduh foto ${index + 1}...`, 'success');
        setIsDownloading(false);
        return;
      } catch (iframeErr) {
        console.warn('Gagal unduh via hidden iframe:', iframeErr);
      }
    }

    // TIER 4: Fallback terakhir canvas toBlob jika foto sudah ter-render di browser
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          canvas.toBlob((b) => {
            if (b) {
              const bUrl = URL.createObjectURL(b);
              const a = document.createElement('a');
              a.style.display = 'none';
              a.href = bUrl;
              a.download = filename;
              document.body.appendChild(a);
              a.click();
              document.body.removeChild(a);
              setTimeout(() => URL.revokeObjectURL(bUrl), 1500);
              showToast(`Foto ${index + 1} berhasil diunduh!`, 'success');
            }
          }, 'image/jpeg', 0.95);
        }
      };
      img.src = photoUrl;
    } catch {}

    setIsDownloading(false);
  };

  // Other albums for recommendations (diacak secara dinamis)
  const otherAlbums = useMemo(() => {
    if (!selectedGallery || !gallery) return [];
    const others = gallery.filter((item) => item.id !== selectedGallery.id);
    const shuffled = [...others];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled.slice(0, 3);
  }, [gallery, selectedGallery?.id]);

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      {/* Top Header & Breadcrumb Bar */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-2xs backdrop-blur-md bg-white/95">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
          <button
            onClick={() => {
              const savedPhotoQ = typeof window !== 'undefined' ? sessionStorage.getItem('korwilcam_photo_search_query') : '';
              const targetPath = savedPhotoQ && savedPhotoQ.trim()
                ? `/galeri?pq=${encodeURIComponent(savedPhotoQ.trim())}`
                : '/galeri';

              if (
                typeof window !== 'undefined' &&
                window.history.length > 1 &&
                (window.history.state?.fromGalleryPhoto || sessionStorage.getItem('korwilcam_from_gallery_photo') === 'true')
              ) {
                sessionStorage.removeItem('korwilcam_from_gallery_photo');
                window.history.back();
              } else {
                setSelectedGallery(null);
                setActiveTab('gallery', targetPath);
              }
            }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all group"
          >
            <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-1 transition-transform text-blue-600" />
            <span>Kembali ke Semua Album</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyLink}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors border ${
                copied 
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-300' 
                  : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
              }`}
              title="Salin Tautan Album"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5 text-blue-600" />}
              <span className="hidden sm:inline">{copied ? 'Tersalin!' : 'Salin Tautan'}</span>
            </button>

            <button
              onClick={handleShareWhatsApp}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors shadow-2xs"
              title="Bagikan ke WhatsApp"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Bagikan WA</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        
        {/* Album Header Title & Content */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-4">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight">
            {selectedGallery.title}
          </h1>

          {cleanDescription && (
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-4xl pt-1">
              {cleanDescription}
            </p>
          )}
        </div>

        {/* SECTION 1: SLIDE SHOW FOTO DOKUMENTASI KEGIATAN UTAMA */}
        {totalPhotos > 0 && (
          <div className="bg-white/75 backdrop-blur-xl rounded-3xl overflow-hidden shadow-[0_24px_70px_rgba(15,23,42,0.10)] border border-white/90 ring-1 ring-slate-200/60 flex flex-col">
            {/* Top Bar for Album Context */}
            <div className="px-4 py-3 bg-white/70 backdrop-blur-md text-slate-700 border-b border-slate-200/70 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <Images className="w-3.5 h-3.5 text-blue-600" />
                <span className="font-bold text-slate-800">Dokumentasi Foto Kegiatan</span>
                <span className="text-slate-500 hidden sm:inline">• Seluruh foto dimuat langsung dengan resolusi tinggi</span>
              </div>
            </div>

            {/* Main Photo Viewing Area */}
            <div className="relative w-full h-[360px] sm:h-[480px] lg:h-[580px] bg-gradient-to-br from-slate-50 via-white to-blue-50/70 flex items-center justify-center group overflow-hidden select-none">
              <img
                src={currentPhoto}
                alt={`${selectedGallery.title} - Foto ${activePhotoIndex + 1}`}
                className="w-full h-full object-contain transition-all duration-300"
              />

              {/* Photo Counter Pill */}
              <div className="absolute top-4 left-4 z-10 px-3.5 py-1.5 rounded-full bg-white/85 backdrop-blur-md text-slate-700 text-xs font-bold flex items-center gap-2 border border-white shadow-[0_8px_24px_rgba(15,23,42,0.08)]">
                <Images className="w-3.5 h-3.5 text-blue-600" />
                <span>Foto {activePhotoIndex + 1} dari {totalPhotos}</span>
              </div>

              {/* Action Top Right: Fullscreen Lightbox & Download */}
              <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
                <button
                  onClick={() => setIsLightboxOpen(true)}
                  className="p-2 sm:px-3 sm:py-1.5 rounded-full bg-white/85 hover:bg-white backdrop-blur-md text-slate-700 text-xs font-bold flex items-center gap-1.5 border border-white shadow-[0_8px_24px_rgba(15,23,42,0.08)] transition-all hover:scale-105"
                  title="Perbesar Layar Penuh (Fullscreen)"
                >
                  <Maximize2 className="w-4 h-4 text-blue-600" />
                  <span className="hidden sm:inline">Layar Penuh</span>
                </button>

                <button
                  onClick={() => handleDownloadPhoto(currentPhoto, activePhotoIndex)}
                  disabled={isDownloading}
                  className="p-2 sm:px-3 sm:py-1.5 rounded-full bg-white/85 hover:bg-white backdrop-blur-md text-slate-700 text-xs font-bold flex items-center gap-1.5 border border-white shadow-[0_8px_24px_rgba(15,23,42,0.08)] transition-all hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Unduh foto yang sedang ditampilkan"
                >
                  {isDownloading ? (
                    <>
                      <Loader2 className="w-4 h-4 text-emerald-600 animate-spin" />
                      <span className="hidden sm:inline">Mengunduh...</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4 text-emerald-600" />
                      <span className="hidden sm:inline">Unduh Foto</span>
                    </>
                  )}
                </button>
              </div>

              {/* Previous Arrow Button */}
              {totalPhotos > 1 && (
                <button
                  onClick={() => setActivePhotoIndex((prev) => (prev > 0 ? prev - 1 : totalPhotos - 1))}
                  className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/85 hover:bg-white text-slate-700 flex items-center justify-center backdrop-blur-md border border-white shadow-lg shadow-slate-900/10 transition-all hover:scale-110"
                  title="Foto Sebelumnya"
                >
                  <ChevronLeft className="w-7 h-7" />
                </button>
              )}

              {/* Next Arrow Button */}
              {totalPhotos > 1 && (
                <button
                  onClick={() => setActivePhotoIndex((prev) => (prev < totalPhotos - 1 ? prev + 1 : 0))}
                  className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/85 hover:bg-white text-slate-700 flex items-center justify-center backdrop-blur-md border border-white shadow-lg shadow-slate-900/10 transition-all hover:scale-110"
                  title="Foto Selanjutnya"
                >
                  <ChevronRight className="w-7 h-7" />
                </button>
              )}
            </div>

            {/* Bottom Thumbnails Strip (Jika foto > 1) */}
            {totalPhotos > 1 && (
              <div className="p-4 sm:p-5 bg-white/70 backdrop-blur-md border-t border-slate-200/70">
                <div className="flex items-center justify-between pb-2 text-xs text-slate-500">
                  <span className="font-semibold text-slate-700">Pilih Foto untuk Ditampilkan:</span>
                  <span>{activePhotoIndex + 1} / {totalPhotos}</span>
                </div>
                <div className="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-slate-300">
                  {albumPhotos.map((photo, idx) => (
                    <button
                      key={idx}
                      onClick={() => setActivePhotoIndex(idx)}
                      className={`relative w-20 h-14 sm:w-28 sm:h-20 rounded-2xl overflow-hidden shrink-0 transition-all duration-200 ${
                        activePhotoIndex === idx
                          ? 'ring-3 ring-blue-500 scale-105 shadow-lg shadow-blue-500/20 opacity-100'
                          : 'opacity-55 hover:opacity-90 hover:scale-102'
                      }`}
                    >
                      <img src={photo} alt={`Thumbnail ${idx + 1}`} className="w-full h-full object-cover" />
                      <span className="absolute bottom-1 right-1.5 px-1.5 py-0.5 rounded text-[9px] font-bold bg-white/90 text-slate-700 border border-slate-200/80 font-mono shadow-sm">
                        #{idx + 1}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* JIKA FOTO BELUM TERSEDIA / SEDANG DIPROSES */}
        {totalPhotos === 0 && (
          <div className="bg-white/80 backdrop-blur-xl rounded-3xl p-12 sm:p-16 text-center border border-white/90 ring-1 ring-slate-200/60 text-slate-800 space-y-4 shadow-[0_24px_70px_rgba(15,23,42,0.10)]">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
              <Images className="w-8 h-8" />
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-slate-900">
              Dokumentasi Foto Sedang Disinkronkan
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
              Foto dokumentasi kegiatan dari album ini sedang dalam antrean pemindaian cloud. Anda juga dapat membuka langsung foldernya di Google Drive.
            </p>
            {folderUrl && (
              <div className="pt-2">
                <a
                  href={getGoogleDriveFolderViewUrl(folderUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-md"
                >
                  <FolderOpen className="w-4 h-4 text-blue-100" />
                  <span>Buka di Google Drive</span>
                  <ExternalLink className="w-3.5 h-3.5 text-blue-100" />
                </a>
              </div>
            )}
          </div>
        )}

        {/* SECTION 2: REKOMENDASI ALBUM KEGIATAN LAINNYA */}
        {otherAlbums.length > 0 && (
          <div className="space-y-4 pt-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FolderOpen className="w-5 h-5 text-amber-500" />
                <h3 className="text-lg font-bold text-slate-900">
                  Album Kegiatan Lainnya
                </h3>
              </div>
              <button
                onClick={() => {
                  setSelectedGallery(null);
                  setActiveTab('gallery', '/galeri');
                }}
                className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1"
              >
                <span>Lihat Semua Galeri</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {otherAlbums.map((item) => (
                <GalleryCard
                  key={item.id}
                  item={item}
                  onClick={(album) => {
                    setSelectedGallery(album);
                  }}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* LIGHTBOX VIEWER MODAL (LAYAR PENUH) */}
      {isLightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-white/90 backdrop-blur-2xl flex flex-col justify-between animate-in fade-in duration-200"
          onClick={() => setIsLightboxOpen(false)}
        >
          {/* Lightbox Top Bar */}
          <div 
            className="px-6 py-4 flex items-center justify-between gap-4 border-b border-slate-200/70 bg-white/80 backdrop-blur-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-slate-800 min-w-0">
              <span className="text-xs text-blue-600 font-mono block">
                Foto {activePhotoIndex + 1} dari {totalPhotos}
              </span>
              <h4 className="text-sm font-bold truncate max-w-xl text-slate-800">
                {selectedGallery.title}
              </h4>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                onClick={() => handleDownloadPhoto(currentPhoto, activePhotoIndex)}
                disabled={isDownloading}
                className="px-3.5 py-1.5 rounded-full bg-white/90 hover:bg-white text-slate-700 border border-slate-200/80 shadow-sm text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                title="Unduh foto ini"
              >
                {isDownloading ? (
                  <>
                    <Loader2 className="w-4 h-4 text-emerald-600 animate-spin" />
                    <span className="hidden sm:inline">Mengunduh...</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4 text-emerald-600" />
                    <span className="hidden sm:inline">Unduh</span>
                  </>
                )}
              </button>

              <button
                onClick={() => setIsLightboxOpen(false)}
                className="w-9 h-9 rounded-full bg-white/90 hover:bg-white text-slate-600 border border-slate-200/80 shadow-sm flex items-center justify-center transition-colors"
                title="Tutup Layar Penuh (Esc)"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Lightbox Main Image Stage */}
          <div 
            className="relative flex-1 flex items-center justify-center p-4 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={currentPhoto}
              alt={`${selectedGallery.title} - Fullscreen ${activePhotoIndex + 1}`}
              className="max-w-full max-h-[80vh] object-contain rounded-xl select-none shadow-2xl shadow-slate-900/20 ring-1 ring-white/80 transition-transform duration-300"
            />

            {/* Prev Arrow */}
            {totalPhotos > 1 && (
              <button
                onClick={() => setActivePhotoIndex((prev) => (prev > 0 ? prev - 1 : totalPhotos - 1))}
                className="absolute left-6 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/90 hover:bg-white text-slate-700 flex items-center justify-center backdrop-blur-md border border-white shadow-lg shadow-slate-900/10 transition-transform hover:scale-110"
                title="Foto Sebelumnya"
              >
                <ChevronLeft className="w-7 h-7" />
              </button>
            )}

            {/* Next Arrow */}
            {totalPhotos > 1 && (
              <button
                onClick={() => setActivePhotoIndex((prev) => (prev < totalPhotos - 1 ? prev + 1 : 0))}
                className="absolute right-6 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/90 hover:bg-white text-slate-700 flex items-center justify-center backdrop-blur-md border border-white shadow-lg shadow-slate-900/10 transition-transform hover:scale-110"
                title="Foto Selanjutnya"
              >
                <ChevronRight className="w-7 h-7" />
              </button>
            )}
          </div>

          {/* Lightbox Bottom Strip (Thumbnails) */}
          {totalPhotos > 1 && (
            <div 
              className="px-6 py-3 border-t border-slate-200/70 bg-white/80 backdrop-blur-md overflow-x-auto flex items-center justify-center gap-2"
              onClick={(e) => e.stopPropagation()}
            >
              {albumPhotos.map((photo, idx) => (
                <button
                  key={idx}
                  onClick={() => setActivePhotoIndex(idx)}
                  className={`relative w-16 h-11 rounded-lg overflow-hidden shrink-0 transition-all ${
                    activePhotoIndex === idx 
                      ? 'ring-2 ring-blue-500 scale-105 opacity-100' 
                      : 'opacity-45 hover:opacity-80'
                  }`}
                >
                  <img src={photo} alt={`Thumb ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
