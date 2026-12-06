import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { pledgeSignSchema } from '@cas/shared';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AppBar, Bell, ChevronRight, Empty, ErrorState, Field, Icon, Phone, Skeleton, Users } from '../components/ui';
import { ApiError, api, assetUrl, authed } from '../lib/api';
import { fmtDate, useFeatures, useHome } from '../lib/hooks';
import { useMe } from '../lib/useMe';
import { callPhone, openLink } from '../lib/zalo';
import { ProfileForm } from './Feedback';
import { Stars } from './Home';

const listState = (q: any, rows: number, emptyTitle: string) => (q.isLoading ? <Skeleton h={68} n={3} /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : rows === 0 ? <Empty title={emptyTitle} /> : null);

// ---------- Thông báo ----------
export function Notices() {
  const me = useMe();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['notices'], queryFn: () => authed<{ items: { id: number; title: string; content: string; sentAt: string; scope: string; read: boolean }[] }>('/me/notices') });
  const [open, setOpen] = useState<number | null>(null);
  const read = useMutation({ mutationFn: (id: number) => authed(`/me/notices/${id}/read`, { method: 'POST' }), onSuccess: () => { qc.invalidateQueries({ queryKey: ['notices'] }); me.refresh(); } });
  const st = listState(q, q.data?.items.length ?? 0, 'Chưa có thông báo nào');
  return (
    <>
      <AppBar title="Thông báo" />
      <div className="page">
        {me.data && !me.data.hamletId ? <div className="note">Chọn tổ dân phố để nhận cả thông báo riêng của tổ. <Link to="/hamlet">Chọn ngay</Link></div> : null}
        {st ?? <div className="rows">{q.data!.items.map((n) => (
          <div key={n.id} className="acc"><button onClick={() => { setOpen(open === n.id ? null : n.id); if (!n.read) read.mutate(n.id); }}><span style={{ display: 'flex', gap: 10, alignItems: 'center' }}><span className={`ic c${n.read ? '6' : '1'}`} style={{ width: 38, height: 38, borderRadius: 11, display: 'grid', placeItems: 'center' }}><Bell size={20} /></span><span><b>{n.title}</b><br /><span className="sub">{n.scope} · {fmtDate(n.sentAt)}</span></span></span>{!n.read ? <span className="pillx">Mới</span> : null}</button>
            {open === n.id ? <div className="body" style={{ whiteSpace: 'pre-wrap' }}>{n.content}</div> : null}</div>))}</div>}
      </div>
    </>
  );
}

// ---------- Ý kiến & đánh giá ----------
export function Ratings() {
  const [stars, setStars] = useState(0);
  const [field, setField] = useState('Thủ tục hành chính');
  const [comment, setComment] = useState('');
  const send = useMutation({ mutationFn: () => authed('/me/ratings', { method: 'POST', body: { stars, field, comment } }) });
  return (
    <>
      <AppBar title="Ý kiến & đánh giá" />
      <div className="page">
        <div className="card"><b>Mức độ hài lòng với UBND xã</b>
          <Stars value={stars} onChange={setStars} />
          <div className="field"><span className="label">Lĩnh vực</span><div className="chips">{['Thủ tục hành chính', 'Tiếp dân', 'Trật tự đô thị', 'Môi trường'].map((x) => <button key={x} type="button" className={`chip${field === x ? ' on' : ''}`} onClick={() => setField(x)}>{x}</button>)}</div></div>
          <Field label="Góp ý thêm" hint="Không bắt buộc"><textarea className="textarea" value={comment} maxLength={1000} onChange={(e) => setComment(e.target.value)} /></Field>
          {send.isError ? <span className="err-text" role="alert">{(send.error as Error).message}</span> : null}
          {send.isSuccess ? <div className="note">Cảm ơn bạn đã đánh giá.</div> : <button className="btn block" style={{ marginTop: 12 }} disabled={!stars || send.isPending} onClick={() => send.mutate()}>{send.isPending ? 'Đang gửi…' : 'Gửi đánh giá'}</button>}
        </div>
      </div>
    </>
  );
}

// ---------- Đường dây nóng ----------
export function Hotlines() {
  const q = useQuery({ queryKey: ['hotlines'], queryFn: () => api<{ items: { id: number; name: string; phone: string; note: string; icon: string; color: string }[] }>('/public/hotlines') });
  const st = listState(q, q.data?.items.length ?? 0, 'Chưa có số điện thoại nào');
  return (
    <>
      <AppBar title="Đường dây nóng" />
      <div className="page">{st ?? <div className="rows">{q.data!.items.map((h) => (
        <div key={h.id} className="row flat"><span className={`ic ${h.color}`}><Icon name={h.icon} size={22} /></span><div className="tx"><b>{h.name}</b><small>{h.phone ? (h.note && h.note !== h.phone ? `${h.phone} · ${h.note}` : h.phone) : h.note || 'Đang cập nhật số'}</small></div>
          {h.phone ? <button className="callbtn" onClick={() => callPhone(h.phone)} aria-label={`Gọi ${h.name}`}><Phone size={20} /></button> : null}</div>))}</div>}</div>
    </>
  );
}

// ---------- Phổ biến pháp luật ----------
export function Legal() {
  const q = useQuery({ queryKey: ['legal'], queryFn: () => api<{ items: { id: number; title: string; summary: string; url: string; icon: string; color: string }[] }>('/public/legal') });
  const st = listState(q, q.data?.items.length ?? 0, 'Chưa có nội dung');
  return (
    <>
      <AppBar title="Phổ biến pháp luật" />
      <div className="page">{st ?? <div className="rows">{q.data!.items.map((d) => (
        <button key={d.id} className="row" disabled={!d.url} onClick={() => d.url && openLink(d.url)}><span className={`ic ${d.color}`}><Icon name={d.icon} size={22} /></span><div className="tx"><b>{d.title}</b><small>{d.summary}{!d.url ? ' · (chưa có liên kết)' : ''}</small></div>{d.url ? <ChevronRight size={20} className="go" /> : null}</button>))}</div>}</div>
    </>
  );
}

// ---------- Văn hóa – Du lịch ----------
export function Culture() {
  const q = useQuery({ queryKey: ['culture'], queryFn: () => api<{ items: { id: number; name: string; type: string; description: string; address: string; hamlet: string }[] }>('/public/culture') });
  const st = listState(q, q.data?.items.length ?? 0, 'Chưa có địa điểm nào');
  return (
    <>
      <AppBar title="Văn hóa – Du lịch" />
      <div className="page">{st ?? <div className="rows">{q.data!.items.map((c) => (
        <article key={c.id} className="card" style={{ display: 'grid', gap: 4 }}><span className="pillx b" style={{ justifySelf: 'start' }}>{c.type}</span><b>{c.name}</b>{c.description ? <span className="sub">{c.description}</span> : null}{c.address || c.hamlet ? <span className="sub">{[c.address, c.hamlet && `TDP ${c.hamlet}`].filter(Boolean).join(' · ')}</span> : null}</article>))}</div>}</div>
    </>
  );
}

// ---------- Giới thiệu xã ----------
export function About() {
  const home = useHome();
  const q = useQuery({ queryKey: ['portal'], queryFn: () => api<{ directory: { id: number; title: string; holderName: string; phone: string; description: string }[]; timeline: { id: number; label: string; contentHtml: string }[]; address: any }>('/public/portal') });
  const { on } = useFeatures();
  const s = home.data?.setting;
  return (
    <>
      <AppBar title="Giới thiệu xã" />
      <div className="page">
        {s ? <div className="card"><p style={{ fontSize: 14, lineHeight: 1.6, margin: 0 }}>{s.addressIntro || `${s.unitName}.`}</p>
          {s.facts.population ? <div className="kvrow"><span>Dân số</span><b>{s.facts.population}</b></div> : null}{s.facts.area ? <div className="kvrow"><span>Diện tích</span><b>{s.facts.area}</b></div> : null}
          <div className="kvrow"><span>Địa chỉ</span><b style={{ textAlign: 'right' }}>{s.address}</b></div>{s.workingHours ? <div className="kvrow"><span>Giờ làm việc</span><b style={{ textAlign: 'right' }}>{s.workingHours}</b></div> : null}</div> : null}
        {q.isLoading ? <Skeleton h={68} n={3} /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : (
          <>
            <section className="sec"><h2 className="sec-h">Bộ máy</h2><p className="sec-sub">Do UBND xã cập nhật</p>
              <div className="rows">{q.data!.directory.map((d) => <div key={d.id} className="row flat"><span className="ic c1"><Icon name="landmark" size={22} /></span><div className="tx"><b>{d.title}{d.holderName ? ` — ${d.holderName}` : ''}</b><small>{d.description}</small></div>{d.phone ? <button className="callbtn" onClick={() => callPhone(d.phone)} aria-label={`Gọi ${d.title}`}><Phone size={20} /></button> : null}</div>)}</div></section>
            {on('timeline') && q.data!.timeline.length ? <section className="sec"><h2 className="sec-h">Lịch sử hình thành</h2>{q.data!.timeline.map((t) => <div key={t.id} className="card"><b>{t.label}</b><div className="rich" dangerouslySetInnerHTML={{ __html: t.contentHtml }} /></div>)}</section> : null}
            {on('reception') ? <Link className="row" to="/reception"><span className="ic c6"><Icon name="calendar" size={22} /></span><div className="tx"><b>Lịch tiếp dân</b><small>Công an xã, UBND xã</small></div><ChevronRight size={20} className="go" /></Link> : null}
          </>)}
      </div>
    </>
  );
}

// ---------- Cam kết ----------
interface Pledge { id: number; title: string; audience: string; content: string; icon: string; fileType?: string; fileName?: string; fileUrl?: string; fileHtml?: string }
export function PledgeList() {
  const q = useQuery({ queryKey: ['pledges'], queryFn: () => api<{ items: Pledge[] }>('/public/pledges') });
  const st = listState(q, q.data?.items.length ?? 0, 'Chưa có mẫu cam kết');
  return (
    <>
      <AppBar title="Cam kết" />
      <div className="page">{st ?? <div className="rows">{q.data!.items.map((p) => <Link key={p.id} className="row" to={`/pledges/${p.id}`}><span className="ic c4"><Icon name={p.icon} size={22} /></span><div className="tx"><b>{p.title}</b><small>{[p.audience, p.fileType ? 'Có văn bản đính kèm' : ''].filter(Boolean).join(' · ')}</small></div><ChevronRight size={20} className="go" /></Link>)}</div>}</div>
    </>
  );
}

function SignaturePad({ onChange }: { onChange: (dataUrl: string) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  useEffect(() => { const c = ref.current!; const r = c.getBoundingClientRect(); c.width = r.width * 2; c.height = r.height * 2; const g = c.getContext('2d')!; g.scale(2, 2); g.lineWidth = 2.2; g.lineCap = 'round'; g.strokeStyle = '#1d1f24'; }, []);
  const pos = (e: React.PointerEvent) => { const r = ref.current!.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as const; };
  return (
    <div>
      <canvas ref={ref} className="sig" aria-label="Khung ký tên"
        onPointerDown={(e) => { drawing.current = true; ref.current!.setPointerCapture(e.pointerId); const g = ref.current!.getContext('2d')!; const [x, y] = pos(e); g.beginPath(); g.moveTo(x, y); }}
        onPointerMove={(e) => { if (!drawing.current) return; const g = ref.current!.getContext('2d')!; const [x, y] = pos(e); g.lineTo(x, y); g.stroke(); }}
        onPointerUp={() => { drawing.current = false; onChange(ref.current!.toDataURL('image/png')); }} />
      <button type="button" className="link-btn" onClick={() => { const c = ref.current!; c.getContext('2d')!.clearRect(0, 0, c.width, c.height); onChange(''); }}>Xóa chữ ký</button>
    </div>
  );
}

function PledgeDocument({ p }: { p: Pledge }) {
  const url = p.fileUrl ? assetUrl(p.fileUrl) : '';
  return (
    <section className="card" style={{ display: 'grid', gap: 10 }} aria-label="Nội dung cam kết">
      <b>{p.title}</b>
      {p.content ? <p className="sub" style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{p.content}</p> : null}
      {p.fileType === 'docx' && p.fileHtml ? <div className="doc-box rich" dangerouslySetInnerHTML={{ __html: p.fileHtml }} /> : null}
      {p.fileType === 'pdf' && url ? <iframe className="pdf-frame" src={url} title={p.fileName || p.title} /> : null}
      {url ? <button type="button" className="btn ghost small" style={{ justifySelf: 'start' }} onClick={() => openLink(url)}>{p.fileType === 'pdf' ? 'Mở bản PDF toàn màn hình' : 'Tải bản gốc (Word)'}</button> : null}
    </section>
  );
}

export function PledgeSign() {
  const { id } = useParams();
  const nav = useNavigate();
  const me = useMe();
  const q = useQuery({ queryKey: ['pledges'], queryFn: () => api<{ items: Pledge[] }>('/public/pledges') });
  const p = q.data?.items.find((x) => String(x.id) === id);
  const [v, setV] = useState({ agree: false, signature: '' });
  const [err, setErr] = useState<Record<string, string>>({});
  const send = useMutation({ mutationFn: () => authed(`/me/pledges/${id}/sign`, { method: 'POST', body: { ...v, name: me.data?.fullName ?? '', address: me.data?.address ?? '' } }), onError: (e) => setErr(e instanceof ApiError && e.fields ? e.fields : { _: (e as Error).message }) });
  const submit = () => { const body = { ...v, name: me.data?.fullName ?? '', address: me.data?.address ?? '' }; const r = pledgeSignSchema.safeParse(body); if (!r.success) { const e: Record<string, string> = {}; for (const i of r.error.issues) e[String(i.path[0])] ??= i.message; setErr(e); return; } if (!v.signature) { setErr({ signature: 'Vui lòng ký tên vào khung bên dưới' }); return; } setErr({}); send.mutate(); };
  if (me.data && !me.data.profileComplete) return <><AppBar title="Ký cam kết" /><ProfileForm me={me.data} title="Điền thông tin để ký cam kết" onDone={(m) => me.set(m)} /></>;
  if (send.isSuccess) return <><AppBar title="Ký cam kết" /><div className="page"><div className="state"><h2>Cảm ơn bạn đã ký cam kết</h2><p className="sub">Bản cam kết đã được gửi tới UBND xã.</p></div><button className="btn block" onClick={() => nav('/pledges')}>Về danh sách cam kết</button></div></>;
  return (
    <>
      <AppBar title="Ký cam kết" />
      <div className="page">
        {!p ? <Skeleton h={120} /> : <PledgeDocument p={p} />}
        <div className="card" style={{ display: 'grid', gap: 10 }}><div><small className="sub">Họ và tên</small><br /><b>{me.data?.fullName}</b></div><div><small className="sub">Địa chỉ</small><br /><b>{me.data?.address}</b>{me.data?.hamletName ? ` · ` : ''}</div></div>
        <Field label="Chữ ký" req error={err.signature}><SignaturePad onChange={(s) => setV({ ...v, signature: s })} /></Field>
        <label className={`radio${v.agree ? ' on' : ''}`}><input type="checkbox" checked={v.agree} onChange={(e) => setV({ ...v, agree: e.target.checked })} /><span>Tôi đã đọc và đồng ý nội dung cam kết</span></label>
        {err.agree ? <span className="err-text" role="alert">{err.agree}</span> : null}{err._ ? <span className="err-text" role="alert">{err._}</span> : null}
        <button className="btn block" disabled={send.isPending} onClick={submit}>{send.isPending ? 'Đang gửi…' : 'Xác nhận'}</button>
      </div>
    </>
  );
}

// ---------- Tổ dân phố ----------
interface Hamlet { id: number; name: string; area: string; leaderName: string; leaderPhone: string; officers: { id: number; fullName: string; phone: string }[] }
export function HamletPage() {
  const me = useMe();
  const { on } = useFeatures();
  const list = useQuery({ queryKey: ['hamlets'], queryFn: () => api<{ items: Hamlet[] }>('/public/hamlets') });
  const items = list.data?.items ?? [];
  const areas = useMemo(() => [...new Set(items.map((h) => h.area || 'Chưa phân khu vực'))], [items]);
  const mine = items.find((h) => h.id === me.data?.hamletId);
  const [area, setArea] = useState<string>('');
  const [sel, setSel] = useState<number | ''>('');
  useEffect(() => { if (mine) { setArea(mine.area || 'Chưa phân khu vực'); setSel(mine.id); } }, [mine?.id]);
  const save = useMutation({ mutationFn: () => authed('/me/hamlet', { method: 'PATCH', body: { hamletId: sel } }), onSuccess: () => me.refresh() });
  const inArea = items.filter((h) => (h.area || 'Chưa phân khu vực') === area);
  return (
    <>
      <AppBar title="Tổ dân phố" back={false} />
      <div className="page">
        <div className="note">Chọn tổ dân phố để nhận thông báo đúng khu dân cư. Bạn có thể đổi bất cứ lúc nào; không cần đăng ký tài khoản.</div>
        {list.isLoading ? <Skeleton h={50} n={2} /> : list.isError ? <ErrorState error={list.error} onRetry={() => list.refetch()} /> : (
          <>
            <Field label="Khu vực (phường cũ)" req><select className="select" value={area} onChange={(e) => { setArea(e.target.value); setSel(''); }}><option value="">– Chọn khu vực –</option>{areas.map((a) => <option key={a}>{a}</option>)}</select></Field>
            <Field label="Tổ dân phố" req><select className="select" value={sel} onChange={(e) => setSel(e.target.value ? Number(e.target.value) : '')} disabled={!area}><option value="">– Chọn tổ –</option>{inArea.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}</select></Field>
            {save.isError ? <span className="err-text" role="alert">{(save.error as Error).message}</span> : null}
            <button className="btn block" disabled={!sel || save.isPending} onClick={() => save.mutate()}>{save.isPending ? 'Đang lưu…' : 'Lưu tổ dân phố'}</button>
          </>)}
        {mine ? (
          <section className="sec"><h2 className="sec-h">{mine.name}{mine.area ? ` · ${mine.area}` : ''}</h2><p className="sec-sub">Liên hệ khu dân cư</p>
            <div className="rows">
              <div className="row flat"><span className="ic c3"><Icon name="user" size={22} /></span><div className="tx"><b>Tổ trưởng tổ dân phố</b><small>{mine.leaderName || '[Chưa cập nhật]'}{mine.leaderPhone ? ` · ${mine.leaderPhone}` : ''}</small></div>{mine.leaderPhone ? <button className="callbtn" onClick={() => callPhone(mine.leaderPhone)} aria-label="Gọi tổ trưởng"><Phone size={20} /></button> : null}</div>
              {on('officers') ? (mine.officers.length ? mine.officers.map((o) => <div key={o.id} className="row flat"><span className="ic c2"><Icon name="officer" size={22} /></span><div className="tx"><b>Cảnh sát khu vực phụ trách</b><small>{o.fullName} · {o.phone}</small></div><button className="callbtn" onClick={() => callPhone(o.phone)} aria-label={`Gọi ${o.fullName}`}><Phone size={20} /></button></div>) : <div className="row flat"><span className="ic c2"><Icon name="officer" size={22} /></span><div className="tx"><b>Cảnh sát khu vực phụ trách</b><small>[Chưa cập nhật]</small></div></div>) : null}
              {on('broadcast') ? <Link className="row" to="/notices"><span className="ic c1"><Bell size={22} /></span><div className="tx"><b>Thông báo của tổ</b><small>Họp tổ, thu quỹ, vệ sinh, lịch sinh hoạt{me.data?.unreadNotices ? ` · ${me.data.unreadNotices} mới` : ''}</small></div><ChevronRight size={20} className="go" /></Link> : null}
              {on('feedback') ? <Link className="row" to="/feedback"><span className="ic c4"><Icon name="pen" size={22} /></span><div className="tx"><b>Phản ánh trong tổ</b><small>Gửi phản ánh gắn với tổ dân phố của bạn</small></div><ChevronRight size={20} className="go" /></Link> : null}
            </div></section>) : null}
        <p className="sub"><Users size={14} aria-hidden="true" /> Thông tin liên hệ do UBND xã cập nhật.</p>
      </div>
    </>
  );
}
