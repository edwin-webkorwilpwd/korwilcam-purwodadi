import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Feather,
  Search,
  X,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  User,
  Calendar,
  Phone,
  Quote,
  AlertCircle,
  RefreshCw,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  CheckCircle2,
  Check,
  Send,
  RotateCcw,
  Link2,
  Image as ImageIcon,
  ShieldCheck,
} from 'lucide-react';
import { PageLoader } from '../components/PageLoader';
import { useApp } from '../context/AppContext';
import {
  fetchPoetryItems,
  getCachedPoetryItems,
  buildPoetrySlugMap,
  createPoetrySlug,
  submitPoetryToSheet,
  validatePoetryCoverLink,
  getPoetryWebAppUrl,
  type PoetryItem,
  type PoetrySubmitPayload,
} from '../services/poetrySheetService';
import { formatGoogleDriveImageUrl } from '../lib/driveHelper';

interface PoetryCoverProps {
  item: PoetryItem;
  className?: string;
}

const PoetryCover: React.FC<PoetryCoverProps> = ({ item, className = '' }) => {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(item.cover) && !failed;

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br from-blue-100 via-sky-50 to-indigo-100 ${className}`}
    >
      {showImage ? (
        <img
          src={item.cover}
          alt={`Sampul puisi ${item.title}`}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-blue-400">
          <Feather className="w-8 h-8" />
          <span className="text-[10px] font-bold uppercase tracking-widest">Puisi</span>
        </div>
      )}
    </div>
  );
};

const renderContact = (contact: string) => {
  if (!contact) {
    return <span className="text-slate-400">-</span>;
  }
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) {
    return (
      <a href={`mailto:${contact}`} className="text-blue-600 hover:text-blue-800 hover:underline break-all">
        {contact}
      </a>
    );
  }
  if (/^https?:\/\//i.test(contact)) {
    return (
      <a
        href={contact}
        target="_blank"
        rel="noopener noreferrer"
        className="text-blue-600 hover:text-blue-800 hover:underline break-all"
      >
        {contact}
      </a>
    );
  }
  return <span className="text-slate-700 break-all">{contact}</span>;
};

const POETRY_BASE_PATH = '/karyaku/puisi';
const POETRY_UPLOAD_SLUG = 'upload-puisi';

const FORM_INPUT_CLASS =
  'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100';

const createEmptyPoetryForm = (): PoetrySubmitPayload => ({
  author: '',
  year: String(new Date().getFullYear()),
  contact: '',
  title: '',
  content: '',
  theme: '',
  synopsis: '',
  cover: '',
});

interface PoetryFormFieldProps {
  label: string;
  required?: boolean;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}

const PoetryFormField: React.FC<PoetryFormFieldProps> = ({
  label,
  required = false,
  hint,
  className = '',
  children,
}) => (
  <label className={`block ${className}`}>
    <span className="mb-1.5 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-600">
      {label}
      {required && <span className="text-rose-500">*</span>}
    </span>
    {children}
    {hint && <span className="mt-1 block text-[11px] leading-relaxed text-slate-400">{hint}</span>}
  </label>
);

/** Jumlah kartu puisi yang ditampilkan pada setiap halaman. */
const POETRY_PER_PAGE = 20;

/**
 * Urutan acak puisi yang dipakai selama sesi tab browser berjalan.
 * Disimpan di level modul agar tetap stabil saat pengunjung membuka detail
 * lalu kembali ke daftar, dan hanya diacak ulang saat halaman dimuat ulang
 * atau tombol perbarui ditekan (mengikuti perilaku menu Galeri).
 */
let visitorPoetryOrder: string[] = [];

const shufflePoetryArray = <T,>(list: T[]): T[] => {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

/** Terapkan urutan acak pengunjung; puisi baru diletakkan di posisi acak pada bagian akhir. */
const applyVisitorPoetryOrder = (list: PoetryItem[]): PoetryItem[] => {
  const byId = new Map(list.map((item) => [item.id, item]));
  const validIds = new Set(byId.keys());

  visitorPoetryOrder = visitorPoetryOrder.filter((id) => validIds.has(id));
  const knownIds = new Set(visitorPoetryOrder);
  const newcomers = shufflePoetryArray(list.filter((item) => !knownIds.has(item.id)));
  visitorPoetryOrder = [...visitorPoetryOrder, ...newcomers.map((item) => item.id)];

  return visitorPoetryOrder
    .map((id) => byId.get(id))
    .filter((item): item is PoetryItem => Boolean(item));
};

/** Acak ulang seluruh daftar puisi untuk pengunjung saat ini. */
const reshuffleVisitorPoetry = (list: PoetryItem[]): PoetryItem[] => {
  const shuffled = shufflePoetryArray(list);
  visitorPoetryOrder = shuffled.map((item) => item.id);
  return shuffled;
};

/** Mengambil slug puisi dari URL, misalnya /karyaku/puisi/akui-edwin -> akui-edwin */
const getPoetrySlugFromPath = (): string => {
  if (typeof window === 'undefined') return '';
  const path = window.location.pathname.replace(/\/+$/, '');
  if (!path.startsWith(`${POETRY_BASE_PATH}/`)) return '';
  const rawSlug = path.slice(POETRY_BASE_PATH.length + 1).split('/')[0] || '';
  try {
    return decodeURIComponent(rawSlug);
  } catch {
    return rawSlug;
  }
};

export const KaryakuPuisiPage: React.FC = () => {
  const { showToast } = useApp();
  const initialItems = useMemo(() => getCachedPoetryItems(), []);
  const [items, setItems] = useState<PoetryItem[]>(initialItems);
  const [shuffledItems, setShuffledItems] = useState<PoetryItem[]>(() =>
    applyVisitorPoetryOrder(initialItems)
  );
  const [currentPage, setCurrentPage] = useState(1);
  const poetryListRef = useRef<HTMLDivElement | null>(null);
  const [loading, setLoading] = useState(initialItems.length === 0);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [activeSlug, setActiveSlug] = useState<string>(() => getPoetrySlugFromPath());

  // State form upload puisi
  const [form, setForm] = useState<PoetrySubmitPayload>(() => createEmptyPoetryForm());
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedPoetry, setSubmittedPoetry] = useState<PoetrySubmitPayload | null>(null);
  const [coverPreviewError, setCoverPreviewError] = useState(false);
  const [isCoverZoomed, setIsCoverZoomed] = useState(false);
  const [copiedShareLink, setCopiedShareLink] = useState(false);
  const formOpenedAtRef = useRef<number>(Date.now());
  const submitErrorRef = useRef<HTMLDivElement | null>(null);
  const gasConfigured = useMemo(() => Boolean(getPoetryWebAppUrl()), []);
  const coverPreview = useMemo(
    () => (form.cover.trim() ? formatGoogleDriveImageUrl(form.cover.trim(), 900) : ''),
    [form.cover]
  );

  const slugMap = useMemo(() => buildPoetrySlugMap(items), [items]);

  const selectedPoetry = useMemo(() => {
    if (!activeSlug) return null;
    for (const item of items) {
      if (slugMap.get(item.id) === activeSlug) return item;
    }
    return null;
  }, [activeSlug, items, slugMap]);

  const isUploadPage = activeSlug === POETRY_UPLOAD_SLUG;

  const poemScrollRef = useRef<HTMLDivElement | null>(null);
  const [canScrollPoemUp, setCanScrollPoemUp] = useState(false);
  const [canScrollPoemDown, setCanScrollPoemDown] = useState(false);

  const updatePoemScrollState = () => {
    const el = poemScrollRef.current;
    if (!el) return;
    setCanScrollPoemUp(el.scrollTop > 4);
    setCanScrollPoemDown(el.scrollTop + el.clientHeight < el.scrollHeight - 4);
  };

  const scrollPoem = (direction: 'up' | 'down') => {
    const el = poemScrollRef.current;
    if (!el) return;
    const amount = Math.max(180, Math.round(el.clientHeight * 0.7));
    el.scrollBy({ top: direction === 'up' ? -amount : amount, behavior: 'smooth' });
  };

  const loadPoetry = async (forceRefresh = false, showLoader = true, reshuffleOrder = false) => {
    if (showLoader) {
      setLoading(true);
    } else {
      setRefreshing(true);
    }
    setError('');
    try {
      const data = await fetchPoetryItems(forceRefresh);
      setItems(data);
      setShuffledItems(
        reshuffleOrder ? reshuffleVisitorPoetry(data) : applyVisitorPoetryOrder(data)
      );
      if (reshuffleOrder) setCurrentPage(1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data puisi.');
    } finally {
      if (showLoader) {
        setLoading(false);
      } else {
        setRefreshing(false);
      }
    }
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await fetchPoetryItems();
        if (!cancelled) {
          setItems(data);
          setShuffledItems(applyVisitorPoetryOrder(data));
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Gagal memuat data puisi.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Sinkronkan detail puisi dengan URL saat tombol back/forward browser dipakai
  // atau saat menu Puisi diklik dari halaman lain.
  useEffect(() => {
    const syncFromLocation = () => {
      const nextSlug = getPoetrySlugFromPath();
      setActiveSlug(nextSlug);
      if (nextSlug === POETRY_UPLOAD_SLUG) {
        setSubmittedPoetry(null);
        setSubmitError('');
        formOpenedAtRef.current = Date.now();
      }
    };
    window.addEventListener('popstate', syncFromLocation);
    window.addEventListener('karyaku-route-change', syncFromLocation);
    return () => {
      window.removeEventListener('popstate', syncFromLocation);
      window.removeEventListener('karyaku-route-change', syncFromLocation);
    };
  }, []);

  useEffect(() => {
    if (isUploadPage) {
      document.title = 'Upload Puisi - Karyaku Korwilcam Purwodadi';
    } else if (selectedPoetry) {
      document.title = `${selectedPoetry.title} - ${selectedPoetry.author || 'Anonim'} - Puisi Korwilcam Purwodadi`;
    } else if (!activeSlug) {
      document.title = 'Puisi - Karyaku Korwilcam Purwodadi';
    } else if (!loading) {
      document.title = 'Puisi tidak ditemukan - Karyaku Korwilcam Purwodadi';
    }
  }, [isUploadPage, selectedPoetry, activeSlug, loading]);

  useEffect(() => {
    const el = poemScrollRef.current;
    if (!el) return;
    el.scrollTop = 0;
    updatePoemScrollState();
    const handleResize = () => updatePoemScrollState();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [selectedPoetry?.id]);

  // Tutup pratinjau gambar sampul dan reset status salin saat berpindah puisi.
  useEffect(() => {
    setIsCoverZoomed(false);
    setCopiedShareLink(false);
  }, [selectedPoetry?.id]);

  // Tutup lightbox gambar sampul dengan tombol Escape.
  useEffect(() => {
    if (!isCoverZoomed) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsCoverZoomed(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCoverZoomed]);

  const openPoetry = (item: PoetryItem) => {
    const slug = slugMap.get(item.id) || createPoetrySlug(item.title, item.author);
    const targetPath = `${POETRY_BASE_PATH}/${encodeURIComponent(slug)}`;
    window.history.pushState(
      { tab: 'karyaku-puisi', path: targetPath, poetrySlug: slug, fromPoetryList: true },
      '',
      targetPath
    );
    setActiveSlug(slug);
    document.title = `${item.title} - ${item.author || 'Anonim'} - Puisi Korwilcam Purwodadi`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openUploadPage = () => {
    const targetPath = `${POETRY_BASE_PATH}/${POETRY_UPLOAD_SLUG}`;
    window.history.pushState(
      { tab: 'karyaku-puisi', path: targetPath, fromPoetryList: true },
      '',
      targetPath
    );
    window.dispatchEvent(new CustomEvent('karyaku-route-change', { detail: { path: targetPath } }));
    setActiveSlug(POETRY_UPLOAD_SLUG);
    setSubmitError('');
    setSubmittedPoetry(null);
    formOpenedAtRef.current = Date.now();
    document.title = 'Upload Puisi - Karyaku Korwilcam Purwodadi';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const updateFormField = (field: keyof PoetrySubmitPayload, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (field === 'cover') setCoverPreviewError(false);
    if (submitError) setSubmitError('');
  };

  const resetPoetryForm = () => {
    setForm(createEmptyPoetryForm());
    setSubmittedPoetry(null);
    setSubmitError('');
    setCoverPreviewError(false);
    formOpenedAtRef.current = Date.now();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const showFormError = (message: string, fieldId?: string) => {
    setSubmitError(message);
    showToast(message, 'error');

    window.requestAnimationFrame(() => {
      if (fieldId) {
        const field = document.getElementById(fieldId) as
          | HTMLInputElement
          | HTMLTextAreaElement
          | null;
        if (field) {
          field.scrollIntoView({ behavior: 'smooth', block: 'center' });
          try {
            field.focus({ preventScroll: true });
          } catch {
            field.focus();
          }
          return;
        }
      }

      submitErrorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  };

  const handlePoetrySubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting) return;

    const author = form.author.trim();
    const year = form.year.trim();
    const contact = form.contact.trim();
    const title = form.title.trim();
    const content = form.content.replace(/\r\n/g, '\n').trim();
    const theme = form.theme.trim();
    const synopsis = form.synopsis.replace(/\r\n/g, '\n').trim();
    const cover = form.cover.trim();

    if (!author) return showFormError('Nama Penulis wajib diisi.', 'poetry-author');
    if (!year) return showFormError('Tahun Pembuatan wajib diisi.', 'poetry-year');
    if (!/^\d{4}$/.test(year) || Number(year) < 1900 || Number(year) > 2100) {
      return showFormError(
        'Tahun Pembuatan harus berupa 4 digit angka yang valid (contoh: 2026).',
        'poetry-year'
      );
    }
    if (!contact) return showFormError('Kontak Penulis wajib diisi.', 'poetry-contact');
    if (!title) return showFormError('Judul Puisi wajib diisi.', 'poetry-title');
    if (!content) return showFormError('Isi Puisi wajib diisi.', 'poetry-content');
    if (content.length < 10) {
      return showFormError('Isi Puisi minimal 10 karakter.', 'poetry-content');
    }
    if (!theme) return showFormError('Tema wajib diisi.', 'poetry-theme');

    const coverValidationError = validatePoetryCoverLink(cover);
    if (coverValidationError) return showFormError(coverValidationError, 'poetry-cover');

    setSubmitting(true);
    setSubmitError('');

    const payload: PoetrySubmitPayload = {
      author,
      year,
      contact,
      title,
      content,
      theme,
      synopsis,
      cover,
      elapsedMs: Date.now() - formOpenedAtRef.current,
    };

    try {
      const result = await submitPoetryToSheet(payload);
      if (result.success) {
        showToast(result.message || 'Puisi berhasil dikirim dan disimpan ke database!', 'success');
        setSubmittedPoetry(payload);
        loadPoetry(true, false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        showFormError(result.message);
      }
    } catch (err) {
      showFormError(
        err instanceof Error ? err.message : 'Terjadi kendala saat mengirim puisi. Silakan coba lagi.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const closePoetry = () => {
    if (submittedPoetry) {
      // Paksa tarik data terbaru agar puisi yang baru dikirim langsung tampil di daftar.
      loadPoetry(true, false);
    }
    if (window.history.state && window.history.state.fromPoetryList) {
      window.history.back();
      return;
    }
    const targetPath = POETRY_BASE_PATH;
    window.history.replaceState({ tab: 'karyaku-puisi', path: targetPath }, '', targetPath);
    setActiveSlug('');
    document.title = 'Puisi - Karyaku Korwilcam Purwodadi';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getPoetryShareUrl = (poem: PoetryItem): string => {
    const slug = slugMap.get(poem.id) || '';
    const origin =
      typeof window !== 'undefined' && window.location.origin
        ? window.location.origin
        : 'https://korwilcampurwodadi.web.id';
    return slug
      ? `${origin}/karyaku/puisi/${encodeURIComponent(slug)}`
      : `${origin}/karyaku/puisi`;
  };

  /** Ringkasan singkat 7 kata untuk pesan WhatsApp dan kartu pratinjau tautan. */
  const getPoetryShareSnippet = (poem: PoetryItem, wordLimit = 7): string => {
    const source = (poem.synopsis || poem.content || '').replace(/\s+/g, ' ').trim();
    if (!source) {
      return `Puisi "${poem.title}" karya ${poem.author || 'Anonim'}.`;
    }
    const words = source.split(' ');
    const snippet = words.slice(0, wordLimit).join(' ');
    return words.length > wordLimit ? `${snippet}…` : snippet;
  };

  const handleSharePoetryWhatsApp = () => {
    if (!selectedPoetry) return;

    const shareUrl = getPoetryShareUrl(selectedPoetry);
    const snippet = getPoetryShareSnippet(selectedPoetry);

    // Hangatkan cache gambar agar crawler WhatsApp cepat menampilkan sampul.
    if (selectedPoetry.cover) {
      const previewUrl = formatGoogleDriveImageUrl(selectedPoetry.cover, 640);
      if (previewUrl) {
        const warmup = new Image();
        warmup.src = previewUrl;
      }
    }

    const message = `*${selectedPoetry.title}*\n\n"${snippet}"\n\nBaca puisi selengkapnya di Portal Resmi Korwilcam Purwodadi:\n${shareUrl}`;
    window.open(
      `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleCopyPoetryLink = async () => {
    if (!selectedPoetry) return;

    const shareUrl = getPoetryShareUrl(selectedPoetry);
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShareLink(true);
      showToast('Tautan puisi berhasil disalin!', 'success');
      window.setTimeout(() => setCopiedShareLink(false), 2200);
    } catch {
      showToast('Gagal menyalin tautan. Silakan salin manual dari address bar.', 'error');
    }
  };

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return shuffledItems;
    return shuffledItems.filter((item) =>
      [item.title, item.author, item.theme, item.synopsis, item.year]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [shuffledItems, query]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / POETRY_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);

  // Kembali ke halaman pertama setiap kata kunci pencarian berubah.
  useEffect(() => {
    setCurrentPage(1);
  }, [query]);

  // Jaga agar halaman aktif tidak melebihi jumlah halaman yang tersedia.
  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const paginatedItems = useMemo(() => {
    const start = (safePage - 1) * POETRY_PER_PAGE;
    return filteredItems.slice(start, start + POETRY_PER_PAGE);
  }, [filteredItems, safePage]);

  const handlePageChange = (page: number) => {
    if (page < 1 || page > totalPages || page === safePage) return;
    setCurrentPage(page);
    const target = poetryListRef.current;
    if (target) {
      const top = target.getBoundingClientRect().top + window.scrollY - 96;
      window.scrollTo({ top, behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 380, behavior: 'smooth' });
    }
  };

  const getPageNumbers = (): (number | string)[] => {
    const pages: (number | string)[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (safePage > 3) pages.push('...');
      const start = Math.max(2, safePage - 1);
      const end = Math.min(totalPages - 1, safePage + 1);
      for (let i = start; i <= end; i++) pages.push(i);
      if (safePage < totalPages - 2) pages.push('...');
      pages.push(totalPages);
    }
    return pages;
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 pb-20">
      {/* Hero Banner Header */}
      <section className="relative bg-gradient-to-br from-[#1b56ce] via-[#2467ea] to-[#109de8] text-white pt-7 pb-14 px-4 sm:px-6 lg:px-8 xl:px-10 2xl:px-12 overflow-hidden shadow-md">
        <div className="absolute top-0 right-0 -mr-24 -mt-24 w-96 h-96 rounded-full bg-white/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -ml-24 -mb-24 w-96 h-96 rounded-full bg-sky-400/20 blur-3xl pointer-events-none" />

        <div className="w-full relative z-10">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-[10px] sm:text-[11px] font-bold tracking-wider uppercase mb-3">
            <Feather className="w-3 h-3" />
            Karyaku
          </span>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight leading-tight">
            Puisi
          </h1>
          <p className="mt-2 max-w-2xl text-xs sm:text-sm text-blue-50/90 leading-relaxed">
            Ruang karya sastra guru dan siswa Korwilcam Bidang Pendidikan Kecamatan Purwodadi.
          </p>
        </div>
      </section>

      {/* Main Content */}
      <section className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20 -mt-6 relative z-20">
        <div className="w-full bg-white rounded-3xl border border-slate-200/80 shadow-xl shadow-blue-900/5 overflow-hidden">
          {isUploadPage ? (
            /* ================= HALAMAN UPLOAD PUISI ================= */
            <div className="p-5 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={closePoetry}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 text-xs font-bold transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Kembali ke daftar puisi</span>
                </button>

                <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-100 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-blue-600">
                  <Feather className="w-3 h-3" />
                  Formulir Puisi
                </span>
              </div>

              {submittedPoetry ? (
                /* ---------- Tampilan Berhasil ---------- */
                <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50/60 px-4 py-8 sm:px-8 sm:py-10 text-center">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 shadow-inner">
                    <CheckCircle2 className="h-9 w-9" />
                  </div>

                  <h2 className="mt-4 text-xl sm:text-2xl font-black tracking-tight text-slate-900">
                    Puisi Berhasil Terkirim!
                  </h2>
                  <p className="mx-auto mt-1.5 max-w-lg text-xs sm:text-sm leading-relaxed text-slate-600">
                    Terima kasih, karya dari{' '}
                    <span className="font-bold text-slate-900">{submittedPoetry.author}</span> sudah
                    masuk ke database Karyaku Korwilcam Purwodadi.
                  </p>

                  <div className="mx-auto mt-5 max-w-lg space-y-2 rounded-xl border border-emerald-200/80 bg-white p-4 text-left text-xs sm:text-sm">
                    <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
                      <span className="text-slate-500">Judul Puisi</span>
                      <span className="text-right font-bold text-slate-900">{submittedPoetry.title}</span>
                    </div>
                    <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
                      <span className="text-slate-500">Tema</span>
                      <span className="text-right font-semibold text-blue-600">{submittedPoetry.theme}</span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-slate-500">Tahun Pembuatan</span>
                      <span className="font-semibold text-slate-900">{submittedPoetry.year}</span>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={resetPoetryForm}
                      className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-700 cursor-pointer"
                    >
                      <RotateCcw className="h-4 w-4" />
                      Upload Puisi Lain
                    </button>
                    <button
                      type="button"
                      onClick={closePoetry}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      Lihat Daftar Puisi
                    </button>
                  </div>
                </div>
              ) : (
                /* ---------- Form Upload ---------- */
                <>
                  <div className="mt-5">
                    <h2 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
                      Upload Puisi
                    </h2>
                    <p className="mt-1 max-w-2xl text-xs sm:text-sm leading-relaxed text-slate-500">
                      Lengkapi formulir di bawah ini. Data puisi akan langsung tersimpan ke database
                      resmi Karyaku Korwilcam Bidang Pendidikan Kecamatan Purwodadi.
                    </p>
                  </div>

                  {!gasConfigured && (
                    <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>
                        Form upload belum terhubung ke server Google Apps Script. Hubungi admin untuk
                        mengaktifkannya.
                      </span>
                    </div>
                  )}

                  {submitError && (
                    <div
                      ref={submitErrorRef}
                      className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{submitError}</span>
                    </div>
                  )}

                  <form
                    onSubmit={handlePoetrySubmit}
                    className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2"
                  >
                    <PoetryFormField label="Nama Penulis" required>
                      <input
                        id="poetry-author"
                        type="text"
                        value={form.author}
                        onChange={(e) => updateFormField('author', e.target.value)}
                        maxLength={120}
                        placeholder="Nama lengkap penulis"
                        className={FORM_INPUT_CLASS}
                        autoComplete="name"
                        required
                      />
                    </PoetryFormField>

                    <PoetryFormField label="Tahun Pembuatan" required>
                      <input
                        id="poetry-year"
                        type="number"
                        inputMode="numeric"
                        value={form.year}
                        onChange={(e) => updateFormField('year', e.target.value)}
                        min={1900}
                        max={2100}
                        placeholder="Contoh: 2026"
                        className={FORM_INPUT_CLASS}
                        required
                      />
                    </PoetryFormField>

                    <PoetryFormField
                      label="Kontak Penulis"
                      required
                      hint="Nomor WhatsApp, email, atau tautan media sosial penulis."
                      className="sm:col-span-2"
                    >
                      <input
                        id="poetry-contact"
                        type="text"
                        value={form.contact}
                        onChange={(e) => updateFormField('contact', e.target.value)}
                        maxLength={160}
                        placeholder="Contoh: 0812xxxxxxx atau nama@email.com"
                        className={FORM_INPUT_CLASS}
                        required
                      />
                    </PoetryFormField>

                    <PoetryFormField label="Judul Puisi" required className="sm:col-span-2">
                      <input
                        id="poetry-title"
                        type="text"
                        value={form.title}
                        onChange={(e) => updateFormField('title', e.target.value)}
                        maxLength={200}
                        placeholder="Judul puisi"
                        className={FORM_INPUT_CLASS}
                        required
                      />
                    </PoetryFormField>

                    <PoetryFormField
                      label="Isi Puisi"
                      required
                      hint={`${form.content.length.toLocaleString('id-ID')} karakter`}
                      className="sm:col-span-2"
                    >
                      <textarea
                        id="poetry-content"
                        value={form.content}
                        onChange={(e) => updateFormField('content', e.target.value)}
                        rows={11}
                        maxLength={20000}
                        placeholder="Tulis isi puisi di sini..."
                        className={`${FORM_INPUT_CLASS} resize-y leading-relaxed`}
                        required
                      />
                    </PoetryFormField>

                    <PoetryFormField
                      label="Tema"
                      required
                      hint="Contoh: Pendidikan, Alam, Persahabatan, Ibu."
                    >
                      <input
                        id="poetry-theme"
                        type="text"
                        value={form.theme}
                        onChange={(e) => updateFormField('theme', e.target.value)}
                        maxLength={120}
                        placeholder="Tema puisi"
                        className={FORM_INPUT_CLASS}
                        required
                      />
                    </PoetryFormField>

                    <PoetryFormField label="Sinopsis" hint="Ringkasan singkat isi puisi (opsional).">
                      <textarea
                        id="poetry-synopsis"
                        value={form.synopsis}
                        onChange={(e) => updateFormField('synopsis', e.target.value)}
                        rows={3}
                        maxLength={3000}
                        placeholder="Ringkasan puisi..."
                        className={`${FORM_INPUT_CLASS} resize-y leading-relaxed`}
                      />
                    </PoetryFormField>

                    <PoetryFormField
                      label="Gambar Sampul"
                      hint='Tempel link file gambar dari Google Drive (bukan link folder). Pastikan akses file diatur ke "Siapa saja yang memiliki tautan".'
                      className="sm:col-span-2"
                    >
                      <div className="relative">
                        <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          id="poetry-cover"
                          type="url"
                          value={form.cover}
                          onChange={(e) => updateFormField('cover', e.target.value)}
                          maxLength={500}
                          placeholder="https://drive.google.com/file/d/xxxxxxxx/view?usp=sharing"
                          className={`${FORM_INPUT_CLASS} pl-9`}
                        />
                      </div>

                      {coverPreview && !coverPreviewError && (
                        <div className="mt-3 aspect-[16/9] w-full max-w-sm overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                          <img
                            src={coverPreview}
                            alt="Pratinjau sampul puisi"
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                            onError={() => setCoverPreviewError(true)}
                          />
                        </div>
                      )}

                      {coverPreview && coverPreviewError && (
                        <div className="mt-2 flex items-start gap-1.5 text-[11px] font-semibold text-amber-600">
                          <ImageIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span>
                            Pratinjau tidak dapat dimuat. Pastikan file gambar sudah dibagikan ke
                            "Siapa saja yang memiliki tautan".
                          </span>
                        </div>
                      )}
                    </PoetryFormField>

                    <div className="flex flex-col gap-3 pt-1 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
                      {submitError ? (
                        <p className="flex max-w-md items-start gap-2 text-[11px] font-semibold leading-relaxed text-rose-600">
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                          <span>{submitError}</span>
                        </p>
                      ) : (
                        <p className="flex max-w-md items-start gap-2 text-[11px] leading-relaxed text-slate-500">
                          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                          <span>Pastikan puisi merupakan karya sendiri dan tidak melanggar hak cipta.</span>
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={submitting || !gasConfigured}
                        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                      >
                        {submitting ? (
                          <RefreshCw className="h-4 w-4 animate-spin" />
                        ) : (
                          <Send className="h-4 w-4" />
                        )}
                        <span>{submitting ? 'Mengirim...' : 'Kirim Puisi'}</span>
                      </button>
                    </div>
                  </form>
                </>
              )}
            </div>
          ) : activeSlug ? (
            selectedPoetry ? (
            /* ================= DETAIL PUISI ================= */
            <div className="p-5 sm:p-8">
              <button
                type="button"
                onClick={closePoetry}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 text-xs font-bold transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Kembali ke daftar puisi</span>
              </button>

              <div className="mt-5 grid grid-cols-1 lg:grid-cols-[340px_minmax(0,1fr)] xl:grid-cols-[380px_minmax(0,1fr)] gap-6 lg:gap-8">
                {/* Cover, identitas penulis & sinopsis */}
                <div className="space-y-4">
                  <div
                    role={selectedPoetry.cover ? 'button' : undefined}
                    tabIndex={selectedPoetry.cover ? 0 : undefined}
                    onClick={() => {
                      if (selectedPoetry.cover) setIsCoverZoomed(true);
                    }}
                    onKeyDown={(event) => {
                      if (
                        selectedPoetry.cover &&
                        (event.key === 'Enter' || event.key === ' ')
                      ) {
                        event.preventDefault();
                        setIsCoverZoomed(true);
                      }
                    }}
                    title={
                      selectedPoetry.cover ? 'Klik untuk memperbesar gambar sampul' : undefined
                    }
                    aria-label={
                      selectedPoetry.cover
                        ? `Perbesar gambar sampul puisi ${selectedPoetry.title}`
                        : undefined
                    }
                    className={`group relative overflow-hidden rounded-2xl border border-slate-200 shadow-md shadow-blue-900/5 focus:outline-hidden ${
                      selectedPoetry.cover
                        ? 'cursor-zoom-in focus:ring-2 focus:ring-blue-500/40'
                        : ''
                    }`}
                  >
                    <PoetryCover item={selectedPoetry} className="w-full aspect-[16/9]" />
                  </div>

                  <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-4 space-y-3">
                    <div className="flex items-start gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-white border border-blue-200 flex items-center justify-center shrink-0">
                        <User className="w-4 h-4 text-blue-600" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-blue-500">Penulis</p>
                        <p className="text-sm font-bold text-slate-900 break-words">
                          {selectedPoetry.author || 'Anonim'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-white border border-blue-200 flex items-center justify-center shrink-0">
                        <Calendar className="w-4 h-4 text-blue-600" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-blue-500">Tahun Pembuatan</p>
                        <p className="text-sm font-bold text-slate-900">
                          {selectedPoetry.year || '-'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-white border border-blue-200 flex items-center justify-center shrink-0">
                        <Feather className="w-4 h-4 text-blue-600" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-blue-500">Tema</p>
                        <p className="text-sm font-bold text-slate-900 break-words">
                          {selectedPoetry.theme || '-'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-white border border-blue-200 flex items-center justify-center shrink-0">
                        <Phone className="w-4 h-4 text-blue-600" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-blue-500">Kontak Penulis</p>
                        <p className="text-xs font-semibold text-slate-700">
                          {renderContact(selectedPoetry.contact)}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                      Sinopsis
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                      {selectedPoetry.synopsis || 'Belum ada sinopsis untuk puisi ini.'}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Bagikan puisi
                    </span>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={handleSharePoetryWhatsApp}
                        title="Bagikan ke WhatsApp"
                        aria-label="Bagikan puisi ke WhatsApp"
                        className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-[#25D366] text-white shadow-sm transition-all hover:bg-[#1ebe5b] hover:shadow-md active:scale-95"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          fill="currentColor"
                          aria-hidden="true"
                          className="h-5 w-5"
                        >
                          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z" />
                        </svg>
                      </button>

                      <button
                        type="button"
                        onClick={handleCopyPoetryLink}
                        title={copiedShareLink ? 'Tautan tersalin' : 'Salin tautan puisi'}
                        aria-label="Salin tautan puisi"
                        className={`flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border shadow-sm transition-all active:scale-95 ${
                          copiedShareLink
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-600'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-600'
                        }`}
                      >
                        {copiedShareLink ? (
                          <Check className="h-5 w-5" />
                        ) : (
                          <Link2 className="h-5 w-5" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Judul & isi puisi */}
                <div className="min-w-0 space-y-5">
                  <div>
                    {selectedPoetry.theme && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-600 text-white text-[10px] sm:text-[11px] font-bold shadow-sm mb-2.5">
                        <Feather className="w-3 h-3" />
                        {selectedPoetry.theme}
                      </span>
                    )}
                    <h2 className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight text-slate-900 leading-tight">
                      {selectedPoetry.title}
                    </h2>
                    <p className="mt-1.5 text-xs sm:text-sm text-slate-500 font-medium">
                      Karya {selectedPoetry.author || 'Anonim'}
                      {selectedPoetry.year ? ` • ${selectedPoetry.year}` : ''}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-blue-100 bg-gradient-to-b from-blue-50/70 to-white p-5 sm:p-8">
                    <div className="flex items-center justify-between gap-3 mb-4">
                      <div className="flex items-center gap-2 text-blue-700 font-bold text-[11px] uppercase tracking-wider">
                        <Quote className="w-4 h-4" />
                        <span>Isi Puisi</span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => scrollPoem('up')}
                          disabled={!canScrollPoemUp}
                          aria-label="Gulir isi puisi ke atas"
                          title="Gulir ke atas"
                          className="w-8 h-8 rounded-full bg-white border border-blue-200 text-blue-600 hover:bg-blue-50 hover:border-blue-300 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-colors shadow-2xs cursor-pointer"
                        >
                          <ChevronUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => scrollPoem('down')}
                          disabled={!canScrollPoemDown}
                          aria-label="Gulir isi puisi ke bawah"
                          title="Gulir ke bawah"
                          className="w-8 h-8 rounded-full bg-white border border-blue-200 text-blue-600 hover:bg-blue-50 hover:border-blue-300 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-colors shadow-2xs cursor-pointer"
                        >
                          <ChevronDown className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div
                      ref={poemScrollRef}
                      onScroll={updatePoemScrollState}
                      tabIndex={0}
                      role="region"
                      aria-label="Isi puisi"
                      className="poetry-scroll max-h-[420px] sm:max-h-[520px] lg:max-h-[560px] overflow-y-auto overscroll-contain scroll-smooth pr-2 sm:pr-3 whitespace-pre-line font-serif text-[15px] sm:text-base leading-loose text-slate-800 rounded-lg focus:outline-hidden focus-visible:ring-2 focus-visible:ring-blue-400/60"
                    >
                      {selectedPoetry.content || 'Isi puisi belum tersedia.'}
                    </div>

                    {(canScrollPoemUp || canScrollPoemDown) && (
                      <p className="mt-3 text-[10px] sm:text-[11px] text-slate-400 flex items-center gap-1.5">
                        <ChevronDown className="w-3 h-3 shrink-0" />
                        <span>Gunakan tombol panah atau scroll di dalam kotak untuk membaca seluruh puisi.</span>
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
            ) : loading ? (
              <div className="min-h-[360px] flex items-center justify-center p-6">
                <PageLoader message="Memuat puisi" />
              </div>
            ) : (
              <div className="p-5 sm:p-8">
                <button
                  type="button"
                  onClick={closePoetry}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 text-xs font-bold transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Kembali ke daftar puisi</span>
                </button>

                <div className="py-14 text-center">
                  <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-50 border border-amber-100 flex items-center justify-center mb-4">
                    <AlertCircle className="w-6 h-6 text-amber-500" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">
                    {error ? 'Data puisi belum dapat dimuat' : 'Puisi tidak ditemukan'}
                  </h3>
                  <p className="mt-1.5 text-xs sm:text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
                    {error ||
                      'Tautan puisi mungkin sudah berubah atau karya tersebut belum tersedia. Silakan kembali ke daftar puisi.'}
                  </p>
                  {error ? (
                    <button
                      type="button"
                      onClick={() => loadPoetry(true)}
                      className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Coba Lagi
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={closePoetry}
                      className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      Lihat Semua Puisi
                    </button>
                  )}
                </div>
              </div>
            )
          ) : (
            /* ================= DAFTAR PUISI ================= */
            <div className="p-5 sm:p-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-100">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                    <Feather className="w-4 h-4 text-blue-600" />
                    Koleksi Puisi
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {items.length > 0
                      ? `${items.length} puisi telah dipublikasikan`
                      : 'Kumpulan puisi karya pendidik dan peserta didik'}
                  </p>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={openUploadPage}
                    aria-label="Buka halaman upload puisi"
                    title="Upload puisi"
                    className="w-10 h-10 shrink-0 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-600 flex items-center justify-center shadow-sm transition-all cursor-pointer"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => loadPoetry(true, false, true)}
                    disabled={loading || refreshing}
                    aria-label="Perbarui data puisi dari spreadsheet"
                    title="Perbarui data puisi"
                    className="w-10 h-10 shrink-0 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center shadow-sm transition-all cursor-pointer"
                  >
                    <RefreshCw className={`w-4 h-4 ${loading || refreshing ? 'animate-spin' : ''}`} />
                  </button>

                  <div className="relative flex-1 sm:flex-none sm:w-72 lg:w-80">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Cari judul, penulis, atau tema..."
                      className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 focus:bg-white transition-all"
                    />
                    {query && (
                      <button
                        type="button"
                        onClick={() => setQuery('')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-0.5 transition-colors"
                        aria-label="Hapus pencarian"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {error && items.length > 0 && (
                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-700 flex items-start gap-2">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {loading ? (
                <div className="min-h-[320px] flex items-center justify-center py-8">
                  <PageLoader message="Memuat puisi" />
                </div>
              ) : error && items.length === 0 ? (
                <div className="py-12 text-center">
                  <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-50 border border-amber-100 flex items-center justify-center mb-4">
                    <AlertCircle className="w-6 h-6 text-amber-500" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">Data puisi belum dapat dimuat</h3>
                  <p className="mt-1.5 text-xs sm:text-sm text-slate-500 max-w-lg mx-auto leading-relaxed">
                    {error}
                  </p>
                  <button
                    type="button"
                    onClick={() => loadPoetry(true)}
                    className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Coba Lagi
                  </button>
                </div>
              ) : filteredItems.length > 0 ? (
                <>
                  <div
                    ref={poetryListRef}
                    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5 pt-5 scroll-mt-24"
                  >
                    {paginatedItems.map((item) => (
                      <article
                        key={item.id}
                        onClick={() => openPoetry(item)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            openPoetry(item);
                          }
                        }}
                        role="button"
                        tabIndex={0}
                        className="group bg-white rounded-2xl sm:rounded-3xl overflow-hidden border border-blue-100/90 shadow-sm shadow-slate-200/50 hover:shadow-xl hover:shadow-blue-500/15 hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-blue-500/40"
                      >
                        <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100">
                          <PoetryCover item={item} className="w-full h-full" />

                          {item.theme && (
                            <div className="absolute top-2.5 left-2.5 z-10">
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] sm:text-[11px] font-bold bg-[#1d64ec] text-white shadow-md shadow-blue-900/30 backdrop-blur-xs">
                                <Feather className="w-3 h-3 text-white" />
                                <span>{item.theme}</span>
                              </span>
                            </div>
                          )}

                          {item.year && (
                            <div className="absolute top-2.5 right-2.5 z-10">
                              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold bg-white/90 text-slate-700 shadow-sm backdrop-blur-xs">
                                <Calendar className="w-3 h-3 text-blue-600" />
                                <span>{item.year}</span>
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between space-y-3">
                          <div className="space-y-2">
                            <h3 className="font-bold text-slate-900 text-sm leading-snug group-hover:text-blue-600 transition-colors line-clamp-2 min-h-[2.5rem]">
                              {item.title}
                            </h3>

                            <p className="text-[11px] sm:text-xs text-slate-500 leading-relaxed line-clamp-2">
                              {item.synopsis || item.content || 'Puisi karya ' + (item.author || 'Anonim')}
                            </p>
                          </div>

                          <div className="pt-2.5 flex items-center justify-between gap-2 border-t border-slate-100">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center shrink-0 border border-blue-200/60 shadow-2xs">
                                <User className="w-3 h-3 text-blue-600" />
                              </div>
                              <span className="text-[11px] font-bold text-slate-700 truncate max-w-[85px] sm:max-w-[110px]">
                                {item.author || 'Anonim'}
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openPoetry(item);
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-bold text-[11px] shadow-sm hover:shadow-md active:scale-95 transition-all shrink-0 cursor-pointer"
                            >
                              <span>Baca</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>

                  <div className="mt-5 flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs font-medium text-slate-500">
                      Menampilkan{' '}
                      <span className="font-bold text-slate-800">
                        {(safePage - 1) * POETRY_PER_PAGE + 1} -{' '}
                        {Math.min(safePage * POETRY_PER_PAGE, filteredItems.length)}
                      </span>{' '}
                      dari <span className="font-bold text-slate-800">{filteredItems.length}</span>{' '}
                      puisi
                      {query && (
                        <>
                          {' '}
                          untuk pencarian
                          <span className="font-bold text-slate-700"> “{query}”</span>
                        </>
                      )}{' '}
                      (halaman <span className="font-bold text-blue-600">{safePage}</span>/
                      {totalPages})
                    </p>

                    {totalPages > 1 && (
                      <div className="flex flex-wrap items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handlePageChange(1)}
                          disabled={safePage === 1}
                          className="cursor-pointer rounded-xl border border-slate-200 bg-white p-2 text-slate-600 shadow-2xs transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-30"
                          title="Halaman Pertama"
                          aria-label="Halaman pertama"
                        >
                          <ChevronsLeft className="h-4 w-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handlePageChange(safePage - 1)}
                          disabled={safePage === 1}
                          className="flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-30"
                          title="Halaman Sebelumnya"
                          aria-label="Halaman sebelumnya"
                        >
                          <ChevronLeft className="h-4 w-4" />
                          <span className="hidden sm:inline">Sebelumnya</span>
                        </button>

                        {getPageNumbers().map((page, index) =>
                          typeof page === 'number' ? (
                            <button
                              key={index}
                              type="button"
                              onClick={() => handlePageChange(page)}
                              aria-current={safePage === page ? 'page' : undefined}
                              className={`h-9 w-9 cursor-pointer rounded-xl text-xs font-bold transition-all ${
                                safePage === page
                                  ? 'scale-105 bg-blue-600 font-extrabold text-white shadow-md shadow-blue-600/30'
                                  : 'border border-slate-200 bg-white text-slate-700 shadow-2xs hover:bg-slate-100'
                              }`}
                            >
                              {page}
                            </button>
                          ) : (
                            <span
                              key={index}
                              className="w-6 select-none text-center text-xs font-bold text-slate-400"
                            >
                              {page}
                            </span>
                          )
                        )}

                        <button
                          type="button"
                          onClick={() => handlePageChange(safePage + 1)}
                          disabled={safePage === totalPages}
                          className="flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-30"
                          title="Halaman Selanjutnya"
                          aria-label="Halaman selanjutnya"
                        >
                          <span className="hidden sm:inline">Selanjutnya</span>
                          <ChevronRight className="h-4 w-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handlePageChange(totalPages)}
                          disabled={safePage === totalPages}
                          className="cursor-pointer rounded-xl border border-slate-200 bg-white p-2 text-slate-600 shadow-2xs transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-30"
                          title="Halaman Terakhir"
                          aria-label="Halaman terakhir"
                        >
                          <ChevronsRight className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="py-14 text-center">
                  <div className="mx-auto w-14 h-14 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center mb-4">
                    <Feather className="w-6 h-6 text-blue-500" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">
                    {items.length === 0 ? 'Belum ada konten puisi' : 'Puisi tidak ditemukan'}
                  </h3>
                  <p className="mt-1.5 text-xs sm:text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
                    {items.length === 0
                      ? 'Karya puisi akan ditampilkan di sini setelah data tersedia pada spreadsheet.'
                      : 'Coba gunakan kata kunci lain atau hapus pencarian untuk melihat seluruh puisi.'}
                  </p>
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      Hapus Pencarian
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Lightbox / Modal Perbesar Gambar Sampul Puisi */}
      {isCoverZoomed && selectedPoetry?.cover && (
        <div
          className="fixed inset-0 z-[100] flex flex-col justify-between bg-black/90 p-4 backdrop-blur-md animate-in fade-in duration-200 sm:p-6"
          onClick={() => setIsCoverZoomed(false)}
          role="dialog"
          aria-modal="true"
          aria-label={`Gambar sampul puisi ${selectedPoetry.title}`}
        >
          {/* Top Bar Lightbox */}
          <div
            className="z-10 flex w-full items-center justify-between gap-4 border-b border-white/10 pb-3 text-white"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="min-w-0 pr-4">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-amber-400">
                Gambar Sampul Puisi
              </span>
              <h4 className="truncate text-sm font-bold text-slate-100 sm:text-base">
                {selectedPoetry.title}
              </h4>
            </div>

            <button
              type="button"
              onClick={() => setIsCoverZoomed(false)}
              className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
              title="Tutup (Esc)"
              aria-label="Tutup pratinjau gambar"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Center Enlarged Image */}
          <div
            className="flex flex-1 items-center justify-center overflow-hidden p-2 sm:p-4"
            onClick={() => setIsCoverZoomed(false)}
          >
            <img
              src={
                formatGoogleDriveImageUrl(selectedPoetry.cover, 2400) || selectedPoetry.cover
              }
              alt={`Sampul puisi ${selectedPoetry.title}`}
              referrerPolicy="no-referrer"
              className="max-h-[82vh] max-w-full select-none rounded-xl object-contain shadow-2xl sm:rounded-2xl"
              onClick={(event) => event.stopPropagation()}
            />
          </div>

          {/* Bottom Hint */}
          <div
            className="py-1 text-center text-xs text-white/60"
            onClick={(event) => event.stopPropagation()}
          >
            Klik di mana saja atau tekan{' '}
            <kbd className="rounded bg-white/20 px-1.5 py-0.5 font-mono text-[10px] text-white">
              Esc
            </kbd>{' '}
            untuk menutup
          </div>
        </div>
      )}
    </div>
  );
};
