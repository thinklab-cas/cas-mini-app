import { useNavigate } from 'react-router-dom';
import { AppBar } from '../components/ui';
import { useMe } from '../lib/useMe';
import { ProfileForm } from './Feedback';

/** Chỉ dùng khi tính năng cũ "citizen_profile_gate" được bật lại (hồ sơ cá nhân + CCCD). */
export function ProfileEdit() {
  const me = useMe(); const nav = useNavigate();
  return <><AppBar title="Thông tin cá nhân" />{me.data ? <ProfileForm me={me.data} title="Thông tin cá nhân" onDone={(m) => { me.set(m); nav('/'); }} /> : null}</>;
}
