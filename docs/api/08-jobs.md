# Jobs — việc của nhân viên, cập nhật trạng thái, ảnh preview

Bước G8: nhân viên xem việc được giao (khi nào, ở đâu, làm gì), cập nhật trạng thái công việc, và thêm ảnh preview vào booking. Dạng lỗi chung và mã trạng thái: xem [README.md](README.md). Tên token trong ví dụ (`mai`, `tuan`…): xem [01-auth.md](01-auth.md). Booking: xem [05-bookings.md](05-bookings.md).

## Quy tắc chung

- **Thứ tự kiểm tra:** `401` (token) → `403` (vai trò) → `404` (id trên path) → `403` (không phải việc / booking của nhân viên đang gọi) → `400` (body) → `409` (trạng thái).
- **Khi nào có việc:** khi booking chuyển `"Đã đặt lịch"` (cọc thành công, [06-payments.md](06-payments.md)), server giao việc cho nhân viên của booking: một việc `makeup` cho `makeup.staffId` (nếu có makeup), một việc `photo` cho `shoot.staffId`. Booking `"Chờ cọc 30%"` chưa giao việc, vì chưa giữ lịch.
- **Việc chỉnh ảnh** (`edit`) do studio giao sau buổi chụp: chỉnh các ảnh khách đã chọn ở G9. Việc này không có giờ (`start`, `end` là `null`); `date` là hạn xong.
- **Trạng thái công việc:** `"Chưa bắt đầu"` · `"Đang làm"` · `"Đã xong"`. Nhân viên đổi qua lại tự do (vd. bấm nhầm "Đã xong" thì đổi lại "Đang làm").
- Booking bị hủy ([05-bookings.md](05-bookings.md)) thì các việc của nó vẫn hiện, có `bookingStatus` `"Đã hủy"`, và không đổi trạng thái được nữa (`409`).
- Khi admin đổi giờ booking, `date`, `start`, `end`, `place` và người được giao của việc `makeup`/`photo` đi theo giờ mới.
- **Ảnh preview:** nhân viên được giao một việc của booking thì thêm được ảnh preview vào booking đó. Ảnh hiện trong gallery của booking ([09-gallery.md](09-gallery.md)) để khách chọn.
- **Id mới** cấp tuần tự từ lúc mock khởi động: việc `job-3`, `job-4`…; ảnh `ph-37`, `ph-38`…

## Dữ liệu khởi đầu của mock

| Id | Nhân viên | Booking | `task` | Khi nào | Ở đâu | `status` |
|---|---|---|---|---|---|---|
| `job-1` | Tuấn | `GS-1023` (Linh) | `photo` | 10/10/2026, 08:00–10:00 | Phòng A | `"Đã xong"` |
| `job-2` | Tuấn | `GS-1023` (Linh) | `edit` | hạn 28/10/2026 | Phòng hậu kỳ | `"Chưa bắt đầu"` |

Mai chưa có việc nào khi mock vừa khởi động (lịch makeup lớp 12A1 sáng 24/10 là lịch có sẵn của [04-schedule.md](04-schedule.md), không phải booking). Sau các ví dụ của [06-payments.md](06-payments.md), GS-1024 đã cọc nên có thêm `job-3` (Mai, makeup 13:00–14:00) và `job-4` (Tuấn, chụp 14:00–16:00 ở Phòng B), cùng ngày 24/10/2026, `"Chưa bắt đầu"`.

GS-1023 có sẵn 36 ảnh preview `ph-1` … `ph-36` ([09-gallery.md](09-gallery.md)). GS-1024 chưa có ảnh nào.

## Đối tượng `job`

| Field | Kiểu | Ghi chú |
|---|---|---|
| `id` | string | `job-1`… |
| `bookingId` | string | `GS-1024`… |
| `bookingStatus` | string | Trạng thái booking, để nhân viên biết booking còn hay đã hủy |
| `customer` | object | `{id, name}` của khách |
| `packageName` | string | vd. `"Gói Tốt nghiệp Premium"` |
| `task` | string | `makeup` · `photo` · `edit` |
| `title` | string | Làm gì, viết sẵn để hiện thẳng, vd. `"Makeup cho Linh"` |
| `date` | string | Ngày làm (với `edit`: hạn xong), `YYYY-MM-DD` |
| `start` | string \| null | `HH:mm`, `null` với `edit` |
| `end` | string \| null | `HH:mm`, `null` với `edit` |
| `place` | string | Ở đâu: `"Khu makeup"` (makeup), tên phòng (chụp), `"Phòng hậu kỳ"` (chỉnh ảnh) |
| `status` | string | `"Chưa bắt đầu"` · `"Đang làm"` · `"Đã xong"` |
| `updatedAt` | string | Thời điểm đổi trạng thái gần nhất |

## Đối tượng `photo`

| Field | Kiểu | Ghi chú |
|---|---|---|
| `id` | string | `ph-1`… |
| `url` | string | Ảnh preview độ phân giải thấp, `/api/files/previews/<id>.svg` (ảnh minh họa, không phải ảnh người thật) |
| `name` | string | Tên file nhân viên tải lên, vd. `"GS-1023-001.jpg"` |
| `uploadedBy` | object | `{id, name}` của nhân viên |
| `uploadedAt` | string | Thời điểm |

---

## `GET /api/jobs`

Việc được giao cho nhân viên đang đăng nhập, sắp theo `date` rồi `start` (việc `edit` không có giờ đứng sau việc có giờ cùng ngày).

- **Vai trò:** staff.
- **Query, body:** không có.
- **Mock:** khi `MOCK_MODE=empty`, `jobs` là `[]`.

**200 OK**: `{"jobs": [job, …]}`. Chưa có việc nào thì `{"jobs": []}`.

**Lỗi**
- `401 UNAUTHENTICATED`: thiếu token hoặc token không hợp lệ.
- `403 FORBIDDEN`: vai trò không phải staff.

### Ví dụ: Mai xem việc sau khi GS-1024 được cọc

```http
GET /api/jobs
Authorization: Bearer {{token:mai}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"jobs": [
  {"id": "job-3", "bookingId": "GS-1024", "bookingStatus": "Đã đặt lịch", "customer": {"id": "u-linh", "name": "Linh"}, "packageName": "Gói Tốt nghiệp Premium", "task": "makeup", "title": "Makeup cho Linh", "date": "2026-10-24", "start": "13:00", "end": "14:00", "place": "Khu makeup", "status": "Chưa bắt đầu", "updatedAt": "…"}
]}
```

### Ví dụ: Tuấn xem việc

```http
GET /api/jobs
Authorization: Bearer {{token:tuan}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"jobs": [
  {"id": "job-1", "bookingId": "GS-1023", "bookingStatus": "Đã đặt lịch", "customer": {"id": "u-linh", "name": "Linh"}, "packageName": "Gói Tốt nghiệp Premium", "task": "photo", "title": "Chụp Tốt nghiệp ngoại cảnh cho Linh", "date": "2026-10-10", "start": "08:00", "end": "10:00", "place": "Phòng A", "status": "Đã xong", "updatedAt": "2026-10-10T10:05:00+07:00"},
  {"id": "job-4", "bookingId": "GS-1024", "bookingStatus": "Đã đặt lịch", "customer": {"id": "u-linh", "name": "Linh"}, "packageName": "Gói Tốt nghiệp Premium", "task": "photo", "title": "Chụp Tốt nghiệp cá nhân cho Linh", "date": "2026-10-24", "start": "14:00", "end": "16:00", "place": "Phòng B", "status": "Chưa bắt đầu", "updatedAt": "…"},
  {"id": "job-2", "bookingId": "GS-1023", "bookingStatus": "Đã đặt lịch", "customer": {"id": "u-linh", "name": "Linh"}, "packageName": "Gói Tốt nghiệp Premium", "task": "edit", "title": "Chỉnh ảnh khách chọn cho Linh (tối đa 30 ảnh)", "date": "2026-10-28", "start": null, "end": null, "place": "Phòng hậu kỳ", "status": "Chưa bắt đầu", "updatedAt": "2026-10-10T10:05:00+07:00"}
]}
```

### Ví dụ: khách xem việc của nhân viên

```http
GET /api/jobs
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Chỉ nhân viên mới xem được việc được giao."}}
```

---

## `PATCH /api/jobs/:id`

Nhân viên cập nhật trạng thái một việc của mình (G8).

- **Vai trò:** staff (chỉ việc của mình).

**Body** (`application/json`)

| Field | Kiểu | Bắt buộc | Giới hạn |
|---|---|---|---|
| `status` | string | có | `"Chưa bắt đầu"` · `"Đang làm"` · `"Đã xong"` |

**200 OK**: `{"job": job}` với `status` mới và `updatedAt` mới.

**Lỗi**
- `400 VALIDATION`: thiếu hoặc sai `status`, thông báo ở `fields.status`.
- `401 UNAUTHENTICATED`: thiếu token hoặc token không hợp lệ.
- `403 FORBIDDEN`: vai trò không phải staff, hoặc việc của nhân viên khác.
- `404 NOT_FOUND`: không có việc với id đó.
- `409 CONFLICT`: booking của việc đã bị hủy.

### Ví dụ: Tuấn đổi việc của Mai

```http
PATCH /api/jobs/job-3
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{"status": "Đang làm"}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Đây không phải việc của bạn."}}
```

### Ví dụ: trạng thái không hợp lệ

```http
PATCH /api/jobs/job-3
Authorization: Bearer {{token:mai}}
Content-Type: application/json

{"status": "Xong rồi"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Dữ liệu chưa hợp lệ.", "fields": {"status": "Trạng thái phải là Chưa bắt đầu, Đang làm hoặc Đã xong."}}}
```

### Ví dụ: Mai bắt đầu makeup

```http
PATCH /api/jobs/job-3
Authorization: Bearer {{token:mai}}
Content-Type: application/json

{"status": "Đang làm"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"job": {"id": "job-3", "bookingId": "GS-1024", "bookingStatus": "Đã đặt lịch", "customer": {"id": "u-linh", "name": "Linh"}, "packageName": "Gói Tốt nghiệp Premium", "task": "makeup", "title": "Makeup cho Linh", "date": "2026-10-24", "start": "13:00", "end": "14:00", "place": "Khu makeup", "status": "Đang làm", "updatedAt": "…"}}
```

### Ví dụ: Tuấn chụp xong GS-1024

```http
PATCH /api/jobs/job-4
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{"status": "Đã xong"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"job": {"id": "job-4", "bookingId": "GS-1024", "bookingStatus": "Đã đặt lịch", "customer": {"id": "u-linh", "name": "Linh"}, "packageName": "Gói Tốt nghiệp Premium", "task": "photo", "title": "Chụp Tốt nghiệp cá nhân cho Linh", "date": "2026-10-24", "start": "14:00", "end": "16:00", "place": "Phòng B", "status": "Đã xong", "updatedAt": "…"}}
```

### Ví dụ: việc không tồn tại

```http
PATCH /api/jobs/job-99
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{"status": "Đã xong"}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy việc job-99."}}
```

---

## `POST /api/bookings/:id/previews`

Nhân viên tải ảnh preview độ phân giải thấp lên booking (G8). Ảnh mới thêm vào cuối gallery của booking.

- **Vai trò:** staff (chỉ booking mình được giao một việc).
- **Body:** `multipart/form-data`.

| Field | Kiểu | Bắt buộc | Giới hạn |
|---|---|---|---|
| `photos` | file (lặp lại được) | có | 1–20 file mỗi lần. Mỗi file: loại `image/jpeg`, `image/png` hoặc `image/webp`; tối đa **5 MB** (5.242.880 byte) |

Front-end chặn trước khi gửi theo đúng các giới hạn này (loại file, dung lượng, số file), và hiện lỗi cạnh ô chọn file.

**201 Created**: `{"photos": [photo, …], "previewCount": integer}`: các ảnh vừa thêm, và tổng số ảnh preview của booking sau khi thêm.

**Lỗi**
- `400 VALIDATION`: không có file, quá 20 file, có file sai loại hoặc quá 5 MB. Thông báo ở `fields.photos`, nêu tên file sai. Request có một file sai thì không file nào được thêm.
- `401 UNAUTHENTICATED`: thiếu token hoặc token không hợp lệ.
- `403 FORBIDDEN`: vai trò không phải staff, hoặc nhân viên không được giao việc nào của booking này.
- `404 NOT_FOUND`: không có booking với id đó.
- `409 CONFLICT`: booking không ở `"Đã đặt lịch"` (chưa cọc, đã hoàn thành, đã hủy).

### Ví dụ: Tuấn tải 2 ảnh preview lên GS-1024

```sh
curl -i http://localhost:3001/api/bookings/GS-1024/previews \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "photos=@{{file:GS-1024-001.jpg:300KB}};type=image/jpeg" \
  -F "photos=@{{file:GS-1024-002.jpg:300KB}};type=image/jpeg"
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"photos": [
  {"id": "ph-37", "url": "/api/files/previews/ph-37.svg", "name": "GS-1024-001.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "…"},
  {"id": "ph-38", "url": "/api/files/previews/ph-38.svg", "name": "GS-1024-002.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "…"}
], "previewCount": 2}
```

### Ví dụ: file sai loại

```sh
curl -i http://localhost:3001/api/bookings/GS-1024/previews \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "photos=@{{file:hop-dong.pdf:200KB}};type=application/pdf"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Dữ liệu chưa hợp lệ.", "fields": {"photos": "hop-dong.pdf: chỉ nhận ảnh JPEG, PNG hoặc WebP."}}}
```

### Ví dụ: file quá 5 MB

```sh
curl -i http://localhost:3001/api/bookings/GS-1024/previews \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "photos=@{{file:GS-1024-raw.png:6MB}};type=image/png"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Dữ liệu chưa hợp lệ.", "fields": {"photos": "GS-1024-raw.png: mỗi ảnh tối đa 5 MB."}}}
```

### Ví dụ: khách tải ảnh preview

```sh
curl -i http://localhost:3001/api/bookings/GS-1024/previews \
  -H "Authorization: Bearer {{token:linh}}" \
  -F "photos=@{{file:selfie.jpg:100KB}};type=image/jpeg"
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Chỉ nhân viên được giao booking này mới tải ảnh preview được."}}
```

## Changes

Chưa có thay đổi.
