# Files — ảnh minh họa

Ảnh mà các field `imageUrl` / `url` ở [02-catalog.md](02-catalog.md) (ảnh mẫu) và [09-gallery.md](09-gallery.md) (ảnh preview) trỏ tới. Front-end chỉ đặt URL đó vào `<img src>`, không tự ghép đường dẫn. Dạng lỗi chung và mã trạng thái: xem [README.md](README.md).

Ảnh là hình minh họa SVG (không có ảnh người thật). Câu trả lời thành công **không phải JSON**: `Content-Type: image/svg+xml`, body là file SVG.

- **Vai trò:** public (không cần token), vì thẻ `<img>` không gửi được header `Authorization`.
- **Mock:** `MOCK_MODE=error` trả `500 SERVER_ERROR` như mọi endpoint khác; front-end luôn có `alt` cho ảnh. `MOCK_MODE=empty` không đổi gì (không phải list).

---

## `GET /api/files/samples/:file`

Ảnh mẫu của trang chủ (G1). `:file` là `<id ảnh mẫu>.svg`, ví dụ `smp-1.svg`.

- **Vai trò:** public.
- **Path:** `file` (string, bắt buộc) — `id` của một ảnh mẫu trong `GET /api/samples`, thêm `.svg`.
- **Thành công:** `200`, `Content-Type: image/svg+xml`, body là SVG.
- **Lỗi:** `404 NOT_FOUND` khi không có ảnh mẫu với id đó.

```http
GET /api/files/samples/smp-1.svg
```

```http
HTTP/1.1 200 OK
Content-Type: image/svg+xml
```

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

Ảnh preview của một booking (G8, G9). `:file` là `<id ảnh>.svg`, ví dụ `ph-1.svg`.

- **Vai trò:** public.
- **Path:** `file` (string, bắt buộc) — `id` của một ảnh trong `photos` của `GET /api/bookings/:id/gallery`, thêm `.svg`.
- **Thành công:** `200`, `Content-Type: image/svg+xml`, body là SVG.
- **Lỗi:** `404 NOT_FOUND` khi không có ảnh với id đó.

```http
GET /api/files/previews/ph-1.svg
```

```http
HTTP/1.1 200 OK
Content-Type: image/svg+xml
```

```http
GET /api/files/previews/khong-co.svg
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không có ảnh này."}}
```

## Changes

- 02/12/2026 — Tạo file. Hai endpoint này mock đã phục vụ và front-end đã dùng (qua `imageUrl` / `url`) từ trước, nhưng chỉ được nhắc trong phần Quy ước của README, chưa có dòng trong bảng endpoint. Ghi lại cho đủ, không đổi hành vi của mock.
