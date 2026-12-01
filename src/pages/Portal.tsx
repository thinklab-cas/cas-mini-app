import { useQuery } from '@tanstack/react-query';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { AppBar, CallFab, Clock, Empty, ErrorState, MapPin, Phone, Skeleton } from '../components/ui';
import { api } from '../lib/api';
import { callPhone, openLink } from '../lib/zalo';

interface PortalDto { directory: { id: number; title: string; holderName: string; phone: string; description: string }[]; timeline: { id: number; label: string; contentHtml: string }[]; address: { unitName: string; intro: string; address: string; hotline: string; workingHours: string; directionsUrl: string; facebookUrl: string; zaloOaUrl: string } }
const Qr = ({ url, label }: { url: string; label: string }) => { const [s, set] = useState(''); useEffect(() => { QRCode.toDataURL(url, { margin: 1, width: 300 }).then(set).catch(() => {}); }, [url]); return s ? <figure style={{ margin: 0, textAlign: 'center' }}><img className="qr" src={s} alt={`Mã QR ${label}`} /><figcaption className="sub">{label}</figcaption></figure> : null; };

export default function Portal() {
  const q = useQuery({ queryKey: ['portal'], queryFn: () => api<PortalDto>('/public/portal') });
  const [tab, setTab] = useState<'org' | 'his' | 'addr'>('org');
  const d = q.data;
  return (
    <>
      <AppBar title="Cổng thông tin số" />
      <div className="page">
        <div className="tabs" role="tablist"><button role="tab" aria-selected={tab === 'org'} className={tab === 'org' ? 'on' : ''} onClick={() => setTab('org')}>Cơ cấu tổ chức</button><button role="tab" aria-selected={tab === 'his'} className={tab === 'his' ? 'on' : ''} onClick={() => setTab('his')}>Lịch sử</button><button role="tab" aria-selected={tab === 'addr'} className={tab === 'addr' ? 'on' : ''} onClick={() => setTab('addr')}>Địa chỉ</button></div>
        {q.isLoading ? <Skeleton h={90} n={4} /> : q.isError || !d ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : tab === 'org' ? (
          <>
            <h2 className="section-title" style={{ fontSize: 18 }}>Danh sách số điện thoại trực ban, lãnh đạo</h2>
            {d.directory.length === 0 ? <Empty title="Đơn vị đang cập nhật" /> : d.directory.map((e, i) => (
              <div key={e.id} className="card dir-item"><span className="idx">{i + 1}</span><div style={{ minWidth: 0 }}><b>{e.title}</b>{e.description ? <p className="sub" style={{ margin: '4px 0 0', fontSize: 15 }}>{e.description}</p> : null}{e.phone ? <div style={{ fontWeight: 800, fontSize: 18, marginTop: 4 }}>{e.phone}</div> : null}</div>
                {e.phone ? <button className="circle-call" onClick={() => callPhone(e.phone)} aria-label={`Gọi ${e.title}`}><Phone size={24} /></button> : null}</div>))}
          </>
        ) : tab === 'his' ? (
          d.timeline.length === 0 ? <Empty title="Đơn vị đang cập nhật" /> : d.timeline.map((t) => <div key={t.id} className="card"><span className="tag red" style={{ marginBottom: 8 }}>{t.label}</span><div className="rich" dangerouslySetInnerHTML={{ __html: t.contentHtml }} /></div>)
        ) : (
          <>
            <h2 className="section-title" style={{ fontSize: 20 }}>{d.address.unitName}</h2>
            {d.address.intro ? <p className="rich" style={{ margin: 0 }}>{d.address.intro}</p> : null}
            <div className="card kv" style={{ gap: 12 }}>
              <div style={{ display: 'flex', gap: 10 }}><MapPin size={22} style={{ flex: 'none', color: 'var(--c-success)' }} aria-hidden="true" /><span>{d.address.address}</span></div>
              <button className="btn ghost small" onClick={() => openLink(d.address.directionsUrl)}>Chỉ đường ↗</button>
              <div style={{ display: 'flex', gap: 10 }}><Phone size={22} style={{ flex: 'none', color: 'var(--c-success)' }} aria-hidden="true" /><span>Số điện thoại trực ban: <b>{d.address.hotline}</b></span></div>
              <div style={{ display: 'flex', gap: 10 }}><Clock size={22} style={{ flex: 'none', color: 'var(--c-success)' }} aria-hidden="true" /><span>Giờ làm việc: {d.address.workingHours}</span></div>
            </div>
            {d.address.facebookUrl || d.address.zaloOaUrl ? (
              <div className="card" style={{ display: 'grid', gap: 12 }}><h3>Kết nối mạng xã hội</h3><p className="sub" style={{ margin: 0 }}>Theo dõi trang chính thức để cập nhật thông tin nhanh nhất.</p>
                <div style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap' }}>{d.address.facebookUrl ? <Qr url={d.address.facebookUrl} label="Facebook" /> : null}{d.address.zaloOaUrl ? <Qr url={d.address.zaloOaUrl} label="Zalo OA" /> : null}</div>
                {d.address.facebookUrl ? <button className="btn block" onClick={() => openLink(d.address.facebookUrl)}>Theo dõi Facebook ↗</button> : null}
                {d.address.zaloOaUrl ? <button className="btn ghost block" onClick={() => openLink(d.address.zaloOaUrl)}>Theo dõi Zalo OA ↗</button> : null}
              </div>) : <div className="note">Đơn vị chưa cập nhật liên kết mạng xã hội.</div>}
          </>)}
      </div>
      <CallFab phone={d?.address.hotline} />
    </>
  );
}
