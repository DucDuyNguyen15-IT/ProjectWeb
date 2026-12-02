# Bookings — tạo, xem, đổi giờ, hủy, link file, nhận ảnh

Bước G6 (admin tạo booking), G7 (khách xem *Lịch chụp của tôi*), G9 (khách nhận ảnh), G10 (admin quản lý booking). Dạng lỗi chung và mã trạng thái: xem [README.md](README.md). Tên token trong ví dụ (`linh`, `thao`…): xem [01-auth.md](01-auth.md).

Booking được tạo từ một đề xuất mà khách **đã đồng ý** trong hội thoại ([03-conversations.md](03-conversations.md)). Giờ, nhân viên và phòng của booking lấy từ đề xuất đó. Thanh toán cọc 30% và phần còn lại 70% nằm ở [06-payments.md](06-payments.md). Ảnh preview và chọn ảnh nằm ở [08-jobs.md](08-jobs.md) và [09-gallery.md](09-gallery.md).

## Quy tắc chung

- **Thứ tự kiểm tra:** `401` (token) → `403` (vai trò) → `404` (id booking trên path) → `403` (booking không phải của người gọi) → `400` (body, query) → `404` (id trong body: hội thoại, đề xuất) → `409` (trạng thái, trùng lịch). Request bị lỗi không thay đổi gì và không tốn id.
- **Id mới** cấp tuần tự từ lúc mock khởi động: `GS-1024`, `GS-1025`…
- **"Hôm nay" của mock** là `2026-10-21`, như [03-conversations.md](03-conversations.md). `createdAt` của booking mới là thời điểm trong ngày đó.
- **Ai thấy booking nào:**
  - customer: chỉ booking của mình.
  - staff: chỉ booking mình được giao (là `makeup.staffId` hoặc `shoot.staffId`).
  - admin: mọi booking.
- **Giá:** `price` = giá gói × `quantity`. Extra (makeup, thuê trang phục) được ghi vào booking nhưng không cộng vào `price`, để khớp ví dụ của brief: Gói Tốt nghiệp Premium có makeup, giá 1.800.000đ. `deposit` = 30% của `price`, làm tròn tới đồng. `remaining` = `price` − `deposit`.
- **Trạng thái booking** chỉ đổi ở các chỗ sau:
  - Tạo booking → `"Chờ cọc 30%"`.
  - Cọc thành công ([06-payments.md](06-payments.md)) → `"Đã đặt lịch"`.
  - Khách bấm Nhận ảnh (`POST /api/bookings/:id/receive`) → `"Hoàn thành"`.
  - Admin hủy → `"Đã hủy"`.
- **Giữ chỗ:** chỉ booking `"Đã đặt lịch"` chiếm lịch của nhân viên và phòng ([04-schedule.md](04-schedule.md)). Tạo booking không kiểm tra trùng lịch, vì `"Chờ cọc 30%"` chưa giữ chỗ. Lịch được kiểm tra lại khi cọc ([06-payments.md](06-payments.md)) và khi đổi giờ (`PATCH`).
- **Trạng thái thanh toán** (`paymentStatus`) do server tính từ `paidAmount`: `0` → `"Chưa thanh toán"`; bằng `deposit` → `"Đã cọc 30%"`; bằng `price` → `"Đã thanh toán đủ"`.
- **Hội thoại:** khi booking có `proposalId` chuyển sang `"Hoàn thành"`, hội thoại của nó cũng chuyển sang `"Hoàn thành"`.

## Dữ liệu khởi đầu của mock

| Id | Khách | `status` | Gói | Ngày, giờ | Tiền | Ghi chú |
|---|---|---|---|---|---|---|
| `GS-1022` | `u-giabao` · `"Hồ Gia Bảo · Lớp 12A3 — đại diện lớp"` | `"Chờ cọc 30%"` | `pkg-ky-yeu-lop`, `quantity` 35 | `2026-10-31`, chụp 08:00–11:00 với Hà ở Phòng A, không makeup | 12250000 / 3675000 / 8575000, chưa trả | Hội thoại `c-giabao`. Dùng cho ví dụ đổi giờ và hủy ở G10 |
| `GS-1023` | `u-linh` · `"Linh"` | `"Đã đặt lịch"` | `pkg-tn-premium`, `quantity` 1 | `2026-10-10`, chụp 08:00–10:00 với Tuấn ở Phòng A, không makeup | 1800000 / 540000 / 1260000, đã trả 540000 | Booking cũ, tạo trước khi có chat (`conversationId` `null`). Đã chụp xong, có ảnh preview ([09-gallery.md](09-gallery.md)), còn nợ 70%. Chưa có link file |

**GS-1024 chưa tồn tại.** Ví dụ đầu tiên thành công của `POST /api/bookings` tạo nó từ đề xuất `p-2` của `c-linh`.

`GS-1022` ở `"Chờ cọc 30%"` nên không giữ chỗ, không làm đổi kết quả của [04-schedule.md](04-schedule.md).

## Đối tượng `booking`

Mọi booking có cùng các field. Field không dùng tới thì là `null`.

| Field | Kiểu | Ghi chú |
|---|---|---|
| `id` | string | `GS-1024`… |
| `status` | string | `"Chờ cọc 30%"` · `"Đã đặt lịch"` · `"Hoàn thành"` · `"Đã hủy"` |
| `customer` | object | `{id, name}` của khách |
| `conversationId` | string \| null | Hội thoại tạo ra booking, `null` với booking cũ |
| `proposalId` | string \| null | Đề xuất đã được đồng ý, `null` với booking cũ |
| `service` | object | `{id, name}`, vd. `{"id": "svc-tot-nghiep", "name": "Tốt nghiệp"}` |
| `package` | object | `{id, name, durationMinutes, editedPhotos}`. `editedPhotos` là số ảnh tối đa khách được chọn ở G9 |
| `shootType` | string | Loại buổi chụp, vd. `"Tốt nghiệp cá nhân"` |
| `quantity` | integer | Số người (gói tính theo người) hoặc số gói |
| `date` | string | Ngày chụp, `YYYY-MM-DD` |
| `makeup` | object \| null | `{start, end, staffId, staffName}`, `null` nếu không makeup |
| `shoot` | object | `{start, end, staffId, staffName, roomId, roomName}` |
| `extras` | object[] | `[{id, name}]`, có thể `[]` |
| `price` | integer | Tổng tiền, đồng |
| `deposit` | integer | Cọc 30% |
| `remaining` | integer | Phần còn lại 70% |
| `paidAmount` | integer | Số tiền đã trả thành công |
| `paymentStatus` | string | `"Chưa thanh toán"` · `"Đã cọc 30%"` · `"Đã thanh toán đủ"` |
| `finalLink` | string \| null | Link tải file ảnh cuối, admin thêm ở G10 |
| `note` | string \| null | Ghi chú của admin khi tạo |
| `cancelReason` | string \| null | Lý do hủy, chỉ có khi `"Đã hủy"` |
| `createdAt` | string | Thời điểm |

---

## `POST /api/bookings`

Admin tạo booking từ đề xuất khách đã đồng ý (G6). Trên màn hình, nút *Tạo booking* bị khóa cho tới khi đề xuất ở `"Đã đồng ý"`; nếu vẫn gửi, server trả `409`.

- **Vai trò:** admin.

**Body** (`application/json`)

| Field | Kiểu | Bắt buộc | Giới hạn |
|---|---|---|---|
| `conversationId` | string | có | Id hội thoại có thật |
| `proposalId` | string | có | Id một đề xuất trong hội thoại đó |
| `packageId` | string | có | Id một gói có thật (xem `GET /api/services`). `service` của booking là dịch vụ chứa gói này |
| `shootType` | string | có | 1–100 ký tự, sau khi bỏ khoảng trắng hai đầu |
| `extraIds` | string[] | không | Mỗi phần tử là `ex-makeup` hoặc `ex-costume`, không trùng nhau. Mặc định `[]` |
| `quantity` | integer | không | 1–200. Mặc định `1` |
| `note` | string | không | Tối đa 500 ký tự. Mặc định `null` |

**201 Created**: `{"booking": booking}` với `status = "Chờ cọc 30%"`, `paidAmount = 0`. Hội thoại giữ `"Đã chốt lịch"`.

**Lỗi**
- `400 VALIDATION`: mỗi field sai một thông báo trong `fields`, khóa đúng tên field ở bảng trên.
- `401 UNAUTHENTICATED`: thiếu token hoặc token không hợp lệ.
- `403 FORBIDDEN`: vai trò không phải admin.
- `404 NOT_FOUND`: không có hội thoại với `conversationId`, hoặc hội thoại không có đề xuất với `proposalId`.
- `409 CONFLICT`: đề xuất chưa được khách đồng ý (`"Chờ khách trả lời"` hoặc `"Đã từ chối"`); hoặc đề xuất đã có booking.

### Ví dụ: khách tạo booking

```http
POST /api/bookings
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"conversationId": "c-linh", "proposalId": "p-2", "packageId": "pkg-tn-premium", "shootType": "Tốt nghiệp cá nhân"}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Chỉ admin mới tạo được booking."}}
```

### Ví dụ: tạo booking từ đề xuất khách đã từ chối (p-1)

```http
POST /api/bookings
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"conversationId": "c-linh", "proposalId": "p-1", "packageId": "pkg-tn-premium", "shootType": "Tốt nghiệp cá nhân", "extraIds": ["ex-makeup"]}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "Khách chưa đồng ý đề xuất này, chưa tạo được booking."}}
```

### Ví dụ: body sai

```http
POST /api/bookings
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"conversationId": "c-linh", "proposalId": "p-2", "packageId": "pkg-khong-co", "shootType": "  ", "quantity": 0}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Dữ liệu chưa hợp lệ.", "fields": {"packageId": "Gói không tồn tại.", "shootType": "Nhập loại buổi chụp.", "quantity": "Số lượng phải là số nguyên từ 1 đến 200."}}}
```

### Ví dụ: Thảo tạo GS-1024 sau khi Linh đồng ý p-2

```http
POST /api/bookings
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"conversationId": "c-linh", "proposalId": "p-2", "packageId": "pkg-tn-premium", "shootType": "Tốt nghiệp cá nhân", "extraIds": ["ex-makeup"]}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"booking": {"id": "GS-1024", "status": "Chờ cọc 30%", "customer": {"id": "u-linh", "name": "Linh"}, "conversationId": "c-linh", "proposalId": "p-2", "service": {"id": "svc-tot-nghiep", "name": "Tốt nghiệp"}, "package": {"id": "pkg-tn-premium", "name": "Gói Tốt nghiệp Premium", "durationMinutes": 120, "editedPhotos": 30}, "shootType": "Tốt nghiệp cá nhân", "quantity": 1, "date": "2026-10-24", "makeup": {"start": "13:00", "end": "14:00", "staffId": "u-mai", "staffName": "Mai"}, "shoot": {"start": "14:00", "end": "16:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-b", "roomName": "Phòng B"}, "extras": [{"id": "ex-makeup", "name": "Makeup"}], "price": 1800000, "deposit": 540000, "remaining": 1260000, "paidAmount": 0, "paymentStatus": "Chưa thanh toán", "finalLink": null, "note": null, "cancelReason": null, "createdAt": "…"}}
```

### Ví dụ: tạo booking lần hai từ p-2

```http
POST /api/bookings
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"conversationId": "c-linh", "proposalId": "p-2", "packageId": "pkg-tn-premium", "shootType": "Tốt nghiệp cá nhân"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "Đề xuất này đã có booking GS-1024."}}
```

---

## `GET /api/bookings`

Danh sách booking, ngày chụp muộn nhất trước (theo `date`, rồi `id`). Khách chỉ thấy booking của mình (*Lịch chụp của tôi*, G7). Admin thấy tất cả, kèm trạng thái thanh toán (G10).

- **Vai trò:** customer, admin.

**Query**

| Field | Kiểu | Bắt buộc | Giới hạn |
|---|---|---|---|
| `status` | string | không | Một trong 4 trạng thái booking (nhớ URL-encode) |

**200 OK**: `{"bookings": [booking, …]}`

**Lỗi**
- `400 VALIDATION`: `status` không phải một trong 4 trạng thái booking, thông báo ở `fields.status`.
- `401 UNAUTHENTICATED`: thiếu token hoặc token không hợp lệ.
- `403 FORBIDDEN`: vai trò `staff`, `superadmin` (nhân viên xem việc của mình ở [08-jobs.md](08-jobs.md)).

### Ví dụ: Linh xem Lịch chụp của tôi

```http
GET /api/bookings
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"bookings": [
  {"id": "GS-1024", "status": "Chờ cọc 30%", "customer": {"id": "u-linh", "name": "Linh"}, "conversationId": "c-linh", "proposalId": "p-2", "service": {"id": "svc-tot-nghiep", "name": "Tốt nghiệp"}, "package": {"id": "pkg-tn-premium", "name": "Gói Tốt nghiệp Premium", "durationMinutes": 120, "editedPhotos": 30}, "shootType": "Tốt nghiệp cá nhân", "quantity": 1, "date": "2026-10-24", "makeup": {"start": "13:00", "end": "14:00", "staffId": "u-mai", "staffName": "Mai"}, "shoot": {"start": "14:00", "end": "16:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-b", "roomName": "Phòng B"}, "extras": [{"id": "ex-makeup", "name": "Makeup"}], "price": 1800000, "deposit": 540000, "remaining": 1260000, "paidAmount": 0, "paymentStatus": "Chưa thanh toán", "finalLink": null, "note": null, "cancelReason": null, "createdAt": "…"},
  {"id": "GS-1023", "status": "Đã đặt lịch", "customer": {"id": "u-linh", "name": "Linh"}, "conversationId": null, "proposalId": null, "service": {"id": "svc-tot-nghiep", "name": "Tốt nghiệp"}, "package": {"id": "pkg-tn-premium", "name": "Gói Tốt nghiệp Premium", "durationMinutes": 120, "editedPhotos": 30}, "shootType": "Tốt nghiệp ngoại cảnh", "quantity": 1, "date": "2026-10-10", "makeup": null, "shoot": {"start": "08:00", "end": "10:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-a", "roomName": "Phòng A"}, "extras": [], "price": 1800000, "deposit": 540000, "remaining": 1260000, "paidAmount": 540000, "paymentStatus": "Đã cọc 30%", "finalLink": null, "note": null, "cancelReason": null, "createdAt": "2026-09-28T10:00:00+07:00"}
]}
```

### Ví dụ: Thảo lọc booking "Chờ cọc 30%"

```http
GET /api/bookings?status=Ch%E1%BB%9D%20c%E1%BB%8Dc%2030%25
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"bookings": [
  {"id": "GS-1022", "status": "Chờ cọc 30%", "customer": {"id": "u-giabao", "name": "Hồ Gia Bảo · Lớp 12A3 — đại diện lớp"}, "conversationId": "c-giabao", "proposalId": null, "service": {"id": "svc-ky-yeu", "name": "Kỷ yếu lớp"}, "package": {"id": "pkg-ky-yeu-lop", "name": "Gói Kỷ yếu lớp", "durationMinutes": 180, "editedPhotos": 5}, "shootType": "Kỷ yếu lớp 12A3", "quantity": 35, "date": "2026-10-31", "makeup": null, "shoot": {"start": "08:00", "end": "11:00", "staffId": "u-ha", "staffName": "Hà", "roomId": "room-a", "roomName": "Phòng A"}, "extras": [{"id": "ex-costume", "name": "Thuê trang phục"}], "price": 12250000, "deposit": 3675000, "remaining": 8575000, "paidAmount": 0, "paymentStatus": "Chưa thanh toán", "finalLink": null, "note": null, "cancelReason": null, "createdAt": "2026-10-19T20:30:00+07:00"},
  {"id": "GS-1024", "status": "Chờ cọc 30%", "customer": {"id": "u-linh", "name": "Linh"}, "conversationId": "c-linh", "proposalId": "p-2", "service": {"id": "svc-tot-nghiep", "name": "Tốt nghiệp"}, "package": {"id": "pkg-tn-premium", "name": "Gói Tốt nghiệp Premium", "durationMinutes": 120, "editedPhotos": 30}, "shootType": "Tốt nghiệp cá nhân", "quantity": 1, "date": "2026-10-24", "makeup": {"start": "13:00", "end": "14:00", "staffId": "u-mai", "staffName": "Mai"}, "shoot": {"start": "14:00", "end": "16:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-b", "roomName": "Phòng B"}, "extras": [{"id": "ex-makeup", "name": "Makeup"}], "price": 1800000, "deposit": 540000, "remaining": 1260000, "paidAmount": 0, "paymentStatus": "Chưa thanh toán", "finalLink": null, "note": null, "cancelReason": null, "createdAt": "…"}
]}
```

### Ví dụ: lọc theo trạng thái không có

```http
GET /api/bookings?status=abc
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Dữ liệu chưa hợp lệ.", "fields": {"status": "Trạng thái phải là Chờ cọc 30%, Đã đặt lịch, Hoàn thành hoặc Đã hủy."}}}
```

### Ví dụ: không có token

```http
GET /api/bookings
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHENTICATED", "message": "Bạn cần đăng nhập."}}
```

---

## `GET /api/bookings/:id`

Một booking (G7 chi tiết booking, G9 trước khi nhận ảnh, G10 admin xem, G8 nhân viên xem booking mình được giao).

- **Vai trò:** customer (chỉ booking của mình), admin, staff (chỉ booking mình được giao).

**200 OK**: `{"booking": booking}`

**Lỗi**
- `401 UNAUTHENTICATED`: thiếu token hoặc token không hợp lệ.
- `403 FORBIDDEN`: vai trò `superadmin`; khách xem booking của khách khác; nhân viên xem booking không được giao.
- `404 NOT_FOUND`: không có booking với id đó.

### Ví dụ: Linh mở GS-1024

```http
GET /api/bookings/GS-1024
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"booking": {"id": "GS-1024", "status": "Chờ cọc 30%", "customer": {"id": "u-linh", "name": "Linh"}, "conversationId": "c-linh", "proposalId": "p-2", "service": {"id": "svc-tot-nghiep", "name": "Tốt nghiệp"}, "package": {"id": "pkg-tn-premium", "name": "Gói Tốt nghiệp Premium", "durationMinutes": 120, "editedPhotos": 30}, "shootType": "Tốt nghiệp cá nhân", "quantity": 1, "date": "2026-10-24", "makeup": {"start": "13:00", "end": "14:00", "staffId": "u-mai", "staffName": "Mai"}, "shoot": {"start": "14:00", "end": "16:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-b", "roomName": "Phòng B"}, "extras": [{"id": "ex-makeup", "name": "Makeup"}], "price": 1800000, "deposit": 540000, "remaining": 1260000, "paidAmount": 0, "paymentStatus": "Chưa thanh toán", "finalLink": null, "note": null, "cancelReason": null, "createdAt": "…"}}
```

### Ví dụ: Linh mở booking của khách khác

```http
GET /api/bookings/GS-1022
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Bạn không có quyền xem booking này."}}
```

### Ví dụ: Mai xem booking mình được giao makeup

```http
GET /api/bookings/GS-1024
Authorization: Bearer {{token:mai}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"booking": {"id": "GS-1024", "status": "Chờ cọc 30%", "customer": {"id": "u-linh", "name": "Linh"}, "conversationId": "c-linh", "proposalId": "p-2", "service": {"id": "svc-tot-nghiep", "name": "Tốt nghiệp"}, "package": {"id": "pkg-tn-premium", "name": "Gói Tốt nghiệp Premium", "durationMinutes": 120, "editedPhotos": 30}, "shootType": "Tốt nghiệp cá nhân", "quantity": 1, "date": "2026-10-24", "makeup": {"start": "13:00", "end": "14:00", "staffId": "u-mai", "staffName": "Mai"}, "shoot": {"start": "14:00", "end": "16:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-b", "roomName": "Phòng B"}, "extras": [{"id": "ex-makeup", "name": "Makeup"}], "price": 1800000, "deposit": 540000, "remaining": 1260000, "paidAmount": 0, "paymentStatus": "Chưa thanh toán", "finalLink": null, "note": null, "cancelReason": null, "createdAt": "…"}}
```

### Ví dụ: Tuấn xem booking không được giao

```http
GET /api/bookings/GS-1022
Authorization: Bearer {{token:tuan}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Bạn không có quyền xem booking này."}}
```

### Ví dụ: booking không tồn tại

```http
GET /api/bookings/GS-9999
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy booking GS-9999."}}
```

---

## `PATCH /api/bookings/:id`

Admin đổi ngày, giờ, nhân viên hoặc phòng của booking (G10). Server kiểm tra trùng lịch tại giờ mới đúng như `POST /api/schedule/check` ([04-schedule.md](04-schedule.md)), bỏ qua các khung giờ của chính booking này. Giá, gói và trạng thái không đổi.

Front-end nên gọi `POST /api/schedule/check` với `excludeBookingId` trước để hiện lý do trùng và giờ gợi ý bằng chữ. Endpoint này kiểm tra lại lần nữa khi lưu, và từ chối bằng `409` nếu trùng.

- **Vai trò:** admin.

**Body** (`application/json`): cùng các field và giới hạn với body của `POST /api/schedule/check`, trừ `excludeBookingId` (server tự dùng id trên path).

| Field | Kiểu | Bắt buộc | Giới hạn |
|---|---|---|---|
| `date` | string | có | `YYYY-MM-DD`, ngày có thật, từ hôm nay trở đi |
| `makeup` | object \| null | không | `null` hoặc không gửi = không makeup |
| `makeup.start` | string | có, nếu có `makeup` | `HH:mm`, từ 08:00 |
| `makeup.end` | string | có, nếu có `makeup` | `HH:mm`, sau `makeup.start`, không sau `shoot.start` |
| `makeup.staffId` | string | có, nếu có `makeup` | id nhân viên có `skill` `makeup` |
| `shoot` | object | có | |
| `shoot.start` | string | có | `HH:mm`, từ 08:00 |
| `shoot.end` | string | có | `HH:mm`, sau `shoot.start`, tới 20:00 |
| `shoot.staffId` | string | có | id nhân viên có `skill` `photo` |
| `shoot.roomId` | string | có | id phòng có thật |

**200 OK**: `{"booking": booking}` với `date`, `makeup`, `shoot` mới.

**Lỗi**
- `400 VALIDATION`: một thông báo cho mỗi field sai trong `fields`, khóa viết có dấu chấm (`"shoot.end"`, `"makeup.staffId"`), như [04-schedule.md](04-schedule.md).
- `401 UNAUTHENTICATED`: thiếu token hoặc token không hợp lệ.
- `403 FORBIDDEN`: vai trò không phải admin.
- `404 NOT_FOUND`: không có booking với id đó.
- `409 CONFLICT`: booking đã `"Hoàn thành"` hoặc `"Đã hủy"`; hoặc giờ mới trùng lịch (`message` nói rõ ai bận lúc nào, cùng dạng với [03-conversations.md](03-conversations.md)).

### Ví dụ: đổi giờ sai dữ liệu

```http
PATCH /api/bookings/GS-1022
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"date": "2026-10-31", "shoot": {"start": "11:00", "end": "09:00", "staffId": "u-mai", "roomId": "room-b"}}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Dữ liệu chưa hợp lệ.", "fields": {"shoot.end": "Giờ kết thúc phải sau giờ bắt đầu.", "shoot.staffId": "Mai không chụp ảnh. Chọn nhân viên chụp."}}}
```

### Ví dụ: đổi sang giờ bị trùng

```http
PATCH /api/bookings/GS-1022
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"date": "2026-10-24", "makeup": null, "shoot": {"start": "14:00", "end": "17:00", "staffId": "u-ha", "roomId": "room-a"}}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "Trùng lịch: Hà đã có lịch 14:00–16:00, Phòng A đã có lịch 14:00–16:00 ngày 24/10/2026."}}
```

### Ví dụ: khách đổi giờ

```http
PATCH /api/bookings/GS-1024
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"date": "2026-10-24", "makeup": null, "shoot": {"start": "16:00", "end": "18:00", "staffId": "u-tuan", "roomId": "room-b"}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Chỉ admin mới đổi được booking."}}
```

### Ví dụ: Thảo dời GS-1022 sang buổi chiều

```http
PATCH /api/bookings/GS-1022
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"date": "2026-10-31", "makeup": null, "shoot": {"start": "13:00", "end": "16:00", "staffId": "u-ha", "roomId": "room-a"}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"booking": {"id": "GS-1022", "status": "Chờ cọc 30%", "customer": {"id": "u-giabao", "name": "Hồ Gia Bảo · Lớp 12A3 — đại diện lớp"}, "conversationId": "c-giabao", "proposalId": null, "service": {"id": "svc-ky-yeu", "name": "Kỷ yếu lớp"}, "package": {"id": "pkg-ky-yeu-lop", "name": "Gói Kỷ yếu lớp", "durationMinutes": 180, "editedPhotos": 5}, "shootType": "Kỷ yếu lớp 12A3", "quantity": 35, "date": "2026-10-31", "makeup": null, "shoot": {"start": "13:00", "end": "16:00", "staffId": "u-ha", "staffName": "Hà", "roomId": "room-a", "roomName": "Phòng A"}, "extras": [{"id": "ex-costume", "name": "Thuê trang phục"}], "price": 12250000, "deposit": 3675000, "remaining": 8575000, "paidAmount": 0, "paymentStatus": "Chưa thanh toán", "finalLink": null, "note": null, "cancelReason": null, "createdAt": "2026-10-19T20:30:00+07:00"}}
```

---

## `POST /api/bookings/:id/cancel`

Admin hủy booking (G10). Booking chuyển `"Đã hủy"` và không còn giữ chỗ. Ở PA#3, tiền đã trả không được hoàn tự động.

- **Vai trò:** admin.

**Body** (`application/json`)

| Field | Kiểu | Bắt buộc | Giới hạn |
|---|---|---|---|
| `reason` | string | có | 1–500 ký tự, sau khi bỏ khoảng trắng hai đầu |

**200 OK**: `{"booking": booking}` với `status = "Đã hủy"`, `cancelReason = reason`.

**Lỗi**
- `400 VALIDATION`: thiếu, rỗng hoặc quá dài `reason`, thông báo ở `fields.reason`.
- `401 UNAUTHENTICATED`: thiếu token hoặc token không hợp lệ.
- `403 FORBIDDEN`: vai trò không phải admin.
- `404 NOT_FOUND`: không có booking với id đó.
- `409 CONFLICT`: booking đã `"Hoàn thành"` hoặc `"Đã hủy"`.

### Ví dụ: khách hủy booking

```http
POST /api/bookings/GS-1022/cancel
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"reason": "Đổi ý."}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Chỉ admin mới hủy được booking."}}
```

### Ví dụ: hủy không có lý do

```http
POST /api/bookings/GS-1022/cancel
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"reason": ""}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Dữ liệu chưa hợp lệ.", "fields": {"reason": "Nhập lý do hủy."}}}
```

### Ví dụ: Thảo hủy GS-1022

```http
POST /api/bookings/GS-1022/cancel
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"reason": "Lớp 12A3 dời lịch kỷ yếu sang học kỳ sau."}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"booking": {"id": "GS-1022", "status": "Đã hủy", "customer": {"id": "u-giabao", "name": "Hồ Gia Bảo · Lớp 12A3 — đại diện lớp"}, "conversationId": "c-giabao", "proposalId": null, "service": {"id": "svc-ky-yeu", "name": "Kỷ yếu lớp"}, "package": {"id": "pkg-ky-yeu-lop", "name": "Gói Kỷ yếu lớp", "durationMinutes": 180, "editedPhotos": 5}, "shootType": "Kỷ yếu lớp 12A3", "quantity": 35, "date": "2026-10-31", "makeup": null, "shoot": {"start": "13:00", "end": "16:00", "staffId": "u-ha", "staffName": "Hà", "roomId": "room-a", "roomName": "Phòng A"}, "extras": [{"id": "ex-costume", "name": "Thuê trang phục"}], "price": 12250000, "deposit": 3675000, "remaining": 8575000, "paidAmount": 0, "paymentStatus": "Chưa thanh toán", "finalLink": null, "note": null, "cancelReason": "Lớp 12A3 dời lịch kỷ yếu sang học kỳ sau.", "createdAt": "2026-10-19T20:30:00+07:00"}}
```

### Ví dụ: hủy lần hai

```http
POST /api/bookings/GS-1022/cancel
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"reason": "Hủy lại."}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "Booking GS-1022 đã hủy."}}
```

### Ví dụ: đổi giờ booking đã hủy

```http
PATCH /api/bookings/GS-1022
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"date": "2026-11-07", "makeup": null, "shoot": {"start": "08:00", "end": "11:00", "staffId": "u-ha", "roomId": "room-a"}}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "Booking GS-1022 đã hủy, không đổi được."}}
```

---

## `PUT /api/bookings/:id/final-link`

Admin thêm hoặc thay link tải file ảnh cuối (G10). Chỉ được khi booking ở `"Đã đặt lịch"` (đã cọc, buổi chụp đã được giữ chỗ). Khách chỉ bấm *Nhận ảnh* được khi đã có link và đã trả đủ.

- **Vai trò:** admin.

**Body** (`application/json`)

| Field | Kiểu | Bắt buộc | Giới hạn |
|---|---|---|---|
| `url` | string | có | Bắt đầu bằng `https://`, 12–500 ký tự |

**200 OK**: `{"booking": booking}` với `finalLink = url`.

**Lỗi**
- `400 VALIDATION`: thiếu `url`, không bắt đầu bằng `https://` hoặc quá dài, thông báo ở `fields.url`.
- `401 UNAUTHENTICATED`: thiếu token hoặc token không hợp lệ.
- `403 FORBIDDEN`: vai trò không phải admin.
- `404 NOT_FOUND`: không có booking với id đó.
- `409 CONFLICT`: booking không ở `"Đã đặt lịch"` (chưa cọc, đã hoàn thành hoặc đã hủy).

### Ví dụ: thêm link cho booking chưa cọc

```http
PUT /api/bookings/GS-1024/final-link
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"url": "https://drive.example.com/gradstudio/GS-1024"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "Booking GS-1024 chưa cọc, chưa thêm được link file."}}
```

### Ví dụ: link không hợp lệ

```http
PUT /api/bookings/GS-1023/final-link
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"url": "drive/GS-1023"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Dữ liệu chưa hợp lệ.", "fields": {"url": "Link phải bắt đầu bằng https://."}}}
```

### Ví dụ: Thảo thêm link file cho GS-1023

```http
PUT /api/bookings/GS-1023/final-link
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"url": "https://drive.example.com/gradstudio/GS-1023"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"booking": {"id": "GS-1023", "status": "Đã đặt lịch", "customer": {"id": "u-linh", "name": "Linh"}, "conversationId": null, "proposalId": null, "service": {"id": "svc-tot-nghiep", "name": "Tốt nghiệp"}, "package": {"id": "pkg-tn-premium", "name": "Gói Tốt nghiệp Premium", "durationMinutes": 120, "editedPhotos": 30}, "shootType": "Tốt nghiệp ngoại cảnh", "quantity": 1, "date": "2026-10-10", "makeup": null, "shoot": {"start": "08:00", "end": "10:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-a", "roomName": "Phòng A"}, "extras": [], "price": 1800000, "deposit": 540000, "remaining": 1260000, "paidAmount": 540000, "paymentStatus": "Đã cọc 30%", "finalLink": "https://drive.example.com/gradstudio/GS-1023", "note": null, "cancelReason": null, "createdAt": "2026-09-28T10:00:00+07:00"}}
```

---

## `POST /api/bookings/:id/receive`

Khách bấm *Nhận ảnh* (G9). Booking chuyển `"Hoàn thành"`; nếu booking được tạo từ một đề xuất, hội thoại của nó cũng chuyển `"Hoàn thành"`.

- **Vai trò:** customer (chỉ booking của mình).
- **Body:** không có.

**200 OK**: `{"booking": booking}` với `status = "Hoàn thành"`.

**Lỗi**
- `401 UNAUTHENTICATED`: thiếu token hoặc token không hợp lệ.
- `403 FORBIDDEN`: vai trò không phải customer, hoặc booking của khách khác.
- `404 NOT_FOUND`: không có booking với id đó.
- `409 CONFLICT`, kiểm tra theo thứ tự: booking không ở `"Đã đặt lịch"`; chưa có `finalLink`; chưa trả đủ (`paidAmount` < `price`).

Ví dụ nhận ảnh thành công nằm ở cuối [09-gallery.md](09-gallery.md), vì nó cần GS-1023 đã trả 70% ([06-payments.md](06-payments.md)), mà checker chạy file 06 sau file này.

### Ví dụ: admin bấm Nhận ảnh

```http
POST /api/bookings/GS-1023/receive
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Chỉ khách hàng mới nhận ảnh được."}}
```

### Ví dụ: Linh nhận ảnh GS-1023 khi còn nợ 70%

```http
POST /api/bookings/GS-1023/receive
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "Còn 1.260.000đ chưa thanh toán. Thanh toán phần còn lại trước khi nhận ảnh."}}
```

## Changes

Chưa có thay đổi.
