# cas-mini-app — Zalo Mini App Công an số

React 18 + Vite + zmp-sdk (`zmp-vite-plugin`). Build ra `www/` kèm `app-config.json` tự sinh.

```bash
npm install                                  # build shared/ tự động
cp .env.example .env.production              # đặt VITE_API_BASE = URL HTTPS của API
npm run dev                                  # http://localhost:5174 (proxy /api → :3000)
npm run typecheck && npm run build           # → www/
npm run deploy:dev                           # zmp-cli deploy (cần đăng nhập Zalo Mini App)
```
- **Thử ngoài Zalo:** `echo VITE_ZALO_MOCK=true > .env.local` **và** API chạy `ZALO_MOCK=true`. Không bao giờ build bản đưa lên Zalo với mock bật.
- Chế độ thật chỉ đăng nhập được khi mở trong Zalo (token Zalo → `POST /api/auth/zalo`).
- `npm run shots`: chụp 26 màn hình bằng Playwright vào `docs/ui-review/` (cần API + dev server đang chạy).
- Tài liệu: `docs/06-huong-dan-dua-mini-app-len-zalo.md`, `docs/UI-UX-DESIGN.md`, `docs/00-phan-tich-man-hinh-mau.md`.
