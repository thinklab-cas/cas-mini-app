import {
  AlertTriangle, ArrowLeft, Bot, Building2, CalendarDays, Car, ChevronDown, ChevronRight, ClipboardCheck, Clock, FileText, Flame, FolderOpen, HelpCircle,
  Home, IdCard, Inbox, Landmark, MapPin, MessageSquareText, Newspaper, Phone, RefreshCw, Search, ShieldCheck, Siren, Star, User, Video, X, type LucideIcon,
} from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { callPhone } from '../lib/zalo';

const ICONS: Record<string, LucideIcon> = {
  'shield-check': ShieldCheck, bot: Bot, 'folder-open': FolderOpen, landmark: Landmark, 'calendar-days': CalendarDays, 'message-square-text': MessageSquareText,
  'building-2': Building2, flame: Flame, video: Video, search: Search, car: Car, home: Home, 'id-card': IdCard, siren: Siren, clock: Clock, 'file-text': FileText,
  'help-circle': HelpCircle, phone: Phone, 'map-pin': MapPin,
};
export const Icon = ({ name, size = 26 }: { name?: string; size?: number }) => { const I = ICONS[name ?? ''] ?? HelpCircle; return <I size={size} aria-hidden="true" />; };
export { AlertTriangle, ArrowLeft, ChevronDown, ChevronRight, ClipboardCheck, Inbox, MapPin, Phone, RefreshCw, Search, Star, User, X, Newspaper, Home, Clock, CalendarDays };

export function AppBar({ title, back = true }: { title: string; back?: boolean }) {
  const nav = useNavigate();
  return (
    <header className="appbar">
      {back ? <button className="iconbtn" onClick={() => (window.history.length > 1 ? nav(-1) : nav('/'))} aria-label="Quay lại"><ArrowLeft size={26} /></button> : <span style={{ width: 8 }} />}
      <h1>{title}</h1>
    </header>
  );
}

export function TabBar({ badge = 0 }: { badge?: number }) {
  const tabs = [{ to: '/', label: 'Trang chủ', I: Home }, { to: '/news', label: 'Tin tức', I: Newspaper }, { to: '/pledge', label: 'Cam kết', I: ClipboardCheck }, { to: '/me', label: 'Cá nhân', I: User }];
  return (
    <nav className="tabbar" aria-label="Điều hướng chính">
      {tabs.map(({ to, label, I }) => (
        <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `tab${isActive ? ' on' : ''}`}>
          <I size={26} aria-hidden="true" />{label}{to === '/me' && badge > 0 ? <span className="badge" aria-label={`${badge} phản hồi mới`}>{badge}</span> : null}
        </NavLink>))}
    </nav>
  );
}

export function CallFab({ phone }: { phone?: string }) {
  if (!phone) return null;
  return <button className="fab" onClick={() => callPhone(phone)} aria-label={`Gọi trực ban ${phone}`}><Phone size={22} aria-hidden="true" />Gọi trực ban</button>;
}

export const Skeleton = ({ h = 80, n = 1 }: { h?: number; n?: number }) => (
  <div role="status" aria-label="Đang tải" style={{ display: 'grid', gap: 12 }}>{Array.from({ length: n }, (_, i) => <div key={i} className="skeleton" style={{ height: h }} />)}</div>
);

export function Empty({ title, hint, icon, action }: { title: string; hint?: string; icon?: ReactNode; action?: ReactNode }) {
  return <div className="state"><div className="ico-box tone-blue">{icon ?? <Inbox size={30} />}</div><h3>{title}</h3>{hint ? <p className="sub" style={{ margin: 0 }}>{hint}</p> : null}{action}</div>;
}
export function ErrorState({ error, onRetry }: { error?: unknown; onRetry?: () => void }) {
  const msg = error instanceof Error && error.message ? error.message : 'Có lỗi xảy ra';
  return (
    <div className="state" role="alert"><div className="ico-box tone-red"><AlertTriangle size={30} /></div><h3>Chưa tải được nội dung</h3>
      <p className="sub" style={{ margin: 0 }}>{msg}. Bạn hãy kiểm tra kết nối mạng rồi thử lại.</p>
      {onRetry ? <button className="btn" onClick={onRetry}><RefreshCw size={20} />Thử lại</button> : null}</div>
  );
}

export function Modal({ title, children, onClose, center }: { title: string; children: ReactNode; onClose?: () => void; center?: boolean }) {
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose?.(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onClose]);
  return (
    <div className={`overlay${center ? ' center' : ''}`} onClick={onClose}>
      <div className={`modal${center ? ' center' : ''}`} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <h2 style={{ fontSize: 20 }}>{title}</h2>
          {onClose ? <button className="iconbtn" onClick={onClose} aria-label="Đóng"><X size={24} /></button> : null}
        </div>
        {children}
      </div>
    </div>
  );
}

export function Field({ label, req, error, children, hint }: { label: string; req?: boolean; error?: string; children: ReactNode; hint?: string }) {
  return <div className={`field${error ? ' err' : ''}`}><label>{label}{req ? <span className="req"> *</span> : null}</label>{children}{hint ? <span className="sub">{hint}</span> : null}{error ? <span className="err-text" role="alert">{error}</span> : null}</div>;
}

/** Cuộn lên đầu khi đổi trang. */
export function ScrollTop() { const { pathname } = useLocation(); useEffect(() => { window.scrollTo(0, 0); }, [pathname]); return null; }
