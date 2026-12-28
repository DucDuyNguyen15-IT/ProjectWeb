# Auth — đăng nhập, đăng ký và người dùng hiện tại

Bước G2. Dạng lỗi chung và mã trạng thái: xem [README.md](README.md).

Tài khoản demo (e-mail, mật khẩu, tên dùng trong ví dụ) nằm trong bảng *Demo accounts* của `FRONTEND.md` và `BACKEND.md`.

| Tên trong ví dụ | Id | Vai trò |
|---|---|---|
| `linh` | `u-linh` | `customer` |
| `thao` | `u-thao` | `admin` |
| `mai` | `u-mai` | `staff` |
| `tuan` | `u-tuan` | `staff` |
| `superadmin` | `u-superadmin` | `superadmin` |
| `customer2` | `u-giabao` (Hồ Gia Bảo, chủ GS-1022) | `customer` |
| `staff3` | `u-ha` (Hà, không được giao GS-1024) | `staff` |

## Đối tượng `user`

| Field | Kiểu | Ghi chú |
|---|---|---|
| `id` | string | `u-linh`… |
| `name` | string | Tên hiển thị |
| `role` | string | `customer` · `admin` · `staff` · `superadmin` |

## Cookie phiên (PA#6)

Đăng nhập, đăng ký, đổi và đặt lại mật khẩu thành công đều mở một phiên mới và đặt hai cookie:

```text
Set-Cookie: gradstudio_access=<JWT>; Max-Age=900; Path=/api; HttpOnly; SameSite=Strict
Set-Cookie: gradstudio_refresh=<chuỗi ngẫu nhiên>; Max-Age=604800; Path=/api/auth; HttpOnly; SameSite=Strict
```

- **Access token** sống 15 phút, đi kèm mọi request. Hết hạn thì request nhận `401`; front-end gọi `POST /api/auth/refresh` một lần rồi gửi lại request đó.
- **Refresh token** chỉ gửi tới `/api/auth`. Mỗi token chỉ đổi được **một lần**. Phiên hết hạn sau 7 ngày không dùng, và lâu nhất là 30 ngày. Server chỉ lưu bản băm SHA-256.
- `HttpOnly`: JavaScript của trang không đọc được cả hai. Request có header `Origin` (gửi từ một trang web) thì body **không có** field `token`.
- `Secure` được thêm khi người dùng mở trang bằng HTTPS.
- **Chống CSRF:** với method khác `GET`/`HEAD`, server chỉ nhận cookie khi header `Origin` trùng với địa chỉ của trang. `Origin` thiếu hoặc khác thì coi như không có cookie (`401`).
- Request có `Authorization` thì chỉ xét header đó, bỏ qua cookie.
- Đăng xuất, đổi mật khẩu hay phát hiện refresh token bị dùng lại đều hủy phiên ở server: access token của phiên đó cũng hết dùng được ngay.
- Cookie không phân biệt cổng: `localhost:5173` và `localhost:5174` chung một phiên.

---

## `POST /api/auth/login`

Đăng nhập bằng tài khoản demo, nhận token và user.

- **Vai trò:** public (không cần token).
- **Mock:** vẫn trả lời bình thường khi `MOCK_MODE=error`. Token có dạng `token-<user id>`.
- **Server (PA#4):** `token` là JWT HS256 ký bằng `JWT_SECRET`, payload `{sub: user id, role, v, iat, exp}` (`v`: số lần đã đổi mật khẩu; token có `v` cũ bị từ chối), `exp` = 8 giờ sau khi ký. Mật khẩu chỉ lưu dạng băm (bcryptjs). E-mail không có và sai mật khẩu nhận **cùng một** câu trả lời `401`. Field lạ trong body (vd. `role`) bị bỏ qua.

**Body** (`application/json`)

| Field | Kiểu | Bắt buộc | Giới hạn |
|---|---|---|---|
| `email` | string | có | 3–254 ký tự, có `@` |
| `password` | string | có | 1–128 ký tự |

**200 OK**: `{"token": string, "user": user}`, kèm [cookie phiên](#cookie-phiên-pa6)

**Lỗi**
- `400 VALIDATION`: thiếu hoặc sai dạng `email` / `password`, mỗi field một thông báo trong `fields`.
- `401 UNAUTHENTICATED`: e-mail không có trong hệ thống, hoặc sai mật khẩu. Không nói rõ sai cái nào.
- `429 TOO_MANY_REQUESTS`: sai 5 lần liên tiếp với cùng e-mail từ cùng địa chỉ mạng trong 15 phút. Trong lúc bị khóa, mật khẩu đúng cũng nhận `429`. Đăng nhập đúng thì đếm lại từ đầu. Địa chỉ mạng là của người gọi, không phải của proxy đứng trước server.

### Ví dụ: Linh đăng nhập

```http
POST /api/auth/login
Content-Type: application/json

{"email": "linh@gradstudio.test", "password": "linh-demo"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"token": "…", "user": {"id": "u-linh", "name": "Linh", "role": "customer"}}
```

### Ví dụ: Admin Thảo đăng nhập

```http
POST /api/auth/login
Content-Type: application/json

{"email": "thao@gradstudio.test", "password": "thao-demo"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"token": "…", "user": {"id": "u-thao", "name": "Thảo", "role": "admin"}}
```

### Ví dụ: thiếu field

```http
POST /api/auth/login
Content-Type: application/json

{"email": "linh", "password": ""}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Dữ liệu chưa hợp lệ.", "fields": {"email": "E-mail chưa đúng dạng.", "password": "Nhập mật khẩu."}}}
```

### Ví dụ: e-mail không có trong hệ thống

Cùng câu trả lời với sai mật khẩu.

```http
POST /api/auth/login
Content-Type: application/json

{"email": "khong-co@gradstudio.test", "password": "linh-demo"}
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHENTICATED", "message": "E-mail hoặc mật khẩu không đúng."}}
```

### Ví dụ: chuỗi SQL trong e-mail (S1)

```http
POST /api/auth/login
Content-Type: application/json

{"email": "' OR '1'='1'@x.vn", "password": "' OR '1'='1"}
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHENTICATED", "message": "E-mail hoặc mật khẩu không đúng."}}
```

### Ví dụ: body không phải JSON hợp lệ

```http
POST /api/auth/login
Content-Type: application/json

{"email": "linh@gradstudio.test",
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Dữ liệu chưa hợp lệ.", "fields": {"body": "Body không phải JSON hợp lệ."}}}
```

### Ví dụ: sai mật khẩu

```http
POST /api/auth/login
Content-Type: application/json

{"email": "linh@gradstudio.test", "password": "sai-mat-khau"}
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHENTICATED", "message": "E-mail hoặc mật khẩu không đúng."}}
```

---

## `POST /api/auth/refresh`

Đổi refresh token lấy một cặp cookie mới (PA#6).

- **Vai trò:** public (không cần access token). Chỉ dùng cookie `gradstudio_refresh`, và chỉ khi `Origin` trùng với địa chỉ của trang.
- **Mock (PA#3):** không có endpoint này.
- **Phát hiện dùng lại:** refresh token đã đổi rồi mà còn được gửi lên thì có hai người cùng giữ nó. Server hủy cả phiên: cả hai đều phải đăng nhập lại. Trừ 10 giây đầu sau khi đổi, vì hai tab có thể cùng đổi một lúc.

**Body:** không có.

**200 OK**: `{"user": user}`, kèm hai cookie mới.

**Lỗi**: `401 UNAUTHENTICATED` khi không có refresh token, token sai, hết hạn hoặc bị dùng lại; kèm `Set-Cookie` làm cả hai cookie hết hạn.

### Ví dụ: không có cookie

```http
POST /api/auth/refresh
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHENTICATED", "message": "Phiên đăng nhập đã hết hạn."}}
```

---

## `POST /api/auth/logout`

Xóa cookie phiên. Front-end không tự xóa được cookie `HttpOnly` (PA#6).

- **Vai trò:** public (không cần token): phiên đã hết hạn vẫn đăng xuất được.
- **Mock (PA#3):** không có endpoint này.
- Hủy phiên ở server: access token và refresh token của phiên này hết dùng được ngay, kể cả bản đã bị chép đi. Phiên ở thiết bị khác vẫn còn. `Origin` thiếu thì chỉ xóa cookie.

**Body:** không có.

**200 OK**: `{"ok": true}`, kèm `Set-Cookie` làm cả hai cookie hết hạn.

**Lỗi**: `403 FORBIDDEN` khi có header `Origin` khác với địa chỉ của trang.

### Ví dụ: đăng xuất

```http
POST /api/auth/logout
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"ok": true}
```

---

## `POST /api/auth/register/code`

Gửi mã 6 số tới e-mail muốn đăng ký, để biết khách mở được hộp thư đó. Front-end gọi trước `POST /api/auth/register` (PA#6).

- **Vai trò:** public (không cần token).
- **Bật bằng cấu hình:** server có `COGNITO_CLIENT_ID` thì Amazon Cognito gửi mã. Không có thì `verificationToken` là `null`: không gửi mã, đăng ký không cần mã. Các ví dụ dưới đây chạy ở server không bật.
- **Mock (PA#3):** không có endpoint này.

**Body** (`application/json`)

| Field | Kiểu | Bắt buộc | Giới hạn |
|---|---|---|---|
| `email` | string | có | Như `email` của `POST /api/auth/register` |

**200 OK**: `{"verificationToken": string | null}`. Token có hạn 15 phút, gắn với đúng e-mail này, không dùng để đăng nhập được.

**Lỗi**
- `400 VALIDATION`: e-mail sai, thông báo ở `fields.email`.
- `409 CONFLICT`: e-mail đã được dùng, hoặc vừa gửi mã tới e-mail này chưa đủ 60 giây.
- `429 TOO_MANY_REQUESTS`: cùng một địa chỉ mạng đã xin 20 mã trong 24 giờ, tính chung với `POST /api/auth/password/code`.
- `500 SERVER_ERROR`: chưa gửi được mã (dịch vụ gửi mã lỗi hoặc hết lượt trong ngày).

### Ví dụ: server không bật xác minh

```http
POST /api/auth/register/code
Content-Type: application/json

{"email": "binh@gradstudio.test"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"verificationToken": null}
```

### Ví dụ: xin mã cho e-mail đã có người dùng

```http
POST /api/auth/register/code
Content-Type: application/json

{"email": "linh@gradstudio.test"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "E-mail linh@gradstudio.test đã được dùng."}}
```

---

## `POST /api/auth/register`

Khách tự tạo tài khoản, nhận token và user như đăng nhập nên không phải đăng nhập lại (PA#6).

- **Vai trò:** public (không cần token).
- **Vai trò của tài khoản mới luôn là `customer`.** Field `role` (hay field lạ khác) trong body bị bỏ qua. Tài khoản admin chỉ do superadmin tạo ([10-admin.md](10-admin.md)).
- **E-mail** so sánh không phân biệt hoa thường, sau khi bỏ khoảng trắng hai đầu; lưu ở dạng chữ thường. Mật khẩu chỉ lưu dạng băm (bcryptjs), không bao giờ được trả về.
- **Hội thoại:** cùng lúc đó khách có sẵn một hội thoại trống với studio, để nhắn tin được ngay ([03-conversations.md](03-conversations.md)). Admin thấy hội thoại này khi khách gửi tin đầu tiên.
- **Mock (PA#3):** không có endpoint này.

**Body** (`application/json`)

| Field | Kiểu | Bắt buộc | Giới hạn |
|---|---|---|---|
| `name` | string | có | 2–100 ký tự, sau khi bỏ khoảng trắng hai đầu |
| `email` | string | có | 3–254 ký tự, có dạng `tên@miền`, chưa được tài khoản nào dùng |
| `password` | string | có | 8–128 ký tự |
| `verificationToken` | string | khi server bật xác minh | Giá trị `POST /api/auth/register/code` vừa trả cho e-mail này |
| `code` | string | khi server bật xác minh | 6 chữ số trong e-mail |

Server không bật xác minh thì bỏ qua hai field cuối.

**201 Created**: `{"token": string, "user": user}`, kèm [cookie phiên](#cookie-phiên-pa6)

**Lỗi**
- `400 VALIDATION`: mỗi field sai một thông báo trong `fields`. Mã thiếu, sai, hết hạn, hoặc `verificationToken` không phải của e-mail này: thông báo ở `fields.code`, không tạo tài khoản.
- `409 CONFLICT`: e-mail đã được dùng.
- `500 SERVER_ERROR`: chưa kiểm tra được mã.

### Ví dụ: body sai

```http
POST /api/auth/register
Content-Type: application/json

{"name": "A", "email": "an-gradstudio", "password": "123"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Dữ liệu chưa hợp lệ.", "fields": {"name": "Họ tên từ 2 đến 100 ký tự.", "email": "E-mail chưa đúng dạng.", "password": "Mật khẩu từ 8 đến 128 ký tự."}}}
```

### Ví dụ: An đăng ký, body gửi kèm role admin

`role` trong body bị bỏ qua: tài khoản mới là `customer`.

```http
POST /api/auth/register
Content-Type: application/json

{"name": "Nguyễn Văn An", "email": "an@gradstudio.test", "password": "an-demo-2026", "role": "admin"}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"token": "…", "user": {"id": "…", "name": "Nguyễn Văn An", "role": "customer"}}
```

### Ví dụ: e-mail đã có người dùng

```http
POST /api/auth/register
Content-Type: application/json

{"name": "Linh 2", "email": "LINH@gradstudio.test", "password": "linh-demo-2026"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "E-mail linh@gradstudio.test đã được dùng."}}
```

---

## `GET /api/auth/me`

Trả về user của token đang gửi. Front-end gọi khi mở app có sẵn token, để kiểm tra token còn dùng được.

- **Vai trò:** customer, admin, staff, superadmin.
- **Query, body:** không có.

**200 OK**: `{"user": user}`

**Lỗi**
- `401 UNAUTHENTICATED`: thiếu token, token sai chữ ký, `alg: none`, hết hạn, bị sửa payload, hoặc không ứng với user nào. Mọi endpoint không public trả đúng câu trả lời này cho các token đó.

### Ví dụ: Linh

```http
GET /api/auth/me
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"user": {"id": "u-linh", "name": "Linh", "role": "customer"}}
```

### Ví dụ: nhân viên Mai

```http
GET /api/auth/me
Authorization: Bearer {{token:mai}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"user": {"id": "u-mai", "name": "Mai", "role": "staff"}}
```

### Ví dụ: không có token

```http
GET /api/auth/me
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHENTICATED", "message": "Bạn cần đăng nhập."}}
```

### Ví dụ: token không hợp lệ

```http
GET /api/auth/me
Authorization: Bearer token-khong-ton-tai
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHENTICATED", "message": "Bạn cần đăng nhập."}}
```

---

## `GET /api/auth/profile`

Thông tin liên hệ của người đang đăng nhập (PA#6).

- **Vai trò:** customer, admin, staff, superadmin.
- **Mock (PA#3):** không có endpoint này và các endpoint bên dưới.

**200 OK**: `{"profile": {"name": string, "email": string, "phone": string | null}}`

**Lỗi**: `401 UNAUTHENTICATED`.

### Ví dụ: Linh

```http
GET /api/auth/profile
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"profile": {"name": "Linh", "email": "linh@gradstudio.test", "phone": null}}
```

---

## `PATCH /api/auth/profile`

Khách thêm, sửa hoặc xóa số điện thoại. Quản lý và nhân viên được giao thấy số này trong booking.

- **Vai trò:** customer.

**Body** (`application/json`)

| Field | Kiểu | Bắt buộc | Giới hạn |
|---|---|---|---|
| `phone` | string \| null | có | Số Việt Nam 10 chữ số bắt đầu bằng 0, hoặc dạng +84. Bỏ khoảng trắng, dấu chấm, dấu gạch; lưu dạng `0…`. `null` để xóa |

**200 OK**: `{"profile": profile}`

**Lỗi**: `400 VALIDATION` ở `fields.phone`; `401 UNAUTHENTICATED`; `403 FORBIDDEN` khi không phải khách hàng.

### Ví dụ: số sai

```http
PATCH /api/auth/profile
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"phone": "12345"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Dữ liệu chưa hợp lệ.", "fields": {"phone": "Số điện thoại gồm 10 chữ số, bắt đầu bằng 0."}}}
```

---

## `POST /api/auth/password`

Người đang đăng nhập đổi mật khẩu. Mọi token cũ của tài khoản hết dùng được; câu trả lời có token mới cho phiên đang mở.

- **Vai trò:** customer, admin, staff, superadmin.

**Body** (`application/json`)

| Field | Kiểu | Bắt buộc | Giới hạn |
|---|---|---|---|
| `currentPassword` | string | có | Mật khẩu đang dùng |
| `password` | string | có | 8–128 ký tự, khác mật khẩu đang dùng |

**200 OK**: `{"token": string, "user": user}`, kèm [cookie phiên](#cookie-phiên-pa6)

**Lỗi**
- `400 VALIDATION`: `fields.currentPassword` (thiếu hoặc không đúng), `fields.password`.
- `401 UNAUTHENTICATED`.
- `429 TOO_MANY_REQUESTS`: sai mật khẩu đang dùng 5 lần trong 15 phút.

### Ví dụ: sai mật khẩu đang dùng

```http
POST /api/auth/password
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"currentPassword": "sai-mat-khau", "password": "linh-demo-moi"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Dữ liệu chưa hợp lệ.", "fields": {"currentPassword": "Mật khẩu đang dùng không đúng."}}}
```

---

## `POST /api/auth/password/code`

Quên mật khẩu: gửi mã 6 số tới e-mail của tài khoản, cùng cách với `POST /api/auth/register/code`.

- **Vai trò:** public (không cần token).
- **Không lộ tài khoản:** e-mail không có tài khoản nhận cùng một dạng câu trả lời, nhưng không có mã nào được gửi.

**Body** (`application/json`): `email` như `POST /api/auth/register`.

**200 OK**: `{"verificationToken": string | null}`. `null` khi server không bật gửi mã. Token có hạn 15 phút và chỉ dùng để đặt lại mật khẩu.

**Lỗi**: `400 VALIDATION` ở `fields.email`; `409 CONFLICT` khi vừa xin mã chưa đủ 60 giây; `429 TOO_MANY_REQUESTS` như `POST /api/auth/register/code`; `500 SERVER_ERROR` khi chưa gửi được.

### Ví dụ: server không bật gửi mã

```http
POST /api/auth/password/code
Content-Type: application/json

{"email": "linh@gradstudio.test"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"verificationToken": null}
```

---

## `POST /api/auth/password/reset`

Đặt mật khẩu mới bằng mã vừa nhận, rồi đăng nhập luôn. Mọi token cũ của tài khoản hết dùng được.

- **Vai trò:** public (không cần token).

**Body** (`application/json`)

| Field | Kiểu | Bắt buộc | Giới hạn |
|---|---|---|---|
| `email` | string | có | E-mail đã xin mã |
| `verificationToken` | string | có | Giá trị `POST /api/auth/password/code` vừa trả |
| `code` | string | có | 6 chữ số trong e-mail |
| `password` | string | có | 8–128 ký tự |

**200 OK**: `{"token": string, "user": user}`, kèm [cookie phiên](#cookie-phiên-pa6)

**Lỗi**
- `400 VALIDATION`: `fields.email`, `fields.password`; mã thiếu, sai, hết hạn hoặc không phải của e-mail này ở `fields.code`.
- `409 CONFLICT`: server không bật gửi mã.
- `500 SERVER_ERROR`: chưa kiểm tra được mã.

### Ví dụ: server không bật gửi mã

```http
POST /api/auth/password/reset
Content-Type: application/json

{"email": "linh@gradstudio.test", "verificationToken": "x", "code": "123456", "password": "linh-demo-moi"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "Chưa đặt lại được mật khẩu qua e-mail. Liên hệ studio để được giúp."}}
```

## Changes

- 26/11/2026 — Tạo file. Chưa có front-end nào gọi tới.
- 19/12/2026 — PA#4 (Duy): token là JWT thật (HS256, `exp` 8 giờ, vai trò trong token), mật khẩu băm bằng bcryptjs, e-mail không có và sai mật khẩu cùng một câu trả lời, field lạ bị bỏ qua. Thêm tài khoản `customer2` (Hồ Gia Bảo) và `staff3` (Hà) cho các ví dụ S4. Thêm ví dụ e-mail không có, chuỗi SQL ở đăng nhập (S1), body không phải JSON (`400`). Các token bị từ chối (sai chữ ký, `alg: none`, hết hạn, sửa payload) được chứng minh bằng test vì ví dụ không ký được token.
- 28/12/2026 — PA#6 (Duy): thêm `POST /api/auth/register` để khách tự tạo tài khoản; trước đó chỉ có tài khoản demo. Mock PA#3 giữ nguyên, không có endpoint này.
- 28/12/2026 — PA#6 (Dự): thêm `POST /api/auth/register/code` và hai field `verificationToken`, `code` của `POST /api/auth/register`, vì trước đó ai cũng đăng ký được bằng e-mail của người khác. Server không bật xác minh thì đăng ký như cũ.
- 28/12/2026 — PA#6 (Dự): thêm `GET` và `PATCH /api/auth/profile` (số điện thoại), `POST /api/auth/password` (đổi mật khẩu), `POST /api/auth/password/code` và `/reset` (quên mật khẩu); đăng nhập sai 5 lần trong 15 phút nhận `429`; token có thêm `v` để đổi mật khẩu thì token cũ hết dùng được.
- 28/12/2026 — PA#6 (Duy): xin mã qua e-mail tối đa 20 lần trong 24 giờ từ một địa chỉ mạng (`429`), vì một người có thể dùng hết lượt gửi thư trong ngày của cả studio; ghi rõ địa chỉ mạng ở đăng nhập là của người gọi, vì sau proxy mọi người chung một địa chỉ nên ai cũng khóa được tài khoản của người khác.
- 28/12/2026 — PA#6 (Dự): đăng nhập, đăng ký, đổi và đặt lại mật khẩu trả thêm cookie `HttpOnly`; thêm `POST /api/auth/logout`. Trước đó front-end giữ token trong `localStorage`, nơi mã độc chèn vào trang đọc được. Body và `Authorization: Bearer` giữ nguyên.
- 28/12/2026 — PA#6 (Dự): cookie phiên tách thành access token 15 phút và refresh token xoay vòng; thêm `POST /api/auth/refresh`; đăng xuất hủy phiên ở server; request có `Origin` không nhận `token` trong body. Trước đó một token 8 giờ bị lấy cắp thì dùng được tới hết hạn.
