import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  X,
  Download,
  FileText,
  FileSpreadsheet,
  AlertTriangle,
  ShieldCheck,
  Image as ImageIcon
} from 'lucide-react';
import { DocumentDownload } from '../types';
import { extractGoogleDriveId, formatGoogleDriveImageUrl } from '../lib/driveHelper';
import { PageLoader } from './PageLoader';

type PreviewState =
  | { status: 'loading' }
  | { status: 'pdf'; data: ArrayBuffer }
  | { status: 'docx'; data: ArrayBuffer }
  | { status: 'image'; src: string }
  | { status: 'text'; content: string }
  | { status: 'unsupported'; message: string };

interface DocumentPreviewModalProps {
  doc: DocumentDownload | null;
  onClose: () => void;
  onDownload: () => void;
  isDownloading?: boolean;
}

const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'svg', 'avif'];
const TEXT_EXTENSIONS = ['txt', 'csv', 'json', 'md', 'log'];

/** Mengubah data URI base64 menjadi Blob agar bisa diproses di memori */
function dataUriToBlob(dataUri: string): Blob | null {
  try {
    const commaIndex = dataUri.indexOf(',');
    if (commaIndex === -1) return null;
    const meta = dataUri.slice(0, commaIndex);
    const payload = dataUri.slice(commaIndex + 1);
    const mimeMatch = /data:([^;]+)/.exec(meta);
    const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
    const isBase64 = /;base64/i.test(meta);

    if (isBase64) {
      const binary = atob(payload);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
      }
      return new Blob([bytes], { type: mime });
    }

    return new Blob([decodeURIComponent(payload)], { type: mime });
  } catch {
    return null;
  }
}

function getFileExtension(doc: DocumentDownload): string {
  const fromUrl = (doc.downloadUrl || '').split('?')[0].split('#')[0].split('.').pop() || '';
  if (fromUrl && fromUrl.length <= 5 && /^[a-z0-9]+$/i.test(fromUrl)) return fromUrl.toLowerCase();
  return (doc.fileType || '').toLowerCase();
}

/** Nama berkas bantu untuk endpoint proxy (menentukan MIME yang dikirim balik) */
function buildPreviewFilename(doc: DocumentDownload, ext: string): string {
  const base =
    (doc.title || 'dokumen')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'dokumen';
  return `${base}.${ext}`;
}

interface PdfPreviewProps {
  data: ArrayBuffer;
  title: string;
  onReady: () => void;
  onError: (message: string) => void;
}

/**
 * Merender PDF secara mandiri memakai pdf.js, sehingga tidak ada iframe
 * Google Drive dan tidak ada tombol "Lepas"/pop-out sama sekali.
 */
const PdfPreview: React.FC<PdfPreviewProps> = ({ data, title, onReady, onError }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    let pdfDocument: { destroy?: () => Promise<void>; cleanup?: () => Promise<void> } | null = null;

    (async () => {
      try {
        const pdfjs = await import('pdfjs-dist');
        const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
        pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

        const loadingTask = pdfjs.getDocument({ data: new Uint8Array(data.slice(0)) });
        const pdf = await loadingTask.promise;
        pdfDocument = pdf;

        if (cancelled) return;

        const container = containerRef.current;
        if (!container) return;
        container.innerHTML = '';

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const availableWidth = Math.max(container.clientWidth - 24, 240);

        for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
          const page = await pdf.getPage(pageNumber);
          if (cancelled) return;

          const baseViewport = page.getViewport({ scale: 1 });
          const scale = Math.min(availableWidth / baseViewport.width, 1.6);
          const cssViewport = page.getViewport({ scale });
          const renderViewport = page.getViewport({ scale: scale * dpr });

          const canvas = document.createElement('canvas');
          canvas.width = Math.floor(renderViewport.width);
          canvas.height = Math.floor(renderViewport.height);
          canvas.style.width = `${Math.floor(cssViewport.width)}px`;
          canvas.style.height = `${Math.floor(cssViewport.height)}px`;
          canvas.className = 'pdf-preview-canvas';
          canvas.setAttribute('role', 'img');
          canvas.setAttribute('aria-label', `Halaman ${pageNumber} dari ${pdf.numPages}`);

          await page.render({ canvas, viewport: renderViewport }).promise;
          if (cancelled) return;

          container.appendChild(canvas);
          if (pageNumber === 1) onReady();
        }
      } catch {
        if (!cancelled) {
          onError(
            'Isi berkas PDF gagal ditampilkan oleh sistem pratinjau. Silakan unduh berkas untuk membukanya.'
          );
        }
      }
    })();

    return () => {
      cancelled = true;
      pdfDocument?.destroy?.().catch(() => undefined);
    };
  }, [data, onReady, onError]);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 overflow-auto bg-slate-200/70 px-3 py-4 sm:px-6"
      aria-label={`Isi dokumen ${title}`}
    />
  );
};

interface DocxPreviewProps {
  data: ArrayBuffer;
  title: string;
  onReady: () => void;
  onError: (message: string) => void;
}

/**
 * Merender DOCX memakai docx-preview sehingga tata letak, margin halaman,
 * jenis huruf, tabel, gambar, header, dan footer sama seperti berkas aslinya.
 */
const DocxPreview: React.FC<DocxPreviewProps> = ({ data, title, onReady, onError }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    let renderedDocument: { dispose?: () => void } | null = null;
    let resizeHandler: (() => void) | null = null;

    (async () => {
      try {
        const { renderAsync } = await import('docx-preview');
        const container = containerRef.current;
        if (!container) return;

        container.innerHTML = '';
        renderedDocument = await renderAsync(data, container, container, {
          inWrapper: true,
          breakPages: true,
          ignoreWidth: false,
          ignoreHeight: false,
          ignoreFonts: false,
          ignoreLastRenderedPageBreak: false,
          renderHeaders: true,
          renderFooters: true,
          renderFootnotes: true,
          renderEndnotes: true,
          useBase64URL: true,
          experimental: true,
          className: 'docx'
        });

        if (!cancelled) onReady();

        // Sesuaikan lebar halaman agar selalu pas di modal (seperti zoom-to-fit)
        const fitToWidth = () => {
          if (cancelled || !containerRef.current) return;
          const host = containerRef.current;
          const sections = Array.from(
            host.querySelectorAll<HTMLElement>(':scope > .docx-wrapper > section.docx')
          );
          if (!sections.length) return;

          sections.forEach((section) => {
            section.style.zoom = '';
          });

          const pageWidth = sections[0].offsetWidth;
          const availableWidth = host.clientWidth - 16;
          if (pageWidth > availableWidth && pageWidth > 0) {
            const scale = Math.max(availableWidth / pageWidth, 0.35);
            sections.forEach((section) => {
              section.style.zoom = String(scale);
            });
          }
        };

        fitToWidth();
        window.addEventListener('resize', fitToWidth);
        resizeHandler = fitToWidth;
      } catch {
        if (!cancelled) {
          onError(
            'Isi dokumen Word gagal ditampilkan oleh sistem pratinjau. Silakan unduh berkas untuk membukanya.'
          );
        }
      }
    })();

    return () => {
      cancelled = true;
      if (resizeHandler) window.removeEventListener('resize', resizeHandler);
      try {
        renderedDocument?.dispose?.();
      } catch {}
    };
  }, [data, onReady, onError]);

  return (
    <div className="absolute inset-0 overflow-auto bg-slate-200/70">
      <div
        ref={containerRef}
        className="docx-preview-host"
        aria-label={`Isi dokumen ${title}`}
      />
    </div>
  );
};

export const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({
  doc,
  onClose,
  onDownload,
  isDownloading = false
}) => {
  const [preview, setPreview] = useState<PreviewState>({ status: 'loading' });
  const [ready, setReady] = useState(false);
  const blobUrlRef = useRef<string | null>(null);

  const cleanupBlob = useCallback(() => {
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
  }, []);

  const handleReady = useCallback(() => setReady(true), []);

  const handleError = useCallback((message: string) => {
    setPreview({ status: 'unsupported', message });
  }, []);

  // Bangun sumber pratinjau sesuai tipe berkas
  useEffect(() => {
    if (!doc) return;
    let cancelled = false;

    cleanupBlob();
    setReady(false);
    setPreview({ status: 'loading' });

    const rawUrl = (doc.downloadUrl || '').trim();
    const fileType = (doc.fileType || '').toUpperCase();
    const ext = getFileExtension(doc);

    const unsupported = (message: string) => {
      if (!cancelled) setPreview({ status: 'unsupported', message });
    };

    const failNetwork = () =>
      unsupported(
        'Berkas gagal dimuat dari penyimpanan. Periksa koneksi internet Anda, lalu coba buka kembali pratinjau.'
      );

    const loadPdf = (buffer: ArrayBuffer) => {
      if (!cancelled) setPreview({ status: 'pdf', data: buffer });
    };

    const loadDocx = (buffer: ArrayBuffer) => {
      if (!cancelled) setPreview({ status: 'docx', data: buffer });
    };

    const fetchDriveBytes = async (id: string, filename: string) => {
      const res = await fetch(
        `/api/download-document?id=${encodeURIComponent(id)}&filename=${encodeURIComponent(filename)}`
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.arrayBuffer();
    };

    const fetchUrlBytes = async (url: string, filename: string) => {
      const res = await fetch(
        `/api/download-document?url=${encodeURIComponent(url)}&filename=${encodeURIComponent(filename)}`
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.arrayBuffer();
    };

    // 1. Berkas tersimpan sebagai data URI (base64) di spreadsheet
    if (rawUrl.startsWith('data:')) {
      if (rawUrl.trimEnd().endsWith('...')) {
        unsupported(
          'Berkas ini tersimpan tidak lengkap pada sumber data, sehingga isinya belum dapat dipratinjau. Silakan hubungi admin untuk memperbarui tautan berkas.'
        );
        return;
      }

      const blob = dataUriToBlob(rawUrl);
      if (!blob) {
        unsupported(
          'Berkas tidak dapat dibaca oleh sistem pratinjau. Silakan unduh berkas untuk membukanya.'
        );
        return;
      }

      const mime = blob.type || '';

      if (mime.startsWith('image/') || IMAGE_EXTENSIONS.includes(ext)) {
        const url = URL.createObjectURL(blob);
        blobUrlRef.current = url;
        setPreview({ status: 'image', src: url });
        return;
      }
      if (mime === 'application/pdf' || ext === 'pdf') {
        blob.arrayBuffer().then(loadPdf).catch(failNetwork);
        return;
      }
      if (
        mime.includes('wordprocessingml') ||
        mime === 'application/msword' ||
        ext === 'docx' ||
        ext === 'doc'
      ) {
        blob.arrayBuffer().then(loadDocx).catch(failNetwork);
        return;
      }
      if (mime.startsWith('text/') || TEXT_EXTENSIONS.includes(ext)) {
        blob
          .text()
          .then((content) => {
            if (cancelled) return;
            setPreview({ status: 'text', content });
            setReady(true);
          })
          .catch(failNetwork);
        return;
      }

      unsupported(
        'Format berkas ini belum mendukung pratinjau langsung di browser. Silakan unduh berkas lalu buka dengan aplikasi yang sesuai.'
      );
      return;
    }

    // 2. Tautan Google Docs / Sheets / Slides asli
    const gdocMatch = rawUrl.match(
      /docs\.google\.com\/(document|spreadsheets|presentation)\/d\/([a-zA-Z0-9_-]{15,})/
    );
    if (gdocMatch) {
      const kind = gdocMatch[1];
      const id = gdocMatch[2];

      if (kind === 'document') {
        fetchDriveBytes(id, buildPreviewFilename(doc, 'docx'))
          .then(loadDocx)
          .catch(failNetwork);
        return;
      }
      if (kind === 'spreadsheets') {
        unsupported(
          'Pratinjau spreadsheet belum tersedia di halaman ini. Silakan unduh berkas untuk membukanya.'
        );
        return;
      }
      unsupported(
        'Pratinjau presentasi belum tersedia di halaman ini. Silakan unduh berkas untuk membukanya.'
      );
      return;
    }

    // 3. Tautan gambar Google (lh3.googleusercontent.com) -> tampilkan langsung
    if (/googleusercontent\.com\/d\//.test(rawUrl)) {
      setPreview({ status: 'image', src: formatGoogleDriveImageUrl(rawUrl, 1600) });
      return;
    }

    // 4. Tautan Google Drive (file) -> ambil isi berkas lalu render sendiri
    const driveId = extractGoogleDriveId(rawUrl);
    if (driveId) {
      if (fileType === 'PDF' || ext === 'pdf') {
        fetchDriveBytes(driveId, buildPreviewFilename(doc, 'pdf'))
          .then(loadPdf)
          .catch(failNetwork);
        return;
      }
      if (fileType === 'DOCX' || ext === 'docx' || ext === 'doc') {
        fetchDriveBytes(driveId, buildPreviewFilename(doc, 'docx'))
          .then(loadDocx)
          .catch(failNetwork);
        return;
      }
      unsupported(
        'Pratinjau untuk format berkas ini belum tersedia. Silakan unduh berkas untuk membukanya.'
      );
      return;
    }

    // 5. Tautan HTTP(S) biasa
    if (rawUrl.startsWith('http://') || rawUrl.startsWith('https://')) {
      if (IMAGE_EXTENSIONS.includes(ext)) {
        setPreview({ status: 'image', src: rawUrl });
        return;
      }
      if (fileType === 'PDF' || ext === 'pdf') {
        fetchUrlBytes(rawUrl, buildPreviewFilename(doc, 'pdf'))
          .then(loadPdf)
          .catch(failNetwork);
        return;
      }
      if (fileType === 'DOCX' || ext === 'docx' || ext === 'doc') {
        fetchUrlBytes(rawUrl, buildPreviewFilename(doc, 'docx'))
          .then(loadDocx)
          .catch(failNetwork);
        return;
      }
      if (TEXT_EXTENSIONS.includes(ext)) {
        fetch(rawUrl)
          .then((res) => res.text())
          .then((content) => {
            if (cancelled) return;
            setPreview({ status: 'text', content });
            setReady(true);
          })
          .catch(failNetwork);
        return;
      }
    }

    // 6. Berkas tanpa tautan biner yang bisa dipratinjau
    unsupported(
      'Berkas ini belum memiliki tautan dokumen yang bisa dipratinjau. Silakan unduh berkas untuk melihat isinya.'
    );
  }, [doc, cleanupBlob]);

  // Bersihkan blob URL saat komponen ditutup
  useEffect(() => cleanupBlob, [cleanupBlob]);

  // Jaring pengaman: jangan biarkan spinner terus berputar jika gambar lambat dimuat
  useEffect(() => {
    if (preview.status !== 'image' || ready) return;
    const timer = setTimeout(() => setReady(true), 8000);
    return () => clearTimeout(timer);
  }, [preview, ready]);

  // Kunci scroll halaman & tutup dengan tombol Escape
  useEffect(() => {
    if (!doc) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [doc, onClose]);

  if (!doc) return null;

  const renderFileIcon = (className: string) => {
    switch ((doc.fileType || '').toUpperCase()) {
      case 'PDF':
        return <FileText className={`${className} text-rose-500`} />;
      case 'XLSX':
        return <FileSpreadsheet className={`${className} text-emerald-500`} />;
      default:
        return <FileText className={`${className} text-blue-500`} />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-2 sm:p-4 lg:p-6 bg-slate-950/70 backdrop-blur-sm korwil-preview-anim animate-[korwil-modal-fade_180ms_ease-out]"
      role="dialog"
      aria-modal="true"
      aria-label={`Pratinjau berkas ${doc.title}`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-6xl h-[92vh] max-h-[92vh] bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col border border-white/20 korwil-preview-anim animate-[korwil-modal-pop_240ms_cubic-bezier(0.22,1,0.36,1)]">
        {/* Header */}
        <div className="flex items-start sm:items-center justify-between gap-3 px-4 sm:px-5 py-3 border-b border-slate-200 bg-white shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="hidden sm:flex w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 items-center justify-center shrink-0">
              {renderFileIcon('w-5 h-5')}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Pratinjau Berkas
                </span>
              </div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 truncate max-w-[52vw] sm:max-w-md lg:max-w-xl">
                {doc.title}
              </h3>
              <p className="text-[11px] text-slate-500 font-mono">
                {doc.fileType} • {doc.fileSize}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onDownload}
              disabled={isDownloading}
              className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm shadow-blue-600/25 transition-colors disabled:opacity-70 disabled:pointer-events-none cursor-pointer"
            >
              <Download className={`w-4 h-4 ${isDownloading ? 'animate-bounce' : ''}`} />
              <span className="hidden sm:inline">Unduh</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              aria-label="Tutup pratinjau"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="relative flex-1 min-h-0 bg-slate-200/70">
          {/* Loading overlay — animasi & logo sama seperti saat membuka halaman */}
          {preview.status !== 'unsupported' && !ready && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-slate-100">
              <PageLoader message="Menyiapkan pratinjau berkas" showGlow={false} />
            </div>
          )}

          {preview.status === 'pdf' && (
            <PdfPreview
              data={preview.data}
              title={doc.title}
              onReady={handleReady}
              onError={handleError}
            />
          )}

          {preview.status === 'docx' && (
            <DocxPreview
              data={preview.data}
              title={doc.title}
              onReady={handleReady}
              onError={handleError}
            />
          )}

          {preview.status === 'image' && (
            <div className="absolute inset-0 overflow-auto flex items-center justify-center p-3 sm:p-6">
              <img
                src={preview.src}
                alt={`Pratinjau ${doc.title}`}
                className="max-w-full max-h-full object-contain rounded-lg shadow-lg bg-white"
                onLoad={() => setReady(true)}
                referrerPolicy="no-referrer"
              />
            </div>
          )}

          {preview.status === 'text' && (
            <div className="absolute inset-0 overflow-auto p-4 sm:p-6">
              <pre className="whitespace-pre-wrap break-words text-[13px] leading-relaxed text-slate-700 font-mono bg-white rounded-xl border border-slate-200 p-4 sm:p-6 shadow-sm">
                {preview.content}
              </pre>
            </div>
          )}

          {preview.status === 'unsupported' && (
            <div className="absolute inset-0 flex items-center justify-center p-6">
              <div className="max-w-md w-full text-center space-y-4">
                <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-50 border border-amber-200 text-amber-500 flex items-center justify-center">
                  <AlertTriangle className="w-8 h-8" />
                </div>
                <div className="space-y-1.5">
                  <h4 className="text-base font-bold text-slate-900">Pratinjau Tidak Tersedia</h4>
                  <p className="text-sm text-slate-600 leading-relaxed">{preview.message}</p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={onDownload}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-md shadow-blue-600/25 transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    Unduh Berkas
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer hint */}
        <div className="hidden sm:flex items-center justify-between gap-3 px-5 py-2.5 border-t border-slate-200 bg-white text-[11px] text-slate-500 shrink-0">
          <span className="flex items-center gap-1.5">
            <ImageIcon className="w-3.5 h-3.5 text-blue-500" />
            Pratinjau ditampilkan langsung di dalam halaman ini tanpa membuka Google Drive.
          </span>
          <span className="font-semibold">Tekan Esc untuk menutup</span>
        </div>
      </div>
    </div>
  );
};
