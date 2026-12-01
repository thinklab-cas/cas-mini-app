import { useQuery } from '@tanstack/react-query';
import type { HomeDto } from '@cas/shared';
import dayjs from 'dayjs';
import 'dayjs/locale/vi';
import { api } from './api';

dayjs.locale('vi');
export const useHome = () => useQuery({ queryKey: ['home'], queryFn: () => api<HomeDto>('/public/home'), staleTime: 60_000 });
export const fmtDate = (d: string | Date) => dayjs(d).format('DD/MM/YYYY');
export const WEEKDAY = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
