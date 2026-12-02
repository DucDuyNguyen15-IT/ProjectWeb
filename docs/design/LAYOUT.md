# LAYOUT.md — bố cục 3 màn ở 360 / 768 / 1280 px

Kết quả bước 2 (Prompt 2 trong `brief.md`), chốt ngày 04/11/2026 giữa Nguyễn Đức Duy và assistant.
Nguồn: `docs/pa1/` (5 ảnh) và `LINK.md` của repo `DucDuyNguyen15-IT/gradstudio`. Luật kỹ thuật: `CLAUDE.md`.

Quy ước: "360" là class không tiền tố, "768" là `md:`, "1280" là `xl:`. Số trong cột 360 là thứ tự khối từ trên xuống.

---

## Phần dùng chung

### Header khách (Màn 1, Màn 3)

| | 360 | 768 | 1280 |
|---|---|---|---|
| Bố cục | 2 hàng: logo GradStudio + avatar "Tài khoản của tôi" / hai link "Dịch vụ" · "Lịch chụp của tôi" chia đôi, mỗi link cao ≥ 44px | 1 hàng: logo · 2 link · tài khoản | 1 hàng, nội dung có `max-w` |

- Link: "Dịch vụ" → `index.html`, "Lịch chụp của tôi" → `lich-chup.html`. Trang đang mở có `aria-current="page"` và gạch chân.
- Không dùng menu gập: mọi link luôn hiện.

### Header Admin (Màn 2)

| | 360 | 768 | 1280 |
|---|---|---|---|
| Bố cục | 2 hàng: logo + nhãn "Studio" + chuông + avatar Thảo (ẩn chữ "Quản lý studio") / menu 5 mục xếp lưới 3 cột, tự xuống dòng | 1 hàng như PA#1 | 1 hàng như PA#1 |

- "Hội thoại (3)" là link thật tới `hoi-thoai.html` (`aria-current="page"`). Booking, Lịch studio, Tài nguyên, Nhân sự hiển thị dạng chữ (chưa nối). Chuông là `<button type="button" disabled>`.
- Không cho menu cuộn ngang: script chấm sẽ báo phần tử vượt mép phải.

### Thanh demo "Màn 1 · Màn 2 · Màn 3" (cả 3 trang)

- `<nav aria-label="Chuyển màn demo">` gồm 3 link thật: `index.html`, `hoi-thoai.html`, `lich-chup.html`. Màn đang mở có `aria-current="page"`.
- Nằm ngay trên footer, **không nổi** (không `position: fixed`). Mỗi link cao ≥ 44px.

### Footer (cả 3 trang)

- Thông tin studio, ghi nguồn ảnh Unsplash. Link footer chưa nối thì hiển thị dạng chữ.

### Ghi chú kỹ thuật

- Màn 2 và Màn 3 đổi vị trí khối theo độ rộng bằng `grid-template-areas`. Thứ tự trong HTML theo thứ tự 360px, nên ở 1280px thứ tự Tab giữa các vùng không khớp vị trí trên màn hình. Rubric không chấm điểm này, nhưng nhóm cần giải thích được nếu bị hỏi.

---

## Màn 1 — `index.html` (khách xem dịch vụ và hỏi lịch)

| Khối | 360 | 768 | 1280 |
|---|---|---|---|
| Header khách | 1 | 1 hàng | 1 hàng |
| Hero: ảnh `<img>` có alt nằm sau chữ (`object-cover`) + lớp phủ nâu tối; dòng nhỏ "Studio ảnh tốt nghiệp & chân dung"; **h1** "Lưu lại ngày ra trường theo cách của bạn"; mô tả; nút "Xem gói chụp" (→ `#goi-chup`) và "Chat với studio" (→ `#tu-van`); 3 ý: Tư vấn trực tiếp trên web · Không lo trùng lịch · Chọn ảnh ngay trong tài khoản | 2, xếp chồng | Như 360, rộng hơn | Chữ bên trái, chat bên phải nằm trên ảnh |
| **Chat** (`#tu-van`, h2): "Đang hỏi về: Gói Tốt nghiệp"; tin của **Bạn** "Gói tốt nghiệp có makeup còn lịch 24/10 lúc 09:00 không?" (17:20); studio "Để mình kiểm tra lịch cho bạn nhé" (17:21); form có `<label>` "Tin nhắn của bạn" + nút **Gửi** | 3, nền kem dưới hero | 3, dưới hero | Trong hero, cột phải |
| Gói chụp (`#goi-chup`, h2): 3 thẻ Kỷ yếu lớp · Tốt nghiệp · Chân dung CV, mỗi thẻ có ảnh, giá tham khảo, nút "Tư vấn gói này" (→ `#tu-van`) | 4, 1 cột | 2 cột | 3 cột |
| Ảnh mẫu (h2): 6 ảnh (4 ảnh slideshow PA#1 + ảnh thẻ dịch vụ, nguồn trong `IMAGE_SOURCES.md`) | 5, 2 cột | 3 cột | 3 cột |
| Quy trình (h2): 4 bước Tư vấn → Chốt lịch & cọc 30% → Chụp → Chọn & nhận ảnh | 6, 1 cột | 2 cột | 4 cột |
| Đánh giá (h2): 3 thẻ đánh giá của khách trước | 7, 1 cột | 2 cột | 3 cột |
| Thanh demo + footer | 8 | Cuối | Cuối |

- **Thứ quan trọng nhất:** khung chat với câu hỏi lịch 24/10 09:00 và nút **Gửi**.
- **Luồng chính → Màn 2:** form chat có `action="hoi-thoai.html" method="get"`; thanh demo.
- **Mục dài:** tên gói "Gói Kỷ yếu lớp trọn ngày – 40 học sinh, 2 thợ chụp, makeup và trang phục đồng bộ" (phải xuống dòng ở 360).
- Nội dung chữ của Quy trình và Đánh giá lấy theo trang Figma của PA#1 khi dựng mockup.

**Changed since PA#1**

| Thay đổi | Lý do |
|---|---|
| Khung chat không nổi, không thu nhỏ được; ở 360/768 nằm dưới hero, ở 1280 nằm trong hero bên phải | Chat nổi và nút thu nhỏ cần JavaScript; khung nổi dễ che nội dung ở 360px |
| Slideshow hero chỉ còn 1 ảnh | Chuyển ảnh cần JavaScript |
| Thanh demo "Màn 1/2/3" không nổi, nằm trên footer | Khung nổi che nội dung ở 360px |
| "Tư vấn gói này" chỉ nhảy tới khung chat, không đổi ngữ cảnh gói đang hỏi | Đổi ngữ cảnh cần JavaScript |
| Bỏ hiệu ứng "đang gõ…" trong chat | Hiệu ứng động, trang tĩnh không cần |
| Header ở 360px tách thành 2 hàng | Một hàng không đủ chỗ cho logo, 2 link và tài khoản |
| Tên "Linh" trên trang khách đổi thành "Tài khoản của tôi" / "Bạn" | Trang dùng được cho mọi khách; trang Admin vẫn giữ tên khách thật |

**Not wired yet:** menu tài khoản; link ở footer; ảnh mẫu (chỉ hiển thị, không mở lớn).

---

## Màn 2 — `hoi-thoai.html` (Admin Thảo xử lý trùng lịch, tạo booking)

Trạng thái cố định: **Linh đã chốt 14:00, sẵn sàng tạo booking.**

| Khối | 360 | 768 | 1280 |
|---|---|---|---|
| Header Admin | 1 | 1 hàng | 1 hàng |
| **h1** "Hội thoại với khách" + thẻ khách: Nguyễn Thùy Linh · linh.nguyen@email.com · 0901 234 567 · "Đang hỏi về: Gói Tốt nghiệp" · "Đã chốt lịch" | 2 | Trên 2 cột | Đầu cột giữa |
| Chat với Linh (h2): yêu cầu 09:00 (17:20) → "Để mình kiểm tra lịch cho bạn nhé" (17:21) → studio đề xuất makeup 13:00–14:00, chụp 14:00–16:00 → Linh "Dạ em chốt lịch 14:00 ạ."; ô nhập tin có `<label>` | 3 | Cột trái | Cột giữa |
| Cảnh báo trùng lịch "Thợ makeup Mai đã có lịch 08:00–12:00. Không đủ nhân sự cho khung 09:00." + Gợi ý giờ trống (h2): 14:00 **Đã chọn** · 15:00 · 25/10 09:00 | 4 | Cột phải | Cột phải, dưới bảng |
| **Form Booking mới** (h2 "Chụp ảnh tốt nghiệp"), mọi ô có `<label>`: Khách hàng; Loại buổi chụp (select "Tốt nghiệp cá nhân"); Gói ("Gói Tốt nghiệp Premium · 2 giờ · 30 ảnh chỉnh"); Ngày 24/10/2026; Giờ bắt đầu chụp 14:00; Có makeup (checkbox); Giá 1.800.000đ; Phân công Mai makeup · Tuấn chụp · Phòng B; nút submit **Tạo booking** | 5 | Cột trái, dưới chat | Cột giữa, dưới chat |
| Lịch tài nguyên (h2 "Lịch tài nguyên – Thứ Bảy, 24/10"): `<table>` có `<caption>`, `<th scope>`; hàng Makeup Mai / Thợ chụp Tuấn / Thợ chụp Hà / Phòng A / Phòng B; cột khung 2 tiếng 08–18; ô trùng ghi chữ "Trùng"; chú giải Đã xác nhận / Yêu cầu đang xét / Trùng lịch / Nghỉ | 6, trong wrapper `overflow-x-auto` | Rộng hết, dưới 2 cột | Cột phải, trên cảnh báo |
| Danh sách khách (h2 "Khách đang chờ"): ô tìm có `<label>`; bộ lọc Tất cả 5 · Chưa trả lời 2 · Đang tư vấn 1; Nguyễn Thùy Linh (đang chọn), Trần Minh Khoa, Hồ Gia Bảo · Lớp 12A3, Lê Ngọc Hân, Phạm Hoàng Anh, **Tôn Nữ Hoàng Phương Thảo Nguyên** | 7 | Rộng hết | Cột trái |
| Thanh demo + footer | 8 | Cuối | Cuối |

- **Thứ quan trọng nhất:** nút **Tạo booking**, là nút đậm duy nhất trên trang.
- **Luồng chính → Màn 3:** form Booking mới có `action="lich-chup.html" method="get"`; thanh demo.
- **Mục dài:** khách "Tôn Nữ Hoàng Phương Thảo Nguyên" trong danh sách; tên gói trong select.

**Changed since PA#1**

| Thay đổi | Lý do |
|---|---|
| Chỉ hiển thị một trạng thái cố định: Linh đã chốt 14:00, form sẵn sàng | Chuyển trạng thái (Chọn 14:00 → Chốt giờ này → Tạo booking) cần JavaScript |
| Bỏ "Mô phỏng phản hồi của Linh", "Đặt lại demo" và tự chuyển sang Màn 3 sau 2 giây | Cần JavaScript; trang tĩnh dùng form submit để sang Màn 3 |
| Cột giữa không còn vùng cuộn riêng; cả trang cuộn | Vùng cuộn có chiều cao cố định cắt mất nội dung (lý do ảnh PA#1 Màn 2 bị cắt) |
| Lịch tài nguyên là bảng với cột khung 2 tiếng; ô trùng có chữ "Trùng" thay vì chỉ vạch chéo | Bảng co được bằng wrapper cuộn riêng; không chỉ dựa vào màu để truyền thông tin |
| Ở 360/768 thứ tự đổi: chat → trùng lịch → form → bảng → danh sách khách | Việc đang làm lên đầu, người dùng điện thoại không phải cuộn qua danh sách khách |
| Header Admin ở 360px tách 2 hàng, menu xếp lưới | Một hàng không đủ chỗ; menu cuộn ngang sẽ vượt mép phải |
| Thêm khách "Tôn Nữ Hoàng Phương Thảo Nguyên" | Mục dài để thử bố cục theo rubric |

**Not wired yet:** Booking, Lịch studio, Tài nguyên, Nhân sự; chuông thông báo; bộ lọc hội thoại; các hội thoại khác; nút "Chọn" 15:00 và 25/10; mũi tên đổi ngày của lịch; ô nhập và nút gửi tin trong chat Admin; "Gửi báo giá vào chat".

---

## Màn 3 — `lich-chup.html` (khách xem booking và cọc)

Trạng thái cố định: **Đã thống nhất lịch · Chờ cọc 30%.**

| Khối | 360 | 768 | 1280 |
|---|---|---|---|
| Header khách ("Lịch chụp của tôi" có `aria-current`) | 1 | 1 hàng | 1 hàng |
| **h1** "Lịch chụp của tôi" + "Xem lại lịch đã thống nhất với studio và thanh toán cọc để giữ lịch." + bộ lọc Tất cả 1 · Chờ cọc 1 · Đã đặt lịch 0 · Hoàn thành 0 | 2 | Rộng hết | Rộng hết |
| **Thẻ booking** GS-1024 · "Đã thống nhất lịch · Chờ cọc 30%" (h2 "Chụp ảnh tốt nghiệp"), `<dl>`: Gói Tốt nghiệp Premium; Bao gồm "Makeup tự nhiên với thợ Mai · 2 giờ chụp trong nhà và sân vườn · 30 ảnh chỉnh màu"; Ngày Thứ Bảy, 24/10/2026; Bắt đầu 13:00 (makeup); Giá gói 1.800.000đ; Cọc 30% 540.000đ; Còn lại 70% 1.260.000đ, thanh toán sau buổi chụp; **Thanh toán cọc 30% · 540.000đ** | 3 | Cột trái | Cột phải, trên |
| Lịch tuần (h2 "Tháng 10, 2026 · Tuần 43"): T2 19 → CN 25, T7 24 được đánh dấu; dòng thời gian "Thứ Bảy, 24/10 · Ngày của bạn" dạng `<ol>`: `<del>`09:00`</del>` "Giờ bạn yêu cầu ban đầu – thợ makeup đã kín lịch"; 13:00–14:00 Makeup với Mai "Có mặt sớm 10 phút để chuẩn bị"; 14:00–16:00 Chụp ảnh với Tuấn "Studio đề xuất · Trong nhà và sân vườn" | 4 | Rộng hết, dưới | Cột trái (rộng) |
| Bản đồ minh họa (ảnh có alt) + "GradStudio · TP. Hồ Chí Minh · Địa chỉ sẽ gửi khi đặt cọc" + "Xem đường đi" | 5 | Cột phải | Cột phải, dưới |
| Thanh demo + footer | 6 | Cuối | Cuối |

- **Thứ quan trọng nhất:** **Thanh toán cọc 30% · 540.000đ**, là `<details>`/`<summary>` nền nâu đậm (≥ 4.5:1, cao ≥ 44px). Mở ra (không cần JS): thông tin chuyển khoản mẫu + "Thanh toán trực tuyến sẽ có ở milestone sau".
- **Luồng chính:** Màn 3 là điểm cuối; "Dịch vụ" → `index.html`; thanh demo.
- **Mục dài:** dòng "Bao gồm" trong thẻ booking.
- Ảnh trong `screenshots/` chụp với `<details>` đang đóng (đúng như khi mở trang).

**Changed since PA#1**

| Thay đổi | Lý do |
|---|---|
| Hộp "Mô phỏng thanh toán" (Hủy / Thanh toán thành công) thay bằng `<details>` có thông tin chuyển khoản mẫu; không chuyển sang "Đã đặt lịch" | Hộp thoại và đổi trạng thái cần JavaScript |
| Bỏ "Đặt lại demo" | Cần JavaScript |
| Ở 360/768 thẻ booking đứng trước lịch tuần | Khách mở trên điện thoại thấy ngay tiền cọc và giờ đến |
| "Ngày của Linh" đổi thành "Ngày của bạn" | Trang khách dùng lời chung cho mọi khách |
| Thanh demo không nổi | Khung nổi che nội dung ở 360px |

**Not wired yet:** bộ lọc trạng thái booking; thanh toán trực tuyến; "Xem đường đi"; menu tài khoản.

---

## Kiểm tra rủi ro theo rubric

| Rủi ro | Cách tránh |
|---|---|
| Cuộn ngang ở 360px | Không width cố định; menu xuống dòng; chỉ bảng lịch được cuộn trong wrapper riêng |
| Nút dưới 44px | Mọi nút, link đứng riêng, `<summary>`, link menu và thanh demo có `min-h-11` |
| Bảng không co được | Wrapper `overflow-x-auto` chỉ quanh `<table>` của Màn 2 |
| Nội dung bị che | Không có khối `position: fixed` |
| Ẩn nội dung khi tắt JS | Không có menu gập; `<details>` duy nhất ở Màn 3 chứa nội dung phụ và mở được không cần JS |
| Chữ trắng trên ảnh thiếu tương phản | Lớp phủ đủ đậm; kiểm tra ở bước 3 bằng `ui-ux-pro-max` và DevTools |
| Khác PA#1 không giải thích | Mọi khác biệt nằm trong các bảng *Changed since PA#1* ở trên |

---

## Cập nhật khi code (09/11/2026)

Bố cục trên được giữ khi chuyển sang React (HashRouter: `/#/`, `/#/hoi-thoai`, `/#/lich-chup`).
Những điểm khác so với tài liệu này; bản đúng nhất là `PROTOTYPE.md` mục 3–5:

- Màn 2 và Màn 3 có tương tác như PA#1 (React state): Chọn giờ → Mô phỏng phản hồi của Linh →
  Đã chốt lịch → Tạo booking; hộp Mô phỏng thanh toán (Hủy / Thành công); "Đặt lại demo".
  Mở thẳng đường dẫn luôn bắt đầu ở bước đầu của màn đó.
- Màn 3 không còn `<details>`; bộ lọc trạng thái booking đã hoạt động (tab đổi danh sách).
- Header Admin ở 768px tách 2 hàng (không đủ 704px cho 1 hàng).
- Khung nội dung rộng tối đa 1536px (`max-w-page`, xem TOKENS.md).

---

# PA#3 — bố cục các màn G7–G11 (phần của Dự)

Ngày 02/12/2026. Người làm: Nguyễn Thành Dự, cùng Claude Code (skill `ui-ux-pro-max`).
Giữ nguyên hệ thiết kế PA#2: màu, chữ, bo góc, công thức class ở `TOKENS.md`; component trong `client/src/components/` (`CARD`, `CONTAINER`, `INPUT`, `ButtonLink`, `ActionButton`, `DisabledButton`, `Chip`, `TextField`, `SelectField`, `CheckField`). Không thêm màu, font hay bậc spacing mới.
Dữ liệu lấy từ contract `docs/api/05`–`10`. Đường dẫn trang chủ theo vai trò lấy từ Prompt 2 của Duy (`ROLE_HOME`). Các đường dẫn dưới đây là đề xuất, chốt lại khi code và ghi vào bảng Routes của `FRONTEND.md`.

## Quy tắc chung cho mọi màn G7–G11

| Chủ đề | Quy tắc | Nguồn |
|---|---|---|
| Khung trang | `<header>` theo vai trò (của Duy, bước 4) · `<main>` có đúng một `<h1>` · `<footer>`. Không còn `DemoNav`. Đổi vai trò = đăng xuất | CLAUDE.md |
| Đang tải | `LoadingState` của Duy (chữ "Đang tải…", `role="status"`), đặt **trong** khung của vùng dữ liệu để bố cục không nhảy khi dữ liệu về | ux: *Loading Indicators*, *Content Jumping* |
| Lỗi | `ErrorState`: câu báo của API + nút **Thử lại** (`<button type="button">`, gọi `reload()`, không reload trang), `role="alert"` | ux: *Error Messages* (aria-live/role=alert) |
| Rỗng | `EmptyState` có câu nói rõ vì sao rỗng và bước tiếp theo (vd. "Chưa có booking nào. Hỏi lịch với studio" + link `/`) | ux: *Empty States* |
| Form | `<label>` hiện trên mọi ô; lỗi **ngay dưới ô**, `aria-describedby` + `aria-invalid`; chỉ hiện lỗi sau lần gửi đầu; lỗi tự mất khi sửa đúng; nút submit **không khóa sẵn**, chỉ khóa khi request đang chạy (chữ đổi thành "Đang lưu…") | ux: *Error Placement*, *Clear Errors After Correction*, *Submit Button Not Pre-Disabled*, *Loading Buttons* |
| Câu báo lỗi | Nói điều sai và cách sửa, dùng lại tên nhãn (vd. "hop-dong.pdf: chỉ nhận ảnh JPEG, PNG hoặc WebP."); câu 400 của API hiện đúng ô | ux: *Actionable Error Messages* |
| Sau hành động | Cập nhật màn từ câu trả lời của API, hiện một dòng xác nhận có `role="status"` (vd. "Đã lưu 30 ảnh bạn chọn.") | ux: *Success Feedback* |
| Trạng thái | Nhãn chữ (`Chip`) với đúng tên của CLAUDE.md, không chỉ bằng màu. Booking: Chờ cọc 30% (`brand-soft`), Đã đặt lịch (`success-soft`), Hoàn thành (`done` trên `sand`), Đã hủy (`danger-soft`) | CLAUDE.md, TOKENS.md |
| Tiền | `1.800.000đ` (front-end tự định dạng số nguyên của API) | README contract |
| Bảng rộng | Chỉ bảng booking của admin ở 360/768 dùng thẻ; từ `xl:` dùng `<table>` trong wrapper `overflow-x-auto` | ux: *Table Handling* |
| Ảnh | `max-w-full h-auto`, khung `aspect-4/3` giữ chỗ trước khi ảnh tải, `loading="lazy"`, `alt` có mã ảnh (vd. "Ảnh preview GS-1023-001"). Ảnh là SVG minh họa của mock, không có người thật | ux: *Image Scaling*, *Content Jumping*; brief *Fix these* |
| Chạm | Mọi nút, link đứng riêng, checkbox ảnh: vùng bấm ≥ 44px (`min-h-11`) | CLAUDE.md, ux: Touch |

---

## G7 — Lịch chụp của tôi `/#/lich-chup` (khách)

API: `GET /api/bookings`.

| Khối | 360 | 768 | 1280 |
|---|---|---|---|
| h1 "Lịch chụp của tôi" + câu "Xem lịch đã thống nhất với studio và thanh toán cọc để giữ lịch." | 1 | Rộng hết | Rộng hết |
| Danh sách thẻ booking (mỗi thẻ là `<article>`, h2 = tên gói): mã GS-1024, nhãn trạng thái, ngày, giờ makeup và giờ chụp, giá / cọc 30% / còn lại 70% trong `<dl>`, link "Xem chi tiết" → `/lich-chup/GS-1024` | 2, 1 cột | 2 cột | 2 cột, thẻ rộng tối đa `max-w-3xl` mỗi cột |

- Rỗng: "Bạn chưa có lịch chụp nào. Hỏi lịch với studio để bắt đầu." + link về `/`.
- **Mục dài:** tên gói "Gói Kỷ yếu lớp ngoại cảnh trọn ngày…" (02-catalog) phải xuống dòng trong thẻ.

### Chi tiết booking `/#/lich-chup/:id` (khách, mở thẳng `GS-1024` sau G6, `GS-1023` khi mock vừa khởi động)

API: `GET /api/bookings/:id`; nút cọc gọi `POST /api/bookings/:id/payments`.

| Khối | 360 | 768 | 1280 |
|---|---|---|---|
| Link "← Lịch chụp của tôi" (`min-h-11`) | 1 | Như 360 | Như 360 |
| h1 "Booking GS-1024" + nhãn trạng thái (Chờ cọc 30% có thể ghi "Đã thống nhất lịch · Chờ cọc 30%") | 2 | Rộng hết | Rộng hết |
| **Thẻ thanh toán** (h2 "Thanh toán"): giá, cọc 30%, còn lại 70%, đã trả, trạng thái thanh toán; nút chính **Thanh toán cọc 30% · 540.000đ** (Chờ cọc) hoặc **Thanh toán phần còn lại · 1.260.000đ** (Đã đặt lịch, chưa trả đủ) | 3 | Cột phải | Cột phải (1/3), dính trên khi cuộn: **không** dùng `fixed` |
| Dòng thời gian ngày chụp (h2, `<ol>`): makeup 13:00–14:00 với Mai · chụp 14:00–16:00 với Tuấn ở Phòng B | 4 | Cột trái | Cột trái (2/3) |
| Thông tin gói (h2, `<dl>`): gói, loại buổi chụp, số ảnh chỉnh, dịch vụ thêm | 5 | Cột trái | Cột trái |
| Link "Chọn ảnh" → `/lich-chup/:id/anh` (chỉ khi gallery có ảnh, tức `Đã đặt lịch`) | 6 | Cột trái | Cột trái |

- Câu dưới nút cọc: "Lịch chỉ được giữ sau khi cọc thành công." (brief: không hứa giữ lịch trước khi cọc).
- Bấm nút: khóa nút, chữ "Đang chuyển tới trang thanh toán…", nhận `redirectUrl` rồi chuyển trang (ngoại lệ được phép dùng `navigate` theo CLAUDE.md). Lỗi 409 hiện ngay dưới nút.

### Thanh toán thử `/#/thanh-toan-thu/:paymentId` (after G7)

API: `GET /api/payments/:id`; hai nút gọi `POST /api/payments/:id/simulate`.

| Khối | 360 | 768 / 1280 |
|---|---|---|
| Dải cảnh báo đầu trang (nền `brand-soft`, chữ `brand`, có chữ, không chỉ màu): "Đây là **cổng thanh toán thử** của bản PA#3. Không có tiền thật được trừ." | 1 | Như 360 |
| h1 "Thanh toán thử" + thẻ: mã giao dịch, booking, loại (Cọc 30% / Phần còn lại 70%), số tiền lớn | 2 | Thẻ giữa trang, `max-w-xl` |
| Hai nút cạnh nhau ở `md:`, chồng nhau ở 360: **Thanh toán thành công** (nút chính) · **Thanh toán thất bại** (nút viền) | 3 | Một hàng |

- Mở trước G7 (payment không tồn tại → 404): hiện "Không tìm thấy giao dịch này. Hãy bắt đầu thanh toán từ Lịch chụp của tôi." + link, **không** để trang trắng.
- Payment đã có kết quả (409 khi bấm lại): hiện kết quả cũ + link sang trang kết quả.

### Kết quả thanh toán `/#/thanh-toan/ket-qua?paymentId=…` (after G7)

API: `GET /api/payments/:id`.

- **Thành công:** h1 "Thanh toán thành công", nhãn `success`, câu "Booking GS-1024 đã chuyển sang Đã đặt lịch. Studio giữ lịch cho bạn và sẽ gửi nhắc lịch trước buổi chụp." + link "Xem booking" và "Xem nhắc lịch".
- **Thất bại:** h1 "Thanh toán chưa thành công", nhãn `danger`, `failureReason` của API (đã nói "Booking vẫn chờ cọc 30%, chưa giữ lịch.") + nút chính "Thanh toán lại" (tạo payment mới) và link "Về booking".
- Thiếu `paymentId` hoặc 404: câu hướng dẫn như trang thanh toán thử.

### Nhắc lịch trong tài khoản `/#/tai-khoan` (khách; Duy tạo trang, Dự thêm mục này)

API: `GET /api/reminders`.

| Khối | 360 | 768 | 1280 |
|---|---|---|---|
| Mục h2 "Nhắc lịch": danh sách `<ul>`, mỗi dòng: mốc (vd. "Makeup với Mai · 13:00 thứ Bảy 24/10/2026"), "Gửi lúc 13:00 23/10/2026", kênh "E-mail · Trong tài khoản", nhãn trạng thái e-mail (Chờ gửi / Đã gửi / Đã hủy), câu nhắc `text` | 1 cột | 1 cột | 2 cột |

- Rỗng: "Chưa có nhắc lịch. Nhắc lịch xuất hiện sau khi bạn cọc 30%."

---

## G8 — Việc của tôi `/#/nhan-vien/viec` (nhân viên: Mai, Tuấn)

API: `GET /api/jobs`; đổi trạng thái gọi `PATCH /api/jobs/:id`.

| Khối | 360 | 768 | 1280 |
|---|---|---|---|
| h1 "Việc của tôi" + câu "Lịch làm việc được giao, sắp theo ngày." | 1 | Rộng hết | Rộng hết |
| Thẻ việc (`<article>`, h2 = `title`, vd. "Makeup cho Linh"): **Khi nào** (ngày, giờ; việc chỉnh ảnh ghi "Hạn 28/10/2026"), **Ở đâu** (`place`), **Booking** GS-1024 · gói, nhãn trạng thái việc; form nhỏ: `SelectField` "Trạng thái" (Chưa bắt đầu / Đang làm / Đã xong) + nút "Lưu trạng thái"; link "Ảnh preview" → `/nhan-vien/booking/:id` | 2, 1 cột | 2 cột | 3 cột |

- Booking đã hủy: nhãn "Booking đã hủy", ô trạng thái khóa kèm câu lý do hiện trên thẻ (ngoại lệ hợp lệ: luồng tự khóa).
- Rỗng (Mai khi mock vừa khởi động): "Bạn chưa có việc nào. Việc xuất hiện khi khách cọc 30%."
- Ba câu "khi nào / ở đâu / làm gì" là yêu cầu G8 của rubric: luôn hiện bằng chữ, có nhãn `<dt>`.

### Ảnh preview của booking `/#/nhan-vien/booking/:id` (nhân viên được giao)

API: `GET /api/bookings/:id/gallery`; tải lên gọi `POST /api/bookings/:id/previews` (multipart).

| Khối | 360 | 768 | 1280 |
|---|---|---|---|
| h1 "Ảnh preview · GS-1024" + tóm tắt booking | 1 | Rộng hết | Rộng hết |
| **Form tải ảnh** (h2 "Thêm ảnh preview"): `<label for>` "Chọn ảnh (JPEG, PNG, WebP; tối đa 5 MB mỗi ảnh, 20 ảnh mỗi lần)" + `<input type="file" multiple accept="image/jpeg,image/png,image/webp">`; danh sách file đã chọn kèm dung lượng; nút submit "Tải ảnh lên" | 2 | Cột trái | Cột trái (1/3) |
| Lưới ảnh đã có (h2 "Ảnh trong booking (N)") | 3, 2 cột | 3 cột | 4 cột, cột phải (2/3) |

- **Chặn trước khi gửi** theo đúng 08-jobs.md: sai loại, quá 5 MB, quá 20 file → lỗi ngay dưới ô chọn file, nêu tên file, không gửi request (rubric tiêu chí 4).
- Thành công: lưới cập nhật từ `photos` trong câu trả lời, xóa lựa chọn file, dòng `role="status"` "Đã thêm 2 ảnh. Booking có 2 ảnh preview."

---

## G9 — Chọn ảnh `/#/lich-chup/:id/anh` (khách, mở thẳng `GS-1023` khi mock vừa khởi động)

API: `GET /api/bookings/:id/gallery`, `PUT /api/bookings/:id/selection`; trả 70% và nhận ảnh dùng `POST /api/bookings/:id/payments`, `POST /api/bookings/:id/receive`, đọc lại `GET /api/bookings/:id`.

| Khối | 360 | 768 | 1280 |
|---|---|---|---|
| h1 "Chọn ảnh · GS-1023" + câu "Gói của bạn cho chọn tối đa 30 ảnh để chỉnh." | 1 | Rộng hết | Rộng hết |
| **Thanh đếm** (h2 ẩn hoặc chữ đậm): "Đã chọn 12/30 ảnh" (`aria-live="polite"`) + nút submit **Lưu ảnh đã chọn** | 2, nằm trong luồng trang (không `fixed`, tránh che lưới ở 360) | Như 360 | Cột phải (1/4), dính khi cuộn bằng `sticky` |
| **Lưới ảnh** trong một `<form>` + `<fieldset>` có `<legend>` "Ảnh preview": mỗi ảnh là `<label>` bọc `<img>` + checkbox thật + chữ "Chọn ảnh GS-1023-001"; ảnh đã chọn có viền `brand` **và** chữ "Đã chọn" (không chỉ màu) | 3, 2 cột | 3 cột | 4 cột, cột trái (3/4) |
| **Bước tiếp theo** (h2 "Hoàn tất"): trạng thái thanh toán; nút "Thanh toán phần còn lại · 1.260.000đ" khi chưa trả đủ; link file (khi admin đã thêm); nút **Nhận ảnh** | 4 | Rộng hết | Cột phải, dưới thanh đếm |

- Chọn quá 30: checkbox thứ 31 vẫn bấm được nhưng form báo lỗi ngay dưới thanh đếm "Gói của bạn cho chọn tối đa 30 ảnh, bạn đang chọn 31." trước khi gửi (không âm thầm chặn click). *Ghi chú:* tra `ui-ux-pro-max` cho "lưới chọn ảnh" không ra mục khớp; cách làm này theo nguyên tắc chung (checkbox thật có nhãn, lỗi cạnh vùng nhập), không phải từ dữ liệu của skill.
- **Nhận ảnh** chỉ bấm được khi có `finalLink` và đã trả đủ. Trước đó là `DisabledButton` kèm lý do hiện trên màn ("Studio chưa gửi link file." / "Còn 1.260.000đ chưa thanh toán."): đây là chỗ luồng tự khóa nên được phép. Bấm xong → nhãn "Hoàn thành", lưới khóa (`selectionLocked`), hiện link tải file.
- Rỗng (empty mode hoặc chưa có ảnh): "Studio chưa tải ảnh preview. Ảnh sẽ có ở đây sau buổi chụp."

---

## G10 — Quản lý booking (admin Thảo)

### Danh sách `/#/admin/booking`

API: `GET /api/bookings` (lọc `?status=`).

| Khối | 360 | 768 | 1280 |
|---|---|---|---|
| h1 "Booking" + bộ lọc trạng thái: các link `?status=…` (Tất cả · Chờ cọc 30% · Đã đặt lịch · Hoàn thành · Đã hủy), trang đang lọc có `aria-current` | 1, lọc xếp xuống dòng | 1 hàng | 1 hàng |
| Danh sách: **thẻ** ở 360/768 (mã, khách, gói, ngày giờ, nhãn trạng thái booking, nhãn trạng thái thanh toán, link "Mở"); **`<table>`** ở 1280 (`<caption>`, `<th scope="col">`: Mã · Khách · Gói · Ngày chụp · Trạng thái · Thanh toán · Hành động) trong wrapper `overflow-x-auto` | 2, 1 cột | 2 cột | Bảng rộng hết |

- **Mục dài:** khách "Hồ Gia Bảo · Lớp 12A3 — đại diện lớp" (GS-1022) phải xuống dòng trong thẻ và ô bảng.
- Dùng hai cách hiển thị bằng CSS (`xl:hidden` / `hidden xl:block`) trên **cùng dữ liệu của một request**, không gọi hai lần.

### Chi tiết `/#/admin/booking/:id`

API: `GET /api/bookings/:id`, `GET /api/resources`, `POST /api/schedule/check`, `PATCH /api/bookings/:id`, `POST /api/bookings/:id/cancel`, `PUT /api/bookings/:id/final-link`.

| Khối | 360 | 768 | 1280 |
|---|---|---|---|
| h1 "Booking GS-1022" + nhãn trạng thái + nhãn thanh toán + `<dl>` tóm tắt (khách, gói, giá, đã trả) | 1 | Rộng hết | Rộng hết |
| **Form đổi giờ** (h2 "Đổi ngày giờ"): ngày, giờ makeup (bật/tắt bằng `CheckField` "Có makeup"), thợ makeup, giờ chụp, thợ chụp, phòng (`SelectField` lấy từ `/api/resources`); nút viền **Kiểm tra lịch** → kết quả bằng chữ (`summary`, từng `clashes[].reason`, nút chọn `suggestions` "Gần nhất 13:00–16:00"); nút submit **Lưu giờ mới** | 2 | Cột trái | Cột trái (1/2) |
| **Link file ảnh** (h2): `TextField` "Link tải file ảnh (https://…)" + nút "Lưu link"; chỉ hiện khi Đã đặt lịch, nếu không thì câu lý do | 3 | Cột phải | Cột phải |
| **Hủy booking** (h2, viền `danger`): `TextField` "Lý do hủy" + nút viền "Hủy booking" | 4 | Cột phải | Cột phải, cuối |

- Trùng lịch luôn có chữ ("09:00 bị trùng: Mai đã có lịch 08:00–12:00."), nhãn `danger` có chữ "Trùng" (brief *Fix these*). 409 khi lưu hiện ngay dưới nút Lưu.
- Hủy là hành động không hoàn tác: nút ở cuối, tách khỏi form đổi giờ, bắt buộc nhập lý do (thay cho hộp xác nhận, tránh `window.confirm`).
- Booking Hoàn thành / Đã hủy: ẩn các form, hiện câu "Booking đã hủy, không đổi được nữa." kèm lý do hủy.

---

## G11 — Superadmin

### Tài khoản admin `/#/superadmin/admin`

API: `GET /api/admins`, `POST /api/admins`.

| Khối | 360 | 768 | 1280 |
|---|---|---|---|
| h1 "Tài khoản admin" | 1 | Rộng hết | Rộng hết |
| Danh sách admin (h2): thẻ/dòng: tên, e-mail, ngày tạo | 2 | Cột trái | Cột trái (2/3) |
| **Form tạo admin** (h2 "Tạo tài khoản admin"): `TextField` Họ tên · E-mail (`type="email"`, `autocomplete="off"`) · Mật khẩu (`type="password"`, gợi ý "8–128 ký tự") ; nút submit "Tạo tài khoản" | 3 | Cột phải | Cột phải (1/3) |

- 409 e-mail trùng hiện dưới ô E-mail. Thành công: admin mới thêm vào danh sách từ câu trả lời, form xóa trắng, dòng `role="status"` "Đã tạo tài khoản cho Lê Minh Châu."

### Cài đặt hệ thống `/#/superadmin/cai-dat`

API: `GET /api/settings`, `PUT /api/settings`.

| Khối | 360 | 768 / 1280 |
|---|---|---|
| h1 "Cài đặt hệ thống" + câu "Cập nhật lần cuối: …" | 1 | Như 360 |
| Form (`max-w-xl`): `<fieldset>` "Giờ mở cửa" gồm `TextField type="time"` Mở cửa · Đóng cửa; `TextField type="number" inputmode="numeric"` "Gửi nhắc lịch trước buổi chụp (giờ)", gợi ý "1–168 giờ"; nút submit "Lưu cài đặt" | 2 | Một cột giữa |

- Ghi chú dưới giờ mở cửa: "Ở bản thử nghiệm, giờ mở cửa mới được lưu nhưng kiểm tra lịch vẫn dùng 08:00–20:00." (đúng như 10-admin.md, để không hứa điều chưa làm).
- Lỗi theo khóa `openingHours.close` hiện dưới ô Đóng cửa.

---

## Kiểm tra rủi ro theo rubric (G7–G11)

| Rủi ro | Cách tránh |
|---|---|
| Màn trắng khi mở thẳng route chỉ có sau một bước (thanh toán thử, kết quả) | Câu hướng dẫn + link quay lại, có `<h1>` (CLAUDE.md, rubric tiêu chí 2) |
| Nút khóa không lý do | Chỉ khóa *Nhận ảnh* và ô trạng thái của việc thuộc booking đã hủy, luôn có câu lý do |
| Trùng lịch chỉ bằng màu, ảnh đã chọn chỉ bằng viền | Luôn có chữ ("Trùng", "Đã chọn", "Đã chọn 12/30 ảnh") |
| Thanh đếm / nút che lưới ảnh ở 360 | Không `fixed`; `sticky` chỉ từ `xl:` |
| Bảng booking tràn ở 360 | Thẻ ở 360/768, bảng trong `overflow-x-auto` ở 1280 |
| Request lặp (mock log) | Mỗi vùng một `useApi`; thẻ và bảng dùng chung dữ liệu; sau hành động cập nhật state từ câu trả lời, không gọi lại danh sách |
| Upload sai không bị chặn | Kiểm tra loại, dung lượng, số file ở client trước khi gửi, theo 08-jobs.md |
| Hứa giữ lịch trước khi cọc | Câu "Lịch chỉ được giữ sau khi cọc thành công." cạnh nút cọc |
