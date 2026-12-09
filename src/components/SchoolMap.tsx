import React, { useEffect, useRef } from 'react';
import * as L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { PURWODADI_CENTER, type SchoolMapPoint } from '../data/schoolMapPoints';
import type { School } from '../types';

export interface MapSchoolEntry {
  school: School;
  point: SchoolMapPoint;
}

export interface SchoolMapHandle {
  fitAll: () => void;
  flyTo: (lat: number, lng: number, zoom?: number) => void;
}

interface SchoolMapProps {
  entries: MapSchoolEntry[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onOpenDetail: (school: School) => void;
  onReady?: (handle: SchoolMapHandle) => void;
  className?: string;
}

const LEVEL_STYLE: Record<string, { fill: string; label: string }> = {
  SD: { fill: '#dc2626', label: 'SD' },
  TK: { fill: '#eab308', label: 'TK' },
  KB: { fill: '#16a34a', label: 'KB' },
};

function levelKey(level: string | undefined): string {
  const raw = String(level || '').trim().toUpperCase();
  if (raw.startsWith('SD')) return 'SD';
  if (raw.startsWith('TK')) return 'TK';
  if (raw.startsWith('KB')) return 'KB';
  if (raw.startsWith('PAUD')) return 'KB';
  return 'SD';
}

function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => {
    switch (ch) {
      case '&': return '&amp;';
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '"': return '&quot;';
      default: return '&#39;';
    }
  });
}

function precisionLabel(precision: SchoolMapPoint['precision']): string | null {
  if (precision === 'exact') return null;
  if (precision === 'village') return 'Perkiraan titik tengah desa';
  return 'Perkiraan pusat kecamatan';
}

function cellSizeForZoom(zoom: number): number {
  if (zoom <= 10) return 0.16;
  if (zoom === 11) return 0.05;
  if (zoom === 12) return 0.015;
  if (zoom === 13) return 0.012;
  if (zoom === 14) return 0.006;
  return 0;
}

/** Apakah isi kolom N berupa tautan lokasi yang bisa dibuka sebagai peta? */
function isMapLink(value: string | undefined): boolean {
  if (!value) return false;
  const text = value.trim();
  if (!/^https?:\/\//i.test(text)) return false;
  return /(^|\.)google\.[a-z.]+\/maps|maps\.google\.|maps\.app\.goo\.gl|goo\.gl\/maps|share\.google|(^|\.)bing\.com\/maps|maps\.bing\.com|\/maps\?/i.test(
    text
  );
}

function popupHtml(entry: MapSchoolEntry): string {
  const s = entry.school;
  const style = LEVEL_STYLE[levelKey(s.level)] || LEVEL_STYLE.SD;
  const note = precisionLabel(entry.point.precision);
  const liveLink = (s.coordinates || s.titikKoordinat || '').trim();
  // Tombol Google Maps mengikuti link kolom N bila tautannya memang tautan peta.
  const mapsUrl = isMapLink(liveLink)
    ? liveLink
    : `https://www.google.com/maps/search/?api=1&query=${entry.point.lat},${entry.point.lng}`;

  return `
    <div class="school-map-popup">
      <div class="school-map-popup__head">
        <span class="school-map-popup__dot" style="background:${style.fill}"></span>
        <span class="school-map-popup__badge">${escapeHtml(style.label)}${s.status ? ` • ${escapeHtml(s.status)}` : ''}</span>
        ${s.akreditasi ? `<span class="school-map-popup__badge school-map-popup__badge--soft">Akreditasi ${escapeHtml(s.akreditasi)}</span>` : ''}
      </div>
      <h3 class="school-map-popup__title">${escapeHtml(s.name)}</h3>
      <p class="school-map-popup__meta">
        ${s.npsn ? `<span>NPSN ${escapeHtml(s.npsn)}</span>` : ''}
        ${s.desa ? `<span>${escapeHtml(s.desa)}</span>` : ''}
      </p>
      ${s.address ? `<p class="school-map-popup__address">${escapeHtml(s.address)}</p>` : ''}
      ${note ? `<p class="school-map-popup__note">≈ ${escapeHtml(note)}</p>` : ''}
      <div class="school-map-popup__actions">
        <button type="button" data-action="detail" class="school-map-popup__btn school-map-popup__btn--primary">Profil Sekolah</button>
        <a href="${mapsUrl}" target="_blank" rel="noopener noreferrer" class="school-map-popup__btn">Google Maps</a>
      </div>
    </div>
  `;
}

export const SchoolMap: React.FC<SchoolMapProps> = ({
  entries,
  selectedId,
  onSelect,
  onOpenDetail,
  onReady,
  className,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const markersRef = useRef<Map<string, L.CircleMarker>>(new Map());
  const renderRef = useRef<() => void>(() => {});
  const entriesRef = useRef(entries);
  const selectedRef = useRef<string | null>(selectedId);
  const pendingPopupRef = useRef<string | null>(null);
  const onSelectRef = useRef(onSelect);
  const onOpenDetailRef = useRef(onOpenDetail);

  entriesRef.current = entries;
  selectedRef.current = selectedId;
  onSelectRef.current = onSelect;
  onOpenDetailRef.current = onOpenDetail;

  // Inisialisasi peta (sekali)
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [PURWODADI_CENTER.lat, PURWODADI_CENTER.lng],
      zoom: 12,
      zoomControl: true,
      scrollWheelZoom: true,
      attributionControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
    }).addTo(map);

    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    const render = () => {
      const layer = layerRef.current;
      if (!layer) return;
      layer.clearLayers();
      markersRef.current.clear();

      const all = entriesRef.current;
      if (!all.length) return;

      const zoom = map.getZoom();
      const cell = cellSizeForZoom(zoom);
      const groups = new Map<string, MapSchoolEntry[]>();

      for (const entry of all) {
        if (cell <= 0) {
          groups.set(`single:${entry.school.id}`, [entry]);
          continue;
        }
        const key = `${Math.floor(entry.point.lat / cell)}:${Math.floor(entry.point.lng / cell)}`;
        const bucket = groups.get(key);
        if (bucket) bucket.push(entry);
        else groups.set(key, [entry]);
      }

      groups.forEach((group) => {
        if (group.length === 1) {
          const entry = group[0];
          const style = LEVEL_STYLE[levelKey(entry.school.level)] || LEVEL_STYLE.SD;
          const isSelected = selectedRef.current === entry.school.id;
          const approximate = entry.point.precision !== 'exact';

          const marker = L.circleMarker([entry.point.lat, entry.point.lng], {
            radius: isSelected ? 11 : 8,
            color: isSelected ? '#1d4ed8' : '#ffffff',
            weight: isSelected ? 3 : 2,
            fillColor: style.fill,
            fillOpacity: approximate ? 0.55 : 0.9,
            dashArray: approximate ? '4 3' : undefined,
          });

          marker.bindTooltip(
            `<strong>${escapeHtml(entry.school.name)}</strong>${entry.school.desa ? `<br/><span>${escapeHtml(entry.school.desa)}</span>` : ''}`,
            { direction: 'top', offset: [0, -8], className: 'school-map-tooltip' }
          );
          marker.bindPopup(popupHtml(entry), {
            maxWidth: 300,
            className: 'school-map-popup-wrapper',
            closeButton: true,
            autoPanPadding: [24, 24],
          });
          marker.on('click', () => onSelectRef.current(entry.school.id));
          marker.on('popupopen', (event: any) => {
            const element = event?.popup?.getElement();
            const button = element?.querySelector('[data-action="detail"]');
            if (button) {
              button.addEventListener('click', () => onOpenDetailRef.current(entry.school));
            }
          });

          marker.addTo(layer);
          markersRef.current.set(entry.school.id, marker);

          if (pendingPopupRef.current === entry.school.id) {
            pendingPopupRef.current = null;
            setTimeout(() => {
              if (mapRef.current) marker.openPopup();
            }, 260);
          }
          return;
        }

        const bounds = L.latLngBounds(group.map((item) => [item.point.lat, item.point.lng] as [number, number]));
        const count = group.length;
        const size = count >= 40 ? 58 : count >= 20 ? 52 : count >= 10 ? 46 : 42;
        const gradient =
          count >= 20
            ? 'linear-gradient(135deg,#1d4ed8,#109de8)'
            : count >= 10
              ? 'linear-gradient(135deg,#2467ea,#38a8f8)'
              : 'linear-gradient(135deg,#38a8f8,#7ec7fd)';

        const clusterIcon = L.divIcon({
          className: 'school-map-cluster',
          html: `<div class="school-map-cluster__inner" style="width:${size}px;height:${size}px;background:${gradient}">
                   <span>${count}</span>
                 </div>`,
          iconSize: [size, size],
          iconAnchor: [size / 2, size / 2],
        });

        const clusterMarker = L.marker(bounds.getCenter(), { icon: clusterIcon });
        clusterMarker.bindTooltip(`${count} sekolah di area ini — klik untuk memperbesar`, {
          direction: 'top',
          offset: [0, -(size / 2)],
          className: 'school-map-tooltip',
        });
        clusterMarker.on('click', () => {
          map.flyToBounds(bounds, { padding: [48, 48], maxZoom: 17, duration: 0.7 });
        });
        clusterMarker.addTo(layer);
      });
    };

    renderRef.current = render;
    map.on('zoomend', render);
    render();

    const handle: SchoolMapHandle = {
      fitAll: () => {
        const current = entriesRef.current;
        if (!current.length) {
          map.setView([PURWODADI_CENTER.lat, PURWODADI_CENTER.lng], 12);
          return;
        }
        const bounds = L.latLngBounds(current.map((item) => [item.point.lat, item.point.lng] as [number, number]));
        map.flyToBounds(bounds, { padding: [40, 40], maxZoom: 15, duration: 0.8 });
      },
      flyTo: (lat, lng, zoom = 17) => {
        map.flyTo([lat, lng], zoom, { duration: 0.8 });
      },
    };
    onReady?.(handle);

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    resizeObserver.observe(containerRef.current);

    const invalidateTimer = window.setTimeout(() => map.invalidateSize(), 250);

    return () => {
      window.clearTimeout(invalidateTimer);
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Render ulang saat daftar sekolah (hasil filter) berubah
  useEffect(() => {
    renderRef.current();
  }, [entries]);

  // Fokus ke sekolah terpilih
  useEffect(() => {
    if (!selectedId) return;
    const entry = entries.find((item) => item.school.id === selectedId);
    if (!entry) return;
    const map = mapRef.current;
    if (!map) return;

    // Perbarui penanda visual pada marker yang sudah tampil
    markersRef.current.forEach((marker, id) => {
      const active = id === selectedId;
      marker.setStyle({
        radius: active ? 11 : 8,
        weight: active ? 3 : 2,
        color: active ? '#1d4ed8' : '#ffffff',
      });
    });

    const marker = markersRef.current.get(selectedId);
    if (marker) {
      if (!map.getBounds().contains([entry.point.lat, entry.point.lng])) {
        map.panTo([entry.point.lat, entry.point.lng], { animate: true, duration: 0.5 });
      }
      if (!marker.isPopupOpen()) marker.openPopup();
      return;
    }

    pendingPopupRef.current = selectedId;
    map.flyTo([entry.point.lat, entry.point.lng], 16, { duration: 0.8 });
  }, [selectedId, entries]);

  return <div ref={containerRef} className={className} />;
};
