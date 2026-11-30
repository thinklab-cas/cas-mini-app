/**
 * Lớp bọc ZMP SDK. Trong Zalo: dùng zmp-sdk. Ngoài Zalo (trình duyệt dev): dùng API web tương đương.
 * ⚠ Chưa thử trên Zalo thật (thiếu App ID) — xem docs/06-huong-dan-dua-mini-app-len-zalo.md và ASSUMPTIONS A-24.
 */
const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent;
export const inZalo = /Zalo/i.test(ua) || typeof (window as any).ZaloJavaScriptInterface !== 'undefined';
export const MOCK = import.meta.env.VITE_ZALO_MOCK === 'true';

import * as zmpApis from 'zmp-sdk/apis';
const sdk = async () => zmpApis; // import tĩnh: gộp SDK vào gói chính cho zmp deploy

export async function getAccessToken(): Promise<string> {
  if (inZalo && !MOCK) {
    const { authorize, getAccessToken } = await sdk();
    // Xin quyền định danh Zalo (người dùng bấm "Cho phép" một lần). Nếu đã cấp thì SDK bỏ qua.
    try { await authorize({ scopes: ['scope.userInfo'] }); } catch { /* người dùng từ chối: getAccessToken bên dưới sẽ báo lỗi rõ */ }
    return getAccessToken();
  }
  if (MOCK) {
    let id = localStorage.getItem('cas-mock-id');
    if (!id) { id = Math.random().toString(36).slice(2, 10); localStorage.setItem('cas-mock-id', id); }
    return `mock:${id}`;
  }
  throw new Error('Vui lòng mở ứng dụng trong Zalo');
}

export async function callPhone(phone: string) {
  const n = phone.replace(/[^\d+]/g, '');
  if (inZalo) { try { const { openPhone } = await sdk(); await openPhone({ phoneNumber: n }); return; } catch { /* dùng tel: */ } }
  window.location.href = `tel:${n}`;
}

export async function openLink(url: string) {
  if (inZalo) { try { const { openWebview } = await sdk(); await openWebview({ url }); return; } catch { /* mở tab */ } }
  window.open(url, '_blank', 'noopener,noreferrer');
}

/** Chọn ảnh: trong Zalo dùng API của SDK; ngoài Zalo dùng hộp chọn tệp. */
export async function pickImages(max: number): Promise<File[]> {
  if (inZalo) {
    try {
      const { chooseImage } = await sdk();
      const r: any = await chooseImage({ sourceType: ['album', 'camera'], count: max });
      const files: File[] = [];
      for (const [i, p] of (r.filePaths ?? []).entries()) {
        const f = r.tempFiles?.[i];
        if (f instanceof Blob) { files.push(f instanceof File ? f : new File([f], `anh-${i}.jpg`, { type: f.type || 'image/jpeg' })); continue; }
        const blob = await (await fetch(p)).blob();
        files.push(new File([blob], `anh-${i}.jpg`, { type: blob.type || 'image/jpeg' }));
      }
      return files;
    } catch { return []; }
  }
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file'; input.accept = 'image/jpeg,image/png,image/webp'; input.multiple = max > 1;
    input.onchange = () => resolve(Array.from(input.files ?? []).slice(0, max));
    input.oncancel = () => resolve([]);
    input.click();
  });
}

export function getPosition(): Promise<{ lat: number; lng: number }> {
  return new Promise((res, rej) => {
    if (!navigator.geolocation) return rej(new Error('Thiết bị không hỗ trợ định vị'));
    navigator.geolocation.getCurrentPosition((p) => res({ lat: p.coords.latitude, lng: p.coords.longitude }), () => rej(new Error('Không lấy được vị trí. Bạn có thể bỏ qua bước này.')), { timeout: 8000, maximumAge: 60_000 });
  });
}
