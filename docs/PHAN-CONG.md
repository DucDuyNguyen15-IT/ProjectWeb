# PA#4 — Phân chia công việc (Back end Express)

**Nhóm:** Nguyễn Đức Duy (24120294) · Nguyễn Thành Dự (24120288)
**Repo:** https://github.com/DucDuyNguyen15-IT/ProjectWeb
**Hạn nộp:** 22:00 thứ Tư 16/12/2026. Nhóm nộp trước 20:00. Tên file `24120288-24120294_<tổng điểm>.zip`. Kèm `marking.env` **bên cạnh** zip, không để trong zip, không commit.
**Đề:** `PA4-rubric-express-back-end.pdf` + GradStudio final project brief (giữ ở máy, không commit). Bảng phân công PA#3 vẫn còn trong lịch sử git.

---

## 1. Cần chốt ngày 10–11/12 (cả hai)

| Mục | Đề xuất |
|---|---|
| Database | **PostgreSQL 17**, giống container người chấm dùng. Chạy ở máy bằng `docker run -e POSTGRES_PASSWORD=... -p 5432:5432 postgres:17`. Chỉ đọc `DATABASE_URL` |
| Thư viện `server/` | `express`, `pg`, `jsonwebtoken`, `bcryptjs`, `multer`, `nodemailer`, `dotenv` · test: `node:test` + `supertest`. **Không dùng package có install script**: không `bcrypt`, `sharp`, `better-sqlite3`, Prisma. Kiểm tra bằng `npm ci --ignore-scripts` |
| Schema | File SQL trong `server/src/db/schema.sql` (hoặc thư mục migrations). `npm run seed` xóa bảng rồi tạo lại, nên chạy 2 lần vẫn ra cùng một trạng thái |
| Cổng thanh toán | **VNPay sandbox**. Xác nhận bằng chữ ký HMAC-SHA512 trên URL trả về, không cần IPN, nên chấm offline được. Dự đăng ký TMN code + hash secret ở sandbox.vnpayment.vn ngay hôm nay |
| Nhắc lịch (R9) | Lệnh `npm run reminders` (dễ chấm hơn scheduler), gửi qua SMTP bằng `nodemailer`. Ở máy thì thử bằng Mailpit |
| Ngày hiện tại | `APP_NOW=2026-10-23T14:00` trong `.env.example` |
| Tài khoản demo | Giữ `linh`, `thao`, `mai`, `tuan`, `superadmin`. **Thêm `customer2`** (có hội thoại/booking riêng) và **`staff3`** (không được giao GS-1024) |
| Lưu token ở front-end | Quyết định rồi ghi vào `BACKEND.md` mục 7 (ví dụ `sessionStorage`, kèm lý do) |

**Rủi ro cần thử sớm (Dự):** VNPay chuyển về `VNP_RETURN_URL` và gắn `?vnp_...` vào URL. App đang dùng `HashRouter`. Phải thử ngay trên `vite preview` xem trang kết quả có đọc được query không, trước khi viết contract 06.

## 2. Luật làm việc (từ rubric, bị chấm điểm)

- **Contract trước:** thay đổi nào trong `docs/api/` cũng phải có một dòng `## Changes` và được commit trước code. Contract PA#3 viết cho **một** mock chạy liên tục. PA#4 thì người chấm **seed lại trước mỗi file contract**, nên mỗi file phải tự chạy được trên dữ liệu seed: nếu cần một trạng thái seed không có, file phải tự tạo trạng thái đó bằng request API và ghi rõ dưới `## Changes`. Mỗi người sửa lại file của mình.
- **Test trước (tiêu chí 7, 10):** viết test có id rule ở đầu tên (`R3 deposit amount comes from the package`), chạy thấy đỏ đúng lý do, commit. Sau đó mới giao code cho AI. Đọc `git diff -- server/test` sau mỗi lần AI làm, **AI sửa test là reject ngay**. Mỗi test phải có cả request thành công, để không "pass" nhờ một endpoint 404.
- **Commit trước mỗi lần giao việc cho AI.** Mỗi rule hoặc resource ít nhất một commit. Ai làm thì người đó commit trên máy mình.
- Mỗi người dán **nguyên văn** prompt vào `brief.md` và ghi mục của mình dưới `## PA#4` trong `AI-LOG.md` (Changed / Rejected / test hay request nào bắt được lỗi). Cần ít nhất 2 mục có AI làm sai.

## 3. Lộ trình và người làm

Chia theo phần đã làm ở PA#3: **Duy** = lõi + contract 01–04 (G1–G6), **Dự** = contract 05–11 (G7–G11).

| Bước | Ngày | Người | Việc |
|---|---|---|---|
| 0 | 10/12 | Duy | Cập nhật `CLAUDE.md` cho server: stack, never list (không commit `.env`, không `cors()` không option, không query ghép chuỗi, không sửa test để pass). Viết `brief.md` PA#4 (giao `docs/api/`, R1–R9, S1–S5, thứ tự test → đỏ → commit → code, `.env.example`, cách kiểm tra "xong"). Nhóm duyệt rồi commit |
| 0b | 10–11/12 | Dự | Đăng ký VNPay sandbox, thử return URL + HashRouter. Chạy Mailpit ở máy |
| 1 | 11/12 | Duy | **Lõi `server/`**: `package.json` + `package-lock.json`, `app.js`/`index.js` (`app.listen(PORT)`), config (thiếu `JWT_SECRET` thì dừng và in lỗi; **S2**), pool `pg`, `schema.sql`, `npm run seed` (dữ liệu của Linh + `customer2`, `staff3`, mật khẩu bcryptjs), middleware lỗi chung (JSON hỏng → 400, không trả stack), helper validate, middleware auth (`jwt.verify`, `exp` ≤ 24h, chặn `alg:none`) + kiểm tra vai trò, không CORS (**S3**). `.env.example` đủ mọi biến |
| 1b | 11/12 | Cả hai | Sửa contract trước khi code: Duy `01-auth` (JWT thật, thêm `customer2`/`staff3`), README (bảng endpoint, dạng lỗi). Dự `06-payments` (VNPay thay `simulate`), `08-jobs` (413), các file 05–11 cho chạy được trên seed mới |
| 2 | 12/12 | Duy | Test rồi code: `01-auth`, `02-catalog`, `03-conversations`, `04-schedule` → **R1** (service kiểm tra trùng theo người và phòng, dùng chung cho R4, R7), **R2** (tạo booking chỉ sau khi khách đồng ý), **R3** (giá và tiền cọc do server tính). Test **S1** (`' OR '1'='1` ở đăng nhập và mọi tham số search/filter/sort), **S2**, **S3**, **S4** phần hội thoại (`customer2` đọc hội thoại của Linh) |
| 2b | 12–14/12 | Dự | Test rồi code: `05-bookings` (đọc/đổi/hủy/link file), `06-payments` → **R4** + **R8** (VNPay, kiểm tra chữ ký, gửi lại cùng kết quả chỉ áp dụng 1 lần: 200/409 chứ không 500), `07-reminders` → **R9** (`npm run reminders`, SMTP, không gửi lặp, booking đã hủy không có nhắc), `08-jobs` + upload → **S5** (kiểm tra magic bytes, giới hạn 5 MB → 413/400, tên file do server đặt trong `UPLOAD_DIR`), `09-gallery` → **R5**, `10-admin` → **R7** (đổi giờ thì kiểm tra trùng bằng service R1 của Duy) + settings, `11-files`. Test **S4** phần booking/job/preview/admin |
| 3 | 14/12 | Duy | Front-end: 401 → xóa token, về `/dang-nhap` kèm thông báo. Hiện lý do server trả (trùng lúc 09:00, bước bị từ chối) ở G1–G6. Rebuild `client/dist/` |
| 3b | 14/12 | Dự | Front-end: G7/G9 chuyển sang trang sandbox VNPay, trang kết quả đọc kết quả từ server. Upload hiện lỗi 413/400 cạnh field. Lý do từ server ở G7–G11 |
| 4 | 15/12 | Cả hai, chéo | Duy chạy luồng G7–G11 trên server thật, Dự chạy G1–G6. Restart server **không seed** rồi kiểm tra dữ liệu còn. Restart với `JWT_SECRET` khác → token cũ bị 401 |
| 5 | 15/12 | Duy | `BACKEND.md` mục 1 Team, 2 How to run, 3 Demo accounts, 4 Data model, 7 Sign-in, 9 PO decisions · các dòng R1–R3, S1–S3 ở mục 5 |
| 5b | 15/12 | Dự | `BACKEND.md` mục 5 (dòng R4–R9, S4–S5, viết như ví dụ contract: `http` pair, `curl` cho upload, lệnh cho S2), 6 Uploads, 8 Payments and reminders, 10 Not done. `marking.env` |
| 6 | 16/12 | Dự | Chạy y như người chấm trên **bản clone sạch**: `rm -rf node_modules && npm ci --ignore-scripts`, `.env`, `npm test` trên DB rỗng (< 5 phút), `npm run seed && npm start`, gửi mọi ví dụ `docs/api/` và mọi check trong `BACKEND.md`, mở `client/dist/` bằng `npx vite preview` khi tắt mạng. Quét lịch sử git tìm secret (S2) |
| 6b | 16/12 | Duy | `SELF_ASSESSMENT_REPORT.md` (mỗi tiêu chí một dòng + bằng chứng), `npm run build` lần cuối, zip (có `.git`, `client/dist/`; không `node_modules/`, `server/.env`, file upload), nộp trước 20:00 |

**Phụ thuộc:** Dự bắt đầu code 05–11 sau khi lõi (bước 1) được push. Trong lúc chờ, Dự viết contract và test (test đỏ là bình thường). R4 và R7 gọi service kiểm tra trùng của Duy: Duy push service này trước, chậm nhất sáng 13/12.

## 4. Bảng điểm và người lo chính

| # | Tiêu chí | Điểm | Người lo chính |
|---|---|---|---|
| 1 | Contract, chạy trên server | 15 | Duy 01–04 + README, Dự 05–11 |
| 2 | Rules R1–R9 | 15 | Duy R1–R3, Dự R4–R9 |
| 3 | Toàn luồng trên API thật | 10 | Duy G1–G6, Dự G7–G11 |
| 4 | Cấu trúc, DB, seed | 5 | Duy |
| 5 | Đăng nhập, JWT, vai trò | 10 | Duy |
| 6 | S1–S5 | 15 | Duy S1–S3, Dự S5, S4 theo người làm endpoint |
| 7 | Test | 10 | Cả hai, test trước code |
| 8 | `brief.md` + `CLAUDE.md` | 5 | Duy |
| 9 | `AI-LOG.md` | 10 | Cả hai |
| 10 | Lịch sử commit | 5 | Cả hai |

## 5. Trước khi nén zip

- [ ] `npm ci --ignore-scripts` + `npm test` chạy được trên DB rỗng, không cần mạng, dưới 5 phút. Không còn `.skip` / `.only` / `todo`
- [ ] `npm run seed` chạy 2 lần cho ra cùng một trạng thái. `npm start` trả lời trong 30 giây
- [ ] Thiếu `JWT_SECRET` thì server dừng kèm thông báo. Không có secret trong commit nào, ở mọi nhánh
- [ ] Mọi ví dụ trong `docs/api/` chạy được trên seed mới, **từng file một**
- [ ] `client/dist/` được build lại để chạy trên server. Đã chạy G1–G11 bằng VNPay sandbox
- [ ] Có `BACKEND.md` (đủ 10 mục), `CLAUDE.md` cập nhật, `brief.md` PA#4, `AI-LOG.md` có `## PA#4`, `SELF_ASSESSMENT_REPORT.md`
- [ ] Tổng điểm trong `SELF_ASSESSMENT_REPORT.md` trùng với số trong tên file zip
- [ ] `marking.env` nằm bên cạnh zip
- [ ] Nộp từ tài khoản `<MSSV>@student.hcmus.edu.vn`
