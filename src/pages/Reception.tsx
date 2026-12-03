import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { appointmentCreateSchema } from '@cas/shared';
import dayjs from 'dayjs';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppBar, CalendarDays, Clock, Empty, ErrorState, Field, MapPin, Skeleton } from '../components/ui';
import { ApiError, api, authed } from '../lib/api';
import { WEEKDAY, useFeatures } from '../lib/hooks';
import { openLink } from '../lib/zalo';

interface Sch { id: number; kind: string; agency: string; title: string; content: string; date: string | null; daysText: string; timeText: string; leaderName: string; leaderTitle: string; site: { id: number; name: string } | null }
interface Dto { sites: { id: number; agency: string; name: string; address: string; description: string; directionsUrl: string }[]; regular: Sch[]; leader: Sch[] }
const AG: [string, string][] = [['UBND', 'UBND phường'], ['CA', 'Công an phường']];

export default function Reception() {
  const q = useQuery({ queryKey: ['reception'], queryFn: () => api<Dto>('/public/reception') });
  const { on } = useFeatures();
  const nav = useNavigate();
  const [ag, setAg] = useState('UBND');
  const d = q.data;
  const regular = (d?.regular ?? []).filter((s) => s.agency === ag);
  const leader = (d?.leader ?? []).filter((s) => s.agency === ag);
  const sites = (d?.sites ?? []).filter((s) => s.agency === ag);
  return (
    <>
      <AppBar title="Lịch tiếp dân" />
      <div className="page">
        <div className="tabs" role="tablist">{AG.map(([k, l]) => <button key={k} role="tab" aria-selected={ag === k} className={ag === k ? 'on' : ''} onClick={() => setAg(k)}>{l}</button>)}</div>
        {q.isLoading ? <Skeleton h={110} n={3} /> : q.isError || !d ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : (
          <>
            {regular.map((s) => (
              <article key={s.id} className="hero" style={{ borderRadius: 16, padding: 16 }}><span className="pillx" style={{ background: 'rgba(255,255,255,.2)', color: '#fff' }}>{s.title}</span>
                <p style={{ fontSize: 15, marginTop: 10, fontWeight: 600 }}>{s.daysText} · {s.timeText}</p>{s.content ? <p>{s.content}</p> : null}</article>))}
            <section className="sec"><h2 className="sec-h">Lãnh đạo tiếp dân định kỳ</h2><p className="sec-sub">Lịch cụ thể do cơ quan cập nhật</p>
              {leader.length === 0 ? <Empty icon={<CalendarDays size={30} />} title="Chưa có lịch lãnh đạo tiếp dân sắp tới" hint="Lịch được cập nhật thường xuyên. Bạn có thể gọi trực ban để được hướng dẫn." /> : (
                <div className="rows">{leader.map((s) => (
                  <article key={s.id} className="card" style={{ display: 'grid', gap: 4 }}><b>{s.title} — {WEEKDAY[dayjs(s.date).day()]}, {dayjs(s.date).format('DD/MM/YYYY')}</b>
                    {s.leaderName ? <span>{s.leaderTitle ? `${s.leaderTitle} ` : ''}<b>{s.leaderName}</b></span> : null}
                    <span className="sub" style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Clock size={16} aria-hidden="true" />{s.timeText}{s.site ? <><MapPin size={16} aria-hidden="true" /> {s.site.name}</> : null}</span>{s.content ? <span className="sub">{s.content}</span> : null}</article>))}</div>)}
            </section>
            {sites.length ? <section className="sec"><h2 className="sec-h">Địa điểm tiếp dân</h2>
              <div className="rows">{sites.map((s) => <article key={s.id} className="card" style={{ display: 'grid', gap: 6 }}><b>{s.name}</b><span style={{ display: 'flex', gap: 8 }}><MapPin size={20} style={{ flex: 'none', color: 'var(--c-success)' }} aria-hidden="true" />{s.address}</span>{s.description ? <span className="sub">{s.description}</span> : null}<button className="btn ghost small" style={{ justifySelf: 'start' }} onClick={() => openLink(s.directionsUrl)}>Chỉ đường ↗</button></article>)}</div></section> : null}
            {on('reception.appointments') ? <button className="btn block" onClick={() => nav('/reception/book')}>Đặt lịch hẹn</button> : null}
          </>)}
      </div>
    </>
  );
}

const PURPOSES = ['Thủ tục hành chính', 'Gặp lãnh đạo phường', 'Khiếu nại, kiến nghị'];
const STATUS: Record<string, [string, string]> = { PENDING: ['Chờ xác nhận', 'y'], CONFIRMED: ['Đã xác nhận', 'g'], REJECTED: ['Không tiếp nhận được', ''] };
export function BookAppointment() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const [v, setV] = useState({ purpose: PURPOSES[0], preferredDate: '', session: 'SANG' as 'SANG' | 'CHIEU', name: '', phone: '' });
  const [err, setErr] = useState<Record<string, string>>({});
  const mine = useQuery({ queryKey: ['my-appts'], queryFn: () => authed<{ items: { id: number; purpose: string; date: string; session: string; status: string }[] }>('/me/appointments') });
  const send = useMutation({ mutationFn: () => authed('/me/appointments', { method: 'POST', body: v }), onSuccess: () => { qc.invalidateQueries({ queryKey: ['my-appts'] }); setV({ ...v, preferredDate: '' }); }, onError: (e) => setErr(e instanceof ApiError && e.fields ? e.fields : { _: (e as Error).message }) });
  const submit = () => { const r = appointmentCreateSchema.safeParse(v); if (!r.success) { const e: Record<string, string> = {}; for (const i of r.error.issues) e[String(i.path[0])] ??= i.message; setErr(e); return; } setErr({}); send.mutate(); };
  return (
    <>
      <AppBar title="Đặt lịch hẹn" />
      <div className="page">
        <Field label="Nội dung cần làm việc" req><select className="select" value={v.purpose} onChange={(e) => setV({ ...v, purpose: e.target.value })}>{PURPOSES.map((p) => <option key={p}>{p}</option>)}</select></Field>
        <Field label="Ngày mong muốn" req error={err.preferredDate}><input className="input" type="date" min={dayjs().format('YYYY-MM-DD')} value={v.preferredDate} onChange={(e) => setV({ ...v, preferredDate: e.target.value })} /></Field>
        <div className="field"><span className="label">Buổi</span><div className="chips">{(['SANG', 'CHIEU'] as const).map((s) => <button key={s} type="button" className={`chip${v.session === s ? ' on' : ''}`} onClick={() => setV({ ...v, session: s })}>{s === 'SANG' ? 'Sáng' : 'Chiều'}</button>)}</div></div>
        <Field label="Họ tên" req error={err.name}><input className="input" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></Field>
        <Field label="Số điện thoại" req error={err.phone} hint="Để cán bộ xác nhận lịch"><input className="input" inputMode="tel" value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} /></Field>
        {err._ ? <span className="err-text" role="alert">{err._}</span> : null}
        {send.isSuccess ? <div className="note">Đã gửi yêu cầu đặt lịch. Cán bộ sẽ xác nhận qua số điện thoại bạn để lại.</div> : null}
        <button className="btn block" disabled={send.isPending} onClick={submit}>{send.isPending ? 'Đang gửi…' : 'Gửi yêu cầu'}</button>
        {mine.data?.items.length ? <section className="sec"><h2 className="sec-h">Lịch hẹn của tôi</h2><div className="rows">{mine.data.items.map((a) => <div key={a.id} className="card"><b>{a.purpose}</b><div className="sub">{dayjs(a.date).format('DD/MM/YYYY')} · {a.session === 'SANG' ? 'Sáng' : 'Chiều'} <span className={`pillx ${STATUS[a.status]?.[1] ?? ''}`}>{STATUS[a.status]?.[0] ?? a.status}</span></div></div>)}</div></section> : null}
        <button className="btn ghost block" onClick={() => nav('/reception')}>Về lịch tiếp dân</button>
      </div>
    </>
  );
}
