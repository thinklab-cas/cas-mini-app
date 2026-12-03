import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppBar, FabGroup, ChevronDown, Empty, ErrorState, Icon, Search, Skeleton } from '../components/ui';
import { api } from '../lib/api';
import { useHome } from '../lib/hooks';

interface Cat { id: number; name: string; icon: string; faqs: { id: number; question: string; answerHtml: string }[] }

export default function Assistant() {
  const home = useHome();
  const q = useQuery({ queryKey: ['faq'], queryFn: () => api<{ items: Cat[] }>('/public/faq') });
  const [cat, setCat] = useState<number | null>(null);
  const [text, setText] = useState('');
  const [open, setOpen] = useState<number | null>(null);
  const rows = useMemo(() => {
    const t = text.trim().toLowerCase();
    return (q.data?.items ?? []).filter((c) => cat === null || c.id === cat).map((c) => ({ ...c, faqs: c.faqs.filter((f) => !t || f.question.toLowerCase().includes(t)) })).filter((c) => c.faqs.length);
  }, [q.data, cat, text]);
  return (
    <>
      <AppBar title="Trợ lý ảo CAND" />
      <div className="page">
        <p className="sub" style={{ margin: 0 }}>Chọn lĩnh vực rồi bấm vào câu hỏi để xem câu trả lời ngay.</p>
        <div style={{ position: 'relative' }}><input className="input" style={{ paddingLeft: 42 }} placeholder="Gõ từ khóa, ví dụ: tạm trú" value={text} onChange={(e) => setText(e.target.value)} aria-label="Tìm câu hỏi" /><Search size={20} style={{ position: 'absolute', left: 12, top: 14, color: 'var(--c-sub)' }} aria-hidden="true" /></div>
        <div className="chips"><button className={`chip${cat === null ? ' on' : ''}`} onClick={() => setCat(null)}>Tất cả</button>{q.data?.items.map((c) => <button key={c.id} className={`chip${cat === c.id ? ' on' : ''}`} onClick={() => setCat(c.id)}><Icon name={c.icon} size={18} />{c.name}</button>)}</div>
        {q.isLoading ? <Skeleton h={60} n={5} /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} />
          : rows.length === 0 ? <Empty title="Chưa tìm thấy câu hỏi phù hợp" hint="Hãy thử từ khóa khác. Bạn cũng có thể gửi phản ánh hoặc gọi trực ban để được hỗ trợ." action={<Link className="btn" to="/feedback">Gửi phản ánh</Link>} />
          : rows.map((c) => (
            <section key={c.id} style={{ display: 'grid', gap: 8 }}>
              <h2 className="section-title" style={{ fontSize: 18 }}>{c.name}</h2>
              {c.faqs.map((f) => (
                <div key={f.id} className="acc">
                  <button aria-expanded={open === f.id} onClick={() => setOpen(open === f.id ? null : f.id)}><span>{f.question}</span><ChevronDown size={22} style={{ transform: open === f.id ? 'rotate(180deg)' : undefined, flex: 'none' }} /></button>
                  {open === f.id ? <div className="body rich" dangerouslySetInnerHTML={{ __html: f.answerHtml }} /> : null}
                </div>))}
            </section>))}
        <div className="note">Không thấy câu trả lời? Bấm “Gọi trực ban” hoặc <Link to="/feedback">gửi phản ánh</Link>.</div>
      </div>
      <FabGroup phone={home.data?.setting.hotline} />
    </>
  );
}
