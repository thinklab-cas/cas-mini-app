import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CITIZEN_STEP_LABEL, UPLOAD_RULES, citizenProfileSchema, feedbackCreateSchema, type CitizenMe, type FeedbackDto } from '@cas/shared';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AppBar, Empty, ErrorState, Field, Modal, Phone, Skeleton, X } from '../components/ui';
import { ApiError, api, assetUrl, authed } from '../lib/api';
import { fmtDate, useFeatures, useHome } from '../lib/hooks';
import { useMe } from '../lib/useMe';
import { getPosition, pickImages } from '../lib/zalo';
import { Stars } from './Home';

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
const tone = ['p', 'b', 'b', 'b', 'g'];
const stepTag = (f: { step: number }) => `pillx ${tone[f.step] ?? ''}`;

export default function FeedbackPage() {
  const me = useMe();
  const [tab, setTab] = useState<'send' | 'mine'>('send');
  const gate = me.data && !me.data.profileComplete && (me.error as any)?.code !== 'x';
  void gate;
  return (
    <>
      <AppBar title="Phản ánh – kiến nghị" />
      <div className="page" style={{ paddingBottom: 0 }}>
        <div className="tabs" role="tablist"><button role="tab" aria-selected={tab === 'send'} className={tab === 'send' ? 'on' : ''} onClick={() => setTab('send')}>Gửi phản ánh</button><button role="tab" aria-selected={tab === 'mine'} className={tab === 'mine' ? 'on' : ''} onClick={() => setTab('mine')}>Phản ánh của tôi{me.data?.unseenReplies ? ` (${me.data.unseenReplies})` : ''}</button></div>
      </div>
      {tab === 'send' ? <SendForm onSent={() => setTab('mine')} /> : <MyList />}
    </>
  );
}

function SendForm({ onSent }: { onSent: () => void }) {
  const me = useMe();
  const home = useHome();
  const qc = useQueryClient();
  const cats = useQuery({ queryKey: ['fb-cats'], queryFn: () => api<{ items: { id: number; name: string; color: string; isPolice: boolean }[] }>('/public/feedback-categories') });
  const [v, setV] = useState({ categoryId: '' as number | '', content: '', location: '', isAnonymous: false, contactName: '', contactPhone: '' });
  const [pics, setPics] = useState<Pic[]>([]);
  const [gps, setGps] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsMsg, setGpsMsg] = useState('');
  const [err, setErr] = useState<Record<string, string>>({});
  const [done, setDone] = useState<{ code: string } | null>(null);
  const [needProfile, setNeedProfile] = useState(false);
  const [progress, setProgress] = useState('');
  const anonAllowed = home.data?.setting.privacy.anonymousAllowed !== false;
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
    onSuccess: (r) => { setDone(r); qc.invalidateQueries({ queryKey: ['my-fb'] }); me.refresh(); },
    onError: (e) => {
      setProgress('');
      if (e instanceof ApiError && e.code === 'PROFILE_INCOMPLETE') { setNeedProfile(true); return; }
      setErr(e instanceof ApiError && e.fields ? e.fields : { _: e instanceof Error ? e.message : 'Chưa gửi được, vui lòng thử lại' });
    },
  });
  // Chế độ cũ (tính năng "citizen_profile_gate" được bật lại): yêu cầu hồ sơ + CCCD trước khi gửi.
  if (needProfile && me.data) return <ProfileForm me={me.data} onDone={(m) => { me.set(m); setNeedProfile(false); }} />;
  if (done) return (
    <div className="page"><div className="state"><div className="ico-box tone-green"><span style={{ fontSize: 34 }}>✓</span></div><h2>Cảm ơn bạn đã gửi phản ánh</h2>
      <p className="sub" style={{ margin: 0 }}>Mã tra cứu của bạn:</p><div style={{ fontSize: 22, fontWeight: 800, letterSpacing: 1 }}>{done.code}</div>
      <p className="sub" style={{ margin: 0 }}>Cán bộ sẽ tiếp nhận và phản hồi. Bạn theo dõi tiến trình ở mục “Phản ánh của tôi”.</p></div>
      <button className="btn block" onClick={onSent}>Xem phản ánh của tôi</button><Link className="btn ghost block" to="/">Về trang chủ</Link></div>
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
    if (!v.categoryId) { setErr({ categoryId: 'Vui lòng chọn lĩnh vực' }); return; }
    const r = feedbackCreateSchema.safeParse({ ...v, categoryId: v.categoryId || null, uploadIds: [] });
    if (!r.success) { const e: Record<string, string> = {}; for (const i of r.error.issues) e[String(i.path[0])] ??= i.message; setErr(e); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    setErr({}); send.mutate();
  };
  const police = cats.data?.items.find((c) => c.id === v.categoryId)?.isPolice;
  return (
    <div className="page">
      <Field label="Lĩnh vực" req error={err.categoryId}>
        <div className="chips">{cats.data?.items.map((c) => <button key={c.id} type="button" className={`chip${v.categoryId === c.id ? ' on' : ''}`} onClick={() => set('categoryId', c.id)}>{c.name}</button>)}</div>
      </Field>
      <Field label="Nội dung" req error={err.content}><textarea className="textarea" maxLength={5000} value={v.content} onChange={(e) => set('content', e.target.value)} placeholder="Mô tả sự việc, thời gian xảy ra" /></Field>
      <Field label={`Hình ảnh (tối đa ${UPLOAD_RULES.maxFiles} ảnh, mỗi ảnh ≤ 5MB)`} hint="Chưa hỗ trợ gửi video" error={err.pics ?? err.uploadIds}>
        <div className="thumbs">{pics.map((p, i) => <div key={p.url} className="thumb"><img src={p.url} alt={`Ảnh ${i + 1}`} /><button onClick={() => setPics(pics.filter((x) => x !== p))} aria-label={`Xóa ảnh ${i + 1}`}><span><X size={16} /></span></button></div>)}
          {pics.length < UPLOAD_RULES.maxFiles ? <button type="button" className="add-img" onClick={addPics}>＋<span>Thêm ảnh</span></button> : null}</div>
      </Field>
      <Field label="Vị trí" hint="Lấy vị trí hiện tại hoặc nhập địa điểm bên dưới">
        <button type="button" className="btn ghost small" style={{ justifySelf: 'start' }} onClick={async () => { try { setGps(await getPosition()); setGpsMsg(''); } catch (e) { setGps(null); setGpsMsg((e as Error).message); } }}>{gps ? '✓ Đã lấy vị trí — bấm để lấy lại' : 'Lấy vị trí hiện tại'}</button>
        {gpsMsg ? <span className="err-text">{gpsMsg}</span> : null}
        <input className="input" maxLength={300} value={v.location} onChange={(e) => set('location', e.target.value)} placeholder="Địa chỉ nơi xảy ra sự việc" />
      </Field>
      <div className="field"><span className="label">Tổ dân phố</span><div className="sub">{me.data?.hamletName ? `${me.data.hamletName} (chọn ở mục Tổ dân phố)` : 'Chưa chọn — không bắt buộc'}</div></div>
      {anonAllowed ? <label className={`radio${v.isAnonymous ? ' on' : ''}`}><input type="checkbox" checked={v.isAnonymous} onChange={(e) => set('isAnonymous', e.target.checked)} /><span><b>Gửi ẩn danh</b><br /><span className="sub">Cán bộ không thấy họ tên, số điện thoại của bạn</span></span></label> : null}
      {!v.isAnonymous ? <><Field label="Họ tên" hint="Không bắt buộc"><input className="input" autoComplete="name" value={v.contactName} onChange={(e) => set('contactName', e.target.value)} /></Field>
        <Field label="Số điện thoại nhận phản hồi" error={err.contactPhone} hint="Không bắt buộc"><input className="input" inputMode="tel" value={v.contactPhone} onChange={(e) => set('contactPhone', e.target.value)} /></Field></> : null}
      <div className="note">Thông tin chỉ dùng để xử lý phản ánh. {police ? 'Phản ánh về ANTT được chuyển cho Công an phường; ' : 'Phản ánh về ANTT được chuyển cho Công an phường; '}danh tính người gửi được giữ kín. Không thu số CCCD.</div>
      {err._ ? <span className="err-text" role="alert">{err._}</span> : null}
      <button className="btn block" disabled={send.isPending} onClick={submit}>{send.isPending ? progress || 'Đang gửi…' : 'Gửi phản ánh'}</button>
      <a className="btn call block" href="tel:113" style={{ background: 'var(--c-primary)', borderColor: 'var(--c-primary)' }}><Phone size={20} aria-hidden="true" />Khẩn cấp: gọi 113</a>
    </div>
  );
}

function MyList() {
  const q = useQuery({ queryKey: ['my-fb'], queryFn: () => authed<{ items: FeedbackDto[] }>('/me/feedbacks'), staleTime: 0 });
  return (
    <div className="page">
      {q.isLoading ? <Skeleton h={90} n={3} /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} />
        : q.data!.items.length === 0 ? <Empty title="Bạn chưa gửi phản ánh nào" hint="Có vấn đề cần phản ánh? Chuyển sang tab “Gửi phản ánh”." />
        : <div className="rows">{q.data!.items.map((f) => (
          <Link key={f.id} to={`/me/feedbacks/${f.id}`} className="row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><b style={{ fontSize: 14.5 }}>{f.title}</b><span className={stepTag(f)}>{CITIZEN_STEP_LABEL[f.step]}</span></div>
            <small className="sub">{f.field?.name ?? 'Chưa phân loại'} · {fmtDate(f.createdAt)} · {f.code}</small>
            <div className="steps">{[1, 2, 3, 4].map((i) => <span key={i} className={i <= f.step ? 'on' : ''} />)}</div>
          </Link>))}</div>}
    </div>
  );
}

export function FeedbackDetail() {
  const { id } = useParams();
  const me = useMe();
  const qc = useQueryClient();
  const { on } = useFeatures();
  const q = useQuery({ queryKey: ['my-fb', id], queryFn: async () => { const r = await authed<FeedbackDto>(`/me/feedbacks/${id}`); me.refresh(); return r; }, staleTime: 0 });
  const [stars, setStars] = useState(0);
  const rate = useMutation({ mutationFn: (n: number) => authed(`/me/feedbacks/${id}/rate`, { method: 'POST', body: { stars: n } }), onSuccess: () => qc.invalidateQueries({ queryKey: ['my-fb'] }) });
  const f = q.data;
  return (
    <>
      <AppBar title="Chi tiết phản ánh" />
      <div className="page">
        {q.isLoading ? <Skeleton h={200} /> : q.isError || !f ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : (
          <>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}><span className={stepTag(f)}>{CITIZEN_STEP_LABEL[f.step]}</span><span className="sub">{f.code} · {fmtDate(f.createdAt)}</span></div>
            <h1 style={{ fontSize: 20 }}>{f.title}</h1>
            <div className="steps">{[1, 2, 3, 4].map((i) => <span key={i} className={i <= f.step ? 'on' : ''} />)}</div>
            <div className="timeline">{CITIZEN_STEP_LABEL.map((l, i) => <div key={l} className={i > f.step ? 'pend' : ''}>{l}</div>)}</div>
            <div className="card" style={{ display: 'grid', gap: 8 }}><span className="sub">{f.field?.name ?? 'Chưa phân loại'}{f.location ? ` · ${f.location}` : ''}</span><div style={{ whiteSpace: 'pre-wrap' }}>{f.content}</div>
              {f.attachments.length ? <div className="thumbs">{f.attachments.map((u) => <a key={u} href={assetUrl(u)} target="_blank" rel="noreferrer" className="thumb"><img src={assetUrl(u)} alt="Ảnh đính kèm" /></a>)}</div> : null}</div>
            {f.replyContent ? <div className="card" style={{ borderLeft: '4px solid var(--c-success)' }}><b>Phản hồi từ UBND phường</b><div style={{ whiteSpace: 'pre-wrap', marginTop: 6 }}>{f.replyContent}</div></div> : null}
            {on('feedback.rating') && f.status === 'REPLIED' ? (f.rating ? <div className="note g">Bạn đã đánh giá {f.rating}/5 sao. Cảm ơn bạn!</div> : (
              <div className="card"><b>Bạn hài lòng với cách xử lý?</b><Stars value={stars} onChange={setStars} /><button className="btn block" disabled={!stars || rate.isPending} onClick={() => rate.mutate(stars)}>{rate.isPending ? 'Đang gửi…' : 'Gửi đánh giá'}</button></div>)) : null}
          </>)}
      </div>
    </>
  );
}
