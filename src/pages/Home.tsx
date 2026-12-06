import { COMING_SOON_TEXT } from '@cas/shared';
import { useMutation } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronRight, Empty, ErrorState, FabGroup, Icon, Modal, PenLine, Skeleton, Users } from '../components/ui';
import { api, assetUrl, authed } from '../lib/api';
import { useFeatures, useHome } from '../lib/hooks';
import { useMe } from '../lib/useMe';
import { NewsCard } from './News';

/** Khóa ô trang chủ → đường dẫn màn hình. */
export const ROUTE: Record<string, string> = {
  services: '/procedures', reception: '/reception', broadcast: '/notices', ratings: '/ratings', assistant: '/assistant', officers: '/officers', hotlines: '/hotlines',
  pledges: '/pledges', legal: '/legal', culture: '/culture', portal: '/about', feedback: '/feedback',
};
const SECTIONS: [string, string, string][] = [['services', 'Dịch vụ chính', 'Việc thường cần làm với UBND xã'], ['security', 'An ninh trật tự', 'Kết nối lực lượng tại địa bàn'], ['explore', 'Khám phá', 'Văn hóa, con người địa phương']];

export function Stars({ value, onChange }: { value: number; onChange?: (n: number) => void }) {
  return <div className="stars" role="radiogroup" aria-label="Số sao">{[1, 2, 3, 4, 5].map((i) => <button key={i} type="button" className={i <= value ? 'on' : ''} onClick={() => onChange?.(i)} aria-label={`${i} sao`} aria-checked={i === value} role="radio">★</button>)}</div>;
}

export default function Home() {
  const home = useHome();
  const me = useMe();
  const { on } = useFeatures();
  const nav = useNavigate();
  const [soon, setSoon] = useState<string | null>(null);
  const [star, setStar] = useState(0);
  const [thanks, setThanks] = useState(false);
  const s = home.data?.setting;
  const rate = useMutation({ mutationFn: (n: number) => authed('/me/ratings', { method: 'POST', body: { stars: n, field: '', comment: 'Đánh giá nhanh từ trang chủ' } }), onSuccess: () => setThanks(true) });
  useEffect(() => { if (s?.primaryColor) document.documentElement.style.setProperty('--c-primary', s.primaryColor); }, [s?.primaryColor]);
  if (home.isLoading) return <div className="page"><Skeleton h={160} /><Skeleton h={130} n={3} /></div>;
  if (home.isError || !home.data || !s) return <div className="page"><ErrorState error={home.error} onRetry={() => home.refetch()} /></div>;
  const d = home.data;
  const f = s.facts;
  return (
    <>
      <header className="home-head">
        {s.logoUrl ? <img src={assetUrl(s.logoUrl)} alt="" /> : null}
        <div style={{ minWidth: 0 }}><h1>{s.unitName}</h1><p>{s.slogan}</p></div>
      </header>
      <div className="hero">
        <h1>{s.placeName ? <>{({ XA: 'Xã', PHUONG: 'Phường', THI_TRAN: 'Thị trấn' } as Record<string, string>)[s.unitType] ?? ''}<br />{s.placeName}</> : s.unitName}</h1>
        <p>Cổng thông tin số của {s.unitName}</p>
        {on('feedback') ? <button className="btn" onClick={() => nav('/feedback')}><PenLine size={20} aria-hidden="true" />Gửi phản ánh</button> : null}
      </div>
      <div className="page">
        {SECTIONS.map(([key, title, sub]) => {
          const items = d.menu.filter((m) => m.section === key && m.key !== 'feedback');
          if (!items.length) return null;
          return (
            <section key={key} className="sec">
              <h2 className="sec-h">{title}</h2><p className="sec-sub">{sub}</p>
              <div className="tiles">
                {items.map((m) => (
                  <button key={m.id} className="tile" onClick={() => (m.isComingSoon ? setSoon(m.label) : nav(ROUTE[m.key] ?? '/'))}>
                    <span className={`ic ${m.color}`}><Icon name={m.icon} size={22} /></span><b>{m.label}</b>{m.description ? <small>{m.description}</small> : null}
                  </button>))}
              </div>
              {key === 'security' && on('hamlets') ? null : null}
            </section>);
        })}

        {on('hamlets') ? (
          <section className="sec">
            <h2 className="sec-h">Tổ dân phố của bạn</h2><p className="sec-sub">Nhận thông báo đúng khu dân cư</p>
            {me.data?.hamletId ? (
              <Link to="/hamlet" className="row"><span className="ic c3"><Users size={22} /></span><div className="tx"><b>{me.data.hamletName}</b><small>Tổ trưởng, CSKV phụ trách, thông báo của tổ</small></div><ChevronRight size={20} className="go" /></Link>
            ) : (
              <div className="card"><p style={{ margin: '0 0 12px', fontSize: 14 }}>Chọn tổ dân phố để biết tổ trưởng, cảnh sát khu vực phụ trách và nhận thông báo của khu dân cư.</p><button className="btn block" onClick={() => nav('/hamlet')}>Chọn tổ dân phố</button></div>)}
          </section>) : null}

        {on('news') ? (
          <section className="sec">
            <h2 className="sec-h">Tin tức nổi bật <Link to="/news" className="link-btn" style={{ marginLeft: 'auto' }}>Xem tất cả <ChevronRight size={18} /></Link></h2>
            {d.news.length === 0 ? <Empty title="Chưa có tin tức" hint="Tin mới sẽ xuất hiện tại đây." /> : <div className="rows">{d.news.slice(0, 4).map((n) => <NewsCard key={n.id} n={n} />)}</div>}
          </section>) : null}

        {(f.population || f.area) ? (
          <section className="sec">
            <h2 className="sec-h">{s.placeName} qua những con số</h2>{f.intro ? <p className="sec-sub">{f.intro}</p> : null}
            <div className="stats">
              {f.population ? <div className="stat"><small>Dân số</small><b>{f.population}</b></div> : null}{f.area ? <div className="stat"><small>Diện tích</small><b>{f.area}</b></div> : null}
              {f.areaCount ? <div className="stat"><small>Khu vực (phường cũ)</small><b>{f.areaCount}</b></div> : null}{f.policePoints ? <div className="stat"><small>Điểm tiếp dân Công an</small><b>{f.policePoints}</b></div> : null}
            </div>
          </section>) : null}

        {on('ratings') ? (
          <section className="sec">
            <h2 className="sec-h">Bạn thấy xã phục vụ thế nào?</h2><p className="sec-sub">Chọn số sao để gửi đánh giá</p>
            <div className="card">{thanks ? <p style={{ textAlign: 'center', margin: 0 }}>Cảm ơn bạn đã đánh giá! <Link to="/ratings">Góp ý chi tiết</Link></p> : <Stars value={star} onChange={(n) => { setStar(n); rate.mutate(n); }} />}</div>
          </section>) : null}
        <p className="sub" style={{ textAlign: 'center' }}>{s.unitName} · Không thu số CCCD, không thu ảnh khuôn mặt</p>
      </div>
      {me.isError ? <div className="page" style={{ paddingTop: 0 }}><div className="note warn" role="alert">Chưa đăng nhập được bằng tài khoản Zalo nên chưa lưu được thông tin của bạn. Vui lòng cho phép ứng dụng truy cập thông tin Zalo, rồi <button className="link-btn" onClick={() => me.refetch()}>thử lại</button>.</div></div> : null}
      <FabGroup phone={s.hotline} />
      {soon ? <Modal title={soon} center onClose={() => setSoon(null)}><p style={{ margin: 0 }}>{COMING_SOON_TEXT}. Chúng tôi sẽ sớm cập nhật để phục vụ bạn tốt hơn.</p><button className="btn block" onClick={() => setSoon(null)}>Đã hiểu</button></Modal> : null}
    </>
  );
}
void api;
