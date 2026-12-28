# GradStudio — FRONTEND (PA#3)

## 1. Team

| Họ tên | MSSV |
|---|---|
| Nguyễn Đức Duy | 24120294 |
| Nguyễn Thành Dự | 24120288 |

## 2. How to run it

```bash
node mock/server.mjs              # mock API, cổng 3001 (PORT để đổi; MOCK_MODE=normal|slow|error|empty)
cd client
npm ci
npm run dev                       # http://localhost:5173
npm run build && npx vite preview # xem bản build, /api vẫn chuyển tới mock
```

## 3. Demo accounts

| Name in examples | Role | E-mail | Password |
|---|---|---|---|
| linh | customer | linh@gradstudio.test | linh-demo |
| thao | admin | thao@gradstudio.test | thao-demo |
| mai | staff | mai@gradstudio.test | mai-demo |
| tuan | staff | tuan@gradstudio.test | tuan-demo |
| superadmin | superadmin | superadmin@gradstudio.test | superadmin-demo |

## 4. Routes

Mọi route dạng `/#/…` (HashRouter). Route bảo vệ: chưa đăng nhập → `/#/dang-nhap`, đăng nhập xong quay lại đúng trang đang mở; sai vai trò → màn "Không có quyền"; đường dẫn lạ → 404.

| Route | Vai trò | Bước | Màn hình | Endpoint |
|---|---|---|---|---|
| `/#/` | mọi người | G1 | Trang chủ: gói chụp, dịch vụ thêm, ảnh mẫu, đánh giá; **Xem chi tiết** mở mô tả gói; nút **Đặt lịch** và **Đặt gói này** cho khách (chưa có tài khoản thì tới Đăng ký rồi quay lại đúng gói) | `GET /api/services`, `/api/extras`, `/api/samples`, `/api/reviews` |
| `/#/dang-nhap` | khách vãng lai | G2 | Đăng nhập; đã đăng nhập thì chuyển về trang đang mở hoặc trang chủ của vai trò | `POST /api/auth/login` |
| `/#/dang-ky` | khách vãng lai | G2 | Đăng ký tài khoản khách hàng, cùng thẻ hai cột với đăng nhập, hai cột trượt đổi chỗ; server bật xác minh thì có thêm bước nhập mã 6 số gửi về e-mail; tạo xong thì đăng nhập luôn | `POST /api/auth/register/code`, `POST /api/auth/register` |
| `/#/quen-mat-khau` | khách vãng lai | G2 | Quên mật khẩu: nhận mã 6 số qua e-mail, đặt mật khẩu mới rồi đăng nhập luôn | `POST /api/auth/password/code`, `POST /api/auth/password/reset` |
| `/#/ho-so` | mọi vai trò đã đăng nhập | G2 | Hồ sơ (bấm tên trên header): thông tin liên hệ, số điện thoại của khách, đổi mật khẩu | `GET /api/auth/profile`, `PATCH /api/auth/profile`, `POST /api/auth/password` |
| `/#/tai-khoan` | customer | G2 | Trang chủ của khách: việc cần làm, việc đang chờ studio; nhắc thêm số điện thoại khi chưa có | user từ `GET /api/auth/me`, `GET /api/bookings`, `/api/conversations(/:id)`, `GET`/`PATCH /api/auth/profile` |
| `/#/tu-van` | customer | G3, G6 | Chat với studio, xem giờ studio còn trống và gửi yêu cầu đặt lịch (`?goi=<id gói>` chọn sẵn gói đó), đồng ý / từ chối đề xuất | `GET /api/conversations(/:id)`, `POST …/messages`, `POST …/requests`, `POST …/proposals/:proposalId/answer`, `GET /api/services`, `/api/extras`, `/api/availability` |
| `/#/admin/hoi-thoai` | admin | G4 | Danh sách hội thoại, lọc theo trạng thái (`?trang-thai=`), mỗi ô lọc kèm số lượng nên tải đủ danh sách một lần | `GET /api/conversations` |
| `/#/admin/hoi-thoai/c-linh` (mẫu `/#/admin/hoi-thoai/:id`) | admin | G4, G5, G6 | Trả lời khách; xác nhận giờ khách chọn bằng một nút, hoặc kiểm tra trùng + đề xuất giờ khác; tạo booking sau khi khách đồng ý | `GET /api/conversations/:id`, `POST …/messages`, `GET …/pending-request`, `POST …/requests/:messageId/confirm`, `GET /api/resources`, `GET /api/schedule?date=`, `POST /api/schedule/check`, `POST …/proposals`, `POST /api/bookings` |
| `/#/admin/lich` | admin | G10 | Lịch 7 ngày của nhân viên và phòng, chuyển tuần (`?tu=YYYY-MM-DD`), bấm booking để mở | `GET /api/schedule/week` |
| `/#/admin/goi` | admin | G10 | Sửa tên, giá, thời lượng, số ảnh và nội dung gói; không thêm hay xóa gói | `GET /api/services`, `PATCH /api/packages/:id` |
| `/#/lich-chup` | customer | G7 | Lịch chụp của tôi: các booking, trạng thái, giá và đã trả | `GET /api/bookings` |
| `/#/lich-chup/GS-1023` (mẫu `/#/lich-chup/:id`) | customer | G7, G9 | Chi tiết booking: ngày giờ, giá / cọc 30% / còn lại 70%; nút thanh toán cọc hoặc phần còn lại; link chọn ảnh khi Đã đặt lịch | `GET /api/bookings/:id`, `POST /api/bookings/:id/payments` |
| `/#/thanh-toan-thu/pay-1` (mẫu `/#/thanh-toan-thu/:paymentId`; `pay-1` chỉ có sau khi bấm thanh toán) | customer | after G7 | Cổng thanh toán **thử** (ghi rõ, không trừ tiền thật): nút thành công / thất bại, rồi quay về `returnUrl`. Mở khi chưa có giao dịch → câu hướng dẫn + link Lịch chụp | `GET /api/payments/:id`, `POST /api/payments/:id/simulate` |
| `/#/thanh-toan/ket-qua?paymentId=pay-1` (có sau khi thanh toán) | customer | after G7 | Kết quả thanh toán; thất bại thì có nút Thanh toán lại. Thiếu / sai `paymentId` → câu hướng dẫn | `GET /api/payments/:id`, `POST /api/bookings/:id/payments` |
| `/#/tai-khoan` (mục Nhắc lịch) | customer | G7 | Nhắc lịch: ngày, nội dung, trạng thái và giờ gửi e-mail | `GET /api/reminders` |
| `/#/nhan-vien/viec` | staff | G8 | Việc của tôi: khi nào, ở đâu, làm gì; đổi trạng thái việc | `GET /api/jobs`, `PATCH /api/jobs/:id` |
| `/#/nhan-vien/booking/GS-1023` (mẫu `/#/nhan-vien/booking/:id`) | staff | G8 | Ảnh preview của booking được giao; tải ảnh (chặn sai loại, > 5 MB, > 20 file trước khi gửi) | `GET /api/bookings/:id`, `GET /api/bookings/:id/gallery`, `POST /api/bookings/:id/previews` |
| `/#/lich-chup/GS-1023/anh` (mẫu `/#/lich-chup/:id/anh`) | customer | G9 | Chọn ảnh (tối đa `maxSelect`, đếm "Đã chọn x/30"), trả 70%, Nhận ảnh (khóa kèm lý do tới khi có link file và trả đủ) | `GET /api/bookings/:id`, `GET /api/bookings/:id/gallery`, `PUT /api/bookings/:id/selection`, `POST /api/bookings/:id/payments`, `POST /api/bookings/:id/receive` |
| `/#/admin/booking` | admin | G10 | Mọi booking kèm trạng thái thanh toán, lọc theo trạng thái (`?trang-thai=`), mỗi ô lọc kèm số lượng nên tải đủ danh sách một lần; dạng thẻ ở mọi độ rộng | `GET /api/bookings` |
| `/#/admin/booking/GS-1022` (mẫu `/#/admin/booking/:id`) | admin | G10 | Đổi ngày giờ (kiểm tra trùng có `excludeBookingId`, giờ gợi ý), link file ảnh, hủy (bắt buộc lý do) | `GET /api/bookings/:id`, `GET /api/resources`, `GET /api/schedule?date=`, `POST /api/schedule/check`, `PATCH /api/bookings/:id`, `PUT …/final-link`, `POST …/cancel` |
| `/#/superadmin/admin` | superadmin | G11 | Danh sách và tạo tài khoản admin | `GET /api/admins`, `POST /api/admins` |
| `/#/superadmin/cai-dat` | superadmin | G11 | Giờ mở cửa, số giờ gửi nhắc lịch trước buổi chụp | `GET /api/settings`, `PUT /api/settings` |
| `/#/khong-co-trang-nay` (mọi đường dẫn lạ) | mọi người | | Trang 404 | |

Phiên nằm trong hai cookie `HttpOnly`, code không đọc và không lưu token; access token hết hạn sau 15 phút thì `src/api/client.js` tự gọi `POST /api/auth/refresh` rồi gửi lại request; `localStorage` chỉ nhớ id người đang đăng nhập. Mọi tab, kể cả `localhost` khác cổng, chung một phiên: muốn mở hai vai trò cùng lúc thì dùng thêm cửa sổ ẩn danh. Đang có phiên thì gọi `GET /api/auth/me` một lần trước khi hiện route (đang tải; lỗi → Thử lại).

## 5. Product owner decisions

Bài trả lời của product owner trên nhóm Facebook mà nhóm dựa vào: https://www.facebook.com/share/p/1LcQBTHDFm/. Chỗ nào bài không nói tới thì các dòng dưới đây là quyết định của nhóm.

- Đăng xuất về `/`. Đăng nhập vai trò khác sau đó không bị đưa về trang của người trước.
- Form đề xuất lịch (G5) điền sẵn ngày và giờ từ yêu cầu đặt lịch mới nhất của khách; admin vẫn phải bấm "Kiểm tra trùng" hoặc gửi để server kiểm tra.
- Điều kiện "ngày từ hôm nay trở đi" chỉ kiểm tra ở server, vì "hôm nay" của mock cố định là 21/10/2026.
- Chat cập nhật trực tiếp qua WebSocket `/api/ws` (PA#6): `useLive` nghe id hội thoại vừa đổi rồi `refresh()` tải lại ngầm. Đây là lần tải lại vì có thay đổi, không phải hỏi lặp theo giờ.
- Đề xuất không giữ lịch; mọi câu chữ nói lịch chỉ được giữ khi đặt cọc 30% thành công.
- Thanh toán (G7, G9): app chuyển sang `redirectUrl` của API và cổng thử quay về `returnUrl` (`/#/thanh-toan/ket-qua?paymentId=…`), giống cổng thật; PA#4 chỉ đổi đích. Thất bại thì có nút Thanh toán lại (tạo giao dịch mới).
- Hủy booking (G10) bắt buộc nhập lý do thay cho hộp xác nhận; form hủy tách riêng, đặt cuối trang.
- Nút *Nhận ảnh* (G9) bị khóa tới khi studio gửi link file và khách đã trả đủ; lý do hiện ngay dưới nút.
- Chọn quá số ảnh của gói: checkbox vẫn bấm được, lỗi hiện ngay dưới bộ đếm, không gửi request.

## 6. Libraries

- `react-router`: định tuyến bằng `HashRouter`, để mở thẳng được mọi đường dẫn trên static server.
- Tailwind CSS v4 (`@tailwindcss/vite`): framework CSS duy nhất, đóng gói vào bản build.
- Không dùng thư viện form. Form viết bằng React state.

## 7. Not done

Kiểm tra ngày 02/12/2026 trên bản build (`npx vite preview`) với mock vừa khởi động: đi hết G1–G11 bằng link và nút của app với 5 tài khoản demo; mở thẳng 18 route ở 360 / 768 / 1280; chạy mock ở `slow`, `error`, `empty`; W3C 0 lỗi (`checks/`); `contract-check` 132/132. Mọi bước G1–G11 đều chạy. Những phần còn thiếu hoặc làm đơn giản hơn bản thật:

- **Giờ mở cửa (G11) chỉ được lưu.** Kiểm tra trùng lịch vẫn dùng 08:00–20:00. Màn Cài đặt ghi rõ điều này.
- **Không có realtime** ở PA#3; chat có từ PA#6 (mục 5). Các màn khác vẫn phải tải lại trang.
- **Ảnh:** với server Express, trang chủ dùng ảnh thật có giấy phép (nguồn: `PROTOTYPE.md` mục 7). Với mock của PA#3, ảnh mẫu vẫn là hình minh họa SVG; mock chưa có đường dẫn `.jpg` của `docs/api/11-files.md`. Ảnh preview nhân viên tải lên được mock ghi nhận theo tên file, nội dung file bị bỏ qua (rubric cho phép).
- **E-mail nhắc lịch chưa gửi thật.** Trạng thái e-mail (`Chờ gửi`, `Đã gửi`) do API trả về; e-mail thật gửi ở PA#4.
- **Thanh toán đi qua cổng thử của mock** (`/#/thanh-toan-thu/:paymentId`). Cổng sandbox thật thay vào ở PA#4.
