# Bookings — tạo, xem, đổi giờ, hủy, link file, nhận ảnh

Bước G6 (admin tạo booking), G7 (khách xem *Lịch chụp của tôi*), G9 (khách nhận ảnh), G10 (admin quản lý booking). Dạng lỗi chung và mã trạng thái: xem [README.md](README.md). Tên token trong ví dụ (`linh`, `customer2`, `thao`, `mai`, `staff3`…): xem [01-auth.md](01-auth.md).

Booking được tạo từ một đề xuất mà khách **đã đồng ý** trong hội thoại ([03-conversations.md](03-conversations.md)). Giờ, nhân viên và phòng của booking lấy từ đề xuất đó. Thanh toán cọc 30% và phần còn lại 70% nằm ở [06-payments.md](06-payments.md). Ảnh preview và chọn ảnh nằm ở [08-jobs.md](08-jobs.md) và [09-gallery.md](09-gallery.md).

## Trạng thái seed mà các ví dụ dùng

Mỗi file contract chạy trên một seed mới (`npm run seed`). Seed là **đầu câu chuyện**: hội thoại `c-linh` ở `"Đang tư vấn"`, chưa có đề xuất nào, **GS-1024 chưa tồn tại**. Các ví dụ của `POST /api/bookings` tự tạo GS-1024 qua API: Thảo gửi đề xuất `p-1` (13:00), Linh đồng ý, Thảo tạo booking. Các ví dụ sau trong file dùng GS-1024 vừa tạo.

| Id | Khách | `status` | Gói | Ngày, giờ | Tiền | Ghi chú |
|---|---|---|---|---|---|---|
| `GS-1021` | `u-linh` · `"Linh"` | `"Đã đặt lịch"` | `pkg-tn-premium`, `quantity` 1 | `2026-10-03`, chụp 08:00–10:00 với Tuấn ở Phòng A, không makeup | 1800000 / 540000 / 1260000, **đã trả đủ** 1800000 | Booking cũ (`conversationId` `null`). Đã chụp, có ảnh preview, chưa có link file. Dùng cho ví dụ *Nhận ảnh* thành công (R6) |
| `GS-1022` | `u-giabao` · `"Hồ Gia Bảo · Lớp 12A3 — đại diện lớp"` (tài khoản `customer2`) | `"Chờ cọc 30%"` | `pkg-ky-yeu-lop`, `quantity` 35 | `2026-10-31`, chụp 08:00–11:00 với Hà ở Phòng A, không makeup | 12250000 / 3675000 / 8575000, chưa trả | Hội thoại `c-giabao`. Dùng cho ví dụ đổi giờ ở G10 |
| `GS-1023` | `u-linh` · `"Linh"` | `"Đã đặt lịch"` | `pkg-tn-premium`, `quantity` 1 | `2026-10-10`, chụp 08:00–10:00 với Tuấn ở Phòng A, không makeup | 1800000 / 540000 / 1260000, đã trả 540000 | Booking cũ (`conversationId` `null`). Đã chụp, có ảnh preview, còn nợ 70%. Chưa có link file |

Lịch bận có sẵn ngày 24/10/2026 ([04-schedule.md](04-schedule.md)): Mai 08:00–12:00, Tuấn 09:00–11:00, Hà và Phòng A 14:00–16:00. Id booking mới tiếp theo là `GS-1024`.

## Quy tắc chung

- **Thứ tự kiểm tra:** `401` (token) → `403` (vai trò) → `404` (id booking trên path) → `403` (booking không phải của người gọi) → `400` (body, query) → `404` (id trong body: hội thoại, đề xuất) → `409` (trạng thái, trùng lịch). Request bị lỗi không thay đổi gì và không tốn id.
- **Hôm nay** là ngày của `APP_NOW` (biến trong `server/.env.example`), giống [03-conversations.md](03-conversations.md). `createdAt` của booking mới là thời điểm thật lúc tạo.
- **Ai thấy booking nào (S4):**
  - customer: chỉ booking của mình. Booking của khách khác → `403`.
  - staff: chỉ booking mình được giao (là `makeup.staffId` hoặc `shoot.staffId`). Booking khác → `403`.
  - admin: mọi booking.
- **Tiền do server tính (R3):** `price` = giá gói × `quantity`. Extra (makeup, thuê trang phục) được ghi vào booking nhưng không cộng vào `price`, để khớp ví dụ của brief: Gói Tốt nghiệp Premium có makeup, giá 1.800.000đ. `deposit` = 30% của `price`, làm tròn tới đồng. `remaining` = `price` − `deposit`.
- **Field lạ trong body bị bỏ qua**, không lưu: `price`, `deposit`, `remaining`, `paidAmount`, `status`, `customerId`, `finalLink`… Không request nào đặt được tiền hay trạng thái của booking.
- **Trạng thái booking chỉ đổi ở các chỗ sau (R6)**, mọi bước nhảy khác bị từ chối bằng `409`:
  - Tạo booking từ đề xuất đã được đồng ý → `"Chờ cọc 30%"` (R2).
  - Cọc thành công đã được VNPay xác nhận ([06-payments.md](06-payments.md)) → `"Đã đặt lịch"` (R4).
  - Khách bấm *Nhận ảnh* (`POST /api/bookings/:id/receive`), khi đã có link file và đã trả đủ → `"Hoàn thành"`. Trả đủ (70% còn lại) chỉ được sau buổi chụp và sau khi khách chọn ảnh ([06-payments.md](06-payments.md)).
  - Admin đổi giờ (`PATCH /api/bookings/:id`) một booking `"Chờ cọc 30%"` mà studio đang giữ tiền cọc (`heldAmount`) → `"Đã đặt lịch"`, tiền đó được tính là cọc ([06-payments.md](06-payments.md)).
  - Admin hủy (`POST /api/bookings/:id/cancel`) → `"Đã hủy"`.
- **Giữ chỗ (R1):** chỉ booking `"Đã đặt lịch"` chiếm lịch của nhân viên và phòng ([04-schedule.md](04-schedule.md)). Tạo booking không kiểm tra trùng lịch, vì `"Chờ cọc 30%"` chưa giữ chỗ. Lịch được kiểm tra lại khi cọc ([06-payments.md](06-payments.md)) và khi đổi giờ (`PATCH`, R7).
- **Hủy (R7):** booking `"Đã hủy"` trả lại nhân viên và phòng ngay (không còn trong `GET /api/schedule`, không làm trùng lịch nữa), việc của nhân viên ([08-jobs.md](08-jobs.md)) vẫn hiện với `bookingStatus` `"Đã hủy"` và không đổi trạng thái được nữa, nhắc lịch chưa gửi ([07-reminders.md](07-reminders.md)) chuyển `"Đã hủy"` và không bao giờ được gửi (R9). Payment còn `"Chờ thanh toán"` nếu có kết quả về sau thì thành `"Thất bại"` ([06-payments.md](06-payments.md)). Tiền đã trả không được hoàn tự động.
- **Trạng thái thanh toán** (`paymentStatus`) do server tính từ `paidAmount`: `0` → `"Chưa thanh toán"`; bằng `deposit` → `"Đã cọc 30%"`; bằng `price` → `"Đã thanh toán đủ"`.
- **Hội thoại:** khi booking có `proposalId` chuyển sang `"Hoàn thành"`, hội thoại của nó cũng chuyển sang `"Hoàn thành"`, trừ khi khách đã bắt đầu một buổi khác (hội thoại đã mở lại, hoặc có đề xuất mới hơn).

## Đối tượng `booking`

Mọi booking có cùng các field. Field không dùng tới thì là `null`.

| Field | Kiểu | Ghi chú |
|---|---|---|
| `id` | string | `GS-1024`… |
| `status` | string | `"Chờ cọc 30%"` · `"Đã đặt lịch"` · `"Hoàn thành"` · `"Đã hủy"` |
| `customer` | object | `{id, name, phone}` của khách. `phone` là `null` khi khách chưa thêm số ([01-auth.md](01-auth.md)) |
| `conversationId` | string \| null | Hội thoại tạo ra booking, `null` với booking cũ |
| `proposalId` | string \| null | Đề xuất đã được đồng ý, `null` với booking cũ |
| `service` | object | `{id, name}`, vd. `{"id": "svc-tot-nghiep", "name": "Tốt nghiệp"}` |
| `package` | object | `{id, name, durationMinutes, editedPhotos}`. `editedPhotos` là số ảnh tối đa khách được chọn ở G9. Lấy lúc tạo booking, sửa gói sau đó không đổi |
| `shootType` | string | Loại buổi chụp, vd. `"Tốt nghiệp cá nhân"` |
| `quantity` | integer | Số người (gói tính theo người) hoặc số gói |
| `date` | string | Ngày chụp, `YYYY-MM-DD` |
| `makeup` | object \| null | `{start, end, staffId, staffName}`, `null` nếu không makeup |
| `shoot` | object | `{start, end, staffId, staffName, roomId, roomName}` |
| `extras` | object[] | `[{id, name}]`, có thể `[]` |
| `price` | integer | Tổng tiền, đồng, do server tính |
| `deposit` | integer | Cọc 30%, do server tính |
| `remaining` | integer | Phần còn lại 70%, do server tính |
| `paidAmount` | integer | Số tiền đã trả thành công (đã được VNPay xác nhận) |
| `paymentStatus` | string | `"Chưa thanh toán"` · `"Đã cọc 30%"` · `"Đã thanh toán đủ"` |
| `heldAmount` | integer | Tiền VNPay đã nhận nhưng chưa dùng được cho booking ([06-payments.md](06-payments.md), *Tiền đã nhận nhưng chưa giữ được lịch*). Bình thường là `0`. Không nằm trong `paidAmount` |
| `finalLink` | string \| null | Link tải file ảnh cuối, admin thêm ở G10. Customer chỉ nhận được link khi đã trả đủ; chưa trả đủ thì `null` |
| `finalLinkReady` | boolean | `true` khi admin đã thêm link, kể cả khi customer chưa trả đủ nên `finalLink` còn `null` |
| `note` | string \| null | Ghi chú của admin khi tạo |
| `cancelReason` | string \| null | Lý do hủy, chỉ có khi `"Đã hủy"` |
| `createdAt` | string | Thời điểm |

---

## `POST /api/bookings`

Admin tạo booking từ đề xuất khách đã đồng ý (G6, **R2**). Trên màn hình, nút *Tạo booking* bị khóa cho tới khi đề xuất ở `"Đã đồng ý"`; nếu vẫn gửi, server trả `409`.

- **Vai trò:** admin.

**Body** (`application/json`)

| Field | Kiểu | Bắt buộc | Giới hạn |
|---|---|---|---|
| `conversationId` | string | có | Id hội thoại có thật, tối đa 50 ký tự |
| `proposalId` | string | có | Id một đề xuất trong hội thoại đó, tối đa 50 ký tự |
| `packageId` | string | có | Id một gói có thật (xem `GET /api/services`). `service` của booking là dịch vụ chứa gói này |
| `shootType` | string | có | 1–100 ký tự, sau khi bỏ khoảng trắng hai đầu |
| `extraIds` | string[] | không | Mỗi phần tử là `ex-makeup` hoặc `ex-costume`, không trùng nhau. Mặc định `[]` |
| `quantity` | integer | không | 1–200. Mặc định `1` |
| `note` | string | không | Tối đa 500 ký tự. Mặc định `null` |

Field khác bị bỏ qua (xem *Field lạ* ở Quy tắc chung). Khách, ngày, giờ, nhân viên và phòng lấy từ đề xuất, không lấy từ body.

**201 Created**: `{"booking": booking}` với `status = "Chờ cọc 30%"`, `paidAmount = 0`, `conversationId` và `proposalId` của đề xuất. Hội thoại giữ `"Đã chốt lịch"`.

**Lỗi**
- `400 VALIDATION`: mỗi field sai một thông báo trong `fields`, khóa đúng tên field ở bảng trên.
- `401 UNAUTHENTICATED`: thiếu token hoặc token không hợp lệ.
- `403 FORBIDDEN`: vai trò không phải admin.
- `404 NOT_FOUND`: không có hội thoại với `conversationId`, hoặc hội thoại không có đề xuất với `proposalId`.
- `409 CONFLICT`: đề xuất chưa được khách đồng ý (`"Chờ khách trả lời"` hoặc `"Đã từ chối"`) (R2); hoặc đề xuất đã có booking.

### Ví dụ: chuẩn bị — Thảo gửi đề xuất 13:00 cho Linh (p-1)

Request của [03-conversations.md](03-conversations.md), tạo trạng thái cho các ví dụ sau. Mai 13:00–14:00, Tuấn 14:00–16:00 và Phòng B ngày 24/10/2026 đang trống.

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

### Ví dụ: khách tạo booking

```http
POST /api/bookings
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"conversationId": "c-linh", "proposalId": "p-1", "packageId": "pkg-tn-premium", "shootType": "Tốt nghiệp cá nhân"}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Chỉ admin mới tạo được booking."}}
```

### Ví dụ: tạo booking khi Linh chưa đồng ý p-1 (R2)

```http
POST /api/bookings
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"conversationId": "c-linh", "proposalId": "p-1", "packageId": "pkg-tn-premium", "shootType": "Tốt nghiệp cá nhân", "extraIds": ["ex-makeup"]}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "Khách chưa đồng ý đề xuất này, chưa tạo được booking."}}
```

### Ví dụ: body sai

```http
POST /api/bookings
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"conversationId": "c-linh", "proposalId": "p-1", "packageId": "pkg-khong-co", "shootType": "  ", "quantity": 0}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Dữ liệu chưa hợp lệ.", "fields": {"packageId": "Gói không tồn tại.", "shootType": "Nhập loại buổi chụp.", "quantity": "Số lượng phải là số nguyên từ 1 đến 200."}}}
```

### Ví dụ: đề xuất không tồn tại

```http
POST /api/bookings
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"conversationId": "c-linh", "proposalId": "p-99", "packageId": "pkg-tn-premium", "shootType": "Tốt nghiệp cá nhân"}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy đề xuất p-99 trong hội thoại c-linh."}}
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

### Ví dụ: Thảo tạo GS-1024 từ p-1, body gửi kèm giá và trạng thái (R2, R3)

`price`, `deposit` và `status` trong body bị bỏ qua. Server lấy giá từ gói (1.800.000đ), tính cọc 540.000đ và phần còn lại 1.260.000đ, booking ở `"Chờ cọc 30%"`, gắn với `c-linh` và `p-1`.

```http
POST /api/bookings
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"conversationId": "c-linh", "proposalId": "p-1", "packageId": "pkg-tn-premium", "shootType": "Tốt nghiệp cá nhân", "extraIds": ["ex-makeup"], "price": 1000, "deposit": 0, "status": "Hoàn thành"}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"booking": {"id": "GS-1024", "status": "Chờ cọc 30%", "customer": {"id": "u-linh", "name": "Linh", "phone": null}, "conversationId": "c-linh", "proposalId": "p-1", "service": {"id": "svc-tot-nghiep", "name": "Tốt nghiệp"}, "package": {"id": "pkg-tn-premium", "name": "Gói Tốt nghiệp Premium", "durationMinutes": 120, "editedPhotos": 30}, "shootType": "Tốt nghiệp cá nhân", "quantity": 1, "date": "2026-10-24", "makeup": {"start": "13:00", "end": "14:00", "staffId": "u-mai", "staffName": "Mai"}, "shoot": {"start": "14:00", "end": "16:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-b", "roomName": "Phòng B"}, "extras": [{"id": "ex-makeup", "name": "Makeup"}], "price": 1800000, "deposit": 540000, "remaining": 1260000, "paidAmount": 0, "paymentStatus": "Chưa thanh toán", "heldAmount": 0, "finalLink": null, "finalLinkReady": false, "note": null, "cancelReason": null, "createdAt": "…"}}
```

### Ví dụ: tạo booking lần hai từ p-1

```http
POST /api/bookings
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"conversationId": "c-linh", "proposalId": "p-1", "packageId": "pkg-tn-premium", "shootType": "Tốt nghiệp cá nhân"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "Đề xuất này đã có booking GS-1024."}}
```

---

## `GET /api/bookings`

Danh sách booking, ngày chụp muộn nhất trước (theo `date`, rồi `id`; thứ tự cố định, không có tham số sắp xếp). Khách chỉ thấy booking của mình (*Lịch chụp của tôi*, G7, S4). Admin thấy tất cả, kèm trạng thái thanh toán (G10).

- **Vai trò:** customer, admin.

**Query**

| Field | Kiểu | Bắt buộc | Giới hạn |
|---|---|---|---|
| `status` | string | không | Đúng một trong 4 trạng thái booking (nhớ URL-encode). So khớp nguyên chuỗi với danh sách này, không đưa vào câu truy vấn dạng chuỗi (S1) |

Tham số query khác bị bỏ qua.

**200 OK**: `{"bookings": [booking, …]}`

**Lỗi**
- `400 VALIDATION`: `status` không phải một trong 4 trạng thái booking, thông báo ở `fields.status`.
- `401 UNAUTHENTICATED`: thiếu token hoặc token không hợp lệ.
- `403 FORBIDDEN`: vai trò `staff`, `superadmin` (nhân viên xem việc của mình ở [08-jobs.md](08-jobs.md)).

### Ví dụ: Linh xem Lịch chụp của tôi

```http
GET /api/bookings
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"bookings": [
  {"id": "GS-1024", "status": "Chờ cọc 30%", "customer": {"id": "u-linh", "name": "Linh", "phone": null}, "conversationId": "c-linh", "proposalId": "p-1", "service": {"id": "svc-tot-nghiep", "name": "Tốt nghiệp"}, "package": {"id": "pkg-tn-premium", "name": "Gói Tốt nghiệp Premium", "durationMinutes": 120, "editedPhotos": 30}, "shootType": "Tốt nghiệp cá nhân", "quantity": 1, "date": "2026-10-24", "makeup": {"start": "13:00", "end": "14:00", "staffId": "u-mai", "staffName": "Mai"}, "shoot": {"start": "14:00", "end": "16:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-b", "roomName": "Phòng B"}, "extras": [{"id": "ex-makeup", "name": "Makeup"}], "price": 1800000, "deposit": 540000, "remaining": 1260000, "paidAmount": 0, "paymentStatus": "Chưa thanh toán", "heldAmount": 0, "finalLink": null, "finalLinkReady": false, "note": null, "cancelReason": null, "createdAt": "…"},
  {"id": "GS-1023", "status": "Đã đặt lịch", "customer": {"id": "u-linh", "name": "Linh", "phone": null}, "conversationId": null, "proposalId": null, "service": {"id": "svc-tot-nghiep", "name": "Tốt nghiệp"}, "package": {"id": "pkg-tn-premium", "name": "Gói Tốt nghiệp Premium", "durationMinutes": 120, "editedPhotos": 30}, "shootType": "Tốt nghiệp ngoại cảnh", "quantity": 1, "date": "2026-10-10", "makeup": null, "shoot": {"start": "08:00", "end": "10:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-a", "roomName": "Phòng A"}, "extras": [], "price": 1800000, "deposit": 540000, "remaining": 1260000, "paidAmount": 540000, "paymentStatus": "Đã cọc 30%", "heldAmount": 0, "finalLink": null, "finalLinkReady": false, "note": null, "cancelReason": null, "createdAt": "2026-09-28T10:00:00+07:00"},
  {"id": "GS-1021", "status": "Đã đặt lịch", "customer": {"id": "u-linh", "name": "Linh", "phone": null}, "conversationId": null, "proposalId": null, "service": {"id": "svc-tot-nghiep", "name": "Tốt nghiệp"}, "package": {"id": "pkg-tn-premium", "name": "Gói Tốt nghiệp Premium", "durationMinutes": 120, "editedPhotos": 30}, "shootType": "Tốt nghiệp cùng gia đình", "quantity": 1, "date": "2026-10-03", "makeup": null, "shoot": {"start": "08:00", "end": "10:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-a", "roomName": "Phòng A"}, "extras": [], "price": 1800000, "deposit": 540000, "remaining": 1260000, "paidAmount": 1800000, "paymentStatus": "Đã thanh toán đủ", "heldAmount": 0, "finalLink": null, "finalLinkReady": false, "note": null, "cancelReason": null, "createdAt": "2026-09-20T09:00:00+07:00"}
]}
```

### Ví dụ: customer2 chỉ thấy booking của mình (S4)

```http
GET /api/bookings
Authorization: Bearer {{token:customer2}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"bookings": [
  {"id": "GS-1022", "status": "Chờ cọc 30%", "customer": {"id": "u-giabao", "name": "Hồ Gia Bảo · Lớp 12A3 — đại diện lớp", "phone": null}, "conversationId": "c-giabao", "proposalId": null, "service": {"id": "svc-ky-yeu", "name": "Kỷ yếu lớp"}, "package": {"id": "pkg-ky-yeu-lop", "name": "Gói Kỷ yếu lớp", "durationMinutes": 180, "editedPhotos": 5}, "shootType": "Kỷ yếu lớp 12A3", "quantity": 35, "date": "2026-10-31", "makeup": null, "shoot": {"start": "08:00", "end": "11:00", "staffId": "u-ha", "staffName": "Hà", "roomId": "room-a", "roomName": "Phòng A"}, "extras": [{"id": "ex-costume", "name": "Thuê trang phục"}], "price": 12250000, "deposit": 3675000, "remaining": 8575000, "paidAmount": 0, "paymentStatus": "Chưa thanh toán", "heldAmount": 0, "finalLink": null, "finalLinkReady": false, "note": null, "cancelReason": null, "createdAt": "2026-10-19T20:30:00+07:00"}
]}
```

### Ví dụ: Thảo lọc booking "Chờ cọc 30%"

```http
GET /api/bookings?status=Ch%E1%BB%9D%20c%E1%BB%8Dc%2030%25
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"bookings": [
  {"id": "GS-1022", "status": "Chờ cọc 30%", "customer": {"id": "u-giabao", "name": "Hồ Gia Bảo · Lớp 12A3 — đại diện lớp", "phone": null}, "conversationId": "c-giabao", "proposalId": null, "service": {"id": "svc-ky-yeu", "name": "Kỷ yếu lớp"}, "package": {"id": "pkg-ky-yeu-lop", "name": "Gói Kỷ yếu lớp", "durationMinutes": 180, "editedPhotos": 5}, "shootType": "Kỷ yếu lớp 12A3", "quantity": 35, "date": "2026-10-31", "makeup": null, "shoot": {"start": "08:00", "end": "11:00", "staffId": "u-ha", "staffName": "Hà", "roomId": "room-a", "roomName": "Phòng A"}, "extras": [{"id": "ex-costume", "name": "Thuê trang phục"}], "price": 12250000, "deposit": 3675000, "remaining": 8575000, "paidAmount": 0, "paymentStatus": "Chưa thanh toán", "heldAmount": 0, "finalLink": null, "finalLinkReady": false, "note": null, "cancelReason": null, "createdAt": "2026-10-19T20:30:00+07:00"},
  {"id": "GS-1024", "status": "Chờ cọc 30%", "customer": {"id": "u-linh", "name": "Linh", "phone": null}, "conversationId": "c-linh", "proposalId": "p-1", "service": {"id": "svc-tot-nghiep", "name": "Tốt nghiệp"}, "package": {"id": "pkg-tn-premium", "name": "Gói Tốt nghiệp Premium", "durationMinutes": 120, "editedPhotos": 30}, "shootType": "Tốt nghiệp cá nhân", "quantity": 1, "date": "2026-10-24", "makeup": {"start": "13:00", "end": "14:00", "staffId": "u-mai", "staffName": "Mai"}, "shoot": {"start": "14:00", "end": "16:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-b", "roomName": "Phòng B"}, "extras": [{"id": "ex-makeup", "name": "Makeup"}], "price": 1800000, "deposit": 540000, "remaining": 1260000, "paidAmount": 0, "paymentStatus": "Chưa thanh toán", "heldAmount": 0, "finalLink": null, "finalLinkReady": false, "note": null, "cancelReason": null, "createdAt": "…"}
]}
```

### Ví dụ: lọc theo trạng thái không có

```http
GET /api/bookings?status=abc
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Dữ liệu chưa hợp lệ.", "fields": {"status": "Trạng thái phải là Chờ cọc 30%, Đã đặt lịch, Hoàn thành hoặc Đã hủy."}}}
```

### Ví dụ: lọc bằng chuỗi SQL (S1)

`status` là `' OR '1'='1`. Không nằm trong danh sách 4 trạng thái nên bị từ chối; không bao giờ trả thêm booking của khách khác.

```http
GET /api/bookings?status=%27%20OR%20%271%27%3D%271
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Dữ liệu chưa hợp lệ.", "fields": {"status": "Trạng thái phải là Chờ cọc 30%, Đã đặt lịch, Hoàn thành hoặc Đã hủy."}}}
```

### Ví dụ: nhân viên xem danh sách booking

```http
GET /api/bookings
Authorization: Bearer {{token:mai}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Bạn không có quyền xem danh sách booking."}}
```

### Ví dụ: không có token

```http
GET /api/bookings
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHENTICATED", "message": "Bạn cần đăng nhập."}}
```

---

## `GET /api/bookings/:id`

Một booking (G7 chi tiết booking, G9 trước khi nhận ảnh, G10 admin xem, G8 nhân viên xem booking mình được giao).

- **Vai trò:** customer (chỉ booking của mình), admin, staff (chỉ booking mình được giao).

**Path:** `id`, tối đa 50 ký tự.

**200 OK**: `{"booking": booking}`

**Lỗi**
- `401 UNAUTHENTICATED`: thiếu token hoặc token không hợp lệ.
- `403 FORBIDDEN`: vai trò `superadmin`; khách xem booking của khách khác; nhân viên xem booking không được giao (S4).
- `404 NOT_FOUND`: không có booking với id đó.

### Ví dụ: Linh mở GS-1024

```http
GET /api/bookings/GS-1024
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"booking": {"id": "GS-1024", "status": "Chờ cọc 30%", "customer": {"id": "u-linh", "name": "Linh", "phone": null}, "conversationId": "c-linh", "proposalId": "p-1", "service": {"id": "svc-tot-nghiep", "name": "Tốt nghiệp"}, "package": {"id": "pkg-tn-premium", "name": "Gói Tốt nghiệp Premium", "durationMinutes": 120, "editedPhotos": 30}, "shootType": "Tốt nghiệp cá nhân", "quantity": 1, "date": "2026-10-24", "makeup": {"start": "13:00", "end": "14:00", "staffId": "u-mai", "staffName": "Mai"}, "shoot": {"start": "14:00", "end": "16:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-b", "roomName": "Phòng B"}, "extras": [{"id": "ex-makeup", "name": "Makeup"}], "price": 1800000, "deposit": 540000, "remaining": 1260000, "paidAmount": 0, "paymentStatus": "Chưa thanh toán", "heldAmount": 0, "finalLink": null, "finalLinkReady": false, "note": null, "cancelReason": null, "createdAt": "…"}}
```

### Ví dụ: customer2 mở GS-1024 của Linh (S4)

```http
GET /api/bookings/GS-1024
Authorization: Bearer {{token:customer2}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Bạn không có quyền xem booking này."}}
```

### Ví dụ: Mai xem booking mình được giao makeup

```http
GET /api/bookings/GS-1024
Authorization: Bearer {{token:mai}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"booking": {"id": "GS-1024", "status": "Chờ cọc 30%", "customer": {"id": "u-linh", "name": "Linh", "phone": null}, "conversationId": "c-linh", "proposalId": "p-1", "service": {"id": "svc-tot-nghiep", "name": "Tốt nghiệp"}, "package": {"id": "pkg-tn-premium", "name": "Gói Tốt nghiệp Premium", "durationMinutes": 120, "editedPhotos": 30}, "shootType": "Tốt nghiệp cá nhân", "quantity": 1, "date": "2026-10-24", "makeup": {"start": "13:00", "end": "14:00", "staffId": "u-mai", "staffName": "Mai"}, "shoot": {"start": "14:00", "end": "16:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-b", "roomName": "Phòng B"}, "extras": [{"id": "ex-makeup", "name": "Makeup"}], "price": 1800000, "deposit": 540000, "remaining": 1260000, "paidAmount": 0, "paymentStatus": "Chưa thanh toán", "heldAmount": 0, "finalLink": null, "finalLinkReady": false, "note": null, "cancelReason": null, "createdAt": "…"}}
```

### Ví dụ: staff3 xem booking không được giao (S4)

```http
GET /api/bookings/GS-1024
Authorization: Bearer {{token:staff3}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Bạn không có quyền xem booking này."}}
```

### Ví dụ: booking không tồn tại

```http
GET /api/bookings/GS-9999
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy booking GS-9999."}}
```

---

## `PATCH /api/bookings/:id`

Admin đổi ngày, giờ, nhân viên hoặc phòng của booking (G10, **R7**). Server kiểm tra trùng lịch tại giờ mới đúng như `POST /api/schedule/check` ([04-schedule.md](04-schedule.md)), bỏ qua các khung giờ của chính booking này. Trùng thì từ chối bằng `409` và nói rõ ai hoặc phòng nào bận lúc nào. Giá, gói và trạng thái không đổi. Nếu booking `"Đã đặt lịch"`, việc của nhân viên và nhắc lịch chưa gửi đi theo giờ mới.

Front-end nên gọi `POST /api/schedule/check` với `excludeBookingId` trước để hiện lý do trùng và giờ gợi ý bằng chữ. Endpoint này kiểm tra lại lần nữa khi lưu.

- **Vai trò:** admin.

**Body** (`application/json`): cùng các field và giới hạn với body của `POST /api/schedule/check`, trừ `excludeBookingId` (server tự dùng id trên path). Field khác (`status`, `price`…) bị bỏ qua.

| Field | Kiểu | Bắt buộc | Giới hạn |
|---|---|---|---|
| `date` | string | có | `YYYY-MM-DD`, ngày có thật, từ hôm nay trở đi |
| `makeup` | object \| null | không | `null` hoặc không gửi = không makeup |
| `makeup.start` | string | có, nếu có `makeup` | `HH:mm`, từ 08:00 |
| `makeup.end` | string | có, nếu có `makeup` | `HH:mm`, sau `makeup.start`, không sau `shoot.start` |
| `makeup.staffId` | string | có, nếu có `makeup` | id nhân viên có `skill` `makeup` |
| `shoot` | object | có | |
| `shoot.start` | string | có | `HH:mm`, từ 08:00 |
| `shoot.end` | string | có | `HH:mm`, sau `shoot.start`, tới 20:00 |
| `shoot.staffId` | string | có | id nhân viên có `skill` `photo` |
| `shoot.roomId` | string | có | id phòng có thật |

**200 OK**: `{"booking": booking}` với `date`, `makeup`, `shoot` mới.

**Lỗi**
- `400 VALIDATION`: một thông báo cho mỗi field sai trong `fields`, khóa viết có dấu chấm (`"shoot.end"`, `"makeup.staffId"`), như [04-schedule.md](04-schedule.md).
- `401 UNAUTHENTICATED`: thiếu token hoặc token không hợp lệ.
- `403 FORBIDDEN`: vai trò không phải admin.
- `404 NOT_FOUND`: không có booking với id đó.
- `409 CONFLICT`: booking đã `"Hoàn thành"` hoặc `"Đã hủy"`; hoặc giờ mới trùng lịch (`message` nói rõ ai bận lúc nào và giờ trống gần nhất, cùng dạng với [03-conversations.md](03-conversations.md)).

### Ví dụ: đổi giờ sai dữ liệu

```http
PATCH /api/bookings/GS-1022
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"date": "2026-10-31", "shoot": {"start": "11:00", "end": "09:00", "staffId": "u-mai", "roomId": "room-b"}}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Dữ liệu chưa hợp lệ.", "fields": {"shoot.end": "Giờ kết thúc phải sau giờ bắt đầu.", "shoot.staffId": "Mai không chụp ảnh. Chọn thợ chụp."}}}
```

### Ví dụ: dời GS-1024 sang makeup 09:00 với Mai (R7)

Không đổi gì: GS-1024 vẫn makeup 13:00–14:00, chụp 14:00–16:00.

```http
PATCH /api/bookings/GS-1024
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"date": "2026-10-24", "makeup": {"start": "09:00", "end": "10:00", "staffId": "u-mai"}, "shoot": {"start": "10:00", "end": "12:00", "staffId": "u-tuan", "roomId": "room-b"}}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "Trùng lịch: Mai đã có lịch 08:00–12:00, Tuấn đã có lịch 09:00–11:00 ngày 24/10/2026. Giờ trống gần nhất: makeup 13:00–14:00 với Mai, chụp 14:00–16:00 với Tuấn ở Phòng B."}}
```

### Ví dụ: đổi sang giờ bị trùng phòng (R7)

```http
PATCH /api/bookings/GS-1022
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"date": "2026-10-24", "makeup": null, "shoot": {"start": "14:00", "end": "17:00", "staffId": "u-ha", "roomId": "room-a"}}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "Trùng lịch: Hà đã có lịch 14:00–16:00, Phòng A đã có lịch 14:00–16:00 ngày 24/10/2026. Giờ trống gần nhất: chụp 14:00–17:00 với Tuấn ở Phòng B."}}
```

### Ví dụ: khách đổi giờ

```http
PATCH /api/bookings/GS-1024
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"date": "2026-10-24", "makeup": null, "shoot": {"start": "16:00", "end": "18:00", "staffId": "u-tuan", "roomId": "room-b"}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Chỉ admin mới đổi được booking."}}
```

### Ví dụ: Thảo dời GS-1022 sang buổi chiều, body có cả status (R6, R7)

Giờ mới trống nên được lưu. `status` trong body bị bỏ qua: booking vẫn `"Chờ cọc 30%"`.

```http
PATCH /api/bookings/GS-1022
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"date": "2026-10-31", "makeup": null, "shoot": {"start": "13:00", "end": "16:00", "staffId": "u-ha", "roomId": "room-a"}, "status": "Hoàn thành"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"booking": {"id": "GS-1022", "status": "Chờ cọc 30%", "customer": {"id": "u-giabao", "name": "Hồ Gia Bảo · Lớp 12A3 — đại diện lớp", "phone": null}, "conversationId": "c-giabao", "proposalId": null, "service": {"id": "svc-ky-yeu", "name": "Kỷ yếu lớp"}, "package": {"id": "pkg-ky-yeu-lop", "name": "Gói Kỷ yếu lớp", "durationMinutes": 180, "editedPhotos": 5}, "shootType": "Kỷ yếu lớp 12A3", "quantity": 35, "date": "2026-10-31", "makeup": null, "shoot": {"start": "13:00", "end": "16:00", "staffId": "u-ha", "staffName": "Hà", "roomId": "room-a", "roomName": "Phòng A"}, "extras": [{"id": "ex-costume", "name": "Thuê trang phục"}], "price": 12250000, "deposit": 3675000, "remaining": 8575000, "paidAmount": 0, "paymentStatus": "Chưa thanh toán", "heldAmount": 0, "finalLink": null, "finalLinkReady": false, "note": null, "cancelReason": null, "createdAt": "2026-10-19T20:30:00+07:00"}}
```

---

## `PUT /api/bookings/:id/final-link`

Admin thêm hoặc thay link tải file ảnh cuối (G10). Chỉ được khi booking ở `"Đã đặt lịch"` (đã cọc, buổi chụp đã được giữ chỗ). Khách chỉ bấm *Nhận ảnh* được khi đã có link và đã trả đủ.

- **Vai trò:** admin.

**Body** (`application/json`)

| Field | Kiểu | Bắt buộc | Giới hạn |
|---|---|---|---|
| `url` | string | có | Bắt đầu bằng `https://`, 12–500 ký tự |

Field khác bị bỏ qua.

**200 OK**: `{"booking": booking}` với `finalLink = url`.

**Lỗi**
- `400 VALIDATION`: thiếu `url`, không bắt đầu bằng `https://` hoặc quá dài, thông báo ở `fields.url`.
- `401 UNAUTHENTICATED`: thiếu token hoặc token không hợp lệ.
- `403 FORBIDDEN`: vai trò không phải admin (S4).
- `404 NOT_FOUND`: không có booking với id đó.
- `409 CONFLICT`: booking không ở `"Đã đặt lịch"` (chưa cọc, đã hoàn thành hoặc đã hủy).

### Ví dụ: Linh tự thêm link file (S4)

```http
PUT /api/bookings/GS-1023/final-link
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"url": "https://drive.example.com/gradstudio/GS-1023"}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Chỉ admin mới thêm được link file."}}
```

### Ví dụ: thêm link cho booking chưa cọc

```http
PUT /api/bookings/GS-1024/final-link
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"url": "https://drive.example.com/gradstudio/GS-1024"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "Booking GS-1024 chưa cọc, chưa thêm được link file."}}
```

### Ví dụ: link không hợp lệ

```http
PUT /api/bookings/GS-1023/final-link
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"url": "drive/GS-1023"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Dữ liệu chưa hợp lệ.", "fields": {"url": "Link phải bắt đầu bằng https://."}}}
```

### Ví dụ: Thảo thêm link file cho GS-1023

```http
PUT /api/bookings/GS-1023/final-link
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"url": "https://drive.example.com/gradstudio/GS-1023"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"booking": {"id": "GS-1023", "status": "Đã đặt lịch", "customer": {"id": "u-linh", "name": "Linh", "phone": null}, "conversationId": null, "proposalId": null, "service": {"id": "svc-tot-nghiep", "name": "Tốt nghiệp"}, "package": {"id": "pkg-tn-premium", "name": "Gói Tốt nghiệp Premium", "durationMinutes": 120, "editedPhotos": 30}, "shootType": "Tốt nghiệp ngoại cảnh", "quantity": 1, "date": "2026-10-10", "makeup": null, "shoot": {"start": "08:00", "end": "10:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-a", "roomName": "Phòng A"}, "extras": [], "price": 1800000, "deposit": 540000, "remaining": 1260000, "paidAmount": 540000, "paymentStatus": "Đã cọc 30%", "heldAmount": 0, "finalLink": "https://drive.example.com/gradstudio/GS-1023", "finalLinkReady": true, "note": null, "cancelReason": null, "createdAt": "2026-09-28T10:00:00+07:00"}}
```

### Ví dụ: Thảo thêm link file cho GS-1021

```http
PUT /api/bookings/GS-1021/final-link
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"url": "https://drive.example.com/gradstudio/GS-1021"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"booking": {"id": "GS-1021", "status": "Đã đặt lịch", "customer": {"id": "u-linh", "name": "Linh", "phone": null}, "conversationId": null, "proposalId": null, "service": {"id": "svc-tot-nghiep", "name": "Tốt nghiệp"}, "package": {"id": "pkg-tn-premium", "name": "Gói Tốt nghiệp Premium", "durationMinutes": 120, "editedPhotos": 30}, "shootType": "Tốt nghiệp cùng gia đình", "quantity": 1, "date": "2026-10-03", "makeup": null, "shoot": {"start": "08:00", "end": "10:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-a", "roomName": "Phòng A"}, "extras": [], "price": 1800000, "deposit": 540000, "remaining": 1260000, "paidAmount": 1800000, "paymentStatus": "Đã thanh toán đủ", "heldAmount": 0, "finalLink": "https://drive.example.com/gradstudio/GS-1021", "finalLinkReady": true, "note": null, "cancelReason": null, "createdAt": "2026-09-20T09:00:00+07:00"}}
```

---

## `POST /api/bookings/:id/receive`

Khách bấm *Nhận ảnh* (G9, **R6**). Chỉ được khi booking `"Đã đặt lịch"`, đã có `finalLink` và đã trả đủ. Booking chuyển `"Hoàn thành"`; nếu booking được tạo từ một đề xuất, hội thoại của nó cũng chuyển `"Hoàn thành"`.

- **Vai trò:** customer (chỉ booking của mình).
- **Body:** không có. Body gửi kèm bị bỏ qua.

**200 OK**: `{"booking": booking}` với `status = "Hoàn thành"`.

**Lỗi**
- `401 UNAUTHENTICATED`: thiếu token hoặc token không hợp lệ.
- `403 FORBIDDEN`: vai trò không phải customer, hoặc booking của khách khác.
- `404 NOT_FOUND`: không có booking với id đó.
- `409 CONFLICT`, kiểm tra theo thứ tự: booking không ở `"Đã đặt lịch"`; chưa có `finalLink`; chưa trả đủ (`paidAmount` < `price`).

### Ví dụ: admin bấm Nhận ảnh

```http
POST /api/bookings/GS-1021/receive
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Chỉ khách hàng mới nhận ảnh được."}}
```

### Ví dụ: customer2 nhận ảnh của Linh (S4)

```http
POST /api/bookings/GS-1021/receive
Authorization: Bearer {{token:customer2}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Bạn không có quyền với booking này."}}
```

### Ví dụ: Linh nhận ảnh GS-1024 khi chưa cọc (R6)

```http
POST /api/bookings/GS-1024/receive
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "Booking GS-1024 đang Chờ cọc 30%, chưa nhận ảnh được."}}
```

### Ví dụ: Linh nhận ảnh GS-1023 khi còn nợ 70% (R6)

```http
POST /api/bookings/GS-1023/receive
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "Còn 1.260.000đ chưa thanh toán. Thanh toán phần còn lại trước khi nhận ảnh."}}
```

### Ví dụ: Linh nhận ảnh GS-1021 — Hoàn thành (R6)

GS-1021 đã trả đủ và vừa có link file.

```http
POST /api/bookings/GS-1021/receive
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"booking": {"id": "GS-1021", "status": "Hoàn thành", "customer": {"id": "u-linh", "name": "Linh", "phone": null}, "conversationId": null, "proposalId": null, "service": {"id": "svc-tot-nghiep", "name": "Tốt nghiệp"}, "package": {"id": "pkg-tn-premium", "name": "Gói Tốt nghiệp Premium", "durationMinutes": 120, "editedPhotos": 30}, "shootType": "Tốt nghiệp cùng gia đình", "quantity": 1, "date": "2026-10-03", "makeup": null, "shoot": {"start": "08:00", "end": "10:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-a", "roomName": "Phòng A"}, "extras": [], "price": 1800000, "deposit": 540000, "remaining": 1260000, "paidAmount": 1800000, "paymentStatus": "Đã thanh toán đủ", "heldAmount": 0, "finalLink": "https://drive.example.com/gradstudio/GS-1021", "finalLinkReady": true, "note": null, "cancelReason": null, "createdAt": "2026-09-20T09:00:00+07:00"}}
```

### Ví dụ: nhận ảnh lần hai

```http
POST /api/bookings/GS-1021/receive
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "Booking GS-1021 đã hoàn thành."}}
```

---

## `POST /api/bookings/:id/cancel`

Admin hủy booking (G10, **R7**). Booking chuyển `"Đã hủy"`, trả lại nhân viên và phòng, khóa việc của nhân viên và dừng nhắc lịch chưa gửi (xem *Hủy* ở Quy tắc chung). Tiền đã trả không được hoàn tự động.

- **Vai trò:** admin.

**Body** (`application/json`)

| Field | Kiểu | Bắt buộc | Giới hạn |
|---|---|---|---|
| `reason` | string | có | 1–500 ký tự, sau khi bỏ khoảng trắng hai đầu |

Field khác bị bỏ qua.

**200 OK**: `{"booking": booking}` với `status = "Đã hủy"`, `cancelReason = reason`.

**Lỗi**
- `400 VALIDATION`: thiếu, rỗng hoặc quá dài `reason`, thông báo ở `fields.reason`.
- `401 UNAUTHENTICATED`: thiếu token hoặc token không hợp lệ.
- `403 FORBIDDEN`: vai trò không phải admin (S4).
- `404 NOT_FOUND`: không có booking với id đó.
- `409 CONFLICT`: booking đã `"Hoàn thành"` hoặc `"Đã hủy"`.

### Ví dụ: Linh hủy booking (S4)

```http
POST /api/bookings/GS-1023/cancel
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"reason": "Đổi ý."}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Chỉ admin mới hủy được booking."}}
```

### Ví dụ: hủy không có lý do

```http
POST /api/bookings/GS-1023/cancel
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"reason": ""}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Dữ liệu chưa hợp lệ.", "fields": {"reason": "Nhập lý do hủy."}}}
```

### Ví dụ: hủy booking đã hoàn thành

```http
POST /api/bookings/GS-1021/cancel
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"reason": "Khách đổi ý."}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "Booking GS-1021 đã hoàn thành, không hủy được."}}
```

### Ví dụ: lịch ngày 10/10/2026 trước khi hủy GS-1023

Request của [04-schedule.md](04-schedule.md). GS-1023 (`"Đã đặt lịch"`) đang giữ Tuấn và Phòng A 08:00–10:00.

```http
GET /api/schedule?date=2026-10-10
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"date": "2026-10-10", "rows": [{"resourceId": "u-mai", "resourceName": "Mai", "kind": "staff", "busy": []}, {"resourceId": "u-tuan", "resourceName": "Tuấn", "kind": "staff", "busy": [{"start": "08:00", "end": "10:00", "label": "GS-1023 · Linh"}]}, {"resourceId": "u-ha", "resourceName": "Hà", "kind": "staff", "busy": []}, {"resourceId": "room-a", "resourceName": "Phòng A", "kind": "room", "busy": [{"start": "08:00", "end": "10:00", "label": "GS-1023 · Linh"}]}, {"resourceId": "room-b", "resourceName": "Phòng B", "kind": "room", "busy": []}]}
```

### Ví dụ: Thảo hủy GS-1023 (R7)

```http
POST /api/bookings/GS-1023/cancel
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"reason": "Khách xin hủy buổi chụp ngoại cảnh."}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"booking": {"id": "GS-1023", "status": "Đã hủy", "customer": {"id": "u-linh", "name": "Linh", "phone": null}, "conversationId": null, "proposalId": null, "service": {"id": "svc-tot-nghiep", "name": "Tốt nghiệp"}, "package": {"id": "pkg-tn-premium", "name": "Gói Tốt nghiệp Premium", "durationMinutes": 120, "editedPhotos": 30}, "shootType": "Tốt nghiệp ngoại cảnh", "quantity": 1, "date": "2026-10-10", "makeup": null, "shoot": {"start": "08:00", "end": "10:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-a", "roomName": "Phòng A"}, "extras": [], "price": 1800000, "deposit": 540000, "remaining": 1260000, "paidAmount": 540000, "paymentStatus": "Đã cọc 30%", "heldAmount": 0, "finalLink": "https://drive.example.com/gradstudio/GS-1023", "finalLinkReady": true, "note": null, "cancelReason": "Khách xin hủy buổi chụp ngoại cảnh.", "createdAt": "2026-09-28T10:00:00+07:00"}}
```

### Ví dụ: lịch ngày 10/10/2026 sau khi hủy — Tuấn và Phòng A được trả lại (R7)

```http
GET /api/schedule?date=2026-10-10
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"date": "2026-10-10", "rows": [{"resourceId": "u-mai", "resourceName": "Mai", "kind": "staff", "busy": []}, {"resourceId": "u-tuan", "resourceName": "Tuấn", "kind": "staff", "busy": []}, {"resourceId": "u-ha", "resourceName": "Hà", "kind": "staff", "busy": []}, {"resourceId": "room-a", "resourceName": "Phòng A", "kind": "room", "busy": []}, {"resourceId": "room-b", "resourceName": "Phòng B", "kind": "room", "busy": []}]}
```

### Ví dụ: hủy lần hai

```http
POST /api/bookings/GS-1023/cancel
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"reason": "Hủy lại."}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "Booking GS-1023 đã hủy."}}
```

### Ví dụ: đổi giờ booking đã hủy (R6)

```http
PATCH /api/bookings/GS-1023
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"date": "2026-11-07", "makeup": null, "shoot": {"start": "08:00", "end": "10:00", "staffId": "u-tuan", "roomId": "room-a"}}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "Booking GS-1023 đã hủy, không đổi được."}}
```

## Changes

- 10/12/2026 — PA#4: viết lại để file chạy được một mình trên seed mới (người chấm seed lại trước mỗi file contract) và nêu rõ các rule của rubric PA#4.
  - Thêm mục *Trạng thái seed mà các ví dụ dùng*. Seed là đầu câu chuyện (GS-1024 chưa có). File tự tạo GS-1024 qua API: đề xuất `p-1` (13:00) → Linh đồng ý → Thảo tạo booking. Bỏ câu trỏ sang ví dụ ở file khác. Thêm booking seed **GS-1021** (Linh, đã trả đủ) để có ví dụ *Nhận ảnh* thành công, vì trả đủ cần kết quả VNPay có chữ ký mà ví dụ không tạo được.
  - R2: ví dụ tạo booking khi khách chưa đồng ý → `409`. R3 và R6: field lạ (`price`, `deposit`, `status`…) bị bỏ qua, có ví dụ. R6: liệt kê các bước đổi trạng thái, ví dụ nhận ảnh khi chưa cọc / còn nợ / thành công / lần hai. R7: ví dụ dời sang 09:00 trùng Mai, hủy GS-1023 rồi xem lịch thấy Tuấn và Phòng A được trả lại; hủy thì việc của nhân viên bị khóa, nhắc lịch chưa gửi thành `"Đã hủy"`.
  - S4: ví dụ `customer2` xem danh sách (chỉ GS-1022), mở GS-1024, nhận ảnh của Linh → `403`; `staff3` mở GS-1024 → `403`; Linh thêm link file, hủy booking → `403`. S1: ví dụ `status=' OR '1'='1` → `400`.
  - "Hôm nay" lấy từ `APP_NOW` thay cho ngày cố định của mock. Mục *Hủy* bỏ chữ "Ở PA#3". `POST /api/bookings/:id/cancel` chuyển xuống cuối file vì ví dụ hủy GS-1023 phải chạy sau các ví dụ link file và nhận ảnh.
- 10/12/2026 — Sửa mục *Hủy*: việc của nhân viên **không bị xóa** mà vẫn hiện với `bookingStatus` `"Đã hủy"` và không đổi trạng thái được nữa, cho khớp [08-jobs.md](08-jobs.md) (dòng trước ghi "bị xóa" là sai, mâu thuẫn với 08).
- 19/12/2026 — PA#4 (Duy): `409` trùng lịch khi đổi giờ (R7) thêm giờ trống gần nhất sau danh sách người/phòng bận (R1), sửa câu của hai ví dụ. Quy tắc R6 trỏ tới điều kiện trả 70% mới của [06-payments.md](06-payments.md).
- 27/12/2026 — PA#6 (Duy): customer chưa trả đủ không còn nhận được `finalLink` (trước đó link lộ khi còn nợ 70%); thêm `finalLinkReady` để màn hình vẫn nói được link đã có. Thêm `heldAmount`; đổi giờ một booking đang giữ tiền cọc thì booking được đặt luôn. Hội thoại không chuyển `"Hoàn thành"` khi khách đang hỏi buổi khác.
- 28/12/2026 — PA#6 (Dự): `customer` có thêm `phone` để studio gọi được ngày chụp. Booking giữ tên gói, thời lượng, số ảnh lúc tạo, vì từ nay gói sửa được trên web.
