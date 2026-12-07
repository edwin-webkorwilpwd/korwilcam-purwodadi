import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  MapPin,
  User,
  Mail,
  Users,
  GraduationCap,
  Star,
  Building2,
  ExternalLink,
  ZoomIn,
  X,
  Hash,
  Images
} from 'lucide-react';
import { getGoogleMapsUrl } from '../lib/coordinates';
import {
  getGoogleDriveCandidates,
  isGoogleDriveUrl,
  isGoogleDriveFolderUrl,
  fetchLiveGoogleDriveFolderPhotos,
  formatGoogleDriveImageUrl
} from '../lib/driveHelper';
import { CurvedHeaderArch } from '../components/CurvedHeaderArch';
import { PageLoader } from '../components/PageLoader';
import { WhatsAppIcon } from '../components/SocialIcons';
import { buildSchoolShareUrl, shareSchoolToWhatsApp } from '../lib/schoolShare';

export const SchoolDetailPage: React.FC = () => {
  const { selectedSchool, setSelectedSchool, setActiveTab, showToast } = useApp();
  const [candidateIndex, setCandidateIndex] = useState(0);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [folderPhotos, setFolderPhotos] = useState<string[]>([]);
  const [isLoadingFolder, setIsLoadingFolder] = useState(false);
  const [isImageZoomed, setIsImageZoomed] = useState(false);
  const [isSharing, setIsSharing] = useState(false);

  const rawImage = selectedSchool?.image?.trim() || '';
  const isFolder = useMemo(() => isGoogleDriveFolderUrl(rawImage), [rawImage]);

  useEffect(() => {
    let active = true;
    setFolderPhotos([]);
    setActivePhotoIndex(0);
    setCandidateIndex(0);
    setIsImageZoomed(false);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });

    if (isFolder && rawImage) {
      setIsLoadingFolder(true);
      fetchLiveGoogleDriveFolderPhotos(rawImage)
        .then((photos) => {
          if (!active) return;
          setFolderPhotos(Array.isArray(photos) ? photos : []);
        })
        .catch(() => {
          if (!active) return;
          setFolderPhotos([]);
        })
        .finally(() => {
          if (active) setIsLoadingFolder(false);
        });
    } else {
      setIsLoadingFolder(false);
    }

    return () => {
      active = false;
    };
  }, [rawImage, isFolder, selectedSchool]);

  const photoUrls = useMemo(() => {
    if (isFolder) {
      return folderPhotos.filter((u) => Boolean(u && u.trim()));
    }
    if (!rawImage || rawImage.includes('photo-1580582932707')) return [];
    return [rawImage];
  }, [isFolder, folderPhotos, rawImage]);

  const activeRawPhoto = photoUrls[activePhotoIndex] || '';

  const candidates = useMemo(() => {
    if (!activeRawPhoto) return [];
    if (isGoogleDriveUrl(activeRawPhoto)) {
      return getGoogleDriveCandidates(activeRawPhoto, 1200);
    }
    return [activeRawPhoto];
  }, [activeRawPhoto]);

  useEffect(() => {
    setCandidateIndex(0);
  }, [activePhotoIndex, activeRawPhoto]);

  const handlePrevPhoto = useCallback(
    (e?: React.MouseEvent) => {
      e?.stopPropagation();
      if (photoUrls.length <= 1) return;
      setActivePhotoIndex((prev) => (prev - 1 + photoUrls.length) % photoUrls.length);
    },
    [photoUrls.length]
  );

  const handleNextPhoto = useCallback(
    (e?: React.MouseEvent) => {
      e?.stopPropagation();
      if (photoUrls.length <= 1) return;
      setActivePhotoIndex((prev) => (prev + 1) % photoUrls.length);
    },
    [photoUrls.length]
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isImageZoomed) return;
      if (e.key === 'Escape') {
        setIsImageZoomed(false);
      } else if (e.key === 'ArrowLeft' && photoUrls.length > 1) {
        setActivePhotoIndex((prev) => (prev - 1 + photoUrls.length) % photoUrls.length);
      } else if (e.key === 'ArrowRight' && photoUrls.length > 1) {
        setActivePhotoIndex((prev) => (prev + 1) % photoUrls.length);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isImageZoomed, photoUrls.length]);

  if (!selectedSchool) return null;

  const currentSrc = candidates[candidateIndex];
  const hasImage = Boolean(currentSrc && candidateIndex < candidates.length);

  const handleImageError = () => {
    if (candidateIndex + 1 < candidates.length) {
      setCandidateIndex((prev) => prev + 1);
    } else {
      setCandidateIndex(candidates.length);
    }
  };

  const handleBackToSchools = () => {
    setSelectedSchool(null);
  };

  const handleShareWhatsApp = async () => {
    if (isSharing) return;
    setIsSharing(true);
    try {
      const shareKey = (selectedSchool.npsn || selectedSchool.id || '').trim();
      const shareUrl = buildSchoolShareUrl(shareKey);
      const coverImage = currentSrc || rawImage;
      await shareSchoolToWhatsApp(selectedSchool, coverImage, shareUrl, showToast);
    } catch (err) {
      console.warn('Gagal membagikan profil sekolah ke WhatsApp:', err);
      showToast('Gagal membagikan profil sekolah. Silakan coba lagi.', 'error');
    } finally {
      setIsSharing(false);
    }
  };

  const displayLevel = selectedSchool.level === 'PAUD' ? 'KB' : selectedSchool.level;
  const cleanEmail = selectedSchool.email?.trim() || '';
  const hasValidEmail = Boolean(cleanEmail && cleanEmail !== '-' && cleanEmail.includes('@'));
  const cleanDesa = selectedSchool.desa?.trim() || '';

  return (
    <div className="space-y-8 pb-20 bg-slate-50 min-h-screen">
      {/* Top Banner Header */}
      <section className="relative bg-gradient-to-br from-[#1b56ce] via-[#2467ea] to-[#109de8] text-white pt-6 pb-14 sm:pt-7 sm:pb-16 px-4 sm:px-8 lg:px-12 xl:px-16 shadow-md overflow-hidden">
        <div className="absolute top-0 right-0 -mr-24 -mt-24 w-96 h-96 rounded-full bg-white/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -ml-24 -mb-24 w-96 h-96 rounded-full bg-sky-400/20 blur-3xl pointer-events-none" />

        <div className="max-w-6xl mx-auto space-y-4 relative z-10">
          {/* Back Button & Breadcrumbs */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/15">
            <button
              type="button"
              onClick={handleBackToSchools}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold backdrop-blur-sm transition-all active:scale-95 cursor-pointer border border-white/20 shadow-sm"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Kembali ke Daftar Sekolah</span>
            </button>

            <nav className="flex items-center gap-2 text-xs text-blue-100/90">
              <button
                type="button"
                onClick={() => {
                  setSelectedSchool(null);
                  setActiveTab('home', '/beranda');
                }}
                className="hover:text-white cursor-pointer transition-colors"
              >
                Beranda
              </button>
              <ChevronRight className="w-3 h-3 text-blue-200" />
              <button
                type="button"
                onClick={handleBackToSchools}
                className="hover:text-white cursor-pointer transition-colors"
              >
                Sekolah
              </button>
              <ChevronRight className="w-3 h-3 text-blue-200" />
              <span className="text-white font-bold truncate max-w-[180px] sm:max-w-xs">
                {selectedSchool.name}
              </span>
            </nav>
          </div>

          {/* Badges & School Name */}
          <div className="space-y-2.5 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-lg text-xs font-extrabold bg-blue-800/60 border border-white/20 text-white shadow-xs">
                Jenjang {displayLevel}
              </span>
              <span className="px-3 py-1 rounded-lg text-xs font-bold bg-white text-slate-800 shadow-xs">
                {selectedSchool.status}
              </span>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold bg-amber-400 text-slate-950 shadow-xs">
                <Star className="w-3.5 h-3.5 fill-slate-950" />
                Akreditasi {selectedSchool.akreditasi}
              </span>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold bg-slate-900/40 border border-white/15 text-blue-50 font-mono">
                <Hash className="w-3 h-3 text-blue-200" />
                NPSN: {selectedSchool.npsn}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight text-white drop-shadow-sm">
              {selectedSchool.name}
            </h1>

            <p className="text-xs sm:text-sm text-blue-100 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-amber-300 shrink-0" />
              <span>Koordinator Wilayah Kecamatan Bidang Pendidikan Kecamatan Purwodadi</span>
            </p>
          </div>
        </div>

        <CurvedHeaderArch />
      </section>

      {/* Main Content */}
      <section className="max-w-6xl mx-auto px-4 sm:px-8 lg:px-12 -mt-8 sm:-mt-10 relative z-20 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Foto, Statistik, Info Detail */}
          <div className="lg:col-span-8 space-y-6">
            {/* Foto Sekolah Card */}
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-md overflow-hidden">
              {isLoadingFolder ? (
                <PageLoader
                  message="Sabar Nggih"
                  emoji="☺️"
                  className="h-64 sm:h-80 lg:h-96 w-full bg-slate-50"
                />
              ) : hasImage ? (
                <div>
                  <div
                    onClick={() => setIsImageZoomed(true)}
                    className="relative h-64 sm:h-80 lg:h-96 w-full bg-slate-900 overflow-hidden cursor-pointer group"
                    title="Klik untuk melihat foto ukuran penuh"
                  >
                    <img
                      key={currentSrc}
                      src={currentSrc}
                      alt={`${selectedSchool.name} - Foto ${activePhotoIndex + 1}`}
                      referrerPolicy="no-referrer"
                      crossOrigin="anonymous"
                      onError={handleImageError}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent pointer-events-none" />

                    {/* Photo Counter if multiple photos */}
                    {photoUrls.length > 1 && (
                      <div className="absolute top-4 left-4 bg-black/65 backdrop-blur-md text-white px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 shadow-lg border border-white/20">
                        <Images className="w-3.5 h-3.5 text-blue-300" />
                        <span>
                          {activePhotoIndex + 1} / {photoUrls.length} Foto
                        </span>
                      </div>
                    )}

                    {/* Prev / Next Overlay Arrows */}
                    {photoUrls.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={handlePrevPhoto}
                          className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center backdrop-blur-sm border border-white/20 shadow-lg transition-all cursor-pointer z-10"
                          title="Foto sebelumnya"
                        >
                          <ChevronLeft className="w-5 h-5" />
                        </button>
                        <button
                          type="button"
                          onClick={handleNextPhoto}
                          className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center backdrop-blur-sm border border-white/20 shadow-lg transition-all cursor-pointer z-10"
                          title="Foto berikutnya"
                        >
                          <ChevronRight className="w-5 h-5" />
                        </button>
                      </>
                    )}

                    <div className="absolute bottom-4 right-4 bg-black/65 backdrop-blur-md text-white px-3.5 py-2 rounded-full text-xs font-semibold flex items-center gap-1.5 shadow-lg border border-white/20 group-hover:bg-blue-600 transition-colors">
                      <ZoomIn className="w-4 h-4" />
                      <span>Perbesar Foto</span>
                    </div>
                  </div>

                  {/* Thumbnail Strip if Folder has > 1 Photo */}
                  {photoUrls.length > 1 && (
                    <div className="p-3 sm:p-4 bg-slate-50 border-t border-slate-100">
                      <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                        {photoUrls.map((url, idx) => {
                          const thumbSrc = isGoogleDriveUrl(url)
                            ? formatGoogleDriveImageUrl(url, 240)
                            : url;
                          const isSelected = idx === activePhotoIndex;
                          return (
                            <button
                              key={`${url}-${idx}`}
                              type="button"
                              onClick={() => setActivePhotoIndex(idx)}
                              className={`relative w-16 h-12 sm:w-20 sm:h-14 rounded-xl overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                                isSelected
                                  ? 'border-blue-600 ring-2 ring-blue-500/30 scale-102'
                                  : 'border-transparent opacity-70 hover:opacity-100'
                              }`}
                              title={`Lihat foto ${idx + 1}`}
                            >
                              <img
                                src={thumbSrc}
                                alt={`Thumbnail ${idx + 1}`}
                                loading="lazy"
                                decoding="async"
                                referrerPolicy="no-referrer"
                                crossOrigin="anonymous"
                                className="w-full h-full object-cover"
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="h-52 sm:h-64 w-full bg-gradient-to-br from-blue-50 via-slate-50 to-blue-100/60 flex flex-col items-center justify-center p-6 text-center">
                  <div className="w-16 h-16 rounded-2xl bg-white shadow-sm border border-blue-100 flex items-center justify-center text-blue-400 mb-3">
                    <Building2 className="w-8 h-8" />
                  </div>
                  <p className="text-sm font-bold text-slate-700">{selectedSchool.name}</p>
                  <p className="text-xs text-slate-400 mt-1">
                    {isFolder ? 'Tidak ada foto ditemukan di dalam folder Google Drive' : 'Foto profil sekolah belum tersedia'}
                  </p>
                </div>
              )}
            </div>

            {/* Key Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
              <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm text-center">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                  NPSN
                </span>
                <span className="text-base sm:text-lg font-extrabold text-slate-900 font-mono mt-1 block">
                  {selectedSchool.npsn}
                </span>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm text-center">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                  Akreditasi
                </span>
                <span className="text-base sm:text-lg font-extrabold text-amber-600 mt-1 block">
                  Nilai {selectedSchool.akreditasi}
                </span>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm text-center">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                  Peserta Didik
                </span>
                <span className="text-base sm:text-lg font-extrabold text-blue-600 mt-1 inline-flex items-center gap-1.5">
                  <Users className="w-4 h-4" />
                  {selectedSchool.studentsCount} Siswa
                </span>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm text-center">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                  Tenaga Guru
                </span>
                <span className="text-base sm:text-lg font-extrabold text-emerald-600 mt-1 inline-flex items-center gap-1.5">
                  <GraduationCap className="w-4 h-4" />
                  {selectedSchool.teachersCount} Guru
                </span>
              </div>
            </div>

            {/* Informasi Satuan Pendidikan */}
            <div className="bg-white rounded-3xl p-5 sm:p-7 border border-slate-200/80 shadow-sm space-y-5">
              <h2 className="font-extrabold text-slate-900 text-sm sm:text-base uppercase tracking-wider border-b border-slate-100 pb-3 flex items-center gap-2">
                <Building2 className="w-5 h-5 text-blue-600" />
                <span>Informasi Satuan Pendidikan</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-slate-50/80 border border-slate-100">
                  <div className="w-9 h-9 rounded-xl bg-blue-100/80 text-blue-600 flex items-center justify-center shrink-0">
                    <User className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs text-slate-500 font-medium">Kepala Sekolah</div>
                    <div className="font-bold text-slate-900 text-sm mt-0.5 break-words">
                      {selectedSchool.headmaster || '-'}
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-slate-50/80 border border-slate-100">
                  <div className="w-9 h-9 rounded-xl bg-blue-100/80 text-blue-600 flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs text-slate-500 font-medium">Desa / Kelurahan</div>
                    <div className="font-bold text-slate-900 text-sm mt-0.5">
                      {cleanDesa ? `${cleanDesa}, Kec. Purwodadi` : 'Kec. Purwodadi'}
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-slate-50/80 border border-slate-100 sm:col-span-2">
                  <div className="w-9 h-9 rounded-xl bg-blue-100/80 text-blue-600 flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs text-slate-500 font-medium">Email Resmi</div>
                    {hasValidEmail ? (
                      <a
                        href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(cleanEmail)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold text-blue-600 hover:text-blue-700 hover:underline text-sm mt-0.5 block truncate"
                        title={`Tulis email ke ${cleanEmail} via Gmail`}
                      >
                        {cleanEmail}
                      </a>
                    ) : (
                      <div className="font-bold text-slate-900 text-sm mt-0.5 truncate">{cleanEmail || '-'}</div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Callout: Hubungi Admin untuk perubahan data sekolah */}
            <div className="flex items-center gap-3.5 rounded-3xl border border-emerald-200/80 bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50/70 p-4 sm:p-5 shadow-sm">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-500 text-white shadow-md shadow-emerald-500/25">
                <WhatsAppIcon className="h-5 w-5" />
              </div>
              <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-2 text-xs font-semibold leading-relaxed text-slate-700 sm:text-sm">
                <span>Jika terdapat perubahan data sekolah bisa menghubungi melalui</span>
                <a
                  href="https://wa.me/6285161717170"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex shrink-0 items-center gap-1.5 rounded-full bg-slate-900 px-3.5 py-1.5 text-[11px] font-bold text-white shadow-sm shadow-slate-900/20 transition-all duration-200 hover:-translate-y-0.5 hover:bg-black hover:shadow-md hover:shadow-slate-900/30 sm:text-xs"
                  title="Hubungi Admin via WhatsApp"
                >
                  <span>Admin</span>
                  <ExternalLink className="h-3 w-3 shrink-0 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </a>
              </p>
            </div>
          </div>

          {/* Right Column: Alamat, Google Maps & Aksi */}
          <div className="lg:col-span-4 space-y-6">
            {/* Alamat & Peta Card */}
            <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-sm space-y-4">
              <h3 className="font-extrabold text-slate-900 text-sm uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-3">
                <MapPin className="w-4 h-4 text-blue-600" />
                <span>Lokasi Sekolah</span>
              </h3>

              <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-100 space-y-1.5">
                <span className="text-xs font-bold text-blue-900 block">Alamat Lengkap:</span>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  {selectedSchool.address}
                  {cleanDesa ? `, Desa/Kelurahan ${cleanDesa}` : ''}, Kecamatan Purwodadi, Kabupaten Grobogan, Jawa Tengah.
                </p>
              </div>

              <a
                href={getGoogleMapsUrl(selectedSchool)}
                target="_blank"
                rel="noreferrer"
                className="w-full px-4 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-sm hover:shadow-md group"
                title="Buka titik lokasi sekolah di Google Maps"
              >
                <ExternalLink className="w-4 h-4 group-hover:scale-110 transition-transform" />
                <span>Buka di Google Maps</span>
              </a>
            </div>

            {/* Media Sosial Sekolah (dari kolom O-R Spreadsheet) */}
            {(selectedSchool.youtubeUrl ||
              selectedSchool.instagramUrl ||
              selectedSchool.tiktokUrl ||
              selectedSchool.facebookUrl) && (
              <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-sm space-y-3">
                <h3 className="font-extrabold text-slate-900 text-sm uppercase tracking-wider border-b border-slate-100 pb-3">
                  Media Sosial Sekolah
                </h3>
                <div className="grid grid-cols-2 gap-2.5">
                  {selectedSchool.youtubeUrl && (
                    <a
                      href={selectedSchool.youtubeUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200/70 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      <span>YouTube</span>
                    </a>
                  )}
                  {selectedSchool.instagramUrl && (
                    <a
                      href={selectedSchool.instagramUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-2.5 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-700 border border-pink-200/70 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      <span>Instagram</span>
                    </a>
                  )}
                  {selectedSchool.tiktokUrl && (
                    <a
                      href={selectedSchool.tiktokUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      <span>TikTok</span>
                    </a>
                  )}
                  {selectedSchool.facebookUrl && (
                    <a
                      href={selectedSchool.facebookUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200/70 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      <span>Facebook</span>
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Bagikan & Navigasi Card */}
            <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-sm space-y-3">
              <h3 className="font-extrabold text-slate-900 text-sm uppercase tracking-wider border-b border-slate-100 pb-3">
                Tindakan Cepat
              </h3>

              <button
                type="button"
                onClick={handleShareWhatsApp}
                disabled={isSharing}
                className="w-full px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:bg-emerald-500/70 disabled:cursor-wait text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm shadow-emerald-500/20"
              >
                <WhatsAppIcon className={`w-4 h-4 ${isSharing ? 'animate-pulse' : ''}`} />
                <span>{isSharing ? 'Menyiapkan Gambar...' : 'Bagikan ke WhatsApp'}</span>
              </button>

              <button
                type="button"
                onClick={handleBackToSchools}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Kembali ke Daftar Sekolah</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Lightbox / Full Image Preview Modal */}
      {isImageZoomed && hasImage && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 sm:p-6 bg-black/90 backdrop-blur-md animate-in fade-in duration-200"
          onClick={() => setIsImageZoomed(false)}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsImageZoomed(false);
            }}
            className="fixed top-4 right-4 sm:top-6 sm:right-6 w-12 h-12 rounded-full bg-black/60 hover:bg-black/90 text-white flex items-center justify-center backdrop-blur-md transition-all z-[80] border border-white/20 shadow-2xl group hover:scale-105 cursor-pointer"
            title="Tutup pratinjau foto"
          >
            <X className="w-6 h-6 group-hover:rotate-90 transition-transform duration-200" />
          </button>

          {photoUrls.length > 1 && (
            <>
              <button
                type="button"
                onClick={handlePrevPhoto}
                className="fixed left-3 sm:left-6 top-1/2 -translate-y-1/2 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-black/60 hover:bg-black/90 text-white flex items-center justify-center backdrop-blur-md transition-all z-[80] border border-white/20 shadow-2xl cursor-pointer"
                title="Foto sebelumnya"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={handleNextPhoto}
                className="fixed right-3 sm:right-6 top-1/2 -translate-y-1/2 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-black/60 hover:bg-black/90 text-white flex items-center justify-center backdrop-blur-md transition-all z-[80] border border-white/20 shadow-2xl cursor-pointer"
                title="Foto berikutnya"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}

          <div
            className="relative max-w-5xl max-h-[92vh] w-auto h-auto flex flex-col items-center justify-center animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              key={currentSrc}
              src={currentSrc}
              alt={`${selectedSchool.name} - Foto ${activePhotoIndex + 1}`}
              referrerPolicy="no-referrer"
              crossOrigin="anonymous"
              onError={handleImageError}
              className="max-w-full max-h-[78vh] object-contain rounded-2xl shadow-2xl border border-white/15 bg-black/40"
            />

            <div className="mt-3 px-5 py-2.5 rounded-2xl bg-black/70 backdrop-blur-md border border-white/15 text-center flex flex-wrap items-center justify-center gap-2 sm:gap-3 shadow-xl">
              <span className="text-sm font-bold text-white tracking-wide">
                {selectedSchool.name}
              </span>
              <span className="text-white/40 hidden sm:inline">•</span>
              <span className="text-xs text-slate-300 font-mono">
                NPSN: {selectedSchool.npsn}
              </span>
              <span className="text-white/40 hidden sm:inline">•</span>
              <span className="text-xs text-amber-400 font-semibold flex items-center gap-1">
                <Star className="w-3 h-3 fill-amber-400" />
                Akreditasi {selectedSchool.akreditasi}
              </span>
              {photoUrls.length > 1 && (
                <>
                  <span className="text-white/40 hidden sm:inline">•</span>
                  <span className="text-xs text-blue-300 font-bold">
                    Foto {activePhotoIndex + 1} dari {photoUrls.length}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
