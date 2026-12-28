# Catalog — dịch vụ, gói, dịch vụ thêm, ảnh mẫu, đánh giá

Bước G1 (trang chủ, trang dịch vụ) và G3 (khách chọn dịch vụ thêm khi gửi yêu cầu). Dạng lỗi chung và mã trạng thái: xem [README.md](README.md).

Mọi endpoint `GET` ở file này là **public**: không cần token, gửi token cũng không sao. Chỉ `PATCH /api/packages/:id` (admin) đổi được dữ liệu.

**Mock:**
- Khi `MOCK_MODE=empty`, mọi list là `[]`: `services`, `extras`, `samples`, `reviews`. Nếu vẫn có service nào được trả về thì `packages` của nó cũng là `[]`. Front-end phải có trạng thái rỗng cho từng list.
- Khi `MOCK_MODE=error`, mọi endpoint ở đây trả `500 SERVER_ERROR` (xem README).

## Đối tượng `service`

| Field | Kiểu | Ghi chú |
|---|---|---|
| `id` | string | `svc-ky-yeu`… |
| `name` | string | Tên dịch vụ |
| `description` | string | 1–2 câu mô tả |
| `fromPrice` | integer | Giá thấp nhất trong các gói, đơn vị đồng |
| `priceUnit` | string | `"người"` hoặc `"gói"`. Front-end hiện `Từ 350.000đ/người` |
| `packages` | package[] | Các gói của dịch vụ, giá tăng dần |

## Đối tượng `package`

| Field | Kiểu | Ghi chú |
|---|---|---|
| `id` | string | `pkg-tn-premium`… |
| `name` | string | Tên gói. Có tên dài, front-end phải cho xuống dòng |
| `description` | string | Buổi chụp diễn ra thế nào, hợp với ai. Có thể có dấu xuống dòng |
| `price` | integer | Đơn vị đồng, tính theo `priceUnit` của service chứa nó |
| `durationMinutes` | integer | Thời lượng chụp, phút |
| `editedPhotos` | integer | Số ảnh được chỉnh sửa |
| `includes` | string[] | Những gì có trong gói |

## Đối tượng `extra`

| Field | Kiểu | Ghi chú |
|---|---|---|
| `id` | string | `ex-makeup`… |
| `name` | string | Tên dịch vụ thêm |
| `price` | integer | Đơn vị đồng |
| `durationMinutes` | integer | Thời gian cộng thêm vào lịch, phút. `0` nếu không chiếm thời gian |
| `description` | string | Mô tả ngắn |

## Đối tượng `sample`

| Field | Kiểu | Ghi chú |
|---|---|---|
| `id` | string | `smp-1`… |
| `serviceId` | string | Id của service |
| `title` | string | Tiêu đề ảnh |
| `imageUrl` | string | `/api/files/samples/<id>.jpg`. Ảnh có giấy phép, không nhận ra mặt; nguồn ở `PROTOTYPE.md` mục 7 |
| `alt` | string | Mô tả ảnh cho trình đọc màn hình |

## Đối tượng `review`

| Field | Kiểu | Ghi chú |
|---|---|---|
| `id` | string | `rv-1`… |
| `authorName` | string | Chỉ tên gọi, không có họ đầy đủ |
| `serviceId` | string | Id của service khách đã dùng |
| `rating` | integer | 1–5 |
| `text` | string | Nội dung đánh giá |
| `createdAt` | string | Thời điểm ISO 8601, `+07:00` |

## Dữ liệu của mock

Các id và giá dưới đây được file khác dùng (vd. `pkg-tn-premium`, `ex-makeup` trong `03-conversations.md`). Không đổi.

| Service | Gói | Giá | Phút | Ảnh chỉnh |
|---|---|---|---|---|
| `svc-ky-yeu` "Kỷ yếu lớp", từ 350000/người | `pkg-ky-yeu-lop` "Gói Kỷ yếu lớp" | 350000 | 180 | 5 |
| | `pkg-ky-yeu-tron-ngay` "Gói Kỷ yếu lớp ngoại cảnh trọn ngày kèm quay phim flycam và album in bìa cứng" | 650000 | 480 | 10 |
| `svc-tot-nghiep` "Tốt nghiệp", từ 1800000/gói | `pkg-tn-premium` "Gói Tốt nghiệp Premium" | 1800000 | 120 | 30 |
| | `pkg-tn-gia-dinh` "Gói Tốt nghiệp cùng gia đình" | 2500000 | 180 | 45 |
| `svc-chan-dung` "Chân dung/CV", từ 690000/gói | `pkg-cv-co-ban` "Gói Chân dung CV cơ bản" | 690000 | 45 | 5 |
| | `pkg-cv-nang-cao` "Gói Chân dung cá nhân nâng cao" | 1200000 | 90 | 12 |

| Extra | Giá | Phút |
|---|---|---|
| `ex-makeup` "Makeup" | 300000 | 60 |
| `ex-costume` "Thuê trang phục" | 150000 | 0 |

Ảnh mẫu: `smp-1`, `smp-2` (`svc-ky-yeu`), `smp-3`, `smp-4` (`svc-tot-nghiep`), `smp-5` (`svc-chan-dung`). Đánh giá: `rv-1`, `rv-2`, `rv-3`.

---

## `GET /api/services`

Danh sách dịch vụ của studio, mỗi dịch vụ kèm các gói. Thứ tự: `svc-ky-yeu`, `svc-tot-nghiep`, `svc-chan-dung`.

- **Vai trò:** public (không cần token).
- **Query, body:** không có.

**200 OK**: `{"services": service[]}`

**Lỗi**
- Không có lỗi riêng. `500 SERVER_ERROR` chỉ khi `MOCK_MODE=error`.

### Ví dụ: xem danh sách dịch vụ

```http
GET /api/services
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"services": [{"id": "svc-ky-yeu", "name": "Kỷ yếu lớp", "description": "Chụp kỷ yếu cho cả lớp tại trường hoặc ngoại cảnh, giá tính theo từng người.", "fromPrice": 350000, "priceUnit": "người", "packages": [{"id": "pkg-ky-yeu-lop", "name": "Gói Kỷ yếu lớp", "description": "Dành cho lớp muốn có cả ảnh tập thể lẫn ảnh riêng trong một buổi 3 tiếng. Cả lớp chụp chung trước, sau đó từng nhóm và từng bạn lần lượt chụp cá nhân. Chụp xong, lớp xem ảnh preview trên web và chọn ảnh muốn chỉnh sửa; ảnh gốc gửi qua link tải.", "price": 350000, "durationMinutes": 180, "editedPhotos": 5, "includes": ["Chụp tập thể và cá nhân", "1 nhiếp ảnh gia cho 30 người", "Ảnh gốc qua link tải"]}, {"id": "pkg-ky-yeu-tron-ngay", "name": "Gói Kỷ yếu lớp ngoại cảnh trọn ngày kèm quay phim flycam và album in bìa cứng", "description": "Dành cho lớp muốn đi ngoại cảnh trọn một ngày. Ê-kíp theo lớp suốt 8 tiếng để chụp tập thể, chụp nhóm và quay phim flycam. Lớp chọn ảnh trên web, studio chỉnh sửa rồi in thành album bìa cứng.", "price": 650000, "durationMinutes": 480, "editedPhotos": 10, "includes": ["Chụp ngoại cảnh trọn ngày", "Quay phim flycam", "Album in bìa cứng"]}]}, {"id": "svc-tot-nghiep", "name": "Tốt nghiệp", "description": "Chụp ảnh tốt nghiệp cá nhân hoặc cùng gia đình, có thể thêm makeup.", "fromPrice": 1800000, "priceUnit": "gói", "packages": [{"id": "pkg-tn-premium", "name": "Gói Tốt nghiệp Premium", "description": "Dành cho bạn muốn một bộ ảnh tốt nghiệp cá nhân chỉn chu trong 2 tiếng. Bạn mặc áo cử nhân, chụp chân dung tại studio và chụp ở khuôn viên trường. Sau buổi chụp, bạn xem ảnh preview trên web và chọn tối đa 30 ảnh để studio chỉnh sửa.", "price": 1800000, "durationMinutes": 120, "editedPhotos": 30, "includes": ["Chụp tại studio và khuôn viên trường", "Áo cử nhân", "30 ảnh chỉnh sửa"]}, …]}, …]}
```

---

## `GET /api/extras`

Dịch vụ thêm khách có thể chọn khi gửi yêu cầu đặt lịch (G3). Thứ tự: `ex-makeup`, `ex-costume`.

- **Vai trò:** public (không cần token).
- **Query, body:** không có.

**200 OK**: `{"extras": extra[]}`

**Lỗi**
- Không có lỗi riêng. `500 SERVER_ERROR` chỉ khi `MOCK_MODE=error`.

### Ví dụ: xem dịch vụ thêm

```http
GET /api/extras
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"extras": [{"id": "ex-makeup", "name": "Makeup", "price": 300000, "durationMinutes": 60, "description": "Trang điểm trước buổi chụp, làm trước giờ chụp 60 phút."}, {"id": "ex-costume", "name": "Thuê trang phục", "price": 150000, "durationMinutes": 0, "description": "Thuê áo dài hoặc vest tại studio cho buổi chụp."}]}
```

---

## `GET /api/samples`

Ảnh mẫu (portfolio), có thể lọc theo dịch vụ. Thứ tự theo `id`.

- **Vai trò:** public (không cần token).
- **Body:** không có.

**Query**

| Tham số | Kiểu | Bắt buộc | Giới hạn |
|---|---|---|---|
| `serviceId` | string | không | Nếu có: phải là id của một service (`svc-ky-yeu`, `svc-tot-nghiep`, `svc-chan-dung`). Bỏ trống hoặc không gửi thì trả mọi ảnh mẫu |

**200 OK**: `{"samples": sample[]}`. Có `serviceId` thì chỉ gồm ảnh của service đó.

**Lỗi**
- `400 VALIDATION`: `serviceId` không ứng với service nào, thông báo trong `fields.serviceId`.

### Ví dụ: mọi ảnh mẫu

```http
GET /api/samples
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"samples": [{"id": "smp-1", "serviceId": "svc-ky-yeu", "title": "Nhóm bạn ngày tốt nghiệp", "imageUrl": "/api/files/samples/smp-1.jpg", "alt": "Bốn tân cử nhân áo xanh khoác tay nhau, nhìn từ sau lưng, hai bạn giơ cao mũ"}, …]}
```

### Ví dụ: lọc theo dịch vụ Tốt nghiệp

```http
GET /api/samples?serviceId=svc-tot-nghiep
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"samples": [{"id": "smp-3", "serviceId": "svc-tot-nghiep", "title": "Tốt nghiệp giữa rừng xanh", "imageUrl": "/api/files/samples/smp-3.jpg", "alt": "Tân cử nhân đội mũ, nhìn từ sau lưng, trước con đường trong rừng cây"}, {"id": "smp-4", "serviceId": "svc-tot-nghiep", "title": "Hoa và bằng tốt nghiệp", "imageUrl": "/api/files/samples/smp-4.jpg", "alt": "Hai người đứng cạnh nhau, tay cầm bó hoa và cuộn bằng"}]}
```

### Ví dụ: `serviceId` không tồn tại

```http
GET /api/samples?serviceId=svc-khong-co
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Dữ liệu chưa hợp lệ.", "fields": {"serviceId": "Không có dịch vụ này."}}}
```

---

## `GET /api/reviews`

Đánh giá của khách hàng trước. Thứ tự: mới nhất trước (`createdAt` giảm dần).

- **Vai trò:** public (không cần token).
- **Query, body:** không có.

**200 OK**: `{"reviews": review[]}`

**Lỗi**
- Không có lỗi riêng. `500 SERVER_ERROR` chỉ khi `MOCK_MODE=error`.

### Ví dụ: xem đánh giá

```http
GET /api/reviews
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"reviews": [{"id": "rv-1", "authorName": "Minh Anh", "serviceId": "svc-tot-nghiep", "rating": 5, "text": "Ekip dễ thương, makeup nhẹ nhàng, ảnh trả đúng hẹn.", "createdAt": "2026-09-20T18:30:00+07:00"}, …]}
```

---

## `PATCH /api/packages/:id`

Quản lý sửa một gói có sẵn: tên, mô tả, giá, thời lượng, số ảnh, những gì có trong gói (PA#6). Không thêm hay xóa gói.

- **Vai trò:** admin.
- **Booking đã tạo không đổi:** booking giữ giá, tên gói, thời lượng và số ảnh lúc được tạo ([05-bookings.md](05-bookings.md)).
- **Mock (PA#3):** không có endpoint này.

**Body** (`application/json`): ít nhất một field; field không gửi thì giữ nguyên

| Field | Kiểu | Bắt buộc | Giới hạn |
|---|---|---|---|
| `name` | string | không | 2–100 ký tự, sau khi bỏ khoảng trắng hai đầu |
| `description` | string | không | 10–600 ký tự, sau khi bỏ khoảng trắng hai đầu; được xuống dòng |
| `price` | integer | không | 20.000–10.000.000 đồng (cọc 30% phải đủ mức tối thiểu 5.000đ của VNPay) |
| `durationMinutes` | integer | không | 30–600 |
| `editedPhotos` | integer | không | 1–200 |
| `includes` | string[] | không | 1–10 dòng, mỗi dòng 1–100 ký tự |

**200 OK**: `{"package": package}`

**Lỗi** (thứ tự kiểm tra: 401 → 403 → 404 → 400)
- `400 VALIDATION`: mỗi field sai một thông báo; không gửi field nào thì `fields.body`.
- `401 UNAUTHENTICATED`, `403 FORBIDDEN`: thiếu token, hoặc không phải admin.
- `404 NOT_FOUND`: không có gói này.

### Ví dụ: Linh sửa giá

```http
PATCH /api/packages/pkg-tn-premium
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"price": 20000}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Chỉ admin mới sửa được gói chụp."}}
```

### Ví dụ: giá quá thấp

```http
PATCH /api/packages/pkg-tn-premium
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"price": 0}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Dữ liệu chưa hợp lệ.", "fields": {"price": "Giá từ 20.000đ đến 10.000.000đ, là số nguyên."}}}
```

### Ví dụ: Thảo đổi giá gói chân dung cơ bản

```http
PATCH /api/packages/pkg-cv-co-ban
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"price": 720000}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"package": {"id": "pkg-cv-co-ban", "name": "Gói Chân dung CV cơ bản", "description": "Dành cho bạn cần ảnh gọn gàng cho CV, hồ sơ xin việc hoặc LinkedIn. Buổi chụp 45 phút trên phông nền studio, có người hướng dẫn tạo dáng nên bạn không cần quen chụp ảnh. Bạn chọn tối đa 5 ảnh để studio chỉnh sửa.", "price": 720000, "durationMinutes": 45, "editedPhotos": 5, "includes": ["Phông nền studio", "Hướng dẫn tạo dáng", "5 ảnh chỉnh sửa"]}}
```

## Changes

- 26/11/2026 — Tạo file. Chưa có front-end nào gọi tới.
- 25/12/2026 — `imageUrl` của ảnh mẫu đổi từ `.svg` sang `.jpg`; `title` và `alt` tả đúng ảnh mới. Lý do: trang chủ dùng ảnh thật có giấy phép thay hình minh họa. Đường dẫn `.svg` cũ vẫn chạy.
- 28/12/2026 — PA#6 (Dự): thêm `PATCH /api/packages/:id` để quản lý sửa gói và giá trên web; trước đó phải sửa dữ liệu seed.
- 28/12/2026 — PA#6 (Dự): `package` thêm `description`, quản lý sửa được, vì khách mới không hình dung được buổi chụp chỉ từ vài gạch đầu dòng. Mock không có field này.
