# Jobs — việc của nhân viên, cập nhật trạng thái, ảnh preview

Bước G8: nhân viên xem việc được giao (khi nào, ở đâu, làm gì), cập nhật trạng thái công việc, và tải ảnh preview lên booking. Dạng lỗi chung và mã trạng thái: xem [README.md](README.md). Tên token trong ví dụ (`tuan`, `mai`, `staff3`, `linh`…): xem [01-auth.md](01-auth.md). Booking: xem [05-bookings.md](05-bookings.md). Mở ảnh preview: xem [11-files.md](11-files.md).

## Trạng thái seed mà các ví dụ dùng

Mỗi file contract chạy trên một seed mới (`npm run seed`). Seed là đầu câu chuyện: GS-1024 chưa tồn tại, nên chưa có việc nào của GS-1024.

| Id | Nhân viên | Booking | `task` | Khi nào | Ở đâu | `status` |
|---|---|---|---|---|---|---|
| `job-1` | Tuấn | `GS-1023` (Linh, `"Đã đặt lịch"`) | `photo` | 10/10/2026, 08:00–10:00 | Phòng A | `"Đã xong"` |
| `job-2` | Tuấn | `GS-1023` | `edit` | hạn 28/10/2026 | Phòng hậu kỳ | `"Chưa bắt đầu"` |
| `job-3` | Tuấn | `GS-1021` (Linh, `"Đã đặt lịch"`, đã trả đủ) | `photo` | 03/10/2026, 08:00–10:00 | Phòng A | `"Đã xong"` |
| `job-4` | Tuấn | `GS-1021` | `edit` | hạn 17/10/2026 | Phòng hậu kỳ | `"Đã xong"` |

- Mai và Hà (tài khoản `staff3`) chưa có việc nào. Lịch makeup lớp 12A1 sáng 24/10 của Mai là lịch có sẵn của [04-schedule.md](04-schedule.md), không phải booking. GS-1022 đang `"Chờ cọc 30%"` nên chưa giao việc.
- Ảnh preview có sẵn: GS-1023 có `ph-1` … `ph-36`, GS-1021 có `ph-37` … `ph-40` (ảnh JPEG minh họa, không có người thật). GS-1022 chưa có ảnh.
- Id mới tiếp theo: việc `job-5`, ảnh `ph-41`.

## Quy tắc chung

- **Thứ tự kiểm tra** của `GET /api/jobs` và `PATCH /api/jobs/:id`: `401` (token) → `403` (vai trò) → `404` (id trên path) → `403` (không phải việc của nhân viên đang gọi) → `400` (body) → `409` (trạng thái). Thứ tự của upload: xem endpoint đó.
- **Chỉ việc của mình (S4):** nhân viên chỉ thấy và chỉ sửa được việc giao cho chính mình. Việc của nhân viên khác → `403`.
- **Khi nào có việc:** khi booking chuyển `"Đã đặt lịch"` (cọc thành công, [06-payments.md](06-payments.md)), server giao việc cho nhân viên của booking: một việc `makeup` cho `makeup.staffId` (nếu có makeup), một việc `photo` cho `shoot.staffId`. Booking `"Chờ cọc 30%"` chưa giao việc, vì chưa giữ lịch. Kết quả thanh toán gửi lặp không giao thêm việc.
- **Việc chỉnh ảnh** (`edit`) do studio giao sau buổi chụp: chỉnh các ảnh khách đã chọn ở G9. Việc này không có giờ (`start`, `end` là `null`); `date` là hạn xong.
- **Trạng thái công việc:** `"Chưa bắt đầu"` · `"Đang làm"` · `"Đã xong"`. Nhân viên đổi qua lại tự do giữa ba giá trị này (vd. bấm nhầm "Đã xong" thì đổi lại "Đang làm"); giá trị khác → `400`. Trạng thái việc không làm đổi trạng thái booking.
- Booking bị hủy ([05-bookings.md](05-bookings.md)) thì các việc của nó vẫn hiện, có `bookingStatus` `"Đã hủy"`, không còn giữ lịch, và không đổi trạng thái được nữa (`409`).
- Khi admin đổi giờ booking, `date`, `start`, `end`, `place` và người được giao của việc `makeup`/`photo` đi theo giờ mới.
- **Field lạ trong body bị bỏ qua**, không lưu (`bookingId`, `staffId`, `date`…). Nhân viên chỉ đổi được `status`.

## Ảnh preview: ai được tải, file nào được nhận (S5)

- **Ai được tải:** nhân viên có việc `photo` hoặc `edit` của booking (S4). Nhân viên khác, kể cả người chỉ có việc `makeup`, → `403`.
- **Khi nào:** booking ở `"Đã đặt lịch"`. Chưa cọc, đã hoàn thành hoặc đã hủy → `409`, không đọc file.
- **File được nhận:** 1–20 file mỗi request, field `photos`. Mỗi file tối đa **5 MB** (5.242.880 byte). Chỉ **JPEG, PNG hoặc WebP**, nhận diện bằng **các byte đầu của file** (JPEG `FF D8 FF`; PNG `89 50 4E 47 0D 0A 1A 0A`; WebP `RIFF` … `WEBP`). Tên file và `Content-Type` khai báo không được dùng để quyết định loại file.
- **Quá giới hạn:** server dừng đọc ngay khi một file vượt 5.242.880 byte, trả `400 VALIDATION` ở `fields.photos`, không lưu gì.
- **Một file sai thì cả request bị từ chối**, không file nào được lưu, không tốn id ảnh.
- **Nơi lưu:** thư mục `UPLOAD_DIR` (biến trong `server/.env.example`, nằm ngoài `server/src/`). Server tự đặt tên file trên đĩa (chuỗi ngẫu nhiên + đuôi theo loại đã nhận diện), không bao giờ dùng tên gốc làm đường dẫn. Tên gốc chỉ được lưu làm chữ hiển thị (`name`), cắt còn tối đa 255 ký tự.
- **Mở ảnh:** chỉ qua `GET /api/files/previews/:file` có token của người được phép, trả đúng kiểu ảnh, không bao giờ là HTML ([11-files.md](11-files.md)).
- Front-end chặn trước khi gửi theo đúng các giới hạn này (loại file, dung lượng, số file), và hiện lỗi cạnh ô chọn file. Server vẫn kiểm tra lại.
- **File trong ví dụ:** `@files/<tên>` là file mẫu có thật trong `docs/api/files/` (`preview-a.jpg` là JPEG thật, `preview-b.png` là PNG thật, `not-an-image.html` là trang HTML, `hop-dong.pdf` là PDF); `filename=` là tên gửi lên. `{{file:<tên>:<kích thước>}}` là file do `tools/contract-check.mjs` tạo ra, đúng kích thước đó (`B` là số byte chính xác), nội dung không phải ảnh.

## Đối tượng `job`

| Field | Kiểu | Ghi chú |
|---|---|---|
| `id` | string | `job-1`… |
| `bookingId` | string | `GS-1023`… |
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
| `id` | string | `ph-1`… do server cấp |
| `url` | string | `/api/files/previews/<id>`. Cần token khi mở ([11-files.md](11-files.md)); front-end tải bằng `fetch` qua `src/api/` rồi hiện từ blob |
| `name` | string | Tên file gốc nhân viên tải lên, chỉ để hiển thị (vd. `"GS-1023-001.jpg"`) |
| `uploadedBy` | object | `{id, name}` của nhân viên |
| `uploadedAt` | string | Thời điểm |

---

## `GET /api/jobs`

Việc được giao cho nhân viên đang đăng nhập, sắp theo `date` rồi `start` (việc `edit` không có giờ đứng sau việc có giờ cùng ngày). Thứ tự cố định, không có tham số sắp xếp hay lọc.

- **Vai trò:** staff. Chỉ việc của chính mình (S4).
- **Query, body:** không có. Tham số query gửi kèm bị bỏ qua.

**200 OK**: `{"jobs": [job, …]}`. Chưa có việc nào thì `{"jobs": []}`.

**Lỗi**
- `401 UNAUTHENTICATED`: thiếu token hoặc token không hợp lệ.
- `403 FORBIDDEN`: vai trò không phải staff.

### Ví dụ: Tuấn xem việc

```http
GET /api/jobs
Authorization: Bearer {{token:tuan}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"jobs": [
  {"id": "job-3", "bookingId": "GS-1021", "bookingStatus": "Đã đặt lịch", "customer": {"id": "u-linh", "name": "Linh"}, "packageName": "Gói Tốt nghiệp Premium", "task": "photo", "title": "Chụp Tốt nghiệp cùng gia đình cho Linh", "date": "2026-10-03", "start": "08:00", "end": "10:00", "place": "Phòng A", "status": "Đã xong", "updatedAt": "2026-10-03T10:05:00+07:00"},
  {"id": "job-1", "bookingId": "GS-1023", "bookingStatus": "Đã đặt lịch", "customer": {"id": "u-linh", "name": "Linh"}, "packageName": "Gói Tốt nghiệp Premium", "task": "photo", "title": "Chụp Tốt nghiệp ngoại cảnh cho Linh", "date": "2026-10-10", "start": "08:00", "end": "10:00", "place": "Phòng A", "status": "Đã xong", "updatedAt": "2026-10-10T10:05:00+07:00"},
  {"id": "job-4", "bookingId": "GS-1021", "bookingStatus": "Đã đặt lịch", "customer": {"id": "u-linh", "name": "Linh"}, "packageName": "Gói Tốt nghiệp Premium", "task": "edit", "title": "Chỉnh ảnh khách chọn cho Linh (tối đa 30 ảnh)", "date": "2026-10-17", "start": null, "end": null, "place": "Phòng hậu kỳ", "status": "Đã xong", "updatedAt": "2026-10-16T17:00:00+07:00"},
  {"id": "job-2", "bookingId": "GS-1023", "bookingStatus": "Đã đặt lịch", "customer": {"id": "u-linh", "name": "Linh"}, "packageName": "Gói Tốt nghiệp Premium", "task": "edit", "title": "Chỉnh ảnh khách chọn cho Linh (tối đa 30 ảnh)", "date": "2026-10-28", "start": null, "end": null, "place": "Phòng hậu kỳ", "status": "Chưa bắt đầu", "updatedAt": "2026-10-10T10:05:00+07:00"}
]}
```

### Ví dụ: Mai chưa có việc

```http
GET /api/jobs
Authorization: Bearer {{token:mai}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"jobs": []}
```

### Ví dụ: staff3 không thấy việc của Tuấn (S4)

```http
GET /api/jobs
Authorization: Bearer {{token:staff3}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"jobs": []}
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

### Ví dụ: không có token

```http
GET /api/jobs
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHENTICATED", "message": "Bạn cần đăng nhập."}}
```

---

## `PATCH /api/jobs/:id`

Nhân viên cập nhật trạng thái một việc của mình (G8).

- **Vai trò:** staff (chỉ việc của mình).
- **Path:** `id`, tối đa 50 ký tự.

**Body** (`application/json`)

| Field | Kiểu | Bắt buộc | Giới hạn |
|---|---|---|---|
| `status` | string | có | `"Chưa bắt đầu"` · `"Đang làm"` · `"Đã xong"` |

Field khác bị bỏ qua.

**200 OK**: `{"job": job}` với `status` mới và `updatedAt` mới.

**Lỗi**
- `400 VALIDATION`: thiếu hoặc sai `status`, thông báo ở `fields.status`.
- `401 UNAUTHENTICATED`: thiếu token hoặc token không hợp lệ.
- `403 FORBIDDEN`: vai trò không phải staff, hoặc việc của nhân viên khác (S4).
- `404 NOT_FOUND`: không có việc với id đó.
- `409 CONFLICT`: booking của việc đã bị hủy.

### Ví dụ: staff3 sửa việc chụp GS-1023 của Tuấn (S4)

```http
PATCH /api/jobs/job-1
Authorization: Bearer {{token:staff3}}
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
PATCH /api/jobs/job-2
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{"status": "Xong rồi"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Dữ liệu chưa hợp lệ.", "fields": {"status": "Trạng thái phải là Chưa bắt đầu, Đang làm hoặc Đã xong."}}}
```

### Ví dụ: Tuấn bắt đầu chỉnh ảnh GS-1023, body gửi kèm bookingId

`bookingId` trong body bị bỏ qua: việc vẫn thuộc GS-1023.

```http
PATCH /api/jobs/job-2
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{"status": "Đang làm", "bookingId": "GS-1022"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"job": {"id": "job-2", "bookingId": "GS-1023", "bookingStatus": "Đã đặt lịch", "customer": {"id": "u-linh", "name": "Linh"}, "packageName": "Gói Tốt nghiệp Premium", "task": "edit", "title": "Chỉnh ảnh khách chọn cho Linh (tối đa 30 ảnh)", "date": "2026-10-28", "start": null, "end": null, "place": "Phòng hậu kỳ", "status": "Đang làm", "updatedAt": "…"}}
```

### Ví dụ: Tuấn đổi lại trạng thái đã bấm nhầm

```http
PATCH /api/jobs/job-4
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{"status": "Đang làm"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"job": {"id": "job-4", "bookingId": "GS-1021", "bookingStatus": "Đã đặt lịch", "customer": {"id": "u-linh", "name": "Linh"}, "packageName": "Gói Tốt nghiệp Premium", "task": "edit", "title": "Chỉnh ảnh khách chọn cho Linh (tối đa 30 ảnh)", "date": "2026-10-17", "start": null, "end": null, "place": "Phòng hậu kỳ", "status": "Đang làm", "updatedAt": "…"}}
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

Nhân viên tải ảnh preview độ phân giải thấp lên booking (G8). Ảnh mới thêm vào cuối gallery của booking ([09-gallery.md](09-gallery.md)). Xem *Ảnh preview: ai được tải, file nào được nhận* ở trên.

- **Vai trò:** staff có việc `photo` hoặc `edit` của booking.
- **Path:** `id` của booking, tối đa 50 ký tự.
- **Body:** `multipart/form-data`. Field khác `photos` bị bỏ qua.

| Field | Kiểu | Bắt buộc | Giới hạn |
|---|---|---|---|
| `photos` | file (lặp lại được) | có | 1–20 file mỗi lần. Mỗi file JPEG, PNG hoặc WebP (theo byte đầu của file), tối đa **5 MB** (5.242.880 byte) |

**Thứ tự kiểm tra:** `401` (token) → `403` (vai trò) → `404` (booking) → `403` (không có việc `photo`/`edit` của booking) → `409` (booking không ở `"Đã đặt lịch"`) → `400` (file). Ba bước đầu và `409` được kiểm tra trước khi đọc file nào.

**201 Created**: `{"photos": [photo, …], "previewCount": integer}`: các ảnh vừa thêm, và tổng số ảnh preview của booking sau khi thêm.

**Lỗi**
- `400 VALIDATION`: không có file, quá 20 file, file không phải JPEG/PNG/WebP theo byte đầu (kể cả khi tên và `Content-Type` nói là ảnh), hoặc file quá 5.242.880 byte. Thông báo ở `fields.photos`, nêu tên file sai. Không file nào được lưu.
- `401 UNAUTHENTICATED`: thiếu token hoặc token không hợp lệ.
- `403 FORBIDDEN`: vai trò không phải staff, hoặc nhân viên không có việc `photo`/`edit` của booking này (S4).
- `404 NOT_FOUND`: không có booking với id đó.
- `409 CONFLICT`: booking không ở `"Đã đặt lịch"` (chưa cọc, đã hoàn thành, đã hủy).

### Ví dụ: staff3 tải ảnh lên GS-1023 không được giao (S4)

```sh
curl -i http://localhost:3001/api/bookings/GS-1023/previews \
  -H "Authorization: Bearer {{token:staff3}}" \
  -F "photos=@files/preview-a.jpg;type=image/jpeg;filename=GS-1023-037.jpg"
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Chỉ nhân viên chụp hoặc chỉnh ảnh của booking này mới tải ảnh preview được."}}
```

### Ví dụ: staff3 tải ảnh lên GS-1024 (S4)

Trên seed mới GS-1024 chưa tồn tại, nên trả `404` (rubric S4 chấp nhận `403` hoặc `404`). Không lưu gì.

```sh
curl -i http://localhost:3001/api/bookings/GS-1024/previews \
  -H "Authorization: Bearer {{token:staff3}}" \
  -F "photos=@files/preview-a.jpg;type=image/jpeg;filename=GS-1024-001.jpg"
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy booking GS-1024."}}
```

### Ví dụ: khách tải ảnh preview

```sh
curl -i http://localhost:3001/api/bookings/GS-1023/previews \
  -H "Authorization: Bearer {{token:linh}}" \
  -F "photos=@files/preview-a.jpg;type=image/jpeg;filename=selfie.jpg"
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Chỉ nhân viên chụp hoặc chỉnh ảnh của booking này mới tải ảnh preview được."}}
```

### Ví dụ: file lớn hơn giới hạn 1 byte (S5)

Một file dài 5.242.881 byte (người chấm gửi một JPEG thật cùng độ dài; câu trả lời như nhau vì server kiểm tra dung lượng trong lúc đọc, trước khi xem byte đầu). Server dừng đọc khi vượt giới hạn, không lưu gì.

```sh
curl -i http://localhost:3001/api/bookings/GS-1023/previews \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "photos=@{{file:GS-1023-raw.jpg:5242881B}};type=image/jpeg"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Dữ liệu chưa hợp lệ.", "fields": {"photos": "GS-1023-raw.jpg: mỗi ảnh tối đa 5 MB."}}}
```

### Ví dụ: file HTML đặt tên photo.jpg, khai báo image/jpeg (S5)

Byte đầu là `<!DOCTYPE html>`, không phải chữ ký của ảnh. Không lưu gì.

```sh
curl -i http://localhost:3001/api/bookings/GS-1023/previews \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "photos=@files/not-an-image.html;type=image/jpeg;filename=photo.jpg"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Dữ liệu chưa hợp lệ.", "fields": {"photos": "photo.jpg: nội dung không phải ảnh JPEG, PNG hoặc WebP."}}}
```

### Ví dụ: một file đúng, một file sai — không file nào được lưu (S5)

```sh
curl -i http://localhost:3001/api/bookings/GS-1023/previews \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "photos=@files/preview-a.jpg;type=image/jpeg;filename=GS-1023-037.jpg" \
  -F "photos=@files/hop-dong.pdf;type=application/pdf"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Dữ liệu chưa hợp lệ.", "fields": {"photos": "hop-dong.pdf: nội dung không phải ảnh JPEG, PNG hoặc WebP."}}}
```

### Ví dụ: Tuấn tải 2 ảnh preview lên GS-1023

Các request bị từ chối ở trên không lưu file và không tốn id, nên ảnh mới bắt đầu từ `ph-41`.

```sh
curl -i http://localhost:3001/api/bookings/GS-1023/previews \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "photos=@files/preview-a.jpg;type=image/jpeg;filename=GS-1023-037.jpg" \
  -F "photos=@files/preview-b.png;type=image/png;filename=GS-1023-038.png"
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"photos": [
  {"id": "ph-41", "url": "/api/files/previews/ph-41", "name": "GS-1023-037.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "…"},
  {"id": "ph-42", "url": "/api/files/previews/ph-42", "name": "GS-1023-038.png", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "…"}
], "previewCount": 38}
```

### Ví dụ: JPEG thật tên ../../index.js (S5)

Byte đầu là chữ ký JPEG nên file được nhận. Server lưu nó trong `UPLOAD_DIR` dưới tên tự đặt (vd. `UPLOAD_DIR/3f9c…e1.jpg`), không tạo hay ghi đè file nào theo tên `../../index.js`. Tên gốc chỉ là chữ hiển thị trong `name`. Mở `/api/files/previews/ph-43` trả `Content-Type: image/jpeg`.

```sh
curl -i http://localhost:3001/api/bookings/GS-1023/previews \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "photos=@files/preview-a.jpg;type=image/jpeg;filename=../../index.js"
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"photos": [
  {"id": "ph-43", "url": "/api/files/previews/ph-43", "name": "../../index.js", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "…"}
], "previewCount": 39}
```

### Ví dụ: chuẩn bị — Thảo thêm link file cho GS-1021

Request của [05-bookings.md](05-bookings.md). Hai request *chuẩn bị* này đưa GS-1021 tới `"Hoàn thành"`.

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

Request của [05-bookings.md](05-bookings.md).

```http
POST /api/bookings/GS-1021/receive
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"booking": {"id": "GS-1021", "status": "Hoàn thành", "customer": {"id": "u-linh", "name": "Linh"}, "conversationId": null, "proposalId": null, "service": {"id": "svc-tot-nghiep", "name": "Tốt nghiệp"}, "package": {"id": "pkg-tn-premium", "name": "Gói Tốt nghiệp Premium", "durationMinutes": 120, "editedPhotos": 30}, "shootType": "Tốt nghiệp cùng gia đình", "quantity": 1, "date": "2026-10-03", "makeup": null, "shoot": {"start": "08:00", "end": "10:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-a", "roomName": "Phòng A"}, "extras": [], "price": 1800000, "deposit": 540000, "remaining": 1260000, "paidAmount": 1800000, "paymentStatus": "Đã thanh toán đủ", "heldAmount": 0, "finalLink": "https://drive.example.com/gradstudio/GS-1021", "finalLinkReady": true, "note": null, "cancelReason": null, "createdAt": "2026-09-20T09:00:00+07:00"}}
```

### Ví dụ: tải ảnh lên booking đã hoàn thành

```sh
curl -i http://localhost:3001/api/bookings/GS-1021/previews \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "photos=@files/preview-a.jpg;type=image/jpeg;filename=GS-1021-005.jpg"
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "Booking GS-1021 đã hoàn thành, không thêm ảnh preview được nữa."}}
```

## Changes

- 10/12/2026 — PA#4: viết lại để file chạy được một mình trên seed mới và nêu rõ S4, S5 của rubric PA#4.
  - Thêm mục *Trạng thái seed mà các ví dụ dùng*: thêm `job-3`, `job-4` (Tuấn, GS-1021). Bỏ ví dụ `job-3`/`job-4` của GS-1024 sinh ra sau khi cọc ở file 06, và ví dụ "Mai xem việc sau khi GS-1024 được cọc".
  - S4: nhân viên chỉ thấy, chỉ sửa việc của mình (ví dụ `staff3`); chỉ nhân viên có việc `photo` hoặc `edit` của booking mới tải ảnh lên (trước đây: mọi nhân viên được giao một việc). Field lạ trong body bị bỏ qua.
  - S5: nhận diện loại file bằng byte đầu, không tin tên và `Content-Type`; file quá 5.242.880 byte → `400` và server dừng đọc; một file sai thì không lưu file nào; file lưu trong `UPLOAD_DIR` dưới tên server tự đặt. Ví dụ: quá 1 byte, HTML đặt tên `photo.jpg`, JPEG tên `../../index.js`. Upload kiểm tra `409` trước khi đọc file.
  - `photo.url` đổi từ `/api/files/previews/<id>.svg` thành `/api/files/previews/<id>`, mở bằng token ([11-files.md](11-files.md)). Ảnh preview của seed là PNG, không còn SVG.
  - Thêm cú pháp `{{file:<tên>:<kích thước>:<nội dung>}}` cho ví dụ có nội dung khác đuôi tên.
- 19/12/2026 — PA#4 (Duy): ví dụ upload dùng file mẫu có thật trong `docs/api/files/` (JPEG, PNG, HTML, PDF) và `filename=` cho tên gửi lên, thay cho `{{file:…:<nội dung>}}`. Lý do: `tools/contract-check.mjs` không hiểu phần `:<nội dung>` và tạo file toàn dấu cách, nên một "JPEG" do nó tạo bị server (kiểm tra byte đầu, S5) từ chối và ví dụ `201` không bao giờ đúng. Không đổi endpoint, giới hạn hay câu trả lời nào.
