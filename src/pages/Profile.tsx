import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AppBar, Bell, ChevronRight, ErrorState, PenLine, Skeleton } from '../components/ui';
import { fmtDate } from '../lib/hooks';
import { useMe } from '../lib/useMe';
import { ProfileForm } from './Feedback';

/** Tab "Cá nhân": hiển thị thông tin đã lưu; chưa có thì hiện form để điền. */
export function ProfileEdit() {
  const me = useMe();
  const [edit, setEdit] = useState(false);
  const d = me.data;
  const row = (label: string, value: string) => <div style={{ display: 'grid', gap: 2 }}><small className="sub">{label}</small><b>{value || '—'}</b></div>;
  return (
    <>
      <AppBar title="Cá nhân" back={false} />
      {me.isLoading ? <div className="page"><Skeleton h={120} n={2} /></div>
        : me.isError || !d ? <div className="page"><ErrorState error={me.error} onRetry={() => me.refetch()} /></div>
        : !d.profileComplete || edit ? <ProfileForm me={d} title={d.profileComplete ? 'Sửa thông tin cá nhân' : 'Điền thông tin cá nhân'} onDone={(m) => { me.set(m); setEdit(false); }} />
        : (
          <div className="page">
            <div className="card" style={{ display: 'grid', gap: 14 }}>
              {row('Họ và tên', d.fullName)}
              {row('Ngày sinh', d.birthDate ? fmtDate(d.birthDate) : '')}
              {row('Địa chỉ', d.address)}
              {row('Thuộc tổ dân phố', d.hamletName ?? '')}
            </div>
            <button className="btn ghost block" onClick={() => setEdit(true)}>Sửa thông tin</button>
            <Link to="/notices" className="row"><span className="ic c3"><Bell size={22} /></span><div className="tx"><b>Thông báo</b><small>{d.unreadNotices > 0 ? `${d.unreadNotices} thông báo mới` : 'Thông báo của xã và tổ dân phố'}</small></div><ChevronRight size={20} className="go" /></Link>
            <Link to="/feedback" className="row"><span className="ic c3"><PenLine size={22} /></span><div className="tx"><b>Phản ánh của tôi</b><small>{d.unseenReplies > 0 ? `${d.unseenReplies} phản hồi mới` : 'Theo dõi phản ánh đã gửi'}</small></div><ChevronRight size={20} className="go" /></Link>
          </div>)}
    </>
  );
}
