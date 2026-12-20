# Reminders — nhắc lịch của khách

Bước G7: khách xem các nhắc lịch trong tài khoản, mỗi nhắc lịch có giờ gửi, kênh gửi và trạng thái e-mail. E-mail nhắc lịch được gửi bằng lệnh `npm run reminders` của server (R9). Dạng lỗi chung và mã trạng thái: xem [README.md](README.md). Tên token trong ví dụ (`linh`, `customer2`, `thao`…): xem [01-auth.md](01-auth.md).

## Trạng thái seed mà các ví dụ dùng

Mỗi file contract chạy trên một seed mới (`npm run seed`). Seed có hai nhắc lịch, đều đã gửi, cùng của Linh. GS-1022 (Hồ Gia Bảo, tài khoản `customer2`) đang `"Chờ cọc 30%"` nên chưa có nhắc lịch.

| Id | Booking | Mốc | `sendAt` | `emailStatus` |
|---|---|---|---|---|
| `rem-1` | `GS-1023` (Linh) | Chụp với Tuấn ở Phòng A, 08:00 ngày 10/10/2026 | `2026-10-09T08:00:00+07:00` | `"Đã gửi"` |
| `rem-2` | `GS-1021` (Linh) | Chụp với Tuấn ở Phòng A, 08:00 ngày 03/10/2026 | `2026-10-02T08:00:00+07:00` | `"Đã gửi"` |

Nhắc lịch mới chỉ có sau một lần cọc được VNPay xác nhận, mà ví dụ trong contract không tạo được kết quả có chữ ký ([06-payments.md](06-payments.md)). Vì vậy việc tạo và gửi nhắc lịch (R4, R9) được chứng minh bằng test trong `server/test/` và bằng check trong `BACKEND.md` (mục *Rules and checks*), không bằng ví dụ ở đây.

## Quy tắc chung

- **Thứ tự kiểm tra:** `401` (token) → `403` (vai trò).
- **Khi nào có nhắc lịch (R4):** khi cọc 30% thành công và booking chuyển `"Đã đặt lịch"` ([06-payments.md](06-payments.md)), server tạo **một** nhắc lịch cho booking đó, trong cùng thao tác. Booking `"Chờ cọc 30%"` chưa có nhắc lịch, vì chưa giữ lịch. Kết quả thanh toán gửi lặp không tạo thêm nhắc lịch.
- **Mốc được nhắc** là mốc sớm nhất của buổi chụp: giờ makeup nếu booking có makeup, nếu không thì giờ chụp.
- **Giờ gửi** (`sendAt`) = mốc sớm nhất trừ số giờ trong cài đặt hệ thống lúc tạo nhắc lịch (`reminderHoursBefore`, mặc định 24, xem [10-admin.md](10-admin.md)). Đổi cài đặt chỉ áp dụng cho nhắc lịch tạo sau đó; nhắc lịch đã có giữ nguyên `sendAt`. Ví dụ GS-1024: makeup 13:00 ngày 24/10/2026, nhắc trước 24 giờ → `sendAt` = `2026-10-23T13:00:00+07:00`.
- **Kênh gửi** (`channels`): luôn là `["email", "account"]`: e-mail tới địa chỉ của khách, và hiện trong tài khoản (chính danh sách này). Không có SMS (brief, mục 4 *Not building*).
- **Trạng thái e-mail** (`emailStatus`):
  - `"Chờ gửi"`: chưa gửi (chưa tới `sendAt`, hoặc lần gửi trước bị lỗi SMTP).
  - `"Đã gửi"`: máy chủ SMTP đã nhận e-mail; `sentAt` là lúc gửi.
  - `"Đã hủy"`: booking bị hủy trước khi gửi ([05-bookings.md](05-bookings.md)), nhắc lịch không bao giờ được gửi.
- Khi admin đổi giờ booking ([05-bookings.md](05-bookings.md)), `milestone`, `sendAt` và `text` của nhắc lịch còn `"Chờ gửi"` đi theo giờ mới.
- **Id mới** cấp tuần tự sau seed: `rem-3`, `rem-4`…

## Gửi e-mail nhắc lịch (R9)

Không có endpoint. Server gửi bằng lệnh:

```sh
cd server && npm run reminders
```

- **"Bây giờ"** của lệnh là `APP_NOW` trong `server/.env` (vd. `APP_NOW=2026-10-23T14:00`, giờ Việt Nam), để khớp các ngày tháng 10/2026 của brief.
- Lệnh chọn mọi nhắc lịch `"Chờ gửi"` có `sendAt` ≤ `APP_NOW` và booking đang `"Đã đặt lịch"`, rồi gửi từng e-mail qua SMTP (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, người gửi `MAIL_FROM`, đều trong `server/.env.example`).
- **Người nhận:** e-mail của khách của booking. **Tiêu đề:** `Nhắc lịch GS-1024: 24/10/2026 13:00`. **Nội dung:** `text` của nhắc lịch, có mã booking, ngày, giờ và nơi (phòng, khu makeup).
- Gửi được → `"Đã gửi"`, ghi `sentAt`. Lỗi SMTP → giữ `"Chờ gửi"`, lần chạy sau gửi lại. Mỗi nhắc lịch được đánh dấu trong cùng một thao tác với việc chọn nó, nên **chạy lệnh lần nữa (hoặc hai lệnh chạy cùng lúc) không gửi lại** e-mail đã gửi.
- Booking `"Đã hủy"`: nhắc lịch `"Đã hủy"`, lệnh không bao giờ gửi.
- Lệnh in một dòng cho mỗi e-mail (`rem-3 GS-1024 -> <e-mail> Đã gửi`) và dòng tổng kết `Đã gửi 1, lỗi 0`, rồi thoát với mã 0.

## Đối tượng `reminder`

| Field | Kiểu | Ghi chú |
|---|---|---|
| `id` | string | `rem-1`… |
| `bookingId` | string | `GS-1024`… |
| `milestone` | object | `{label, date, start}`: mốc được nhắc, vd. `{"label": "Makeup với Mai", "date": "2026-10-24", "start": "13:00"}` |
| `sendAt` | string | Thời điểm gửi nhắc |
| `channels` | string[] | `["email", "account"]` |
| `emailStatus` | string | `"Chờ gửi"` · `"Đã gửi"` · `"Đã hủy"` |
| `sentAt` | string \| null | Lúc e-mail được gửi, `null` khi chưa gửi |
| `text` | string | Nội dung nhắc, hiện thẳng trong tài khoản và dùng làm nội dung e-mail |

---

## `GET /api/reminders`

Danh sách nhắc lịch của khách đang đăng nhập, `sendAt` muộn nhất trước (thứ tự cố định, không có tham số sắp xếp). Trang tài khoản của khách hiện danh sách này (G7).

- **Vai trò:** customer. Mỗi khách chỉ thấy nhắc lịch của booking của mình (S4).
- **Query, body:** không có. Tham số query gửi kèm bị bỏ qua.

**200 OK**: `{"reminders": [reminder, …]}`. Khách chưa có booking nào đã cọc thì `{"reminders": []}`.

**Lỗi**
- `401 UNAUTHENTICATED`: thiếu token hoặc token không hợp lệ.
- `403 FORBIDDEN`: vai trò không phải customer.

### Ví dụ: Linh xem nhắc lịch

```http
GET /api/reminders
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"reminders": [
  {"id": "rem-1", "bookingId": "GS-1023", "milestone": {"label": "Chụp với Tuấn", "date": "2026-10-10", "start": "08:00"}, "sendAt": "2026-10-09T08:00:00+07:00", "channels": ["email", "account"], "emailStatus": "Đã gửi", "sentAt": "2026-10-09T08:00:30+07:00", "text": "Nhắc lịch GS-1023: thứ Bảy 10/10/2026, chụp với Tuấn ở Phòng A lúc 08:00."},
  {"id": "rem-2", "bookingId": "GS-1021", "milestone": {"label": "Chụp với Tuấn", "date": "2026-10-03", "start": "08:00"}, "sendAt": "2026-10-02T08:00:00+07:00", "channels": ["email", "account"], "emailStatus": "Đã gửi", "sentAt": "2026-10-02T08:00:30+07:00", "text": "Nhắc lịch GS-1021: thứ Bảy 03/10/2026, chụp với Tuấn ở Phòng A lúc 08:00."}
]}
```

### Ví dụ: customer2 không thấy nhắc lịch của Linh (S4)

```http
GET /api/reminders
Authorization: Bearer {{token:customer2}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"reminders": []}
```

### Ví dụ: admin xem nhắc lịch

```http
GET /api/reminders
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Chỉ khách hàng mới xem được nhắc lịch."}}
```

### Ví dụ: không có token

```http
GET /api/reminders
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHENTICATED", "message": "Bạn cần đăng nhập."}}
```

## Changes

- 10/12/2026 — PA#4: viết lại cho seed mới và rule R4, R9 của rubric PA#4.
  - Thêm mục *Trạng thái seed mà các ví dụ dùng* (thêm `rem-2` của booking seed GS-1021). Bỏ ví dụ "Linh xem nhắc lịch sau khi cọc GS-1024", vì nó dựa vào ví dụ của file 06 và cần kết quả VNPay có chữ ký; R4 và R9 được chứng minh bằng test và `BACKEND.md`.
  - Thêm mục *Gửi e-mail nhắc lịch (R9)*: lệnh `npm run reminders`, so giờ với `APP_NOW`, gửi qua SMTP tới e-mail của khách, chạy lại không gửi lặp, booking đã hủy không được gửi. Bỏ câu "mock không gửi e-mail thật".
  - Đối tượng `reminder` thêm `sentAt`. Đổi giờ booking cập nhật cả `text`. Thêm ví dụ `customer2` (S4).
