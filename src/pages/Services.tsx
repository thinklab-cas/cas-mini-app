import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { questionCreateSchema } from '@cas/shared';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AppBar, ChevronRight, Empty, ErrorState, Field, Icon, Skeleton } from '../components/ui';
import { ApiError, api, assetUrl, authed } from '../lib/api';
import { useFeatures } from '../lib/hooks';
import { openLink } from '../lib/zalo';

interface Svc { id: number; name: string; icon: string; color: string; summary: string; description: string; url: string; qrUrl: string; field: string; agency: string; duration: string; fee: string; requirements: string }
const TONE: Record<string, string> = { green: 'c3', orange: 'c4', purple: 'c5', blue: 'c2', red: 'c1' };
const useServices = () => useQuery({ queryKey: ['services'], queryFn: () => api<{ items: Svc[]; dvcUrl: string; dvcLookupUrl: string }>('/public/services') });

/** Màn "Thủ tục hành chính": tra cứu hồ sơ, Cổng DVC, danh mục thủ tục, hỏi đáp. */
export function ServiceList() {
  const q = useServices();
  const { on } = useFeatures();
  const nav = useNavigate();
  return (
    <>
      <AppBar title="Thủ tục hành chính" />
      <div className="page">
        <div className="rows">
          <button className="row" onClick={() => openLink(q.data?.dvcLookupUrl || q.data?.dvcUrl || 'https://dichvucong.gov.vn')}><span className="ic c2"><Icon name="search" size={22} /></span><div className="tx"><b>Tra cứu hồ sơ</b><small>Nhập mã hồ sơ trên Cổng Dịch vụ công để xem trạng thái</small></div><ChevronRight size={20} className="go" /></button>
          <button className="row" onClick={() => openLink(q.data?.dvcUrl || 'https://dichvucong.gov.vn')}><span className="ic c1"><Icon name="globe" size={22} /></span><div className="tx"><b>Cổng Dịch vụ công quốc gia</b><small>Nộp hồ sơ trực tuyến</small></div><ChevronRight size={20} className="go" /></button>
        </div>
        <section className="sec"><h2 className="sec-h">Thủ tục thường gặp</h2><p className="sec-sub">Hồ sơ, lệ phí, thời gian giải quyết</p>
          {q.isLoading ? <Skeleton h={68} n={4} /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : q.data!.items.length === 0 ? <Empty title="Chưa có thủ tục nào" hint="UBND phường đang cập nhật." />
            : <div className="rows">{q.data!.items.map((s) => <Link key={s.id} className="row" to={`/procedures/${s.id}`}><span className={`ic ${TONE[s.color] ?? 'c4'}`}><Icon name={s.icon} size={22} /></span><div className="tx"><b>{s.name}</b><small>{s.summary || s.agency}</small></div><ChevronRight size={20} className="go" /></Link>)}</div>}
        </section>
        {on('procedures.qa') ? <section className="sec"><h2 className="sec-h">Hỏi đáp dịch vụ công</h2><p className="sec-sub">Gửi câu hỏi, xem giải đáp của cán bộ</p><button className="btn block" onClick={() => nav('/procedures/ask')}>Đặt câu hỏi</button><PublicQa /></section> : null}
      </div>
    </>
  );
}

function PublicQa() {
  const q = useQuery({ queryKey: ['pub-qa'], queryFn: () => api<{ items: { id: number; field: string; question: string; answer: string }[] }>('/public/questions') });
  const [open, setOpen] = useState<number | null>(null);
  if (!q.data?.items.length) return null;
  return <div className="rows">{q.data.items.map((x) => <div key={x.id} className="acc"><button onClick={() => setOpen(open === x.id ? null : x.id)}><span>{x.question}<br /><span className="sub">{x.field}</span></span></button>{open === x.id ? <div className="body" style={{ whiteSpace: 'pre-wrap' }}>{x.answer}</div> : null}</div>)}</div>;
}

export function ServiceDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const q = useServices();
  const s = q.data?.items.find((x) => String(x.id) === id);
  const [qr, setQr] = useState('');
  const target = s?.url || q.data?.dvcUrl || '';
  useEffect(() => { if (s && !s.qrUrl && target) QRCode.toDataURL(target, { margin: 1, width: 320 }).then(setQr).catch(() => setQr('')); }, [s?.id, target]);
  return (
    <>
      <AppBar title="Chi tiết thủ tục" />
      <div className="page">
        {q.isLoading ? <Skeleton h={220} /> : !s ? <Empty title="Không tìm thấy thủ tục" /> : (
          <>
            <div className="card">
              {s.field ? <span className="pillx">{s.field}</span> : null}
              <h2 style={{ fontSize: 20, margin: '10px 0 6px' }}>{s.name}</h2>
              <div className="kvrow"><span>Nơi nộp</span><b>{s.agency || '—'}</b></div><div className="kvrow"><span>Thời gian giải quyết</span><b>{s.duration || '—'}</b></div><div className="kvrow"><span>Lệ phí</span><b>{s.fee || '—'}</b></div>
              {s.requirements ? <p style={{ fontSize: 14, lineHeight: 1.6, marginTop: 12 }}><b>Thành phần hồ sơ:</b> {s.requirements}</p> : null}
              {s.description && !/^\[Nội dung giữ chỗ/.test(s.description) ? <p style={{ fontSize: 14, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{s.description}</p> : null}
            </div>
            <div className="note">Nội dung thủ tục do UBND phường cập nhật; chưa đồng bộ tự động từ Cổng Dịch vụ công.</div>
            <button className="btn block" onClick={() => openLink(target)}>Nộp trực tuyến</button>
            <button className="btn ghost block" onClick={() => nav('/reception/book')}>Đặt lịch đến làm thủ tục</button>
            {(s.qrUrl || qr) ? <div className="card" style={{ textAlign: 'center' }}><p className="sub" style={{ marginTop: 0 }}>Quét mã để mở trang nộp hồ sơ</p><img className="qr" src={s.qrUrl ? assetUrl(s.qrUrl) : qr} alt="Mã QR trang nộp hồ sơ" /></div> : null}
          </>)}
      </div>
    </>
  );
}

export function AskQuestion() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const [v, setV] = useState({ field: 'Hộ tịch', question: '', phone: '' });
  const [err, setErr] = useState<Record<string, string>>({});
  const mine = useQuery({ queryKey: ['my-questions'], queryFn: () => authed<{ items: { id: number; question: string; status: string; answer: string; field: string }[] }>('/me/questions') });
  const send = useMutation({ mutationFn: () => authed('/me/questions', { method: 'POST', body: v }), onSuccess: () => { setV({ ...v, question: '' }); qc.invalidateQueries({ queryKey: ['my-questions'] }); }, onError: (e) => setErr(e instanceof ApiError && e.fields ? e.fields : { _: (e as Error).message }) });
  const submit = () => { const r = questionCreateSchema.safeParse(v); if (!r.success) { const e: Record<string, string> = {}; for (const i of r.error.issues) e[String(i.path[0])] ??= i.message; setErr(e); return; } setErr({}); send.mutate(); };
  return (
    <>
      <AppBar title="Hỏi đáp dịch vụ công" />
      <div className="page">
        <Field label="Lĩnh vực"><select className="select" value={v.field} onChange={(e) => setV({ ...v, field: e.target.value })}>{['Hộ tịch', 'Đất đai – xây dựng', 'Kinh doanh', 'Chính sách xã hội', 'Khác'].map((x) => <option key={x}>{x}</option>)}</select></Field>
        <Field label="Câu hỏi" req error={err.question}><textarea className="textarea" value={v.question} onChange={(e) => setV({ ...v, question: e.target.value })} placeholder="Nhập câu hỏi của bạn" /></Field>
        <Field label="Số điện thoại nhận trả lời" error={err.phone} hint="Không bắt buộc"><input className="input" inputMode="tel" value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} /></Field>
        {err._ ? <span className="err-text" role="alert">{err._}</span> : null}
        {send.isSuccess ? <div className="note">Đã gửi câu hỏi. Cán bộ sẽ trả lời; bạn xem câu trả lời ngay bên dưới khi có.</div> : null}
        <button className="btn block" disabled={send.isPending} onClick={submit}>{send.isPending ? 'Đang gửi…' : 'Gửi câu hỏi'}</button>
        {mine.data?.items.length ? <section className="sec"><h2 className="sec-h">Câu hỏi của tôi</h2><div className="rows">{mine.data.items.map((x) => <div key={x.id} className="card"><b>{x.question}</b><p className="sub" style={{ margin: '4px 0 0' }}>{x.status === 'ANSWERED' ? <><span className="pillx g">Đã trả lời</span><br />{x.answer}</> : <span className="pillx y">Chờ cán bộ trả lời</span>}</p></div>)}</div></section> : null}
        <button className="btn ghost block" onClick={() => nav('/procedures')}>Quay lại thủ tục</button>
      </div>
    </>
  );
}
