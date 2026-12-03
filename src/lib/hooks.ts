import { useQuery } from '@tanstack/react-query';
import type { HomeDto } from '@cas/shared';
import dayjs from 'dayjs';
import 'dayjs/locale/vi';
import { api } from './api';

dayjs.locale('vi');
/** Trạng thái Feature Toggle hiệu lực từ backend (backend vẫn chặn API khi tắt). Chưa tải xong → coi như bật. */
export function useFeatures() {
  const q = useQuery({ queryKey: ['features'], queryFn: () => api<{ features: Record<string, boolean> }>('/public/features'), staleTime: 60_000 });
  const f = q.data?.features;
  return { ready: !!f, on: (k: string) => (f ? f[k] === true : true) };
}
export const useHome = () => useQuery({ queryKey: ['home'], queryFn: () => api<HomeDto>('/public/home'), staleTime: 60_000 });
export const fmtDate = (d: string | Date) => dayjs(d).format('DD/MM/YYYY');
export const WEEKDAY = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
