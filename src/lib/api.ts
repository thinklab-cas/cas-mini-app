import { getAccessToken } from './zalo';

const BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? '';
export const assetUrl = (u?: string | null) => (!u ? '' : /^https?:/i.test(u) ? u : `${BASE}${u}`);

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public fields?: Record<string, string>) { super(message); }
}

// Token CHỈ giữ trong bộ nhớ của phiên làm việc. Mỗi lần mở Mini App, app lấy Zalo access token mới và đổi lấy JWT:
// danh tính luôn do Zalo xác nhận (zaloId), nên thông tin đã nhập và tổ dân cư đã chọn luôn tìm lại đúng người dù xóa bộ nhớ/đổi máy.
let jwt: string | null = null;
let loginP: Promise<string> | null = null;
export async function ensureLogin(force = false): Promise<string> {
  if (jwt && !force) return jwt;
  loginP ??= (async () => {
    const accessToken = await getAccessToken();
    const r = await fetch(`${BASE}/api/auth/zalo`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ accessToken }) });
    if (!r.ok) throw new ApiError(r.status, 'LOGIN', 'Không đăng nhập được bằng tài khoản Zalo. Vui lòng mở lại ứng dụng.');
    const { token } = await r.json();
    jwt = token as string;
    return jwt;
  })().finally(() => { loginP = null; });
  return loginP;
}

export async function api<T = any>(path: string, opts: { method?: string; body?: unknown; form?: FormData; auth?: boolean } = {}, retry = true): Promise<T> {
  const headers: Record<string, string> = {};
  if (opts.auth) headers.Authorization = `Bearer ${await ensureLogin()}`;
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  let res: Response;
  try {
    res = await fetch(`${BASE}/api${path}`, { method: opts.method ?? 'GET', headers, body: opts.form ?? (opts.body !== undefined ? JSON.stringify(opts.body) : undefined) });
  } catch {
    throw new ApiError(0, 'NETWORK', 'Không có kết nối mạng. Vui lòng kiểm tra và thử lại.');
  }
  if (res.status === 401 && opts.auth && retry) { jwt = null; await ensureLogin(true); return api<T>(path, opts, false); }
  if (!res.ok) {
    const j = await res.json().catch(() => ({}));
    throw new ApiError(res.status, j.code ?? 'ERROR', j.message ?? 'Có lỗi xảy ra, vui lòng thử lại', j.errors);
  }
  return res.json();
}
export const authed = <T = any>(path: string, opts: Parameters<typeof api>[1] = {}) => api<T>(path, { ...opts, auth: true });
