# Rà soát UI/UX mini app (viewport 390x844, chế độ ZALO_MOCK)

Chụp tự động bằng Playwright (`npm run shots -w @cas/mini-app`), kèm kiểm tra tự động theo tiêu chí mục 1.1 của prompt:
cỡ chữ nhỏ nhất ≥ 14px, vùng bấm ≥ 44×44px (trừ dòng ghi công bản đồ Leaflet — bắt buộc theo giấy phép), tương phản WCAG AA (chữ thường ≥ 4.5:1; chữ lớn/đậm ≥ 3:1), không tràn ngang.

**Kết quả:** 26 màn hình — 0 màn hình vi phạm; lỗi console: 0.

| Ảnh | Màn hình | Chữ nhỏ nhất | Vùng bấm ≥44 | Tương phản AA | Không tràn ngang |
|---|---|---|---|---|---|
| 01-trang-chu-chon-to | Trang chủ — hộp chọn tổ dân cư (lần đầu) | 14px | ✔ | ✔ | ✔ |
| 02-trang-chu | Trang chủ (đủ khối: header, hotline, banner, khẩu hiệu, chức năng) | 14px | ✔ | ✔ | ✔ |
| 03-tien-ich-dang-phat-trien | Tiện ích — thông báo đang phát triển | 14px | ✔ | ✔ | ✔ |
| 04-canh-sat-khu-vuc | Cảnh sát khu vực — bản đồ + danh sách | 14px | ✔ | ✔ | ✔ |
| 05-canh-sat-chon | Cảnh sát khu vực — đã chọn cán bộ (thẻ gọi) | 14px | ✔ | ✔ | ✔ |
| 06-tro-ly-ao | Trợ lý ảo — lĩnh vực + câu hỏi | 14px | ✔ | ✔ | ✔ |
| 07-tro-ly-tra-loi | Trợ lý ảo — mở câu trả lời | 14px | ✔ | ✔ | ✔ |
| 08-dich-vu | Dịch vụ hành chính — 10 dịch vụ | 14px | ✔ | ✔ | ✔ |
| 09-dich-vu-chi-tiet | Chi tiết dịch vụ — nút làm trực tuyến, QR sinh tự động | 14px | ✔ | ✔ | ✔ |
| 10-cong-ttso-co-cau | Cổng thông tin số — Cơ cấu tổ chức | 15px | ✔ | ✔ | ✔ |
| 11-cong-ttso-lich-su | Cổng thông tin số — Lịch sử hình thành | 14px | ✔ | ✔ | ✔ |
| 12-cong-ttso-dia-chi | Cổng thông tin số — Địa chỉ | 15px | ✔ | ✔ | ✔ |
| 13-lich-tiep-dan-lanh-dao | Lịch tiếp dân — lãnh đạo tiếp dân | 14px | ✔ | ✔ | ✔ |
| 14-lich-tiep-dan-thuong-xuyen | Lịch tiếp dân — thường xuyên | 14px | ✔ | ✔ | ✔ |
| 15-tin-tuc | Tin tức ANTT — danh sách | 14px | ✔ | ✔ | ✔ |
| 16-tin-chi-tiet | Chi tiết tin | 14px | ✔ | ✔ | ✔ |
| 17-cam-ket | Cam kết — đang phát triển | 14px | ✔ | ✔ | ✔ |
| 18-ca-nhan | Cá nhân (chưa hoàn thiện hồ sơ) | 14px | ✔ | ✔ | ✔ |
| 19-phan-anh-hoan-thien-ho-so | Phản ánh — bắt buộc hoàn thiện thông tin cá nhân | 14px | ✔ | ✔ | ✔ |
| 20-ho-so-loi-hop-le | Hồ sơ — thông báo lỗi nhập liệu | 14px | ✔ | ✔ | ✔ |
| 21-phan-anh-form | Phản ánh — form gửi (một cột) | 14px | ✔ | ✔ | ✔ |
| 22-phan-anh-form-da-dien | Phản ánh — form đã điền, có ảnh xem trước | 14px | ✔ | ✔ | ✔ |
| 23-phan-anh-thanh-cong | Phản ánh — gửi thành công (mã tra cứu) | 14px | ✔ | ✔ | ✔ |
| 24-lich-su-phan-anh | Phản ánh đã gửi — danh sách trạng thái | 14px | ✔ | ✔ | ✔ |
| 25-chi-tiet-phan-anh | Chi tiết phản ánh | 14px | ✔ | ✔ | ✔ |
| 26-trang-thai-loi | Trạng thái lỗi — có nút Thử lại | 14px | ✔ | ✔ | ✔ |

## Ghi chú rà soát thủ công
- Các màn hình có trạng thái **đang tải** (skeleton), **rỗng** (có hướng dẫn hành động) và **lỗi** (nút “Thử lại”, ảnh 26).
- Ảnh chụp “full page” có thanh điều hướng/nút gọi nổi (cố định) xuất hiện giữa trang — đây chỉ là đặc điểm của chụp toàn trang, không phải lỗi bố cục.
- Nội dung chữ trên huy hiệu/ảnh banner là **ảnh giữ chỗ** tự vẽ (xem docs/ASSETS-TODO.md).
- Đã sửa sau lần chạy đầu: nhãn 12–13px → 14px; ghim bản đồ 36px → 44px; trùng tên lớp CSS làm vỡ số hotline; ghim chồng nhau → tự co khung bản đồ vừa các ghim.
