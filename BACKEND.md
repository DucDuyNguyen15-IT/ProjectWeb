# BACKEND.md — GradStudio server (PA#4 · Back end in Express, updated for PA#6)

## 1. Team

| Student ID | Full name |
|---|---|
| 24120288 | Nguyễn Thành Dự |
| 24120294 | Nguyễn Đức Duy |

## 2. How to run it

The database is **PostgreSQL 17**, reached only through `DATABASE_URL`. Locally we run it in Docker:

```bash
docker run -d --name gs-pg -e POSTGRES_PASSWORD=<password> -p 5432:5432 postgres:17
docker run -d --name gs-mailpit -p 8025:8025 -p 1025:1025 axllent/mailpit   # catches the reminder and deposit e-mails
```

Run these in `server/` with Node 22:

```bash
npm ci --ignore-scripts      # no package needs an install script
cp .env.example .env         # then fill in the values below
npm run seed                 # drop + create tables and the story data; same state every run
npm start                    # API on PORT, under /api
npm test                     # node --test on an empty database; each test seeds what it needs
npm run reminders            # send the reminder e-mails due at APP_NOW (R9)
```

The front end is in `client/`. `npm run build`, then `npx vite preview` serves it at http://localhost:4173, and its proxy sends `/api` to the server on port 3001.

Every variable in `server/.env.example`. `src/config.js` is the only module that reads them:

| Variable | What it is |
|---|---|
| `PORT` | Port the API listens on (3001; the Vite proxy points there). |
| `DATABASE_URL` | PostgreSQL connection string, the only way the server finds its database. |
| `JWT_SECRET` | Long random string that signs the JWTs (HS256). Required: without it the server stops at start with a message. |
| `APP_NOW` | "Today" of the story in Vietnam time (`2026-10-23T14:00`). It is used for date checks and for which reminders are due. |
| `UPLOAD_DIR` | Folder for uploaded preview photos, relative to `server/` (`./uploads`). |
| `S3_BUCKET` | Optional. Private S3 bucket for uploaded preview photos (`src/services/storage.js`); empty = `UPLOAD_DIR`. Photos still leave only through `GET /api/files/previews/:file`, after the ownership check. The seed's drawings stay in `UPLOAD_DIR`, and reads look there first. |
| `MAIL_QUEUE_URL` | Optional. SQS FIFO queue for the e-mail after a deposit (`src/services/mail.js`): SQS → Lambda → SES (`infra/mail.tf`). Empty = the same e-mail over SMTP. It is sent after the payment has committed, and a failed e-mail never changes a payment. |
| `COGNITO_CLIENT_ID` | Optional. Cognito app client that e-mails a 6-digit code to a new customer (`src/services/emailCheck.js`, `infra/signup.tf`); the account is made only with the right code. The same codes reset a forgotten password. Empty = registration without a code and no password reset. Cognito never gets the password, and sign-in does not use it. Needs `AWS_REGION`. |
| `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | Needed only when an AWS feature is on; without them the server then refuses to start. Cognito needs only the region. The key belongs to the limited IAM user in `infra/`. |
| `VNP_URL` | VNPay sandbox payment page (`https://sandbox.vnpayment.vn/paymentv2/vpcpay.html`). |
| `VNP_TMN_CODE` | VNPay sandbox merchant code (in `marking.env`). |
| `VNP_HASH_SECRET` | VNPay sandbox secret for the HMAC-SHA512 signature (in `marking.env`). |
| `VNP_RETURN_URL` | Where VNPay sends the browser back: `http://localhost:4173/thanh-toan/ket-qua`. |
| `SMTP_HOST` | SMTP server for reminder e-mails, and for deposit e-mails without `MAIL_QUEUE_URL` (Mailpit locally: `localhost`). |
| `SMTP_PORT` | SMTP port (Mailpit: `1025`). |
| `SMTP_USER` | SMTP user; empty means no authentication. |
| `SMTP_PASS` | SMTP password; empty means no authentication. |
| `MAIL_FROM` | Sender of the e-mails sent over SMTP. |

## 3. Demo accounts

`npm run seed` creates them. Passwords are stored only as bcryptjs hashes.

| Name in examples | Role | E-mail | Password |
|---|---|---|---|
| linh | customer | linh@gradstudio.test | linh-demo |
| thao | admin | thao@gradstudio.test | thao-demo |
| mai | staff | mai@gradstudio.test | mai-demo |
| tuan | staff | tuan@gradstudio.test | tuan-demo |
| superadmin | superadmin | superadmin@gradstudio.test | superadmin-demo |
| customer2 | customer | giabao@gradstudio.test | giabao-demo |
| staff3 | staff | ha@gradstudio.test | ha-demo |

`customer2` is Hồ Gia Bảo, the customer of GS-1022. `staff3` is the photographer Hà, who has no job on GS-1024. These two are the "other customer" and "other staff" for S4.

## 4. Data model

PostgreSQL tables, from `server/src/db/schema.sql`. All SQL is hand-written with `$1` placeholders (`pg`).

| Table | Main fields | Links |
|---|---|---|
| `users` | id, name, role (customer/admin/staff/superadmin), email (unique), password_hash, phone, token_version (+1 on a password change, older tokens stop working) | — |
| `sessions` | id, created_at, expires_at (one row per web sign-in; deleting it signs that browser out) | user_id → users |
| `refresh_tokens` | hash (SHA-256), replaced_at | session_id → sessions |
| `staff` | id, skill (makeup/photo) | id → users |
| `rooms` | id, name | — |
| `busy_blocks` | date, resource_id, start_time, end_time, label, activity | resource_id → a staff or room id (fixed busy times) |
| `services`, `packages`, `extras` | names, price, duration_minutes, edited_photos, includes, description | packages.service_id → services |
| `samples`, `reviews` | catalog content | service_id → services |
| `conversations` | id, status (4 values), topic | customer_id → users (one per customer) |
| `messages` | id, type (text/request/proposal), text, sent_at, request_details | conversation_id → conversations, sender_id → users, proposal_id → proposals |
| `proposals` | id, date, makeup, shoot (jsonb, with staff/room), status | conversation_id → conversations |
| `bookings` | id, status (Chờ cọc 30% / Đã đặt lịch / Hoàn thành / Đã hủy), date, makeup, shoot, extras, quantity, package_name / duration_minutes / edited_photos (as booked, because packages can be edited), price, deposit, remaining, paid_amount, final_link, cancel_reason, selected_photo_ids | customer_id → users, conversation_id → conversations, proposal_id → proposals (unique: one booking per proposal), package_id → packages |
| `payments` | id, type (deposit/remaining), amount, status, failure_reason, gateway_ref (unique, the vnp_TxnRef), gateway_transaction_no, result_key | booking_id → bookings |
| `jobs` | id, task (makeup/photo/edit), date, start/end, place, status | booking_id → bookings, staff_id → users |
| `reminders` | id, milestone, send_at, email_status (Chờ gửi/Đã gửi/Đã hủy), sent_at, text | booking_id → bookings |
| `photos` | id (ph-N), name (original, display only), storage_name (server-made, unique), mime, uploaded_by | booking_id → bookings |
| `settings` | open/close time, reminder_hours_before | one row |
| `counters` | name, value | next readable id (m-, p-, GS-, pay-, job-, rem-, ph-) |

Busy time = `busy_blocks` + bookings in *Đã đặt lịch*. A booking in *Chờ cọc 30%* holds nothing.

## 5. Rules and checks

Every test is in `server/test/` and runs with `npm test` (31/12/2026: 193 tests, all pass; Node reports 194 because it counts `helpers.js`). The names of the R and S tests start with the rule id. In the requests below, `{{token:…}}` is the token from `POST /api/auth/login` with the account in §3. Every request starts from a fresh `npm run seed`, and the requests of one rule run in the order shown. When a rule needs **GS-1024**, first send the 3 *chuẩn bị* requests of [06-payments.md](docs/api/06-payments.md#ví-dụ-chuẩn-bị--thảo-gửi-đề-xuất-1300-cho-linh-p-1): Thảo's proposal p-1, Linh's accept, and Thảo's `POST /api/bookings`.

| Rule | Where the server enforces it | Test that proves it |
|---|---|---|
| R1 clash | `src/services/schedule.js` (`checkSlot`, the only clash check), used by `routes/schedule.js` and `routes/conversations.js` | `R1 a proposal at 09:00 is refused with 409 naming Mai and 08:00–12:00; 13:00 is accepted` (+4 more in `r1-clash.test.js`) |
| Opening hours (G11) | `src/services/schedule.js` (`openingHours`, read from `settings` on every check: `validateSlot`, suggestions, free times), `routes/conversations.js` (requests) | `G11 a time outside the saved hours is refused in every place that takes a time` (+5 more in `opening-hours.test.js`) |
| R2 agreement | `src/routes/bookings.js` (POST: proposal must be *Đã đồng ý*, `proposal_id` unique) | `R2 a booking from a proposal the customer has not answered is refused with 409, then created after agreement` |
| R1, R2 one-step confirmation | `src/routes/conversations.js` (`confirm`: the customer's own time is stored as an agreed proposal), `services/schedule.js` (`placeRequest`) | `CONFIRM the manager sees staff and room already chosen, and one step makes the booking to pay for`, `CONFIRM two clicks at once make one booking` |
| R3 money | `src/services/money.js` (`pricing`), `routes/bookings.js`, `routes/payments.js` | `R3 deposit amount comes from the package: 1.800.000đ, 540.000đ, 1.260.000đ, body money ignored` |
| R4 deposit | `src/routes/payments.js` (vnpay-return: `lockSchedule` + `checkSlot` in one transaction, then booking, jobs, reminders; the same check refuses to start a deposit for a slot already held, `deposit-slot.test.js`) | `R4 taken in the meantime: GS-1022 deposited first on Tuấn and Phòng B, so GS-1024 stays Chờ cọc 30% and says why` |
| R5 photo choice | `src/routes/gallery.js` (PUT selection) | `R5 choosing 31 photos gets 400 at fields.photoIds and saves nothing; 30 is accepted` |
| R6 steps | `src/routes/bookings.js` (receive, final-link, cancel), `routes/payments.js` (remaining) | `R6 the remaining 70% is refused before the photo choice, allowed after it` |
| R7 reschedule/cancel | `src/routes/bookings.js` (PATCH with `excludeBookingId`, cancel), `services/bookings.js` (jobs move) | `R7 moving GS-1024 to make-up 09:00 with Mai is refused with 409 naming Mai 08:00–12:00; a free time is saved` |
| R8 gateway | `src/services/vnpay.js` (sign, `timingSafeEqual` verify), `routes/payments.js` | `R8 a tampered amount re-signed with a wrong secret is refused`, `R8 the same result sent twice is applied once` |
| R9 reminders | `src/services/reminders.js` (`runReminders`, `FOR UPDATE SKIP LOCKED`), `src/reminders-cli.js` | `R9 running the reminders again sends nothing new`, `R9 a cancelled booking gets no e-mail and its reminder shows Đã hủy` |
| Sign-in limit | `src/services/attempts.js` (5 wrong passwords in 15 minutes per e-mail and address, kept in memory) | `LIMIT after 5 wrong passwords even the right one waits; other accounts do not; a success starts again` |
| E-mail codes | `src/services/attempts.js` (20 codes in 24 hours per network address, kept in memory), `src/services/emailCheck.js` (60 seconds between two codes to one e-mail) | `LIMIT 20 codes a day from one address, sign-up and reset together; other addresses go on` |
| Password reset | `src/routes/auth.js`, `src/services/emailCheck.js` (a code has one purpose; an unknown e-mail gets the same answer) | `RESET the right code sets the password and signs in; it works once and old sessions end` |
| Package editing | `src/routes/catalog.js` (admin only, fixed list of columns) | `PACKAGE a booking made before the change keeps its price, name, length and photo count` |
| One payer at a time | `src/routes/payments.js` (`exclusive`), `src/services/schedule.js` (`othersPaying`) | `PAY ONCE twenty presses at the same moment, two customers: one payment in all` |
| Live chat | `src/realtime.js` (WebSocket `/api/ws`: only the id of the changed conversation, only to its customer and the admins) | `a new message reaches its customer and the admin, never another customer (S4)` |
| S1 injection | every query in `src/` uses placeholders; status/sort filters checked against lists in each route | `S1 status and other query parameters on GET /api/bookings return no more than they should` |
| S2 secrets | `src/config.js` (no fallback, stops without `JWT_SECRET`); `.gitignore` | `S2 the server refuses to start without JWT_SECRET, and starts the app with it` |
| S3 CORS | `src/app.js` (no CORS middleware; the Vite proxy is same-origin) | `S3 a request from http://attacker.example gets no Access-Control-Allow-Origin, the API still answers` |
| S4 ownership | `src/services/bookings.js` (`can_view` in SQL), `routes/jobs.js`, `routes/gallery.js`, `routes/files.js`, `routes/admin.js` | `S4 customer2 cannot read GS-1024 or pay its deposit; Linh can, and nothing changes` (+6 more) |
| S5 uploads | `src/routes/jobs.js` (multer limits, magic bytes, random names), `routes/files.js` (id `^ph-\d{1,9}$`, nosniff) | `S5 an HTML file named photo.jpg sent as image/jpeg gets 400 at fields.photos, nothing stored` (+5 more) |

### R1 — a clash is refused, with a free time

```http
POST /api/conversations/c-linh/proposals
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"date": "2026-10-24", "makeup": {"start": "09:00", "end": "10:00", "staffId": "u-mai"}, "shoot": {"start": "10:00", "end": "12:00", "staffId": "u-tuan", "roomId": "room-b"}}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "Trùng lịch: Mai đã có lịch 08:00–12:00, Tuấn đã có lịch 09:00–11:00 ngày 24/10/2026. Giờ trống gần nhất: makeup 13:00–14:00 với Mai, chụp 14:00–16:00 với Tuấn ở Phòng B."}}
```

The same body sent at 13:00–14:00 / 14:00–16:00 gets `201` with proposal `p-1` ([03-conversations.md](docs/api/03-conversations.md)).

### R2 — no booking before the customer agrees

After Thảo's proposal p-1, before Linh answers:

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

After Linh's `{"answer": "accept"}`, the same request answers `201` with GS-1024. Sent a second time, it answers `409` with "Đề xuất này đã có booking GS-1024.".

### R3 — money comes from the package

Thảo creates GS-1024 and also sends `"price": 1000, "deposit": 1`. The answer is still `"price": 1800000, "deposit": 540000, "remaining": 1260000`. Linh then starts the deposit with a fake amount:

```http
POST /api/bookings/GS-1024/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"type": "deposit", "amount": 1000}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"payment": {"id": "pay-1", "bookingId": "GS-1024", "type": "deposit", "amount": 540000, "status": "Chờ thanh toán", "failureReason": null, "gatewayRef": "…", "gatewayTransactionNo": null, "createdAt": "…", "processedAt": null}, "redirectUrl": "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?vnp_Amount=54000000&…&vnp_SecureHash=…"}
```

### R4 — the deposit books the slot, unless it was taken meanwhile

1. Create GS-1024 and start its deposit (R3).
2. Thảo moves GS-1022 onto Tuấn and Phòng B, then customer2 pays its deposit first:

```http
PATCH /api/bookings/GS-1022
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"date": "2026-10-24", "makeup": null, "shoot": {"start": "14:00", "end": "16:00", "staffId": "u-tuan", "roomId": "room-b"}}
```

   Start both payments with the API as in R3, without `exclusive`. The web app sends `exclusive: true`, so there customer2 gets `409` "Có khách khác đang thanh toán giờ này…" for up to 15 minutes after Linh pressed the button.

3. Linh pays on VNPay sandbox (card in §8). The browser comes back to `/thanh-toan/ket-qua?vnp_…`, and the app posts the parameters to `POST /api/payments/vnpay-return`. The answer has payment *Thất bại*, with `failureReason` "Lịch không còn trống: Tuấn đã có lịch 14:00–16:00 …". GS-1024 stays *Chờ cọc 30%*, with no jobs and no reminder.

Without step 2, the same return makes GS-1024 *Đã đặt lịch*. Mai and Tuấn get their jobs (`GET /api/jobs`), and `GET /api/reminders` shows a reminder 24 hours before the 13:00 make-up. The signed result can only be made by VNPay or with `VNP_HASH_SECRET`, so the test signs it with the test secret: `R4 a confirmed deposit books GS-1024, assigns Mai and Tuấn and sets a reminder 24h before makeup`.

### R5 — photo choice

```http
PUT /api/bookings/GS-1023/selection
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"photoIds": ["ph-37"]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Dữ liệu chưa hợp lệ.", "fields": {"photoIds": "Ảnh ph-37 không có trong gallery của booking này."}}}
```

With 31 ids (`ph-1` … `ph-31`), `fields.photoIds` is "Gói của bạn cho chọn tối đa 30 ảnh, bạn đang chọn 31.". With `ph-1` … `ph-30` the answer is `200`, `selectedCount` 30.

### R6 — steps in order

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

After `PUT /api/bookings/GS-1023/selection` with `{"photoIds": ["ph-1", "ph-2"]}`, the same request answers `201` with amount 1260000. Each refused step answers `409` and changes nothing:

- `POST /api/bookings/GS-1024/receive` → "Booking GS-1024 đang Chờ cọc 30%, chưa nhận ảnh được."
- `POST /api/bookings/GS-1024/payments` `{"type": "remaining"}` → "Booking GS-1024 chưa cọc 30%, chưa trả được phần còn lại."

Both requests are on a fresh GS-1024.

### R7 — reschedule on the same check, cancel frees the slot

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

`POST /api/bookings/GS-1023/cancel` with `{"reason": "Khách đổi kế hoạch."}` answers `200` with *Đã hủy*. After it, `GET /api/schedule?date=2026-10-10` shows Tuấn and Phòng A free. A second cancel answers `409` with "Booking GS-1023 đã hủy.".

### R8 — the gateway's result is trusted only when signed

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

A correctly signed result with another `vnp_Amount` gets `400` at `fields.vnp_Amount`. The same signed result sent twice answers `200` both times, but only the first one changes anything. For a real run, pay GS-1024's deposit on the sandbox from the app (§8). The booking turns *Đã đặt lịch* only after the browser comes back with VNPay's signed parameters.

### R9 — reminders go out once

```bash
cd server && npm run seed
# create GS-1024 and pay its deposit (R4); its reminder is due at 2026-10-23 13:00 ≤ APP_NOW
npm run reminders     # → "rem-3 GS-1024 -> linh@gradstudio.test Đã gửi" then "Đã gửi 1, lỗi 0"
npm run reminders     # → "Đã gửi 0, lỗi 0": nothing is sent twice
```

The e-mail shows up in Mailpit (http://localhost:8025). If SMTP fails, the reminder stays *Chờ gửi* and the next run sends it. A cancelled booking's reminder becomes *Đã hủy* and is never sent (`GET /api/reminders`).

### S1 — injection strings change nothing

```http
POST /api/auth/login
Content-Type: application/json

{"email": "' OR '1'='1", "password": "' OR '1'='1"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Dữ liệu chưa hợp lệ.", "fields": {"email": "E-mail chưa đúng dạng."}}}
```

```http
GET /api/bookings?status=%27%3B%20DROP%20TABLE%20users%3B%20--
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Dữ liệu chưa hợp lệ.", "fields": {"status": "Trạng thái phải là Chờ cọc 30%, Đã đặt lịch, Hoàn thành hoặc Đã hủy."}}}
```

Sign-in with a real e-mail and `' OR '1'='1` as the password gets `401`, the same as a wrong password ([01-auth.md](docs/api/01-auth.md)). The users table is still there afterwards.

### S2 — no secret in the code or the history

```bash
git log -p --all -S "JWT_SECRET=" -- . ':!server/.env.example' ':!BACKEND.md'   # no real value ever committed
git log --all --name-only | grep -E "(^|/)\.env$|marking\.env"                   # no .env or marking.env in any commit
cd server && JWT_SECRET= npm start      # → "Thiếu biến môi trường JWT_SECRET …", exit code 1
```

### S3 — no CORS

```http
GET /api/services
Origin: http://attacker.example
```

The answer is `200` and has no `Access-Control-Allow-*` header. The front end calls `/api` on its own origin through the Vite proxy.

### S4 — other people's data

All requests run after the 3 *chuẩn bị* requests for GS-1024.

```http
GET /api/bookings/GS-1024
Authorization: Bearer {{token:customer2}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Bạn không có quyền xem booking này."}}
```

- `POST /api/bookings/GS-1024/payments` as customer2 → `403` "Bạn không có quyền thanh toán booking này."
- `PATCH /api/jobs/job-1` as staff3 → `403` "Đây không phải việc của bạn."
- `PUT /api/settings` as thao → `403` "Chỉ superadmin mới đổi được cài đặt hệ thống."
- `GET /api/files/previews/ph-1` without a token → `401`; as customer2 → `403` "Bạn không có quyền xem ảnh này."

### S5 — uploads

```sh
curl -i http://localhost:3001/api/bookings/GS-1023/previews \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "photos=@docs/api/files/not-an-image.html;type=image/jpeg;filename=photo.jpg"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Dữ liệu chưa hợp lệ.", "fields": {"photos": "photo.jpg: nội dung không phải ảnh JPEG, PNG hoặc WebP."}}}
```

More examples are in [08-jobs.md](docs/api/08-jobs.md): a file 1 byte over 5 MB, a real JPEG named `../../index.js` (it is stored under a 32-hex name), a PDF, and 21 files. `GET /api/files/previews/..%2F..%2F.env` answers `404`.

## 6. Uploads

- **What:** `POST /api/bookings/:id/previews` (multipart field `photos`). It accepts up to **20 files** per request, each at most **5 MB** (5 242 880 bytes). Only **JPEG, PNG and WebP** are accepted, and the type is read from the first bytes, not from the name or the declared type. One bad file refuses the whole request, and nothing is stored. Only staff with a photo or edit job on the booking may upload.
- **Where:** files go into `UPLOAD_DIR` (`server/uploads/`, not in git or the zip), or into the private S3 bucket when `S3_BUCKET` is set. Each file gets a server-made name of 32 random hex characters plus `.jpg`/`.png`/`.webp`. The original name is kept only as text in the `photos` table.
- **Who may open them:** `GET /api/files/previews/ph-N` (no extension) needs a sign-in. It is open to the booking's customer, the staff with a job on it, and admins. It answers with the stored image type, `X-Content-Type-Options: nosniff` and `Cache-Control: private, no-store`. The front end loads previews with `fetch` (the session cookie goes along) and shows them from a blob URL (`client/src/components/AuthImage.jsx`).

## 7. Sign-in

`POST /api/auth/register` lets a customer make an account. The role is always `customer` whatever the body says, the password is stored as a bcrypt hash, and the answer is the same as a sign-in. With `COGNITO_CLIENT_ID` set, the account is made only with the 6-digit code sent to that e-mail (`register-code.test.js`); without it the address is not verified (`register.test.js`).

For a request without an `Origin` header, `POST /api/auth/login` returns a JWT in the body: HS256, signed with `JWT_SECRET`, expiring after 8 hours, carrying the user id and role. Every request checks it with `jwt.verify(..., {algorithms: ['HS256']})`, and the role comes only from the token.

That token is for tools. The web app never gets it: a request with an `Origin` header is answered with two cookies instead (`src/middleware/auth.js`, `src/services/sessions.js`; tests: `session-cookie.test.js`, `refresh-token.test.js`):

| | Access token | Refresh token |
|---|---|---|
| Cookie | `gradstudio_access`, `Path=/api` | `gradstudio_refresh`, `Path=/api/auth` |
| What it is | JWT with the session id | 256 random bits |
| Lives | 15 minutes | 7 days without use, 30 days at most |
| On the server | nothing stored; its session must still exist | SHA-256 hash in `refresh_tokens` |

- **Rotation:** `POST /api/auth/refresh` replaces the refresh token each time. A replaced token that comes back after more than 10 seconds means two parties hold it: the session is deleted for both, and one line without the token goes to the log. The 10 seconds are for two tabs that refresh together; inside them a stolen copy is not noticed.
- **Ending a session:** sign-out deletes the browser's session, a password change deletes all of them. The access token stops at once, because every request checks that its session exists.
- **`HttpOnly`**: a script injected into the page (XSS) cannot read the token and take it elsewhere. Such a script could still call the API while the page is open, so the other guards stay: React escapes all output, there is no third-party script, and uploads are served only as images with `nosniff`.
- **CSRF**: `SameSite=Strict`, and a write or a WebSocket counts the cookie only when `Origin` is the page's own address (`Host`, or `X-Forwarded-Host` from the proxy). A proxy must pass one of these through.
- **`Secure`** is added when `X-Forwarded-Proto` from the proxy on this machine says `https`; on plain `http://localhost` it is left out.
- **Tools** (tests, curl) send `Authorization: Bearer` with the `token` of the sign-in answer. With that header the cookie is ignored. This token has no session: it ends after 8 hours or at a password change.
- Cookies ignore the port, so `localhost:5173` and `localhost:5174` share one session. Use a private window for a second role.
- On a 401 the front end refreshes once and repeats the request. When the refresh is refused too, it sends the user to `/dang-nhap` with a message.

## 8. Payments and reminders

- **Gateway:** VNPay, sandbox. Hosts: `sandbox.vnpayment.vn` (payment page and its resources).
- **Test card (VNPay sandbox):** bank NCB, card number `9704198526191432198`, holder `NGUYEN VAN A`, issue date `07/15`, OTP `123456`.
- **How a payment works:**
  1. `POST /api/bookings/:id/payments` creates the payment. The amount is the booking's deposit or remaining, never a body value. A deposit for a time another booking already holds is refused with `409` before any money moves. With `exclusive: true` (the web app) an open payment of the same booking is returned with `200` instead of a new one, and another customer's open payment for the same time gives `409`; a payment is open for 15 minutes.
  2. The server returns `redirectUrl`, signed with HMAC-SHA512 over the sorted `vnp_*` parameters.
  3. VNPay sends the browser back to `VNP_RETURN_URL`, which is `client/public/thanh-toan/ket-qua/index.html` → `/#/thanh-toan/ket-qua`.
  4. The app posts every `vnp_*` parameter to `POST /api/payments/vnpay-return`.
- **How the server confirms it:**
  - **Signature:** the result counts only after the signature is checked again with `VNP_HASH_SECRET` (`crypto.timingSafeEqual`).
  - **Matching:** `vnp_TmnCode` and `vnp_Amount` must match the payment.
  - **Success:** both `vnp_ResponseCode` and `vnp_TransactionStatus` must be `00`.
  - **No IPN:** there is no IPN, so the marking machine needs no inbound connection.
  - **Replay:** a replayed result is applied once.
- **Real sandbox run (20/12/2026):** with our merchant code and secret from `marking.env`, on a clean clone of `main` and the build served by `vite preview` on port 4173. Linh paid GS-1024's deposit (540.000đ) and then the remaining 70% (1.260.000đ) on the sandbox page with the NCB test card. Both times VNPay sent the browser back to `http://localhost:4173/thanh-toan/ket-qua?vnp_…`, the server checked the signature, and the booking became *Đã đặt lịch* and then *Đã thanh toán đủ*. Reloading the result page sent the same signed result again, and nothing new was stored. Log: `checks/pa4-grader-run.md` §1.
- **Second sandbox run (28/12/2026):** GS-1022's deposit (3.675.000đ), with the payment opened again in a second tab. Log: `checks/pa6-vnpay-sandbox.md`. The 70%, international cards and QR were not tried in that run.
- **Deposit e-mail:** after a deposit has committed, the customer gets one e-mail, through SQS → Lambda → SES when `MAIL_QUEUE_URL` is set, over SMTP otherwise. A failed e-mail is only logged, it is not sent again by the server (`src/services/mail.js`, `deposit-mail.test.js`).
- **Working on `npm run dev` (port 5173):** set `VNP_RETURN_URL=http://localhost:5173/thanh-toan/ket-qua/index.html`. Vite's dev server answers `/thanh-toan/ket-qua` with the app's own `index.html`, which drops the `vnp_*` parameters, while `vite preview` serves the static return page at the path without `index.html`.
- **Reminders:**
  - **When:** a reminder is planned when the deposit succeeds, and moved when the booking is rescheduled. It is sent `reminderHoursBefore` hours (24 by default, set by the superadmin) before the earliest milestone.
  - **How they go out:** we run `npm run reminders` in `server/`. It sends every reminder that is *Chờ gửi* with send time ≤ `APP_NOW`, over SMTP (`SMTP_*`, `MAIL_FROM`). It marks each one *Đã gửi* after the SMTP server accepts it, prints one line per e-mail and a total, and exits.
  - **Safety:** rows are locked (`FOR UPDATE SKIP LOCKED`), so a second run sends nothing twice. A failed send stays *Chờ gửi* for the next run. There is no background scheduler.

## 9. Product owner decisions

The product owner's post that we rely on: https://www.facebook.com/share/p/1LcQBTHDFm/ (see also `FRONTEND.md` §5). Where the post says nothing, the lines below are the team's decisions:

- **"Shoot done" (R6):** the booking's photo job is *Đã xong*. Paying the remaining 70% also needs a photo choice that is not empty. See [06-payments.md](docs/api/06-payments.md) `## Changes`.
- **What a clash 409 says (R1/R7):** the clashing people or rooms and their times, plus "Giờ trống gần nhất: …" taken from the same suggestions as `POST /api/schedule/check`.
- **Booking taken meanwhile (R4):** the payment becomes *Thất bại* with the reason, and the booking stays *Chờ cọc 30%*. The money received shows as `heldAmount` to the customer and the admin, a second deposit is refused, and moving the booking to a free time uses the held deposit. There is no automatic refund. To keep this rare, the web app pays with `exclusive: true`: from the button to the result (15 minutes at most) only one customer can pay for a time, and one booking has one open transaction. Pressing again gets that same one back, and the web app asks before opening it: tried on the sandbox, VNPay then stops the page still open in the other tab, and refuses a code whose card was already entered until the 15 minutes are over. This is a turn to pay, not a hold: the slot stays free until a deposit is paid.
- **Which jobs a deposit creates:** the makeup and photo jobs. The edit job is assigned by the studio after the shoot ([08-jobs.md](docs/api/08-jobs.md)).
- **Timestamps:** new records get the real time. "Today" for date checks and due reminders is `APP_NOW`.

## 10. Not done

- **No IPN.** A payment counts only when the browser brings VNPay's signed result back to the app. If the customer closes the tab on VNPay's page before the redirect, the payment stays *Chờ thanh toán*. IPN needs a public URL, and the marking network has none.
- **No line per request in the server log.** The server prints its start line and problems (unexpected errors, a lost database connection, a reused refresh token, an e-mail that failed), so a repeated request cannot be seen in its log. The check for repeated requests was done on the PA#3 front end against the mock's log; it was not repeated for the PA#6 screens.
- **One server process.** The limits on passwords and codes and the list of live-chat browsers are in memory: a restart clears them, and two servers would not share them.
- **No scheduler.** Reminders go out only when `npm run reminders` is run.
