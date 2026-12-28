# Gallery — ảnh preview của booking, khách chọn ảnh

Bước G9: khách xem gallery preview của booking, chọn ảnh để chỉnh (không quá số ảnh của gói), trả 70% còn lại ([06-payments.md](06-payments.md)), rồi bấm *Nhận ảnh* khi đã có link file ([05-bookings.md](05-bookings.md)). Dạng lỗi chung và mã trạng thái: xem [README.md](README.md). Tên token trong ví dụ (`linh`, `customer2`, `thao`, `mai`, `tuan`…): xem [01-auth.md](01-auth.md). Đối tượng `photo` và cách nhân viên tải ảnh lên: xem [08-jobs.md](08-jobs.md).

## Trạng thái seed mà các ví dụ dùng

Mỗi file contract chạy trên một seed mới (`npm run seed`).

- **GS-1023** (Linh, `"Đã đặt lịch"`, Gói Tốt nghiệp Premium, còn nợ 70%, chưa có link file): 36 ảnh preview `ph-1` … `ph-36`, tên `GS-1023-001.jpg` … `GS-1023-036.jpg`, do Tuấn tải lên lúc `2026-10-10T18:00:00+07:00`. Chưa chọn ảnh nào.
- **GS-1021** (Linh, `"Đã đặt lịch"`, Gói Tốt nghiệp Premium, đã trả đủ, chưa có link file): 4 ảnh preview `ph-37` … `ph-40`, tên `GS-1021-001.jpg` … `GS-1021-004.jpg`, do Tuấn tải lên lúc `2026-10-03T18:00:00+07:00`. Chưa chọn ảnh nào.
- Booking khác (GS-1022 của Hồ Gia Bảo, tài khoản `customer2`): chưa có ảnh. Mai không được giao GS-1021 hay GS-1023; Tuấn chụp cả hai.
- Ảnh mới tải lên ([08-jobs.md](08-jobs.md)) có id tiếp theo từ `ph-41`.
- `url` của ảnh cần token khi mở ([11-files.md](11-files.md)).

## Quy tắc chung

- **Thứ tự kiểm tra:** `401` (token) → `403` (vai trò) → `404` (id booking) → `403` (booking không phải của người gọi) → `400` (body) → `409` (trạng thái).
- **Ai xem được gallery (S4):** khách của booking, admin, nhân viên được giao một việc của booking (như `GET /api/bookings/:id`). Người khác → `403`.
- **Chọn ảnh (R5):** chỉ **khách của booking** chọn được, chỉ chọn trong **ảnh preview của chính booking đó**, và không quá số ảnh của gói (`editedPhotos`, `maxSelect`): 30 với Gói Tốt nghiệp Premium. Server kiểm tra cả ba, không dựa vào front-end.
- **Mỗi lần gửi là cả danh sách** ảnh được chọn, thay danh sách cũ (không cộng dồn). Khách sửa lựa chọn thoải mái khi booking còn `"Đã đặt lịch"`. Khi booking `"Hoàn thành"` hoặc `"Đã hủy"`, lựa chọn bị khóa.
- Chọn ảnh không đổi trạng thái booking, nhưng **bắt buộc trước khi trả 70%** (R6, [06-payments.md](06-payments.md)). Studio chỉnh các ảnh đã chọn (việc `edit` ở [08-jobs.md](08-jobs.md)).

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
- **Path:** `id`, tối đa 50 ký tự. Không có query; tham số query gửi kèm bị bỏ qua.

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
  {"id": "ph-1", "url": "/api/files/previews/ph-1", "name": "GS-1023-001.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  {"id": "ph-2", "url": "/api/files/previews/ph-2", "name": "GS-1023-002.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  {"id": "ph-3", "url": "/api/files/previews/ph-3", "name": "GS-1023-003.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  {"id": "ph-4", "url": "/api/files/previews/ph-4", "name": "GS-1023-004.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  {"id": "ph-5", "url": "/api/files/previews/ph-5", "name": "GS-1023-005.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  {"id": "ph-6", "url": "/api/files/previews/ph-6", "name": "GS-1023-006.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  {"id": "ph-7", "url": "/api/files/previews/ph-7", "name": "GS-1023-007.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  {"id": "ph-8", "url": "/api/files/previews/ph-8", "name": "GS-1023-008.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  {"id": "ph-9", "url": "/api/files/previews/ph-9", "name": "GS-1023-009.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  {"id": "ph-10", "url": "/api/files/previews/ph-10", "name": "GS-1023-010.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  {"id": "ph-11", "url": "/api/files/previews/ph-11", "name": "GS-1023-011.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  {"id": "ph-12", "url": "/api/files/previews/ph-12", "name": "GS-1023-012.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  {"id": "ph-13", "url": "/api/files/previews/ph-13", "name": "GS-1023-013.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  {"id": "ph-14", "url": "/api/files/previews/ph-14", "name": "GS-1023-014.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  {"id": "ph-15", "url": "/api/files/previews/ph-15", "name": "GS-1023-015.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  {"id": "ph-16", "url": "/api/files/previews/ph-16", "name": "GS-1023-016.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  {"id": "ph-17", "url": "/api/files/previews/ph-17", "name": "GS-1023-017.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  {"id": "ph-18", "url": "/api/files/previews/ph-18", "name": "GS-1023-018.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  {"id": "ph-19", "url": "/api/files/previews/ph-19", "name": "GS-1023-019.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  {"id": "ph-20", "url": "/api/files/previews/ph-20", "name": "GS-1023-020.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  {"id": "ph-21", "url": "/api/files/previews/ph-21", "name": "GS-1023-021.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  {"id": "ph-22", "url": "/api/files/previews/ph-22", "name": "GS-1023-022.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  {"id": "ph-23", "url": "/api/files/previews/ph-23", "name": "GS-1023-023.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  {"id": "ph-24", "url": "/api/files/previews/ph-24", "name": "GS-1023-024.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  {"id": "ph-25", "url": "/api/files/previews/ph-25", "name": "GS-1023-025.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  {"id": "ph-26", "url": "/api/files/previews/ph-26", "name": "GS-1023-026.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  {"id": "ph-27", "url": "/api/files/previews/ph-27", "name": "GS-1023-027.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  {"id": "ph-28", "url": "/api/files/previews/ph-28", "name": "GS-1023-028.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  {"id": "ph-29", "url": "/api/files/previews/ph-29", "name": "GS-1023-029.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  {"id": "ph-30", "url": "/api/files/previews/ph-30", "name": "GS-1023-030.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  {"id": "ph-31", "url": "/api/files/previews/ph-31", "name": "GS-1023-031.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  {"id": "ph-32", "url": "/api/files/previews/ph-32", "name": "GS-1023-032.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  {"id": "ph-33", "url": "/api/files/previews/ph-33", "name": "GS-1023-033.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  {"id": "ph-34", "url": "/api/files/previews/ph-34", "name": "GS-1023-034.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  {"id": "ph-35", "url": "/api/files/previews/ph-35", "name": "GS-1023-035.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  {"id": "ph-36", "url": "/api/files/previews/ph-36", "name": "GS-1023-036.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false}
]}}
```

### Ví dụ: customer2 mở gallery của Linh (S4)

```http
GET /api/bookings/GS-1023/gallery
Authorization: Bearer {{token:customer2}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Bạn không có quyền xem gallery này."}}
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

### Ví dụ: Tuấn xem gallery GS-1021 mình đã chụp

```http
GET /api/bookings/GS-1021/gallery
Authorization: Bearer {{token:tuan}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"gallery": {"bookingId": "GS-1021", "bookingStatus": "Đã đặt lịch", "maxSelect": 30, "selectedCount": 0, "selectionLocked": false, "photos": [
  {"id": "ph-37", "url": "/api/files/previews/ph-37", "name": "GS-1021-001.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-03T18:00:00+07:00", "selected": false},
  {"id": "ph-38", "url": "/api/files/previews/ph-38", "name": "GS-1021-002.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-03T18:00:00+07:00", "selected": false},
  {"id": "ph-39", "url": "/api/files/previews/ph-39", "name": "GS-1021-003.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-03T18:00:00+07:00", "selected": false},
  {"id": "ph-40", "url": "/api/files/previews/ph-40", "name": "GS-1021-004.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-03T18:00:00+07:00", "selected": false}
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

Khách lưu danh sách ảnh muốn chỉnh (G9, **R5**). Danh sách gửi lên thay toàn bộ lựa chọn cũ.

- **Vai trò:** customer (chỉ booking của mình).

**Body** (`application/json`)

| Field | Kiểu | Bắt buộc | Giới hạn |
|---|---|---|---|
| `photoIds` | string[] | có | 1 tới `maxSelect` phần tử (30 với Gói Tốt nghiệp Premium), không trùng nhau, mỗi phần tử là id một ảnh trong gallery **của booking này** |

Field khác bị bỏ qua.

**200 OK**: `{"gallery": gallery}` sau khi lưu (các ảnh trong `photoIds` có `selected: true`).

**Lỗi**
- `400 VALIDATION`: thiếu `photoIds`, không phải mảng chuỗi, rỗng, quá `maxSelect`, trùng, hoặc có id không thuộc gallery của booking này (kể cả ảnh của booking khác). Thông báo ở `fields.photoIds`.
- `401 UNAUTHENTICATED`: thiếu token hoặc token không hợp lệ.
- `403 FORBIDDEN`: vai trò không phải customer, hoặc booking của khách khác (S4).
- `404 NOT_FOUND`: không có booking với id đó.
- `409 CONFLICT`: lựa chọn đã khóa (booking `"Hoàn thành"` hoặc `"Đã hủy"`), hoặc booking chưa có ảnh preview nào.

### Ví dụ: chọn quá 30 ảnh (R5)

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

### Ví dụ: chọn ảnh của booking khác (R5)

`ph-37` là ảnh của GS-1021, cũng của Linh, nhưng không thuộc GS-1023.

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

### Ví dụ: chọn trùng ảnh

```http
PUT /api/bookings/GS-1023/selection
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"photoIds": ["ph-1", "ph-1"]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Dữ liệu chưa hợp lệ.", "fields": {"photoIds": "Ảnh ph-1 được chọn hai lần."}}}
```

### Ví dụ: admin chọn ảnh thay khách (R5)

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

### Ví dụ: customer2 chọn ảnh của Linh (S4, R5)

```http
PUT /api/bookings/GS-1023/selection
Authorization: Bearer {{token:customer2}}
Content-Type: application/json

{"photoIds": ["ph-1"]}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Bạn không có quyền chọn ảnh của booking này."}}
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
  {"id": "ph-1", "url": "/api/files/previews/ph-1", "name": "GS-1023-001.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": true},
  {"id": "ph-2", "url": "/api/files/previews/ph-2", "name": "GS-1023-002.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": true},
  {"id": "ph-3", "url": "/api/files/previews/ph-3", "name": "GS-1023-003.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": true},
  {"id": "ph-4", "url": "/api/files/previews/ph-4", "name": "GS-1023-004.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": true},
  {"id": "ph-5", "url": "/api/files/previews/ph-5", "name": "GS-1023-005.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": true},
  {"id": "ph-6", "url": "/api/files/previews/ph-6", "name": "GS-1023-006.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": true},
  {"id": "ph-7", "url": "/api/files/previews/ph-7", "name": "GS-1023-007.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": true},
  {"id": "ph-8", "url": "/api/files/previews/ph-8", "name": "GS-1023-008.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": true},
  {"id": "ph-9", "url": "/api/files/previews/ph-9", "name": "GS-1023-009.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": true},
  {"id": "ph-10", "url": "/api/files/previews/ph-10", "name": "GS-1023-010.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": true},
  {"id": "ph-11", "url": "/api/files/previews/ph-11", "name": "GS-1023-011.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": true},
  {"id": "ph-12", "url": "/api/files/previews/ph-12", "name": "GS-1023-012.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": true},
  {"id": "ph-13", "url": "/api/files/previews/ph-13", "name": "GS-1023-013.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": true},
  {"id": "ph-14", "url": "/api/files/previews/ph-14", "name": "GS-1023-014.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": true},
  {"id": "ph-15", "url": "/api/files/previews/ph-15", "name": "GS-1023-015.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": true},
  {"id": "ph-16", "url": "/api/files/previews/ph-16", "name": "GS-1023-016.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": true},
  {"id": "ph-17", "url": "/api/files/previews/ph-17", "name": "GS-1023-017.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": true},
  {"id": "ph-18", "url": "/api/files/previews/ph-18", "name": "GS-1023-018.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": true},
  {"id": "ph-19", "url": "/api/files/previews/ph-19", "name": "GS-1023-019.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": true},
  {"id": "ph-20", "url": "/api/files/previews/ph-20", "name": "GS-1023-020.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": true},
  {"id": "ph-21", "url": "/api/files/previews/ph-21", "name": "GS-1023-021.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": true},
  {"id": "ph-22", "url": "/api/files/previews/ph-22", "name": "GS-1023-022.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": true},
  {"id": "ph-23", "url": "/api/files/previews/ph-23", "name": "GS-1023-023.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": true},
  {"id": "ph-24", "url": "/api/files/previews/ph-24", "name": "GS-1023-024.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": true},
  {"id": "ph-25", "url": "/api/files/previews/ph-25", "name": "GS-1023-025.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": true},
  {"id": "ph-26", "url": "/api/files/previews/ph-26", "name": "GS-1023-026.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": true},
  {"id": "ph-27", "url": "/api/files/previews/ph-27", "name": "GS-1023-027.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": true},
  {"id": "ph-28", "url": "/api/files/previews/ph-28", "name": "GS-1023-028.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": true},
  {"id": "ph-29", "url": "/api/files/previews/ph-29", "name": "GS-1023-029.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": true},
  {"id": "ph-30", "url": "/api/files/previews/ph-30", "name": "GS-1023-030.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": true},
  {"id": "ph-31", "url": "/api/files/previews/ph-31", "name": "GS-1023-031.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  {"id": "ph-32", "url": "/api/files/previews/ph-32", "name": "GS-1023-032.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  {"id": "ph-33", "url": "/api/files/previews/ph-33", "name": "GS-1023-033.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  {"id": "ph-34", "url": "/api/files/previews/ph-34", "name": "GS-1023-034.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  {"id": "ph-35", "url": "/api/files/previews/ph-35", "name": "GS-1023-035.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false},
  {"id": "ph-36", "url": "/api/files/previews/ph-36", "name": "GS-1023-036.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": false}
]}}
```

### Ví dụ: Linh chọn 2 ảnh của GS-1021

```http
PUT /api/bookings/GS-1021/selection
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"photoIds": ["ph-37", "ph-38"]}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"gallery": {"bookingId": "GS-1021", "bookingStatus": "Đã đặt lịch", "maxSelect": 30, "selectedCount": 2, "selectionLocked": false, "photos": [
  {"id": "ph-37", "url": "/api/files/previews/ph-37", "name": "GS-1021-001.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-03T18:00:00+07:00", "selected": true},
  {"id": "ph-38", "url": "/api/files/previews/ph-38", "name": "GS-1021-002.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-03T18:00:00+07:00", "selected": true},
  {"id": "ph-39", "url": "/api/files/previews/ph-39", "name": "GS-1021-003.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-03T18:00:00+07:00", "selected": false},
  {"id": "ph-40", "url": "/api/files/previews/ph-40", "name": "GS-1021-004.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-03T18:00:00+07:00", "selected": false}
]}}
```

---

## Khóa lựa chọn sau khi nhận ảnh

Ba request dưới đây dùng endpoint của [05-bookings.md](05-bookings.md) để đưa GS-1021 tới `"Hoàn thành"` (đã trả đủ nên chỉ cần link file), rồi cho thấy lựa chọn bị khóa (R6).

### Ví dụ: chuẩn bị — Thảo thêm link file cho GS-1021

```http
PUT /api/bookings/GS-1021/final-link
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"url": "https://drive.example.com/gradstudio/GS-1021"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"booking": {"id": "GS-1021", "status": "Đã đặt lịch", "customer": {"id": "u-linh", "name": "Linh"}, "conversationId": null, "proposalId": null, "service": {"id": "svc-tot-nghiep", "name": "Tốt nghiệp"}, "package": {"id": "pkg-tn-premium", "name": "Gói Tốt nghiệp Premium", "durationMinutes": 120, "editedPhotos": 30}, "shootType": "Tốt nghiệp cùng gia đình", "quantity": 1, "date": "2026-10-03", "makeup": null, "shoot": {"start": "08:00", "end": "10:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-a", "roomName": "Phòng A"}, "extras": [], "price": 1800000, "deposit": 540000, "remaining": 1260000, "paidAmount": 1800000, "paymentStatus": "Đã thanh toán đủ", "heldAmount": 0, "finalLink": "https://drive.example.com/gradstudio/GS-1021", "finalLinkReady": true, "note": null, "cancelReason": null, "createdAt": "2026-09-20T09:00:00+07:00"}}
```

### Ví dụ: chuẩn bị — Linh nhận ảnh GS-1021

```http
POST /api/bookings/GS-1021/receive
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"booking": {"id": "GS-1021", "status": "Hoàn thành", "customer": {"id": "u-linh", "name": "Linh"}, "conversationId": null, "proposalId": null, "service": {"id": "svc-tot-nghiep", "name": "Tốt nghiệp"}, "package": {"id": "pkg-tn-premium", "name": "Gói Tốt nghiệp Premium", "durationMinutes": 120, "editedPhotos": 30}, "shootType": "Tốt nghiệp cùng gia đình", "quantity": 1, "date": "2026-10-03", "makeup": null, "shoot": {"start": "08:00", "end": "10:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-a", "roomName": "Phòng A"}, "extras": [], "price": 1800000, "deposit": 540000, "remaining": 1260000, "paidAmount": 1800000, "paymentStatus": "Đã thanh toán đủ", "heldAmount": 0, "finalLink": "https://drive.example.com/gradstudio/GS-1021", "finalLinkReady": true, "note": null, "cancelReason": null, "createdAt": "2026-09-20T09:00:00+07:00"}}
```

### Ví dụ: đổi ảnh đã chọn sau khi nhận ảnh

```http
PUT /api/bookings/GS-1021/selection
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"photoIds": ["ph-39"]}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "Booking GS-1021 đã hoàn thành, không đổi ảnh đã chọn được nữa."}}
```

## Changes

- 10/12/2026 — PA#4: viết lại để file chạy được một mình trên seed mới và nêu rõ rule R5 của rubric PA#4.
  - Thêm mục *Trạng thái seed mà các ví dụ dùng*: thêm booking seed GS-1021 (Linh, đã trả đủ) có 4 ảnh `ph-37` … `ph-40`. Bỏ ví dụ GS-1024 dựa vào [08-jobs.md](08-jobs.md) và ví dụ nhận ảnh GS-1023 dựa vào [06-payments.md](06-payments.md); thay bằng GS-1021 (thêm link file → nhận ảnh → lựa chọn bị khóa).
  - R5: nói rõ chỉ khách của booking, chỉ ảnh của booking đó, tối đa số ảnh của gói; ví dụ chọn ảnh của booking khác (`ph-37` vào GS-1023) → `400`, chọn trùng → `400`. S4: ví dụ `customer2` xem gallery và chọn ảnh của Linh → `403`.
  - Ví dụ trả về đủ danh sách ảnh thay cho dấu `…`, để mọi khối JSON parse được.
- 10/12/2026 — `url` ảnh preview đổi từ `/api/files/previews/<id>.svg` thành `/api/files/previews/<id>` và cần token khi mở (S4, S5; xem `## Changes` của [11-files.md](11-files.md)).
- 19/12/2026 — PA#4 (Duy): theo R6 của rubric, chọn ảnh là điều kiện để trả 70% còn lại (trước đây ghi "không bắt buộc"). Không đổi endpoint hay ví dụ.
