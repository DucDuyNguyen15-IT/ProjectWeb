# Payments — cọc 30%, phần còn lại 70%, cổng VNPay (sandbox)

Bước G7 (cọc 30%) và G9 (trả 70% còn lại). Dạng lỗi chung và mã trạng thái: xem [README.md](README.md). Tên token trong ví dụ (`linh`, `customer2`, `thao`…): xem [01-auth.md](01-auth.md). Booking và các field tiền (`price`, `deposit`, `remaining`, `paidAmount`, `paymentStatus`): xem [05-bookings.md](05-bookings.md).

## Luồng thanh toán

1. Khách bấm *Thanh toán cọc 30%* (hoặc *Thanh toán phần còn lại*). Front-end gọi `POST /api/bookings/:id/payments` với `type`. Server tạo `payment` (`"Chờ thanh toán"`), tính số tiền từ booking, và trả `redirectUrl`: URL trang thanh toán của **VNPay sandbox**, đã ký.
2. Front-end chuyển trình duyệt tới `redirectUrl`. Khách trả bằng thẻ thử của VNPay (ghi trong `BACKEND.md`, mục *Payments and reminders*), hoặc bấm hủy.
3. VNPay chuyển trình duyệt về `VNP_RETURN_URL` (biến trong `server/.env.example`, vd. `http://localhost:4173/thanh-toan/ket-qua`), gắn thêm các tham số `vnp_*` có chữ ký. Trang tĩnh ở đường dẫn đó chuyển sang route `/#/thanh-toan/ket-qua`, giữ nguyên các tham số.
4. Trang kết quả gửi **toàn bộ** tham số `vnp_*` tới `POST /api/payments/vnpay-return`. Server kiểm tra chữ ký và số tiền, rồi mới áp dụng kết quả. Trang hiện `payment` và `booking` trong câu trả lời. Thất bại thì nói rõ booking vẫn `"Chờ cọc 30%"`, chưa giữ lịch, và cho thanh toán lại.

Server **chỉ** tin kết quả đã kiểm tra chữ ký. Không có IPN hay webhook: máy chấm không nhận được callback từ internet. Một field không ký như `status=success` trên URL không bao giờ làm đổi trạng thái.

## Trạng thái seed mà các ví dụ dùng

Mỗi file contract chạy trên một seed mới (`npm run seed`). Các ví dụ dưới đây cần:

- **GS-1024 chưa tồn tại** (seed là đầu câu chuyện, [05-bookings.md](05-bookings.md)). Ba ví dụ *chuẩn bị* đầu tiên tạo nó qua API: Thảo gửi đề xuất `p-1` (makeup 13:00–14:00 với Mai, chụp 14:00–16:00 với Tuấn ở Phòng B, 24/10/2026), Linh đồng ý, Thảo tạo booking. GS-1024 khi đó ở `"Chờ cọc 30%"`, `price` 1.800.000đ, `deposit` 540.000đ, `remaining` 1.260.000đ, `paidAmount` 0.
- **GS-1023** của Linh, `"Đã đặt lịch"`, đã cọc 540.000đ, còn nợ 1.260.000đ. Buổi chụp đã xong (việc `photo` `job-1` của Tuấn `"Đã xong"`), có 36 ảnh preview, **chưa chọn ảnh**: file tự chọn 2 ảnh qua API (ví dụ *chuẩn bị*) trước khi trả 70%.
- **GS-1022** của Hồ Gia Bảo (tài khoản `customer2`), `"Chờ cọc 30%"`.
- Chưa có payment nào. Id payment cấp tuần tự từ seed: `pay-1`, `pay-2`…

## Quy tắc chung

- **Thứ tự kiểm tra** của `POST /api/bookings/:id/payments` và `GET /api/payments/:id`: `401` (token) → `403` (vai trò) → `404` (id trên path) → `403` (không phải của khách đang gọi) → `400` (body) → `409` (trạng thái). Thứ tự của `POST /api/payments/vnpay-return`: xem endpoint đó.
- **Số tiền do server quyết định (R3).** `deposit` → `booking.deposit` (30% giá gói); `remaining` → `booking.remaining` (70%). Body chỉ có `type`. Field khác trong body (`amount`, `price`, `returnUrl`…) bị **bỏ qua**, không lưu, không ảnh hưởng số tiền.
- **Mỗi lần gọi là một payment mới**, có `gatewayRef` mới, trừ khi gửi `exclusive` (bên dưới). Thất bại xong có thể tạo payment mới để thử lại. Payment cũ đang `"Chờ thanh toán"` không chặn payment mới.
- **`gatewayRef`** là mã giao dịch gửi sang VNPay (`vnp_TxnRef`): id payment, gạch nối, rồi số giây Unix lúc tạo (vd. `pay-1-1765380000`). VNPay từ chối `vnp_TxnRef` đã dùng, mà seed lại sẽ cấp lại `pay-1`, nên mã gửi sang cổng phải khác nhau ở mỗi lần seed.
- **Ngày giờ gửi sang VNPay** (`vnp_CreateDate`, `vnp_ExpireDate`, hết hạn sau 15 phút) lấy theo **giờ thật**, không theo `APP_NOW`. Cổng thật từ chối giao dịch tạo trong quá khứ. `APP_NOW` vẫn dùng cho lịch và nhắc lịch.
- **Tham số gửi VNPay** (phiên bản `2.1.0`, `vnp_Command=pay`): `vnp_TmnCode` từ `VNP_TMN_CODE`, `vnp_Amount` = số tiền × 100, `vnp_CurrCode=VND`, `vnp_TxnRef` = `gatewayRef`, `vnp_OrderInfo` không dấu (vd. `Thanh toan coc 30% GS-1024`), `vnp_OrderType=other`, `vnp_Locale=vn`, `vnp_ReturnUrl` từ `VNP_RETURN_URL`, `vnp_IpAddr` là IP của request. `redirectUrl` = `VNP_URL` + các tham số đó + `vnp_SecureHash`.
- **Chữ ký:** HMAC-SHA512, khóa `VNP_HASH_SECRET`, trên mọi tham số `vnp_*` trừ `vnp_SecureHash` và `vnp_SecureHashType`, xếp theo tên tăng dần, nối `key=value` bằng `&` với giá trị đã URL-encode (khoảng trắng thành `+`), như mẫu của VNPay. So sánh chữ ký bằng phép so sánh thời gian hằng.
- **Áp dụng kết quả** (chỉ khi chữ ký và số tiền đúng, và payment còn `"Chờ thanh toán"`):
  - `vnp_ResponseCode` và `vnp_TransactionStatus` cùng là `"00"` → thành công:
    - `type: "deposit"` → server **kiểm tra lại lịch** của booking như `POST /api/schedule/check` ([04-schedule.md](04-schedule.md)) (R4).
      - Còn trống: payment `"Thành công"`, `paidAmount` cộng thêm `deposit`, booking chuyển `"Đã đặt lịch"` (bắt đầu giữ chỗ), tạo việc cho nhân viên ([08-jobs.md](08-jobs.md)) và tạo nhắc lịch trước mốc sớm nhất, cách mốc đó số giờ trong cài đặt của Superadmin, mặc định 24 giờ ([07-reminders.md](07-reminders.md), [10-admin.md](10-admin.md)).
      - Không còn trống (một booking khác đã cọc trước và chiếm người hoặc phòng): payment `"Thất bại"`, `failureReason` nói ai hoặc phòng nào bận lúc nào, booking giữ `"Chờ cọc 30%"`, không tạo việc, không tạo nhắc lịch.
      - Booking đã bị hủy trong lúc khách đang ở trang VNPay: payment `"Thất bại"`, `failureReason` nói booking đã hủy, booking giữ `"Đã hủy"`.
    - `type: "remaining"` → payment `"Thành công"`, `paidAmount` bằng `price`, `paymentStatus` `"Đã thanh toán đủ"`. Trạng thái booking giữ `"Đã đặt lịch"` tới khi khách bấm *Nhận ảnh* ([05-bookings.md](05-bookings.md)) (R6).
  - Mã khác (vd. `24` khách hủy, `51` không đủ số dư) → payment `"Thất bại"`, `failureReason` nêu mã và lý do. Booking, việc của nhân viên và nhắc lịch **không đổi**.
- **Lịch được kiểm tra hai lần** (PA#6): khi khách bấm trả cọc, để không ai trả tiền cho giờ đã mất; và khi VNPay báo thành công, vì trong lúc khách ở trang VNPay người khác có thể cọc xong trước. Bấm trả cọc **chưa giữ chỗ** (R4).
- **Mỗi lúc một người trả (`exclusive: true`, PA#6).** Trang web luôn gửi field này. Một giao dịch *đang mở* là giao dịch `"Chờ thanh toán"` tạo chưa quá 15 phút (thời hạn của trang VNPay).
  - Booking đã có giao dịch đang mở cùng `type`: không tạo thêm, trả lại đúng giao dịch và `redirectUrl` của nó (`200`). Hai tab dùng chung một `vnp_TxnRef`, VNPay chỉ nhận tiền một lần cho mỗi mã.
  - `deposit`, và một khách khác đang có giao dịch cọc mở cho booking trùng thợ hoặc phòng trong cùng giờ: `409`, không tạo giao dịch, `message` nói thử lại sau mấy phút.
  - Khách kia trả xong, hủy hay thất bại thì thôi chặn ngay; đóng tab thì chặn tới hết 15 phút.
  - Đây **không phải giữ chỗ** (R4): booking vẫn `"Chờ cọc 30%"`, lịch vẫn trống với studio, và lịch vẫn được kiểm tra lại khi cọc thành công. Không gửi `exclusive` thì mỗi lần gọi là một payment mới như trước.
- **Tiền đã nhận nhưng chưa giữ được lịch.** Khi VNPay báo thành công (`"00"`) mà server không áp dụng được (lịch vừa bị chiếm, booking đã hủy, khoản đó đã được trả), payment là `"Thất bại"` nhưng tiền **đã về studio**. Số tiền này hiện ở `booking.heldAmount`, không cộng vào `paidAmount`.
  - Booking còn `"Chờ cọc 30%"`: tạo payment `deposit` mới → `409`, để khách không trả hai lần. Admin đổi sang giờ còn trống (`PATCH /api/bookings/:id`) thì payment đó thành `"Thành công"`, tiền được tính là cọc và booking chuyển `"Đã đặt lịch"` như khi cọc thành công (giao việc, nhắc lịch).
  - Trường hợp khác: studio hoàn tiền ngoài hệ thống. Server không tự hoàn.
- **Gửi lại cùng một kết quả** (reload trang kết quả, hoặc gửi lại request) → `200` với payment và booking như hiện tại. Không áp dụng lần hai: không cộng tiền, không tạo thêm việc hay nhắc lịch. Một kết quả có chữ ký đúng nhưng **khác** kết quả đã lưu → `409`, không đổi gì. Không bao giờ trả `500`.
- **Trạng thái payment:** `"Chờ thanh toán"` · `"Thành công"` · `"Thất bại"`.

## Đối tượng `payment`

| Field | Kiểu | Ghi chú |
|---|---|---|
| `id` | string | `pay-1`… |
| `bookingId` | string | `GS-1024`… |
| `type` | string | `deposit` (cọc 30%) · `remaining` (phần còn lại 70%) |
| `amount` | integer | Đồng, do server tính: `deposit` → `booking.deposit`; `remaining` → `booking.remaining` |
| `status` | string | `"Chờ thanh toán"` · `"Thành công"` · `"Thất bại"` |
| `failureReason` | string \| null | Câu giải thích khi `"Thất bại"` |
| `gatewayRef` | string | Mã giao dịch gửi sang VNPay (`vnp_TxnRef`) |
| `gatewayTransactionNo` | string \| null | `vnp_TransactionNo` VNPay trả về, `null` khi chưa có kết quả |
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
| `heldAmount` | integer | Tiền đã nhận nhưng chưa dùng được, bình thường là `0` |

---

## `POST /api/bookings/:id/payments`

Khách bắt đầu một lần thanh toán (G7 cọc, G9 phần còn lại).

- **Vai trò:** customer (chỉ booking của mình).

**Body** (`application/json`)

| Field | Kiểu | Bắt buộc | Giới hạn |
|---|---|---|---|
| `type` | string | có | `deposit` · `remaining` |
| `exclusive` | boolean | không | `true`: mỗi lúc một người trả, xem *Quy tắc chung* |

Field khác bị bỏ qua (xem *Số tiền do server quyết định*).

**201 Created**: `{"payment": payment, "redirectUrl": string}`. `redirectUrl` là URL trang thanh toán VNPay sandbox (`https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?…`), có `vnp_SecureHash`.

**200 OK**: cùng dạng, khi `exclusive` và booking đang có giao dịch chờ còn mở: trả lại đúng giao dịch đó.

**Lỗi**
- `400 VALIDATION`: thiếu hoặc sai `type` (`fields.type`); `exclusive` không phải boolean (`fields.exclusive`).
- `401 UNAUTHENTICATED`: thiếu token hoặc token không hợp lệ.
- `403 FORBIDDEN`: vai trò không phải customer, hoặc booking của khách khác.
- `404 NOT_FOUND`: không có booking với id đó.
- `409 CONFLICT`:
  - `deposit` khi booking không ở `"Chờ cọc 30%"` (đã cọc, đã hoàn thành, đã hủy), hoặc khi studio đang giữ tiền cọc của booking (`heldAmount` > 0).
  - `deposit` khi thợ hoặc phòng của booking **đã có booking khác giữ** trong giờ đó. Kiểm tra sau các lý do trên. Không tạo payment, khách chưa mất tiền; `message` nói giờ nào và cách đổi giờ, không nói ai đã đặt.
  - `deposit` với `exclusive` khi khách khác đang trả cọc cho cùng giờ.
  - `remaining` khi booking chưa cọc (`"Chờ cọc 30%"`), đã hoàn thành hoặc đã hủy, đã trả đủ; khi **buổi chụp chưa xong** (việc `photo` của booking chưa `"Đã xong"`, [08-jobs.md](08-jobs.md)); hoặc khi **khách chưa chọn ảnh** nào ([09-gallery.md](09-gallery.md)) (R6). Kiểm tra theo đúng thứ tự này, `message` nói lý do.

### Ví dụ: chuẩn bị — Thảo gửi đề xuất 13:00 cho Linh (p-1)

Request của [03-conversations.md](03-conversations.md), tạo trạng thái cho các ví dụ sau.

```http
POST /api/conversations/c-linh/proposals
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"date": "2026-10-24", "makeup": {"start": "13:00", "end": "14:00", "staffId": "u-mai"}, "shoot": {"start": "14:00", "end": "16:00", "staffId": "u-tuan", "roomId": "room-b"}}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"proposal": {"id": "p-1", "date": "2026-10-24", "makeup": {"start": "13:00", "end": "14:00", "staffId": "u-mai", "staffName": "Mai"}, "shoot": {"start": "14:00", "end": "16:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-b", "roomName": "Phòng B"}, "status": "Chờ khách trả lời", "createdAt": "…", "bookingId": null}, "message": {"id": "…", "type": "proposal", "sender": {"id": "u-thao", "name": "Thảo", "role": "admin"}, "text": "Đề xuất lịch 24/10/2026: makeup 13:00–14:00 với Mai, chụp 14:00–16:00 với Tuấn ở Phòng B.", "sentAt": "…", "requestDetails": null, "proposalId": "p-1"}}
```

### Ví dụ: chuẩn bị — Linh đồng ý p-1

Request của [03-conversations.md](03-conversations.md).

```http
POST /api/conversations/c-linh/proposals/p-1/answer
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"answer": "accept"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"proposal": {"id": "p-1", "date": "2026-10-24", "makeup": {"start": "13:00", "end": "14:00", "staffId": "u-mai", "staffName": "Mai"}, "shoot": {"start": "14:00", "end": "16:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-b", "roomName": "Phòng B"}, "status": "Đã đồng ý", "createdAt": "…", "bookingId": null}, "conversation": {"id": "c-linh", "status": "Đã chốt lịch"}}
```

### Ví dụ: chuẩn bị — Thảo tạo GS-1024

Request của [05-bookings.md](05-bookings.md).

```http
POST /api/bookings
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"conversationId": "c-linh", "proposalId": "p-1", "packageId": "pkg-tn-premium", "shootType": "Tốt nghiệp cá nhân", "extraIds": ["ex-makeup"]}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"booking": {"id": "GS-1024", "status": "Chờ cọc 30%", "customer": {"id": "u-linh", "name": "Linh", "phone": null}, "conversationId": "c-linh", "proposalId": "p-1", "service": {"id": "svc-tot-nghiep", "name": "Tốt nghiệp"}, "package": {"id": "pkg-tn-premium", "name": "Gói Tốt nghiệp Premium", "durationMinutes": 120, "editedPhotos": 30}, "shootType": "Tốt nghiệp cá nhân", "quantity": 1, "date": "2026-10-24", "makeup": {"start": "13:00", "end": "14:00", "staffId": "u-mai", "staffName": "Mai"}, "shoot": {"start": "14:00", "end": "16:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-b", "roomName": "Phòng B"}, "extras": [{"id": "ex-makeup", "name": "Makeup"}], "price": 1800000, "deposit": 540000, "remaining": 1260000, "paidAmount": 0, "paymentStatus": "Chưa thanh toán", "heldAmount": 0, "finalLink": null, "finalLinkReady": false, "note": null, "cancelReason": null, "createdAt": "…"}}
```

### Ví dụ: admin thanh toán thay khách

```http
POST /api/bookings/GS-1024/payments
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"type": "deposit"}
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

{"type": "deposit"}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Bạn không có quyền thanh toán booking này."}}
```

### Ví dụ: customer2 trả cọc GS-1024 của Linh (S4)

```http
POST /api/bookings/GS-1024/payments
Authorization: Bearer {{token:customer2}}
Content-Type: application/json

{"type": "deposit"}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Bạn không có quyền thanh toán booking này."}}
```

### Ví dụ: booking không tồn tại

```http
POST /api/bookings/GS-9999/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"type": "deposit"}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy booking GS-9999."}}
```

### Ví dụ: body sai

```http
POST /api/bookings/GS-1024/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"type": "full"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Dữ liệu chưa hợp lệ.", "fields": {"type": "Loại thanh toán phải là deposit hoặc remaining."}}}
```

### Ví dụ: trả 70% khi chưa cọc

```http
POST /api/bookings/GS-1024/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"type": "remaining"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "Booking GS-1024 chưa cọc 30%, chưa trả được phần còn lại."}}
```

### Ví dụ: Linh bấm Thanh toán cọc 30% cho GS-1024, gửi kèm số tiền khác (pay-1)

Body có `amount: 1000`. Server bỏ qua field này và lấy `deposit` của booking: 540.000đ (R3). `vnp_Amount` trong `redirectUrl` là `54000000`.

```http
POST /api/bookings/GS-1024/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"type": "deposit", "amount": 1000}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"payment": {"id": "pay-1", "bookingId": "GS-1024", "type": "deposit", "amount": 540000, "status": "Chờ thanh toán", "failureReason": null, "gatewayRef": "pay-1-…", "gatewayTransactionNo": null, "createdAt": "…", "processedAt": null},
 "redirectUrl": "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?vnp_Amount=54000000&vnp_Command=pay&…&vnp_SecureHash=…"}
```

### Ví dụ: Linh trả 70% của GS-1023 khi chưa chọn ảnh (R6)

```http
POST /api/bookings/GS-1023/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"type": "remaining"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "Chọn ảnh muốn chỉnh của booking GS-1023 trước khi trả phần còn lại."}}
```

### Ví dụ: chuẩn bị — Linh chọn 2 ảnh của GS-1023

Request của [09-gallery.md](09-gallery.md).

```http
PUT /api/bookings/GS-1023/selection
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"photoIds": ["ph-1", "ph-2"]}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"gallery": {"bookingId": "GS-1023", "bookingStatus": "Đã đặt lịch", "maxSelect": 30, "selectedCount": 2, "selectionLocked": false, "photos": [
  {"id": "ph-1", "url": "/api/files/previews/ph-1", "name": "GS-1023-001.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": true},
  {"id": "ph-2", "url": "/api/files/previews/ph-2", "name": "GS-1023-002.jpg", "uploadedBy": {"id": "u-tuan", "name": "Tuấn"}, "uploadedAt": "2026-10-10T18:00:00+07:00", "selected": true},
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

### Ví dụ: Linh trả 70% còn lại của GS-1023 (pay-2)

Buổi chụp đã xong và đã chọn ảnh, nên được trả.

```http
POST /api/bookings/GS-1023/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"type": "remaining"}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"payment": {"id": "pay-2", "bookingId": "GS-1023", "type": "remaining", "amount": 1260000, "status": "Chờ thanh toán", "failureReason": null, "gatewayRef": "pay-2-…", "gatewayTransactionNo": null, "createdAt": "…", "processedAt": null},
 "redirectUrl": "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?vnp_Amount=126000000&vnp_Command=pay&…&vnp_SecureHash=…"}
```

---

## `GET /api/payments/:id`

Một payment, kèm trạng thái mới của booking. Trang kết quả và màn booking đọc nó để hiện lại kết quả.

- **Vai trò:** customer (chỉ payment của booking mình).

**200 OK**: `{"payment": payment, "booking": bookingPayment}`

**Lỗi**
- `401 UNAUTHENTICATED`: thiếu token hoặc token không hợp lệ.
- `403 FORBIDDEN`: vai trò không phải customer, hoặc payment của khách khác.
- `404 NOT_FOUND`: không có payment với id đó.

### Ví dụ: Linh xem pay-1 vừa tạo

```http
GET /api/payments/pay-1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"payment": {"id": "pay-1", "bookingId": "GS-1024", "type": "deposit", "amount": 540000, "status": "Chờ thanh toán", "failureReason": null, "gatewayRef": "pay-1-…", "gatewayTransactionNo": null, "createdAt": "…", "processedAt": null},
 "booking": {"id": "GS-1024", "status": "Chờ cọc 30%", "paidAmount": 0, "paymentStatus": "Chưa thanh toán", "heldAmount": 0}}
```

### Ví dụ: customer2 xem payment của Linh (S4)

```http
GET /api/payments/pay-1
Authorization: Bearer {{token:customer2}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Bạn không có quyền xem giao dịch này."}}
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

---

## `POST /api/payments/vnpay-return`

Trang kết quả gửi các tham số VNPay gắn trên URL trả về. Server kiểm tra rồi mới áp dụng kết quả (R4, R6, R8).

- **Vai trò:** customer (chỉ payment của booking mình).

**Body** (`application/json`): object gồm **mọi** tham số `vnp_*` trên URL trả về, giữ nguyên tên và giá trị (chuỗi). Field không bắt đầu bằng `vnp_` bị bỏ qua và không được tính vào chữ ký.

| Field | Kiểu | Bắt buộc | Giới hạn |
|---|---|---|---|
| `vnp_TxnRef` | string | có | `gatewayRef` của một payment, tối đa 100 ký tự |
| `vnp_Amount` | string | có | Chỉ chữ số. Phải bằng `payment.amount` × 100 |
| `vnp_ResponseCode` | string | có | 2 chữ số |
| `vnp_TransactionStatus` | string | có | 2 chữ số |
| `vnp_SecureHash` | string | có | 128 ký tự hex, đúng chữ ký HMAC-SHA512 (xem *Chữ ký*) |
| `vnp_*` khác | string | không | Như VNPay gửi (`vnp_TmnCode`, `vnp_TransactionNo`, `vnp_BankCode`, `vnp_PayDate`, `vnp_OrderInfo`…). Đều nằm trong chữ ký |

**Thứ tự kiểm tra**
1. `401`: thiếu token hoặc token không hợp lệ.
2. `403`: vai trò không phải customer.
3. `400`: thiếu field bắt buộc, sai định dạng, hoặc **chữ ký sai**. Chữ ký sai thì không tin field nào, không tra payment.
4. `404`: không có payment với `gatewayRef` = `vnp_TxnRef`.
5. `403`: payment thuộc booking của khách khác.
6. `400`: `vnp_Amount` khác `payment.amount` × 100, hoặc `vnp_TmnCode` khác `VNP_TMN_CODE`.
7. Payment đã có kết quả: cùng kết quả → `200`, không đổi gì; kết quả khác → `409`.
8. Áp dụng kết quả (xem *Áp dụng kết quả* ở Quy tắc chung) → `200`.

**200 OK**: `{"payment": payment, "booking": bookingPayment}`.

**Lỗi**
- `400 VALIDATION`: thông báo ở `fields.<tên tham số>`. Chữ ký sai: `fields.vnp_SecureHash`. Số tiền không khớp: `fields.vnp_Amount`.
- `401 UNAUTHENTICATED`: thiếu token hoặc token không hợp lệ.
- `403 FORBIDDEN`: vai trò không phải customer, hoặc payment của khách khác.
- `404 NOT_FOUND`: không có giao dịch với mã đó.
- `409 CONFLICT`: payment đã có một kết quả khác.

**Các ví dụ dưới đây chỉ có lần bị từ chối.** Một kết quả có chữ ký đúng chỉ VNPay (hoặc người giữ `VNP_HASH_SECRET`) tạo được, nên không viết sẵn trong contract. Trường hợp thành công, thất bại, gửi lặp và bị chiếm lịch được chứng minh bằng test trong `server/test/` (test tự ký kết quả bằng `VNP_HASH_SECRET` của môi trường test) và bằng lần chạy thật trên VNPay sandbox (xem `BACKEND.md`, mục *Rules and checks*, R4 và R8).

### Ví dụ: chưa đăng nhập

```http
POST /api/payments/vnpay-return
Content-Type: application/json

{"vnp_TxnRef": "pay-1-1765380000", "vnp_Amount": "54000000", "vnp_ResponseCode": "00", "vnp_TransactionStatus": "00", "vnp_SecureHash": "0000"}
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHENTICATED", "message": "Bạn cần đăng nhập."}}
```

### Ví dụ: thiếu tham số

```http
POST /api/payments/vnpay-return
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"vnp_ResponseCode": "00"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Dữ liệu chưa hợp lệ.", "fields": {"vnp_TxnRef": "Thiếu mã giao dịch.", "vnp_Amount": "Thiếu số tiền.", "vnp_TransactionStatus": "Thiếu trạng thái giao dịch.", "vnp_SecureHash": "Thiếu chữ ký."}}}
```

### Ví dụ: kết quả giả, sửa số tiền và chữ ký (R8)

Ai đó đổi `vnp_Amount` thành 1.000đ và tự viết chữ ký. Chữ ký không khớp nên server từ chối, không tra payment, không đổi gì.

```http
POST /api/payments/vnpay-return
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"vnp_TxnRef": "pay-1-1765380000", "vnp_Amount": "100000", "vnp_ResponseCode": "00", "vnp_TransactionStatus": "00", "vnp_TmnCode": "DEMO0001", "vnp_TransactionNo": "14000001", "vnp_SecureHash": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Dữ liệu chưa hợp lệ.", "fields": {"vnp_SecureHash": "Chữ ký VNPay không hợp lệ. Kết quả thanh toán không được ghi nhận."}}}
```

### Ví dụ: chỉ gửi status=success, không có chữ ký (R8)

```http
POST /api/payments/vnpay-return
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"status": "success", "vnp_TxnRef": "pay-1-1765380000", "vnp_Amount": "54000000", "vnp_ResponseCode": "00", "vnp_TransactionStatus": "00"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Dữ liệu chưa hợp lệ.", "fields": {"vnp_SecureHash": "Thiếu chữ ký."}}}
```

### Ví dụ: nhân viên gửi kết quả

```http
POST /api/payments/vnpay-return
Authorization: Bearer {{token:mai}}
Content-Type: application/json

{"vnp_TxnRef": "pay-1-1765380000", "vnp_Amount": "54000000", "vnp_ResponseCode": "00", "vnp_TransactionStatus": "00", "vnp_SecureHash": "0000"}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Chỉ khách hàng mới gửi được kết quả thanh toán."}}
```

### Ví dụ: sau các lần bị từ chối, GS-1024 không đổi

Mọi kết quả giả ở trên không làm đổi payment hay booking.

```http
GET /api/payments/pay-1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"payment": {"id": "pay-1", "bookingId": "GS-1024", "type": "deposit", "amount": 540000, "status": "Chờ thanh toán", "failureReason": null, "gatewayRef": "pay-1-…", "gatewayTransactionNo": null, "createdAt": "…", "processedAt": null},
 "booking": {"id": "GS-1024", "status": "Chờ cọc 30%", "paidAmount": 0, "paymentStatus": "Chưa thanh toán", "heldAmount": 0}}
```

## Changes

- 10/12/2026 — PA#4: thay cổng thanh toán thử bằng **VNPay sandbox** (rubric PA#4, R8: thanh toán qua cổng thật, server chỉ đổi trạng thái khi đã xác nhận kết quả với cổng).
  - Bỏ `POST /api/payments/:id/simulate`. Thêm `POST /api/payments/vnpay-return`: trang kết quả gửi tham số `vnp_*`, server kiểm tra chữ ký HMAC-SHA512 và số tiền rồi mới áp dụng. Gửi lại cùng kết quả → `200`, không đổi gì; kết quả khác → `409`. Lý do không dùng IPN: máy chấm không nhận được callback.
  - `POST /api/bookings/:id/payments`: body chỉ còn `type`, bỏ `returnUrl` (địa chỉ trả về lấy từ `VNP_RETURN_URL`). Field lạ (`amount`…) bị bỏ qua, số tiền do server tính (R3). `redirectUrl` là trang VNPay sandbox thay cho route `/#/thanh-toan-thu/…`.
  - Đối tượng `payment`: bỏ `returnUrl`; thêm `gatewayRef` (mã giao dịch gửi VNPay, không trùng giữa các lần seed) và `gatewayTransactionNo`.
  - Ví dụ viết lại để chạy trên một seed mới (người chấm seed lại trước mỗi file). Thêm ví dụ `customer2` cho S4. Kết quả có chữ ký đúng không viết được trong contract, nên chỉ có các lần bị từ chối; trường hợp thành công nằm trong test và `BACKEND.md`.
- 10/12/2026 — Seed là đầu câu chuyện, chưa có GS-1024 (nhóm chốt để người chấm đi được G4–G6 trên seed mới; các request S4 vào GS-1024 trên seed mới trả `404`, rubric chấp nhận). Thêm 3 ví dụ *chuẩn bị* đầu file tạo GS-1024 qua API (đề xuất `p-1` → Linh đồng ý → Thảo tạo booking), bỏ câu "cần seed có sẵn GS-1024". `customer2` là Hồ Gia Bảo, chủ GS-1022.
- 19/12/2026 — PA#4 (Duy): R6 của rubric PA#4 nói *phần còn lại 70% chỉ trả được sau buổi chụp và sau khi chọn ảnh*; file cũ chỉ chặn khi chưa cọc. `remaining` thêm hai lý do `409`: buổi chụp chưa xong (việc `photo` của booking chưa `"Đã xong"`) và khách chưa chọn ảnh. Vì seed không có lựa chọn ảnh cho GS-1023, file thêm ví dụ `409` khi chưa chọn rồi ví dụ *chuẩn bị* Linh chọn 2 ảnh (`PUT /api/bookings/GS-1023/selection`) trước ví dụ trả 70% (`pay-2`). [09-gallery.md](09-gallery.md) sửa câu "không bắt buộc trước khi trả 70%".
- 27/12/2026 — PA#6 (Duy): khách trả cọc thành công nhưng lịch vừa bị chiếm thì trước đây app chỉ ghi "Thất bại", "Đã trả 0đ" và mời trả lại. Thêm `heldAmount`, chặn trả cọc lần hai, và dùng khoản đang giữ làm cọc khi admin đổi sang giờ còn trống. Vẫn không hoàn tiền tự động.
- 28/12/2026 — PA#6 (Dự): ví dụ booking có thêm `customer.phone` (xem [05-bookings.md](05-bookings.md)).
- 28/12/2026 — PA#6 (Dự): bấm trả cọc cũng kiểm tra lịch, giờ đã có người giữ thì `409`. Trước đó khách vẫn được đưa sang VNPay và trả tiền xong mới biết mất chỗ.
- 28/12/2026 — PA#6 (Dự): body tạo payment nhận thêm `exclusive`, để hai khách không cùng trả cho một giờ và một khách không trả hai lần ở hai tab. Không giữ chỗ, vì R4 chỉ cho giữ sau khi cọc.
