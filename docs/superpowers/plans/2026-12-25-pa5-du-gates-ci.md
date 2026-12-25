# PA#5 phần của Dự: gates, CI và HARNESS.md — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Formatter, linter, test và build chạy bằng một lệnh mỗi gate, ở máy và trên CI, có run đỏ thật rồi xanh; `HARNESS.md` ghi đúng những gì lịch sử git cho thấy.

**Architecture:** `client/` và `server/` là hai package riêng, nên mỗi thư mục có script và `eslint.config.js` riêng; Prettier dùng chung `.prettierrc.json` ở gốc. CI có hai job, gọi đúng các script đó.

**Tech Stack:** Prettier 3.10, ESLint 10 (`@eslint/js`, `globals`, `eslint-plugin-react-hooks` 7 cho client), GitHub Actions, Node 22, PostgreSQL 17.

**Spec:** `/home/thanhdu/PA#5 rubric - PA5-rubric-harness-and-ai-dossier.pdf` · phân công: `docs/PHAN-CONG.md`

## Global Constraints

- Hạn nộp 22:00 thứ Tư 30/12/2026; nhóm nộp trước 20:00.
- Mỗi gate, mỗi thay đổi `AI-LOG.md` là một commit riêng, message nói rõ đổi gì và vì sao, không có dòng ghi công AI.
- Không `.skip`, không nới assertion, không `eslint-disable`, không tắt rule, không `continue-on-error`.
- Mọi package cài được bằng `npm ci --ignore-scripts`.
- CI không dùng secret thật: chỉ giá trị giả dành cho test.
- Không sửa `docs/api/`, `mock/`, `CLAUDE.md` và các mục cũ trong `AI-LOG.md`.

## Đã đo trên bản nháp (25/12, code của `main`)

- `eslint-plugin-react` không cài được cùng ESLint 10 (xung đột peer dependency), nên không dùng.
- ESLint báo 6 lỗi. Với `ignoreRestSiblings: true` (mẫu "bỏ một field ra khỏi object" có chủ ý) còn 4: `AuthContext.jsx:26`, `AuthContext.jsx:43`, `NhanVienViec.jsx:9`, `seed.js:7`.
- Prettier báo khoảng 85 file. Client không dùng dấu chấm phẩy, server có dùng.
- Server test đạt 84/84 cả trước và sau khi format, lần đo mất khoảng 83 giây. Build client đạt.

## Review Focus

- Đăng xuất rồi đăng nhập vai trò khác: không bị đưa về trang của người trước (sửa `AuthContext.jsx` có thể làm hỏng lại `448cc11`, `77a07f0`).
- Tải `/me` lỗi rồi bấm **Thử lại**: phải hiện lại trạng thái đang tải.
- Clone trên Windows: Prettier không được báo đỏ chỉ vì CRLF.
- Một bước CI đỏ không được che các bước sau: format đỏ thì lint và test vẫn phải chạy.
- Bản clone sạch chưa có `server/.env`: hướng dẫn phải đủ biến để test chạy.

## Lịch

| Task | Ngày | Phụ thuộc |
|---|---|---|
| 1. Gate và CI, run đỏ | 26/12 | Duy đồng ý ESLint/Prettier, PR #9 đã merge |
| 2. Sửa cho xanh | 26/12 | Task 1; Duy tạm không sửa code |
| 3. `HARNESS.md` mục 2, 3, 5 | 28/12 | Task 2 |
| 4. Kiểm tra chéo và zip | 29–30/12 | Phần của Duy |

**Cách dùng mỗi prompt:** đọc và sửa nếu cần → chép nguyên văn vào `brief.md` (thêm mục `# PA#5` ở cuối) và mở mục AI-LOG có phần Request → commit → gửi prompt → đọc `git diff` → duyệt nội dung AI-LOG.

---

### Task 1: Gate và CI, run đỏ thật

**Files:** Create `.prettierrc.json`, `.prettierignore`, `client/eslint.config.js`, `server/eslint.config.js`, `.github/workflows/ci.yml`. Modify `client/package.json`, `server/package.json`, hai `package-lock.json`, `.gitattributes`.

**Produces:** script `format:check`, `format`, `lint` ở cả hai thư mục; `test` (server) và `build` (client) giữ nguyên.

- [ ] Gửi Prompt 1
- [ ] Kiểm tra: 3 commit riêng; run trên GitHub đỏ ở format và lint, xanh ở test và build
- [ ] Lưu link run đỏ

```text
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

### Task 2: Sửa cho xanh

**Files:** mọi file do Prettier format; `client/src/auth/AuthContext.jsx`, `client/src/pages/NhanVienViec.jsx`, `server/src/db/seed.js`.

**Consumes:** script `format`, `format:check`, `lint` từ Task 1.

- [ ] Báo Duy tạm không sửa code
- [ ] Gửi Prompt 2
- [ ] Tự đọc diff của commit lint và `git diff -- server/test` (chỉ có thay đổi trình bày)
- [ ] Kiểm tra run xanh, lưu link; merge PR, báo Duy làm tiếp

```text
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

### Task 3: `HARNESS.md` mục 2, 3 và incident PA#3

**Files:** Create hoặc Modify `HARNESS.md`.

**Consumes:** hash commit và link run từ Task 1, 2.

- [ ] Gửi Prompt 3
- [ ] Mở từng commit được nhắc bằng `git show`
- [ ] Tự làm theo mục 3 trên một bản clone mới

```text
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

### Task 4: Kiểm tra chéo và zip

**Files:** Create `checks/ci-runs.png` (Dự tự chụp trang Actions, thấy cả run đỏ và run xanh). Duy tạo `checks/gates-final.txt`, tag `final` và zip.

- [ ] 29/12: tự chụp `checks/ci-runs.png`, commit riêng
- [ ] 29/12: cả hai tự viết `HARNESS.md` mục 7, ghi AI-LOG với `Tool: none` nếu không dùng AI
- [ ] 30/12: gửi Prompt 4 sau khi Duy đưa zip
- [ ] Báo Duy sửa những chỗ sai trước 20:00

```text
Bối cảnh: PA#5, plan docs/superpowers/plans/2026-12-25-pa5-du-gates-ci.md, Task 4. Đóng vai người chấm
theo rubric "/home/thanhdu/PA#5 rubric - PA5-rubric-harness-and-ai-dossier.pdf". Zip của nhóm:
<ĐƯỜNG DẪN ZIP>. CHỈ kiểm tra và báo, không sửa gì trong repo.

1. Giải nén vào một thư mục tạm mới. Có .git và tag final; không có node_modules, server/.env,
   marking.env. Tên file đúng dạng 24120288-24120294_<tổng>.zip, tổng trùng SELF_ASSESSMENT_REPORT.md.
2. Checkout final, làm đúng HARNESS.md mục 3, chạy mọi gate (các gate độc lập thì chạy song song). So kết
   quả với checks/gates-final.txt.
3. Mọi commit trong HARNESS.md tồn tại và đúng nội dung được mô tả. Timeline mục 4 khớp
   git log --follow -p -- CLAUDE.md, không thiếu lần sửa nào.
4. AI-LOG: so với bản cuối PA#4 ở commit a412c47, các mục cũ không bị sửa. Chọn 3 mục bất kỳ, tìm commit
   tương ứng.
5. Tìm secret trong toàn bộ lịch sử, mọi nhánh. So cả giá trị trong server/.env và server/marking.env ở
   máy nhưng KHÔNG in giá trị ra, chỉ in số commit khớp.
6. Từ 25/12, các file gate và server/test có bị nới không: .skip, .only, eslint-disable, rule bị tắt,
   continue-on-error.

Báo: từng mục đạt hay không kèm bằng chứng, danh sách phải sửa trước khi nộp xếp theo số điểm có thể
mất, và mức điểm bạn thấy hợp lý cho từng tiêu chí. Tiêu chí 2 chấm đúng theo việc CI chỉ có từ PA#5.
```
