import {
  AlertTriangle, ArrowLeft, Baby, ShoppingBag, Bell, Bot, Building2, CalendarDays, Car, ChevronDown, ChevronRight, ClipboardCheck, Clock, Folder, FileText, Flame, FolderOpen, Globe, HardHat, Heart, HelpCircle,
  Home, IdCard, Inbox, Info, Landmark, Lock, MapPin, MessageSquareText, Newspaper, PenLine, Phone, RefreshCw, Scale, Search, ShieldCheck, Siren, Sparkles, Star, Stethoscope, Store, User, Users, Video, X, type LucideIcon,
} from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { callPhone } from '../lib/zalo';

const ICONS: Record<string, LucideIcon> = {
  'shield-check': ShieldCheck, bot: Bot, 'folder-open': FolderOpen, landmark: Landmark, 'calendar-days': CalendarDays, 'message-square-text': MessageSquareText,
  'building-2': Building2, flame: Flame, video: Video, search: Search, car: Car, home: Home, 'id-card': IdCard, siren: Siren, clock: Clock, 'file-text': FileText,
  'help-circle': HelpCircle, phone: Phone, 'map-pin': MapPin,
  folder: Folder, calendar: CalendarDays, bell: Bell, star: Star, help: HelpCircle, officer: ShieldCheck, pen: PenLine, scale: Scale, info: Info, medical: Stethoscope,
  file: FileText, shield: ShieldCheck, lock: Lock, hardhat: HardHat, store: Store, sparkle: Sparkles, baby: Baby, heart: Heart, house: Home, users: Users, pin: MapPin, globe: Globe, bag: ShoppingBag, user: User,
};
export const Icon = ({ name, size = 26 }: { name?: string; size?: number }) => { const I = ICONS[name ?? ''] ?? HelpCircle; return <I size={size} aria-hidden="true" />; };
export { AlertTriangle, ArrowLeft, ChevronDown, ChevronRight, ClipboardCheck, Inbox, MapPin, Phone, RefreshCw, Search, Star, User, X, Newspaper, Home, Clock, CalendarDays, Bell, PenLine, Users, Globe };

export function AppBar({ title, back = true }: { title: string; back?: boolean }) {
  const nav = useNavigate();
  return (
    <header className="appbar">
      {back ? <button className="iconbtn" onClick={() => (window.history.length > 1 ? nav(-1) : nav('/'))} aria-label="Quay lại"><ArrowLeft size={26} /></button> : <span style={{ width: 8 }} />}
      <h1>{title}</h1>
    </header>
  );
}

/** Thanh đáy theo pitching: Trang chủ · Tin tức · (Đường dây nóng ở giữa) · Thủ tục · Tổ dân phố. Tab bị tắt bởi Feature Toggle sẽ ẩn. */
export function TabBar({ badge = 0, on = () => true }: { badge?: number; on?: (k: string) => boolean }) {
  const tabs = [
    { to: '/', label: 'Trang chủ', I: Home, ok: true }, { to: '/news', label: 'Tin tức', I: Newspaper, ok: on('news') },
    { to: '/hotlines', label: 'Hotline', I: Phone, ok: on('hotlines'), mid: true },
    { to: '/procedures', label: 'Thủ tục', I: FolderOpen, ok: on('procedures') }, { to: '/hamlet', label: 'Tổ dân phố', I: Users, ok: on('hamlets'), badge },
  ].filter((t) => t.ok);
  return (
    <nav className="tabbar" aria-label="Điều hướng chính" style={{ gridTemplateColumns: `repeat(${tabs.length}, 1fr)` }}>
      {tabs.map(({ to, label, I, mid, badge: b }) => (
        <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `tab${isActive ? ' on' : ''}${mid ? ' mid' : ''}`} aria-label={label}>
          {mid ? <><span className="mid-btn"><I size={26} aria-hidden="true" /></span><em>{label}</em></> : <><I size={24} aria-hidden="true" />{label}</>}
          {b && b > 0 ? <span className="badge" aria-label={`${b} thông báo mới`}>{b}</span> : null}
        </NavLink>))}
    </nav>
  );
}

/** Nút nổi: Gọi ngay (trực ban) và Gửi phản ánh. */
export function FabGroup({ phone, feedback }: { phone?: string; feedback?: boolean }) {
  const nav = useNavigate();
  if (!phone && !feedback) return null;
  return (
    <div className="fabs">
      {phone ? <button className="g" onClick={() => callPhone(phone)} aria-label={`Gọi ngay ${phone}`}><Phone size={20} aria-hidden="true" />Gọi ngay</button> : null}
      {feedback ? <button className="r" onClick={() => nav('/feedback')}><PenLine size={20} aria-hidden="true" />Phản ánh</button> : null}
    </div>
  );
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
