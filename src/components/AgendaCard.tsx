import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AulaAgendaBooking } from '../types';
import { formatIndonesianDate } from '../services/googleSheetService';
import { 
  CalendarDays, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Calendar, 
  User, 
  Building, 
  MapPin,
  ArrowRight,
  X
} from 'lucide-react';

export interface AgendaCardProps {
  agenda: AulaAgendaBooking;
  index?: number;
}

const MetaItem: React.FC<{
  icon: React.ReactNode;
  title?: string;
  children: React.ReactNode;
}> = ({ icon, title, children }) => (
  <div className="flex min-w-0 items-start gap-1.5" title={title}>
    <span className="mt-px shrink-0 text-blue-700">{icon}</span>
    <span className="min-w-0 text-[11px] font-semibold leading-snug text-slate-700">
      {children}
    </span>
  </div>
);

export const AgendaCard: React.FC<AgendaCardProps> = ({ agenda }) => {
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const isApproved = agenda.statusPersetujuan?.toLowerCase() === 'disetujui';
  const isRejected = agenda.statusPersetujuan?.toLowerCase() === 'ditolak';

  const statusClass = isApproved
    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
    : isRejected
    ? 'border-rose-200 bg-rose-50 text-rose-700'
    : 'border-amber-200 bg-amber-50 text-amber-700';

  const fullDate = formatIndonesianDate(agenda.tanggalPenggunaan);
  const hasNip = Boolean(agenda.nip && agenda.nip !== '-' && agenda.nip.length > 2);
  const createdAt = agenda.timestamp ? agenda.timestamp.split(' ')[0] : '';

  // Kunci scroll halaman & tutup dengan Esc saat modal detail terbuka.
  useEffect(() => {
    if (!isDetailOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsDetailOpen(false);
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isDetailOpen]);

  return (
    <>
      <div className="group relative flex flex-col overflow-hidden rounded-2xl border border-blue-200/80 bg-white shadow-xs transition-all duration-300 hover:-translate-y-0.5 hover:border-blue-400/80 hover:shadow-lg hover:shadow-blue-500/10">
        {/* Garis aksen biru di tepi atas */}
        <span
          className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-blue-700 via-blue-500 to-sky-400"
          aria-hidden="true"
        />

        <div className="relative space-y-2.5 p-4 pb-2">
          {/* Badge kategori & status */}
          <div className="flex items-start justify-between gap-2">
            <span className="inline-flex min-w-0 items-center gap-1.5 rounded-lg bg-gradient-to-br from-blue-700 to-blue-600 px-2.5 py-1 text-[10px] font-bold text-white shadow-sm">
              <CalendarDays className="h-3 w-3 shrink-0" />
              <span className="truncate">{agenda.kategori || 'Rapat Dinas'}</span>
            </span>

            <span className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${statusClass}`}>
              {isApproved ? (
                <CheckCircle2 className="h-3 w-3 text-emerald-600" />
              ) : isRejected ? (
                <XCircle className="h-3 w-3 text-rose-600" />
              ) : (
                <Clock className="h-3 w-3 text-amber-600" />
              )}
              <span>{agenda.statusPersetujuan || 'Disetujui'}</span>
            </span>
          </div>

          {/* Judul kegiatan */}
          <h4
            className="line-clamp-2 text-[15px] font-extrabold leading-snug text-slate-900 transition-colors duration-200 group-hover:text-blue-700"
            title={agenda.keterangan}
          >
            {agenda.keterangan}
          </h4>

          {/* Grid informasi: kiri tanggal/PJ/instansi, kanan jam/lokasi */}
          <div className="grid grid-cols-2 gap-0 border-t border-slate-100 pt-2.5">
            <div className="space-y-1.5 border-r border-slate-200/80 pr-3">
              <MetaItem icon={<Calendar className="h-3.5 w-3.5" />} title={fullDate}>
                <span className="line-clamp-2">{fullDate}</span>
              </MetaItem>

              <MetaItem
                icon={<User className="h-3.5 w-3.5" />}
                title={hasNip ? `${agenda.namaPJ} • NIP ${agenda.nip}` : agenda.namaPJ}
              >
                <span className="line-clamp-2">{agenda.namaPJ}</span>
                {hasNip && (
                  <span className="ml-1 text-[10px] font-medium text-slate-400">
                    • NIP {agenda.nip}
                  </span>
                )}
              </MetaItem>

              <MetaItem icon={<Building className="h-3.5 w-3.5" />} title={agenda.organisasi}>
                <span className="line-clamp-2">{agenda.organisasi}</span>
              </MetaItem>
            </div>

            <div className="space-y-1.5 pl-3">
              <MetaItem icon={<Clock className="h-3.5 w-3.5" />} title={`${agenda.jamPemakaian} WIB`}>
                <span>{agenda.jamPemakaian} WIB</span>
              </MetaItem>

              <MetaItem icon={<MapPin className="h-3.5 w-3.5" />} title="Aula Utama Kantor Korwilcam">
                <span className="line-clamp-2">Aula Utama Kantor Korwilcam</span>
              </MetaItem>

              {createdAt && (
                <div className="pl-[22px] text-[10px] font-medium text-slate-400">
                  Dibuat {createdAt}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer bersih: label ringan di kiri, tombol Selengkapnya di kanan */}
        <div className="relative mt-auto flex items-center justify-between gap-3 border-t border-slate-100 bg-gradient-to-r from-blue-50/60 via-white to-amber-50/50 px-4 py-2.5">
          <span className="flex min-w-0 items-center gap-1.5 text-[10px] font-semibold text-slate-500">
            <CalendarDays className="h-3 w-3 shrink-0 text-blue-600" />
            <span className="truncate">Agenda Aula Korwilcam</span>
          </span>

          <button
            type="button"
            onClick={() => setIsDetailOpen(true)}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full bg-gradient-to-r from-amber-400 to-yellow-400 px-3.5 py-1.5 text-[11px] font-extrabold text-slate-900 shadow-md shadow-amber-500/20 transition-all duration-200 hover:from-amber-300 hover:to-yellow-300 hover:shadow-lg active:scale-95"
            aria-label={`Lihat detail agenda ${agenda.keterangan}`}
          >
            <span>Selengkapnya</span>
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>

        {/* Garis aksen biru-kuning penuh di dasar kartu (mengikuti sudut kartu) */}
        <span
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-blue-700 via-blue-500 to-amber-400"
          aria-hidden="true"
        />
      </div>

      {/* Modal detail agenda */}
      {isDetailOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/60 backdrop-blur-sm sm:items-center sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-label={`Detail agenda ${agenda.keterangan}`}
            onClick={() => setIsDetailOpen(false)}
          >
            <div
              className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-200 sm:rounded-3xl"
              onClick={(event) => event.stopPropagation()}
            >
              {/* Header modal */}
              <div className="relative overflow-hidden bg-gradient-to-br from-blue-700 via-blue-600 to-sky-500 px-5 pb-4 pt-5 text-white">
                <div className="flex items-start justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-2.5 py-1 text-[10px] font-bold backdrop-blur-sm">
                    <CalendarDays className="h-3 w-3" />
                    {agenda.kategori || 'Rapat Dinas'}
                  </span>

                  <button
                    type="button"
                    onClick={() => setIsDetailOpen(false)}
                    className="rounded-full bg-white/15 p-1.5 text-white transition-colors hover:bg-white/25"
                    aria-label="Tutup detail agenda"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <h3 className="mt-2.5 text-lg font-extrabold leading-snug">
                  {agenda.keterangan}
                </h3>

                <span className={`mt-2 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${statusClass}`}>
                  {isApproved ? (
                    <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                  ) : isRejected ? (
                    <XCircle className="h-3 w-3 text-rose-600" />
                  ) : (
                    <Clock className="h-3 w-3 text-amber-600" />
                  )}
                  {agenda.statusPersetujuan || 'Disetujui'}
                </span>
              </div>

              {/* Isi modal */}
              <div className="space-y-3 px-5 py-4">
                <DetailRow icon={<Calendar className="h-4 w-4" />} label="Tanggal Penggunaan" value={fullDate} />
                <DetailRow icon={<Clock className="h-4 w-4" />} label="Jam Pemakaian" value={`${agenda.jamPemakaian} WIB`} />
                <DetailRow icon={<User className="h-4 w-4" />} label="Nama PJ (Penanggung Jawab)" value={agenda.namaPJ} />
                {hasNip && <DetailRow icon={<User className="h-4 w-4" />} label="NIP" value={agenda.nip ?? '-'} />}
                <DetailRow icon={<Building className="h-4 w-4" />} label="Organisasi / Instansi" value={agenda.organisasi} />
                <DetailRow icon={<MapPin className="h-4 w-4" />} label="Lokasi" value="Aula Utama Kantor Korwilcam" />
                {createdAt && <DetailRow icon={<Calendar className="h-4 w-4" />} label="Tanggal Dibuat" value={createdAt} />}
              </div>

              <div className="border-t border-slate-100 px-5 py-3">
                <button
                  type="button"
                  onClick={() => setIsDetailOpen(false)}
                  className="w-full cursor-pointer rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white transition-colors hover:bg-slate-800"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

const DetailRow: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: string;
}> = ({ icon, label, value }) => (
  <div className="flex items-start gap-2.5">
    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
      {icon}
    </div>
    <div className="min-w-0">
      <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
        {label}
      </span>
      <span className="block text-xs font-semibold leading-relaxed text-slate-800">
        {value}
      </span>
    </div>
  </div>
);
