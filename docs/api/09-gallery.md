# Gallery — ảnh preview của booking, khách chọn ảnh, nhận ảnh

Bước G9: khách xem gallery preview của booking, chọn ảnh để chỉnh (không quá số ảnh của gói), trả 70% còn lại ([06-payments.md](06-payments.md)), rồi bấm *Nhận ảnh* khi đã có link file ([05-bookings.md](05-bookings.md)). Dạng lỗi chung và mã trạng thái: xem [README.md](README.md). Tên token trong ví dụ (`linh`, `thao`…): xem [01-auth.md](01-auth.md). Đối tượng `photo` và cách nhân viên tải ảnh lên: xem [08-jobs.md](08-jobs.md).

## Quy tắc chung

- **Thứ tự kiểm tra:** `401` (token) → `403` (vai trò) → `404` (id booking) → `403` (booking không phải của người gọi) → `400` (body) → `409` (trạng thái).
- **Ai xem được gallery:** khách của booking, admin, nhân viên được giao một việc của booking (như `GET /api/bookings/:id`).
- **Số ảnh tối đa** khách được chọn là `editedPhotos` của gói (`maxSelect`): 30 với Gói Tốt nghiệp Premium.
- **Chọn ảnh:** mỗi lần gửi là **cả danh sách** ảnh được chọn, thay danh sách cũ (không cộng dồn). Khách sửa lựa chọn thoải mái khi booking còn `"Đã đặt lịch"`. Khi booking `"Hoàn thành"` hoặc `"Đã hủy"`, lựa chọn bị khóa.
- Chọn ảnh không đổi trạng thái booking và không bắt buộc trước khi trả 70%. Studio chỉnh các ảnh đã chọn (việc `edit` ở [08-jobs.md](08-jobs.md)).

## Dữ liệu khởi đầu của mock

- **GS-1023** (Linh, `"Đã đặt lịch"`, Gói Tốt nghiệp Premium): 36 ảnh preview `ph-1` … `ph-36`, tên `GS-1023-001.jpg` … `GS-1023-036.jpg`, do Tuấn tải lên lúc `2026-10-10T18:00:00+07:00`. Chưa chọn ảnh nào.
- **GS-1024**: sau các ví dụ của [08-jobs.md](08-jobs.md) có 2 ảnh `ph-37`, `ph-38`.
- Booking khác: chưa có ảnh.

## Đối tượng `galleryPhoto`

Một `photo` của [08-jobs.md](08-jobs.md) cộng thêm:

| Field | Kiểu | Ghi chú |
|---|---|---|
| `selected` | boolean | Khách đã chọn ảnh này chưa |

## Đối tượng `gallery`

| Field | Kiểu | Ghi chú |
|---|---|---|
| `bookingId` | string | `GS-1023`… |
| `bookingStatus` | string | Trạng thái booking |
| `maxSelect` | integer | Số ảnh tối đa được chọn (`package.editedPhotos`) |
| `selectedCount` | integer | Số ảnh đang được chọn |
| `selectionLocked` | boolean | `true` khi booking `"Hoàn thành"` hoặc `"Đã hủy"` |
| `photos` | galleryPhoto[] | Theo thứ tự tải lên. Chưa có ảnh thì `[]` |

---

## `GET /api/bookings/:id/gallery`

Gallery preview của một booking.

- **Vai trò:** customer (chỉ booking của mình), admin, staff (chỉ booking mình được giao).
- **Mock:** khi `MOCK_MODE=empty`, `photos` là `[]`. Front-end hiện câu báo rỗng, vd. *"Studio chưa tải ảnh preview."*

**200 OK**: `{"gallery": gallery}`

**Lỗi**
- `401 UNAUTHENTICATED`: thiếu token hoặc token không hợp lệ.
- `403 FORBIDDEN`: vai trò `superadmin`; khách xem booking của khách khác; nhân viên xem booking không được giao.
- `404 NOT_FOUND`: không có booking với id đó.

### Ví dụ: Linh mở gallery GS-1023

```http
GET /api/bookings/GS-1023/gallery
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"gallery": {"bookingId": "GS-1023", "bookingStatus": "Đã đặt lịch", "maxSelect": 30, "selectedCount": 0, "selectionLocked": false, "photos": [
  {"id": "ph-1", "url": "/api/files/previews/ph-1.svg", "name": "GS-1023-001.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  {"id": "ph-2", "url": "/api/files/previews/ph-2.svg", "name": "GS-1023-002.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  …
]}}
```

### Ví dụ: Mai xem gallery booking không được giao

```http
GET /api/bookings/GS-1023/gallery
Authorization: Bearer {{token:mai}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Bạn không có quyền xem gallery này."}}
```

### Ví dụ: Tuấn xem gallery GS-1024 vừa tải lên

```http
GET /api/bookings/GS-1024/gallery
Authorization: Bearer {{token:tuan}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"gallery": {"bookingId": "GS-1024", "bookingStatus": "Đã đặt lịch", "maxSelect": 30, "selectedCount": 0, "selectionLocked": false, "photos": [
  {"id": "ph-37", "url": "/api/files/previews/ph-37.svg", "name": "GS-1024-001.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "…", "selected": false},
  {"id": "ph-38", "url": "/api/files/previews/ph-38.svg", "name": "GS-1024-002.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "…", "selected": false}
]}}
```

### Ví dụ: booking không tồn tại

```http
GET /api/bookings/GS-9999/gallery
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy booking GS-9999."}}
```

---

## `PUT /api/bookings/:id/selection`

Khách lưu danh sách ảnh muốn chỉnh (G9). Danh sách gửi lên thay toàn bộ lựa chọn cũ.

- **Vai trò:** customer (chỉ booking của mình).

**Body** (`application/json`)

| Field | Kiểu | Bắt buộc | Giới hạn |
|---|---|---|---|
| `photoIds` | string[] | có | 1 tới `maxSelect` phần tử (30 với Gói Tốt nghiệp Premium), không trùng nhau, mỗi phần tử là id một ảnh trong gallery của booking này |

**200 OK**: `{"gallery": gallery}` sau khi lưu (các ảnh trong `photoIds` có `selected: true`).

**Lỗi**
- `400 VALIDATION`: thiếu `photoIds`, rỗng, quá `maxSelect`, trùng, hoặc có id không thuộc gallery. Thông báo ở `fields.photoIds`.
- `401 UNAUTHENTICATED`: thiếu token hoặc token không hợp lệ.
- `403 FORBIDDEN`: vai trò không phải customer, hoặc booking của khách khác.
- `404 NOT_FOUND`: không có booking với id đó.
- `409 CONFLICT`: lựa chọn đã khóa (booking `"Hoàn thành"` hoặc `"Đã hủy"`), hoặc booking chưa có ảnh preview nào.

### Ví dụ: chọn quá 30 ảnh

```http
PUT /api/bookings/GS-1023/selection
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"photoIds": ["ph-1", "ph-2", "ph-3", "ph-4", "ph-5", "ph-6", "ph-7", "ph-8", "ph-9", "ph-10", "ph-11", "ph-12", "ph-13", "ph-14", "ph-15", "ph-16", "ph-17", "ph-18", "ph-19", "ph-20", "ph-21", "ph-22", "ph-23", "ph-24", "ph-25", "ph-26", "ph-27", "ph-28", "ph-29", "ph-30", "ph-31"]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Dữ liệu chưa hợp lệ.", "fields": {"photoIds": "Gói của bạn cho chọn tối đa 30 ảnh, bạn đang chọn 31."}}}
```

### Ví dụ: ảnh không có trong gallery

```http
PUT /api/bookings/GS-1023/selection
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"photoIds": ["ph-1", "ph-37"]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Dữ liệu chưa hợp lệ.", "fields": {"photoIds": "Ảnh ph-37 không có trong gallery của booking này."}}}
```

### Ví dụ: admin chọn ảnh thay khách

```http
PUT /api/bookings/GS-1023/selection
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"photoIds": ["ph-1"]}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Chỉ khách hàng mới chọn ảnh được."}}
```

### Ví dụ: Linh chọn 30 ảnh của GS-1023

```http
PUT /api/bookings/GS-1023/selection
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"photoIds": ["ph-1", "ph-2", "ph-3", "ph-4", "ph-5", "ph-6", "ph-7", "ph-8", "ph-9", "ph-10", "ph-11", "ph-12", "ph-13", "ph-14", "ph-15", "ph-16", "ph-17", "ph-18", "ph-19", "ph-20", "ph-21", "ph-22", "ph-23", "ph-24", "ph-25", "ph-26", "ph-27", "ph-28", "ph-29", "ph-30"]}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"gallery": {"bookingId": "GS-1023", "bookingStatus": "Đã đặt lịch", "maxSelect": 30, "selectedCount": 30, "selectionLocked": false, "photos": [
  {"id": "ph-1", "url": "/api/files/previews/ph-1.svg", "name": "GS-1023-001.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": true},
  …
]}}
```

---

## Nhận ảnh (G9, tiếp)

Tới đây GS-1023 đã đủ điều kiện nhận ảnh: admin đã thêm link file ([05-bookings.md](05-bookings.md)), Linh đã trả 70% còn lại (`pay-3`, [06-payments.md](06-payments.md)). Endpoint `POST /api/bookings/:id/receive` được mô tả ở [05-bookings.md](05-bookings.md); ví dụ thành công đặt ở đây vì checker chạy file theo bảng chữ cái.

### Ví dụ: Linh bấm Nhận ảnh — GS-1023 Hoàn thành

```http
POST /api/bookings/GS-1023/receive
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"booking": {"id": "GS-1023", "status": "Hoàn thành", "customer": {"id": "u-linh", "name": "Linh"}, "conversationId": null, "proposalId": null, "service": {"id": "svc-tot-nghiep", "name": "Tốt nghiệp"}, "package": {"id": "pkg-tn-premium", "name": "Gói Tốt nghiệp Premium", "durationMinutes": 120, "editedPhotos": 30}, "shootType": "Tốt nghiệp ngoại cảnh", "quantity": 1, "date": "2026-10-10", "makeup": null, "shoot": {"start": "08:00", "end": "10:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-a", "roomName": "Phòng A"}, "extras": [], "price": 1800000, "deposit": 540000, "remaining": 1260000, "paidAmount": 1800000, "paymentStatus": "Đã thanh toán đủ", "finalLink": "https://drive.example.com/gradstudio/GS-1023", "note": null, "cancelReason": null, "createdAt": "2026-09-28T10:00:00+07:00"}}
```

### Ví dụ: đổi ảnh đã chọn sau khi nhận ảnh

```http
PUT /api/bookings/GS-1023/selection
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"photoIds": ["ph-31"]}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "Booking GS-1023 đã hoàn thành, không đổi ảnh đã chọn được nữa."}}
```

## Changes

Chưa có thay đổi.
