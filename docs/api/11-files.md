# Files — ảnh mẫu và ảnh preview

Ảnh mà các field `imageUrl` / `url` ở [02-catalog.md](02-catalog.md) (ảnh mẫu), [08-jobs.md](08-jobs.md) và [09-gallery.md](09-gallery.md) (ảnh preview) trỏ tới. Front-end không tự ghép đường dẫn. Dạng lỗi chung và mã trạng thái: xem [README.md](README.md). Tên token trong ví dụ (`linh`, `customer2`, `tuan`, `staff3`…): xem [01-auth.md](01-auth.md).

Câu trả lời thành công **không phải JSON**: body là file ảnh. Lỗi vẫn trả JSON theo dạng lỗi chung.

## Trạng thái seed mà các ví dụ dùng

Mỗi file contract chạy trên một seed mới (`npm run seed`).

- Ảnh mẫu `smp-1` … của `GET /api/samples` ([02-catalog.md](02-catalog.md)): ảnh JPEG có giấy phép, nằm trong mã nguồn server; hình minh họa SVG cũ cùng id vẫn mở được (không phải file người dùng tải lên).
- Ảnh preview: GS-1023 (Linh) có `ph-1` … `ph-36`, GS-1021 (Linh) có `ph-37` … `ph-40`. Đều là PNG minh họa (không có người thật), do Tuấn tải lên, seed chép vào `UPLOAD_DIR`.
- Tuấn chụp cả GS-1021 và GS-1023. Mai và Hà (`staff3`) không được giao hai booking này. Hồ Gia Bảo (`customer2`) là khách khác.

## Quy tắc chung

- **Mọi câu trả lời ảnh** có `X-Content-Type-Options: nosniff`, và `Content-Type` là kiểu ảnh: `image/jpeg` (`.jpg`) hoặc `image/svg+xml` (`.svg`) cho ảnh mẫu; với ảnh preview là kiểu server đã nhận diện từ byte đầu của file khi tải lên (`image/jpeg`, `image/png`, `image/webp`). Không bao giờ trả `text/html` (S5).
- **`:file` chỉ nhận đúng dạng id server cấp** (ảnh mẫu `smp-<số>.jpg` hoặc `smp-<số>.svg`, ảnh preview `ph-<số>`), tối đa 30 ký tự. Giá trị khác (có `/`, `..`, `%2F`, đuôi lạ…) → `404`, server không dùng nó để tìm file trên đĩa. File trên đĩa được tìm qua bản ghi trong database, không ghép từ `:file`.

---

## `GET /api/files/samples/:file`

Ảnh mẫu của trang chủ (G1). `:file` là `<id ảnh mẫu>.jpg`, ví dụ `smp-1.jpg`. Dạng `.svg` trả hình minh họa cũ.

- **Vai trò:** public (không cần token): ảnh mẫu là ảnh công khai của trang chủ, front-end đặt URL vào `<img src>`.
- **Path:** `file` (string, bắt buộc) — `id` của một ảnh mẫu trong `GET /api/samples`, thêm `.jpg` hoặc `.svg`.
- **Thành công:** `200`, `Content-Type: image/jpeg` (với `.svg`: `image/svg+xml`), `X-Content-Type-Options: nosniff`, body là ảnh.
- **Lỗi:** `404 NOT_FOUND` khi `:file` sai dạng, không có ảnh mẫu với id đó, hoặc ảnh mẫu chưa có file JPEG.

### Ví dụ: ảnh mẫu smp-1

```http
GET /api/files/samples/smp-1.jpg
```

```http
HTTP/1.1 200 OK
Content-Type: image/jpeg
X-Content-Type-Options: nosniff
```

### Ví dụ: ảnh mẫu không tồn tại

```http
GET /api/files/samples/khong-co.svg
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không có ảnh này."}}
```

---

## `GET /api/files/previews/:file`

Ảnh preview của một booking (G8, G9). `:file` là id ảnh, ví dụ `ph-1`, đúng như `photo.url` của [08-jobs.md](08-jobs.md).

Ảnh preview **cần token** (S4). Front-end tải ảnh bằng `fetch` qua `src/api/` (cookie phiên tự đi kèm) để biết khi nào phiên hết hạn và cho **Thử lại**, rồi hiện từ blob (`URL.createObjectURL`). Không dùng URL có chữ ký hay token trên URL.

- **Vai trò:** customer (chỉ ảnh của booking của mình), admin, staff (chỉ ảnh của booking mình được giao một việc).
- **Path:** `file` (string, bắt buộc) — `ph-<số>`, tối đa 30 ký tự.
- **Thứ tự kiểm tra:** `401` (token) → `403` (vai trò `superadmin`) → `404` (`:file` sai dạng, hoặc không có ảnh với id đó) → `403` (ảnh của booking không phải của người gọi).
- **Thành công:** `200`, `Content-Type` là kiểu ảnh đã nhận diện, `X-Content-Type-Options: nosniff`, `Cache-Control: private, no-store`, body là file ảnh.

**Lỗi**
- `401 UNAUTHENTICATED`: thiếu token hoặc token không hợp lệ.
- `403 FORBIDDEN`: vai trò `superadmin`; khách mở ảnh của booking khách khác; nhân viên mở ảnh của booking không được giao.
- `404 NOT_FOUND`: `:file` sai dạng hoặc không có ảnh với id đó.

### Ví dụ: Linh mở ảnh ph-1 của GS-1023

```http
GET /api/files/previews/ph-1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: image/png
X-Content-Type-Options: nosniff
```

### Ví dụ: Tuấn mở ảnh ph-37 của GS-1021 mình đã chụp

```http
GET /api/files/previews/ph-37
Authorization: Bearer {{token:tuan}}
```

```http
HTTP/1.1 200 OK
Content-Type: image/png
X-Content-Type-Options: nosniff
```

### Ví dụ: mở ảnh preview không có token (S4)

```http
GET /api/files/previews/ph-1
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHENTICATED", "message": "Bạn cần đăng nhập."}}
```

### Ví dụ: customer2 mở ảnh preview của Linh (S4)

```http
GET /api/files/previews/ph-1
Authorization: Bearer {{token:customer2}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Bạn không có quyền xem ảnh này."}}
```

### Ví dụ: staff3 mở ảnh preview của booking không được giao (S4)

```http
GET /api/files/previews/ph-1
Authorization: Bearer {{token:staff3}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Bạn không có quyền xem ảnh này."}}
```

### Ví dụ: đường dẫn kiểu cũ có đuôi .svg

```http
GET /api/files/previews/ph-1.svg
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không có ảnh này."}}
```

### Ví dụ: tên file có ../ (S5)

```http
GET /api/files/previews/..%2F..%2Fpackage.json
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không có ảnh này."}}
```

### Ví dụ: ảnh không tồn tại

```http
GET /api/files/previews/ph-999
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không có ảnh này."}}
```

## Changes

- 02/12/2026 — Tạo file. Hai endpoint này mock đã phục vụ và front-end đã dùng (qua `imageUrl` / `url`) từ trước, nhưng chỉ được nhắc trong phần Quy ước của README, chưa có dòng trong bảng endpoint. Ghi lại cho đủ, không đổi hành vi của mock.
- 10/12/2026 — PA#4: rubric S4 yêu cầu ảnh preview chỉ người được phép mới mở được (không token, hay `customer2`, → `403`/`404`), S5 yêu cầu file tải lên luôn được trả với kiểu ảnh, không bao giờ là HTML.
  - `GET /api/files/previews/:file` không còn public: cần token; khách của booking, admin, nhân viên được giao mới mở được. Front-end tải bằng `fetch` + blob thay cho `<img src>` trực tiếp (URL có chữ ký bị loại vì request không token mang URL đó vẫn mở được).
  - `:file` đổi từ `ph-1.svg` thành `ph-1`; ảnh preview là JPEG/PNG/WebP, `Content-Type` theo loại đã nhận diện khi tải lên; thêm `X-Content-Type-Options: nosniff` và `Cache-Control: private, no-store`. `:file` chỉ nhận đúng dạng id, chặn `../`.
  - Thêm mục *Trạng thái seed mà các ví dụ dùng*, bỏ dòng `MOCK_MODE`. Ảnh mẫu giữ public SVG.
- 25/12/2026 — `GET /api/files/samples/:file` nhận thêm `smp-<số>.jpg` và trả `image/jpeg`; `.svg` giữ nguyên. Lý do: xem `## Changes` của [02-catalog.md](02-catalog.md).
- 28/12/2026 — PA#6 (Dự): front-end tải ảnh bằng cookie phiên thay cho `Authorization: Bearer` (01). Quyền xem không đổi.
