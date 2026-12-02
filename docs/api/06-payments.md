# Payments — cọc 30%, phần còn lại 70%, cổng thanh toán thử

Bước G7 (cọc 30%) và G9 (trả 70% còn lại). Dạng lỗi chung và mã trạng thái: xem [README.md](README.md). Tên token trong ví dụ (`linh`, `thao`…): xem [01-auth.md](01-auth.md). Booking và các field tiền (`price`, `deposit`, `remaining`, `paidAmount`, `paymentStatus`): xem [05-bookings.md](05-bookings.md).

## Luồng thanh toán thử

Đúng như mục *Thanh toán thử* của [README.md](README.md):

1. Khách bấm *Thanh toán cọc 30%* (hoặc *Thanh toán phần còn lại*). Front-end gọi `POST /api/bookings/:id/payments` với `type` và `returnUrl`. API tạo `payment` (`"Chờ thanh toán"`) và trả `redirectUrl`.
2. Front-end chuyển trình duyệt tới `redirectUrl`. Ở mock, đó là route trong app `/#/thanh-toan-thu/<payment id>`: trang ghi rõ đây là **thanh toán thử**, hiện số tiền, có nút *Thanh toán thành công* và nút *Thanh toán thất bại*. Ở PA#4, đó là trang sandbox của cổng thật.
3. Trang thử gọi `POST /api/payments/:id/simulate` với `result`, rồi chuyển tới `payment.returnUrl`.
4. Trang kết quả (route `returnUrl`) đọc `paymentId` trên URL, gọi `GET /api/payments/:id` và hiện kết quả. Thất bại thì nói rõ booking vẫn `"Chờ cọc 30%"`, chưa giữ lịch, và cho thanh toán lại.

PA#4 chỉ thay bước 2 và bước 3 bằng cổng thật. Bước 1 và bước 4 giữ nguyên.

## Quy tắc chung

- **Thứ tự kiểm tra:** `401` (token) → `403` (vai trò) → `404` (id booking / payment trên path) → `403` (không phải của khách đang gọi) → `400` (body) → `409` (trạng thái).
- **Id mới** cấp tuần tự từ lúc mock khởi động: `pay-1`, `pay-2`… Khi mock vừa khởi động chưa có payment nào. Khoản cọc 540.000đ GS-1023 đã trả nằm sẵn trong `paidAmount` của booking, không có payment riêng.
- **`returnUrl`:** server thêm `paymentId=<id>` vào cuối (`?paymentId=` nếu `returnUrl` chưa có `?`, ngược lại `&paymentId=`) và lưu vào `payment.returnUrl`. Cổng thật cũng gắn mã giao dịch vào URL trả về như vậy.
- **Mỗi lần bấm thanh toán là một payment mới.** Thất bại xong có thể tạo payment mới để thử lại. Payment cũ đang `"Chờ thanh toán"` không chặn payment mới.
- **Kết quả của simulate:**
  - `failure` → payment `"Thất bại"`, `failureReason` có câu giải thích. Booking không đổi.
  - `success` với `type: "deposit"` → server kiểm tra lại lịch của booking như `POST /api/schedule/check` ([04-schedule.md](04-schedule.md)). Còn trống: payment `"Thành công"`, `paidAmount` cộng thêm `deposit`, booking chuyển `"Đã đặt lịch"` (bắt đầu giữ chỗ), và tạo nhắc lịch ([07-reminders.md](07-reminders.md)). Không còn trống (có booking khác đã cọc trước): payment `"Thất bại"`, `failureReason` nói ai bận lúc nào, booking giữ `"Chờ cọc 30%"`.
  - `success` với `type: "remaining"` → payment `"Thành công"`, `paidAmount` bằng `price`, `paymentStatus` `"Đã thanh toán đủ"`. Trạng thái booking giữ `"Đã đặt lịch"` tới khi khách bấm *Nhận ảnh* ([05-bookings.md](05-bookings.md)).
- **Trạng thái payment:** `"Chờ thanh toán"` · `"Thành công"` · `"Thất bại"`.

## Đối tượng `payment`

| Field | Kiểu | Ghi chú |
|---|---|---|
| `id` | string | `pay-1`… |
| `bookingId` | string | `GS-1024`… |
| `type` | string | `deposit` (cọc 30%) · `remaining` (phần còn lại 70%) |
| `amount` | integer | Đồng. `deposit` → `booking.deposit`; `remaining` → `booking.remaining` |
| `status` | string | `"Chờ thanh toán"` · `"Thành công"` · `"Thất bại"` |
| `failureReason` | string \| null | Câu giải thích khi `"Thất bại"` |
| `returnUrl` | string | `returnUrl` front-end gửi, đã thêm `paymentId` |
| `createdAt` | string | Thời điểm |
| `processedAt` | string \| null | Thời điểm có kết quả, `null` khi còn `"Chờ thanh toán"` |

## Đối tượng `bookingPayment`

Phần booking đi kèm câu trả lời, để trang kết quả hiện trạng thái mới mà không gọi thêm request.

| Field | Kiểu | Ghi chú |
|---|---|---|
| `id` | string | `GS-1024`… |
| `status` | string | Trạng thái booking |
| `paidAmount` | integer | Đã trả |
| `paymentStatus` | string | `"Chưa thanh toán"` · `"Đã cọc 30%"` · `"Đã thanh toán đủ"` |

---

## `POST /api/bookings/:id/payments`

Khách bắt đầu một lần thanh toán (G7 cọc, G9 phần còn lại).

- **Vai trò:** customer (chỉ booking của mình).

**Body** (`application/json`)

| Field | Kiểu | Bắt buộc | Giới hạn |
|---|---|---|---|
| `type` | string | có | `deposit` · `remaining` |
| `returnUrl` | string | có | Route trong app, bắt đầu bằng `/#/`, tối đa 300 ký tự |

**201 Created**: `{"payment": payment, "redirectUrl": string}`. Ở mock, `redirectUrl` = `"/#/thanh-toan-thu/<payment id>"`.

**Lỗi**
- `400 VALIDATION`: mỗi field sai một thông báo trong `fields`.
- `401 UNAUTHENTICATED`: thiếu token hoặc token không hợp lệ.
- `403 FORBIDDEN`: vai trò không phải customer, hoặc booking của khách khác.
- `404 NOT_FOUND`: không có booking với id đó.
- `409 CONFLICT`:
  - `deposit` khi booking không ở `"Chờ cọc 30%"` (đã cọc, đã hoàn thành, đã hủy).
  - `remaining` khi booking chưa cọc (`"Chờ cọc 30%"`), đã trả đủ, đã hoàn thành hoặc đã hủy.

### Ví dụ: admin thanh toán thay khách

```http
POST /api/bookings/GS-1024/payments
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"type": "deposit", "returnUrl": "/#/thanh-toan/ket-qua"}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Chỉ khách hàng mới thanh toán được."}}
```

### Ví dụ: Linh thanh toán booking của khách khác

```http
POST /api/bookings/GS-1022/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"type": "deposit", "returnUrl": "/#/thanh-toan/ket-qua"}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Bạn không có quyền thanh toán booking này."}}
```

### Ví dụ: body sai

```http
POST /api/bookings/GS-1024/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"type": "full", "returnUrl": "https://example.com/ket-qua"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Dữ liệu chưa hợp lệ.", "fields": {"type": "Loại thanh toán phải là deposit hoặc remaining.", "returnUrl": "Đường dẫn trả về phải là route trong app, bắt đầu bằng /#/."}}}
```

### Ví dụ: trả 70% khi chưa cọc

```http
POST /api/bookings/GS-1024/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"type": "remaining", "returnUrl": "/#/thanh-toan/ket-qua"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "Booking GS-1024 chưa cọc 30%, chưa trả được phần còn lại."}}
```

### Ví dụ: Linh bấm Thanh toán cọc 30% cho GS-1024 (pay-1)

```http
POST /api/bookings/GS-1024/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"type": "deposit", "returnUrl": "/#/thanh-toan/ket-qua"}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"payment": {"id": "pay-1", "bookingId": "GS-1024", "type": "deposit", "amount": 540000, "status": "Chờ thanh toán", "failureReason": null, "returnUrl": "/#/thanh-toan/ket-qua?paymentId=pay-1", "createdAt": "…", "processedAt": null},
 "redirectUrl": "/#/thanh-toan-thu/pay-1"}
```

---

## `GET /api/payments/:id`

Một payment, kèm trạng thái mới của booking. Trang thanh toán thử đọc nó để hiện số tiền; trang kết quả đọc nó để hiện thành công hay thất bại.

- **Vai trò:** customer (chỉ payment của booking mình).

**200 OK**: `{"payment": payment, "booking": bookingPayment}`

**Lỗi**
- `401 UNAUTHENTICATED`: thiếu token hoặc token không hợp lệ.
- `403 FORBIDDEN`: vai trò không phải customer, hoặc payment của khách khác.
- `404 NOT_FOUND`: không có payment với id đó.

### Ví dụ: trang thanh toán thử mở pay-1

```http
GET /api/payments/pay-1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"payment": {"id": "pay-1", "bookingId": "GS-1024", "type": "deposit", "amount": 540000, "status": "Chờ thanh toán", "failureReason": null, "returnUrl": "/#/thanh-toan/ket-qua?paymentId=pay-1", "createdAt": "…", "processedAt": null},
 "booking": {"id": "GS-1024", "status": "Chờ cọc 30%", "paidAmount": 0, "paymentStatus": "Chưa thanh toán"}}
```

### Ví dụ: payment không tồn tại

```http
GET /api/payments/pay-99
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy giao dịch pay-99."}}
```

### Ví dụ: nhân viên xem payment

```http
GET /api/payments/pay-1
Authorization: Bearer {{token:mai}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Bạn không có quyền xem giao dịch này."}}
```

---

## `POST /api/payments/:id/simulate`

Trang thanh toán thử gửi kết quả (chỉ có ở mock). Ở PA#4, cổng thật báo kết quả cho server, endpoint này không còn được front-end gọi.

- **Vai trò:** customer (chỉ payment của booking mình).

**Body** (`application/json`)

| Field | Kiểu | Bắt buộc | Giới hạn |
|---|---|---|---|
| `result` | string | có | `success` · `failure` |

**200 OK**: `{"payment": payment, "booking": bookingPayment}`. Xem *Kết quả của simulate* ở Quy tắc chung.

**Lỗi**
- `400 VALIDATION`: thiếu hoặc sai `result`, thông báo ở `fields.result`.
- `401 UNAUTHENTICATED`: thiếu token hoặc token không hợp lệ.
- `403 FORBIDDEN`: vai trò không phải customer, hoặc payment của khách khác.
- `404 NOT_FOUND`: không có payment với id đó.
- `409 CONFLICT`: payment đã có kết quả (không còn `"Chờ thanh toán"`).

### Ví dụ: kết quả không hợp lệ

```http
POST /api/payments/pay-1/simulate
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"result": "maybe"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Dữ liệu chưa hợp lệ.", "fields": {"result": "Kết quả phải là success hoặc failure."}}}
```

### Ví dụ: Linh bấm Thanh toán thất bại (pay-1)

```http
POST /api/payments/pay-1/simulate
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"result": "failure"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"payment": {"id": "pay-1", "bookingId": "GS-1024", "type": "deposit", "amount": 540000, "status": "Thất bại", "failureReason": "Thanh toán thử thất bại: ngân hàng từ chối giao dịch. Booking vẫn chờ cọc 30%, chưa giữ lịch.", "returnUrl": "/#/thanh-toan/ket-qua?paymentId=pay-1", "createdAt": "…", "processedAt": "…"},
 "booking": {"id": "GS-1024", "status": "Chờ cọc 30%", "paidAmount": 0, "paymentStatus": "Chưa thanh toán"}}
```

### Ví dụ: gửi kết quả lần hai cho pay-1

```http
POST /api/payments/pay-1/simulate
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"result": "success"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "Giao dịch pay-1 đã có kết quả."}}
```

### Ví dụ: trang kết quả sau khi thất bại

```http
GET /api/payments/pay-1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"payment": {"id": "pay-1", "bookingId": "GS-1024", "type": "deposit", "amount": 540000, "status": "Thất bại", "failureReason": "Thanh toán thử thất bại: ngân hàng từ chối giao dịch. Booking vẫn chờ cọc 30%, chưa giữ lịch.", "returnUrl": "/#/thanh-toan/ket-qua?paymentId=pay-1", "createdAt": "…", "processedAt": "…"},
 "booking": {"id": "GS-1024", "status": "Chờ cọc 30%", "paidAmount": 0, "paymentStatus": "Chưa thanh toán"}}
```

### Ví dụ: Linh thanh toán cọc lại (pay-2)

```http
POST /api/bookings/GS-1024/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"type": "deposit", "returnUrl": "/#/thanh-toan/ket-qua"}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"payment": {"id": "pay-2", "bookingId": "GS-1024", "type": "deposit", "amount": 540000, "status": "Chờ thanh toán", "failureReason": null, "returnUrl": "/#/thanh-toan/ket-qua?paymentId=pay-2", "createdAt": "…", "processedAt": null},
 "redirectUrl": "/#/thanh-toan-thu/pay-2"}
```

### Ví dụ: Linh bấm Thanh toán thành công (pay-2) — GS-1024 thành Đã đặt lịch

Mai 13:00–14:00, Tuấn 14:00–16:00 và Phòng B ngày 24/10/2026 vẫn trống, nên GS-1024 được giữ chỗ.

```http
POST /api/payments/pay-2/simulate
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"result": "success"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"payment": {"id": "pay-2", "bookingId": "GS-1024", "type": "deposit", "amount": 540000, "status": "Thành công", "failureReason": null, "returnUrl": "/#/thanh-toan/ket-qua?paymentId=pay-2", "createdAt": "…", "processedAt": "…"},
 "booking": {"id": "GS-1024", "status": "Đã đặt lịch", "paidAmount": 540000, "paymentStatus": "Đã cọc 30%"}}
```

### Ví dụ: cọc lần hai cho GS-1024

```http
POST /api/bookings/GS-1024/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"type": "deposit", "returnUrl": "/#/thanh-toan/ket-qua"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "Booking GS-1024 đã cọc 30%."}}
```

### Ví dụ: Linh trả 70% còn lại của GS-1023 (pay-3)

```http
POST /api/bookings/GS-1023/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"type": "remaining", "returnUrl": "/#/thanh-toan/ket-qua"}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"payment": {"id": "pay-3", "bookingId": "GS-1023", "type": "remaining", "amount": 1260000, "status": "Chờ thanh toán", "failureReason": null, "returnUrl": "/#/thanh-toan/ket-qua?paymentId=pay-3", "createdAt": "…", "processedAt": null},
 "redirectUrl": "/#/thanh-toan-thu/pay-3"}
```

### Ví dụ: thanh toán 70% thành công (pay-3) — GS-1023 đã trả đủ

```http
POST /api/payments/pay-3/simulate
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"result": "success"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"payment": {"id": "pay-3", "bookingId": "GS-1023", "type": "remaining", "amount": 1260000, "status": "Thành công", "failureReason": null, "returnUrl": "/#/thanh-toan/ket-qua?paymentId=pay-3", "createdAt": "…", "processedAt": "…"},
 "booking": {"id": "GS-1023", "status": "Đã đặt lịch", "paidAmount": 1800000, "paymentStatus": "Đã thanh toán đủ"}}
```

## Changes

Chưa có thay đổi.
