# Reminders — nhắc lịch của khách

Bước G7: khách xem các nhắc lịch trong tài khoản, mỗi nhắc lịch có giờ gửi, kênh gửi và trạng thái e-mail do API báo. Dạng lỗi chung và mã trạng thái: xem [README.md](README.md). Tên token trong ví dụ (`linh`, `thao`…): xem [01-auth.md](01-auth.md).

## Quy tắc chung

- **Khi nào có nhắc lịch:** khi cọc 30% thành công và booking chuyển `"Đã đặt lịch"` ([06-payments.md](06-payments.md)), server tạo **một** nhắc lịch cho booking đó. Booking `"Chờ cọc 30%"` chưa có nhắc lịch, vì chưa giữ lịch.
- **Mốc được nhắc** là mốc sớm nhất của buổi chụp: giờ makeup nếu booking có makeup, nếu không thì giờ chụp.
- **Giờ gửi** (`sendAt`) = mốc sớm nhất trừ số giờ trong cài đặt hệ thống (`reminderHoursBefore`, mặc định 24, xem [10-admin.md](10-admin.md)). Đổi cài đặt chỉ áp dụng cho nhắc lịch tạo sau đó; nhắc lịch đã có giữ nguyên `sendAt`.
- **Kênh gửi** (`channels`): luôn là `["email", "account"]`: e-mail tới địa chỉ của khách, và hiện trong tài khoản (chính danh sách này). Không có SMS (brief, mục 4 *Not building*).
- **Trạng thái e-mail** (`emailStatus`) do API báo:
  - `"Chờ gửi"`: chưa tới `sendAt`.
  - `"Đã gửi"`: đã gửi.
  - `"Đã hủy"`: booking bị hủy trước khi gửi, nhắc lịch không gửi nữa.
- Ở PA#3, mock không gửi e-mail thật: nhắc lịch có `sendAt` trước "hôm nay" của mock (`2026-10-21`) là `"Đã gửi"`, còn lại là `"Chờ gửi"`. PA#4 gửi e-mail thật và cập nhật trạng thái theo kết quả gửi.
- Khi admin đổi giờ booking ([05-bookings.md](05-bookings.md)), `milestone` và `sendAt` của nhắc lịch đi theo giờ mới.
- **Id mới** cấp tuần tự từ lúc mock khởi động: `rem-2`, `rem-3`…

## Dữ liệu khởi đầu của mock

| Id | Booking | Mốc | `sendAt` | `emailStatus` |
|---|---|---|---|---|
| `rem-1` | `GS-1023` (Linh) | Chụp với Tuấn ở Phòng A, 08:00 ngày 10/10/2026 | `2026-10-09T08:00:00+07:00` | `"Đã gửi"` |

Sau các ví dụ của [06-payments.md](06-payments.md), GS-1024 đã cọc thành công nên có thêm `rem-2`: makeup với Mai 13:00 ngày 24/10/2026, gửi lúc `2026-10-23T13:00:00+07:00`, `"Chờ gửi"`.

## Đối tượng `reminder`

| Field | Kiểu | Ghi chú |
|---|---|---|
| `id` | string | `rem-1`… |
| `bookingId` | string | `GS-1024`… |
| `milestone` | object | `{label, date, start}`: mốc được nhắc, vd. `{"label": "Makeup với Mai", "date": "2026-10-24", "start": "13:00"}` |
| `sendAt` | string | Thời điểm gửi nhắc |
| `channels` | string[] | `["email", "account"]` |
| `emailStatus` | string | `"Chờ gửi"` · `"Đã gửi"` · `"Đã hủy"` |
| `text` | string | Nội dung nhắc, hiện thẳng trong tài khoản và dùng làm nội dung e-mail |

---

## `GET /api/reminders`

Danh sách nhắc lịch của khách đang đăng nhập, `sendAt` muộn nhất trước. Trang tài khoản của khách hiện danh sách này (G7).

- **Vai trò:** customer. Mỗi khách chỉ thấy nhắc lịch của booking của mình.
- **Query, body:** không có.
- **Mock:** khi `MOCK_MODE=empty`, `reminders` là `[]`. Front-end hiện câu báo rỗng, vd. *"Chưa có nhắc lịch. Nhắc lịch xuất hiện sau khi bạn cọc 30%."*

**200 OK**: `{"reminders": [reminder, …]}`. Khách chưa có booking nào đã cọc thì `{"reminders": []}`.

**Lỗi**
- `401 UNAUTHENTICATED`: thiếu token hoặc token không hợp lệ.
- `403 FORBIDDEN`: vai trò không phải customer.

### Ví dụ: Linh xem nhắc lịch sau khi cọc GS-1024

```http
GET /api/reminders
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"reminders": [
  {"id": "rem-2", "bookingId": "GS-1024", "milestone": {"label": "Makeup với Mai", "date": "2026-10-24", "start": "13:00"}, "sendAt": "2026-10-23T13:00:00+07:00", "channels": ["email", "account"], "emailStatus": "Chờ gửi", "text": "Nhắc lịch GS-1024: thứ Bảy 24/10/2026, makeup với Mai lúc 13:00, sau đó chụp với Tuấn ở Phòng B 14:00–16:00."},
  {"id": "rem-1", "bookingId": "GS-1023", "milestone": {"label": "Chụp với Tuấn", "date": "2026-10-10", "start": "08:00"}, "sendAt": "2026-10-09T08:00:00+07:00", "channels": ["email", "account"], "emailStatus": "Đã gửi", "text": "Nhắc lịch GS-1023: thứ Bảy 10/10/2026, chụp với Tuấn ở Phòng A lúc 08:00."}
]}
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

Chưa có thay đổi.
