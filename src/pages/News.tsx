import { useQuery } from '@tanstack/react-query';
import type { NewsItemDto } from '@cas/shared';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AppBar, Empty, ErrorState, Skeleton, Star } from '../components/ui';
import { api, assetUrl } from '../lib/api';
import { fmtDate } from '../lib/hooks';

export function NewsCard({ n }: { n: NewsItemDto }) {
  return (
    <Link to={`/news/${n.id}`} className="news-card">
      {n.coverUrl ? <img src={assetUrl(n.coverUrl)} alt="" loading="lazy" /> : <span className="news-ph" aria-hidden="true" />}
      <div style={{ minWidth: 0 }}>
        <div className="meta">
          {n.isPinned ? <span className="tag warn"><Star size={13} fill="currentColor" aria-hidden="true" />Nổi bật</span> : null}
          <span className="sub">{fmtDate(n.publishedAt)}</span>{n.isMock ? <span className="mock-badge">Tin mẫu</span> : null}
        </div>
        <h3>{n.title}</h3>
        <span className="sub">{n.category}</span>
      </div>
    </Link>
  );
}

export function NewsList() {
  const [cat, setCat] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const cats = useQuery({ queryKey: ['news-cats'], queryFn: () => api<{ items: { id: number; name: string }[] }>('/public/news-categories') });
  const list = useQuery({ queryKey: ['news', cat, page], queryFn: () => api<{ items: NewsItemDto[]; total: number; pageSize: number }>(`/public/news?page=${page}&pageSize=8${cat ? `&categoryId=${cat}` : ''}`) });
  const pages = list.data ? Math.max(1, Math.ceil(list.data.total / list.data.pageSize)) : 1;
  return (
    <>
      <AppBar title="Tin tức" back={false} />
      <div className="page">
        <div className="chips" role="tablist" aria-label="Chuyên mục">
          <button className={`chip${cat === null ? ' on' : ''}`} onClick={() => { setCat(null); setPage(1); }}>Tất cả</button>
          {cats.data?.items.map((c) => <button key={c.id} className={`chip${cat === c.id ? ' on' : ''}`} onClick={() => { setCat(c.id); setPage(1); }}>{c.name}</button>)}
        </div>
        {list.isLoading ? <Skeleton h={120} n={4} /> : list.isError ? <ErrorState error={list.error} onRetry={() => list.refetch()} />
          : list.data!.items.length === 0 ? <Empty title="Chưa có tin trong mục này" hint="Hãy chọn mục khác hoặc quay lại sau." />
          : <div style={{ display: 'grid', gap: 12 }}>{list.data!.items.map((n) => <NewsCard key={n.id} n={n} />)}</div>}
        {pages > 1 ? <div style={{ display: 'flex', gap: 12, justifyContent: 'center', alignItems: 'center' }}>
          <button className="btn ghost small" disabled={page <= 1} onClick={() => setPage(page - 1)}>Trang trước</button><span className="sub">{page}/{pages}</span>
          <button className="btn ghost small" disabled={page >= pages} onClick={() => setPage(page + 1)}>Trang sau</button></div> : null}
      </div>
    </>
  );
}

export function NewsDetail() {
  const { id } = useParams();
  const q = useQuery({ queryKey: ['news', id], queryFn: () => api<NewsItemDto>(`/public/news/${id}`) });
  return (
    <>
      <AppBar title="Tin tức" />
      <div className="page article">
        {q.isLoading ? <Skeleton h={220} n={2} /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : (
          <>
            {q.data!.coverUrl ? <img className="cover" src={assetUrl(q.data!.coverUrl)} alt="" /> : null}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}><span className="tag">{q.data!.category}</span><span className="sub">{fmtDate(q.data!.publishedAt)}</span>{q.data!.isMock ? <span className="mock-badge">Tin mẫu</span> : null}</div>
            <h1>{q.data!.title}</h1>
            <div className="rich" dangerouslySetInnerHTML={{ __html: q.data!.contentHtml ?? '' }} />
          </>)}
      </div>
    </>
  );
}
