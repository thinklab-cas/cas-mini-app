import { useMutation, useQuery } from '@tanstack/react-query';
import { UPLOAD_RULES, citizenProfileSchema, feedbackCreateSchema, type CitizenMe } from '@cas/shared';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AppBar, Field, Modal, Phone, X } from '../components/ui';
import { ApiError, api, authed } from '../lib/api';
import { useHome } from '../lib/hooks';
import { useMe } from '../lib/useMe';
import { getPosition, pickImages } from '../lib/zalo';

/** Form "Hoàn thiện thông tin cá nhân" — dùng ở luồng phản ánh và tab Cá nhân. */
export function ProfileForm({ me, onDone, title }: { me?: CitizenMe; onDone: (m: CitizenMe) => void; title?: string }) {
  const home = useHome();
  const hamlets = useQuery({ queryKey: ['hamlets'], queryFn: () => api<{ items: { id: number; name: string }[] }>('/public/hamlets') });
  const [v, setV] = useState({ fullName: me?.fullName ?? '', phone: me?.phone ?? '', nationalId: '', hamletId: me?.hamletId ?? ('' as number | ''), address: me?.address ?? '', consent: false });
  const [err, setErr] = useState<Record<string, string>>({});
  const [soon, setSoon] = useState(false);
  const label = home.data?.setting.hamletLabel ?? 'Tổ dân cư';
  const save = useMutation({
    mutationFn: () => authed<CitizenMe>('/me/profile', { method: 'PUT', body: v }),
    onSuccess: onDone,
    onError: (e) => e instanceof ApiError && e.fields ? setErr(e.fields) : setErr({ _: e instanceof Error ? e.message : 'Chưa lưu được, vui lòng thử lại' }),
  });
  const submit = () => {
    const r = citizenProfileSchema.safeParse(v);
    if (!r.success) { const e: Record<string, string> = {}; for (const i of r.error.issues) e[String(i.path[0])] ??= i.message; setErr(e); return; }
    setErr({}); save.mutate();
  };
  const set = (k: string, val: unknown) => { setV({ ...v, [k]: val }); if (err[k]) setErr({ ...err, [k]: '' }); };
  return (
    <div className="page">
      <h1 style={{ fontSize: 22 }}>{title ?? 'Hoàn thiện thông tin cá nhân'}</h1>
      <div className="note">Bạn chỉ cần nhập một lần. Thông tin được dùng để cán bộ liên hệ khi xử lý phản ánh và được bảo mật.</div>
      <button className="btn ghost small" style={{ justifySelf: 'start' }} onClick={() => setSoon(true)}>Quét CCCD (sắp có)</button>
      <Field label="Họ và tên" req error={err.fullName}><input className="input" autoComplete="name" value={v.fullName} onChange={(e) => set('fullName', e.target.value)} placeholder="Nhập họ và tên" /></Field>
      <Field label="Số điện thoại" req error={err.phone}><input className="input" inputMode="tel" autoComplete="tel" value={v.phone} onChange={(e) => set('phone', e.target.value)} placeholder="Ví dụ: 0912 345 678" /></Field>
      <Field label="Số căn cước công dân (CCCD)" req error={err.nationalId} hint={me?.nationalIdMasked ? `Đã lưu: ${me.nationalIdMasked}. Nhập lại số đầy đủ để cập nhật.` : '12 chữ số, được mã hóa khi lưu'}><input className="input" inputMode="numeric" maxLength={12} value={v.nationalId} onChange={(e) => set('nationalId', e.target.value.replace(/\D/g, ''))} placeholder="Nhập 12 chữ số" /></Field>
      <Field label={`${label} cư trú`} req error={err.hamletId}><select className="select" value={v.hamletId} onChange={(e) => set('hamletId', e.target.value ? Number(e.target.value) : '')}><option value="">Chọn {label.toLowerCase()}</option>{hamlets.data?.items.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}</select></Field>
      <Field label="Địa chỉ" req error={err.address}><input className="input" autoComplete="street-address" value={v.address} onChange={(e) => set('address', e.target.value)} placeholder="Số nhà, thôn/xóm, đường…" /></Field>
      <label className={`radio${v.consent ? ' on' : ''}`} style={{ borderColor: err.consent ? 'var(--c-danger)' : undefined }}><input type="checkbox" checked={v.consent} onChange={(e) => set('consent', e.target.checked)} /><span>Tôi đồng ý để {home.data?.setting.unitName ?? 'Công an'} xử lý thông tin cá nhân của tôi nhằm tiếp nhận và giải quyết phản ánh (theo Nghị định 13/2023/NĐ-CP).</span></label>
      {err.consent ? <span className="err-text" role="alert">{err.consent}</span> : null}
      {err._ ? <span className="err-text" role="alert">{err._}</span> : null}
      <button className="btn block" disabled={save.isPending} onClick={submit}>{save.isPending ? 'Đang lưu…' : 'Xác nhận'}</button>
      {soon ? <Modal title="Quét CCCD" center onClose={() => setSoon(false)}><p style={{ margin: 0 }}>Tính năng đang phát triển. Hiện bạn vui lòng nhập tay các thông tin.</p><button className="btn block" onClick={() => setSoon(false)}>Đã hiểu</button></Modal> : null}
    </div>
  );
}

interface Pic { file: File; url: string }

export default function FeedbackPage() {
  const nav = useNavigate();
  const me = useMe();
  const cats = useQuery({ queryKey: ['fb-cats'], queryFn: () => api<{ items: { id: number; name: string }[] }>('/public/feedback-categories') });
  const [v, setV] = useState({ title: '', categoryId: '' as number | '', content: '', location: '', isAnonymous: true });
  const [pics, setPics] = useState<Pic[]>([]);
  const [gps, setGps] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsMsg, setGpsMsg] = useState('');
  const [err, setErr] = useState<Record<string, string>>({});
  const [done, setDone] = useState<{ code: string } | null>(null);
  const [progress, setProgress] = useState('');
  const send = useMutation({
    mutationFn: async () => {
      const uploadIds: number[] = [];
      for (const [i, p] of pics.entries()) {
        setProgress(`Đang tải ảnh ${i + 1}/${pics.length}…`);
        const fd = new FormData(); fd.append('file', p.file, p.file.name);
        uploadIds.push((await authed<{ id: number }>('/me/uploads', { method: 'POST', form: fd })).id);
      }
      setProgress('Đang gửi phản ánh…');
      return authed<{ code: string }>('/me/feedbacks', { method: 'POST', body: { ...v, categoryId: v.categoryId || null, lat: gps?.lat ?? null, lng: gps?.lng ?? null, uploadIds } });
    },
    onSuccess: (r) => { setDone(r); me.refresh(); },
    onError: (e) => {
      setProgress('');
      if (e instanceof ApiError && e.code === 'PROFILE_INCOMPLETE') { me.refresh(); return; }
      setErr(e instanceof ApiError && e.fields ? e.fields : { _: e instanceof Error ? e.message : 'Chưa gửi được, vui lòng thử lại' });
    },
  });

  if (me.isLoading) return <><AppBar title="Gửi phản ánh" /><div className="page"><div className="skeleton" style={{ height: 300 }} /></div></>;
  if (me.data && !me.data.profileComplete) return <><AppBar title="Gửi phản ánh" /><ProfileForm me={me.data} onDone={(m) => me.set(m)} /></>;
  if (done) return (
    <><AppBar title="Đã gửi phản ánh" back={false} /><div className="page"><div className="state"><div className="ico-box tone-green"><span style={{ fontSize: 34 }}>✓</span></div><h2>Cảm ơn bạn đã gửi phản ánh</h2>
      <p className="sub" style={{ margin: 0 }}>Mã tra cứu của bạn:</p><div style={{ fontSize: 22, fontWeight: 800, letterSpacing: 1 }}>{done.code}</div><p className="sub" style={{ margin: 0 }}>Cán bộ sẽ tiếp nhận và trả lời. Bạn xem kết quả trong mục Cá nhân › Phản ánh đã gửi.</p></div>
      <Link className="btn block" to="/me/feedbacks">Xem phản ánh đã gửi</Link><Link className="btn ghost block" to="/">Về trang chủ</Link></div></>
  );

  const set = (k: string, val: unknown) => { setV({ ...v, [k]: val }); if (err[k]) setErr({ ...err, [k]: '' }); };
  const addPics = async () => {
    const files = await pickImages(UPLOAD_RULES.maxFiles - pics.length);
    const next = [...pics]; const msgs: string[] = [];
    for (const f of files) {
      if (next.length >= UPLOAD_RULES.maxFiles) { msgs.push(`Chỉ gửi tối đa ${UPLOAD_RULES.maxFiles} ảnh`); break; }
      if (!(UPLOAD_RULES.allowedMime as readonly string[]).includes(f.type)) { msgs.push(`“${f.name}” không phải ảnh JPG, PNG hoặc WebP`); continue; }
      if (f.size > UPLOAD_RULES.maxBytes) { msgs.push(`“${f.name}” lớn hơn 5MB`); continue; }
      next.push({ file: f, url: URL.createObjectURL(f) });
    }
    setPics(next); setErr({ ...err, pics: msgs.join('. ') });
  };
  const submit = () => {
    const r = feedbackCreateSchema.safeParse({ ...v, categoryId: v.categoryId || null, uploadIds: [] });
    if (!r.success) { const e: Record<string, string> = {}; for (const i of r.error.issues) e[String(i.path[0])] ??= i.message; setErr(e); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    setErr({}); send.mutate();
  };
  return (
    <>
      <AppBar title="Gửi phản ánh" />
      <div className="page">
        <Link to="/me/feedbacks" className="link-btn" style={{ justifySelf: 'end' }}>Lịch sử phản ánh</Link>
        <div className="note">Vui lòng cung cấp thông tin chính xác và đầy đủ để chúng tôi xử lý nhanh chóng. Trường hợp khẩn cấp, hãy gọi trực ban.</div>
        <Field label="Loại phản ánh"><select className="select" value={v.categoryId} onChange={(e) => set('categoryId', e.target.value ? Number(e.target.value) : '')}><option value="">Chọn loại phản ánh (không bắt buộc)</option>{cats.data?.items.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
        <Field label="Tiêu đề" req error={err.title}><input className="input" maxLength={200} value={v.title} onChange={(e) => set('title', e.target.value)} placeholder="Tóm tắt vấn đề" /></Field>
        <Field label="Nội dung" req error={err.content}><textarea className="textarea" maxLength={5000} value={v.content} onChange={(e) => set('content', e.target.value)} placeholder="Mô tả chi tiết: chuyện gì, khi nào, ai liên quan…" /></Field>
        <Field label="Địa điểm" req error={err.location}><input className="input" maxLength={300} value={v.location} onChange={(e) => set('location', e.target.value)} placeholder="Nơi xảy ra sự việc" /></Field>
        <Field label={`Ảnh đính kèm (tối đa ${UPLOAD_RULES.maxFiles} ảnh, mỗi ảnh ≤ 5MB)`} error={err.pics ?? err.uploadIds}>
          <div className="thumbs">{pics.map((p, i) => <div key={p.url} className="thumb"><img src={p.url} alt={`Ảnh ${i + 1}`} /><button onClick={() => setPics(pics.filter((x) => x !== p))} aria-label={`Xóa ảnh ${i + 1}`}><span><X size={16} /></span></button></div>)}
            {pics.length < UPLOAD_RULES.maxFiles ? <button type="button" className="add-img" onClick={addPics}>＋<span>Thêm ảnh</span></button> : null}</div>
        </Field>
        <Field label="Vị trí GPS (không bắt buộc)" hint="Giúp cán bộ tìm đúng nơi xảy ra sự việc. Chỉ gửi khi bạn bấm lấy vị trí.">
          <button type="button" className="btn ghost small" style={{ justifySelf: 'start' }} onClick={async () => { try { setGps(await getPosition()); setGpsMsg(''); } catch (e) { setGps(null); setGpsMsg((e as Error).message); } }}>{gps ? '✓ Đã lấy vị trí — bấm để lấy lại' : 'Lấy vị trí hiện tại'}</button>
          {gpsMsg ? <span className="err-text">{gpsMsg}</span> : null}
        </Field>
        <div className="field"><span className="label">Thông tin người gửi</span>
          <label className={`radio${v.isAnonymous ? ' on' : ''}`}><input type="radio" name="anon" checked={v.isAnonymous} onChange={() => set('isAnonymous', true)} /><span><b>Gửi ẩn danh</b><br /><span className="sub">Cán bộ không thấy họ tên, số điện thoại của bạn</span></span></label>
          <label className={`radio${!v.isAnonymous ? ' on' : ''}`}><input type="radio" name="anon" checked={!v.isAnonymous} onChange={() => set('isAnonymous', false)} /><span><b>Công khai thông tin cá nhân</b><br /><span className="sub">Để cán bộ có thể liên hệ lại với bạn</span></span></label></div>
        {err._ ? <span className="err-text" role="alert">{err._}</span> : null}
        <button className="btn block" disabled={send.isPending} onClick={submit}>{send.isPending ? progress || 'Đang gửi…' : 'Gửi phản ánh'}</button>
        <a className="btn call block" href="tel:113"><Phone size={20} aria-hidden="true" />Khẩn cấp: gọi 113</a>
      </div>
    </>
  );
}
