// Chụp từng màn hình mini app (390×844, ZALO_MOCK) và đo tiêu chí UI/UX: cỡ chữ, vùng bấm, tương phản, tràn ngang.
// Chạy: `MOCK=1 ./run-all.sh` (API ZALO_MOCK=true + mini app VITE_ZALO_MOCK=true) rồi `npm run shots -w @cas/mini-app`
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(here, '../docs/ui-review');
const BASE = process.env.MINI_URL ?? 'http://localhost:5174';
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'vi-VN', permissions: ['geolocation'], geolocation: { latitude: 21.03, longitude: 105.85 } });
const page = await ctx.newPage();
const consoleErrors = [];
page.on('pageerror', (e) => consoleErrors.push(String(e).slice(0, 200)));
page.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && consoleErrors.push(m.text().slice(0, 200)));
const results = [];

async function audit(name, title) {
  const m = await page.evaluate(() => {
    const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const parse = (s) => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { c: p.slice(0, 3), a: p.length > 3 ? p[3] : 1 }; };
    const bgOf = (el) => { let e = el; while (e) { const cs = getComputedStyle(e); if (cs.backgroundImage !== 'none') return null; const p = parse(cs.backgroundColor); if (p && p.a > 0.9) return p.c; e = e.parentElement; } return [255, 255, 255]; };
    const out = { minFont: 99, smallFontEls: [], smallTargets: [], lowContrast: [], overflowX: document.documentElement.scrollWidth > innerWidth + 1, texts: 0 };
    const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const seen = new Set();
    for (let n; (n = walker.nextNode()); ) {
      const t = n.textContent.trim(); const el = n.parentElement;
      if (!t || !el || seen.has(el) || !vis(el) || ['SCRIPT', 'STYLE'].includes(el.tagName) || el.closest('.leaflet-control-attribution')) continue;
      seen.add(el); out.texts++;
      const cs = getComputedStyle(el); const fs = parseFloat(cs.fontSize);
      out.minFont = Math.min(out.minFont, fs);
      if (fs < 14 && !el.classList.contains('mock-badge') && !el.closest('.badge') && !el.closest('.tag')) out.smallFontEls.push(`${t.slice(0, 24)} (${fs}px)`);
      const fg = parse(cs.color); const bg = bgOf(el);
      if (fg && bg) { const a = fg.a; const f = fg.c.map((v, i) => v * a + bg[i] * (1 - a)); const L1 = lum(f), L2 = lum(bg); const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05); const large = fs >= 24 || (fs >= 18.66 && +cs.fontWeight >= 700); if (ratio < (large ? 3 : 4.5)) out.lowContrast.push(`${t.slice(0, 24)} (${ratio.toFixed(2)})`); }
    }
    for (const el of document.querySelectorAll('button, a[href], input:not([type=hidden]), select, textarea, [role=button], [role=tab], label.radio')) {
      if (!vis(el) || el.closest('.leaflet-control-attribution')) continue; const r = el.getBoundingClientRect();
      if ((r.width < 44 || r.height < 44) && !(el.tagName === 'INPUT' && (el.type === 'radio' || el.type === 'checkbox'))) out.smallTargets.push(`${(el.innerText || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 24)} (${Math.round(r.width)}×${Math.round(r.height)})`);
    }
    return out;
  });
  results.push({ name, title, ...m });
}
async function shot(name, title, opts = {}) {
  await page.waitForTimeout(opts.wait ?? 900);
  await audit(name, title);
  await page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: opts.full ?? false });
}
const go = async (hash) => { await page.goto(`${BASE}/#${hash}`); await page.waitForLoadState('networkidle').catch(() => {}); };

// 1. Lần đầu: popup chọn tổ dân cư
await go('/'); await page.waitForSelector('text=Gọi trực ban 24/24');
await shot('01-trang-chu-chon-to', 'Trang chủ — hộp chọn tổ dân cư (lần đầu)');
await page.click('label.radio >> nth=2'); await page.click('button:has-text("Xác nhận")'); await page.waitForTimeout(800);
await shot('02-trang-chu', 'Trang chủ (đủ khối: header, hotline, banner, khẩu hiệu, chức năng)', { full: true });
await page.click('button.util >> nth=0'); await shot('03-tien-ich-dang-phat-trien', 'Tiện ích — thông báo đang phát triển', { wait: 300 });
await page.click('button:has-text("Đã hiểu")');
await go('/officers'); await page.waitForSelector('.pin');
await shot('04-canh-sat-khu-vuc', 'Cảnh sát khu vực — bản đồ + danh sách', { wait: 1500 });
await page.click('.officer >> nth=1'); await shot('05-canh-sat-chon', 'Cảnh sát khu vực — đã chọn cán bộ (thẻ gọi)', { wait: 900, full: true });
await go('/assistant'); await shot('06-tro-ly-ao', 'Trợ lý ảo — lĩnh vực + câu hỏi');
await page.click('.acc button >> nth=0'); await shot('07-tro-ly-tra-loi', 'Trợ lý ảo — mở câu trả lời', { wait: 300 });
await go('/services'); await shot('08-dich-vu', 'Dịch vụ hành chính — 10 dịch vụ', { full: true });
await page.click('a.row-card >> nth=2'); await shot('09-dich-vu-chi-tiet', 'Chi tiết dịch vụ — nút làm trực tuyến, QR sinh tự động', { full: true, wait: 1200 });
await go('/portal'); await shot('10-cong-ttso-co-cau', 'Cổng thông tin số — Cơ cấu tổ chức', { full: true });
await page.click('[role=tab]:has-text("Lịch sử")'); await shot('11-cong-ttso-lich-su', 'Cổng thông tin số — Lịch sử hình thành', { wait: 400 });
await page.click('[role=tab]:has-text("Địa chỉ")'); await shot('12-cong-ttso-dia-chi', 'Cổng thông tin số — Địa chỉ', { wait: 400, full: true });
await go('/reception'); await shot('13-lich-tiep-dan-lanh-dao', 'Lịch tiếp dân — lãnh đạo tiếp dân', { full: true });
await page.click('[role=tab]:has-text("thường xuyên")'); await shot('14-lich-tiep-dan-thuong-xuyen', 'Lịch tiếp dân — thường xuyên', { wait: 400, full: true });
await go('/news'); await shot('15-tin-tuc', 'Tin tức ANTT — danh sách');
await page.click('a.news-card >> nth=0'); await shot('16-tin-chi-tiet', 'Chi tiết tin', { full: true });
await go('/pledge'); await shot('17-cam-ket', 'Cam kết — đang phát triển', { wait: 300 });
await go('/me'); await shot('18-ca-nhan', 'Cá nhân (chưa hoàn thiện hồ sơ)');

// Luồng phản ánh: chặn → hoàn thiện hồ sơ → gửi có ảnh → lịch sử
await go('/feedback'); await page.waitForSelector('text=Hoàn thiện thông tin cá nhân');
await shot('19-phan-anh-hoan-thien-ho-so', 'Phản ánh — bắt buộc hoàn thiện thông tin cá nhân', { full: true });
await page.click('button:has-text("Xác nhận")'); await shot('20-ho-so-loi-hop-le', 'Hồ sơ — thông báo lỗi nhập liệu', { wait: 300, full: true });
await page.fill('input[placeholder="Nhập họ và tên"]', 'Nguyễn Văn Thử');
await page.fill('input[placeholder^="Ví dụ: 0912"]', '0912345678');
await page.fill('input[placeholder="Nhập 12 chữ số"]', '012345678901');
await page.selectOption('select', { index: 3 });
await page.fill('input[placeholder^="Số nhà"]', 'Số 5, Thôn 2');
await page.check('label.radio input[type=checkbox]');
await page.click('button:has-text("Xác nhận")'); await page.waitForSelector('text=Lịch sử phản ánh');
await shot('21-phan-anh-form', 'Phản ánh — form gửi (một cột)', { full: true });
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8Dwn4EIwDiqkL4KAcT9GO0U4BxoAAAAAElFTkSuQmCC', 'base64');
const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.click('.add-img')]);
await fc.setFiles({ name: 'anh.png', mimeType: 'image/png', buffer: png });
await page.selectOption('select', { index: 1 });
await page.fill('input[placeholder="Tóm tắt vấn đề"]', 'Đèn đường ngõ 5 bị hỏng');
await page.fill('textarea', 'Đèn đường không sáng từ 3 ngày nay, đoạn đường rất tối.');
await page.fill('input[placeholder="Nơi xảy ra sự việc"]', 'Ngõ 5, Thôn 2');
await shot('22-phan-anh-form-da-dien', 'Phản ánh — form đã điền, có ảnh xem trước', { wait: 400, full: true });
await page.click('button:has-text("Gửi phản ánh")'); await page.waitForSelector('text=Cảm ơn bạn đã gửi phản ánh');
await shot('23-phan-anh-thanh-cong', 'Phản ánh — gửi thành công (mã tra cứu)', { wait: 300 });
await page.click('a:has-text("Xem phản ánh đã gửi")'); await shot('24-lich-su-phan-anh', 'Phản ánh đã gửi — danh sách trạng thái');
await page.click('a.row-card >> nth=0'); await shot('25-chi-tiet-phan-anh', 'Chi tiết phản ánh', { full: true });
await page.route('**/api/public/news*', (r) => r.fulfill({ status: 500, body: '{}' }));
await go('/news'); await shot('26-trang-thai-loi', 'Trạng thái lỗi — có nút Thử lại', { wait: 1800 });

fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify({ viewport: '390x844', results, consoleErrors }, null, 2));
await browser.close();
const bad = results.filter((r) => r.minFont < 14 || r.smallTargets.length || r.lowContrast.length || r.overflowX);
console.log(`Đã chụp ${results.length} màn hình. Màn hình còn vấn đề: ${bad.length}`);
for (const r of bad) console.log(`- ${r.name}: minFont=${r.minFont} overflowX=${r.overflowX} smallTargets=${JSON.stringify(r.smallTargets.slice(0, 4))} lowContrast=${JSON.stringify(r.lowContrast.slice(0, 4))} smallFont=${JSON.stringify(r.smallFontEls.slice(0, 3))}`);
console.log('Lỗi console:', JSON.stringify(consoleErrors.slice(0, 5)));
