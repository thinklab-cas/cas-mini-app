import { useQuery } from '@tanstack/react-query';
import type { OfficerDto } from '@cas/shared';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useMemo, useRef, useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MapContainer, Marker, TileLayer, useMap } from 'react-leaflet';
import { AppBar, Empty, ErrorState, Phone, Search, Skeleton } from '../components/ui';
import { api, assetUrl } from '../lib/api';
import { useHome } from '../lib/hooks';
import { useMe } from '../lib/useMe';
import { callPhone } from '../lib/zalo';

const TILE = (import.meta.env.VITE_MAP_TILE_URL as string | undefined) ?? 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const pinIcon = (n: number, on: boolean) => L.divIcon({ className: '', iconSize: [44, 44], iconAnchor: [22, 22], html: renderToStaticMarkup(<div className={`pin${on ? ' on' : ''}`}>{n}</div>) });
function Fit({ pts }: { pts: [number, number][] }) { const m = useMap(); const key = pts.map((p) => p.join(',')).join(';'); useEffect(() => { if (pts.length > 1) m.fitBounds(L.latLngBounds(pts), { padding: [60, 60], maxZoom: 17 }); else if (pts.length === 1) m.setView(pts[0], 16); }, [key]); return null; }
function Fly({ to }: { to: [number, number] | null }) { const m = useMap(); useEffect(() => { if (to) m.flyTo(to, Math.max(m.getZoom(), 16), { duration: 0.6 }); }, [to?.[0], to?.[1]]); return null; }

export default function Officers() {
  const home = useHome(); const me = useMe();
  const list = useQuery({ queryKey: ['officers'], queryFn: () => api<{ items: OfficerDto[] }>('/public/officers') });
  const [sel, setSel] = useState<number | null>(null);
  const [q, setQ] = useState('');
  const [mine, setMine] = useState(false);
  const refs = useRef<Record<number, HTMLElement | null>>({});
  const all = list.data?.items ?? [];
  const items = useMemo(() => all.filter((o) => (!mine || !me.data?.hamletId || o.hamlets.some((h) => h.id === me.data!.hamletId)) && (!q.trim() || `${o.fullName} ${o.areaNote} ${o.rank} ${o.hamlets.map((h) => h.name).join(' ')}`.toLowerCase().includes(q.trim().toLowerCase()))), [all, q, mine, me.data?.hamletId]);
  const s = home.data?.setting;
  const selected = items.find((o) => o.id === sel);
  const pick = (id: number) => { setSel(id); setTimeout(() => refs.current[id]?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 50); };
  return (
    <>
      <AppBar title="Cảnh sát khu vực" />
      <div className="map-wrap">
        <div className="map-search"><div style={{ position: 'relative' }}><input className="input" style={{ paddingLeft: 42, boxShadow: 'var(--shadow)' }} placeholder="Tìm cán bộ, tổ dân cư…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Tìm cán bộ" /><Search size={20} style={{ position: 'absolute', left: 12, top: 14, color: 'var(--c-sub)' }} aria-hidden="true" /></div></div>
        {s ? (
          <MapContainer center={[s.mapCenterLat, s.mapCenterLng]} zoom={s.mapZoom} scrollWheelZoom={false} zoomControl={false} attributionControl>
            <TileLayer url={TILE} attribution="© OpenStreetMap" />
            <Fit pts={items.filter((o) => o.lat != null).map((o) => [o.lat!, o.lng!] as [number, number])} />
            <Fly to={selected?.lat != null ? [selected.lat, selected.lng!] : null} />
            {items.map((o, i) => o.lat != null && o.lng != null ? <Marker key={o.id} position={[o.lat, o.lng]} icon={pinIcon(i + 1, o.id === sel)} eventHandlers={{ click: () => pick(o.id) }} /> : null)}
          </MapContainer>) : null}
      </div>
      <div className="page" style={{ paddingTop: 12 }}>
        <div className="chips" aria-label="Lọc">
          <button className={`chip${!mine ? ' on' : ''}`} onClick={() => setMine(false)}>Tất cả ({all.length})</button>
          {me.data?.hamletId ? <button className={`chip${mine ? ' on' : ''}`} onClick={() => setMine(true)}>{me.data.hamletName ?? 'Của tôi'}</button> : null}
        </div>
        {selected ? (
          <div className="card" role="status"><b style={{ fontSize: 18 }}>{selected.rank} {selected.fullName}</b><div className="sub">{selected.position}</div>
            <div className="kv" style={{ margin: '8px 0' }}><span>Địa bàn: {selected.hamlets.map((h) => h.name).join(', ') || selected.areaNote || '—'}</span>{selected.address ? <span>Địa chỉ: {selected.address}</span> : null}<span>SĐT: <b>{selected.phone}</b></span></div>
            <button className="btn call block" onClick={() => callPhone(selected.phone)}><Phone size={20} aria-hidden="true" />Gọi {selected.phone}</button></div>) : null}
        <h2 className="section-title">Chiến sĩ địa bàn ({items.length})</h2>
        {list.isLoading ? <Skeleton h={84} n={3} /> : list.isError ? <ErrorState error={list.error} onRetry={() => list.refetch()} />
          : items.length === 0 ? <Empty title="Không tìm thấy cán bộ" hint="Hãy xóa từ khóa tìm kiếm hoặc chọn “Tất cả”. Cần gấp? Bấm gọi trực ban." />
          : items.map((o, i) => (
            <div key={o.id} ref={(el) => { refs.current[o.id] = el; }} className={`officer${o.id === sel ? ' on' : ''}`} onClick={() => pick(o.id)} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && pick(o.id)}>
              <img src={assetUrl(o.avatarUrl)} alt="" loading="lazy" />
              <div style={{ minWidth: 0 }}><b>{i + 1}. {o.rank} {o.fullName}</b><span className="sub">{o.position}</span><br /><span className="sub">{o.hamlets.map((h) => h.name).join(', ') || o.areaNote}</span>{o.isMock ? <> <span className="mock-badge">Dữ liệu mẫu</span></> : null}</div>
              <button className="circle-call" onClick={(e) => { e.stopPropagation(); callPhone(o.phone); }} aria-label={`Gọi ${o.fullName}`}><Phone size={24} /></button>
            </div>))}
      </div>
    </>
  );
}
