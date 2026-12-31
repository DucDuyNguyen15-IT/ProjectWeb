# GradStudio API — contract (PA#3, PA#4)

Contract này là **nguồn sự thật** giữa front-end (`client/`) và server. Ở PA#3, `mock/server.mjs` trả lời đúng như các file ở đây. Ở PA#4, server Express trong `server/` thay chỗ mock trên cùng cổng **3001**, front-end giữ nguyên.

Mỗi resource có một file, đánh số theo thứ tự luồng G1–G11. **PA#4: mỗi file chạy được một mình trên một seed mới** (`cd server && npm run seed`, rồi `npm start`): người chấm seed lại trước mỗi file. File nào cần một trạng thái mà seed không có thì tự tạo trạng thái đó bằng request API ở đầu file (ví dụ *chuẩn bị*), và ghi rõ dưới `## Changes` của file đó.

## Base path

Mọi endpoint bắt đầu bằng `/api`. Front-end chỉ gọi đường dẫn tương đối (`/api/bookings`). Vite chuyển `/api` tới `http://localhost:3001`.

## Ai đang gọi

- `POST /api/auth/login` và `POST /api/auth/register` trả về `token` và `user` (`id`, `name`, `role`). Request gửi từ một trang web (có `Origin`) không nhận `token`.
- Trang web giữ phiên bằng **cookie `HttpOnly`** mà server đặt lúc đăng nhập; trình duyệt tự gửi kèm mỗi request, front-end không đọc và không lưu token. Access token sống 15 phút; nhận `401` thì front-end gọi `POST /api/auth/refresh` rồi gửi lại request (PA#6, xem *Cookie phiên* ở [01-auth.md](01-auth.md)).
- Công cụ gọi API (test, curl, ví dụ trong các file này) gửi header:

  ```text
  Authorization: Bearer <token>
  ```

- Vai trò (`role`): `customer`, `admin`, `staff`, `superadmin`.
- PA#4: token là **JWT** ký HS256 bằng `JWT_SECRET`, hết hạn sau 8 giờ (`exp`). Vai trò đọc từ token, không bao giờ từ body. Token sai chữ ký, `alg: none`, hết hạn hay bị sửa payload → `401`. (Ở mock PA#3, token có dạng `token-<user id>`.) Front-end không cần biết token có dạng gì.
- Đăng xuất: front-end gọi `POST /api/auth/logout` để server xóa cookie, rồi xóa user khỏi context.
- Tài khoản demo: bảng *Demo accounts* trong `FRONTEND.md` và `BACKEND.md` (thêm `customer2`, `staff3`). Trong ví dụ, token được viết `{{token:linh}}`, `{{token:customer2}}`, `{{token:thao}}`, `{{token:mai}}`, `{{token:tuan}}`, `{{token:staff3}}`, `{{token:superadmin}}`.

Endpoint ghi vai trò `public` thì không cần token. "Thiếu token" là không có cả header lẫn cookie dùng được. Endpoint khác mà thiếu token, hoặc token không hợp lệ, trả `401`. Đúng token nhưng sai vai trò, hoặc tài nguyên không thuộc về người gọi (vd. Linh xem booking của khách khác), trả `403`.

## Dạng lỗi chung

Mọi lỗi của mọi endpoint có cùng một dạng:

```json
{
  "error": {
    "code": "VALIDATION",
    "message": "Dữ liệu chưa hợp lệ.",
    "fields": { "email": "Nhập e-mail.", "password": "Nhập mật khẩu." }
  }
}
```

- `code`: chuỗi cố định, front-end dùng để rẽ nhánh (xem bảng dưới).
- `message`: câu tiếng Việt để hiện cho người dùng.
- `fields`: **chỉ có ở `400 VALIDATION`**. Mỗi khóa là tên field trong body, giá trị là thông báo cho field đó. Front-end hiện thông báo ngay cạnh field cùng tên.

## Mã trạng thái

| Mã | `code` | Khi nào |
|---|---|---|
| `200 OK` | — | Đọc hoặc cập nhật thành công |
| `201 Created` | — | Tạo mới thành công (tin nhắn, booking, thanh toán, tài khoản…) |
| `400 Bad Request` | `VALIDATION` | Body hoặc query sai: thiếu field bắt buộc, sai kiểu, vượt giới hạn, file sai loại hoặc quá lớn, body không phải JSON hợp lệ (`fields.body`). Có `fields` |
| `401 Unauthorized` | `UNAUTHENTICATED` | Thiếu token, token không hợp lệ, hoặc sai e-mail/mật khẩu khi đăng nhập |
| `403 Forbidden` | `FORBIDDEN` | Vai trò không được gọi endpoint này, hoặc tài nguyên không phải của người gọi |
| `404 Not Found` | `NOT_FOUND` | Không có tài nguyên với id đó, hoặc đường dẫn không tồn tại |
| `409 Conflict` | `CONFLICT` | Đúng dữ liệu nhưng sai trạng thái của luồng: trùng lịch, tạo booking khi khách chưa đồng ý, nhận ảnh khi chưa có link… |
| `429 Too Many Requests` | `TOO_MANY_REQUESTS` | Sai mật khẩu hoặc xin mã qua e-mail quá nhiều lần; `message` nói bao lâu nữa thử lại được |
| `500 Internal Server Error` | `SERVER_ERROR` | Lỗi server không lường trước. Không bao giờ kèm stack trace. Mock trả mã này cho mọi request trừ đăng nhập khi `MOCK_MODE=error` |

Field không có trong bảng body của một endpoint bị bỏ qua, không bao giờ được lưu.

## Quy ước dữ liệu

- **Id:** chuỗi đọc được: `u-linh`, `c-linh`, `GS-1024`, `pkg-tn-premium`, `pay-1`.
- **Ngày:** `"2026-10-24"` (YYYY-MM-DD). **Giờ:** `"09:00"` (HH:mm, 24 giờ, giờ Việt Nam). **Thời điểm:** ISO 8601 có múi giờ, `"2026-10-23T13:00:00+07:00"`.
- **Tiền:** số nguyên, đơn vị đồng: `1800000`. Front-end tự định dạng thành `1.800.000đ`.
- **Trạng thái:** đúng chữ tiếng Việt, để front-end hiện thẳng:
  - Hội thoại: `"Chưa trả lời"`, `"Đang tư vấn"`, `"Đã chốt lịch"`, `"Hoàn thành"`
  - Booking: `"Chờ cọc 30%"`, `"Đã đặt lịch"`, `"Hoàn thành"`, `"Đã hủy"`
  - Thanh toán: `"Chờ thanh toán"`, `"Thành công"`, `"Thất bại"`
- **Danh sách:** trả về trong một object, có khóa đặt theo tên số nhiều: `{"bookings": [...]}`, không trả mảng trần. Khi `MOCK_MODE=empty`, mọi list (kể cả list nằm trong object) là `[]`, còn một object đơn lẻ vẫn được trả về.
- **Ảnh:** URL tương đối do server phục vụ (`/api/files/…`, xem [11-files.md](11-files.md)), không dùng ảnh người thật. Ảnh mẫu là public; ảnh preview cần token.
- **"Hôm nay"** (PA#4) là ngày của biến `APP_NOW` trong `server/.env.example` (`2026-10-23T14:00`, giờ Việt Nam), vì các ngày của brief (10/2026) đã qua khi chấm. Dùng cho mọi kiểm tra "từ hôm nay trở đi" và cho lệnh gửi nhắc lịch. Thời điểm ghi trong bản ghi mới (`sentAt`, `createdAt`…) là giờ thật.

## Thanh toán (G7, G9) — VNPay sandbox

1. Front-end gọi `POST /api/bookings/:id/payments` với `type`. API trả `payment` và `redirectUrl`: trang thanh toán của VNPay sandbox, đã ký.
2. Front-end chuyển trình duyệt tới `redirectUrl`. Khách trả bằng thẻ thử của VNPay (xem `BACKEND.md`), hoặc hủy.
3. VNPay chuyển trình duyệt về `VNP_RETURN_URL` kèm các tham số `vnp_*` có chữ ký. Trang kết quả gửi các tham số đó tới `POST /api/payments/vnpay-return`; server kiểm tra chữ ký và số tiền rồi mới áp dụng. Chi tiết: [06-payments.md](06-payments.md).

(PA#3: bước 2–3 là trang thanh toán thử trong app và `POST /api/payments/:id/simulate`, đã bỏ ở PA#4.)

## Bảng endpoint

Các file 05–10 do người phụ trách (xem `docs/PHAN-CONG.md`) viết chi tiết. Trước khi front-end gọi một endpoint, bảng này còn được chỉnh. Sau khi front-end đã gọi, mọi thay đổi phải có một dòng trong `## Changes`.

| Method | Path | Vai trò | Bước | File |
|---|---|---|---|---|
| `POST` | `/api/auth/login` | public | G2 | [01-auth.md](01-auth.md) |
| `POST` | `/api/auth/register/code` | public | G2 | [01-auth.md](01-auth.md) |
| `POST` | `/api/auth/register` | public | G2 | [01-auth.md](01-auth.md) |
| `POST` | `/api/auth/refresh` | public | G2 | [01-auth.md](01-auth.md) |
| `POST` | `/api/auth/logout` | public | G2 | [01-auth.md](01-auth.md) |
| `GET` | `/api/auth/me` | customer, admin, staff, superadmin | G2 | [01-auth.md](01-auth.md) |
| `GET` | `/api/auth/profile` | customer, admin, staff, superadmin | G2 | [01-auth.md](01-auth.md) |
| `PATCH` | `/api/auth/profile` | customer | G2 | [01-auth.md](01-auth.md) |
| `POST` | `/api/auth/password` | customer, admin, staff, superadmin | G2 | [01-auth.md](01-auth.md) |
| `POST` | `/api/auth/password/code` | public | G2 | [01-auth.md](01-auth.md) |
| `POST` | `/api/auth/password/reset` | public | G2 | [01-auth.md](01-auth.md) |
| `GET` | `/api/services` | public | G1 | [02-catalog.md](02-catalog.md) |
| `GET` | `/api/extras` | public | G1, G3 | [02-catalog.md](02-catalog.md) |
| `PATCH` | `/api/packages/:id` | admin | G10 | [02-catalog.md](02-catalog.md) |
| `GET` | `/api/samples` | public | G1 | [02-catalog.md](02-catalog.md) |
| `GET` | `/api/reviews` | public | G1 | [02-catalog.md](02-catalog.md) |
| `GET` | `/api/conversations` | customer, admin | G3, G4 | [03-conversations.md](03-conversations.md) |
| `GET` | `/api/conversations/:id` | customer, admin | G3–G6 | [03-conversations.md](03-conversations.md) |
| `POST` | `/api/conversations/:id/messages` | customer, admin | G3, G4 | [03-conversations.md](03-conversations.md) |
| `POST` | `/api/conversations/:id/requests` | customer | G3 | [03-conversations.md](03-conversations.md) |
| `GET` | `/api/conversations/:id/pending-request` | admin | G5 | [03-conversations.md](03-conversations.md) |
| `POST` | `/api/conversations/:id/requests/:messageId/confirm` | admin | G5, G6 | [03-conversations.md](03-conversations.md) |
| `POST` | `/api/conversations/:id/proposals` | admin | G5 | [03-conversations.md](03-conversations.md) |
| `POST` | `/api/conversations/:id/proposals/:proposalId/answer` | customer | G6 | [03-conversations.md](03-conversations.md) |
| `GET` | `/api/resources` | admin | G5, G10 | [04-schedule.md](04-schedule.md) |
| `GET` | `/api/schedule` | admin | G5 | [04-schedule.md](04-schedule.md) |
| `GET` | `/api/schedule/week` | admin | G10 | [04-schedule.md](04-schedule.md) |
| `GET` | `/api/opening-hours` | public | G1, G5, G10 | [04-schedule.md](04-schedule.md) |
| `GET` | `/api/availability` | customer | G3 | [04-schedule.md](04-schedule.md) |
| `POST` | `/api/schedule/check` | admin | G5, G10 | [04-schedule.md](04-schedule.md) |
| `POST` | `/api/bookings` | admin | G6 | [05-bookings.md](05-bookings.md) |
| `GET` | `/api/bookings` | customer, admin | G7, G10 | [05-bookings.md](05-bookings.md) |
| `GET` | `/api/bookings/:id` | customer, admin, staff | G7, G9, G10 | [05-bookings.md](05-bookings.md) |
| `PATCH` | `/api/bookings/:id` | admin | G10 | [05-bookings.md](05-bookings.md) |
| `POST` | `/api/bookings/:id/cancel` | admin | G10 | [05-bookings.md](05-bookings.md) |
| `PUT` | `/api/bookings/:id/final-link` | admin | G10 | [05-bookings.md](05-bookings.md) |
| `POST` | `/api/bookings/:id/receive` | customer | G9 | [05-bookings.md](05-bookings.md) |
| `POST` | `/api/bookings/:id/payments` | customer | G7, G9 | [06-payments.md](06-payments.md) |
| `GET` | `/api/payments/:id` | customer | G7, G9 | [06-payments.md](06-payments.md) |
| `POST` | `/api/payments/vnpay-return` | customer | G7, G9 | [06-payments.md](06-payments.md) |
| `GET` | `/api/reminders` | customer | G7 | [07-reminders.md](07-reminders.md) |
| `GET` | `/api/jobs` | staff | G8 | [08-jobs.md](08-jobs.md) |
| `PATCH` | `/api/jobs/:id` | staff | G8 | [08-jobs.md](08-jobs.md) |
| `POST` | `/api/bookings/:id/previews` | staff | G8 | [08-jobs.md](08-jobs.md) |
| `GET` | `/api/bookings/:id/gallery` | customer, admin, staff | G8, G9 | [09-gallery.md](09-gallery.md) |
| `PUT` | `/api/bookings/:id/selection` | customer | G9 | [09-gallery.md](09-gallery.md) |
| `GET` | `/api/admins` | superadmin | G11 | [10-admin.md](10-admin.md) |
| `POST` | `/api/admins` | superadmin | G11 | [10-admin.md](10-admin.md) |
| `GET` | `/api/settings` | superadmin | G11 | [10-admin.md](10-admin.md) |
| `PUT` | `/api/settings` | superadmin | G11 | [10-admin.md](10-admin.md) |
| `GET` | `/api/files/samples/:file` | public | G1 | [11-files.md](11-files.md) |
| `GET` | `/api/files/previews/:file` | customer, admin, staff | G8, G9 | [11-files.md](11-files.md) |

Đường dẫn không có trong bảng → `404 NOT_FOUND`.

Mọi endpoint trong bảng phải có ít nhất một ví dụ trong file của nó. `contract-check` báo FAIL nếu một dòng trong bảng không có ví dụ nào gọi tới, hoặc nếu một ví dụ gọi tới endpoint không có trong bảng.

## Dữ liệu khởi đầu (mock PA#3, seed PA#4)

Khi vừa khởi động (mock) hoặc vừa `npm run seed` (server), dữ liệu là đầu câu chuyện. Seed PA#4 thêm GS-1021 (Linh, đã trả đủ) và dùng `customer2` = Hồ Gia Bảo (GS-1022), `staff3` = Hà (xem `## Trạng thái seed` của từng file):

- Hội thoại `c-linh` (`"Đang tư vấn"`): Linh hỏi *"Gói tốt nghiệp có makeup còn lịch 24/10 lúc 09:00 không?"*, studio trả lời sẽ kiểm tra. Có thêm vài hội thoại của khách khác ở các trạng thái còn lại.
- Mai (makeup) bận 08:00–12:00 ngày 24/10/2026, nên kiểm tra 09:00 thì trùng. 13:00–14:00 makeup với Mai và 14:00–16:00 chụp với Tuấn ở Phòng B thì trống.
- **GS-1024 chưa tồn tại**. Admin tạo nó ở G6, trạng thái `"Chờ cọc 30%"`.
- Booking cũ **GS-1023** của Linh (`"Đã đặt lịch"`, đã chụp xong, đã có ảnh preview để chọn, còn nợ 70%). Dùng để mở thẳng gallery G9 và màn G10 khi mock vừa khởi động.
- Nhắc lịch của Linh, việc được giao của Mai và Tuấn, một tài khoản admin (Thảo), cài đặt hệ thống (giờ mở cửa, nhắc trước 24 giờ).

## Changes

- 26/11/2026 — Tạo file: base path, xác thực, dạng lỗi, mã trạng thái, quy ước, luồng thanh toán thử, bảng endpoint. Chưa có front-end nào gọi tới.
- 02/12/2026 — Thêm 2 dòng `GET /api/files/samples/:file` và `GET /api/files/previews/:file` vào bảng endpoint, kèm file [11-files.md](11-files.md). Mock và front-end đã dùng hai đường dẫn này từ trước nhưng bảng chưa có, nên log request của mock có dòng không nằm trong bảng. Không đổi hành vi.
- 10/12/2026 — Bảng endpoint: thay `POST /api/payments/:id/simulate` bằng `POST /api/payments/vnpay-return` (PA#4, thanh toán qua VNPay sandbox, xem `## Changes` của [06-payments.md](06-payments.md)). Mục *Thanh toán thử* ở trên chưa sửa: chờ người phụ trách README.
- 10/12/2026 — Bảng endpoint: `GET /api/files/previews/:file` đổi vai trò từ `public` sang customer, admin, staff (PA#4, S4: ảnh preview cần token; xem `## Changes` của [11-files.md](11-files.md)). Câu *Ảnh* ở mục Quy ước dữ liệu chưa sửa: chờ người phụ trách README.
- 19/12/2026 — PA#4 (Duy): cập nhật README cho server Express. Token là JWT (HS256, `exp` 8 giờ, vai trò trong token); thêm `customer2`, `staff3` vào danh sách token; "hôm nay" lấy từ `APP_NOW`; mục *Thanh toán thử* viết lại theo VNPay sandbox (bỏ `simulate`); `400` cho body không phải JSON; field lạ bị bỏ qua; đường dẫn lạ `404`; mỗi file chạy một mình trên seed mới. Không đổi endpoint nào.
- 28/12/2026 — PA#6 (Duy): thêm `POST /api/auth/register` vào bảng endpoint (xem `## Changes` của [01-auth.md](01-auth.md)).
- 28/12/2026 — PA#6 (Dự): thêm `POST /api/auth/register/code` vào bảng endpoint (xem `## Changes` của [01-auth.md](01-auth.md)).
- 28/12/2026 — PA#6 (Dự): thêm `GET /api/availability` vào bảng endpoint (xem `## Changes` của [04-schedule.md](04-schedule.md)).
- 28/12/2026 — PA#6 (Dự): thêm mã `429 TOO_MANY_REQUESTS` và 7 dòng vào bảng endpoint: hồ sơ, đổi và quên mật khẩu, sửa gói, lịch tuần (xem `## Changes` của 01, 02, 04, 05).
- 28/12/2026 — PA#6 (Dự): thêm hai dòng xác nhận yêu cầu đặt lịch vào bảng endpoint (xem `## Changes` của [03-conversations.md](03-conversations.md)).
- 28/12/2026 — PA#6 (Duy): `429 TOO_MANY_REQUESTS` dùng cả khi xin mã qua e-mail quá nhiều lần (01).
- 28/12/2026 — PA#6 (Dự): trang web dùng cookie phiên `HttpOnly`; thêm `POST /api/auth/logout` vào bảng endpoint (xem `## Changes` của [01-auth.md](01-auth.md)).
- 28/12/2026 — PA#6 (Dự): thêm `POST /api/auth/refresh` vào bảng endpoint; `token` 8 giờ trong body chỉ còn cho công cụ gọi API (01).
- 31/12/2026 — PA#6 (Duy): thêm `GET /api/opening-hours` vào bảng endpoint (xem `## Changes` của [04-schedule.md](04-schedule.md)).
