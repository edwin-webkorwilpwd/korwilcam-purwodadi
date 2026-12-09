import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { SchoolMap, type MapSchoolEntry, type SchoolMapHandle } from '../components/SchoolMap';
import {
  resolveSchoolPoint,
  currentSchoolMapUrl,
  PURWODADI_CENTER,
  type SchoolMapPoint,
} from '../data/schoolMapPoints';
import { resolveMapLink } from '../services/mapLinkResolver';
import type { School } from '../types';
import {
  Search,
  Filter,
  ChevronDown,
  Crosshair,
  Layers,
  Info,
  MapPin,
  Navigation,
  RotateCcw,
  School as SchoolIcon,
  X,
  Compass,
  Building2,
} from 'lucide-react';

const LEVEL_FILTERS = [
  { id: 'ALL', label: 'Semua Jenjang' },
  { id: 'SD', label: 'SD' },
  { id: 'TK', label: 'TK' },
  { id: 'KB', label: 'KB / PAUD' },
];

const LEVEL_DOT: Record<string, string> = {
  SD: 'bg-[#dc2626]',
  TK: 'bg-[#eab308]',
  KB: 'bg-[#16a34a]',
  PAUD: 'bg-[#16a34a]',
};

// Urutan daftar sekolah: SD lebih dahulu, lalu TK, lalu KB/PAUD.
const LEVEL_ORDER: Record<string, number> = {
  SD: 0,
  TK: 1,
  KB: 2,
  PAUD: 2,
};

function levelKey(level: string | undefined): string {
  const raw = String(level || '').trim().toUpperCase();
  if (raw.startsWith('SD')) return 'SD';
  if (raw.startsWith('TK')) return 'TK';
  if (raw.startsWith('KB')) return 'KB';
  if (raw.startsWith('PAUD')) return 'KB';
  return 'SD';
}

function desaLabel(desa: string | undefined): string {
  return (desa || '')
    .replace(/^(desa|kelurahan|kel\.?|dsn\.?|dusun)\s+/i, '')
    .replace(/\s*(kecamatan|kabupaten).*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function titleCase(value: string): string {
  return value
    .toLowerCase()
    .split(' ')
    .map((word) => (word ? word.charAt(0).toUpperCase() + word.slice(1) : word))
    .join(' ');
}

export const SchoolMapPage: React.FC = () => {
  const { schools, setSelectedSchool } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('ALL');
  const [selectedDesa, setSelectedDesa] = useState('ALL');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mapHandle, setMapHandle] = useState<SchoolMapHandle | null>(null);
  // Titik hasil penyelesaian tautan kolom N yang berubah (menggantikan tabel statis).
  const [livePoints, setLivePoints] = useState<Record<string, SchoolMapPoint>>({});
  const resolutionRef = useRef<{ started: Set<string>; latest: Map<string, string> }>({
    started: new Set(),
    latest: new Map(),
  });
  const aliveRef = useRef(true);
  const listRef = useRef<HTMLDivElement | null>(null);
  const hasFilterInteractionRef = useRef(false);

  useEffect(() => {
    document.title = 'Peta Persebaran Sekolah - Korwilcam Purwodadi';
  }, []);

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);

  // Selaraskan penanda dengan isi kolom N yang sedang aktif.
  // Bila tautan masih sama dengan yang tersimpan pada tabel statis, tidak ada
  // permintaan jaringan sama sekali. Bila admin mengganti tautan, koordinat
  // baru diselesaikan lewat /api/resolve-map lalu penanda dipindahkan.
  useEffect(() => {
    const pending: Array<{ id: string; url: string }> = [];
    const needsLive = new Set<string>();

    for (const school of schools) {
      const liveUrl = currentSchoolMapUrl(school);
      const storedUrl = resolveSchoolPoint(school)?.sourceUrl || '';
      if (!liveUrl || liveUrl === storedUrl) {
        // Tautan sudah sesuai data statis: batalkan hasil resolusi yang mungkin
        // masih berjalan agar tidak menimpa titik yang benar.
        resolutionRef.current.latest.delete(school.id);
        for (const token of resolutionRef.current.started) {
          if (token.startsWith(`${school.id}|`)) resolutionRef.current.started.delete(token);
        }
        continue;
      }

      needsLive.add(school.id);
      const token = `${school.id}|${liveUrl}`;
      if (resolutionRef.current.started.has(token)) continue;
      resolutionRef.current.started.add(token);
      resolutionRef.current.latest.set(school.id, liveUrl);
      pending.push({ id: school.id, url: liveUrl });
    }

    // Tautan yang kembali sama dengan data statis: buang hasil sementara.
    setLivePoints((prev) => {
      const staleIds = Object.keys(prev).filter((id) => !needsLive.has(id));
      if (!staleIds.length) return prev;
      const next = { ...prev };
      staleIds.forEach((id) => delete next[id]);
      return next;
    });

    if (!pending.length) return;

    const queue = [...pending];
    const worker = async () => {
      while (queue.length) {
        const job = queue.shift();
        if (!job) break;
        const result = await resolveMapLink(job.url);
        if (!aliveRef.current) continue;
        if (!result) {
          // Biarkan bisa dicoba lagi saat data sekolah disegarkan berikutnya.
          resolutionRef.current.started.delete(`${job.id}|${job.url}`);
          continue;
        }
        if (resolutionRef.current.latest.get(job.id) !== job.url) continue;
        setLivePoints((prev) => ({
          ...prev,
          [job.id]: { lat: result.lat, lng: result.lng, precision: 'exact', sourceUrl: job.url },
        }));
      }
    };

    void Promise.all([worker(), worker(), worker()]);
  }, [schools]);

  // Semua sekolah yang memiliki titik koordinat.
  // Sheet sumber memuat beberapa baris ganda (NPSN sama), jadi data dirapikan
  // agar satu sekolah hanya muncul satu kali di peta dan daftar.
  const allEntries = useMemo<MapSchoolEntry[]>(() => {
    const seen = new Set<string>();
    const entries: MapSchoolEntry[] = [];

    for (const school of schools) {
      const identity = String(school.npsn || school.id || school.name)
        .trim()
        .toLowerCase();
      if (!identity || seen.has(identity)) continue;
      seen.add(identity);

      const point = livePoints[school.id] || resolveSchoolPoint(school);
      if (point) entries.push({ school, point });
    }

    return entries;
  }, [schools, livePoints]);

  const desaOptions = useMemo(() => {
    const set = new Set<string>();
    allEntries.forEach((entry) => {
      const label = desaLabel(entry.school.desa);
      if (label) set.add(titleCase(label));
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'id'));
  }, [allEntries]);

  const filteredEntries = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const result = allEntries.filter((entry) => {
      const school = entry.school;
      const matchLevel =
        selectedLevel === 'ALL' ||
        (selectedLevel === 'KB'
          ? ['KB', 'PAUD'].includes(levelKey(school.level))
          : levelKey(school.level) === selectedLevel);

      const matchDesa =
        selectedDesa === 'ALL' ||
        titleCase(desaLabel(school.desa)) === selectedDesa;

      const matchQuery =
        !query ||
        school.name.toLowerCase().includes(query) ||
        (school.npsn || '').toLowerCase().includes(query) ||
        (school.desa || '').toLowerCase().includes(query) ||
        (school.address || '').toLowerCase().includes(query) ||
        (school.headmaster || '').toLowerCase().includes(query);

      return matchLevel && matchDesa && matchQuery;
    });

    // Urutkan: SD, TK, KB; di dalam jenjang yang sama diurutkan menurut nama.
    return result.sort((a, b) => {
      const levelDiff =
        (LEVEL_ORDER[levelKey(a.school.level)] ?? 3) -
        (LEVEL_ORDER[levelKey(b.school.level)] ?? 3);
      if (levelDiff !== 0) return levelDiff;
      return a.school.name.localeCompare(b.school.name, 'id');
    });
  }, [allEntries, searchQuery, selectedLevel, selectedDesa]);

  // Halaman peta hanya menampilkan sekolah yang lolos filter
  const mapEntries = useMemo<MapSchoolEntry[]>(() => {
    return filteredEntries;
  }, [filteredEntries]);

  useEffect(() => {
    if (selectedId && !filteredEntries.some((entry) => entry.school.id === selectedId)) {
      setSelectedId(null);
    }
  }, [filteredEntries, selectedId]);

  // Setiap kali filter diubah pengguna, arahkan peta ke kumpulan sekolah hasil filter.
  // Tampilan pertama dibiarkan tetap fokus ke pusat Kecamatan Purwodadi.
  useEffect(() => {
    if (!mapHandle || !hasFilterInteractionRef.current || !mapEntries.length) return;
    const timer = window.setTimeout(() => mapHandle.fitAll(), 220);
    return () => window.clearTimeout(timer);
  }, [mapHandle, mapEntries]);

  const stats = useMemo(() => {
    const total = allEntries.length;
    const exact = allEntries.filter((entry) => entry.point.precision === 'exact').length;
    return {
      total,
      exact,
      approximate: total - exact,
      desa: desaOptions.length,
    };
  }, [allEntries, desaOptions.length]);

  const handleSelectFromList = (school: School) => {
    setSelectedId(school.id);
  };

  const handleOpenDetail = (school: School) => {
    setSelectedSchool(school);
  };

  const markFilterInteraction = () => {
    hasFilterInteractionRef.current = true;
  };

  const resetFilters = () => {
    markFilterInteraction();
    setSearchQuery('');
    setSelectedLevel('ALL');
    setSelectedDesa('ALL');
    setSelectedId(null);
  };

  return (
    <div className="pb-20">
      {/* Header */}
      <section className="relative bg-gradient-to-r from-[#1b56ce] via-[#2467ea] to-[#109de8] text-white pt-6 pb-14 sm:pb-16 px-4 sm:px-6 lg:px-8 overflow-hidden">
        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_20%_20%,#ffffff_0%,transparent_45%)]" />
        <div className="max-w-6xl mx-auto relative z-10 space-y-3">
          <div className="text-center space-y-2 pt-1">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight drop-shadow-sm">
              Peta Persebaran Satuan Pendidikan
            </h1>
            <p className="text-blue-100 text-xs sm:text-sm max-w-2xl mx-auto leading-relaxed">
              Sebaran lokasi SD, TK, dan KB di Kecamatan Purwodadi, Kabupaten Grobogan.
            </p>
            <div className="w-12 h-1 bg-amber-400 rounded-full mx-auto mt-2 shadow-xs" />
          </div>
        </div>
      </section>

      <section className="w-full px-4 sm:px-6 lg:px-8 xl:px-10 -mt-8 sm:-mt-9 relative z-20 space-y-4">
        {/* Statistik ringkas */}
        <div className="max-w-6xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
          {[
            { label: 'Total Sekolah', value: stats.total, icon: SchoolIcon, tone: 'text-blue-600 bg-blue-50 border-blue-100' },
            { label: 'Titik Presisi', value: stats.exact, icon: Crosshair, tone: 'text-emerald-600 bg-emerald-50 border-emerald-100' },
            { label: 'Perkiraan Lokasi', value: stats.approximate, icon: Compass, tone: 'text-amber-600 bg-amber-50 border-amber-100' },
            { label: 'Desa / Kelurahan', value: stats.desa, icon: Building2, tone: 'text-indigo-600 bg-indigo-50 border-indigo-100' },
          ].map((item) => (
            <div
              key={item.label}
              className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-3 sm:p-4 flex items-center gap-3"
            >
              <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl border flex items-center justify-center shrink-0 ${item.tone}`}>
                <item.icon className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-lg sm:text-xl font-extrabold text-slate-800 leading-none">{item.value}</div>
                <div className="text-[10px] sm:text-[11px] text-slate-500 font-semibold mt-1 truncate">{item.label}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Kontrol filter */}
        <div className="max-w-6xl mx-auto bg-white rounded-2xl border border-slate-200/80 shadow-md shadow-blue-500/5 p-3 sm:p-4 space-y-3">
          <div className="flex flex-col lg:flex-row gap-2.5">
            <div className="flex items-center flex-1 bg-white rounded-full border border-slate-200 p-1.5 focus-within:ring-2 focus-within:ring-blue-500/30 focus-within:border-blue-500 transition-all gap-2">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 text-white flex items-center justify-center shrink-0">
                <Search className="w-3.5 h-3.5" />
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(event) => {
                  markFilterInteraction();
                  setSearchQuery(event.target.value);
                }}
                placeholder="Cari nama sekolah, NPSN, desa, atau alamat..."
                className="flex-1 min-w-0 px-1.5 py-1 bg-transparent text-slate-800 placeholder:text-slate-400 text-xs sm:text-sm font-medium outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    markFilterInteraction();
                    setSearchQuery('');
                  }}
                  className="p-1 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors shrink-0"
                  title="Hapus pencarian"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1 lg:flex-none">
                <select
                  value={selectedDesa}
                  onChange={(event) => {
                    markFilterInteraction();
                    setSelectedDesa(event.target.value);
                  }}
                  className="appearance-none w-full lg:w-52 pl-3 pr-8 py-2 rounded-full text-xs font-semibold bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                  aria-label="Filter desa atau kelurahan"
                >
                  <option value="ALL">Semua Desa / Kelurahan</option>
                  {desaOptions.map((desa) => (
                    <option key={desa} value={desa}>{desa}</option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              <button
                type="button"
                onClick={resetFilters}
                className="p-2 rounded-full bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 transition-colors shrink-0"
                title="Reset filter"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50/80 text-blue-700 font-bold text-[11px] border border-blue-200/70">
                <Filter className="w-3 h-3" />
                <span>Jenjang</span>
              </span>
              {LEVEL_FILTERS.map((level) => (
                <button
                  key={level.id}
                  type="button"
                  onClick={() => {
                    markFilterInteraction();
                    setSelectedLevel(level.id);
                  }}
                  className={`px-3 py-1 rounded-full text-xs transition-all cursor-pointer ${
                    selectedLevel === level.id
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20 font-bold'
                      : 'bg-blue-50/80 hover:bg-blue-100/80 text-blue-700 border border-blue-200/60 font-semibold'
                  }`}
                >
                  {level.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-slate-500">
                {filteredEntries.length} sekolah tampil
              </span>
              <button
                type="button"
                onClick={() => mapHandle?.fitAll()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-bold border border-slate-200 shadow-sm transition-colors"
                title="Tampilkan seluruh sekolah pada peta"
              >
                <Layers className="w-3.5 h-3.5 text-blue-600" />
                <span>Tampilkan Semua</span>
              </button>
            </div>
          </div>
        </div>

        {/* Peta + daftar sekolah */}
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_360px] gap-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-md shadow-blue-500/5 p-2.5 sm:p-3">
            <div className="relative rounded-xl overflow-hidden border border-slate-200">
              {schools.length === 0 ? (
                <div className="h-[420px] sm:h-[520px] flex flex-col items-center justify-center gap-2 text-slate-500 bg-slate-50">
                  <MapPin className="w-8 h-8 text-blue-500 animate-bounce" />
                  <p className="text-sm font-semibold">Memuat data sekolah…</p>
                </div>
              ) : (
                <SchoolMap
                  entries={mapEntries}
                  selectedId={selectedId}
                  onSelect={setSelectedId}
                  onOpenDetail={handleOpenDetail}
                  onReady={setMapHandle}
                  className="h-[420px] sm:h-[520px] lg:h-[620px] w-full z-0"
                />
              )}

              {/* Legenda */}
              <div className="absolute bottom-3 left-3 right-3 sm:right-auto z-[500] bg-white/95 backdrop-blur-md rounded-xl border border-slate-200 shadow-md px-3 py-2 sm:py-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 sm:block sm:space-y-1.5">
                <div className="hidden sm:block text-[10px] font-extrabold uppercase tracking-wide text-slate-500">Legenda</div>
                {[
                  { key: 'SD', label: 'SD' },
                  { key: 'TK', label: 'TK' },
                  { key: 'KB', label: 'KB' },
                ].map((item) => (
                  <div key={item.key} className="flex items-center gap-1.5 sm:gap-2 text-[11px] font-semibold text-slate-700">
                    <span className={`w-2.5 h-2.5 rounded-full ${LEVEL_DOT[item.key]} ring-2 ring-white shadow-sm`} />
                    <span>{item.label}</span>
                  </div>
                ))}
                <div className="flex items-center gap-1.5 sm:gap-2 text-[11px] font-semibold text-slate-700 sm:pt-1 sm:border-t sm:border-slate-200/80">
                  <span className="w-2.5 h-2.5 rounded-full border-2 border-dashed border-slate-400 bg-slate-200" />
                  <span>Perkiraan lokasi</span>
                </div>
              </div>

              {/* Tombol kembali ke fokus awal */}
              <button
                type="button"
                onClick={() => {
                  setSelectedId(null);
                  mapHandle?.flyTo(PURWODADI_CENTER.lat, PURWODADI_CENTER.lng, 12);
                }}
                className="absolute top-3 right-3 z-[500] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/95 backdrop-blur-md hover:bg-white text-slate-700 text-[11px] font-bold border border-slate-200 shadow-md transition-colors"
                title="Kembali ke fokus Kecamatan Purwodadi"
              >
                <Crosshair className="w-3.5 h-3.5 text-blue-600" />
                <span>Fokus Purwodadi</span>
              </button>
            </div>

            <p className="flex items-start gap-1.5 text-[11px] text-slate-500 leading-relaxed mt-2.5 px-1">
              <Info className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
              <span>
                Titik dengan garis putus-putus merupakan perkiraan lokasi (titik tengah desa atau pusat kecamatan)
                karena sekolah belum mencantumkan pin lokasi pada database.
              </span>
            </p>
          </div>

          {/* Daftar sekolah */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-md shadow-blue-500/5 flex flex-col overflow-hidden max-h-[520px] lg:max-h-[660px]">
            <div className="px-4 py-3 border-b border-slate-200/80 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center shrink-0">
                  <Navigation className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-slate-800 truncate">Daftar Sekolah</div>
                  <div className="text-[10px] text-slate-500 font-medium truncate">
                    Klik nama untuk zoom ke lokasi
                  </div>
                </div>
              </div>
            </div>

            <div ref={listRef} className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {filteredEntries.length === 0 && (
                <div className="p-6 text-center space-y-1.5">
                  <Search className="w-6 h-6 text-slate-300 mx-auto" />
                  <p className="text-xs font-semibold text-slate-500">Tidak ada sekolah yang cocok</p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-[11px] font-bold text-blue-600 hover:text-blue-700"
                  >
                    Reset filter
                  </button>
                </div>
              )}

              {filteredEntries.map((entry) => {
                const isActive = entry.school.id === selectedId;
                return (
                  <button
                    key={entry.school.id}
                    type="button"
                    onClick={() => handleSelectFromList(entry.school)}
                    className={`w-full text-left px-3.5 py-2.5 transition-colors flex items-start gap-2.5 cursor-pointer ${
                      isActive ? 'bg-blue-50/90' : 'hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`mt-1 w-2.5 h-2.5 rounded-full shrink-0 ring-2 ring-white shadow-sm ${
                        LEVEL_DOT[levelKey(entry.school.level)]
                      }`}
                    />
                    <span className="min-w-0 flex-1">
                      <span className={`block text-[12px] font-bold leading-snug ${isActive ? 'text-blue-700' : 'text-slate-800'}`}>
                        {entry.school.name}
                      </span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10px] text-slate-500 font-medium">
                        <span>{levelKey(entry.school.level)}</span>
                        {entry.school.desa && <span>• {titleCase(desaLabel(entry.school.desa))}</span>}
                        {entry.point.precision !== 'exact' && (
                          <span className="text-amber-600 font-semibold">• perkiraan</span>
                        )}
                      </span>
                    </span>
                    {isActive && <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
