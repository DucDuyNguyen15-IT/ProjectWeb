# HARNESS.md — GradStudio (PA#5, thêm mục 8 cho PA#6)

## 1. Team

Bảng ghi việc mỗi người đã làm theo tác giả commit và dòng *Người làm* trong `AI-LOG.md`. Chỗ nào khác bảng phân công thì theo commit. Hàng PA#5 theo phân công trong `docs/PHAN-CONG.md` (`085beed`).

| | Nguyễn Đức Duy — 24120294 | Nguyễn Thành Dự — 24120288 |
|---|---|---|
| **PA#2** | File luật đầu tiên (`2741335`), bố cục 3 màn (`c715067`), design token và kiểm tra tương phản (`1e1805a`), kiểm tra chéo 3 màn (`ec62973`) | Mockup, chuyển sang React + Vite (`cb8a976`, `a26528b`), code cả 3 màn (`2e200a3`, `bcf35e2`, `cb9cc51`), W3C (`8712936`), `PROTOTYPE.md` (`fb652e5`) |
| **PA#3** | Chuyển app vào `client/` (`1f3cfc8`), README của contract và contract 01–04 (`07d0024`, `c9bbba1`), lõi mock (`c7a9204`), phần dùng chung của front-end và đăng nhập G2 (`dd8c840`, `d446693`), màn G1, G3–G6 (`200baf6`, `e7b0bd9`, `d40ec65`), contract 11 (`0c70c47`) | Contract 05–10 (`84df69b` … `110fe9b`) và mock của chúng (`8ae93e8`), bố cục và màn G7–G11 (`c714145`, `f55c5ba`, `a3c4871`, `2dffa3a`, `0bd7b67`), chạy tay G1–G11 và sửa lỗi (`c9aaca0`, `77a07f0`), W3C 18 route (`06e4f19`) |
| **PA#4** | Cập nhật contract trước khi viết server (`3e1a6fc`), test R1–R9 và S1–S5 (`72e740a`, `0388e54` … `9fba72e`), toàn bộ server Express (`0ee9585` … `c2a04a1`), front-end cho VNPay và ảnh cần token (`939b9b2`), `BACKEND.md` (`dda9a24`) | Phân công (`4121cd3`), contract 05–11 cho server, gồm VNPay (`ab7e0cb`, `ec66c7e`, `5e45133`), chạy kiểm tra như người chấm trên bản clone sạch với VNPay sandbox (`81baf25`, `2e0e6cf`), kiểm tra lỗi 400 (`09ff5a9`), tự đánh giá (`be5a394`) |
| **PA#5** (phân công) | File luật, human gates, `HARNESS.md` mục 1, 4, 6, incident PA#2 và PA#4, chạy gate lần cuối và nộp | Prettier (`1e62be0`), ESLint (`213bd2e`), CI (`c0ec48b`), `HARNESS.md` mục 2, 3, incident PA#3 |

`HARNESS.md` mục 7, `AI-LOG.md` và `SELF_ASSESSMENT_REPORT.md` của PA#5 là việc chung.

**Khác với phân công:**

- PA#2: bảng phân công giao Màn 1 và Màn 3 cho Duy, nhưng Dự code cả 3 màn (AI-LOG PA#2 mục 9).
- PA#4: bảng phân công giao test và code R4–R9, S5 cho Dự, nhưng các commit đó là của Duy (AI-LOG PA#4 mục 4).

**Tên trong lịch sử git:** `DuckDee` là Duy, `Nguyen Thanh Du` là Dự. Mỗi cặp tên dùng chung một e-mail; hai tên này chỉ xuất hiện ở các commit merge pull request.

## 2. The gates

CI là `.github/workflows/ci.yml` (`c0ec48b`), chạy ở **mọi push, mọi nhánh**. Không có pre-commit hook.

| Gate | Kiểm tra gì | Công cụ | Lệnh | Chạy ở đâu | Commit thêm vào | Lần đỏ |
|---|---|---|---|---|---|---|
| Format | Code trong `client/` và `server/` đúng kiểu của `.prettierrc.json` | Prettier 3 | `npm run format:check` | Máy, CI | `1e62be0` | [Run 51738380783](https://github.com/DucDuyNguyen15-IT/ProjectWeb/actions/runs/51738380783) ở `c0ec48b`: 33 file client, 39 file server. Xanh từ `f1698e9` |
| Lint | Biến, import thừa; lỗi của `@eslint/js`; luật React hooks ở client. Không cho warning | ESLint 10 | `npm run lint` | Máy, CI | `213bd2e` | [Run 51738380783](https://github.com/DucDuyNguyen15-IT/ProjectWeb/actions/runs/51738380783) và [run 51744492100](https://github.com/DucDuyNguyen15-IT/ProjectWeb/actions/runs/51744492100) ở `f1698e9`: 4 lỗi. Xanh từ `5187939`, [run 51744700606](https://github.com/DucDuyNguyen15-IT/ProjectWeb/actions/runs/51744700606) |
| Test | R1–R9, S1–S5, đăng nhập và dạng lỗi, gửi HTTP tới server với PostgreSQL thật | `node:test`, `supertest` | `npm test` (`server/`) | Máy từ PA#4, CI từ PA#5 | `72e740a` | Trên máy: `0388e54` (test R1 viết trước code), 5/5 test R1 đỏ; `c2a04a1`, 1 test S5 đỏ, sửa ở `fa19cd2`. Trên CI chưa đỏ lần nào |
| Build | Bản build của client tạo được: import đúng file, cú pháp đúng | Vite | `npm run build` (`client/`) | Máy từ PA#2, CI từ PA#5 | `c0ec48b` (vào CI) | **Chưa có lần đỏ nào được ghi lại.** Thử ngày 25/12 trên bản sao: đổi một import sang file không tồn tại thì lệnh trả về mã 1 |

**Run đỏ rồi xanh:** `c0ec48b` (đỏ format, lint) → `f1698e9` (chỉ format; còn đỏ lint) → `5187939` (sửa code; xanh). Cấu hình của các gate không đổi giữa ba commit: `git diff c0ec48b 5187939 -- .prettierrc.json .prettierignore client/eslint.config.js server/eslint.config.js .github` không ra dòng nào.

**Giới hạn:**

- Formatter, linter và CI chỉ có từ PA#5 (25/12). Trước đó không có run nào trên Actions; ở PA#4 test chạy tay trên máy.
- Hai lần đỏ của test được chạy lại ngày 25/12 trên bản clone ở đúng commit đó, vì lúc ấy chưa có CI để lưu kết quả.
- Lint có một lựa chọn nới: `ignoreRestSiblings: true`, để `const { a, ...rest } = x` được phép bỏ field `a`. Lựa chọn có từ commit đầu tiên của gate, lý do ghi trong `eslint.config.js`.
- `server/src/middleware/errors.js` có một dòng `eslint-disable-next-line no-unused-vars` không ghi lý do từ PA#4 (`0ee9585`), trước khi có gate lint. Vì vậy các run ở bảng trên không báo dòng này. Đã bỏ ở `5f37c51` bằng cách sửa code, không tắt luật.
- Prettier và ESLint chỉ kiểm tra `client/` và `server/`, không kiểm tra `mock/`, `tools/` và `checks/`. Client chưa có test tự động.
- **29/12/2026 (PA#6):** CI có thêm bước "Tests not weakened", xem mục 8.

## 3. How to run them

Cần Node 22 (`server/package.json` yêu cầu từ 22 trở lên), Docker và bash. Mọi lệnh chạy từ gốc repo.

**Chuẩn bị** (một lần, trên bản clone mới):

```bash
(cd client && npm ci --ignore-scripts)
(cd server && npm ci --ignore-scripts)
docker run -d --name gs-gate-pg -e POSTGRES_PASSWORD=local-only -p 5433:5432 postgres:17
sed 's#^DATABASE_URL=.*#DATABASE_URL=postgres://postgres:local-only@localhost:5433/postgres#' server/.env.example > server/.env
```

Chỉ `DATABASE_URL` phải đổi so với `.env.example`. Các giá trị mẫu còn lại (`JWT_SECRET`, `VNP_*`, `APP_NOW`, `UPLOAD_DIR`, `SMTP_*`) đủ để chạy test: test tự ký kết quả VNPay bằng giá trị mẫu, không cần tài khoản VNPay. Database phải là database riêng cho test, vì **test xóa và tạo lại mọi bảng**. Chờ vài giây cho PostgreSQL khởi động rồi mới chạy test.

**Gate**, mỗi gate một dòng, giống CI (`.github/workflows/ci.yml`) và `CLAUDE.md`:

```bash
(cd client && npm run format:check)
(cd client && npm run lint)
(cd client && npm run build)
(cd server && npm run format:check)
(cd server && npm run lint)
(cd server && npm test)
```

Lệnh nào trả về mã khác 0 là gate đỏ. `npm test` mất từ một đến hai phút và báo 84 test: 83 test thật, cộng `test/helpers.js` được Node đếm như một test.

**29/12/2026 (PA#6):** `npm test` nay báo 183 test: 182 test thật, cộng `test/helpers.js`. CI chạy thêm một lệnh không cần database: `node tools/test-guard.mjs` (mục 8).

Chạy xong thì xóa database: `docker rm -f gs-gate-pg`. Muốn chạy app (seed, VNPay sandbox, Mailpit) thì xem `BACKEND.md` §2.

**Trang Actions:** https://github.com/DucDuyNguyen15-IT/ProjectWeb/actions

## 4. Rules file timeline

File luật là `CLAUDE.md`. Xem lịch sử: `git log --follow -p -- CLAUDE.md`. Cột thứ ba ghi số dòng thêm/xóa và những dòng quan trọng, trích nguyên văn.

| Ngày | Commit | Dòng thêm / sửa / xóa | Vì sao |
|---|---|---|---|
| 04/11/2026 | `2741335` (Duy) | +110. Tạo file: stack HTML + Tailwind CLI, spacing, breakpoint, NEVER, định nghĩa "xong". Trong NEVER: "framework JS (React, Vue…); dependency mới ngoài `@tailwindcss/cli`." | Quyết định khởi đầu, trước khi có code: Prompt 1 PA#2 trong `brief.md` (bản ở `83c4b14`), AI-LOG PA#2 mục 1. Không xuất phát từ lỗi nào. |
| 09/11/2026 | `cb8a976` (Dự) | +55 −45. Bỏ lệnh cấm React, thay bằng "framework JS khác ngoài React (Vue, Svelte, Next…); dependency ngoài danh sách ở mục Stack." Thêm "**`react-router`** với **`HashRouter`**" và danh sách dependency được phép. W3C đổi từ File upload sang Text input: "Không upload `dist/index.html` (chỉ là vỏ rỗng)." | AI-LOG PA#2 mục 5: "assistant dừng lại hỏi trước khi cài vì CLAUDE.md cũ cấm React; mình xác nhận rubric PA#2 cho phép React và yêu cầu sửa CLAUDE.md." Yêu cầu gốc ở Prompt 5 PA#2 (`e874c3f`). Mục 5 cũng ghi lý do chọn `HashRouter`: rubric mở thẳng từng đường dẫn trên static server. |
| 26/11/2026 | `9a06e10` (Duy) | +109 −89. Viết lại cho PA#3. Thêm mục contract và mock: "**Thiếu endpoint hay thiếu field thì dừng lại và báo.** Không tự bịa endpoint, không tự thêm vào mock." Thêm "**Commit trước mỗi lần giao việc cho assistant**, để mỗi thay đổi của nó là một diff riêng." | Quyết định nhóm: `docs/PHAN-CONG.md` ở `67280f2` (cùng buổi, vài phút trước) có cả hai luật này và giao Duy cập nhật `CLAUDE.md` (bước 0b). AI-LOG PA#3 mục 1. Không xuất phát từ lỗi nào được ghi lại. |
| 02/12/2026 | `b79bbfa` (Duy) | +1 −1. "Nguyễn Thành Dự (24120184)" → "Nguyễn Thành Dự (24120288)" | Sửa MSSV sai, đã có từ bản đầu của file và từ Prompt 1 PA#2. Message của commit nêu lỗi; AI-LOG không ghi ai phát hiện và bằng cách nào. Đây là sửa thông tin, không phải đổi luật. |
| 19/12/2026 | `4281bf6` (Duy) | +42 −4. Thêm mục "Server (PA#4)" và "NEVER (server)", trong đó: "**Sửa, xóa, `.skip`/`.only`/`todo` một test để nó pass**, hay sửa contract/seed để test pass. Gặp trường hợp đó: dừng lại và báo." và "Tin field không ký từ cổng thanh toán (`status=success`)." | Quyết định nhóm: `docs/PHAN-CONG.md` ở `4121cd3` (10/12), bước 0, giao thêm never list cho server: "không commit `.env`, không `cors()` không option, không query ghép chuỗi, không sửa test để pass". AI-LOG PA#4 mục 4. Luật có **trước** lỗi test S5 (`fa19cd2`, 16 phút sau), nên không phải do lỗi đó. |
| 19/12/2026 | `5594835` (Duy) | +3 −3. Xóa "Thanh toán đi qua cổng thử của mock: …". Thay bằng "Thanh toán (PA#4) đi qua VNPay sandbox: …", kết thúc bằng "chỉ hiện kết quả server đã kiểm tra chữ ký." Hai dòng khác đổi "thanh toán thử" thành "kết quả thanh toán" và "VNPay". | Luật cũ sai với code sau khi app chuyển sang VNPay: contract ở `ab7e0cb` (AI-LOG PA#4 mục 1), front-end ở `939b9b2` (AI-LOG PA#4 mục 4). Message của commit ghi: "CLAUDE.md payment rule now VNPay sandbox instead of the mock's test gateway". |
| 25/12/2026 | `3ece4a6` (Duy) | +29 −162. Rút từ khoảng 2.470 xuống khoảng 440 từ; chi tiết chuyển sang `docs/RULES.md`. Xóa "Người chấm **không chạy npm**." Thêm vào NEVER: "Gọi cổng thanh toán ngoài VNPay sandbox; tin kết quả thanh toán chưa kiểm tra chữ ký." | Quyết định nhóm: `docs/PHAN-CONG.md` (`085beed`) giao Duy rút gọn vì file quá dài. |
| 25/12/2026 | `8ae0e41` (Duy) | Thêm 6 lệnh gate giống CI. NEVER thêm: "Làm gate xanh bằng cách nới nó: `eslint-disable`, tắt rule, `continue-on-error`. Sửa code, hoặc dừng và báo." | Gate mới của PA#5: `1e62be0`, `213bd2e`, `c0ec48b`; AI-LOG PA#5 mục 1. |
| 25/12/2026 | `d208949` (Duy) | NEVER thêm: "Assistant tự merge hay push vào `main`, chạy `npm run seed` hay `npm run reminders` ngoài DB và SMTP ở máy, khi người chưa yêu cầu rõ việc đó." | Các bước ở mục 6 không hoàn tác được bằng một lệnh. |
| 25/12/2026 | `42c89ab` (Duy) | Quy ước thêm: "Test tấn công phải kiểm tra dữ liệu xấu đã tới server nguyên vẹn." | Incident PA#4 ở mục 5: test S5 không gửi đi tên file tấn công (`fa19cd2`). |
| 25/12/2026 | `a3511a1` (Duy) | Quy ước thêm: "Query trong transaction chạy tuần tự, không `Promise.all` trên một client." Trước đó luật nằm trong `docs/RULES.md` (`8d8e2fe`). | Incident PA#4 ở mục 5: seed gửi nhiều query cùng lúc trên một client (`78dfcb7`). |
| 25/12/2026 | `5f3cf03` (Duy) | Sửa 6 lệnh gate: `cd client && npm run lint` thành `(cd client && npm run lint)`, các lệnh khác tương tự. | Khớp từng chữ với mục 3; có ngoặc thì dán liên tiếp từ gốc repo chạy được. Bản soát PR #11, AI-LOG PA#5 mục 6. |

**Luật truy được về AI-LOG hoặc incident:**

1. Cho phép React, `HashRouter` và danh sách dependency (`cb8a976`) ← AI-LOG PA#2 mục 5.
2. Thanh toán qua VNPay sandbox, chỉ tin kết quả đã kiểm tra chữ ký (`5594835`) ← AI-LOG PA#4 mục 1 và 4.
3. Test tấn công phải kiểm tra dữ liệu xấu đã tới server (`42c89ab`) ← incident S5 ở mục 5, AI-LOG PA#4 mục 4.
4. Query trong transaction chạy tuần tự (`a3511a1`) ← incident seed ở mục 5, AI-LOG PA#4 mục 4.

Từ `3ece4a6`, luật chi tiết nằm trong `docs/RULES.md`.

## 5. Self-review

### PA#2 — Khoảng cách ngoài thang spacing ở Màn 3 (`ec62973`)

- **Assistant làm ra:** bản đồ minh họa ở Màn 3 dùng `top-24` và `top-10` (`src/components/lich-chup/Schedule.jsx` dòng 65 và 69, có từ `cb9cc51`). `CLAUDE.md` chỉ cho các bậc 1, 2, 3, 4, 6, 8, 12, 16.
- **Cái gì phát hiện:** lệnh grep thang spacing trên `src/` khi Duy kiểm tra chéo 3 màn ngày 10/11 (`AI-LOG.md` PA#2 mục 10). Đây là lệnh chạy tay, không phải gate trong CI.
- **Commit sửa:** `ec62973`, đổi thành `bottom-12` và `top-8`. Commit này còn sửa tên gói, font tiếng Việt và ảnh chụp Màn 3.
- **Luật:** không cần luật mới. Thang spacing có trong `CLAUDE.md` từ commit đầu tiên (`2741335`); assistant không theo luật đã có.

### PA#3 — Chọn ngày trong form đề xuất làm trắng cả trang (`448cc11`)

- **Assistant làm ra:** hook `useApi` (`d446693`) giữ `loading` trong state. Khi `path` đổi từ `null` sang có giá trị, lần render đầu có `loading=false` trong khi `data=null`. Form đề xuất của admin gọi hook đúng kiểu này (`ProposalForm.jsx`), nên đọc dữ liệu chưa có và trang trắng.
- **Cái gì phát hiện:** chạy thử luồng G1–G6 bằng Edge headless trên bản build (`AI-LOG.md` PA#3 mục 10). `npm run build` không báo lỗi này.
- **Commit sửa:** `448cc11`, tính `loading` từ việc `data` đang ứng với lần tải nào. Lỗi được sửa trước khi commit form (`d40ec65`), nên lịch sử có hook sai và bản sửa, không có commit nào chứa trang trắng.
- **Luật:** không cần luật mới. Mọi màn đọc dữ liệu qua một hook, sửa ở hook là đủ. Định nghĩa "xong" (từ `9a06e10`) đã yêu cầu đi hết bước trên bản build.

### PA#4 — Test S5 không gửi đi tên file tấn công (`fa19cd2`)

- **Assistant làm ra:** test `S5 a real JPEG named ../../index.js…` (`9fba72e`) đính kèm file bằng `{ filename }`. Thư viện `form-data` cắt phần đường dẫn của `filename`, nên server chỉ nhận `index.js`. Test không gửi đi tấn công mà nó định kiểm tra.
- **Cái gì phát hiện:** `npm test`. Sau khi có route upload (`a939f02`), test vẫn đỏ ở `assert.equal(photo.name, '../../index.js')` vì nhận về `'index.js'`. Subagent xem request thô và thấy `filename="index.js"` (`AI-LOG.md` PA#4 mục 4).
- **Commit sửa:** `fa19cd2`, sửa **file test**, không sửa server: hàm `upload` đổi `filename` thành `filepath` và thêm một dòng chú thích. Không assertion nào đổi, bị xóa hay nới. Chạy lại ngày 25/12 trên PostgreSQL 17: ở `c2a04a1` (commit ngay trước) S5 có 5 pass, 1 fail; ở `fa19cd2` có 6 pass.
- **Luật:** luật cấm sửa test để nó pass đã có trước đó (`4281bf6`), nên thay đổi này nằm ở commit riêng kèm lý do. Chưa có luật nào về việc test tấn công phải gửi đúng dữ liệu. Thêm ngày 25/12 ở PA#5 (`42c89ab`, `CLAUDE.md`): "Test tấn công phải kiểm tra dữ liệu xấu đã tới server nguyên vẹn."

### PA#4 — Seed gửi nhiều query cùng lúc trên một client (`78dfcb7`)

- **Assistant làm ra:** `server/src/db/seed.js` (`0ee9585`) chèn các dòng bằng `Promise.all` trên cùng một client đang mở transaction.
- **Cái gì phát hiện:** cảnh báo của `pg` in ra khi chạy test: `Calling client.query() when the client is already executing a query is deprecated and will be removed in pg@9.0`. Đây là cảnh báo, **không làm test đỏ**; subagent đọc output rồi báo lại (`AI-LOG.md` PA#4 mục 4).
- **Commit sửa:** `78dfcb7`, một dòng, chèn tuần tự. Chạy lại ngày 25/12: ở `0ee9585` có cảnh báo, ở `78dfcb7` không còn.
- **Luật:** thêm ngày 25/12 ở PA#5 (`8d8e2fe` trong `docs/RULES.md`, chuyển sang `CLAUDE.md` ở `a3511a1`): "Query trong transaction chạy tuần tự, không `Promise.all` trên một client."

### PA#3 — Form báo lỗi "Nhập …" ngay sau khi gửi thành công (`c9aaca0`)

- **Assistant làm ra:** hook `useFormErrors` (`d446693`) nhớ là form đã gửi (`tried`) nhưng không xóa cờ này khi gửi thành công. Ở G3, tin nhắn gửi xong, ô nhập được xóa trắng, và form kiểm tra ngay ô trống đó rồi hiện "Nhập nội dung tin nhắn."
- **Cái gì phát hiện:** chạy tay luồng G1–G11 trên Chrome ngày 02/12 (`AI-LOG.md` PA#3 mục 13). Lỗi cùng nguyên nhân đã gặp trước đó ở form tạo admin của G11 và chỉ được xử lý riêng cho màn đó bằng cách đổi `key` (`AI-LOG.md` PA#3 mục 12).
- **Commit sửa:** `c9aaca0`, thêm `setTried(false)` sau khi gửi thành công, trong hook, nên áp dụng cho mọi form dùng hook.
- **Luật:** không thêm luật. Mọi form kiểm tra lỗi qua một hook, nên sửa ở hook là đủ.

### PA#3 — Đăng xuất xong, mở route bảo vệ bị đưa về trang chủ (`77a07f0`)

- **Assistant làm ra:** `448cc11` thêm cờ `signedOut` để người vừa đăng xuất được đưa về `/`. Cờ chỉ tắt ở lần đăng nhập sau. Vì vậy sau khi đăng xuất, mở thẳng `/#/admin/hoi-thoai/c-linh` cũng bị đưa về `/`, thay vì sang `/dang-nhap` và nhớ trang đang mở. Đây là lỗi do chính một bản sửa lỗi tạo ra.
- **Cái gì phát hiện:** chạy tay trên Chrome ngày 02/12 (`AI-LOG.md` PA#3 mục 13).
- **Commit sửa:** `77a07f0`, tắt cờ khi người dùng đã về `/`.
- **Luật:** không thêm luật. Luật route bảo vệ (chuyển sang `/dang-nhap` và nhớ trang) đã có trong `CLAUDE.md` từ `9a06e10`; bản sửa trước làm sai luật đó.

### PA#5 — Gate lint bắt 4 lỗi nằm sẵn trong code (`5187939`)

- **Assistant làm ra:** hai chỗ gọi `setState` ngay trong effect ở `AuthContext.jsx` (`dd8c840`, và chính bản sửa `77a07f0` ở trên), làm React render thêm một lượt; import thừa `FormError` ở `NhanVienViec.jsx` (`f55c5ba`) và `pool` ở `seed.js` (`0ee9585`).
- **Cái gì phát hiện:** gate lint trên CI, [run 51738380783](https://github.com/DucDuyNguyen15-IT/ProjectWeb/actions/runs/51738380783), luật `react-hooks/set-state-in-effect` và `no-unused-vars`. Người dùng chưa thấy lỗi nào từ bốn chỗ này.
- **Commit sửa:** `5187939`. `'checking'` chuyển vào `retry()`, cờ `signedOut` tắt ngay lúc render, bỏ hai import. Không tắt luật nào. Vì đụng tới đăng nhập, các luồng đăng xuất, đổi vai trò, reload và Thử lại được chạy lại trên Chrome (`AI-LOG.md` PA#5 mục 2).
- **Luật:** `8ae0e41` thêm vào `CLAUDE.md` các lệnh gate phải chạy trước khi push, và luật cấm làm gate xanh bằng cách nới nó.

## 6. Human gates

GitHub chỉ ghi tài khoản nào đã merge, không ghi người bấm hay assistant bấm. Vì vậy bảng dưới nói rõ chỗ nào assistant là bên chạy lệnh. Ở những chỗ đó, phần của người là yêu cầu hoặc duyệt trước.

| Bước không hoàn tác được bằng một lệnh | Ai chạy | Ghi ở đâu, cái gì chặn |
|---|---|---|
| **`npm run seed`**: xóa và tạo lại mọi bảng (`DROP TABLE` trong `server/src/db/schema.sql`), mất dữ liệu đang có | Phiên làm việc của Dự với assistant ngày 20/12, trên PostgreSQL cục bộ; Dự duyệt prompt trước khi chạy. Dự án chưa có database thật | `AI-LOG.md` PA#4 mục 5, `brief.md` Prompt 6, `checks/pa4-grader-run.md`. Khối lệnh trong `CLAUDE.md` ghi "seed XÓA mọi bảng" (`3ece4a6`). Không có hook hay setting nào chặn |
| **Merge vào `main`** | PR #1–#4: tài khoản của Duy (PR #3 merge vào nhánh của PR #2, merge commit không nằm trên `main`). PR #5–#8: tài khoản của Dự; AI-LOG ghi #6 và #7 được merge trong phiên assistant, #8 merge sau khi Dự duyệt bước đó. **PR #9 (25/12): assistant merge qua GitHub CLI bằng tài khoản của Duy, theo yêu cầu rõ ràng của Duy.** PR #10 (25/12): Duy tự merge. PR #11 (25/12): assistant mở PR, Duy tự merge. Sau PR #11, Duy quyết định chỉ người merge và gắn tag | Merge commit `708f936`, `04bb832`, `ab6e4a4`, `9517117`, `0c232e3`, `2a2a223`, `955051b`, `d85a178`, `71026c1`, `72b5cbb`; `AI-LOG.md` PA#4 mục 5; `brief.md` Prompt 7. Từ 14:36 ngày 25/12, ruleset `protect-main` trên GitHub chặn push thẳng, force-push và xóa `main`; merge cần check `client`, `server` xanh và 1 approval, admin cũng không được bỏ qua. Trước đó không có khóa kỹ thuật nào. Never list của `CLAUDE.md` (`d208949`) |
| **Gửi e-mail nhắc lịch** (`npm run reminders`): thư đã gửi thì không thu lại được | Phiên của Dự với assistant ngày 20/12, chỉ gửi vào Mailpit trên máy. Repo không ghi lần nào gửi tới địa chỉ thật | `checks/pa4-grader-run.md` dòng R9 (người nhận `linh@gradstudio.test`). `.env.example` trỏ SMTP về `localhost:1025`, tài khoản mẫu dùng đuôi `.test` |
| **Thanh toán VNPay ngoài sandbox** | Không ai: chỉ chạy sandbox. Dự tự bấm captcha khi đăng ký tài khoản sandbox; lần trả cọc và trả 70% chạy trong phiên của Dự với assistant, bằng thẻ test | `AI-LOG.md` PA#4 mục 5, `BACKEND.md` §8. Never list của `CLAUDE.md`: "Gọi cổng thanh toán ngoài VNPay sandbox" (`3ece4a6`) |
| **Commit secret**: xóa ở commit sau vẫn còn trong lịch sử | Chưa xảy ra: ngày 25/12 đã quét mọi commit trên mọi nhánh, không có `.env`, `marking.env` hay key VNPay của nhóm | Never list của `CLAUDE.md` (từ `4281bf6`), `.gitignore`, test S2 (`server/test/s2-secrets.test.js`) |
| **Viết lại lịch sử commit** (rebase đổi ngày, chia lại commit) | Không ai: nhóm không làm | `AI-LOG.md` PA#3 mục 14 và PA#4 mục 6, dòng Rejected |
| **Nộp zip lên Classroom** | PA#2–PA#4: repo không ghi ai nộp. PA#5: Duy nộp theo phân công, Dự kiểm tra zip trước | `docs/PHAN-CONG.md` §5. Zip PA#4 do assistant nén sau khi Dự duyệt (`brief.md` Prompt 7, `AI-LOG.md` PA#4 mục 6) |

**29/12/2026 (PA#6), bổ sung cho bảng trên:**

- **Merge:** theo GitHub, PR #12, #16, #17, #18, #20 merge bằng tài khoản của Duy, PR #13–#15 bằng tài khoản của Dự. PR #19 vào `main` cùng merge commit với #20 (`b3594f2`). GitHub không ghi người hay assistant bấm.
- **VNPay sandbox:** ngày 28/12 assistant thao tác trên trang sandbox bằng thẻ test, Dự cho phép trước (`checks/pa6-vnpay-sandbox.md`). Repo không ghi lần nào ngoài sandbox.
- **Tạo tài nguyên AWS** (`terraform apply`) là bước mới: `infra/README.md` ghi phải đọc plan trước. Repo không ghi ai đã chạy và chạy lúc nào.

**Việc nhóm giữ lại, không giao cho assistant**

Cài ruleset `protect-main`: Duy tự làm trên GitHub ngày 25/12, assistant chỉ đọc lại qua API. Lý do: ruleset là khóa kỹ thuật từ bên ngoài để chặn chính assistant (push thẳng, force-push, merge khi CI đỏ). Nếu để assistant tự cài qua CLI hay API thì nó cũng có quyền sửa hoặc tắt cái khóa đang kiểm soát nó. Ghi ở `AI-LOG.md` PA#5 mục 5 (`Tool: none`).

Giới hạn: GitHub CLI trên máy Duy vẫn đăng nhập bằng tài khoản admin của repo, nên về kỹ thuật assistant chạy trên máy đó vẫn sửa được ruleset. Ruleset chặn push và merge sai quy trình; việc không sửa ruleset là thỏa thuận.

## 7. What we would change

Ở dự án sau, gate đầu tiên chúng tôi dựng là CI chạy lint ở mọi push, ngay tuần đầu, trước khi có màn hình nào. Lần này CI và lint chỉ có từ PA#5 (`213bd2e`, `c0ec48b`), và lần chạy đầu tiên đã báo 4 lỗi nằm sẵn trong code: hai chỗ gọi `setState` trong effect ở `AuthContext.jsx` và một import thừa, đều có từ PA#3 (`dd8c840`, `77a07f0`, `f55c5ba`), cùng một import thừa ở server có từ PA#4 (`0ee9585`). Bốn lỗi này đã qua mọi lần đọc diff và chạy tay của hai milestone. Formatter nên có cùng lúc: thêm muộn, commit format (`f1698e9`) đổi 72 file, nên `git blame` của nhiều dòng giờ dừng ở commit đó thay vì commit viết ra dòng code. Chúng tôi chọn lint trước test vì lint chạy được ngay khi chưa có test nào, và nó bắt đúng loại lỗi mà người đọc diff của assistant dễ bỏ qua.

## 8. PA#6

Viết ngày 29/12/2026. Mục 1–7 là hồ sơ PA#5, giữ nguyên; chỗ nào nay đã khác thì có thêm dòng ghi ngày 29/12.

**Việc chính của mỗi người**, theo tác giả commit (giao diện thì cả hai cùng làm):

| Nguyễn Đức Duy — 24120294 | Nguyễn Thành Dự — 24120288 |
|---|---|
| Giữ khoản cọc khi giờ đã mất (`fab9da7` … `a340149`), chat trực tiếp (`49b70bd` … `0c4f84e`), đăng ký và trang đăng nhập (`3a7e84f` … `7ed0311`), rà soát bảo mật (`c26f321` … `1660251`) | Ảnh trên S3, e-mail sau cọc, mã xác minh (`70cab46` … `c910a39`), giờ trống và xác nhận một bước (`982b4dd` … `3cc261e`), lịch tuần, sửa gói, tài khoản (`ca80e4b` … `be24f11`), phiên bằng cookie và refresh token (`36eb2d1` … `9346877`), mỗi lúc một người trả (`fb155ab` … `7338e1a`) |

### Gate mới: test không bị làm yếu

Luật "không sửa, xóa, `.skip`, `.only` một test để test pass" có từ PA#4 (`4281bf6`) nhưng chưa có gì kiểm tra. Từ `831e75e`, `tools/test-guard.mjs` chạy trong job `server` của CI, vì ruleset `protect-main` đã bắt buộc job này. Gate đỏ khi:

- một commit chưa có trên `origin/main` xóa file, sửa hoặc xóa dòng có sẵn trong `server/test`, mà message không có dòng `Test-change: <lý do>`. Thêm dòng, thêm file mới và đổi tên nguyên vẹn thì được;
- bất kỳ test nào dùng `skip`, `only` hoặc `todo`. Có dòng `Test-change` cũng vẫn đỏ.

**Lần đỏ:** chưa có trên CI. Ngày 29/12, trên bản clone tạm: 6 ca hợp lệ đều xanh, 12 ca vi phạm đều đỏ. Ví dụ:

```text
test-guard: 1 problem(s)
  - 9281fb0 "loosen an assert" removes or changes 1 existing line(s) in server/test/r3-money.test.js
```

(`9281fb0` là commit trong bản clone tạm, không có trong repo.)

**Gate không bắt được:**

- Assistant tự ghi dòng `Test-change`. Gate chỉ buộc lý do hiện ra trong lịch sử; người duyệt PR phải đọc và quyết định.
- Test mới viết yếu, hoặc dòng **thêm vào** làm test cũ yếu đi (ví dụ một `return` ở đầu test).
- Sửa chính gate, `ci.yml` hoặc lệnh `test` trong `server/package.json`; sửa seed hay contract cho khớp với code sai.

### Incident

**Bản sửa bảo mật (`c26f321` … `1660251`)**

- **Assistant làm ra:** giới hạn nhập sai mật khẩu (`3247280`) đếm theo e-mail và địa chỉ người gọi, nhưng sau proxy của Vite server thấy mọi người cùng một địa chỉ, nên ai cũng khóa được đăng nhập của người khác. Việc gửi mã qua e-mail (`c910a39`) không có giới hạn cho mỗi địa chỉ mạng. Đặt lại mật khẩu trả lời khác nhau khi e-mail có và không có tài khoản.
- **Cái gì phát hiện:** lần rà soát bảo mật Duy yêu cầu ngày 28/12 (`AI-LOG.md` PA#6 mục 3). Test và CI lúc đó đều xanh.
- **Commit sửa:** test đỏ ở `13f798e`, code ở `4b18b85` và `8c3f99b`; Vite 8.4.6 ở `1660251`. Chạy lại `limits.test.js` ngày 29/12: 4/4 đỏ ở `13f798e`, 4/4 xanh ở `8c3f99b`.
- **Luật:** không thêm.

**Mở lại giao dịch làm hỏng lần trả đang dở (`7338e1a`)**

- **Assistant làm ra:** `e35d242` tự mở lại trang VNPay của giao dịch đang chờ khi khách bấm Đặt cọc lần nữa.
- **Cái gì phát hiện:** trả thử trên VNPay sandbox ngày 28/12 (`checks/pa6-vnpay-sandbox.md`, ca thứ hai và thứ ba). VNPay đóng trang đang trả ở tab kia; nếu tab kia đã nhập thẻ thì không tab nào trả được. Test không bắt được vì test tự ký kết quả, không gọi VNPay.
- **Commit sửa:** `7338e1a`, web hỏi khách trước khi mở lại.
- **Luật:** không thêm.

**Mất kết nối database làm server tắt (`9c97324`)**

- **Assistant làm ra:** `server/src/db/pool.js` (`0ee9585`, PA#4) không nghe sự kiện `error` của connection, nên một kết nối bị cắt làm dừng cả tiến trình Node. Ký tự NUL trong dữ liệu gửi lên trả về 500 thay vì 400.
- **Cái gì phát hiện:** repo chỉ ghi đây là một trong bốn việc assistant đề nghị (`brief.md` PA#6 Prompt 16), không ghi phát hiện bằng cách nào.
- **Commit sửa:** test đỏ ở `68ad490`, code ở `9c97324`. Chạy lại `robust.test.js` ngày 29/12: 3/3 đỏ, rồi 3/3 xanh.
- **Luật:** không thêm.

**Test bị sửa chung commit với code (`3247280`, `663cd58`)**

- **Assistant làm ra:** hai commit server này sửa luôn dòng có sẵn trong `account.test.js` và `refresh-token.test.js`. Đọc lại diff: một chỗ đổi id tài khoản thử vì trùng `u-khoa` của seed, một chỗ viết lại cách gọi request; không assertion nào bị xóa hay nới. Message của `663cd58` không nói tới việc sửa test.
- **Cái gì phát hiện:** chạy `tools/test-guard.mjs` ngược lại trên lịch sử PA#6 (từ `7fe6a3e`) ngày 29/12. Gate báo 5 commit; ba commit còn lại nói lý do trong message (`a10d9ca`, `feaf4cb`, `0ad535c`).
- **Commit sửa:** không sửa lại lịch sử. Từ `831e75e`, commit như vậy làm CI đỏ.
- **Luật:** đề nghị thêm dòng `Test-change` vào `CLAUDE.md`, chờ nhóm đồng ý.
