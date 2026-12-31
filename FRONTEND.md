# GradStudio — FRONTEND (PA#3, cập nhật cho PA#6)

## 1. Team

| Họ tên | MSSV |
|---|---|
| Nguyễn Đức Duy | 24120294 |
| Nguyễn Thành Dự | 24120288 |

## 2. How to run it

```bash
cd server && npm start            # API thật, cổng 3001; chuẩn bị PostgreSQL và .env: BACKEND.md §2
cd client                         # ở terminal khác, từ gốc repo
npm ci --ignore-scripts
npm run dev                       # http://localhost:5173
npm run build && npx vite preview # xem bản build ở http://localhost:4173, /api vẫn chuyển tới server
```

`mock/` là mock của PA#3, giữ lại để đối chiếu. Client hiện tại không chạy với mock được nữa: mock trả token trong body, không đặt cookie phiên, nên sau khi đăng nhập mọi request cần quyền đều nhận 401.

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
| `/#/dang-nhap` | khách vãng lai | G2 | Đăng nhập; đã đăng nhập thì chuyển về trang đang mở hoặc trang chủ của vai trò | `POST /api/auth/login`; `GET /api/services` khi tới từ nút Đặt gói này |
| `/#/dang-ky` | khách vãng lai | G2 | Đăng ký tài khoản khách hàng, cùng thẻ hai cột với đăng nhập, hai cột trượt đổi chỗ; server bật xác minh thì có thêm bước nhập mã 6 số gửi về e-mail; tạo xong thì đăng nhập luôn | `POST /api/auth/register/code`, `POST /api/auth/register`, `GET /api/services` như trên |
| `/#/quen-mat-khau` | khách vãng lai | G2 | Quên mật khẩu: nhận mã 6 số qua e-mail, đặt mật khẩu mới rồi đăng nhập luôn | `POST /api/auth/password/code`, `POST /api/auth/password/reset` |
| `/#/ho-so` | mọi vai trò đã đăng nhập | G2 | Hồ sơ (bấm tên trên header): thông tin liên hệ, số điện thoại của khách, đổi mật khẩu | `GET /api/auth/profile`, `PATCH /api/auth/profile`, `POST /api/auth/password` |
| `/#/tai-khoan` | customer | G2 | Trang chủ của khách: việc cần làm, việc đang chờ studio; nhắc thêm số điện thoại khi chưa có | user từ `GET /api/auth/me`, `GET /api/bookings`, `/api/conversations(/:id)`, `GET`/`PATCH /api/auth/profile` |
| `/#/tu-van` | customer | G3, G6 | Chat với studio, xem giờ studio còn trống và gửi yêu cầu đặt lịch (`?goi=<id gói>` chọn sẵn gói đó), đồng ý / từ chối đề xuất | `GET /api/conversations(/:id)`, `POST …/messages`, `POST …/requests`, `POST …/proposals/:proposalId/answer`, `GET /api/services`, `/api/extras`, `/api/availability`, `/api/bookings`; WebSocket `/api/ws` |
| `/#/admin/hoi-thoai` | admin | G4 | Danh sách hội thoại, lọc theo trạng thái (`?trang-thai=`), mỗi ô lọc kèm số lượng nên tải đủ danh sách một lần | `GET /api/conversations`; WebSocket `/api/ws` |
| `/#/admin/hoi-thoai/c-linh` (mẫu `/#/admin/hoi-thoai/:id`) | admin | G4, G5, G6 | Trả lời khách; xác nhận giờ khách chọn bằng một nút, hoặc kiểm tra trùng + đề xuất giờ khác; tạo booking sau khi khách đồng ý | `GET /api/conversations/:id`, `POST …/messages`, `GET …/pending-request`, `POST …/requests/:messageId/confirm`, `GET /api/resources`, `GET /api/schedule?date=`, `POST /api/schedule/check`, `POST …/proposals`, `GET /api/services`, `/api/extras`, `POST /api/bookings`; WebSocket `/api/ws` |
| `/#/admin/lich` | admin | G10 | Lịch 7 ngày của nhân viên và phòng, chuyển tuần (`?tu=YYYY-MM-DD`), bấm booking để mở | `GET /api/schedule/week` |
| `/#/admin/goi` | admin | G10 | Sửa tên, giá, thời lượng, số ảnh, nội dung và mô tả gói; không thêm hay xóa gói | `GET /api/services`, `PATCH /api/packages/:id` |
| `/#/lich-chup` | customer | G7 | Lịch chụp của tôi: các booking, trạng thái, giá và đã trả | `GET /api/bookings` |
| `/#/lich-chup/GS-1023` (mẫu `/#/lich-chup/:id`) | customer | G7, G9 | Chi tiết booking: ngày giờ, giá / cọc 30% / còn lại 70%; nút thanh toán cọc hoặc phần còn lại; link chọn ảnh khi Đã đặt lịch; đang có giao dịch mở thì hỏi trước khi mở lại trang VNPay | `GET /api/bookings/:id`, `GET /api/bookings/:id/gallery`, `/api/extras`, `POST /api/bookings/:id/payments` |
| `/#/thanh-toan/ket-qua?vnp_…` (VNPay trả về) hoặc `?paymentId=pay-1` (mở lại) | customer | after G7 | Kết quả thanh toán do server xác nhận sau khi kiểm tra chữ ký; thất bại thì có nút Thanh toán lại. Thiếu / sai `paymentId` → câu hướng dẫn | `POST /api/payments/vnpay-return`, `GET /api/payments/:id`, `POST /api/bookings/:id/payments` |
| `/#/tai-khoan` (mục Nhắc lịch) | customer | G7 | Nhắc lịch: ngày, nội dung, trạng thái và giờ gửi e-mail | `GET /api/reminders` |
| `/#/nhan-vien/viec` | staff | G8 | Việc của tôi: khi nào, ở đâu, làm gì; đổi trạng thái việc | `GET /api/jobs`, `PATCH /api/jobs/:id` |
| `/#/nhan-vien/booking/GS-1023` (mẫu `/#/nhan-vien/booking/:id`) | staff | G8 | Ảnh preview của booking được giao, ảnh nào khách đã chọn; tải ảnh (chặn sai loại, > 5 MB, > 20 file trước khi gửi) | `GET /api/bookings/:id`, `GET /api/bookings/:id/gallery`, `POST /api/bookings/:id/previews` |
| `/#/lich-chup/GS-1023/anh` (mẫu `/#/lich-chup/:id/anh`) | customer | G9 | Chọn ảnh (tối đa `maxSelect`, đếm "Đã chọn x/30"), trả 70%, Nhận ảnh (khóa kèm lý do tới khi có link file và trả đủ) | `GET /api/bookings/:id`, `GET /api/bookings/:id/gallery`, `PUT /api/bookings/:id/selection`, `POST /api/bookings/:id/payments`, `POST /api/bookings/:id/receive` |
| `/#/admin/booking` | admin | G10 | Mọi booking kèm trạng thái thanh toán, lọc theo trạng thái (`?trang-thai=`), mỗi ô lọc kèm số lượng nên tải đủ danh sách một lần; dạng thẻ ở mọi độ rộng | `GET /api/bookings` |
| `/#/admin/booking/GS-1022` (mẫu `/#/admin/booking/:id`) | admin | G10 | Đổi ngày giờ (kiểm tra trùng có `excludeBookingId`, giờ gợi ý), link file ảnh, hủy (bắt buộc lý do; đã thu tiền thì nhắc về khoản tiền) | `GET /api/bookings/:id`, `GET /api/resources`, `/api/extras`, `GET /api/schedule?date=`, `POST /api/schedule/check`, `PATCH /api/bookings/:id`, `PUT …/final-link`, `POST …/cancel` |
| `/#/superadmin/admin` | superadmin | G11 | Danh sách và tạo tài khoản admin | `GET /api/admins`, `POST /api/admins` |
| `/#/superadmin/cai-dat` | superadmin | G11 | Giờ mở cửa, số giờ gửi nhắc lịch trước buổi chụp | `GET /api/settings`, `PUT /api/settings` |
| `/#/khong-co-trang-nay` (mọi đường dẫn lạ) | mọi người | | Trang 404 | |

Ảnh preview tải bằng `GET /api/files/previews/:id`, ảnh mẫu bằng `GET /api/files/samples/<id>.jpg`. Nút Đăng xuất trên header gọi `POST /api/auth/logout`.

Phiên nằm trong hai cookie `HttpOnly`, code không đọc và không lưu token; access token hết hạn sau 15 phút thì `src/api/client.js` tự gọi `POST /api/auth/refresh` rồi gửi lại request; `localStorage` chỉ nhớ id người đang đăng nhập. Mọi tab, kể cả `localhost` khác cổng, chung một phiên: muốn mở hai vai trò cùng lúc thì dùng thêm cửa sổ ẩn danh. Đang có phiên thì gọi `GET /api/auth/me` một lần trước khi hiện route (đang tải; lỗi → Thử lại).

## 5. Product owner decisions

Bài trả lời của product owner trên nhóm Facebook mà nhóm dựa vào: https://www.facebook.com/share/p/1LcQBTHDFm/. Chỗ nào bài không nói tới thì các dòng dưới đây là quyết định của nhóm.

- Đăng xuất về `/`. Đăng nhập vai trò khác sau đó không bị đưa về trang của người trước.
- Admin xác nhận giờ khách chọn bằng một nút (PA#6); server xếp thợ, phòng và kiểm tra trùng. Muốn đề xuất giờ khác thì form (G5) điền sẵn từ yêu cầu mới nhất; admin vẫn phải bấm "Kiểm tra trùng" hoặc gửi để server kiểm tra.
- Điều kiện "ngày từ hôm nay trở đi" chỉ kiểm tra ở server, vì "hôm nay" của câu chuyện là `APP_NOW` của server (mẫu: 23/10/2026), không phải ngày trên máy. Giờ mở cửa cũng vậy (PA#6): form chỉ kiểm tra dạng `HH:mm`, server so với giờ superadmin đã lưu và lỗi hiện đúng ô; chân trang và thanh lịch bận lấy giờ từ `GET /api/opening-hours`.
- Chat, trang tài khoản, danh sách và chi tiết booking (khách, admin) cập nhật trực tiếp qua WebSocket `/api/ws` (PA#6): `useLive` nghe id hội thoại vừa đổi (booking đổi cũng báo bằng hội thoại của khách) rồi `refresh()` tải lại ngầm. Đây là lần tải lại vì có thay đổi, không phải hỏi lặp theo giờ.
- Đề xuất không giữ lịch; mọi câu chữ nói lịch chỉ được giữ khi đặt cọc 30% thành công.
- Thanh toán (G7, G9): app chuyển sang `redirectUrl` của API là trang VNPay sandbox. VNPay trả về `/thanh-toan/ket-qua?vnp_…`, trang tĩnh chuyển sang `/#/thanh-toan/ket-qua`, app gửi tham số cho server kiểm tra. Thất bại thì có nút Thanh toán lại.
- Mỗi lúc một người trả (PA#6): web gửi `exclusive: true`, nên khách khác phải chờ tối đa 15 phút, và bấm lại cho cùng booking thì được hỏi trước khi mở lại đúng giao dịch đang chờ.
- Hủy booking (G10) bắt buộc nhập lý do thay cho hộp xác nhận; form hủy tách riêng, đặt cuối trang.
- Nút *Nhận ảnh* (G9) bị khóa tới khi studio gửi link file và khách đã trả đủ; lý do hiện ngay dưới nút.
- Chọn quá số ảnh của gói: checkbox vẫn bấm được, lỗi hiện ngay dưới bộ đếm, không gửi request.

## 6. Libraries

- `react-router`: định tuyến bằng `HashRouter`, để mở thẳng được mọi đường dẫn trên static server.
- Tailwind CSS v4 (`@tailwindcss/vite`): framework CSS duy nhất, đóng gói vào bản build.
- Không dùng thư viện form. Form viết bằng React state.

## 7. Not done

Kết quả của PA#3, ngày 02/12/2026, trên bản build với mock vừa khởi động (giao diện đã đổi nhiều từ đó, số này không áp dụng cho bản hiện tại): đi hết G1–G11 bằng link và nút của app với 5 tài khoản demo; mở thẳng 18 route ở 360 / 768 / 1280; chạy mock ở `slow`, `error`, `empty`; W3C 0 lỗi (`checks/`); `contract-check` 132/132. Mọi bước G1–G11 đều chạy.

Những phần còn thiếu hoặc làm đơn giản hơn bản thật (rà lại với code ngày 29/12/2026):

- **Realtime chỉ có ở chat, trang tài khoản và các màn booking** (mục 5). Các màn khác (chọn ảnh, việc của nhân viên, lịch studio) vẫn phải tải lại trang.
- **Ảnh:** trang chủ dùng ảnh thật có giấy phép (nguồn: `PROTOTYPE.md` mục 7). Ảnh preview có sẵn trong seed là hình vẽ; ảnh nhân viên tải lên là file thật.
- **E-mail nhắc lịch không tự gửi.** Có người chạy `npm run reminders` ở server thì e-mail mới đi (`BACKEND.md` §8).
- **Thanh toán chỉ qua VNPay sandbox.** Khách đóng tab trước khi quay về web thì giao dịch vẫn là *Chờ thanh toán* (`BACKEND.md` §10).
- **Client chưa có test tự động.** CI chỉ kiểm tra format, lint và build.
