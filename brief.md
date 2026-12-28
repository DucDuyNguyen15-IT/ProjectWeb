# brief.md — các prompt nhóm đã gửi cho assistant cho PA#4 (nguyên văn, theo thứ tự)

Bản PA#3 của file này vẫn còn trong lịch sử git. Rubric: *PA#4 — Back end in Express*. Phân công: `docs/PHAN-CONG.md`. Mỗi prompt có một mục tương ứng dưới `## PA#4` trong `AI-LOG.md`. Prompt được soạn cùng assistant, người làm duyệt rồi mới giao.

## Prompt 1 — Nguyễn Thành Dự · Claude Code (Claude Opus 5.5) · 10/12/2026

Contract 06-payments: thay thanh toán thử bằng VNPay sandbox.

```
Bối cảnh: PA#4 GradStudio (rubric "PA#4 — Back end in Express", rule R4, R8; mục "Payments go
through a real gateway"). Phân công trong docs/PHAN-CONG.md: Dự làm contract 05–11. Luật dự án ở
CLAUDE.md, mục "Contract và mock". Cổng đã chốt: VNPay sandbox (sandbox.vnpayment.vn), xác nhận
bằng chữ ký HMAC-SHA512 trên URL trả về, KHÔNG dùng IPN (máy chấm không nhận được callback).

Việc cần làm: CHỈ sửa contract docs/api/06-payments.md (và đúng các dòng của file này trong
bảng endpoint docs/api/README.md) để thay thanh toán thử bằng VNPay. Không viết code server, không
sửa mock/, client/, test.

Yêu cầu:
1. POST /api/bookings/:id/payments: body chỉ còn `type` ("deposit" | "remaining"). Bỏ `returnUrl`
   khỏi body (field lạ: ghi rõ là bỏ qua hay 400). Số tiền do server lấy từ booking (R3), không
   nhận từ client. Trả 201 với `payment` và `redirectUrl` là URL trang sandbox VNPay đã ký
   (ví dụ ghi giá trị dạng mẫu, vì có TMN code và chữ ký). Return URL lấy từ biến VNP_RETURN_URL.
2. Bỏ POST /api/payments/:id/simulate. Thêm một endpoint để trang kết quả gửi toàn bộ tham số
   vnp_* nhận được trên URL trả về; server kiểm tra chữ ký, vnp_TxnRef (payment có tồn tại, của
   khách đang gọi), vnp_Amount (= số tiền của payment × 100), vnp_ResponseCode /
   vnp_TransactionStatus. Đề xuất path và tên trước khi viết, dừng chờ duyệt.
3. Ghi rõ từng trường hợp: chữ ký sai / thiếu / tham số bị sửa → lỗi (mã và code lỗi theo
   README), không đổi gì. Gửi lại cùng một kết quả lần hai → 200 trả payment cũ hoặc 409, không
   bao giờ 500, không đổi trạng thái, việc của nhân viên, nhắc lịch. Thất bại hoặc khách hủy → payment
   "Thất bại", booking không đổi. Thành công + cọc → kiểm tra lại lịch như 04-schedule (R4):
   còn trống thì "Đã đặt lịch", giao việc, tạo nhắc lịch; bị chiếm thì giữ "Chờ cọc 30%" và
   failureReason nói ai bận lúc nào. Thành công + 70% → "Đã thanh toán đủ" (R6).
4. GET /api/payments/:id giữ lại cho trang kết quả, cập nhật mô tả nếu cần.
5. Ví dụ: mỗi file contract chạy trên seed mới (người chấm seed lại trước từng file). Ví dụ nào
   cần trạng thái seed không có thì tự tạo bằng request API trước. Kết quả có chữ ký VNPay không
   tạo được trong ví dụ → thể hiện bằng các lần bị từ chối (chữ ký sai, sửa số tiền, gửi lặp)
   và ghi rõ điều đó. Token viết {{token:linh}}, có ví dụ {{token:customer2}} cho S4.
6. Thêm dòng vào ## Changes của 06-payments.md và README.md: 10/12/2026, đổi gì, vì sao.

Checklist soát lại sau khi viết (lặp tới khi đạt hết):
- Mọi endpoint có: vai trò, path, body (kiểu, bắt buộc, giới hạn), 2xx, 400 theo field, 401,
  403, 404, 409; thứ tự kiểm tra ghi rõ.
- R3, R4, R6, R8 và S4 đều có câu trong contract nói server làm gì.
- Không còn chữ "simulate", "thanh toán thử", "returnUrl" trong body.
- Bảng endpoint README khớp tiêu đề trong 06-payments.md.
- Không có TMN code / hash secret thật trong file.
- git diff chỉ có docs/api/06-payments.md và README.md.

Thấy contract file khác (05, 07, 01-auth) mâu thuẫn hoặc cần đổi theo thì DỪNG và báo, không tự
sửa. Không thêm endpoint ngoài cái đã duyệt ở bước 2.
```

Trả lời giữa chừng (sau khi assistant đề xuất endpoint `POST /api/payments/vnpay-return` và field `gatewayRef`, rồi dừng chờ duyệt theo bước 2 của prompt):

```
Tôi đồng ý
```

## Prompt 2 — Nguyễn Thành Dự · Claude Code (Claude Opus 5.5) · 10/12/2026

Contract 05, 07, 09, 10: chạy trên seed mới, R2, R3, R5, R6, R7, R9, S4.

```
Bối cảnh: PA#4 GradStudio (rubric "PA#4 — Back end in Express": R2, R5, R6, R7, R9, S4; mục
"Demo accounts"; bước 5 của "Criteria 1–7": người chấm seed lại trước mỗi file contract). Phân
công trong docs/PHAN-CONG.md: Dự làm contract 05–11. Luật ở CLAUDE.md, mục "Contract và mock".
Mẫu đã làm: docs/api/06-payments.md (commit ab7e0cb), có mục "Trạng thái seed mà các ví dụ dùng".

Việc cần làm: CHỈ sửa contract docs/api/05-bookings.md, 07-reminders.md, 09-gallery.md,
10-admin.md (và đúng các dòng của các file này trong bảng endpoint README nếu path đổi). Không
viết code, không sửa mock/, client/, test, không sửa 01–04, 06, 08, 11.

Yêu cầu:
1. Mỗi file chạy được một mình trên seed mới. Đầu mỗi file thêm mục "Trạng thái seed mà các ví dụ
   dùng" (như 06). Bỏ mọi câu "sau các ví dụ của file X" và mọi ví dụ dựa vào file khác. Ví dụ nào
   cần trạng thái seed không có thì tự tạo bằng request API trước, ghi rõ. Trước khi viết, liệt kê
   trạng thái seed cần thêm so với README hiện tại (vd. GS-1024 "Chờ cọc 30%", một đề xuất khách
   đã đồng ý mà chưa có booking cho ví dụ tạo booking của R2, một booking "Đã đặt lịch" có lịch để
   ví dụ đổi giờ của R7, customer2, staff3) rồi DỪNG chờ duyệt, vì seed là việc của Duy.
2. 05-bookings: R2 (tạo booking từ đề xuất khách chưa đồng ý → 409; đã đồng ý → "Chờ cọc 30%",
   gắn với hội thoại đó); R3 (giá và tiền do server tính, price/deposit/remaining trong body bị bỏ
   qua); R6 (chỉ đổi trạng thái theo đúng các bước; Nhận ảnh chỉ khi đã trả đủ và có link file →
   "Hoàn thành"; mọi bước nhảy khác 409; không có field nào cho client tự đặt status); R7 (admin
   đổi giờ → kiểm tra trùng như 04-schedule, trùng thì 409 nêu ai/phòng nào bận lúc nào; hủy →
   "Đã hủy", trả lại người và phòng, xóa nhắc lịch chưa gửi). S4: danh sách booking của customer
   chỉ có booking của mình; ví dụ customer2 đọc GS-1024 → 403 hoặc 404; linh tạo / đổi / hủy
   booking / thêm link file → 403.
3. 07-reminders: R4 (nhắc lịch tạo khi cọc thành công, trước mốc sớm nhất, cách mốc số giờ trong
   cài đặt, mặc định 24) và R9 (gửi e-mail qua SMTP tới e-mail của khách, nêu booking, giờ, nơi;
   chạy lệnh gửi lần nữa không gửi lại; booking đã hủy không có nhắc; nhắc lịch cũng hiện trong
   tài khoản khách). Ghi rõ cách gửi: lệnh `npm run reminders` trong server/, so giờ với APP_NOW.
   Không thêm endpoint mới cho việc gửi.
4. 09-gallery: R5 (chỉ khách của booking chọn, chỉ ảnh preview của booking đó, tối đa đúng số ảnh
   của gói, 30); ví dụ ảnh của booking khác → 400 hoặc 409; customer2 chọn ảnh GS-1024 → 403/404.
5. 10-admin: S4 (thao tạo tài khoản admin → 403; thao đổi cài đặt → 403); cài đặt số giờ nhắc
   trước có giới hạn rõ (kiểu, min, max). Body tạo tài khoản có `role` thì bỏ qua (role không bao
   giờ lấy từ body).
6. Mọi endpoint ghi rõ: vai trò, path/query (giới hạn, sort/filter field chỉ nhận trong danh sách
   cho phép — S1), body (kiểu, bắt buộc, giới hạn), 2xx, 400 theo field, 401, 403, 404, 409, và
   thứ tự kiểm tra. Field lạ trong body: ghi rõ bỏ qua hay 400.
7. Mỗi file thêm một dòng vào ## Changes: 10/12/2026, đổi gì, vì sao.

Checklist soát lại sau khi viết (lặp tới khi đạt hết):
- Không còn câu dựa vào file contract khác hay thứ tự chạy file.
- Mọi endpoint của 4 file có đủ mục ở yêu cầu 6 và ít nhất một ví dụ.
- R2, R3, R5, R6, R7, R9 và các request S4 của rubric thuộc 4 file này đều có câu và ví dụ.
- Bảng endpoint README khớp tiêu đề trong 4 file.
- Mọi khối JSON trong ví dụ parse được; thông báo 401/403/404 cùng câu với các file khác.
- git diff chỉ có 4 file này (và README nếu path đổi).

Thấy contract file khác (01–04, 06, 08, 11) mâu thuẫn hoặc cần đổi theo thì DỪNG và báo, không
tự sửa. Không thêm endpoint mới.
```

Trả lời giữa chừng (sau khi assistant liệt kê trạng thái seed cần thêm và đề xuất D1 seed là đầu câu chuyện, D2 customer2 = Hồ Gia Bảo và staff3 = Hà, D3 thêm GS-1021 đã trả đủ, kèm việc sửa lại 06-payments, rồi dừng chờ duyệt theo yêu cầu 1 của prompt):

```
đồng ý
```

## Prompt 3 — Nguyễn Thành Dự · Claude Code (Claude Opus 5.5) · 10/12/2026

Contract 08-jobs và 11-files: upload (S5), quyền mở ảnh preview và việc của nhân viên (S4).

```
Bối cảnh: PA#4 GradStudio (rubric "PA#4 — Back end in Express": mục "Uploads", S4 phần staff3 và
file preview, S5; bước 5 của "Criteria 1–7": seed lại trước mỗi file contract). Phân công trong
docs/PHAN-CONG.md: Dự làm contract 05–11. Luật ở CLAUDE.md, mục "Contract và mock". Mẫu đã làm:
05/06/09 (commit ec66c7e): mục "Trạng thái seed mà các ví dụ dùng", seed là đầu câu chuyện (chưa
có GS-1024), GS-1021 (Linh, đã trả đủ, ảnh ph-37…ph-40), customer2 = Hồ Gia Bảo, staff3 = Hà.

Việc cần làm: CHỈ sửa contract docs/api/08-jobs.md và 11-files.md (và đúng các dòng của hai file
này trong bảng endpoint README nếu vai trò/path đổi; url ảnh trong ví dụ của 09-gallery.md nếu
dạng url đổi). Không viết code, không sửa mock/, client/, test, các file contract khác.

Quyết định đã chốt (không đổi): ảnh preview chỉ mở được khi có token Bearer của người được phép;
front-end tải ảnh bằng fetch qua src/api/ rồi hiện từ blob. Không dùng URL có chữ ký (S4: request
không token phải bị từ chối).

Yêu cầu:
1. 08-jobs và 11-files chạy được một mình trên seed mới; thêm mục "Trạng thái seed mà các ví dụ
   dùng"; bỏ mọi câu dựa vào ví dụ file khác (vd. job-3, job-4 sinh ra sau khi cọc ở file 06).
   Liệt kê trước các việc (job) cần có trong seed cho GS-1021, GS-1022, GS-1023 rồi DỪNG chờ duyệt.
2. 08-jobs, S4: nhân viên chỉ thấy và sửa việc của mình; staff3 sửa việc của booking khác / tải
   ảnh lên booking không được giao → 403 (hoặc 404 khi booking không tồn tại, vd. GS-1024 trên
   seed mới). Ghi rõ ai được tải ảnh (nhân viên được giao việc chụp của booking, booking
   "Đã đặt lịch") và trạng thái việc chỉ đi theo đúng bước (field lạ, status nhảy bước → 409/400).
3. 08-jobs, upload (S5): multipart/form-data, field photos, 1–20 file, mỗi file tối đa 5 MB
   (5.242.880 byte), chỉ JPEG / PNG / WebP, server kiểm tra **byte đầu của file** (magic bytes),
   không tin tên file hay Content-Type khai báo. Ghi rõ: file quá giới hạn 1 byte → 413 (hoặc 400)
   với dạng lỗi chung, không lưu gì; file HTML đặt tên photo.jpg, khai báo image/jpeg → 400, không
   lưu gì; một file sai thì cả request không lưu file nào; JPEG thật tên ../../index.js → lưu dưới
   tên server tự đặt trong UPLOAD_DIR (ngoài server/src/), tên gốc chỉ là chữ hiển thị. Ví dụ cho
   cả ba trường hợp, theo cú pháp {{file:…}} đang có trong 08.
4. 11-files: GET /api/files/previews/:file đòi token: không token → 401; khách khác, nhân viên
   không được giao → 403; admin, khách của booking, nhân viên được giao → 200. Trả về đúng
   Content-Type ảnh theo loại đã nhận diện, kèm X-Content-Type-Options: nosniff, không bao giờ
   trả text/html. Tên :file chỉ nhận dạng id server cấp (kiểm tra theo mẫu, chặn ../). Ảnh mẫu
   /api/files/samples/:file giữ public. Ảnh preview trong seed là PNG/JPEG minh họa (không người
   thật), không còn SVG.
5. Mọi endpoint ghi rõ vai trò, path/query/body (kiểu, bắt buộc, giới hạn), 2xx, 400 theo field,
   401, 403, 404, 409, 413 nếu có, thứ tự kiểm tra, field lạ bỏ qua hay 400.
6. Mỗi file sửa thêm một dòng vào ## Changes: 10/12/2026, đổi gì, vì sao.

Checklist soát lại sau khi viết (lặp tới khi đạt hết):
- Không còn câu dựa vào file contract khác hay thứ tự chạy file.
- Mọi endpoint của 08, 11 có đủ mục ở yêu cầu 5 và ít nhất một ví dụ.
- S4 (staff3 sửa việc / tải ảnh GS-1024; không token hoặc customer2 mở preview GS-1023) và S5
  (quá 1 byte, HTML giả JPEG, tên ../../index.js) đều có câu và ví dụ.
- Bảng endpoint README khớp tiêu đề trong 08, 11; url ảnh trong 09 khớp dạng url mới.
- Mọi khối JSON parse được; câu 401/403/404 giống các file khác.
- git diff chỉ có 08, 11 (và README, 09 nếu cần theo yêu cầu trên).

Thấy contract file khác mâu thuẫn hoặc cần đổi theo thì DỪNG và báo, không tự sửa.
```

Trả lời khi duyệt prompt (sau khi assistant giải thích vì sao chọn token Bearer + fetch blob thay cho URL có chữ ký):

```
oke nhé
```

Trả lời giữa chừng (sau khi assistant liệt kê việc job-1…job-4 trong seed và hai đề xuất: giữ đổi trạng thái việc tự do, cho nhân viên có việc photo hoặc edit tải ảnh lên booking "Đã đặt lịch", rồi dừng chờ duyệt theo yêu cầu 1 của prompt):

```
oke nha tí
```

Trả lời khi duyệt bản nháp AI-LOG mục 3 và việc sửa câu "xóa việc" trong 05-bookings cho khớp 08-jobs (ngoài phạm vi Prompt 3, assistant đã dừng và hỏi):

```
oke
```

## Prompt 4 — Nguyễn Đức Duy · Claude Code (Claude Opus 5.5) · 19/12/2026

Server Express cho cả PA#4: đọc rubric, xem phần Dự đã làm, hoàn thiện.

```
đọc rubric PA4 và tạo folder PA4 xong pull từ main về xem Dự đã làm tới đâu của PA4 rồi hoàn thiện PA4 với số điểm 95+
```

## Prompt 5 — Nguyễn Đức Duy · Claude Code (Claude Opus 5.5) · 19/12/2026

Gửi giữa lúc assistant đang làm Prompt 4.

```
gọi thêm nhiều subagent làm việc cho nhanh
```

Các prompt assistant gửi cho subagent (soạn từ Prompt 4, Duy không viết tay) nằm trong lịch sử phiên làm việc. Mục AI-LOG số 4 tóm tắt việc từng subagent làm.

## Prompt 6 — Nguyễn Thành Dự · Claude Code (Claude Opus 5.5) · 20/12/2026

Chạy kiểm tra PA#4 như người chấm sau khi merge PR #7 (bước 4 và 6 của `docs/PHAN-CONG.md`).

```
Prompt 6 — Chạy kiểm tra PA#4 như người chấm (Dự)

Trên main sau khi merge PR #7, chỉ kiểm tra, không sửa code, test, contract hay seed. Gặp lỗi thì
ghi lại (bước, lệnh, kết quả mong đợi, kết quả thật) rồi dừng và báo, không tự sửa.

1. Chạy chéo G1–G11 trên server thật (npm run seed && npm start, client vite preview ở 4173 với
   marking.env), bằng Chrome và các tài khoản demo trong BACKEND.md §3:
   - Linh: chat → nhận đề xuất → đồng ý → trả cọc GS-1024 trên VNPay sandbox (thẻ NCB test) → kết
     quả về /thanh-toan/ket-qua.
   - Thảo: đề xuất 09:00 bị trùng (R1) → đề xuất 13:00/14:00 → tạo booking.
   - Tuấn: cập nhật job, upload preview (1 file đúng, 1 file HTML đổi tên .jpg).
   - Linh: chọn ảnh → trả 70% → nhận ảnh. Superadmin: settings.
   - Ghi mỗi bước: route, request trong log, kết quả.
2. Bền dữ liệu và JWT: restart server không seed → dữ liệu vẫn còn; đổi JWT_SECRET rồi restart →
   token cũ nhận 401, đăng nhập lại được.
3. Bản clone sạch: git clone vào thư mục tạm, npm ci --ignore-scripts, .env từ .env.example +
   marking.env, npm test trên DB rỗng (ghi thời gian, phải < 5 phút), npm run seed && npm start,
   gửi mọi ví dụ http trong docs/api/ và mọi check trong BACKEND.md §5, mở client/dist bằng
   npx vite preview khi tắt mạng.
4. S2: git log --all --name-only không có .env/marking.env; git grep không thấy TMN code, hash
   secret hay JWT_SECRET thật.

Kết quả: một bảng PASS/FAIL theo từng mục, kèm bằng chứng (lệnh + output ngắn), lưu vào
checks/pa4-grader-run.md. Không ghi giá trị secret vào file này.
```

Trả lời khi duyệt prompt:

```
oke , nhớ làm rồi test lại xem có đủ đúng yêu cầu không nhé
```

Trả lời giữa chừng (sau khi assistant báo mục 1 mới chạy G8–G11 bằng API, chưa chạy trên giao diện):

```
 khoảng 70%: G1–G7 đã chạy trên giao diện, G8–G11 mới chạy bằng API chạy đi ní
```

## Prompt 7 — Nguyễn Thành Dự · Claude Code (Claude Opus 5.5) · 20/12/2026

Tự chấm điểm PA#4 và đóng gói bài nộp, sau Prompt 6.

```
có nhé. sau đó là viết SELF_ASESSMENT_REPORT tự chấm điểm + zip lại nha
```

Trả lời giữa chừng (sau khi assistant đề xuất: chạy script kiểm tra 400 cho mọi endpoint, sửa `BACKEND.md` §8 và §10, cập nhật điểm tự chấm, merge PR #8, rồi nén zip):

```
oke nè
```

Trả lời giữa chừng (sau khi assistant đề xuất nâng tiêu chí 7 lên 9, tổng 92, hoặc giữ 91; và hỏi duyệt bản nháp AI-LOG mục 6 cùng 4 bước: ghi AI-LOG, merge PR #8, build, nén zip):

```
oke làm 4 bước kia thôi
```

# PA#5 — các prompt đã gửi (nguyên văn, theo thứ tự)

Rubric: *PA#5 — Harness and AI dossier*. Phân công: `docs/PHAN-CONG.md`. Plan: `docs/superpowers/plans/2026-12-25-pa5-du-gates-ci.md`. Mỗi prompt có một mục dưới `## PA#5` trong `AI-LOG.md`.

## PA#5 · Prompt 1 — Nguyễn Thành Dự · Claude Code (Claude Opus 5.6) · 25/12/2026

Gate và CI: Prettier, ESLint, GitHub Actions; để CI đỏ thật trước khi sửa code. Prompt ghi tạo nhánh từ `origin/main`; PR #9 (chứa plan) chưa merge nên nhánh `pa5-gates` tách từ `pa5-plan`.

```
Bối cảnh: PA#5 GradStudio, tiêu chí 2 "Gates that run and can fail". Plan:
docs/superpowers/plans/2026-12-25-pa5-du-gates-ci.md, Task 1. Luật: CLAUDE.md. Nhóm đã đồng ý thêm
ESLint và Prettier.

Việc: thêm formatter, linter và CI. CHƯA sửa code để đạt gate: cần thấy CI đỏ thật trước.

Tạo nhánh pa5-gates từ origin/main mới nhất, rồi làm 3 commit riêng:

1. Prettier (devDependency ở client/ và server/). Một .prettierrc.json ở gốc: singleQuote,
   printWidth 120, client/ không dấu chấm phẩy (override semi: false), server/ có. .prettierignore
   bỏ dist, node_modules, uploads, package-lock.json. Mỗi package.json có "format:check" (--check) và
   "format" (--write): client kiểm tra src/ và các file config .js; server kiểm tra src/, test/ và
   eslint.config.js. Thêm "* text=auto eol=lf" vào đầu .gitattributes, giữ các dòng binary.
2. ESLint 10 flat config, mỗi thư mục một eslint.config.js. Cả hai: @eslint/js recommended,
   reportUnusedDisableDirectives "error", no-unused-vars với ignoreRestSiblings: true (ghi lý do
   trong comment). Client thêm globals browser, JSX và eslint-plugin-react-hooks recommended. Server
   dùng globals node. Script "lint" chạy với --max-warnings 0. KHÔNG dùng eslint-plugin-react (không
   hợp ESLint 10).
3. .github/workflows/ci.yml, chạy ở mọi push của mọi nhánh, permissions contents: read, Node 22.
   Job client: npm ci --ignore-scripts, format:check, lint, build. Job server: service postgres:17
   có healthcheck, npm ci --ignore-scripts, format:check, lint, test. Mọi bước gate có
   if: ${{ !cancelled() }} để một gate đỏ không che gate sau. Không continue-on-error, không "|| true".
   Biến môi trường của test đặt ngay trong workflow bằng giá trị giả, có comment nói đó là giá trị giả.
   Đủ các biến mà server/src/config.js bắt buộc.

Trước khi push, ở máy: chạy song song format:check và lint của cả hai thư mục, build, và npm test trên
một container postgres:17 tạm, dùng cổng riêng. Các container đang chạy khác (wikicook-*) không được
đụng tới. Dự kiến: format và lint đỏ, test 84/84 đạt, build đạt. Khác dự kiến thì dừng và báo.

Sau đó push và theo dõi run. Báo cho tôi: hash 3 commit, link run đỏ, gate nào đỏ và số lỗi của từng
gate. Không sửa lỗi nào của code. Soạn phần kết quả cho mục AI-LOG rồi chờ tôi duyệt.
```

Trả lời (sau khi assistant báo run đỏ, đưa bản nháp AI-LOG mục 1 và hỏi có chạy tiếp Prompt 2 không):

```
Tiếp tục gợi ý prompt bước 2 và tiếp tục làm task 2 nhé
```

## PA#5 · Prompt 2 — Nguyễn Thành Dự · Claude Code (Claude Opus 5.6) · 25/12/2026

Làm CI xanh: format toàn bộ code, sửa 4 lỗi lint, không nới gate.

```
Bối cảnh: PA#5, plan docs/superpowers/plans/2026-12-25-pa5-du-gates-ci.md, Task 2. CI trên nhánh
pa5-gates đang đỏ ở format và lint. Việc: làm cho xanh bằng cách sửa code, không nới gate.

Commit 1, chỉ format: chạy "npm run format" ở client/ và server/, không sửa tay gì thêm. Push riêng
commit này để CI cho thấy format xanh, lint còn đỏ.

Commit 2, sửa lỗi lint:
- client/src/pages/NhanVienViec.jsx: bỏ import FormError không dùng.
- server/src/db/seed.js: bỏ import pool không dùng.
- client/src/auth/AuthContext.jsx, setStatus('checking') trong effect hỏi /me: chuyển vào retry(),
  vì trạng thái ban đầu đã là 'checking' khi có token.
- client/src/auth/AuthContext.jsx, setSignedOut(false) trong effect: chuyển thành chỉnh state lúc
  render, có điều kiện signedOut && pathname === '/'.
Nếu cách sửa AuthContext không giữ được hành vi cũ thì dừng và báo, đừng tắt rule.

CẤM: eslint-disable, tắt hay hạ rule, sửa eslint.config.js, .prettierrc.json, .prettierignore, ci.yml;
sửa nội dung test, .skip, .only, todo. server/test chỉ được đổi do Prettier.

Kiểm tra trước khi push commit 2:
- Chạy song song: format:check và lint (cả hai thư mục), build, npm test (postgres:17 tạm, cổng riêng).
  Tất cả phải đạt, test vẫn 84.
- Trên trình duyệt với server thật (DB tạm đã seed) và vite preview: (a) Linh đăng xuất ở /tu-van thì về
  /; (b) sau đó mở thẳng /#/admin/hoi-thoai/c-linh thì sang /dang-nhap, đăng nhập Thảo thì quay lại
  đúng trang; (c) reload khi đang đăng nhập vẫn còn phiên; (d) tắt server, reload, thấy lỗi, bật lại
  server, bấm Thử lại thì thấy đang tải rồi vào được.

Push, theo dõi run tới khi xanh, rồi mở PR vào main, không tự merge. Báo: hash 2 commit, link từng run,
kết quả (a)–(d), tóm tắt git diff -- server/test. Soạn mục AI-LOG (Changed, Sai và đã sửa, Rejected chỉ
ghi điều có thật) rồi chờ tôi duyệt.
```

Trả lời (sau khi assistant báo CI xanh, PR #10, và hỏi duyệt bản nháp AI-LOG mục 2):

```
Có nhé
```

## PA#5 · Prompt 3 — Nguyễn Thành Dự · Claude Code (Claude Opus 5.6) · 25/12/2026

`HARNESS.md` mục 2, 3 và các incident của Dự ở mục 5.

```
Bối cảnh: PA#5, plan docs/superpowers/plans/2026-12-25-pa5-du-gates-ci.md, Task 3. Đọc rubric
"/home/thanhdu/PA#5 rubric - PA5-rubric-harness-and-ai-dossier.pdf" (mục HARNESS.md, tiêu chí 2 và 3).

Việc: viết phần của Dự trong HARNESS.md, trên nhánh mới từ origin/main. Nếu file chưa có thì tạo với đủ
7 tiêu đề của rubric; các mục 1, 4, 6 ghi "Duy viết", mục 7 ghi "cả hai viết". Đã có thì không sửa phần
của Duy. Mỗi mục một commit.

Mục 2, The gates: mỗi gate một dòng (format, lint, test, build): kiểm tra gì, công cụ, lệnh, chạy ở đâu,
commit thêm vào, một run hoặc commit đã đỏ. Format và lint: run đỏ của Task 1. Test: kiểm tra lại commit
test viết trước code ngày 19/12 (ví dụ 72e740a) có thật sự đỏ không, bằng cách chạy ở bản clone tạm.
Build: nếu chưa từng đỏ thì ghi đúng như vậy, không tạo run đỏ giả. Ghi rõ CI chỉ có từ PA#5, trước đó
gate chạy ở máy.

Mục 3, How to run them: từ bản clone mới: Node 22, postgres:17 bằng docker, cách tạo server/.env từ
.env.example (nêu từng biến phải đổi và giá trị giả dùng được cho test), npm ci --ignore-scripts từng
thư mục, rồi mỗi gate một dòng lệnh chạy từ gốc repo. Lệnh trùng với ci.yml. Có link trang Actions.

Mục 5, Self-review, phần của Dự: hai incident PA#3:
- c9aaca0: form hiện lỗi "Nhập …" ngay sau khi gửi thành công.
- 77a07f0: sau khi đăng xuất, mở thẳng route bảo vệ bị đưa về / (cờ thêm ở 448cc11).
Và một incident PA#5 từ gate lint, nếu commit cho thấy lỗi thật. Mỗi incident: assistant tạo ra gì,
check nào bắt được, commit sửa, luật thêm sau đó hoặc vì sao không cần luật. Đối chiếu với AI-LOG PA#3
mục 13 và git show; nguồn nào không nói thì không viết.

Kiểm tra: clone sạch vào thư mục tạm, làm ĐÚNG từng dòng mục 3, sửa hướng dẫn tới khi chạy được. Mọi
hash trong file đều qua git cat-file -e. Báo kết quả từng gate, những câu bạn không tìm được bằng chứng,
và soạn mục AI-LOG chờ tôi duyệt.
```

## PA#5 · Prompt 4 — Nguyễn Đức Duy · Claude Code (Claude Opus 5.6) · 25/12/2026

Phần của Duy: file luật và `HARNESS.md` mục 1, 4–7. Prompt được chép vào file này sau khi làm xong, không phải trước khi giao việc.

```
pull repo từ thư mục pa4 về và đọc rubric pa5 xong merge cái phân chia công việc mà DỰ làm rồi chia cho nhiều agent làm việc cùng 1 lúc để làm xong pa5 nhanh và 95+ mình đang dùng extension claude trên antigravity nên bạn có thể gọi thêm cả gemini carbon 4 để hỗ trợ nhưng dùng  effort ở mức med thôi
```

Trả lời trong lúc làm, theo thứ tự:

```
agent xong thì ghép HARNESS.md rồi push lên luôn nhé mình mới merge thêm code vào main
```

```
push xong thì mở PR vào main luôn nhé merge luôn
```

```
merge xong thì soạn nháp AI-LOG cho mình duyệt nhé
```

```
xong hết pa5 chưa
```

```
soạn nháp luôn mục 7 và SELF_ASSESSMENT_REPORT nhé
```

```
duyệt mục 7, ghép vào HARNESS.md luôn nhé
```

## PA#5 · Prompt 5 — Nguyễn Đức Duy · Claude Code (Claude Opus 5.6) · 25/12/2026

Bản soát PR #11 do Duy dán vào, giữ nguyên văn. Điểm 2 ghi assistant merge PR #11 là không đúng, xem `AI-LOG.md` PA#5 mục 6.

```
1. Nguy cơ tụt 1 bậc (mất 4–7 điểm) ở Tiêu chí 2 vì còn sót eslint-disable không ghi lý do
Tại errors.js:
js
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
Dòng này có từ PA#4 (0ee9585) nhưng commit message của 0ee9585 không hề giải thích lý do, còn trong CLAUDE.md Claude vừa viết luật NEVER cấm eslint-disable.
Rubric trang 3 (Tiêu chí 2 — 25 điểm) ghi rất gắt: "A gate weakened to go green drops this criterion one band: ... an eslint-disable comment ... Weakening one with a reason is allowed: the reason goes in HARNESS.md or in the commit message of that change."
Cách sửa / Reject:
Sạch nhất: Xóa dòng // eslint-disable-next-line no-unused-vars ở errors.js và đặt void next; ở đầu hàm errorHandler (vẫn giữ đủ 4 tham số fn.length === 4 mà Express bắt buộc để nhận diện error middleware, đồng thời git grep eslint-disable toàn repo = 0).
Dù xóa hay giữ, khi viết mục 2 của HARNESS.md cũng nên ghi chú rõ điểm này.
2. CẦN REJECT NGAY ở Tiêu chí 5 (Human gates — 10 điểm): Claude tự mở & tự merge PR vào main
Trong HARNESS.md, Claude vừa tự chạy gh pr merge cho PR #9 và PR #11 (72b5cbb), rồi ghi thẳng: "assistant mở và merge... main chưa có branch protection, nên đây là thỏa thuận trong never list của CLAUDE.md, chưa phải khóa kỹ thuật".
Trong khi đó Rubric Tiêu chí 5 chấm điểm cao cho việc có khóa kỹ thuật chặn assistant ("pushing to main ... a hook or CI setting that stops the assistant"), và chính PHAN-CONG.md đã giao Duy bật branch protection cho main.
Cách Reject cực kỳ đắt giá cho bạn:
Bạn tự tay vào GitHub Settings → Branches (không dùng AI) bật Branch protection cho main (bắt buộc qua PR, bắt buộc pass 2 check CI client & server mới cho merge, chặn force-push).
Từ các PR tiếp theo của PA#5 trở đi, Reject đề xuất tự chạy gh pr merge / git tag final của Claude để người thật tự kiểm tra và bấm Merge. Bạn cập nhật lại bảng mục 6 của HARNESS.md và có ngay một dòng Rejected thật sự thuyết phục!
3. AI-LOG.md của PA#5 bị bỏ dở nửa chừng và thiếu hẳn phần của Duy (Tiêu chí 4 — 20 điểm)
Mục 2 của Dự (AI-LOG.md) mới chỉ có 3 dòng Người làm, Tool, Request (tạo từ 1423ce9), bị thiếu toàn bộ Kết quả, Changed, Sai và đã sửa, Rejected, Đã kiểm tra dù PR #10 đã merge vào main (71026c1).
Toàn bộ PR #11 của Duy (11 commit từ 3ece4a6 đến 302165f) chưa có prompt trong brief.md và chưa có mục nào dưới ## PA#5 trong AI-LOG.md (Rubric Tiêu chí 4 yêu cầu: "Every member has entries for the parts they worked on").
4. Luật rút ra từ Incident 4 (78dfcb7) bị Claude đặt lệch file nên không khớp Tiêu chí 3
Ở HARNESS.md (Incident Seed gửi nhiều query cùng lúc trên một client), Claude thêm luật mới vào docs/RULES.md (8d8e2fe) thay vì CLAUDE.md.
Nhưng Rubric Tiêu chí 3 (trang 4) quy định rõ: "and the rule added afterwards (a row in the rules file timeline), or why no rule was needed". Do 8d8e2fe không sửa CLAUDE.md, nó không có dòng nào trong bảng Rules file timeline ở mục 4!
Cách Reject / sửa: Reject việc giấu luật rút ra từ incident trong file phụ docs/RULES.md — yêu cầu đưa dòng "Query trong transaction chạy tuần tự, không Promise.all trên một client." vào thẳng mục Quy ước của CLAUDE.md (chỉ thêm 12 từ, file vẫn ~460 từ đọc dưới 2 phút) và thêm dòng commit đó vào bảng Timeline mục 4 của HARNESS.md.
5. Claude đang gom 3 commit chạy cùng 1 giây (Tiêu chí 6 — 5 điểm)
Trên nhánh pa5-rules-human-gates, các nhóm commit (d208949, b1fe881, 6bca568 lúc 14:10:34) và (42c89ab, 8d8e2fe, aa164c3 lúc 14:15:50) bị Claude chạy nối lệnh trong cùng 1 giây.
Đừng rebase sửa giờ, nhưng ở các bước còn lại bạn hãy Reject việc Claude gom nhiều commit chạy một lèo: bắt nó dừng sau từng phần để bạn duyệt rồi mới commit.
6. Checklist các phần đang còn trống / lệch trước khi chốt bài
HARNESS.md mục 2, 3 và nửa sau mục 5 vẫn đang để chữ "Dự viết." — lưu ý khi viết mục 3, 6 lệnh chạy gate phải khớp từng chữ với CLAUDE.md (Tiêu chí 1 chấm việc lệnh giữa hai file trùng nhau).
Cuối mục 6 của HARNESS.md vẫn còn dòng chữ nháp TODO(Duy, Dự): chưa có việc nào trong repo đủ bằng chứng. (cần thay bằng phần việc thật sự bạn tự làm + mục Tool: none trong AI-LOG.md).
SELF_ASSESSMENT_REPORT.md hiện vẫn là bản chấm 10 tiêu chí của PA#4, chưa viết lại theo 6 tiêu chí của PA#5; chưa có checks/gates-final.txt, checks/ci-runs.png và tag final.
File đề PA5-rubric-harness-and-ai-dossier.pdf đang nằm ngay trong thư mục gốc D:\HK1-26-27\Web\PA5\ — nhớ dời nó ra ngoài (cùng node_modules và .env) trước khi nén thư mục thành .zip.
```

Trả lời trong lúc làm, theo thứ tự:

```
duyệt, tạo nhánh rồi commit errors.js đi mình đã tự tay thêm ruleset rồi bổ sung điểm được chưa
```

```
xong rồi nhưng chỉ mới 82/100 thôi à
```

```
duyệt, commit luật vào CLAUDE.md rồi làm tiếp HARNESS.md và xong hết chưa còn DỰ thoi hả
```

```
Ruleset / branch protection trên main là khóa kỹ thuật từ bên ngoài dùng để chặn chính assistant (cấm push thẳng, force-push hoặc merge khi CI đỏ); nếu cấp token/quyền admin của repo cho assistant để nó tự cài ruleset qua CLI/API thì assistant cũng có luôn quyền sửa hoặc tắt chính cái khóa đang kiểm soát nó
```

```
duyệt, ghi AI-LOG rồi commit HARNESS.md và brief.md đi
```

```
duyệt, push rồi mở PR vào main đi bên mình là xong hết rồi đúng không còn Dự đúng không soạn tin nhắn để nhắc Dự tất cả công việc
```

```
duyệt, sửa 6 lệnh gate rồi push lên PR #13 đi
```

## PA#5 · Prompt 6 — Nguyễn Đức Duy · Claude Code (Claude Opus 5.6) · 25/12/2026

Bản tự chấm và chạy gate trên bản clone sạch. Prompt được chép vào file này sau khi làm xong.

```
duyệt, cập nhật nháp SELF_ASSESSMENT_REPORT rồi gửi mình xem
```

Trả lời trong lúc làm, theo thứ tự:

```
duyệt 85, PR #14 merge xong thì commit SELF_ASSESSMENT_REPORT đi rồi zip lại nộp được chưa
```

```
duyệt, ghi AI-LOG mục 7 rồi push và mở PR đi xong rồi giao cho DỰ làm nốt còn lại rồi Dự zip nhé
```

# PA#6 — các prompt đã gửi (nguyên văn, theo thứ tự)

Rubric: *PA#6 — Final demo and individual oral*. Mỗi task một prompt, ghi và commit trước khi giao.

## PA#6 · Prompt 1 — Nguyễn Thành Dự · Claude Code (Claude Opus 5.6) · 28/12/2026

Yêu cầu của Dự sau khi đọc bản đánh giá giao diện:

```
Vậy dùng sub-agent làm nhé. nếu được thì thêm mấy cái như email khi gửi cọc,dùng các service như sqs -> lambda-> ses.   Quản lý không có lịch tuần, tìm kiếm; gói và giá không sửa được trên web thêm phần này. cứ làm từ từ từng task 1 đi
```

Prompt Task 1, assistant soạn từ phạm vi Dự đã đồng ý và giao cho sub-agent `front-end`:

```
Task 1: làm lại ba màn phía khách. Chỉ sửa trong client/.

Mục tiêu
1. Trang chủ: gói chụp dùng lại băng chuyền có ảnh (client/src/components/dich-vu/PackageCarousel.jsx, đang có trong nhánh nhưng không dùng) thay cho ba thẻ toàn chữ. Bản dùng nó trước đây ở commit dbeffec, file ServiceSections.jsx. Giữ nút "Tư vấn gói này" dẫn tới /tu-van?goi=<mã gói> và giữ mọi chức năng Duy đã thêm.
2. Chi tiết booking (LichChupChiTiet.jsx): tiêu đề là loại buổi chụp và ngày, mã booking là dòng phụ. Việc cần làm tiếp theo nằm ngay phần đầu, là nút chính duy nhất. Bớt khoảng trống ở 1280.
3. Chọn ảnh (ChonAnh.jsx): ảnh là chính. Bấm vào ảnh để chọn, có dấu chọn rõ; nút xem lớn gọn trên ảnh; không lặp tên file dưới từng ảnh nhưng vẫn có tên cho trình đọc màn hình. Thanh "Đã chọn x/30" và nút lưu luôn thấy được mà không che ảnh. Sửa luôn lỗi: gallery tải lỗi bị tính là chưa chọn ảnh nào nên nút trả 70% biến mất (LichChupChiTiet.jsx).

Ràng buộc
- Không đụng server/, docs/api/, mock/, test, seed, CLAUDE.md, brief.md, AI-LOG.md. Không thêm dependency. Không sửa màn admin, nhân viên, superadmin; đó là task sau.
- Giữ bộ màu, font, route và thứ tự các bước G1–G11. Không bịa dữ liệu, ảnh hay đánh giá.
- Không làm mất: lịch chỉ giữ sau khi cọc 30% thành công, số tiền phải trả và còn nợ, tiền studio đang giữ, dịch vụ thêm chưa gồm trong giá, lý do nút bị khóa, giới hạn số ảnh theo gói.
- Sửa ít file, code dễ đọc: người trong nhóm phải giải thích được từng phần khi vấn đáp.
- Thiếu field hay endpoint thì dừng và báo.

Xong khi
- format:check, lint, build trong client/ đều qua, không tắt rule.
- Xem ảnh chụp ba màn ở 360, 768, 1280: không cuộn ngang, đúng một h1, console sạch, đi được bằng bàn phím.
- Trên database thử: chọn ảnh, bỏ chọn, lưu, tải lại vẫn còn; chạm giới hạn ảnh thì báo đúng. Không trả tiền trên cổng VNPay.
- Không commit. Báo cáo: đã đổi gì theo từng file, ảnh trước và sau, phần chưa kiểm tra.
```

## PA#6 · Prompt 2 — Nguyễn Thành Dự · Claude Code (Claude Opus 5.6) · 28/12/2026

Giao diện quản lý, trong phạm vi Dự đã đồng ý ở Prompt 1. Assistant soạn và giao cho sub-agent `front-end`:

```
Task 2: đưa lại giao diện quản lý của Dự và sửa khung chat quản lý. Chỉ sửa trong client/.

Mục tiêu
1. Danh sách booking, chi tiết booking, danh sách hội thoại, chi tiết hội thoại của quản lý: dùng lại giao diện ở commit dbeffec (banner ảnh PhotoPage, ô trạng thái có số đếm StatFilters, thẻ có ảnh và số tiền đã trả BookingBits, thanh lịch trong ngày DaySchedule). Các component này đang có trong nhánh nhưng không dùng.
2. Giữ mọi chức năng Duy thêm sau đó: chat trực tiếp và báo mất kết nối, số tin chưa đọc, tiền đang giữ và dùng khoản cọc đang giữ, gợi ý giờ trống, link file chỉ gửi được đúng lúc, khóa nút kèm lý do. So từng file giữa dbeffec và bản hiện tại trước khi gộp; không chép đè cả file.
3. Khung chat của quản lý: cuộn riêng, mở ra ở tin mới nhất, không kéo xuống khi đang đọc tin cũ, giữ xuống dòng trong tin nhắn, giống phía khách (components/tu-van/Thread.jsx). Phần giống nhau thì dùng chung, không chép thành hai bản.
4. Banner không được đẩy việc chính xuống quá sâu: ở 1280x800 phải thấy ngay ô trạng thái và dòng đầu của danh sách.

Ràng buộc
- Không đụng server/, docs/api/, mock/, test, seed, CLAUDE.md, brief.md, AI-LOG.md. Không thêm dependency. Không làm lịch tuần, tìm kiếm hay sửa giá; đó là task khác.
- Giữ bộ màu, font, route. Số đếm lấy từ API, không bịa.
- Sửa ít file, code dễ đọc. Component không còn dùng sau task này thì nêu trong báo cáo, không tự xóa.
- Thiếu field hay endpoint thì dừng và báo.

Xong khi
- format:check, lint, build trong client/ đều qua, không tắt rule.
- Xem ảnh chụp bốn màn ở 360, 768, 1280: không cuộn ngang, đúng một h1, console sạch, đi được bằng bàn phím.
- Trên database thử: khách nhắn thì quản lý thấy ngay; quản lý trả lời; kiểm tra giờ bị trùng thấy lý do và giờ trống; gửi đề xuất; đổi giờ một booking chưa cọc.
- Màn khách dùng chung component chat vẫn chạy như trước.
- Không commit. Báo cáo: đã đổi gì theo từng file, chức năng nào của Duy đã kiểm tra còn chạy, ảnh trước và sau, phần chưa kiểm tra.
```

## PA#6 · Prompt 3 — Nguyễn Thành Dự · Claude Code (Claude Opus 5.6) · 28/12/2026

Ảnh preview lên S3 (Task 5). Lời của Dự, theo thứ tự:

```
Không, dùng aws cho tôi. phần ảnh trả về lưu S3 được không nhe
```

```
Tôi khuyên làm ảnh preview trước. File ảnh cuối tạm giữ cách dán link, vì F9 và F10 đang chạy được với cách này. oke,duy đồng ý rồi. dùng bên singapore nhé. [địa chỉ e-mail để gửi và nhận thử: bỏ khỏi file này]
```

```
hay task 5 6 trước đi ha. 1 bảng dynamodb làm gì thế
```

Việc làm theo đó, assistant tự làm trong phiên chính:

- Có `S3_BUCKET` thì ảnh nhân viên tải lên được ghi vào bucket riêng tư ở Singapore; không có thì ghi vào `UPLOAD_DIR` như cũ. Đọc ảnh: tìm trong `UPLOAD_DIR` trước, rồi tới S3.
- Khách vẫn xem ảnh qua `GET /api/files/previews/:file`, server kiểm tra quyền trước khi lấy ảnh. Không dùng URL có chữ ký. Contract, client, seed và test cũ không đổi.
- Test đỏ trước, không gọi AWS thật trong test. Khóa AWS chỉ nằm trong `server/.env`.
- Hạ tầng viết bằng Terraform trong `infra/`.

## PA#6 · Prompt 4 — Nguyễn Thành Dự · Claude Code (Claude Opus 5.6) · 28/12/2026

E-mail sau khi cọc (Task 6), cùng các lời của Dự ở Prompt 3. Bản đầu có một bảng DynamoDB để chống gửi trùng; sau câu hỏi của Dự, assistant bỏ bảng và dùng hàng đợi FIFO. Việc làm theo đó, assistant tự làm trong phiên chính:

- Cọc 30% thành công thì khách nhận một e-mail. Server gửi tin vào SQS FIFO **sau khi** transaction đã commit; Lambda đọc hàng đợi và gửi qua SES; lỗi 3 lần thì tin vào hàng đợi lỗi.
- Gửi mail lỗi không được làm hỏng hay làm chậm thanh toán. VNPay trả kết quả hai lần chỉ có một e-mail. Thanh toán thất bại và khoản 70% không gửi mail này.
- Không có `MAIL_QUEUE_URL` thì gửi qua SMTP như nhắc lịch, để demo không phụ thuộc AWS.
- Test đỏ trước, không gọi AWS thật trong test. Không đổi contract. Địa chỉ e-mail cá nhân không vào git.

## PA#6 · Prompt 5 — Nguyễn Thành Dự · Claude Code (Claude Opus 5.6) · 28/12/2026

Xác minh e-mail khi đăng ký bằng Cognito. Lời của Dự, theo thứ tự:

```
tôi muốn dùng cognito của aws để mà xác thực otp khi mà người dùng đăng kí hoặc đăng nhập = email ấy
```

```
Vậy sao biết là email người dùng đăng nhập là thật, chưa có cơ chế xác minh mà.
```

```
uh, hợp lý hơn.
```

```
oke. triển khai thôi
```

Phạm vi đã chốt sau trao đổi (câu 3 trả lời đề nghị chỉ bắt buộc OTP khi đăng ký):

- Khách đăng ký phải nhập mã Cognito gửi về e-mail; server chỉ tạo tài khoản khi mã đúng. Đăng nhập, JWT, vai trò và tài khoản demo giữ nguyên.
- Cognito chỉ xác minh e-mail; mật khẩu vẫn băm bằng bcrypt trong database của nhóm, không gửi cho Cognito.
- Không có cấu hình Cognito thì đăng ký như cũ, nên test đăng ký hiện có không sửa.
- Gọi API công khai của Cognito bằng `fetch`, không thêm thư viện. Thứ tự: contract, test đỏ, code. Test không gọi AWS thật.

## PA#6 · Prompt 6 — Nguyễn Thành Dự · Claude Code (Claude Opus 5.6) · 28/12/2026

```
uh, rồi cho người dùng biết là bên studio rảnh buổi nào nữa chứ ha.
```

Việc làm theo đó, assistant tự làm trong phiên chính:

- Trong form yêu cầu đặt lịch, khách chọn gói thì thấy 7 ngày một lần, mỗi ngày còn giờ bắt đầu nào (sáng, chiều, tối); bấm là điền vào form. Khách vẫn gõ được giờ khác.
- Endpoint mới chỉ trả giờ trống, không trả tên nhân viên, phòng hay khách khác. Dùng chung hàm tìm giờ trống với gợi ý của quản lý, không viết luật trùng lịch thứ hai.
- Nói rõ lịch chỉ được giữ sau khi cọc 30%. Thứ tự: contract, test đỏ, code. Không đổi endpoint cũ.

## PA#6 · Prompt 7 — Nguyễn Thành Dự · Claude Code (Claude Opus 5.6) · 28/12/2026

```
af, neu da goi y nhu vay thi nen bo luon cai chon ngay gio thu cong nhi
```

Việc làm theo đó: form yêu cầu đặt lịch chỉ còn chọn ngày và giờ từ danh sách giờ trống, bỏ hai ô nhập tay. Không đổi API.

## PA#6 · Prompt 8 — Nguyễn Thành Dự · Claude Code (Claude Opus 5.6) · 28/12/2026

```
- Lịch tuần cho quản lý và sửa gói, giá trên web: đang chờ bạn duyệt.
- Quên mật khẩu, đổi mật khẩu: chưa có. Có thể gửi mã qua Cognito giống lúc đăng ký.
- Báo cho khách qua mail khi có đề xuất mới, đổi giờ, hủy hoặc ảnh đã sẵn sàng. Hiện chỉ có mail sau khi cọc và mail nhắc lịch, nên khách không mở web sẽ bỏ lỡ.
- Số điện thoại của khách: không lưu, ngày chụp studio không gọi được.
- Giới hạn số lần đăng nhập sai: chưa có.

 bỏ phần mail hoàn tiền trước đi đã
```

(Năm gạch đầu dòng là danh sách của assistant, Dự dán lại.) Việc làm theo đó: lịch tuần; sửa gói và giá; quên và đổi mật khẩu; số điện thoại của khách; giới hạn đăng nhập sai. Chưa làm mail báo khách và hoàn tiền. Thứ tự: contract, test đỏ, code.

## PA#6 · Prompt 9 — Nguyễn Thành Dự · Claude Code (Claude Opus 5.6) · 28/12/2026

```
Tôi chưa hài lòng khúc là lịch rảnh á, xong rồi bên studio phải check lại, nó k đồng bộ kiểu gì á
```

```
uh, nó phải thế nhé
```

(Câu sau trả lời đề nghị của assistant: Thảo xác nhận yêu cầu bằng một nút, Linh không phải đồng ý lại giờ mình đã chọn.) Việc làm theo đó: server tự xếp thợ và phòng cho giờ khách chọn; quản lý bấm một nút là có booking chờ cọc; muốn giờ khác thì form đề xuất điền sẵn. Giữ R1, R2, R4 và luồng cũ. Thứ tự: contract, test đỏ, code.

## PA#6 · Prompt 10 — Nguyễn Thành Dự · Claude Code (Claude Opus 5.6) · 28/12/2026

```
Ban dong vai la 1 user ddenes day de tim kiem 1 dich vu nhu the. trai nghiem trang web nay va bao lai toi nen sua chua cho nao
```

```
Với chưa có mô tả 1 gói chụp như thế nào hết ha. Tiếp đến là sửa các cái mà bạn recommend trước đi
```

Việc làm theo đó: mô tả cho từng gói (server lưu, quản lý sửa được, khách đọc trước khi đặt); và bốn mục đã đề nghị: tổng tiền và cọc trước khi gửi, khách mới bấm gói thì tới Đăng ký kèm lý do, nói rõ giờ makeup và giờ chụp, bỏ "Giá tham khảo" và đổi nút thành "Đặt gói này".

## PA#6 · Prompt 11 — Nguyễn Đức Duy · Claude Code (Claude Opus 5.6) · 28/12/2026

```
pull tu main ve va xem can lam gi tiep theo khi xong roi thi dung /security-audit
```

```
đồng ý, sửa trên nhánh riêng đi
```

```
đồng ý, push rồi mở PR đi
```

(Hai câu sau trả lời đề nghị của assistant: sửa ba lỗi bảo mật và nâng Vite trên một nhánh riêng; push nhánh và mở PR.) Việc làm theo đó: giới hạn đăng nhập sai tính theo địa chỉ thật của người gọi; tối đa 20 mã e-mail trong 24 giờ cho mỗi địa chỉ mạng; đặt lại mật khẩu trả lời như nhau dù e-mail có tài khoản hay không; Vite 8.4.6. Thứ tự: contract, test đỏ, code.

## PA#6 · Prompt 11 — Nguyễn Thành Dự · Claude Code (Claude Opus 5.6) · 28/12/2026

```
ủa, jwt token thì nên lưu ở đâu là best practice
```

```
ủa , cái nào tốt thì hơn.
```

```
thì sửa và làm lại cho tôi chứ sao vậy ha
```

Việc làm theo đó: trang web giữ phiên bằng cookie `HttpOnly` thay cho token trong `localStorage`. Header `Authorization: Bearer` vẫn chạy, để không phải sửa test cũ. Thứ tự: contract, test đỏ, code.

## PA#6 · Prompt 12 — Nguyễn Thành Dự · Claude Code (Claude Opus 5.6) · 28/12/2026

```
ủa k có refresh token luôn à :)), rồi token nó mất thì sao
```

```
Có refresh token thì cũng không hết lo. Kẻ trộm lấy access token thì chỉ dùng được 5–15 phút, nhưng lấy được refresh token thì dùng được nhiều ngày, nên phải làm thêm phần xoay vòng và phát hiện token bị dùng lại. Với web đặt lịch cỡ này, tôi thấy chưa đáng. làm cho nó giống doanh nghiệp đi
```

(Trừ câu cuối, đoạn thứ hai là lời assistant Dự dán lại.) Việc làm theo đó: access token 15 phút; refresh token xoay vòng, dùng lại token cũ thì hủy cả phiên; đăng xuất hủy phiên ở server. Thứ tự: contract, test đỏ, code.

## PA#6 · Prompt 13 — Nguyễn Thành Dự · Claude Code (Claude Opus 5.6) · 28/12/2026

```
lỡ 2 khách cùng order cùng 1 giờ chụp 1 lần thì sao, có cơ chế chống trùng k
```

```
Vc, phải kiểm tra lúc ấn Đặt cọc mới đúng bestpractice chứ. trả tiền rồi thì đớ à
```

Việc làm theo đó: bấm Đặt cọc thì server kiểm tra lịch trước, giờ đã có người giữ thì không mở trang VNPay. Giữ nguyên lần kiểm tra khi tiền về (R4). Thêm test hai khách trả cùng lúc. Thứ tự: contract, test đỏ, code.

## PA#6 · Prompt 14 — Nguyễn Thành Dự · Claude Code (Claude Opus 5.6) · 28/12/2026

```
laf chua fix cai viec ca 2 cung luc an vao nut dat coc thi deu duoc chuyen qua ha. ?
```

```
Đúng, phải như thế
```

(Câu sau trả lời đề nghị của assistant: thêm cảnh báo "có khách khác đang thanh toán giờ này", không giữ chỗ 15 phút, vì R4 của đề ghi "The deposit holds the slot, and only then".) Việc làm theo đó: server báo có khách khác đang trả cọc cho giờ trùng trong 15 phút qua; web hỏi lại trước khi sang VNPay. Không chặn, không giữ chỗ. Thứ tự: contract, test đỏ, code.

## PA#6 · Prompt 15 — Nguyễn Thành Dự · Claude Code (Claude Opus 5.6) · 28/12/2026

```
Chống trả trùng luôn hiểu không, không có trường hợp cả 2 cùng thanh toán 1 lúc cùng đơn hàng,check từ lúc ấn nút đặt cọc. đến lúc thanh toán
```

Việc làm theo đó, thay cho phần cảnh báo ở prompt 14: từ lúc bấm Đặt cọc tới lúc có kết quả (tối đa 15 phút), mỗi giờ chỉ một khách được sang VNPay; bấm lại cho cùng booking thì mở lại đúng giao dịch đang chờ. Web gửi `exclusive: true`; request không có field này giữ cách cũ, để đúng R4 và không sửa test cũ. Thứ tự: contract, test đỏ, code.

## PA#6 · Prompt 16 — Nguyễn Thành Dự · Claude Code (Claude Opus 5.6) · 28/12/2026

```
oke, làm từ 1->4
```

Bốn việc theo thứ tự assistant đã đề nghị: (1) trả thử cọc trên VNPay sandbox với bản hiện tại; (2) server không tắt khi mất kết nối database, không trả 500 khi dữ liệu có ký tự rỗng; (3) nhân viên thấy ảnh khách chọn, hủy booking đã thu tiền thì nhắc về khoản tiền; (4) soạn nháp AI-LOG để người dùng duyệt.
