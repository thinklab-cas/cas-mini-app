import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { useMemo, useState } from 'react';
import { AppBar, CalendarDays, CallFab, Clock, Empty, ErrorState, MapPin, Skeleton } from '../components/ui';
import { api } from '../lib/api';
import { WEEKDAY, useHome } from '../lib/hooks';
import { openLink } from '../lib/zalo';

interface Sch { id: number; kind: string; title: string; content: string; date: string | null; daysText: string; timeText: string; leaderName: string; leaderTitle: string; site: { id: number; name: string } | null }
interface Dto { sites: { id: number; name: string; address: string; description: string; directionsUrl: string }[]; regular: Sch[]; leader: Sch[] }

function Day({ date }: { date: string }) { const d = dayjs(date); return <div className="date-box" aria-hidden="true"><small>{['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][d.day()]}</small>{d.format('DD/MM')}</div>; }
function group(date: string) { const d = dayjs(date); const t = dayjs().startOf('day'); if (d.isSame(t, 'day')) return 'Hôm nay'; if (d.diff(t, 'day') <= 7) return 'Trong 7 ngày tới'; return 'Sắp tới'; }

export default function Reception() {
  const home = useHome();
  const q = useQuery({ queryKey: ['reception'], queryFn: () => api<Dto>('/public/reception') });
  const [tab, setTab] = useState<'leader' | 'regular'>('leader');
  const [site, setSite] = useState<number | null>(null);
  const d = q.data;
  const leader = useMemo(() => (d?.leader ?? []).filter((s) => site === null || s.site?.id === site), [d, site]);
  const regular = useMemo(() => (d?.regular ?? []).filter((s) => site === null || s.site?.id === site), [d, site]);
  const groups = leader.reduce<Record<string, Sch[]>>((a, s) => { (a[group(s.date!)] ??= []).push(s); return a; }, {});
  return (
    <>
      <AppBar title="Lịch tiếp dân" />
      <div className="page">
        <div className="tabs" role="tablist"><button role="tab" aria-selected={tab === 'leader'} className={tab === 'leader' ? 'on' : ''} onClick={() => setTab('leader')}>Lãnh đạo tiếp dân</button><button role="tab" aria-selected={tab === 'regular'} className={tab === 'regular' ? 'on' : ''} onClick={() => setTab('regular')}>Tiếp dân thường xuyên</button></div>
        {d && d.sites.length > 1 ? <div className="chips"><button className={`chip${site === null ? ' on' : ''}`} onClick={() => setSite(null)}>Tất cả địa điểm</button>{d.sites.map((s) => <button key={s.id} className={`chip${site === s.id ? ' on' : ''}`} onClick={() => setSite(s.id)}>{s.name}</button>)}</div> : null}
        {q.isLoading ? <Skeleton h={110} n={3} /> : q.isError || !d ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : tab === 'leader' ? (
          leader.length === 0 ? <Empty icon={<CalendarDays size={30} />} title="Chưa có lịch lãnh đạo tiếp dân sắp tới" hint="Lịch được cập nhật thường xuyên. Bạn có thể xem “Tiếp dân thường xuyên” hoặc gọi trực ban." />
          : Object.entries(groups).map(([g, rows]) => (
            <section key={g} style={{ display: 'grid', gap: 10 }}><h2 className="section-title" style={{ fontSize: 18 }}>{g}</h2>
              {rows.map((s) => <article key={s.id} className="card" style={{ display: 'flex', gap: 12 }}><Day date={s.date!} /><div className="kv" style={{ minWidth: 0 }}><b>{s.title} — {WEEKDAY[dayjs(s.date).day()]}, {dayjs(s.date).format('DD/MM/YYYY')}</b>
                {s.leaderName ? <span>{s.leaderTitle ? `${s.leaderTitle} ` : ''}<b>{s.leaderName}</b></span> : null}<span className="sub" style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Clock size={16} aria-hidden="true" />{s.timeText}{s.site ? <><MapPin size={16} aria-hidden="true" /> {s.site.name}</> : null}</span>{s.content ? <span>{s.content}</span> : null}</div></article>)}
            </section>))
        ) : regular.length === 0 ? <Empty title="Chưa có lịch tiếp dân thường xuyên" /> : regular.map((s) => (
          <article key={s.id} className="card kv" style={{ gap: 6 }}><span className="tag" style={{ justifySelf: 'start' }}>{s.title}</span><b style={{ fontSize: 18 }}>{s.timeText}</b><span className="sub" style={{ display: 'flex', gap: 6, alignItems: 'center' }}><CalendarDays size={16} aria-hidden="true" />{s.daysText}{s.site ? ` · ${s.site.name}` : ''}</span>{s.content ? <p style={{ margin: 0 }}>{s.content}</p> : null}</article>))}

        {d?.sites.length ? <>
          <h2 className="section-title">Địa điểm tiếp dân</h2>
          {d.sites.filter((s) => site === null || s.id === site).map((s) => (
            <article key={s.id} className="card kv" style={{ gap: 8 }}><b style={{ fontSize: 18 }}>{s.name}</b><span style={{ display: 'flex', gap: 8 }}><MapPin size={20} style={{ flex: 'none', color: 'var(--c-success)' }} aria-hidden="true" />{s.address}</span>{s.description ? <span className="sub">{s.description}</span> : null}
              <button className="btn ghost small" style={{ justifySelf: 'start' }} onClick={() => openLink(s.directionsUrl)}>Chỉ đường ↗</button></article>))}</> : null}
      </div>
      <CallFab phone={home.data?.setting.hotline} />
    </>
  );
}
