import { useQuery } from '@tanstack/react-query';
import QRCode from 'qrcode';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AppBar, CallFab, ChevronRight, Empty, ErrorState, Icon, Search, Skeleton } from '../components/ui';
import { api, assetUrl } from '../lib/api';
import { useHome } from '../lib/hooks';
import { openLink } from '../lib/zalo';

interface Svc { id: number; name: string; icon: string; color: string; summary: string; description: string; url: string; qrUrl: string; attachmentName: string; attachmentUrl: string }
const useServices = () => useQuery({ queryKey: ['services'], queryFn: () => api<{ items: Svc[] }>('/public/services') });
const tones = ['green', 'orange', 'purple', 'blue', 'red'];

export function ServiceList() {
  const home = useHome(); const q = useServices(); const [t, setT] = useState('');
  const rows = useMemo(() => (q.data?.items ?? []).filter((s) => !t.trim() || s.name.toLowerCase().includes(t.trim().toLowerCase())), [q.data, t]);
  return (
    <>
      <AppBar title="Dịch vụ hành chính" />
      <div className="page">
        <p className="sub" style={{ margin: 0 }}>Bấm vào dịch vụ để xem hướng dẫn và làm thủ tục trực tuyến.</p>
        <div style={{ position: 'relative' }}><input className="input" style={{ paddingLeft: 42 }} placeholder="Tìm dịch vụ, ví dụ: tạm trú" value={t} onChange={(e) => setT(e.target.value)} aria-label="Tìm dịch vụ" /><Search size={20} style={{ position: 'absolute', left: 12, top: 14, color: 'var(--c-sub)' }} aria-hidden="true" /></div>
        {q.isLoading ? <Skeleton h={72} n={5} /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} />
          : rows.length === 0 ? <Empty title="Không tìm thấy dịch vụ" hint="Hãy thử từ khóa ngắn hơn." />
          : rows.map((s, i) => (
            <Link key={s.id} to={`/services/${s.id}`} className="row-card"><span className={`ico-box tone-${tones.includes(s.color) ? s.color : tones[i % 5]}`}><Icon name={s.icon} /></span>
              <span className="grow"><b>{s.name}</b>{s.summary ? <span className="sub">{s.summary}</span> : null}</span><ChevronRight size={22} aria-hidden="true" /></Link>))}
      </div>
      <CallFab phone={home.data?.setting.hotline} />
    </>
  );
}

export function ServiceDetail() {
  const { id } = useParams(); const q = useServices();
  const s = q.data?.items.find((x) => String(x.id) === id);
  const [qr, setQr] = useState('');
  useEffect(() => { if (s?.url && !s.qrUrl) QRCode.toDataURL(s.url, { margin: 1, width: 360 }).then(setQr).catch(() => setQr('')); }, [s?.url, s?.qrUrl]);
  return (
    <>
      <AppBar title="Chi tiết dịch vụ" />
      <div className="page">
        {q.isLoading ? <Skeleton h={160} n={2} /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} />
          : !s ? <Empty title="Không tìm thấy dịch vụ" action={<Link className="btn" to="/services">Về danh sách dịch vụ</Link>} />
          : (
            <>
              <h1 style={{ fontSize: 22 }}>{s.name}</h1>
              <div className="card"><h2 style={{ fontSize: 18, marginBottom: 8 }}>Mô tả thủ tục</h2>
                {s.description ? <div style={{ whiteSpace: 'pre-wrap' }}>{s.description}</div> : <p className="sub" style={{ margin: 0 }}>Đơn vị đang cập nhật hướng dẫn cho dịch vụ này. Bạn có thể bấm “Làm trực tuyến” hoặc liên hệ trực ban để được hỗ trợ.</p>}</div>
              {s.url ? <button className="btn block" onClick={() => openLink(s.url)}>Làm trực tuyến ↗</button> : <div className="note warn">Dịch vụ này chưa có đường dẫn đăng ký trực tuyến. Vui lòng liên hệ trực ban.</div>}
              {s.attachmentUrl || s.attachmentName ? <div className="card"><h2 style={{ fontSize: 18, marginBottom: 8 }}>Tài liệu đính kèm</h2>{s.attachmentUrl ? <button className="btn ghost block" onClick={() => openLink(assetUrl(s.attachmentUrl))}>Tải: {s.attachmentName || 'Tài liệu'}</button> : <span className="sub">{s.attachmentName} — đơn vị sẽ bổ sung tệp tải về.</span>}</div> : null}
              {s.qrUrl || qr ? <div className="card" style={{ textAlign: 'center' }}><h2 style={{ fontSize: 18, marginBottom: 8 }}>Quét mã QR để làm thủ tục</h2><img className="qr" src={s.qrUrl ? assetUrl(s.qrUrl) : qr} alt={`Mã QR dịch vụ ${s.name}`} /><p className="sub">Dùng camera điện thoại khác để quét</p></div> : null}
            </>)}
      </div>
    </>
  );
}
