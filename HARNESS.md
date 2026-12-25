# HARNESS.md — GradStudio (PA#5)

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

Dự viết.

## 3. How to run them

Dự viết.

## 4. Rules file timeline

Duy viết.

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
- **Luật:** thêm ngày 25/12 ở PA#5 (`8d8e2fe`, `docs/RULES.md` mục Server): "Query trong transaction chạy tuần tự, không `Promise.all` trên một client."

### Phần của Dự

Dự viết: `c9aaca0`, `77a07f0` (PA#3) và lỗi lint `5187939` (PA#5).

## 6. Human gates

GitHub chỉ ghi tài khoản nào đã merge, không ghi người bấm hay assistant bấm. Vì vậy bảng dưới nói rõ chỗ nào assistant là bên chạy lệnh. Ở những chỗ đó, phần của người là yêu cầu hoặc duyệt trước.

| Bước không hoàn tác được bằng một lệnh | Ai chạy | Ghi ở đâu, cái gì chặn |
|---|---|---|
| **`npm run seed`**: xóa và tạo lại mọi bảng (`DROP TABLE` trong `server/src/db/schema.sql`), mất dữ liệu đang có | Phiên làm việc của Dự với assistant ngày 20/12, trên PostgreSQL cục bộ; Dự duyệt prompt trước khi chạy. Dự án chưa có database thật | `AI-LOG.md` PA#4 mục 5, `brief.md` Prompt 6, `checks/pa4-grader-run.md`. Khối lệnh trong `CLAUDE.md` ghi "seed XÓA mọi bảng" (`3ece4a6`). Không có hook hay setting nào chặn |
| **Merge vào `main`** | PR #1–#4: tài khoản của Duy. PR #5–#8: tài khoản của Dự; AI-LOG ghi #6 và #7 được merge trong phiên assistant, #8 merge sau khi Dự duyệt bước đó. **PR #9 (25/12): assistant merge qua GitHub CLI bằng tài khoản của Duy, theo yêu cầu rõ ràng của Duy.** PR #10 (25/12): Duy tự merge. PR của nhánh `pa5-rules-human-gates` (25/12): assistant mở và merge, theo yêu cầu rõ ràng của Duy | Merge commit `708f936`, `04bb832`, `22c80fd` (PR #3, vào nhánh của PR #2), `ab6e4a4`, `9517117`, `0c232e3`, `2a2a223`, `955051b`, `d85a178`, `71026c1`; `AI-LOG.md` PA#4 mục 5; `brief.md` Prompt 7. `main` chưa có branch protection, nên đây là thỏa thuận trong never list của `CLAUDE.md`, chưa phải khóa kỹ thuật |
| **Gửi e-mail nhắc lịch** (`npm run reminders`): thư đã gửi thì không thu lại được | Phiên của Dự với assistant ngày 20/12, chỉ gửi vào Mailpit trên máy. Repo không ghi lần nào gửi tới địa chỉ thật | `checks/pa4-grader-run.md` dòng R9 (người nhận `linh@gradstudio.test`). `.env.example` trỏ SMTP về `localhost:1025`, tài khoản mẫu dùng đuôi `.test` |
| **Thanh toán VNPay ngoài sandbox** | Không ai: chỉ chạy sandbox. Dự tự bấm captcha khi đăng ký tài khoản sandbox; lần trả cọc và trả 70% chạy trong phiên của Dự với assistant, bằng thẻ test | `AI-LOG.md` PA#4 mục 5, `BACKEND.md` §8. Never list của `CLAUDE.md`: "Gọi cổng thanh toán ngoài VNPay sandbox" (`3ece4a6`) |
| **Commit secret**: xóa ở commit sau vẫn còn trong lịch sử | Chưa xảy ra: ngày 25/12 đã quét mọi commit trên mọi nhánh, không có `.env`, `marking.env` hay key VNPay của nhóm | Never list của `CLAUDE.md` (từ `4281bf6`), `.gitignore`, test S2 (`server/test/s2-secrets.test.js`) |
| **Viết lại lịch sử commit** (rebase đổi ngày, chia lại commit) | Không ai: nhóm không làm | `AI-LOG.md` PA#3 mục 14 và PA#4 mục 6, dòng Rejected |
| **Nộp zip lên Classroom** | PA#2–PA#4: repo không ghi ai nộp. PA#5: Duy nộp theo phân công, Dự kiểm tra zip trước | `docs/PHAN-CONG.md` §5. Zip PA#4 do assistant nén sau khi Dự duyệt (`brief.md` Prompt 7, `AI-LOG.md` PA#4 mục 6) |

**Việc nhóm giữ lại, không giao cho assistant**

`TODO(Duy, Dự): chưa có việc nào trong repo đủ bằng chứng.` AI-LOG chưa có mục nào ghi `Tool: none`, và chưa có dòng Rejected nào nói nhóm giữ một việc để tự làm. Chọn một việc thật sự tự làm, viết ở đây **việc gì và vì sao không giao**, rồi thêm mục AI-LOG có ngày, `Tool: none` và commit tương ứng. Không ghi lùi ngày.

## 7. What we would change

Ở dự án sau, gate đầu tiên chúng tôi dựng là CI chạy lint ở mọi push, ngay tuần đầu, trước khi có màn hình nào. Lần này CI và lint chỉ có từ PA#5 (`213bd2e`, `c0ec48b`), và lần chạy đầu tiên đã báo 4 lỗi nằm sẵn trong code: hai chỗ gọi `setState` trong effect ở `AuthContext.jsx` và một import thừa, đều có từ PA#3 (`dd8c840`, `77a07f0`, `f55c5ba`), cùng một import thừa ở server có từ PA#4 (`0ee9585`). Bốn lỗi này đã qua mọi lần đọc diff và chạy tay của hai milestone. Formatter nên có cùng lúc: thêm muộn, commit format (`f1698e9`) đổi 72 file, nên `git blame` của nhiều dòng giờ dừng ở commit đó thay vì commit viết ra dòng code. Chúng tôi chọn lint trước test vì lint chạy được ngay khi chưa có test nào, và nó bắt đúng loại lỗi mà người đọc diff của assistant dễ bỏ qua.
