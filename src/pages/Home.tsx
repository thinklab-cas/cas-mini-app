import { COMING_SOON_TEXT } from '@cas/shared';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CallFab, ChevronRight, Empty, ErrorState, Icon, Modal, Phone, Skeleton, Star } from '../components/ui';
import { HamletPicker } from '../components/HamletPicker';
import { assetUrl } from '../lib/api';
import { fmtDate, useHome } from '../lib/hooks';
import { callPhone } from '../lib/zalo';
import { useMe } from '../lib/useMe';
import { NewsCard } from './News';

const ROUTE: Record<string, string> = { officers: '/officers', assistant: '/assistant', services: '/services', portal: '/portal', reception: '/reception', feedback: '/feedback' };

function Banner({ items }: { items: { id: number; title: string; imageUrl: string }[] }) {
  const [i, setI] = useState(0);
  useEffect(() => { if (items.length < 2) return; const t = setInterval(() => setI((x) => (x + 1) % items.length), 4500); return () => clearInterval(t); }, [items.length]);
  if (!items.length) return null;
  return (
    <div className="carousel" role="group" aria-label="Ảnh nổi bật">
      <div className="track" style={{ transform: `translateX(-${i * 100}%)` }}>{items.map((b) => <img key={b.id} src={assetUrl(b.imageUrl)} alt={b.title} loading="lazy" />)}</div>
      {items.length > 1 ? <div className="dots" aria-hidden="true">{items.map((b, k) => <i key={b.id} className={k === i ? 'on' : ''} />)}</div> : null}
    </div>
  );
}

export default function Home() {
  const home = useHome();
  const me = useMe();
  const nav = useNavigate();
  const [soon, setSoon] = useState<string | null>(null);
  const s = home.data?.setting;
  useEffect(() => { if (s?.primaryColor) document.documentElement.style.setProperty('--c-primary', s.primaryColor); }, [s?.primaryColor]);
  if (home.isLoading) return <div className="page"><Skeleton h={90} /><Skeleton h={160} /><Skeleton h={130} n={3} /></div>;
  if (home.isError || !home.data || !s) return <div className="page"><ErrorState error={home.error} onRetry={() => home.refetch()} /></div>;
  const d = home.data;
  return (
    <>
      <header className="home-head">
        {s.logoUrl ? <img src={assetUrl(s.logoUrl)} alt="" /> : null}
        <div style={{ minWidth: 0 }}><h1>{s.unitName}</h1><p>{s.address}</p></div>
      </header>
      <div className="home-body">
        <div className="page">
          <div className="hotline" role="region" aria-label="Gọi trực ban">
            <div className="t"><b>Gọi trực ban 24/24</b><span className="num">{s.hotline}</span></div>
            <button className="btn" onClick={() => callPhone(s.hotline)}><Phone size={20} aria-hidden="true" />Gọi ngay</button>
          </div>
          <Banner items={d.banners} />
          {s.slogan ? <div className="slogan"><Star size={18} fill="currentColor" aria-hidden="true" /><span>{s.slogan}</span></div> : null}

          <h2 className="section-title">Chức năng chính</h2>
          {d.menu.length === 0 ? <Empty title="Chưa có chức năng nào được bật" hint="Đơn vị đang cập nhật. Vui lòng quay lại sau." /> : (
            <div className="grid2">
              {d.menu.map((m) => (
                <button key={m.id} className="feature" onClick={() => (m.isComingSoon ? setSoon(m.label) : nav(ROUTE[m.key] ?? '/'))}>
                  <span className={`ico tone-${m.color}`}><Icon name={m.icon} size={28} /></span>
                  <b>{m.label}</b>{m.description ? <span className="d">{m.description}</span> : null}
                </button>))}
            </div>)}

          {d.utilities.length ? (
            <>
              <h2 className="section-title">Tiện ích <span className="tag warn">Đang phát triển</span></h2>
              <div className="chips" style={{ gap: 10 }}>{d.utilities.map((u) => <button key={u.id} className="util" onClick={() => setSoon(u.label)}><span className="ico-box tone-indigo"><Icon name={u.icon} size={24} /></span>{u.label}</button>)}</div>
            </>) : null}

          <h2 className="section-title">Tin tức ANTT <Link to="/news">Xem tất cả <ChevronRight size={18} /></Link></h2>
          {d.news.length === 0 ? <Empty title="Chưa có tin tức" hint="Tin mới sẽ xuất hiện tại đây." /> : <div style={{ display: 'grid', gap: 12 }}>{d.news.map((n) => <NewsCard key={n.id} n={n} />)}</div>}
          <p className="sub" style={{ textAlign: 'center' }}>Cập nhật {fmtDate(new Date())}</p>
        </div>
      </div>
      {me.isError ? <div className="page" style={{ paddingTop: 0 }}><div className="note warn" role="alert">Chưa đăng nhập được bằng tài khoản Zalo nên chưa lưu được thông tin của bạn. Vui lòng cho phép ứng dụng truy cập thông tin Zalo, rồi <button className="link-btn" onClick={() => me.refetch()}>thử lại</button>.</div></div> : null}
      <CallFab phone={s.hotline} />
      {me.data && me.data.hamletId == null ? <HamletPicker label={s.hamletLabel} /> : null}
      {soon ? <Modal title={soon} center onClose={() => setSoon(null)}><p style={{ margin: 0 }}>{COMING_SOON_TEXT}. Chúng tôi sẽ sớm cập nhật để phục vụ bạn tốt hơn.</p><button className="btn block" onClick={() => setSoon(null)}>Đã hiểu</button></Modal> : null}
    </>
  );
}
