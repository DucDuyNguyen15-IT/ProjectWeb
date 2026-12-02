# brief.md — các prompt nhóm đã gửi cho assistant cho PA#3 (nguyên văn, theo thứ tự)

Bản PA#2 của file này vẫn còn trong lịch sử git. Contract `docs/api/README.md` và các file 01–04 được viết trước file này. Quá trình viết contract được ghi trong `AI-LOG.md` (mục 1–5).

## Prompt 1 — Nguyễn Đức Duy · Claude Code (Claude Opus 5.5) · 26/11/2026

Mock server: phần lõi và các endpoint của contract 01–04.

```
Bối cảnh: PA#3 GradStudio (rubric PA#3, mục "The mock"). Contract đã commit trong docs/api/:
README.md (base /api, Bearer token, dạng lỗi chung, mã trạng thái, quy ước, bảng 35 endpoint),
01-auth.md, 02-catalog.md, 03-conversations.md, 04-schedule.md. Các file 05–10 do Dự viết sau.
Luật dự án ở CLAUDE.md, mục "Contract và mock".

Việc cần làm: viết mock/server.mjs và mock/data/ sao cho mock trả lời ĐÚNG như contract 01–04.

Yêu cầu bắt buộc:
1. Chỉ dùng module có sẵn của Node (node:http, node:fs, node:path, node:url…). Không có
   package.json, không cần npm install. Chạy bằng `node mock/server.mjs`, cổng lấy từ PORT,
   mặc định 3001.
2. Dữ liệu khởi đầu nằm trong mock/data/*.json, kể đúng câu chuyện trong contract (Linh,
   Thảo, Mai bận 08:00–12:00 ngày 24/10/2026, Tuấn, Hà, Phòng A/B, c-linh và 3 hội thoại khác,
   GS-1023…). Mọi thay đổi chỉ giữ trong bộ nhớ, restart thì về lại như ban đầu.
3. MOCK_MODE: normal (trả lời sau khoảng 150 ms), slow (sau 2 s), error (500 với dạng lỗi chung
   cho mọi request trừ POST /api/auth/login), empty (mọi list trong câu trả lời là [], kể cả list
   lồng trong object; object đơn lẻ vẫn trả bình thường). Làm empty ở một chỗ chung (lúc gửi
   câu trả lời), không rải trong từng handler.
4. Token dạng token-<user id>, đọc từ Authorization: Bearer; vẫn dùng được sau khi restart.
   401/403 theo đúng README.
5. In một dòng cho mỗi request: METHOD path status.
6. Cấu trúc để Dự thêm file 05–10 song song mà ít xung đột: phần lõi (server, router, gửi JSON,
   lỗi, đọc token, mode) trong mock/server.mjs; handler mỗi resource một file trong
   mock/routes/ (auth, catalog, conversations, schedule); kiểm tra trùng lịch đặt ở chỗ dùng
   chung để 05-bookings gọi lại được khi đổi giờ booking.
7. Đường dẫn không có trong contract → 404 NOT_FOUND với dạng lỗi chung. Body JSON hỏng → 400.
8. Ảnh mẫu /api/files/samples/<id>.svg: trả một SVG minh họa đơn giản (không ảnh người thật).
   Endpoint này chỉ phục vụ ảnh, không nằm trong contract-check.

KHÔNG được sửa docs/api/. Nếu thấy contract mâu thuẫn hoặc thiếu thì dừng lại và báo, không tự
đổi contract cho khớp với code.

Xong khi:
- `node tools/contract-check.mjs` trên mock vừa khởi động: mọi ví dụ của README, 01, 02, 03, 04
  PASS (các dòng "no example" của endpoint 05–10 là chuyện của file chưa viết).
- Chạy thử 4 chế độ bằng curl: slow trả chậm, error trả 500 nhưng login vẫn 200, empty trả list
  rỗng, restart xong token cũ vẫn dùng được.
- `git diff -- docs/api` trống.
```

## Prompt 2 — Nguyễn Đức Duy · Claude Code (Claude Opus 5.5) · 26/11/2026

Front-end: phần dùng chung (gọi API, đăng nhập, route bảo vệ, 3 trạng thái dữ liệu, form) và bước G2.

```
Bối cảnh: PA#3 GradStudio. Contract đã commit trong docs/api/ (README + 01–04), mock đã chạy
(`node mock/server.mjs`, 48/48 ví dụ PASS). App React của PA#2 nằm trong client/ (React +
Vite + Tailwind v4 + react-router HashRouter); vite.config.js đã proxy /api → localhost:3001.
Luật ở CLAUDE.md (mục "Front-end — luật bắt buộc", "Design token", "Responsive và semantic",
"NEVER"). Bước này làm phần nền mà cả Duy (G1–G6) và Dự (G7–G11) dùng chung, nên phải xong và
push trước khi làm màn hình.

Việc cần làm:
1. client/src/api/client.js — nơi DUY NHẤT gọi fetch. Hàm apiFetch(path, {method, body,
   token, signal}): chỉ nhận đường dẫn tương đối /api/...; tự gắn Authorization: Bearer khi
   có token; body object → JSON. Trả về JSON khi 2xx. Khi lỗi, ném ApiError {status, code,
   message, fields} đọc từ dạng lỗi chung của docs/api/README.md (mạng hỏng → status 0, câu
   báo tiếng Việt). Không viết URL tuyệt đối.
2. client/src/auth/: AuthContext + AuthProvider + hook useAuth() → {user, token, status,
   login(email, password), logout()}. Đăng nhập gọi POST /api/auth/login (01-auth.md). Lưu
   token vào localStorage để reload vẫn còn phiên; khi mở app có token thì gọi GET
   /api/auth/me đúng MỘT lần để lấy user (đang kiểm tra → màn đang tải; 401 → xóa token;
   lỗi khác → màn lỗi có nút Thử lại). Vai trò chỉ đọc từ user do API trả về, không từ URL.
   logout() xóa user và token. Request nào trả 401 khi đang có token thì cũng đăng xuất.
3. ProtectedRoute (roles=[...]): chưa đăng nhập → chuyển tới /dang-nhap, nhớ trang đang mở
   (cả pathname và search), đăng nhập xong quay lại đúng trang đó. Sai vai trò → màn
   "Không có quyền" có h1, lý do và link về trang chủ của vai trò mình (không phải trang
   trắng, không tự chuyển đi).
4. Trang chủ theo vai trò, hằng số dùng chung ROLE_HOME: customer → /tai-khoan,
   admin → /admin/hoi-thoai, staff → /nhan-vien/viec, superadmin → /superadmin/admin.
   Bước này chỉ tạo /tai-khoan (trang tài khoản của khách: lời chào theo user.name và các
   link sang các màn của khách; Dự sẽ thêm danh sách nhắc lịch ở G7). Ba trang chủ còn lại
   là việc của bước sau; tạm thời đường dẫn của chúng chưa có trong App.jsx.
5. Hook useApi(path) cho màn đọc dữ liệu: trả {data, error, loading, reload}; gửi đúng một
   request mỗi lần tải (dùng AbortController khi đổi path hoặc unmount để StrictMode không
   gây request thừa); reload() tải lại mà không reload trang. Ba component trạng thái dùng
   chung: LoadingState (có chữ "Đang tải…", role="status"), ErrorState (hiện message của
   API + nút Thử lại gọi reload), EmptyState (câu báo rỗng do màn truyền vào).
6. Form: mở rộng client/src/components/Field.jsx (TextField, SelectField, CheckField) để
   nhận `error`: hiện thông báo ngay dưới field, id riêng, gắn bằng aria-describedby và
   aria-invalid. Hook useFormErrors (hoặc tương tự, viết tay, không thêm thư viện): chỉ hiện
   lỗi sau lần gửi đầu tiên; nhận fields của ApiError 400 để hiện đúng field; giữ nguyên
   giá trị đã nhập khi lỗi; cờ submitting để khóa nút gửi khi request đang chạy.
7. Màn đăng nhập /dang-nhap (G2): một ô e-mail (type="email"), một ô mật khẩu, một nút
   submit "Đăng nhập". Kiểm tra trước khi gửi đúng giới hạn của 01-auth.md (email 3–254 ký
   tự, có @; mật khẩu 1–128). 400 → lỗi theo field; 401 → câu báo của API ngay trên form.
   Thành công → về trang đang mở dở, hoặc ROLE_HOME của vai trò. Không có nút demo hay
   link chọn vai trò; có thể ghi bảng tài khoản demo dạng chữ để người chấm biết.
8. Header dùng chung đọc useAuth(): chưa đăng nhập → link Dịch vụ và Đăng nhập; đã đăng
   nhập → link các màn của vai trò đó (chỉ những màn đã có trong App.jsx), tên người dùng
   và nút Đăng xuất (button, xong thì về /). Bỏ DemoNav của PA#2 khỏi mọi màn.
9. Trang 404 cho mọi đường dẫn lạ (h1 + link về trang chủ). Giữ ScrollToTop.

Ràng buộc:
- Chỉ gọi endpoint có trong docs/api/. Thiếu endpoint hay thiếu field thì DỪNG và báo,
  không bịa. Không sửa docs/api/ và mock/.
- Không thêm dependency. Không viết dữ liệu luồng chính vào component.
- Chuyển màn bằng <Link>/<Navigate>/form submit; useNavigate chỉ dùng sau đăng nhập, đăng
  xuất và khi bị chặn.
- Giữ token, spacing scale, breakpoint, semantic, min-h-11 của CLAUDE.md. Mỗi màn một <h1>,
  có header/nav/main/footer, input có label.
- Giữ nguyên các route PA#2 hiện có (/, /hoi-thoai, /lich-chup); các bước sau sẽ thay chúng.

Xong khi:
- `npm run build` không lỗi; `npx vite preview` + mock normal: đăng nhập lần lượt linh,
  thao, mai, tuan, superadmin → đúng trang chủ (ba trang chưa có thì hiện 404, ghi rõ trong
  báo cáo); đăng xuất về /.
- Mở thẳng /#/tai-khoan khi chưa đăng nhập → /#/dang-nhap → đăng nhập linh → về /#/tai-khoan.
  Đăng nhập thao rồi mở /#/tai-khoan → màn "Không có quyền". Reload /#/tai-khoan khi đã
  đăng nhập → vẫn ở đó. /#/khong-co → 404.
- Form đăng nhập: gửi rỗng → lỗi cạnh từng ô, Tab tới được thông báo; sai mật khẩu → câu
  báo 401, e-mail vẫn còn; nút bị khóa khi đang gửi (thử với MOCK_MODE=slow).
- MOCK_MODE=error: đăng nhập vẫn được; mở lại app có token → màn lỗi + Thử lại; đổi mock về
  normal, bấm Thử lại → vào được mà không reload trang.
- Log mock chỉ có POST /api/auth/login và GET /api/auth/me, không có request lặp.
- 360 / 768 / 1280 px: không cuộn ngang, nút cao ≥ 44px ở 360px.
- `git diff -- docs/api mock` trống.
```

## Prompt 3 — Nguyễn Thành Dự · Claude Code (Claude Opus 5.5) · 02/12/2026

Contract 05–10 (bước 2b): bookings, payments, reminders, jobs, gallery, admin.

````
Bối cảnh: PA#3 GradStudio (rubric PA#3 ở docs/pa3/, mục "The contract — docs/api/"). Contract
đã commit: docs/api/README.md (base /api, Bearer token, dạng lỗi chung, mã trạng thái, quy ước,
luồng thanh toán thử, bảng 35 endpoint) và 01-auth, 02-catalog, 03-conversations, 04-schedule.
Mock cho 01–04 đã chạy. Luật ở CLAUDE.md, mục "Contract và mock". Tôi là Dự, phụ trách 05–10.

Việc cần làm: viết 6 file contract cho đúng các endpoint đã có trong bảng của README (dòng
"05-bookings.md" … "10-admin.md"), giữ nguyên method, path, vai trò:
- 05-bookings.md: POST /api/bookings, GET /api/bookings, GET /api/bookings/:id,
  PATCH /api/bookings/:id, POST /api/bookings/:id/cancel, PUT /api/bookings/:id/final-link,
  POST /api/bookings/:id/receive
- 06-payments.md: POST /api/bookings/:id/payments, GET /api/payments/:id,
  POST /api/payments/:id/simulate
- 07-reminders.md: GET /api/reminders
- 08-jobs.md: GET /api/jobs, PATCH /api/jobs/:id, POST /api/bookings/:id/previews
- 09-gallery.md: GET /api/bookings/:id/gallery, PUT /api/bookings/:id/selection
- 10-admin.md: GET/POST /api/admins, GET/PUT /api/settings

Làm TỪNG FILE MỘT theo thứ tự 05 → 10. Xong mỗi file thì DỪNG, tóm tắt các endpoint và ví dụ,
để tôi đọc và tự commit, rồi mới làm file tiếp theo. Không tự commit.

Mỗi file theo đúng khung của 03-conversations.md: Quy tắc chung, Dữ liệu khởi đầu của mock,
các đối tượng (bảng field: kiểu, bắt buộc, giới hạn), rồi từng endpoint: vai trò được gọi,
path/query, body (kiểu, bắt buộc, giới hạn), câu trả lời thành công, mọi lỗi có thể xảy ra
(400 kèm fields theo từng field, 401, 403, 404, 409). Mỗi endpoint ít nhất một ví dụ: khối
```http request rồi khối ```http answer, token viết {{token:linh}} / {{token:thao}} /
{{token:mai}} / {{token:tuan}} / {{token:superadmin}}, "…" cho giá trị bất kỳ. Cuối file có
mục ## Changes (để trống, ghi "Chưa có thay đổi").

Câu chuyện phải khớp README và CLAUDE.md:
- 05: Thảo tạo GS-1024 từ hội thoại c-linh sau khi Linh đồng ý đề xuất p-2 (ví dụ của 03):
  Gói Tốt nghiệp Premium (2 giờ, 30 ảnh), Tốt nghiệp cá nhân, thứ Bảy 24/10/2026, makeup
  13:00–14:00 với Mai, chụp 14:00–16:00 với Tuấn ở Phòng B, giá 1800000, cọc 540000, còn lại
  1260000, trạng thái "Chờ cọc 30%", có conversationId. 409 khi đề xuất chưa được đồng ý hoặc
  hội thoại đã có booking. GET list có trạng thái thanh toán (cho G10). Khách chỉ thấy booking
  của mình (403 với booking người khác); nhân viên chỉ xem booking mình được giao. PATCH đổi
  giờ phải kiểm tra trùng như POST /api/schedule/check của 04 (409 kèm lý do và giờ gợi ý).
  receive: 409 khi chưa có link file hoặc chưa trả 70%; thành công → "Hoàn thành".
- 06: theo đúng mục "Thanh toán thử" của README (payment + redirectUrl
  "/#/thanh-toan-thu/<id>", returnUrl, simulate success/failure). Có cả hai kết quả: một lần
  thất bại → GS-1024 vẫn "Chờ cọc 30%"; một lần thành công → "Đã đặt lịch". Trả 70% của
  GS-1023 (1260000). 409 khi trả cọc lần hai hoặc trả 70% trước khi cọc.
- 07: nhắc lịch của khách: khi nào gửi (24 giờ trước mốc sớm nhất), kênh (email, tài khoản),
  trạng thái e-mail do API báo (vd. "Đã gửi").
- 08: việc của Mai và Tuấn: khi nào, ở đâu, làm gì; PATCH trạng thái công việc (liệt kê đủ giá
  trị hợp lệ). Upload preview là multipart/form-data, ví dụ viết bằng khối ```sh một lệnh curl
  (theo tools/contract-check-README.md, mục Uploads); ghi rõ loại file và dung lượng tối đa
  (front-end sẽ chặn theo đúng giới hạn này), có ví dụ 400 sai loại và quá lớn.
- 09: gallery GS-1023 có sẵn ảnh preview; chọn tối đa 30 ảnh (gói cho phép), quá 30 → 400.
- 10: danh sách và tạo tài khoản admin (e-mail trùng → 409); cài đặt giờ mở cửa và số giờ gửi
  nhắc trước buổi chụp, có giới hạn.

THỨ TỰ CHẠY: contract-check gửi ví dụ của README, rồi 01 → 10 theo bảng chữ cái, trên MỘT mock
vừa khởi động. Mỗi ví dụ phải đúng với trạng thái mà các ví dụ phía trước để lại. Đặc biệt:
- Không hủy hay đổi giờ GS-1024 trong 05, vì 06 còn cọc cho nó. Đổi giờ và hủy thì dùng booking
  khác; nếu cần thêm booking khởi đầu thì đề xuất rõ (id, khách, trạng thái) và kiểm tra nó
  không làm sai ví dụ của 04 (chỉ "Đã đặt lịch" mới giữ chỗ).
- receive thành công chỉ có được sau khi trả 70% (06) và có link file: đặt ví dụ thành công ở
  file sau (vd. cuối 09) và ghi chú dẫn chiếu; trong 05 chỉ để ví dụ 409.

Ràng buộc:
- KHÔNG sửa README.md, 01–04 và mock/. Nếu bảng endpoint trong README thiếu, sai hoặc mâu thuẫn
  thì DỪNG và báo, không tự thêm endpoint hay đổi path.
- Dùng đúng dạng lỗi chung, quy ước id/ngày/giờ/tiền, tên trạng thái (Booking: Chờ cọc 30%,
  Đã đặt lịch, Hoàn thành, Đã hủy; Thanh toán: Chờ thanh toán, Thành công, Thất bại) và cách
  bọc list trong object của README.
- Không dùng ảnh người thật: URL ảnh là /api/files/… .

Xong khi: đủ 6 file, mọi endpoint 05–10 có field, giới hạn, lỗi và ít nhất một ví dụ;
`node tools/contract-check.mjs` không còn dòng "no example" cho endpoint nào (các ví dụ 05–10 sẽ
FAIL vì mock chưa có handler, đó là việc của prompt sau); `git diff -- docs/api/README.md
docs/api/0[1-4]* mock` trống.
````

## Prompt 4 — Nguyễn Thành Dự · Claude Code (Claude Opus 5.5) · 02/12/2026

Mock cho contract 05–10 (bước 3b). Gửi sau khi đã commit đủ 6 file contract. Dự yêu cầu thêm: "cứ làm rồi commit lên cho tôi" (assistant làm liền, commit bằng tên Dự, không dừng giữa chừng).

````
Bối cảnh: PA#3 GradStudio. Contract 05–10 đã commit trong docs/api/ (05-bookings, 06-payments,
07-reminders, 08-jobs, 09-gallery, 10-admin). Mock của Duy đã chạy cho README + 01–04: lõi trong
mock/server.mjs + mock/lib/core.mjs (router, gửi JSON, dạng lỗi, token, MOCK_MODE, log), handler
mỗi resource một file trong mock/routes/, kiểm tra trùng lịch dùng chung trong
mock/lib/schedule.mjs. Luật ở CLAUDE.md, mục "Contract và mock".

Việc cần làm: thêm handler để mock trả lời ĐÚNG như contract 05–10.
1. Mỗi resource một file mới: mock/routes/bookings.mjs, payments.mjs, reminders.mjs, jobs.mjs,
   gallery.mjs, admin.mjs. Dữ liệu khởi đầu thêm vào mock/data/ (file mới hoặc bổ sung) đúng như
   mục "Dữ liệu khởi đầu của mock" trong từng contract. Chỉ giữ thay đổi trong bộ nhớ.
2. Trong mock/server.mjs và mock/lib/ chỉ được ĐĂNG KÝ route mới và export thêm hàm cần dùng
   chung. Không đổi hành vi của 01–04, không đổi cách xử lý MOCK_MODE, token, log, dạng lỗi.
3. PATCH /api/bookings/:id gọi lại hàm kiểm tra trùng trong mock/lib/schedule.mjs, không viết
   lại. Booking "Đã đặt lịch" mới giữ chỗ (04-schedule.md); cọc thành công → GS-1024 giữ chỗ.
4. Tạo booking, thanh toán, chọn ảnh, nhận ảnh phải cập nhật trạng thái liên quan (hội thoại,
   booking, payment, nhắc lịch) đúng như contract mô tả, để front-end đọc lại thấy.
5. Upload preview: đọc multipart/form-data bằng code tay (không package), kiểm tra loại file và
   dung lượng đúng giới hạn của 08-jobs.md, trả 400 theo field khi sai. Nội dung file có thể bỏ
   qua; ảnh preview trả về là SVG minh họa qua /api/files/… (không ảnh người thật).
6. Chế độ empty đã làm ở chỗ chung: kiểm tra list mới (cả list lồng trong object) cũng thành [].

Ràng buộc:
- Chỉ module có sẵn của Node. Không package.json, không npm install.
- KHÔNG sửa docs/api/. Nếu contract và mock không khớp được (ví dụ mâu thuẫn, thiếu field, thứ tự
  ví dụ sai) thì DỪNG và báo cho tôi kèm dòng contract liên quan, không tự đổi contract cho khớp
  với code, không trả câu trả lời viết cứng riêng cho checker.
- Không làm hỏng ví dụ của README và 01–04.

Xong khi:
- Khởi động lại mock rồi `node tools/contract-check.mjs`: mọi ví dụ của README và 01–10 PASS,
  không còn "no example". Báo số PASS/FAIL và mọi giá trị khác biệt mà tool liệt kê.
- Thử bằng curl trên mock vừa khởi động: thanh toán thất bại → GS-1024 vẫn "Chờ cọc 30%"; thành
  công → "Đã đặt lịch"; GS-1023 mở thẳng gallery được; upload sai loại/quá lớn → 400.
- MOCK_MODE=slow / error / empty đúng với các endpoint mới (error: 500, login vẫn 200; empty:
  bookings, jobs, reminders, photos, admins là []; GET /api/bookings/GS-1023 vẫn trả object).
  Restart xong token cũ vẫn dùng được.
- Log mỗi request một dòng METHOD path status.
- `git diff -- docs/api` trống.
````

## Prompt 5 — Nguyễn Đức Duy · Claude Code (Claude Opus 5.5) · 02/12/2026

Làm nốt bước 4 (theo Prompt 2). Bốn tin gửi lần lượt trong một phiên; tin đầu có dán tin nhắn của Dự.

````
Dự đã xong nhưng phần này và nhắn với mình như sau giờ mình làm gì tiếp theo
Duy ơi, phần 2b + 3b của mình xong rồi, PR #2: contract 05–10 + mock, contract-check 128/128 PASS. Duy xem rồi merge giúp nhé. Mình đang chờ bước 4 (api client, useAuth, ProtectedRoute, hook tải dữ liệu) để làm G7–G11. Duy push sớm giúp mình, vì hạn nhóm là 20:00 hôm nay. Mục "Cho Duy" trong PR có ghi route thanh toán thử và cách đổi giờ ở G10.
````

````
làm cả a và b luôn mình merge xong rồi Dự có ghi AI LOG chưa
````

````
chia ra sub agent làm việc song song để nhanh hơn đi
````

````
push luôn đi rồi soạn AI-LOG mục 9
````

## Prompt 6 — Nguyễn Đức Duy · Claude Code (Claude Opus 5.5) · 02/12/2026

Bước 5 (G1–G6). Assistant tự chia cho 3 sub agent (G1; G3/G6 phía khách; G4–G6 phía admin), xem AI-LOG mục 10.

````
giờ mình cần làm gì cho xong pa 3 nữa bạn làm nốt đi
````

## Prompt 7 — Nguyễn Đức Duy · Claude Code (Claude Opus 5.5) · 02/12/2026

Ghi brief.md và AI-LOG mục 9, 10.

````
ok ghi brief.md và AI-LOG mục 9, 10 luôn đi bạn cứ ghi prompt tương tự không cần nguyên văn đâu
````

````
cứ để vậy không sửa gì hết cứ để là nguyên văn cho mình
````

````
ok thay bằng câu nguyên văn của mình đi và giờ mình cần làm gì nữa không nếu không thì báo Dự nhé
````

## Prompt 8 — Nguyễn Thành Dự · Claude Code (Claude Opus 5.5) · 02/12/2026

Bố cục các màn G7–G11 trước khi code (chờ Duy push bước 4). Nguyên văn hai tin nhắn của Dự; tin thứ hai trả lời đề xuất của assistant "dùng ui-ux-pro-max phác bố cục G7–G11 theo token PA#2, viết vào docs/design/LAYOUT.md".

```
Cần design gì không, hãy cài cho tôi skill ui-ux-promax di
```

```
có đó nha
```

## Prompt 9 — Nguyễn Thành Dự · Claude Code (Claude Opus 5.5) · 02/12/2026

Bước 5b (G7–G11) và bước 7. Dự dán tin nhắn của Duy rồi viết thêm một dòng; nguyên văn:

````
Dự ơi, mình đã merge PR #2 và push lên main: bước 4 (phần dùng chung) và G1–G6 xong rồi. Dự git pull --rebase rồi làm G7–G11 nhé.

Màn đọc dữ liệu: const { data, error, loading, reload, setData } = useApi('/api/...'), rồi hiện LoadingState / ErrorState onRetry={reload} / EmptyState trong components/DataState.jsx.
Hành động (POST/PATCH): dùng useRequest() trong auth/AuthContext.jsx, xong thì setData(câu trả lời API) hoặc reload().
Form: useFormErrors(values, validate), thêm prop error cho TextField/SelectField. Lỗi 400 của API tự hiện đúng field theo id.
Route: thêm vào App.jsx với <ProtectedRoute roles={['staff']}>…; thêm link vào ROLE_LINKS trong auth/roles.js. Trang chủ từng vai trò nằm trong ROLE_HOME: /nhan-vien/viec, /superadmin/admin.
/lich-chup vẫn là màn PA#2, Dự thay bằng G7, rồi xóa data/lichChup.js và components/lich-chup/.
Màn admin tạo booking xong thì hiện mã GS-1024; G10 của Dự có thể thêm link từ đó sang trang quản lý booking.
FRONTEND.md mục Routes có dòng "G7–G11: Dự điền".
Sau đó là bước 7 (W3C vào checks/, chạy 4 chế độ mock, contract-check). 3 file trong checks/ hiện vẫn là kết quả của PA#2. Hạn nhóm 20:00, xong thì báo mình để mình soát chéo và zip.

 duy gửi cho mình nènè
````

Assistant làm theo bố cục ở `docs/design/LAYOUT.md` (mục PA#3, Prompt 8) và contract `docs/api/05`–`10`.

## Prompt 10 — Nguyễn Thành Dự · Claude Code (Claude Opus 5.5) · 02/12/2026

Chạy app lên thấy lỗi ở mọi màn (mock chưa bật). Nguyên văn:

```
sao run lên lỗi tùm lum z
```

## Prompt 11 — Nguyễn Thành Dự · Claude Code (Claude Opus 5.5) · 02/12/2026

Sửa màn đăng nhập. Nguyên văn:

```
sửa lại cái form đăng nhập ra giữa giúp tôi , bỏ cái tài khỏan demo ở bên dưới đó
```

## Prompt 12 — Nguyễn Thành Dự · Claude Code (Claude Opus 5.5) · 02/12/2026

Soát bài trước hạn nộp theo rubric PA#3. Nguyên văn hai tin nhắn; tin thứ hai trả lời danh sách việc còn thiếu assistant đưa ra (commit màn đăng nhập, Routes dùng id thật, chạy thử, W3C, mục 7, SELF_ASSESSMENT, brief/AI-LOG).

```
Đã xong yêu cầu PA3 chưa
```

```
Tự chạy tay từng luồng bằng chrome nhé ,rồi lần lượt làm các yêu cầu
```

```
tôi mở chrome rồi đó bạn
```

## Prompt 13 — Nguyễn Thành Dự · Claude Code (Claude Opus 5.5) · 02/12/2026

Đồng ý SELF_ASSESSMENT, brief và AI-LOG assistant soạn, đẩy lên PR cho Duy soát. Nguyên văn:

```
oke , PR lên đi để Duy xem
```

## Prompt 14 — Nguyễn Đức Duy · Claude Code (Claude Opus 5.5) · 02/12/2026

Sau khi merge pa3-g7-g11 vào main: chấm lại lần cuối, sửa lỗi tìm được, nén zip. Nguyên văn:

```
mình merge vào main rồi bạn chấm lại lần cuối rồi zip lại giúp mình có lỗi gì thì sửa đi để lên điểm
```
