import { useQuery } from '@tanstack/react-query';
import { FEEDBACK_STATUS_LABEL, type FeedbackDto, type FeedbackStatus } from '@cas/shared';
import { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { AppBar, ChevronRight, ClipboardCheck, Empty, ErrorState, Skeleton, User } from '../components/ui';
import { HamletPicker } from '../components/HamletPicker';
import { ProfileForm } from './Feedback';
import { assetUrl, authed } from '../lib/api';
import { fmtDate, useHome } from '../lib/hooks';
import { useMe } from '../lib/useMe';

const tone: Record<string, string> = { NEW: 'red', PROCESSING: 'warn', REPLIED: 'ok', CLOSED: '' };

export function Pledge() {
  return (<><AppBar title="Cam kết" back={false} /><div className="page"><Empty icon={<ClipboardCheck size={30} />} title="Tính năng đang phát triển" hint="Mục Cam kết sẽ sớm được cập nhật. Cảm ơn bạn đã quan tâm." action={<Link className="btn" to="/">Về trang chủ</Link>} /></div></>);
}

export function Me() {
  const me = useMe(); const home = useHome(); const [pick, setPick] = useState(false);
  const label = home.data?.setting.hamletLabel ?? 'Tổ dân cư';
  const m = me.data;
  return (
    <>
      <AppBar title="Cá nhân" back={false} />
      <div className="page">
        {me.isLoading ? <Skeleton h={120} n={2} /> : me.isError || !m ? <ErrorState error={me.error} onRetry={() => me.refetch()} /> : (
          <>
            <div className="card" style={{ display: 'flex', gap: 14, alignItems: 'center' }}><span className="ico-box tone-blue" style={{ width: 60, height: 60, borderRadius: 99 }}><User size={30} /></span>
              <div style={{ minWidth: 0 }}><b style={{ fontSize: 19 }}>{m.fullName || m.zaloName || 'Người dân'}</b><div className="sub">{m.profileComplete ? `SĐT ${m.phone}` : 'Chưa hoàn thiện thông tin cá nhân'}</div></div></div>
            <div className="card kv"><span className="sub">{label} cư trú</span><b>{m.hamletName ?? 'Chưa chọn'}</b><button className="btn ghost small" style={{ justifySelf: 'start' }} onClick={() => setPick(true)}>Đổi {label.toLowerCase()}</button></div>
            <Link to="/me/feedbacks" className="row-card"><span className="ico-box tone-red"><ClipboardCheck /></span><span className="grow"><b>Phản ánh đã gửi</b><span className="sub">{m.unseenReplies ? `${m.unseenReplies} phản hồi mới` : 'Xem trạng thái và phản hồi'}</span></span>{m.unseenReplies ? <span className="tag red">{m.unseenReplies}</span> : null}<ChevronRight size={22} /></Link>
            <Link to="/me/profile" className="row-card"><span className="ico-box tone-blue"><User /></span><span className="grow"><b>{m.profileComplete ? 'Sửa thông tin cá nhân' : 'Hoàn thiện thông tin cá nhân'}</b><span className="sub">Họ tên, số điện thoại, CCCD, địa chỉ</span></span><ChevronRight size={22} /></Link>
            <div className="note">Thông tin của bạn chỉ dùng để xử lý phản ánh và được bảo mật theo quy định về bảo vệ dữ liệu cá nhân. Số CCCD được mã hóa khi lưu.</div>
            <p className="sub" style={{ textAlign: 'center' }}>Công an số · phiên bản 1.0</p>
          </>)}
      </div>
      {pick ? <HamletPicker label={label} initial={m?.hamletId} onClose={() => setPick(false)} /> : null}
    </>
  );
}

export function ProfileEdit() {
  const me = useMe(); const nav = useNavigate();
  return <><AppBar title="Thông tin cá nhân" />{me.data ? <ProfileForm me={me.data} title="Thông tin cá nhân" onDone={(m) => { me.set(m); nav('/me'); }} /> : <div className="page"><Skeleton h={300} /></div>}</>;
}

export function MyFeedbacks() {
  const q = useQuery({ queryKey: ['my-fb'], queryFn: () => authed<{ items: FeedbackDto[] }>('/me/feedbacks'), staleTime: 0 });
  return (
    <>
      <AppBar title="Phản ánh đã gửi" />
      <div className="page">
        {q.isLoading ? <Skeleton h={90} n={3} /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} />
          : q.data!.items.length === 0 ? <Empty title="Bạn chưa gửi phản ánh nào" hint="Có vấn đề cần phản ánh? Bấm nút bên dưới." action={<Link className="btn" to="/feedback">Gửi phản ánh</Link>} />
          : q.data!.items.map((f) => (
            <Link key={f.id} to={`/me/feedbacks/${f.id}`} className="row-card"><span className="grow"><b>{f.title}</b><span className="sub">{f.code} · {fmtDate(f.createdAt)}</span></span>
              <span className={`tag ${tone[f.status]}`}>{FEEDBACK_STATUS_LABEL[f.status as FeedbackStatus]}</span></Link>))}
      </div>
    </>
  );
}

export function FeedbackDetail() {
  const { id } = useParams(); const me = useMe();
  const q = useQuery({ queryKey: ['my-fb', id], queryFn: async () => { const r = await authed<FeedbackDto>(`/me/feedbacks/${id}`); me.refresh(); return r; }, staleTime: 0 });
  const f = q.data;
  return (
    <>
      <AppBar title="Chi tiết phản ánh" />
      <div className="page">
        {q.isLoading ? <Skeleton h={200} /> : q.isError || !f ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : (
          <>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}><span className={`tag ${tone[f.status]}`}>{FEEDBACK_STATUS_LABEL[f.status as FeedbackStatus]}</span><span className="sub">{f.code} · {fmtDate(f.createdAt)}</span></div>
            <h1 style={{ fontSize: 22 }}>{f.title}</h1>
            <div className="card kv"><span className="sub">{f.category ?? 'Chưa phân loại'} · {f.location}</span><div style={{ whiteSpace: 'pre-wrap' }}>{f.content}</div>
              {f.attachments.length ? <div className="thumbs">{f.attachments.map((u) => <a key={u} href={assetUrl(u)} target="_blank" rel="noreferrer" className="thumb"><img src={assetUrl(u)} alt="Ảnh đính kèm" /></a>)}</div> : null}</div>
            {f.replyContent ? <div className="card" style={{ borderLeft: '4px solid var(--c-success)' }}><b>Phản hồi từ Công an</b><div style={{ whiteSpace: 'pre-wrap', marginTop: 6 }}>{f.replyContent}</div></div> : <div className="note">Phản ánh của bạn đang được tiếp nhận. Khi có phản hồi, bạn sẽ thấy tại đây.</div>}
          </>)}
      </div>
    </>
  );
}
