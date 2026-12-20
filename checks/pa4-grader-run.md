# PA#4 — chạy kiểm tra như người chấm (Prompt 6)

- Ngày: 20/12/2026 · Người chạy: Nguyễn Thành Dự, cùng Claude Code (Claude Opus 5.5)
- Mã nguồn: `main` tại `2a2a223` (sau khi merge PR #6 và PR #7), `git clone` mới vào thư mục tạm.
- Máy: Linux, Node 22, PostgreSQL 17 (Docker, database rỗng mới), Mailpit (Docker), Chrome.
- `.env` lấy từ `.env.example` + `marking.env` (VNPay sandbox thật), `JWT_SECRET` ngẫu nhiên. Không giá trị secret nào được ghi trong file này.

## Tóm tắt

| # | Mục | Kết quả |
|---|---|---|
| 1 | G1–G7 bằng Chrome trên bản build (`vite preview`, cổng 4173) | PASS |
| 1 | G8–G11 phía server (gọi đúng các endpoint app dùng) | PASS |
| 1 | G8–G11 bằng giao diện, trả 70% qua VNPay sandbox, *Nhận ảnh* → Hoàn thành | PASS |
| 2 | Restart không seed: dữ liệu còn | PASS |
| 2 | Đổi `JWT_SECRET`: token cũ `401`, đăng nhập lại được; thiếu `JWT_SECRET` thì server dừng | PASS |
| 3 | `npm ci --ignore-scripts` + `npm test` trên DB rỗng | PASS — 84/84, 54 giây |
| 3 | Mọi ví dụ `docs/api/`, seed lại trước mỗi file | PASS — 182/182, 0 FAIL |
| 3 | `client/dist` không tải gì từ ngoài | PASS |
| 4 | S2: không có `.env`/`marking.env`/secret thật trong lịch sử git | PASS |

## 1. Luồng G1–G11

Chrome, bản build của bản clone (`npm run build`, `npx vite preview --port 4173`), server của bản clone sau `npm run seed`. Bảng dưới: G1–G7 bấm trên màn hình; các dòng từ G8 trở đi (và R9) gọi thẳng endpoint bằng `curl` với token của từng vai trò. G8–G11 trên màn hình nằm ở bảng sau.

| Bước | Vai trò | Thao tác | Kết quả |
|---|---|---|---|
| — | Linh | Mở `/#/tu-van` khi chưa đăng nhập | Chuyển sang `/dang-nhap`, đăng nhập xong quay lại `/tu-van` |
| G1 | Linh | Trang dịch vụ | Gói, dịch vụ thêm, ảnh mẫu tải từ API |
| G2–G3 | Linh | Chat → *Gửi yêu cầu đặt lịch*: Tốt nghiệp Premium, 24/10/2026 09:00, Makeup | Tin "Yêu cầu đặt lịch" hiện ngay, không reload |
| G4 | Thảo | Đề xuất makeup 09:00–10:00 Mai, chụp 10:00–12:00 Tuấn, Phòng B | Bị chặn, có chữ: "Trùng lịch: Mai đã có lịch 08:00–12:00, Tuấn đã có lịch 09:00–11:00 … Giờ trống gần nhất …" (R1) |
| G4 | Thảo | Đề xuất 13:00–14:00 / 14:00–16:00 | Gửi được; *Tạo booking* khóa, có lý do "khách chưa trả lời đề xuất" (R2) |
| G5 | Linh | *Đồng ý* | Hội thoại "Đã chốt lịch" |
| G6 | Thảo | *Tạo booking* | "Đã tạo booking GS-1024" |
| G7 | Linh | `/lich-chup/GS-1024` | Giá 1.800.000đ, cọc 540.000đ, còn lại 1.260.000đ (R3) |
| G7 | Linh | *Thanh toán cọc 30%* → VNPay sandbox, thẻ NCB test | Về `localhost:4173/thanh-toan/ket-qua?vnp_…` → "Thanh toán thành công", GS-1024 "Đã đặt lịch", "Đã cọc 30%"; Mai `job-5`, Tuấn `job-6`; nhắc lịch 13:00 23/10 (R4, R8) |
| G7 | Linh | Tải lại trang kết quả (gửi lại cùng kết quả có chữ ký) | Vẫn "Thành công"; DB vẫn 1 payment, 2 job, 1 nhắc lịch (R8) |
| G8 | Tuấn | `PATCH /api/jobs/job-6` "Đang làm" | `200` |
| G8 | Tuấn | Upload `preview-a.jpg` + `preview-b.png` | `201`, `ph-41`, `ph-42`; tên trên đĩa do server đặt (32 ký tự hex) (S5) |
| G8 | Tuấn | Upload `not-an-image.html` gửi tên `photo.jpg`, `image/jpeg` | `400` `fields.photos`: "nội dung không phải ảnh JPEG, PNG hoặc WebP"; không lưu gì (S5) |
| G8 | Tuấn | Upload file 5.242.881 byte | `400` `fields.photos`: "mỗi ảnh tối đa 5 MB" (S5) |
| G8 | Mai | Upload preview cho GS-1024 (việc makeup) | `403` (S4) |
| G8 | Hà | `PATCH /api/jobs/job-6` | `403` "Đây không phải việc của bạn." (S4) |
| G9 | Linh | Trả 70% khi buổi chụp chưa xong | `409` "Buổi chụp … chưa xong" (R6) |
| G8 | Tuấn | `job-6` "Đã xong" | `200` |
| G9 | Linh | Trả 70% khi chưa chọn ảnh | `409` "Chọn ảnh muốn chỉnh … trước" (R6) |
| G9 | Linh | `PUT /selection` `ph-41`, `ph-42` | `200`, `selectedCount` 2, `maxSelect` 30 (R5) |
| G10 | Thảo | `PUT /final-link` | `200` |
| G9 | Linh | *Nhận ảnh* khi còn nợ | `409` "Còn 1.260.000đ chưa thanh toán" (R6) |
| G9 | Linh | `POST /payments` `{"type":"remaining","amount":1}` | `201`, `amount` 1.260.000 (body bị bỏ qua, R3), có `redirectUrl` VNPay |
| G11 | Thảo | `PUT /api/settings` | `403` (S4) |
| G11 | superadmin | `PUT /api/settings` giờ đóng trước giờ mở, nhắc trước 0 giờ | `400`, lỗi theo từng field |
| G11 | superadmin | `PUT /api/settings` 08:00–20:00, 24 giờ | `200` |
| R9 | — | `npm run reminders` (APP_NOW 2026-10-23T14:00), chạy 2 lần | Lần 1: "rem-3 GS-1024 -> linh@gradstudio.test Đã gửi", "Đã gửi 1, lỗi 0"; Mailpit nhận 1 e-mail "Nhắc lịch GS-1024: 24/10/2026 13:00". Lần 2: "Đã gửi 0, lỗi 0" |

### G8–G11 bằng giao diện (chạy thêm, cùng ngày)

| Bước | Vai trò | Thao tác trên màn hình | Kết quả |
|---|---|---|---|
| G9 | Linh | `/lich-chup/GS-1024/anh`: bỏ chọn 1 ảnh → *Lưu*, chọn lại → *Lưu* | Ảnh preview hiện (tải kèm token); API trả `selectedCount` 1 rồi 2; "Đã lưu 2 ảnh bạn chọn." |
| G9 | Linh | *Nhận ảnh* khi còn nợ | Nút khóa, có lý do "Còn 1.260.000đ chưa thanh toán." |
| G9 | Linh | *Thanh toán phần còn lại · 1.260.000đ* → VNPay sandbox, thẻ NCB test | Về `localhost:4173/thanh-toan/ket-qua` → "Thanh toán thành công", `pay-3` 1.260.000đ, "Đã thanh toán đủ" (R6, R8) |
| G9 | Linh | *Nhận ảnh* | "Bạn đã nhận ảnh. Booking chuyển sang Hoàn thành."; lựa chọn khóa; có link *Tải file ảnh* |
| G8 | Tuấn | `/nhan-vien/viec` | Danh sách việc của Tuấn; đổi việc chỉnh ảnh GS-1023 sang "Đang làm" → "Đã lưu: Đang làm" |
| G8 | Tuấn | `/nhan-vien/booking/GS-1024` | Booking Hoàn thành: form tải ảnh ẩn, có lý do "Chỉ tải được ảnh preview khi booking ở trạng thái Đã đặt lịch." |
| G8 | Tuấn | GS-1023: chọn `not-an-image.html` | Chặn trước khi gửi, lỗi cạnh field "chỉ nhận ảnh JPEG, PNG hoặc WebP" |
| G8 | Tuấn | GS-1023: chọn file HTML đặt tên `photo.jpg` | Server trả `400`, lỗi cạnh field "photo.jpg: nội dung không phải ảnh JPEG, PNG hoặc WebP." (S5) |
| G8 | Tuấn | GS-1023: chọn `GS-1023-037.jpg` (JPEG thật) | Tải lên được, ảnh hiện trong danh sách |
| G10 | Thảo | `/admin/booking` | 4 booking, lọc theo trạng thái; GS-1024 "Hoàn thành", "Đã thanh toán đủ" |
| G10 | Thảo | GS-1022: đổi sang 24/10/2026 14:00–17:00, Hà, Phòng A | Bị chặn, có chữ "Trùng lịch: Hà đã có lịch 14:00–16:00, Phòng A đã có lịch …" (R7) |
| G11 | superadmin | `/superadmin/admin`: gửi form trống | Lỗi cạnh từng field (họ tên, e-mail, mật khẩu) |
| G11 | superadmin | `/superadmin/cai-dat`: nhắc trước 48 giờ → *Lưu cài đặt* | "Đã lưu cài đặt." |
| — | superadmin | Mở `/nhan-vien/viec` | "Không có quyền — Trang này dành cho Nhân viên …" |
| — | — | Mở `/khong-co-trang-nay` | Trang 404 "Không tìm thấy trang" |

Ghi chú: `pay-2` (tạo bằng API khi kiểm R3) vẫn "Chờ thanh toán": lần trả bỏ dở không đổi gì, `pay-3` trả thành công. *Hủy booking* không bấm trên giao diện (đã có trong contract-check và test).

## 2. Dữ liệu bền và JWT

```
npm run seed; Linh gửi tin "Kiểm tra dữ liệu bền sau restart 20/12" → 201
dừng server; npm start (không seed)
GET /api/conversations/c-linh (token cũ)            → tin vẫn còn
đổi JWT_SECRET trong .env; restart
GET /api/bookings (token cũ)                        → 401 {"error":{"code":"UNAUTHENTICATED",…}}
đăng nhập lại; GET /api/bookings                     → 200
.env không có JWT_SECRET; node src/index.js          → "Thiếu biến môi trường JWT_SECRET … Server dừng.", exit 1
```

## 3. Bản clone sạch

```
git clone … /tmp/gs-clone                                   # 2a2a223
cd server && npm ci --ignore-scripts                        # 124 package, 1 giây
time npm test                                               # tests 84, pass 84, fail 0, skipped 0, todo 0 — real 0m53.9s
cd client && npm ci && npm run build                        # dist/
grep -rhoE 'https?://…' client/dist                         # chỉ namespace SVG và link tài liệu trong mã thư viện; không tải gì từ CDN
```

`node tools/contract-check.mjs --only <file>`, `npm run seed` trước mỗi file (README `docs/api/` ghi: mỗi file chạy một mình trên seed mới):

| File | Ví dụ | FAIL |
|---|---|---|
| README.md | 0/0 | 0 |
| 01-auth.md | 11/11 | 0 |
| 02-catalog.md | 6/6 | 0 |
| 03-conversations.md | 28/28 | 0 |
| 04-schedule.md | 9/9 | 0 |
| 05-bookings.md | 44/44 | 0 |
| 06-payments.md | 23/23 | 0 |
| 07-reminders.md | 4/4 | 0 |
| 08-jobs.md | 21/21 | 0 |
| 09-gallery.md | 15/15 | 0 |
| 10-admin.md | 11/11 | 0 |
| 11-files.md | 10/10 | 0 |
| **Tổng** | **182/182** | **0** |

Ghi chú: chạy cả bộ một lượt trên một seed (không seed lại giữa các file) cho 147/182. 35 FAIL nằm ở 05, 06, 08, 09: phần *chuẩn bị* đầu các file này tạo lại `p-1` và GS-1024, mà 03 đã tạo trước đó. Đây là cách README đã chọn (seed lại trước mỗi file), không phải lỗi server.

## 4. S2 — secret trong git

```
git log --all --name-only | grep -E '(^|/)\.env$|marking\.env'   # không có dòng nào
git grep -F <giá trị> $(git rev-list --all)                         # TMN code, hash secret, JWT_SECRET, mật khẩu DB: 0 commit
```

## Ghi chú (không phải FAIL)

- **Giờ ghi nhận dùng giờ thật.** `sentAt`, `createdAt`, `uploadedAt` lấy giờ máy (`new Date()`, `now()`); `APP_NOW` chỉ dùng cho kiểm tra ngày và nhắc lịch đến hạn, như `BACKEND.md` ghi. Hệ quả: tin mới trong chat hiện "20/12/2026" giữa các tin tháng 10/2026 của seed. Đây là quyết định đã ghi trong `BACKEND.md` §9 ("Timestamps: new records get the real time").
- **Server không in log mỗi request** (chỉ in dòng khởi động). Bước 2 của "Định nghĩa xong" trong `CLAUDE.md` (xem log không có request lặp) vì vậy không kiểm được bằng log server.
- Lần đầu mở `localhost:4173` trong Chrome, trang đăng nhập hiện "Phiên đăng nhập đã hết hạn …": token cũ của một lần chạy trước bị server từ chối (`401` → về đăng nhập), đúng như thiết kế.

## Chưa chạy

- Tắt mạng thật khi mở `client/dist`: chỉ kiểm bằng cách quét URL trong `dist` (VNPay cần mạng nên không tắt mạng trong lần chạy này).
- 360 / 768 / 1280 và W3C: không thuộc Prompt 6.
