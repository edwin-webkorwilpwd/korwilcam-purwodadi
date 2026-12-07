import React, { useState } from 'react';
import { formatGoogleDriveImageUrl, getGoogleDriveThumbnailUrl } from '../lib/driveHelper';

const LOADING_LOGO_DRIVE_URL =
  'https://drive.google.com/file/d/1qnxPC4Xmni0iTD2a4-a4iSbOCtz3qecL/view?usp=drive_link';

// Beberapa sumber gambar berlapis: CDN Drive, thumbnail Drive, lalu logo lokal sebagai cadangan.
const LOADING_LOGO_SOURCES = [
  formatGoogleDriveImageUrl(LOADING_LOGO_DRIVE_URL, 160),
  getGoogleDriveThumbnailUrl(LOADING_LOGO_DRIVE_URL, 160),
  '/logo.png',
];

interface PageLoaderProps {
  message?: string;
  emoji?: string;
  className?: string;
  showGlow?: boolean;
}

/**
 * Indikator loading modern dengan logo Korwilcam Purwodadi.
 * Menampilkan cincin gradien berputar, halo berdenyut, logo yang mengambang halus,
 * serta teks shimmer dengan tiga titik animasi.
 */
export const PageLoader: React.FC<PageLoaderProps> = ({
  message = 'Memuat halaman',
  emoji,
  className = '',
  showGlow = true,
}) => {
  const [logoSourceIndex, setLogoSourceIndex] = useState(0);

  const handleLogoError = () => {
    setLogoSourceIndex((index) =>
      index < LOADING_LOGO_SOURCES.length - 1 ? index + 1 : index
    );
  };

  return (
    <div className={`relative flex flex-col items-center justify-center gap-4 overflow-hidden ${className}`}>
      {/* Cahaya latar lembut */}
      {showGlow && (
        <div className="pointer-events-none absolute w-56 h-56 rounded-full bg-blue-500/10 blur-3xl animate-[korwil-loader-glow_3s_ease-in-out_infinite]" />
      )}

      {/* Cincin, halo, dan logo */}
      <div className="relative flex items-center justify-center w-20 h-20">
        {/* Cincin gradien berputar */}
        <div className="korwil-loader-ring" />

        {/* Halo berdenyut */}
        <div className="absolute inset-2 rounded-full border border-blue-200/70 animate-ping [animation-duration:2.4s]" />

        {/* Logo di tengah (55px) */}
        <div className="relative flex items-center justify-center w-[55px] h-[55px] overflow-hidden rounded-full bg-white shadow-lg shadow-blue-600/15 ring-1 ring-blue-100 animate-[korwil-loader-float_2.2s_ease-in-out_infinite]">
          <img
            src={LOADING_LOGO_SOURCES[logoSourceIndex]}
            alt="Logo Korwilcam Purwodadi"
            className="w-full h-full object-contain p-0.5"
            draggable={false}
            referrerPolicy="no-referrer"
            onError={handleLogoError}
          />
        </div>
      </div>

      {/* Teks shimmer + titik animasi */}
      <div className="relative flex items-center gap-1.5">
        <p className="text-xs sm:text-sm font-semibold tracking-wide bg-gradient-to-r from-slate-500 via-blue-600 to-slate-500 bg-[length:200%_100%] bg-clip-text text-transparent animate-[korwil-loader-shimmer_2s_linear_infinite]">
          {message}
        </p>
        {emoji && (
          <span className="text-sm leading-none select-none" aria-hidden="true">
            {emoji}
          </span>
        )}
        <span className="flex items-end gap-0.5 pb-0.5">
          <span className="w-1 h-1 rounded-full bg-blue-500 animate-bounce [animation-delay:-0.3s]" />
          <span className="w-1 h-1 rounded-full bg-blue-500 animate-bounce [animation-delay:-0.15s]" />
          <span className="w-1 h-1 rounded-full bg-blue-500 animate-bounce" />
        </span>
      </div>
    </div>
  );
};
