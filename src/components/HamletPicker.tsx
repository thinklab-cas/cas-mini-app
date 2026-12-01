import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ApiError, api, authed } from '../lib/api';
import { useMe } from '../lib/useMe';
import { ErrorState, Modal, Search, Skeleton } from './ui';

/** Hộp chọn tổ dân cư (lần đầu vào app, hoặc đổi trong tab Cá nhân). Có ô tìm kiếm thay cho danh sách xổ dài. */
export function HamletPicker({ label, onClose, initial }: { label: string; onClose?: () => void; initial?: number | null }) {
  const me = useMe();
  const [sel, setSel] = useState<number | null>(initial ?? null);
  const [q, setQ] = useState('');
  const list = useQuery({ queryKey: ['hamlets'], queryFn: () => api<{ items: { id: number; name: string }[] }>('/public/hamlets') });
  const save = useMutation({ mutationFn: () => authed('/me/hamlet', { method: 'PATCH', body: { hamletId: sel } }), onSuccess: () => { me.refresh(); onClose?.(); } });
  const items = (list.data?.items ?? []).filter((h) => h.name.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <Modal title={`Bạn ở ${label.toLowerCase()} nào?`} onClose={onClose} center>
      <p className="sub" style={{ margin: 0 }}>Để hiển thị đúng cán bộ phụ trách khu vực và thông tin gần bạn. Bạn có thể đổi lại bất cứ lúc nào trong mục Cá nhân.</p>
      <div style={{ position: 'relative' }}>
        <input className="input" placeholder={`Tìm ${label.toLowerCase()}…`} value={q} onChange={(e) => setQ(e.target.value)} aria-label={`Tìm ${label}`} style={{ paddingLeft: 42 }} />
        <Search size={20} style={{ position: 'absolute', left: 12, top: 14, color: 'var(--c-sub)' }} aria-hidden="true" />
      </div>
      {list.isLoading ? <Skeleton h={48} n={4} /> : list.isError ? <ErrorState error={list.error} onRetry={() => list.refetch()} /> : (
        <div className="list-pick" role="radiogroup" aria-label={label}>
          {items.length === 0 ? <p className="sub">Không tìm thấy. Hãy thử gõ số hoặc tên khác.</p> : items.map((h) => (
            <label key={h.id} className={`radio${sel === h.id ? ' on' : ''}`}><input type="radio" name="hamlet" checked={sel === h.id} onChange={() => setSel(h.id)} /><span>{h.name}</span></label>))}
        </div>)}
      {save.isError ? <span className="err-text" role="alert">{save.error instanceof ApiError ? save.error.message : 'Chưa lưu được, vui lòng thử lại'}</span> : null}
      <button className="btn block" disabled={!sel || save.isPending} onClick={() => save.mutate()}>{save.isPending ? 'Đang lưu…' : 'Xác nhận'}</button>
    </Modal>
  );
}
