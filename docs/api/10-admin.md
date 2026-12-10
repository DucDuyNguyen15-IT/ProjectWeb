# Admin — tài khoản admin và cài đặt hệ thống

Bước G11: superadmin xem và tạo tài khoản admin, xem và đổi cài đặt hệ thống (giờ mở cửa, gửi nhắc lịch trước buổi chụp bao lâu). Dạng lỗi chung và mã trạng thái: xem [README.md](README.md). Tên token trong ví dụ (`superadmin`, `thao`, `linh`…): xem [01-auth.md](01-auth.md).

Superadmin không xử lý booking (brief, mục 3). Mọi endpoint trong file này chỉ dành cho superadmin.

## Quy tắc chung

- **Thứ tự kiểm tra:** `401` (token) → `403` (vai trò) → `400` (body) → `409` (e-mail đã dùng).
- **Chỉ superadmin (S4):** admin, nhân viên và khách gọi bất kỳ endpoint nào trong file này đều nhận `403`, kể cả Admin Thảo tạo tài khoản admin hay đổi cài đặt. Không thay đổi gì.
- **Tài khoản admin mới** đăng nhập được ngay bằng `POST /api/auth/login` ([01-auth.md](01-auth.md)) với e-mail và mật khẩu đã tạo, vai trò `admin`. Mật khẩu chỉ được lưu dạng băm (bcryptjs), không bao giờ được trả về.
- **Vai trò không lấy từ body:** tài khoản tạo ở đây luôn là `admin`. Field `role` (hay field lạ khác) trong body bị bỏ qua, không lưu.
- **Id mới** cấp tuần tự sau seed: `u-admin-1`, `u-admin-2`…
- **E-mail** so sánh không phân biệt hoa thường, sau khi bỏ khoảng trắng hai đầu; lưu ở dạng chữ thường. E-mail đã dùng cho bất kỳ tài khoản nào (khách, nhân viên, admin) thì không tạo được.
- **Cài đặt hệ thống** có một bản duy nhất.
  - `reminderHoursBefore` áp dụng cho nhắc lịch tạo sau khi đổi ([07-reminders.md](07-reminders.md)).
  - `openingHours`: server lưu và trả lại giờ mở cửa mới. Việc các kiểm tra giờ của [03-conversations.md](03-conversations.md) và [04-schedule.md](04-schedule.md) có dùng giờ mới hay không do hai file đó quy định.

## Trạng thái seed mà các ví dụ dùng

Mỗi file contract chạy trên một seed mới (`npm run seed`). Các ví dụ không cần trạng thái nào khác.


- Một tài khoản admin: Thảo (`u-thao`, `thao@gradstudio.test`).
- Cài đặt: mở cửa 08:00–20:00, nhắc trước 24 giờ, cập nhật lần cuối `2026-09-01T08:00:00+07:00`.

## Đối tượng `admin`

| Field | Kiểu | Ghi chú |
|---|---|---|
| `id` | string | `u-thao`, `u-admin-1`… (cùng id với tài khoản đăng nhập) |
| `name` | string | Tên hiển thị |
| `email` | string | E-mail đăng nhập |
| `role` | string | Luôn là `"admin"` |
| `createdAt` | string | Thời điểm tạo |

## Đối tượng `settings`

| Field | Kiểu | Ghi chú |
|---|---|---|
| `openingHours` | object | `{open, close}`, `HH:mm`, vd. `{"open": "08:00", "close": "20:00"}` |
| `reminderHoursBefore` | integer | Gửi nhắc lịch trước mốc sớm nhất bao nhiêu giờ |
| `updatedAt` | string | Thời điểm đổi gần nhất |

---

## `GET /api/admins`

Danh sách tài khoản admin, theo thứ tự tạo (cũ trước).

- **Vai trò:** superadmin.

**200 OK**: `{"admins": [admin, …]}`

**Lỗi**
- `401 UNAUTHENTICATED`: thiếu token hoặc token không hợp lệ.
- `403 FORBIDDEN`: vai trò không phải superadmin.

### Ví dụ: superadmin xem danh sách admin

```http
GET /api/admins
Authorization: Bearer {{token:superadmin}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"admins": [
  {"id": "u-thao", "name": "Thảo", "email": "thao@gradstudio.test", "role": "admin", "createdAt": "2026-09-01T08:00:00+07:00"}
]}
```

### Ví dụ: admin xem danh sách admin

```http
GET /api/admins
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Chỉ superadmin mới quản lý được tài khoản admin."}}
```

---

## `POST /api/admins`

Superadmin tạo tài khoản admin mới.

- **Vai trò:** superadmin.

**Body** (`application/json`)

| Field | Kiểu | Bắt buộc | Giới hạn |
|---|---|---|---|
| `name` | string | có | 2–100 ký tự, sau khi bỏ khoảng trắng hai đầu |
| `email` | string | có | 3–254 ký tự, có dạng `tên@miền`, chưa được tài khoản nào dùng |
| `password` | string | có | 8–128 ký tự |

Field khác (`role`, `id`…) bị bỏ qua.

**201 Created**: `{"admin": admin}`

**Lỗi**
- `400 VALIDATION`: mỗi field sai một thông báo trong `fields`.
- `401 UNAUTHENTICATED`: thiếu token hoặc token không hợp lệ.
- `403 FORBIDDEN`: vai trò không phải superadmin.
- `409 CONFLICT`: e-mail đã được dùng.

### Ví dụ: Admin Thảo tạo tài khoản admin (S4)

```http
POST /api/admins
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"name": "Lê Minh Châu", "email": "chau@gradstudio.test", "password": "chau-demo-2026"}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Chỉ superadmin mới tạo được tài khoản admin."}}
```

### Ví dụ: body sai

```http
POST /api/admins
Authorization: Bearer {{token:superadmin}}
Content-Type: application/json

{"name": "C", "email": "chau-gradstudio", "password": "123"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Dữ liệu chưa hợp lệ.", "fields": {"name": "Tên từ 2 đến 100 ký tự.", "email": "E-mail chưa đúng dạng.", "password": "Mật khẩu từ 8 đến 128 ký tự."}}}
```

### Ví dụ: tạo admin Châu, body gửi kèm role superadmin

`role` trong body bị bỏ qua: tài khoản mới là `admin`.

```http
POST /api/admins
Authorization: Bearer {{token:superadmin}}
Content-Type: application/json

{"name": "Lê Minh Châu", "email": "chau@gradstudio.test", "password": "chau-demo-2026", "role": "superadmin"}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"admin": {"id": "u-admin-1", "name": "Lê Minh Châu", "email": "chau@gradstudio.test", "role": "admin", "createdAt": "…"}}
```

### Ví dụ: e-mail đã có người dùng

```http
POST /api/admins
Authorization: Bearer {{token:superadmin}}
Content-Type: application/json

{"name": "Thảo 2", "email": "THAO@gradstudio.test", "password": "thao-demo-2026"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "E-mail thao@gradstudio.test đã được dùng."}}
```

---

## `GET /api/settings`

Cài đặt hệ thống hiện tại.

- **Vai trò:** superadmin.

**200 OK**: `{"settings": settings}`

**Lỗi**
- `401 UNAUTHENTICATED`: thiếu token hoặc token không hợp lệ.
- `403 FORBIDDEN`: vai trò không phải superadmin.

### Ví dụ: superadmin xem cài đặt

```http
GET /api/settings
Authorization: Bearer {{token:superadmin}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"settings": {"openingHours": {"open": "08:00", "close": "20:00"}, "reminderHoursBefore": 24, "updatedAt": "2026-09-01T08:00:00+07:00"}}
```

### Ví dụ: không có token

```http
GET /api/settings
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHENTICATED", "message": "Bạn cần đăng nhập."}}
```

---

## `PUT /api/settings`

Superadmin đổi cài đặt hệ thống. Gửi đủ cả hai field.

- **Vai trò:** superadmin.

**Body** (`application/json`)

| Field | Kiểu | Bắt buộc | Giới hạn |
|---|---|---|---|
| `openingHours` | object | có | |
| `openingHours.open` | string | có | `HH:mm`, từ 05:00 |
| `openingHours.close` | string | có | `HH:mm`, sau `openingHours.open` ít nhất 4 giờ, tới 23:00 |
| `reminderHoursBefore` | integer | có | 1–168 (tối đa 7 ngày) |

**200 OK**: `{"settings": settings}` sau khi lưu.

**Lỗi**
- `400 VALIDATION`: mỗi field sai một thông báo trong `fields`, khóa viết có dấu chấm (`"openingHours.close"`).
- `401 UNAUTHENTICATED`: thiếu token hoặc token không hợp lệ.
- `403 FORBIDDEN`: vai trò không phải superadmin.

### Ví dụ: cài đặt sai

```http
PUT /api/settings
Authorization: Bearer {{token:superadmin}}
Content-Type: application/json

{"openingHours": {"open": "09:00", "close": "08:00"}, "reminderHoursBefore": 0}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Dữ liệu chưa hợp lệ.", "fields": {"openingHours.close": "Giờ đóng cửa phải sau giờ mở cửa ít nhất 4 giờ.", "reminderHoursBefore": "Số giờ nhắc trước phải là số nguyên từ 1 đến 168."}}}
```

### Ví dụ: admin đổi cài đặt

```http
PUT /api/settings
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"openingHours": {"open": "08:00", "close": "20:00"}, "reminderHoursBefore": 48}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Chỉ superadmin mới đổi được cài đặt hệ thống."}}
```

### Ví dụ: superadmin cho nhắc lịch trước 48 giờ

```http
PUT /api/settings
Authorization: Bearer {{token:superadmin}}
Content-Type: application/json

{"openingHours": {"open": "08:00", "close": "20:00"}, "reminderHoursBefore": 48}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"settings": {"openingHours": {"open": "08:00", "close": "20:00"}, "reminderHoursBefore": 48, "updatedAt": "…"}}
```

## Changes

- 10/12/2026 — PA#4: nêu rõ rule của rubric PA#4. Mục *Dữ liệu khởi đầu của mock* đổi thành *Trạng thái seed mà các ví dụ dùng* (file đã chạy được một mình trên seed mới). S4: thêm câu "chỉ superadmin" và ví dụ Admin Thảo tạo tài khoản admin → `403` (ví dụ Thảo đổi cài đặt đã có). Vai trò không lấy từ body: `role` bị bỏ qua, ví dụ tạo Châu gửi kèm `"role": "superadmin"` vẫn ra `admin`. Mật khẩu lưu dạng băm. Bỏ câu hứa sửa 03, 04 về giờ mở cửa (hai file đó của người khác quyết định) và dòng `MOCK_MODE`.
