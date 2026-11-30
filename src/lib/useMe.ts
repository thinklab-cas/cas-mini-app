import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { CitizenMe } from '@cas/shared';
import { authed } from './api';

export function useMe() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['me'], queryFn: () => authed<CitizenMe>('/me'), staleTime: 30_000 });
  return { ...q, refresh: () => qc.invalidateQueries({ queryKey: ['me'] }), set: (m: CitizenMe) => qc.setQueryData(['me'], m) };
}
