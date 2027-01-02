# AI-LOG.md — nhật ký làm việc với assistant

Mỗi mục là một trang hoặc một nhiệm vụ đã giao cho assistant. Prompt nguyên văn nằm trong `brief.md`.

## 1. Rules file và cài đặt dự án — 04/11/2026
- Người làm: Nguyễn Đức Duy
- Tool: Claude Code (Claude Opus 5.5)
- Request: Prompt 1 trong brief.md: git init, viết CLAUDE.md theo stack Tailwind v4 và
  danh sách NEVER, chép ảnh PA#1 vào docs/pa1/, cài Tailwind CLI và build css/tailwind.css.
- Kết quả: commit 2741335 (CLAUDE.md), 0f5bda6 (docs/pa1), 71bfc6b (Tailwind).
- Changed: assistant tự đặt git user.name của repo thành "Nguyễn Đức Duy" thay vì tên
  GitHub "DucDuyNguyen15-IT" để lịch sử commit đúng tên thật; mình giữ thay đổi này.
  Bỏ PA2-rubric-responsive-prototype.pdf ra khỏi repo; chuyển file phân công vào docs/.
- Rejected: không có.
- Đã kiểm tra: đọc lại CLAUDE.md trước khi commit; git log cho thấy commit đầu chỉ có
  CLAUDE.md; npm run build tạo được css/tailwind.css.

## 2. Lên ý tưởng bố cục 3 màn — 04/11/2026
- Người làm: Nguyễn Đức Duy
- Tool: Claude Code (Claude Opus 5.5), skill superpowers:brainstorming
- Request: Prompt 2 trong brief.md: hỏi từng câu kèm sơ đồ ASCII để chốt bố cục mỗi màn
  ở 360/768/1280, phần không làm được khi tắt JS, link luồng chính, mục dài, Not wired yet.
- Kết quả: docs/design/LAYOUT.md (commit c715067). 11 câu hỏi, mình chọn phương án đề xuất
  ở 10 câu; ở câu "các mục dưới hero Màn 1" mình chọn làm đầy đủ như Figma (gói chụp,
  ảnh mẫu, quy trình, đánh giá) thay vì phương án gọn assistant đề xuất.
- Changed: mình yêu cầu đổi tên "Linh" trên trang khách thành lời chung ("Tài khoản của
  tôi", "Bạn"); assistant cảnh báo đổi cả trang Admin sẽ mất tính thực tế của dữ liệu,
  nên chỉ đổi Màn 1 và Màn 3, Màn 2 giữ "Nguyễn Thùy Linh".
- Rejected: menu gập <details> cho header ở 360px (link bị ẩn khi tắt JS, script chấm có
  thể coi là thiếu nội dung); thanh demo nổi như PA#1 (che nội dung ở 360px); nút
  thanh toán disabled (thứ quan trọng nhất bị mờ, dễ trượt tương phản).
- Đã kiểm tra: đối chiếu từng màn với docs/pa1/ và LINK.md; mỗi khác biệt có lý do trong
  bảng Changed since PA#1; bảng rủi ro rubric ở cuối LAYOUT.md.

## 3. Design System: token màu, chữ, spacing — 04/11/2026
- Người làm: Nguyễn Đức Duy
- Tool: Claude Code (Claude Opus 5.5), skill ui-ux-pro-max, MCP claude-artifacts (Design System)
- Request: Prompt 3 trong brief.md: lấy màu từ ảnh PA#1, kiểm tra tương phản từng cặp
  chữ/nền, sửa cặp không đạt, chốt thang chữ/bo góc/nút, tạo artifact Design System,
  viết @theme và docs/design/TOKENS.md.
- Kết quả: commit 1e1805a; 27 cặp chữ/nền đều ≥ 4.5:1; artifact
  https://claude.ai/artifact/PJtrtw715d1WC7UWRGEkCL.
- Changed: 7 sắc chữ phụ của PA#1 không đạt (2.27–3.95:1) → gộp thành token muted;
  brand #8e6126 → #8a5e25 (4.39:1 trên nhãn Chờ cọc); chữ vàng trên nền sáng (2.30:1)
  → dùng brand; eyebrow hero → gold-light với lớp phủ cố định 80%.
- Sai và đã sửa: assistant chọn muted #70685e lần đầu; chạy lại script tương phản trên
  cả nền phụ thì chỉ đạt 4.46:1 trên brand-soft và 4.44:1 trên danger-soft → đổi
  #6f675d. Viền ô nhập #9a8d7c chỉ 2.92:1 trên sand-soft (cần 3:1) → #928472.
- Rejected: bảng màu "Photography Studio" của ui-ux-pro-max (đen/trắng thuần) vì khác
  hẳn PA#1; chỉ dùng quy tắc kiểm tra của skill.
- Đã kiểm tra: script tính tỉ lệ WCAG cho từng cặp (bảng trong TOKENS.md); npm run build
  chạy được; sẽ kiểm tra lại bằng DevTools colour picker khi có trang.

## 4. Mockup 3 màn × 3 độ rộng trên Claude Design — 09/11/2026
- Người làm: Nguyễn Thành Dự
- Tool: Claude Code (Claude Opus 5.5), MCP claude-artifacts (loại "Design")
- Request: Prompt 4 trong brief.md: vẽ 3 màn theo docs/design/LAYOUT.md ở 360/768/1280.
- Kết quả: canvas "GradStudio PA#2 — 3 màn × 3 độ rộng"
  (https://claude.ai/artifact/5kE3fGVb7B4NtfYn4AG1GK), 9 artboard, dùng design system
  GradStudio của Duy; nút Gửi → Màn 2, Tạo booking → Màn 3 bấm thử được.
- Changed: header Admin ở 768px tách 2 hàng (LAYOUT.md ghi 1 hàng; logo + 5 mục menu +
  tài khoản cần khoảng 760px, chỉ có 704px); danh sách khách thành 6 người ("Tất cả 6")
  vì thêm "Tôn Nữ Hoàng Phương Thảo Nguyên"; bảng lịch tài nguyên ở 1280 vẫn cuộn ngang
  trong khung riêng vì cột phải hẹp.
- Rejected: không có.
- Chưa xong / cần kiểm tra: ảnh là khối màu có nhãn (repo chưa có ảnh); giá gói Kỷ yếu
  và Chân dung CV để [GIÁ GÓI]; chữ phần Quy trình và Đánh giá do assistant viết, cần đối
  chiếu Figma PA#1. Assistant không tự mở canvas để kiểm tra; chiều cao artboard là ước lượng.

## 5. Chuyển stack sang React + Vite + Tailwind v4 — 09/11/2026
- Người làm: Nguyễn Thành Dự
- Tool: Claude Code (Claude Opus 5.5)
- Request: Prompt 5 trong brief.md: dựng React + Vite + Tailwind trong src/, sửa CLAUDE.md.
- Kết quả: commit "rules: allow React + Vite in CLAUDE.md" và "build: switch to React +
  Vite + Tailwind v4". HashRouter với 3 đường dẫn /#/, /#/hoi-thoai, /#/lich-chup (khung
  tạm); src/input.css đổi tên thành src/index.css, giữ nguyên token; gỡ @tailwindcss/cli
  và css/tailwind.css; dist/ vào .gitignore.
- Changed: assistant dừng lại hỏi trước khi cài vì CLAUDE.md cũ cấm React; mình xác nhận
  rubric PA#2 cho phép React và yêu cầu sửa CLAUDE.md. Chọn HashRouter thay vì
  BrowserRouter vì rubric mở thẳng từng đường dẫn trên static server.
- Rejected: `npm create vite` (mình hỏi vì sao không dùng). Lý do: repo đã có file nên
  lệnh sẽ hỏi ghi đè hoặc tạo thư mục con; template thêm ESLint + plugin (dependency ngoài
  danh sách), App.css, logo mẫu; không có sẵn Tailwind và router, vẫn phải cài tay.
- Đã kiểm tra: npm run build ra dist/ (CSS có class bg-brand đúng token); npx vite preview
  trả 200, dist/index.html nạp ./assets/… (đường dẫn tương đối). Chưa mở bằng trình duyệt.

## 6. Component React cho 3 màn từ mockup canvas — 09/11/2026
- Người làm: Nguyễn Thành Dự
- Tool: Claude Code (Claude Opus 5.5)
- Request: Prompt 6 trong brief.md: dựng lại 3 màn bằng component React theo canvas
  "GradStudio PA#2 — 3 màn × 3 độ rộng".
- Kết quả: commit 1230ab1 (component dùng chung), 2e200a3 (Màn 1), bcf35e2 (Màn 2),
  cb9cc51 (Màn 3). Dữ liệu mẫu theo câu chuyện của Linh trong src/data/.
- Assistant sai, script đo phát hiện: assistant viết script Playwright đo 3 màn × 3 độ rộng
  (scrollWidth > clientWidth, phần tử lòi qua mép phải, nút < 44px, số h1, landmark, lỗi console)
  và tìm ra lỗi trong chính code nó vừa viết:
  - Header Admin ở 360px rộng hơn trang khoảng 30px (logo + nhãn Studio + chuông + "Thảo · Quản lý
    studio"). Sửa: tên Thảo `sr-only md:not-sr-only`, hàng trên `flex-wrap` (layout.jsx).
  - Màn 2 ở 768/1280: bảng tài nguyên (`min-w-3xl`) và ô select đẩy cột lưới rộng ra quá màn.
    Sửa: `min-w-0` cho mọi con của lưới và hai cột bọc; chỉ wrapper của bảng `overflow-x-auto`.
  - Ở 1280, thẻ gợi ý giờ, thẻ khách và các dòng `<dl>` Màn 3 bị ép chữ thành cột hẹp.
    Sửa: gợi ý giờ và bản đồ xếp dọc, dòng `<dl>` đổi từ grid-cols-3 sang flex.
  - Component Icon bỏ qua prop className (mũi tên không xoay). Sửa trong Icons.jsx.
- Changed (mình yêu cầu): ở desktop lề hai bên quá rộng, giao diện bị ép vào giữa (max-w-6xl).
  Đổi sang token `--container-page` 1536px → commit 53aac2b.
- Rejected: mình yêu cầu bỏ form Booking mới khỏi Màn 2, cho chat to nhất và chuyển form sang
  menu Booking; assistant làm thành route /#/booking. Xem xong mình bảo "thôi để lại": đề có
  3 màn, form Booking mới nằm trong Màn 2 của PA#1, nên hoàn tác về 3 route. Không commit bản tách.
- Đã kiểm tra: script đo ở trên chạy lại sau mỗi lần sửa, 9/9 OK; script tương phản (mọi chữ
  ≥ 4.5:1), heading không nhảy cấp, mọi input có label, không trùng id.

## 7. Đối chiếu đề và bổ sung tương tác Màn 2, Màn 3 — 09/11/2026
- Người làm: Nguyễn Thành Dự
- Tool: Claude Code (Claude Opus 5.5)
- Request: Prompt 7 trong brief.md: hỏi đã đáp ứng đề chưa; đồng ý bổ sung phần thiếu.
- Assistant sai, đối chiếu với đề phát hiện: ở mục 6 assistant tự cho Màn 2 mở ở trạng thái
  "Linh đã chốt 14:00" và Màn 3 chỉ có nút mở thông tin chuyển khoản, rồi ghi trong PROTOTYPE.md
  là "khác biệt có lý do". Khi đọc lại docs/PROPOSAL.md (mô tả 3 màn) thì đây là tính năng đề
  giao cho màn, không phải tùy chọn: Chọn 14:00 → Mô phỏng phản hồi của Linh (Chốt giờ này /
  Từ chối) → Đã chốt lịch → Tạo booking mới bật; Màn 3 có hộp Mô phỏng thanh toán (Hủy /
  Thành công → Đã đặt lịch). Rubric mục 1: thiếu tính năng đề giao chỉ được 11–16 điểm.
- Kết quả: Màn 2 dùng hook useConsultation (clash → proposed → agreed/declined), Gửi báo giá
  và ô tin Admin thêm tin vào chat, Đặt lại demo (commit bcf35e2). Màn 3 dùng `<dialog>` gốc,
  số đếm tab tính theo trạng thái, chữ tab rỗng, Đặt lại demo (commit cb9cc51).
- Changed: không tự chuyển sang Màn 3 sau 2 giây như PA#1; "Tạo booking" thành `<Link>` sau
  khi Linh chốt (trước đó `disabled` kèm dòng giải thích). PROTOTYPE.md viết lại mục 3–5.
- Rejected: không có.
- Đã kiểm tra: script Playwright bấm đủ luồng ở 360px (chọn 15:00 → Từ chối → chọn 14:00 →
  Chốt → báo giá → gửi tin → Đặt lại → Tạo booking → Màn 3 → Hủy → Thành công → tab Chờ cọc
  rỗng → Đặt lại): mọi bước đúng, 0 lỗi console, không tràn ngang khi mở hộp thanh toán.

## 8. Ảnh chụp 9 màn và W3C checker — 09/11/2026
- Người làm: Nguyễn Thành Dự
- Tool: Claude Code (Claude Opus 5.5), Playwright (Chromium), validator.w3.org/nu
- Request: Prompt 8 trong brief.md: chụp 9 ảnh; gửi HTML đã render lên W3C checker.
- Kết quả: screenshots/ (commit 53aac2b), checks/validator-index.txt, -hoi-thoai.txt,
  -lich-chup.txt.
- Assistant sai, W3C checker phát hiện: lần chạy đầu 3 màn đều lỗi "Element title not allowed
  as child of element head": React 19 tự chèn `<title>` của component vào `<head>`, thành hai thẻ
  vì index.html đã có một. Màn 3 thêm lỗi "div is missing a required instance of child element
  dd/dt": đường kẻ là `<div>` rỗng nằm trong `<dl>`. Sửa: PageShell đặt `document.title` trong
  useEffect (commit 1230ab1); đường kẻ thành `border-t` của dòng "Còn lại 70%" (commit cb9cc51).
  Chạy lại: 0 lỗi, 0 cảnh báo cả 3 màn.
- Changed: ngoài trạng thái lúc mở, assistant gửi thêm 5 trạng thái sau khi bấm (Màn 2 chờ trả
  lời, đã chốt; Màn 3 hộp thanh toán mở, đã thanh toán, tab rỗng): đều 0 lỗi (không lưu file).
- Rejected: không có.
- Đã kiểm tra: HTML gửi là outerHTML của `<html>` sau khi render + `<!DOCTYPE html>` (không gửi
  dist/index.html). Ảnh chụp lại sau khi sửa W3C; mình mở xem hoi-thoai-1280.png.
  Chưa tự mở DevTools → Accessibility (script đã kiểm landmark, heading, label).

## 9. Hoàn thiện nộp bài — 09/11/2026
- Người làm: Nguyễn Thành Dự
- Tool: Claude Code (Claude Opus 5.5)
- Request: Prompt 9 trong brief.md: liệt kê việc còn lại; viết AI-LOG, chia commit,
  SELF_ASSESSMENT_REPORT.md theo mẫu, nén zip.
- Kết quả: code chia thành 5 commit (1230ab1 dùng chung, 2e200a3 Màn 1, bcf35e2 Màn 2,
  cb9cc51 Màn 3, 53aac2b responsive); assistant build lại từng commit bằng git archive, cả 5
  đều build được. Sửa hạn nộp trong docs/PHAN-CONG.md (8/11 → thứ Tư 11/11 theo rubric).
- Changed: phân công ghi Màn 1 và Màn 3 cho Duy, nhưng code trong repo của 3 màn được làm ở
  máy Dự (Dự + assistant), nên commit dưới tên Nguyễn Thành Dự cho đúng người làm.
  Commit "responsive" chỉ chứa token bề rộng trang và ảnh chụp: class responsive (mobile first,
  md:, xl:) được viết cùng lúc với từng màn nên nằm trong commit của màn đó.
- Rejected: không có.
- Đã kiểm tra: git log khớp file; npm run build sau thay đổi cuối cùng.

## 10. Kiểm tra chéo 3 màn và hoàn thiện tài liệu — 10/11/2026
- Người làm: Nguyễn Đức Duy
- Tool: Antigravity (Gemini 4 Argon)
- Request: Prompt 10 trong brief.md: kiểm tra chéo cả 3 màn theo danh sách NEVER và
  spacing scale trong CLAUDE.md, kiểm tra semantic/heading/label/min-h-11, đối chiếu
  tính năng với docs/PROPOSAL.md, sửa lỗi phát hiện được, cập nhật SELF_ASSESSMENT_REPORT.md
  và docs/PHAN-CONG.md.
- Kết quả: commit ec62973 (sửa lỗi kiểm tra chéo Màn 3) và 5f3a77f (cập nhật tự chấm và
  checklist nén zip).
- Changed: đổi tên gói ở Màn 3 từ "Tốt nghiệp Premium" thành "Gói Tốt nghiệp Premium"
  (src/data/lichChup.js) để khớp nguyên văn với docs/PROPOSAL.md và docs/design/LAYOUT.md;
  thêm @font-face local fallback cho dải ký tự U+1ED0-1ED9 của Georgia trên Windows để chữ
  "tốt" trong tiêu đề serif không bị tách dấu; cập nhật SELF_ASSESSMENT_REPORT.md (bổ sung
  AI-LOG mục 3 của Duy và kết quả kiểm tra chéo) và danh sách file React/Vite trong
  docs/PHAN-CONG.md mục 6.
- Sai và đã sửa: grep kiểm tra thang spacing 1/2/3/4/6/8/12/16 trên src/ phát hiện hai
  class ngoài thang ở bản đồ minh họa Màn 3 (src/components/lich-chup/Schedule.jsx:65,69
  dùng top-24 và top-10 do assistant viết ở bước 6) → đổi thành bottom-12 và top-8.
- Rejected: không có.
- Đã kiểm tra: grep lại toàn bộ src/ (0 vi phạm NEVER, 100% spacing đúng bậc); npm run build
  thành công; mở npx vite preview kiểm tra ở 360/768/1280px bằng DevTools device toolbar và
  Accessibility pane, chụp lại screenshots/lich-chup-*.png và kiểm tra lại W3C Text input
  (0 lỗi, 0 cảnh báo).

## PA#3

## 1. Chuẩn bị repo cho PA#3 — 26/11/2026
- Người làm: Nguyễn Đức Duy
- Tool: Claude Code (Claude Opus 5.5)
- Request: Kéo repo PA#2 về thư mục PA3 (gồm cả các commit PA#2 còn ở máy chưa push),
  đọc rubric PA#3, final project brief và contract-check README, tóm tắt việc phải làm
  và chia việc cho nhóm 2 người (docs/PHAN-CONG.md). Sau đó làm bước 0: chuyển app
  React vào client/ trong một commit riêng, thêm proxy /api → localhost:3001 cho
  server và preview, thêm tools/contract-check.mjs, cập nhật CLAUDE.md cho PA#3
  (contract trước, luật mock, đăng nhập, 3 trạng thái dữ liệu, form, định nghĩa "xong").
- Kết quả: commit 67280f2, 1f3cfc8, 7c636f6, 9a06e10.
- Changed: phân công PA#3 trong docs/PHAN-CONG.md; client/vite.config.js thêm proxy;
  CLAUDE.md viết lại cho React + contract.
- Sai và đã sửa: bản clone mới dùng tên git global "DucDuyNguyen15-IT", khác tên thật
  dùng ở PA#2 → phát hiện khi kiểm tra `git config user.name` trước lần commit đầu
  → đặt lại user.name/user.email local thành Nguyễn Đức Duy.
- Rejected: không có.
- Đã kiểm tra: `git log origin/main..main` (5 commit PA#2 chưa push, đã push);
  `npm run build` trong client/ sau khi chuyển thư mục; `node tools/contract-check.mjs`
  chạy được (exit 2 vì chưa có docs/api/, đúng như mong đợi).

## 2. Contract: docs/api/README.md — 26/11/2026
- Người làm: Nguyễn Đức Duy
- Tool: Claude Code (Claude Opus 5.5)
- Request: Soạn docs/api/README.md trước khi có mock và front-end: base path /api,
  header Authorization: Bearer, một dạng lỗi chung, bảng mã trạng thái, quy ước dữ liệu
  (id, ngày giờ, tiền, tên trạng thái tiếng Việt), luồng thanh toán thử để PA#4 chỉ thay
  cổng, bảng đủ mọi endpoint cho G1–G11 kèm vai trò và file, dữ liệu khởi đầu của mock.
  Cho xem trước rồi mới commit.
- Kết quả: commit 07d0024.
- Changed: thêm docs/api/README.md (35 endpoint, 10 file 01-auth … 10-admin).
- Quyết định nhóm: mỗi khách một hội thoại; GS-1024 do admin tạo ở G6 nên chưa có khi
  mock khởi động, thêm GS-1023 có sẵn ảnh preview để mở thẳng G9/G10.
- Rejected: không có.
- Đã kiểm tra: đọc lại bảng theo từng bước G1–G11 của rubric, bước nào cũng có endpoint;
  tên file đánh số đúng thứ tự contract-check gửi ví dụ.

## 3. Contract 02-catalog — 26/11/2026
- Người làm: Nguyễn Đức Duy
- Tool: Claude Code (Claude Opus 5.5), một subagent (chạy song song với mục 4 và 5)
- Request: Viết docs/api/02-catalog.md theo README.md và mẫu 01-auth.md: 4 endpoint
  public GET /api/services (dịch vụ kèm gói), /api/extras, /api/samples (lọc theo
  serviceId), /api/reviews cho G1. Id và giá được chốt trong prompt: svc-ky-yeu
  (từ 350.000đ/người), svc-tot-nghiep (từ 1.800.000đ), svc-chan-dung (từ 690.000đ),
  pkg-tn-premium (1.800.000đ, 120 phút, 30 ảnh), ex-makeup, ex-costume; ảnh mẫu là
  minh họa, không phải ảnh người thật. Chỉ ghi file của mình, không commit.
- Kết quả: commit 6298baf.
- Changed: thêm 02-catalog.md (4 endpoint, 6 ví dụ, có ví dụ 400 cho serviceId lạ).
- Agent tự đổi so với prompt: dùng pkg-tn-gia-dinh (2.500.000đ) thay cho pkg-tn-co-ban,
  vì dịch vụ Tốt nghiệp "từ 1.800.000đ" bằng giá Premium nên không thể có gói rẻ hơn
  → nhóm đọc lại và giữ.
- Rejected: không có.
- Đã kiểm tra: contract-check đọc được 6 ví dụ, không lỗi đọc file; grep id khớp với
  03 và 04.

## 4. Contract 03-conversations — 26/11/2026
- Người làm: Nguyễn Đức Duy
- Tool: Claude Code (Claude Opus 5.5), một subagent (chạy song song với mục 3 và 5)
- Request: Viết docs/api/03-conversations.md cho G3–G6: danh sách và chi tiết hội thoại,
  gửi tin, gửi yêu cầu đặt lịch, admin đề xuất giờ, khách đồng ý/từ chối. Prompt chốt
  trước dạng message/proposal (mọi phần tử cùng tên field), dữ liệu khởi đầu (c-linh
  "Đang tư vấn" và 3 hội thoại khác), quyết định nhóm "mỗi khách một hội thoại", và
  thứ tự ví dụ: đề xuất 09:00 → 409 trùng lịch Mai; p-1 bị từ chối; p-2 (13:00–16:00)
  được đồng ý → c-linh "Đã chốt lịch", để 05-bookings tạo GS-1024 từ p-2.
- Kết quả: commit c9bbba1.
- Changed: thêm 03-conversations.md (6 endpoint, 25 ví dụ, đủ lỗi 400/401/403/404/409).
- Agent tự đổi so với prompt: cố định "hôm nay" của mock là 21/10/2026 thay vì ngày thật,
  vì với ngày thật (26/11) ngày chụp 24/10 đã qua và luật "từ hôm nay trở đi" chặn câu
  chuyện của Linh → nhóm giữ. Agent tự đặt id khách mẫu u-khoa, u-giabao, u-anh.
- Rejected: không có.
- Đã kiểm tra: contract-check đọc được 25 ví dụ; đọc ví dụ cuối (GET c-linh, 7 tin nhắn
  trộn kiểu text/request/proposal) để chắc tên field khớp theo vị trí từng phần tử.

## 5. Contract 04-schedule — 26/11/2026
- Người làm: Nguyễn Đức Duy
- Tool: Claude Code (Claude Opus 5.5), một subagent (chạy song song với mục 3 và 4)
- Request: Viết docs/api/04-schedule.md cho G5 và G10, chỉ admin: GET /api/resources,
  GET /api/schedule?date=, POST /api/schedule/check. Kiểm tra trùng trả 200 với
  available, summary bằng chữ, clashes (lý do) và suggestions (giờ trống), không báo
  bằng màu; có excludeBookingId cho lúc đổi giờ booking. Dữ liệu chốt trong prompt:
  Mai bận 08:00–12:00 ngày 24/10, 13:00–16:00 với Mai, Tuấn, Phòng B thì trống;
  đề xuất chưa giữ chỗ, chỉ booking "Đã đặt lịch" mới giữ.
- Kết quả: commit 89f2f0a.
- Changed: thêm 04-schedule.md (3 endpoint, 9 ví dụ).
- Agent tự đổi so với prompt: thêm luật gợi ý phải cách lịch bận trước ít nhất 60 phút,
  vì không có luật này thì 12:00–15:00 cũng trống và gợi ý đầu sẽ lệch khỏi câu chuyện
  (13:00) → nhóm giữ; mock được phép trả sẵn 2 gợi ý cho ngày 24/10.
- Rejected: không có.
- Đã kiểm tra: contract-check đọc được 9 ví dụ; bảng endpoint 15/35 có ví dụ (đủ phần
  01–04, 20 dòng còn lại thuộc file 05–10 của Dự).

## 6. Mock server cho contract 01–04 — 26/11/2026
- Người làm: Nguyễn Đức Duy
- Tool: Claude Code (Claude Opus 5.5)
- Request: Prompt 1 trong brief.md (commit 3db6d3f): viết mock/server.mjs chỉ dùng
  module có sẵn của Node, 4 MOCK_MODE, token token-<id>, log mỗi request, dữ liệu trong
  mock/data/, handler mỗi resource một file để Dự thêm 05–10 song song, không sửa docs/api/.
- Kết quả: commit c7a9204.
- Changed: mock/server.mjs, mock/lib/core.mjs, mock/lib/schedule.mjs (kiểm tra trùng
  dùng chung cho 03, 04 và 05 sau này), mock/routes/{auth,catalog,conversations,
  schedule,files}.mjs, mock/data/{users,catalog,conversations,schedule}.json.
- Sai và đã sửa: lần đo đầu tiên chế độ slow mất 32 s thay vì 2 s → đo lại bằng curl
  127.0.0.1, localhost và Node fetch đều 2,0 s; nguyên nhân là curl gửi khi mock chưa
  khởi động xong, không phải lỗi của mock.
- Khác biệt còn để lại: ví dụ 409 trong 03 chỉ nhắc Mai, mock nhắc cả Tuấn (giờ chụp
  10–12 cũng trùng Tuấn 09–11); contract-check chỉ ghi "note", không FAIL; giữ nguyên,
  không sửa contract.
- Rejected: không có.
- Đã kiểm tra: contract-check trên mock vừa khởi động 48/48 PASS; curl 4 chế độ (slow
  2 s; error 500 nhưng login 200; empty trả list rỗng kể cả messages lồng trong object;
  restart xong token-u-linh vẫn 200); đường dẫn lạ 404, JSON hỏng 400;
  `git diff -- docs/api` trống; grep import chỉ có node:*.

## 7. Contract 05–10 — 02/12/2026
- Người làm: Nguyễn Thành Dự
- Tool: Claude Code (Claude Opus 5.5)
- Request: Prompt 3 trong brief.md (commit 27fa4a8): viết 6 file contract 05-bookings …
  10-admin cho đúng 19 endpoint đã có trong bảng của README, từng file một, dừng sau
  mỗi file để Dự đọc; không sửa README, 01–04, mock/. Dự duyệt 05, 06, 07 từng file
  (assistant commit bằng tên Dự sau khi được đồng ý); từ 08 Dự bảo "cứ làm rồi commit",
  nên 08–10 được viết liền, mỗi file vẫn một commit riêng.
- Kết quả: 05-bookings (7 endpoint, 28 ví dụ) 84df69b · 06-payments (3 endpoint, 17 ví dụ:
  pay-1 thất bại, pay-2 cọc thành công → GS-1024 "Đã đặt lịch", pay-3 trả 70% GS-1023)
  f6fdd05 · 07-reminders (1 endpoint, 3 ví dụ) ecda8fb · 08-jobs (3 endpoint, 11 ví dụ, có
  upload bằng khối sh curl) edfeee3 · 09-gallery (2 endpoint, 10 ví dụ, kèm ví dụ Nhận ảnh
  thành công) 702a1bd · 10-admin (4 endpoint, 10 ví dụ) 110fe9b.
- Changed (05): thêm booking khởi đầu GS-1022 (Hồ Gia Bảo, Kỷ yếu 35 người, "Chờ cọc 30%")
  để ví dụ đổi giờ/hủy không đụng GS-1024 mà 06 còn cọc; booking có thêm paymentStatus
  (cho G10) và quantity. Ví dụ Nhận ảnh thành công đặt cuối 09 vì cần 70% đã trả ở 06.
- Changed (06): server gắn paymentId vào returnUrl để trang kết quả mở thẳng được;
  returnUrl chỉ nhận route trong app (/#/…); mỗi lần bấm thanh toán là một payment mới;
  cọc thành công kiểm tra lại lịch như 04. Không chặn trả 70% trước ngày chụp vì "hôm nay"
  của mock là 21/10, chặn thì không đi hết G9 với GS-1024. Dự hỏi có dùng SePay không →
  PA#3 chỉ dùng cổng thử của mock (rubric); đã đối chiếu tài liệu SePay sandbox (redirect
  + IPN + URL trả về) để chắc contract 06 không phải đổi khi PA#4 thay cổng thật.
- Changed (07–10): nhắc lịch tạo khi cọc thành công, gửi trước mốc sớm nhất
  reminderHoursBefore giờ, emailStatus Chờ gửi / Đã gửi / Đã hủy; việc makeup/chụp giao khi
  cọc thành công; upload preview: JPEG/PNG/WebP, tối đa 5 MB mỗi ảnh, 20 ảnh mỗi lần; chọn
  ảnh gửi cả danh sách, tối đa editedPhotos của gói; 10-admin ghi rõ giờ mở cửa mới chỉ
  được lưu ở PA#3, các kiểm tra giờ của 03/04 vẫn 08:00–20:00 (PA#4 áp dụng).
- Agent tự đổi so với prompt:
  - prompt yêu cầu 409 khi đổi giờ "kèm lý do và giờ gợi ý", nhưng dạng lỗi chung của
    README chỉ có code/message/fields → 409 chỉ có lý do trong message, giờ gợi ý lấy từ
    POST /api/schedule/check với excludeBookingId (04) → nhóm giữ.
  - prompt viết "409 khi hội thoại đã có booking", agent đổi thành "đề xuất đã có booking"
    vì mỗi khách chỉ có một hội thoại, chặn theo hội thoại thì Linh không đặt được lần hai
    → nhóm giữ.
  - giá booking = giá gói × quantity, extra không cộng, để khớp brief (Premium có makeup
    vẫn 1.800.000đ) → nhóm giữ.
- Sai và đã sửa: ví dụ 400 của PATCH /api/bookings/:id trong 05 ghi "Chọn nhân viên chụp."
  trong khi hàm kiểm tra dùng chung mock/lib/schedule.mjs (mà contract nói PATCH dùng lại)
  trả "Chọn thợ chụp." → phát hiện khi đọc validateSlot trước lúc viết mock → sửa câu trong
  contract cho khớp hàm dùng chung (commit 72b123c), chưa có front-end nào gọi endpoint này.
- Rejected: không có.
- Đã kiểm tra: sau mỗi file chạy contract-check trên mock vừa khởi động: đọc được mọi ví dụ,
  endpoint của file đó hết "no example", 01–04 vẫn PASS; sau 10: README báo 35/35 endpoint
  có ví dụ; `git status` mỗi lần chỉ có file mới, README/01–04/mock không đổi.

## 8. Mock cho contract 05–10 — 02/12/2026
- Người làm: Nguyễn Thành Dự
- Tool: Claude Code (Claude Opus 5.5)
- Request: Prompt 4 trong brief.md (commit b8b97b4): thêm handler để mock trả lời đúng
  contract 05–10; mỗi resource một file trong mock/routes/; chỉ đăng ký route và export
  thêm ở server.mjs/lib; PATCH booking dùng lại kiểm tra trùng của mock/lib/schedule.mjs;
  multipart viết tay; không sửa docs/api/, không viết cứng câu trả lời cho checker.
- Kết quả: commit 8ae93e8.
- Changed: mock/routes/{bookings,payments,reminders,jobs,gallery,admin}.mjs;
  mock/lib/bookings.mjs (quyền xem booking, dạng trả về, giao việc + tạo nhắc lịch khi cọc,
  cập nhật việc/nhắc lịch khi đổi giờ hoặc hủy); mock/data/{bookings,jobs,reminders,photos,
  admin}.json (GS-1022, GS-1023, job-1/2, rem-1, 36 ảnh ph-1…ph-36, cài đặt);
  mock/server.mjs chỉ thêm 6 import và nối vào bảng route; mock/lib/core.mjs chỉ thêm
  `export` cho hàm load. Thêm route ảnh minh họa /api/files/previews/<id>.svg (không thuộc
  contract, như /api/files/samples của Duy).
- Sai và đã sửa: lúc chạy checker, lệnh dừng mock bằng `pkill -f mock/server.mjs` khớp luôn
  dòng lệnh của chính shell đang chạy checker nên shell bị kill (exit 144, không có kết quả)
  → đổi sang chạy mock nền và `kill <PID>`.
- Rejected: không có.
- Đã kiểm tra: contract-check trên mock vừa khởi động 128/128 PASS, 35/35 endpoint có ví dụ,
  05–10 không có dòng "note" nào (cả giá trị cũng khớp); curl trên mock mới: luồng
  03 → 05 → 06 (thất bại → "Chờ cọc 30%", thành công → "Đã đặt lịch"), gallery GS-1023 mở
  thẳng 36 ảnh, upload bằng curl thật: jpg 201, pdf 400, 6 MB 400, ảnh preview svg 200;
  restart xong token-u-linh vẫn 200; slow 2,0 s; error: bookings/jobs/reminders/admins
  500, login 200; empty: bookings/jobs/reminders/admins/photos là [], GET
  /api/bookings/GS-1023 vẫn trả object; log mỗi request một dòng METHOD path status;
  `git diff -- docs/api` trống; import chỉ có node:*.

## 9. Front-end phần dùng chung (bước 4) và G2 — 02/12/2026
- Người làm: Nguyễn Đức Duy
- Tool: Claude Code (Claude Opus 5.5), có 2 sub agent chạy song song
- Request: Prompt 2 và Prompt 5 trong brief.md: api client là nơi duy nhất gọi fetch,
  AuthContext + useAuth, ProtectedRoute nhớ trang đang mở, hook useApi và 3 trạng thái
  (đang tải / lỗi + Thử lại / rỗng), lỗi form cạnh từng field, màn đăng nhập G2, header theo
  vai trò, trang 404; trước đó merge PR #2 của Dự và chạy lại contract-check.
- Kết quả: commit dd8c840 (api client, AuthContext, roles đã viết từ trước, commit riêng) và
  d446693 (phần còn lại), đã push. Assistant tự làm phần nền và nối route; 2 sub agent viết song
  song DangNhap.jsx và ProtectedRoute + TaiKhoan + KhongTimThay, assistant đọc lại rồi mới build.
- Changed: client/src/api/{client.js,useApi.js}; client/src/auth/{AuthContext.jsx,roles.js,
  ProtectedRoute.jsx}; client/src/components/{DataState.jsx,useFormErrors.js}; Field.jsx (prop
  error, aria-describedby, aria-invalid); layout.jsx (CustomerHeader thành SiteHeader đọc
  useAuth, bỏ DemoNav, thêm SimplePage); pages/{DangNhap,TaiKhoan,KhongTimThay}.jsx; App.jsx
  (AuthGate chờ GET /api/auth/me, route /dang-nhap, /tai-khoan, 404); main.jsx (AuthProvider).
- Khác với prompt: useApi trả thêm setData để màn cập nhật theo câu trả lời API sau một hành
  động; bảng tài khoản demo ở màn đăng nhập ghi thêm chuyên môn (makeup/chụp).
- Sai và đã sửa: sau khi đổi header còn sót import ChevronDown không dùng → đã xóa. Hai lỗi của
  bước này (useApi, đăng xuất) chỉ lộ ra khi chạy thử bước 5, xem mục 10.
- Rejected: không có.
- Đã kiểm tra: contract-check sau khi merge PR #2: 128/128 PASS; npm run build không lỗi;
  vite preview + Edge headless khi chưa đăng nhập: /#/tai-khoan → màn Đăng nhập, /#/khong-co →
  404; curl qua proxy 4173: login 200, sai mật khẩu 401, gửi rỗng 400 có fields email/password
  khớp id ô nhập, /me 200; `git diff -- docs/api mock` trống. Phần sau khi đăng nhập được chạy
  thử ở mục 10.

## 10. Luồng G1, G3–G6 (bước 5) — 02/12/2026
- Người làm: Nguyễn Đức Duy
- Tool: Claude Code (Claude Opus 5.5), có 3 sub agent chạy song song
- Request: Prompt 6 trong brief.md: G1 trang chủ đọc catalog; G3/G6 phía khách ở /tu-van;
  G4/G5/G6 phía admin ở /admin/hoi-thoai(/:id); chạy thử hết câu chuyện của Linh trên bản build.
- Kết quả: commit 448cc11 (sửa useApi và đăng xuất), 200baf6 (G1), e7b0bd9 (G3/G6 khách),
  d40ec65 (G4–G6 admin, route, xóa màn PA#2), 1f7fc5f (FRONTEND.md Routes + quyết định PO);
  đã push. 3 sub agent viết màn hình; assistant nối route, xóa code cũ, chạy thử, sửa lỗi.
- Changed: components/dich-vu/{Hero,ServiceSections}.jsx, pages/DichVu.jsx (xóa ChatBox.jsx,
  data/dichVu.js); pages/TuVan.jsx, components/tu-van/*; pages/AdminHoiThoai.jsx,
  AdminHoiThoaiChiTiet.jsx, components/hoi-thoai/{ProposalForm,CreateBookingForm,admin}.jsx
  (xóa pages/HoiThoai.jsx, 5 component PA#2, data/hoiThoai.js); App.jsx, roles.js, layout.jsx
  (bỏ AdminHeader); api/useApi.js, auth/AuthContext.jsx, auth/ProtectedRoute.jsx; FRONTEND.md.
- Sai và đã sửa (đều do chạy thử trong trình duyệt headless phát hiện):
  - Linh đăng xuất ở /tu-van rồi Thảo đăng nhập → bị đưa về /tu-van và thấy "Không có quyền".
    Nguyên nhân: lúc đăng xuất, ProtectedRoute chạy trước khi app chuyển về /, nên chuyển sang
    /dang-nhap và nhớ trang của người trước. Sửa: tự đăng xuất thì route bảo vệ đưa về /; chỉ
    khi phiên hết hạn (401) mới đưa về đăng nhập kèm trang đang mở.
  - Admin chọn ngày trong form đề xuất (hội thoại chưa có yêu cầu) → cả trang trắng. Nguyên
    nhân: useApi khi path đổi từ null sang có giá trị thì lần render đầu loading=false mà
    data=null. Sửa tận gốc trong useApi: loading tính từ việc data đang ứng với lần tải nào.
  - Hero trang chủ ở 1280px trống một cột sau khi bỏ khung chat → cho khối chữ chiếm cả hàng.
  - Còn 2 import không dùng trong layout.jsx (Chip, Bell) → đã xóa.
- Rejected: không có.
- Đã kiểm tra: build không lỗi; Edge headless trên bản build + mock vừa khởi động, đi hết luồng:
  Linh gửi yêu cầu 24/10 09:00 (201) → Thảo lọc "Chưa trả lời", trả lời (201) → kiểm tra trùng
  09:00 báo bằng chữ "Mai đã có lịch 08:00–12:00, Tuấn 09:00–11:00", gửi lúc trùng 409 → đề xuất
  13:00–14:00 Mai, 14:00–16:00 Tuấn Phòng B (201), nút Tạo booking khóa kèm lý do → Linh đồng ý,
  hội thoại "Đã chốt lịch" → Thảo tạo GS-1024 "Chờ cọc 30%", 1.800.000đ / 540.000đ / 1.260.000đ.
  Gửi form thiếu ô: lỗi cạnh từng field, không gửi request. 7 route × 360/768/1280: không cuộn
  ngang, một h1, đủ header/nav/main/footer, tap target ≥ 44px ở 360. MOCK_MODE error: lỗi + Thử
  lại, về normal bấm Thử lại thì tải được (cả màn kiểm tra phiên); empty: câu báo rỗng ở mọi
  khối; slow: chữ đang tải. Reload từng màn: mỗi endpoint một request. `git diff -- docs/api
  mock` trống.
- Chưa kiểm tra: W3C (bước 7 của Dự), luồng từ chối đề xuất, lỗi 400 từ API cho form yêu cầu
  đặt lịch (mới thử kiểm tra phía client).

## 11. Bố cục G7–G11 — 02/12/2026
- Người làm: Nguyễn Thành Dự
- Tool: Claude Code (Claude Opus 5.5), skill ui-ux-pro-max
- Request: Prompt 8 trong brief.md: có cần design không, cài skill ui-ux-pro-max; rồi đồng ý
  để assistant phác bố cục G7–G11 trong lúc chờ Duy push bước 4.
- Kết quả: commit 740f00e (PR #3), đưa lại vào main bằng e614373 vì PR #3 merge vào nhánh của PR #2 sau khi PR #2 đã vào main.
- Changed: thêm mục "PA#3 — bố cục các màn G7–G11" vào docs/design/LAYOUT.md: quy tắc chung
  (3 trạng thái, form, câu báo lỗi, nhãn trạng thái bằng chữ, bảng/thẻ, ảnh, vùng chạm), và
  cho từng màn: route đề xuất, endpoint gọi, khối ở 360/768/1280, trạng thái rỗng, chỗ khóa
  nút có lý do, route "after G7" mở trước thì có câu hướng dẫn; bảng rủi ro theo rubric.
- Quyết định: không tạo design system mới, giữ token và component PA#2 (CLAUDE.md bắt giữ;
  rubric không chấm thẩm mỹ). Skill đã có sẵn ở ~/.claude/skills/ui-ux-pro-max: đối chiếu
  SKILL.md giống từng byte với repo nextlevelbuilder/ui-ux-pro-max-skill (~157k star) nên
  không cài lại; chưa so thư mục data/ và scripts/.
- Sai và đã sửa: tra skill "file upload validation size type" và "image selection grid
  checkbox limit" ra kết quả lệch chủ đề (typography, tối ưu ảnh) → tra lại một lần với từ
  hẹp hơn: "file input error message" ra đúng mục Actionable Error Messages; "selected state
  toggle" vẫn lệch → ghi rõ trong LAYOUT.md rằng lưới chọn ảnh theo nguyên tắc chung, không
  phải dữ liệu của skill.
- Rejected: không có.
- Đã kiểm tra: mỗi quy tắc trong LAYOUT.md ghi nguồn (CLAUDE.md, TOKENS.md, mục ux của skill
  hoặc brief); endpoint của từng màn đối chiếu với docs/api/05–10; chỉ dùng breakpoint md:/xl:
  và token có sẵn.

## 12. Màn G7–G11 và kiểm tra bước 7 — 02/12/2026
- Người làm: Nguyễn Thành Dự
- Tool: Claude Code (Claude Opus 5.5)
- Request: Prompt 9 trong brief.md (tin nhắn của Duy sau khi merge bước 4 và G1–G6).
- Kết quả: commit 6f99c98 (phần dùng chung), c714145 (G7), f55c5ba (G8), a3c4871 (G9),
  2dffa3a (G10), 0bd7b67 (G11), 4f7327f (FRONTEND.md, checks/).
- Changed: 12 route G7–G11 (bảng Routes trong FRONTEND.md); xóa màn /lich-chup của PA#2
  (data/lichChup.js, components/lich-chup/). Sửa file của Duy: api/client.js gửi được FormData
  (upload ảnh preview); ProposalForm tách SlotFields, CheckResult, slotValues để G10 dùng lại,
  G5 giữ nguyên hành vi; CreateBookingForm thêm link sang /admin/booking/:id; roles.js thêm link
  điều hướng cho 4 vai trò. FRONTEND.md: Routes và quyết định PO cho G7–G11. 12 file W3C trong checks/.
- Sai và đã sửa:
  - PR #3 (bố cục) được merge vào nhánh của PR #2 sau khi PR #2 đã vào main nên không có trên main
    → đưa lại commit bố cục vào nhánh mới, đánh lại số Prompt 8/9 và AI-LOG mục 11 sau mục 9–10 của Duy.
  - Form tạo admin hiện 3 lỗi "chưa nhập" trên form trống sau khi tạo thành công (useFormErrors vẫn
    nhớ đã gửi) → màn cha đổi key để tạo form mới. Phát hiện khi chạy luồng G11 bằng Chrome headless.
  - Script kiểm tra 4 chế độ không tắt được mock cũ (lưu nhầm PID của shell bọc ngoài) nên cả 3 lượt
    chạy trên mock slow → tắt mock theo PID đang giữ cổng 3001 và chạy lại.
- Rejected: không có.
- Đã kiểm tra: mock + npm run build + vite preview, Chrome headless (extension Chrome không kết nối):
  đi hết luồng G7–G11 (cọc thất bại → thanh toán lại → thành công, nhắc lịch, đổi trạng thái việc,
  tải ảnh, chọn ảnh, trả 70%, link file, nhận ảnh, đổi giờ trùng 409, hủy, tạo admin, cài đặt);
  chặn trước khi gửi (file sai loại, > 5 MB, 31/30 ảnh, link không https, thiếu lý do hủy);
  4 chế độ mock trên 12 route (loading, lỗi + Thử lại không reload, rỗng); mở thẳng trang thanh toán
  khi chưa có giao dịch → câu hướng dẫn; 360/768/1280: không cuộn ngang, một h1, vùng bấm ≥ 44px
  (36/36); W3C 0 lỗi (12/12); contract-check 128/128 PASS; git diff -- docs/api mock rỗng.

## 13. Soát bài trước khi nộp: chạy tay G1–G11 bằng Chrome — 02/12/2026
- Người làm: Nguyễn Thành Dự
- Tool: Claude Code (Claude Opus 5.5) + extension Claude in Chrome
- Request: Prompt 10–13 trong brief.md.
- Kết quả: commit 1585ef0 (màn đăng nhập), 3b29bd5 (Routes dùng id có sẵn trong mock),
  c9aaca0, 77a07f0, 1bfede1, 9f7c736 (4 lỗi bên dưới), 06e4f19 (W3C 18 route),
  4f05bb6 (FRONTEND.md mục 7), SELF_ASSESSMENT_REPORT.md cho PA#3.
- Changed: form đăng nhập căn giữa, bỏ bảng tài khoản demo trên màn (vẫn ở FRONTEND.md mục 3);
  bảng Routes ghi đường dẫn dạng /#/… với GS-1023, GS-1022, c-linh; useFormErrors đặt lại trạng
  thái sau khi gửi thành công; AuthContext tắt cờ signedOut khi đã về /; câu "đã đã chốt lịch";
  chữ footer "Ảnh minh họa từ Unsplash"; checks/ chạy lại 18 route, xóa kết quả /hoi-thoai của PA#2.
- Sai và đã sửa (đều do chạy tay luồng trên Chrome phát hiện):
  - "sao run lên lỗi": không phải lỗi code, mock chưa bật nên mọi /api qua proxy đều hỏng
    → bật node mock/server.mjs; build, contract-check 128/128 vẫn đạt.
  - G3: gửi tin thành công, ô nhập xóa trắng nhưng hiện ngay "Nhập nội dung tin nhắn."
    (useFormErrors vẫn nhớ "đã gửi" nên kiểm tra lại ô trống) → đặt lại sau khi gửi thành công,
    sửa một chỗ cho mọi form (c9aaca0).
  - Đăng xuất xong, mở thẳng /#/admin/hoi-thoai/c-linh bị đưa về / thay vì /dang-nhap: cờ
    signedOut (thêm ở 448cc11) giữ tới lần đăng nhập sau → tắt cờ khi đã về / (77a07f0). Kiểm tra
    lại: đăng xuất ở /tu-van → về /; mở c-linh → /dang-nhap; đăng nhập Thảo → quay lại c-linh.
  - G6: "Hội thoại đã đã chốt lịch" (ghép "đã" với tên trạng thái) → hiện tên trạng thái nguyên văn (1bfede1).
  - Footer ghi ảnh lấy từ Unsplash trong khi ảnh là hình minh họa SVG của mock, dễ hiểu là ảnh
    người thật (mục Fix these) → sửa câu (9f7c736).
- Rejected: không có.
- Đã kiểm tra: mock vừa khởi động + npm run build + vite preview, Chrome thật: đi hết G1–G11 bằng link
  và nút của app với 5 tài khoản (cọc thất bại → Thanh toán lại → thành công; nhắc lịch GS-1024; việc
  của Tuấn; upload chặn .txt và PNG 6.0 MB trước khi gửi; 31/30 ảnh; trả 70%; đổi lịch trùng 09:00 rồi
  dời 14:00/15:00; link file; hủy GS-1022 có lý do; Nhận ảnh → Hoàn thành; tạo admin 409 rồi tạo mới;
  cài đặt 200 giờ bị chặn, 48 giờ lưu được); khách mở trang nhân viên → "Không có quyền";
  18 route × 360/768/1280 trong iframe: không cuộn ngang, một h1, đủ landmark, không nhảy heading,
  vùng bấm ≥ 44px; slow/error/empty trên 15 màn dữ liệu, Thử lại sau khi về normal tải được không
  reload, mỗi thứ một request; W3C 18/18 0 lỗi 0 cảnh báo; contract-check 128/128;
  git diff main -- docs/api mock rỗng.

## 14. Chấm lại lần cuối sau khi merge và đóng gói — 02/12/2026
- Người làm: Nguyễn Đức Duy
- Tool: Claude Code (Claude Opus 5.5)
- Request: Prompt 14 trong brief.md. Sau khi merge pa3-g7-g11 vào main: chấm lại toàn bộ
  theo rubric PA#3 trên bản build và mock vừa khởi động, sửa lỗi tìm được, cập nhật
  SELF_ASSESSMENT_REPORT.md, gắn link bài trả lời của product owner vào FRONTEND.md mục 5, nén zip nộp bài.
- Kết quả: commit 65b4d86 (link PO), 0c70c47 (contract 11-files), 1a23dfc (tự chấm 93).
- Changed: FRONTEND.md mục 5 có link bài của product owner (gắn chung cho cả mục, chưa gắn
  từng quyết định); docs/api/11-files.md + 2 dòng bảng endpoint README cho /api/files/…;
  tự chấm 88 → 93 (mục 1–5).
- Sai và đã sửa: log mock có GET /api/files/samples/… và /api/files/previews/…, không có
  trong bảng endpoint (phát hiện khi đọc log mock của lần chạy script, so với bảng README) →
  ghi vào contract trước, mock giữ nguyên, contract-check 132/132.
- Rejected / không làm: khi được hỏi cách sửa việc commit G1–G6 và G7–G11 cùng một phút,
  không sửa giờ commit (rebase đổi ngày là làm giả lịch sử, rubric cũng chấm như commit gộp),
  giữ mục 9 là 3/5.
- Đã kiểm tra: npm run build; script playwright-core + Chrome (thư mục tạm, không thêm
  dependency): đăng nhập 5 tài khoản qua form, mọi route trong Routes mở thẳng + reload ở
  360/768/1280, mock restart ở normal/slow/error/empty → không cuộn ngang, tap ≥ 44px, một h1,
  đủ landmark, không request lặp, Thử lại ở error; grep luật CLAUDE.md; contract-check 132/132
  trên mock vừa khởi động; git diff -- mock rỗng; giải nén thử zip: có .git và client/dist.

## PA#4

## 1. Contract 06-payments: VNPay sandbox thay thanh toán thử — 10/12/2026
- Người làm: Nguyễn Thành Dự
- Tool: Claude Code (Claude Opus 5.5)
- Request: Prompt 1 trong brief.md. Chỉ sửa docs/api/06-payments.md và các dòng của file đó
  trong bảng endpoint README; đề xuất path endpoint nhận kết quả VNPay rồi dừng chờ duyệt.
- Kết quả: commit ab7e0cb (docs/api/06-payments.md, 2 dòng README).
- Changed: bỏ POST /api/payments/:id/simulate, thêm POST /api/payments/vnpay-return (kiểm tra
  chữ ký HMAC-SHA512 → mã giao dịch → chủ booking → số tiền; gửi lặp cùng kết quả 200 không đổi gì,
  kết quả khác 409); body tạo payment chỉ còn type, amount gửi kèm bị bỏ qua (R3); payment thêm
  gatewayRef (vnp_TxnRef không trùng giữa các lần seed) và gatewayTransactionNo, bỏ returnUrl;
  ngày gửi VNPay theo giờ thật, không theo APP_NOW; ví dụ viết lại cho seed mới, thêm customer2 (S4).
- Sai và đã sửa / phát hiện khi đọc contract cũ: dùng pay-N làm vnp_TxnRef sẽ trùng sau mỗi lần
  seed (VNPay từ chối mã đã dùng) → thêm gatewayRef. README PA#3 ghi "GS-1024 chưa tồn tại" khi
  khởi động, trong khi file 06 và S4 của rubric cần GS-1024 trên seed mới → dừng, báo Duy (seed),
  không tự sửa README. 07-reminders dòng 25 còn dựa vào ví dụ của file 06 → để stage sau.
- Rejected: dùng 409 cho kết quả gửi lặp (reload trang kết quả sẽ hiện lỗi giả) → chọn 200 không đổi gì.
- Đã kiểm tra: checklist trong Prompt 1 (vai trò, body, 2xx, 400/401/403/404/409 cho từng endpoint;
  R3, R4, R6, R8, S4 có trong contract; không còn simulate/thanh toán thử; bảng README khớp tiêu đề;
  không có TMN code / hash secret thật; git diff chỉ 2 file); 18 khối JSON trong ví dụ đều parse
  được; thông báo 401 giống các file khác.

## 2. Contract 05, 07, 09, 10 cho seed mới và các rule R2, R3, R5, R6, R7, R9, S4 — 10/12/2026
- Người làm: Nguyễn Thành Dự
- Tool: Claude Code (Claude Opus 5.5)
- Request: Prompt 2 trong brief.md. Chỉ sửa 05-bookings, 07-reminders, 09-gallery, 10-admin;
  liệt kê trạng thái seed cần thêm rồi dừng chờ duyệt trước khi viết.
- Kết quả: commit ec66c7e (docs/api/05, 06, 07, 09, 10).
- Changed: 5 file chạy được một mình trên seed mới; seed là đầu câu chuyện, file tự tạo GS-1024
  qua API; thêm booking seed GS-1021 (đã trả đủ) cho ví dụ Nhận ảnh và R5; customer2 = Hồ Gia Bảo,
  staff3 = Hà; ví dụ R2, R3, R5, R6, R7 (trùng Mai 09:00, hủy trả lại Tuấn và Phòng A), S1, S4;
  07 thêm mục gửi e-mail (npm run reminders, SMTP, APP_NOW, không gửi lặp) và field sentAt;
  10: role trong body bị bỏ qua, Thảo tạo admin → 403.
- Sai và đã sửa: Stage 1 giả định seed có sẵn GS-1024; khi đọc rubric thấy người chấm đi G1–G11
  sau khi seed, nên seed có GS-1024 thì không đi được G4–G6 → đề xuất D1, Dự duyệt, sửa lại 06.
  05 lúc đầu ghi hủy booking thì "xóa" nhắc lịch, mâu thuẫn trạng thái "Đã hủy" của 07 → sửa 05
  theo 07 (phát hiện khi đọc 07). Checklist phát hiện 07 thiếu "Thứ tự kiểm tra" → thêm.
- Rejected: không có.
- Đã kiểm tra: checklist Prompt 2 bằng script (không còn câu dựa vào file khác; 17 endpoint đủ vai
  trò, 2xx, 401, 403, ví dụ; rule có trong đúng file; bảng README khớp 5 file; 151 khối JSON parse
  được; câu 401/404 giống nhau giữa các file; git diff chỉ 5 file contract).

## 3. Contract 08-jobs và 11-files: upload (S5), quyền mở ảnh preview (S4) — 10/12/2026
- Người làm: Nguyễn Thành Dự
- Tool: Claude Code (Claude Opus 5.5)
- Request: Prompt 3 trong brief.md. Chỉ sửa 08-jobs, 11-files (README, url ảnh trong 09 nếu cần);
  liệt kê các việc cần có trong seed rồi dừng chờ duyệt trước khi viết.
- Kết quả: commit 5e45133 (docs/api/08-jobs.md, 11-files.md; url ảnh trong 09; 1 dòng README),
  b9a7290 (sửa câu hủy booking trong 05 cho khớp 08, Dự duyệt riêng).
- Changed: seed thêm job-3, job-4 (Tuấn, GS-1021); nhân viên chỉ thấy/sửa việc của mình, chỉ
  người có việc photo/edit mới tải ảnh (S4); upload nhận diện JPEG/PNG/WebP bằng byte đầu, dừng đọc
  khi quá 5.242.880 byte, một file sai thì không lưu file nào, tên trên đĩa do server đặt trong
  UPLOAD_DIR, kiểm tra 409 trước khi đọc file (S5); ảnh preview cần token, front-end dùng fetch +
  blob, nosniff, Content-Type theo loại đã nhận diện, :file chỉ nhận ph-<số> (S4, S5); url bỏ .svg.
- Sai và đã sửa / phát hiện: prompt 3 ghi "trạng thái việc chỉ đi theo đúng bước" và "chỉ người chụp
  tải ảnh", khác PA#3 → assistant dừng hỏi; Dự chọn giữ đổi trạng thái tự do, cho cả việc photo/edit.
  Khi viết 08 thấy 05 (Stage 2) ghi hủy booking thì xóa việc, mâu thuẫn 08 (việc vẫn hiện, "Đã hủy")
  → không sửa 05 vì ngoài phạm vi prompt, báo lại; Dự duyệt, sửa ở b9a7290. URL có chữ ký bị loại
  trước khi viết prompt vì request không token mang URL đó vẫn mở được ảnh (S4 của rubric).
- Rejected: URL có chữ ký cho ảnh preview; trả 413 với code mới (README không có code đó) → dùng 400
  VALIDATION ở fields.photos, rubric chấp nhận.
- Đã kiểm tra: checklist Prompt 3 bằng script (không còn câu dựa vào file khác; 5 endpoint đủ vai trò,
  path/body, 2xx, lỗi, ví dụ; 12 ví dụ S4/S5; bảng README khớp; không còn url .svg trong 08/09;
  58 khối JSON parse được; câu 401 giống các file khác; diff chỉ 08, 09, 11, README).

## 4. Server Express cho PA#4: contract, test trước, code R1–R9/S1–S5, client VNPay, BACKEND.md — 19/12/2026
- Người làm: Nguyễn Đức Duy
- Tool: Claude Code (Claude Opus 5.5), có dùng subagent chạy song song (4 agent viết test, 3 agent viết route, 1 agent sửa client)
- Request (viết lại đầy đủ từ prompt 4 và 5 trong brief.md):
  > Bối cảnh: PA#4 GradStudio, rubric "PA#4 — Back end in Express" (d:\HK1-26-27\Web\PA4-rubric-express-back-end.pdf). Dự đã làm contract 05–11 trên nhánh pa4-contract-payments (Prompt 1–3); main chỉ có docs/PHAN-CONG.md. Phần của Duy: server lõi, contract 01–04, R1–R3, S1–S3, seed.
  > Mục tiêu: clone repo vào thư mục PA4, xem Dự đã làm tới đâu, rồi hoàn thiện cả PA#4 để đạt từ 95 điểm.
  > Yêu cầu: (1) đọc rubric và đối chiếu contract hiện có; chỗ nào contract trái rubric thì sửa contract trước, kèm dòng ## Changes. (2) Server Express trong server/ theo luật mục "Server (PA#4)" của CLAUDE.md: PostgreSQL qua DATABASE_URL, seed chạy lại vẫn ra cùng trạng thái, JWT HS256, bcryptjs, một error handler, upload kiểm tra byte đầu. (3) Viết test trước cho từng rule R1–R9 và S1–S5, tên test bắt đầu bằng id rule, mỗi test có request phải thành công, commit test trước code, mỗi rule một commit. (4) Front-end chuyển sang VNPay sandbox, ảnh preview kèm token, hết phiên thì về đăng nhập. (5) contract-check từng file trên seed mới không FAIL. (6) Viết BACKEND.md đủ 10 mục.
  > Ràng buộc: không sửa hay xóa test để pass; không commit .env, marking.env hay secret; không push khi chưa hỏi. Được gọi nhiều subagent chạy song song, mỗi agent một database riêng.
  > Kết quả mong muốn: npm test xanh trên DB rỗng, contract-check 0 FAIL, lịch sử commit đúng thứ tự contract → test → code.
- Kết quả: 27 commit trên nhánh pa4-server (3e1a6fc … dda9a24).
- Changed:
  - Contract (3e1a6fc): thêm JWT, customer2/staff3 (01); APP_NOW; câu 409 trùng lịch có "Giờ trống gần nhất: …" (03, 05). R6: trả 70% chỉ sau khi job chụp "Đã xong" và đã chọn ảnh (06, 09). Ví dụ upload dùng file thật trong docs/api/files (08).
  - CLAUDE.md mục Server (PA#4) (4281bf6).
  - Test: test lõi AUTH/S2/S3/API (72e740a), rồi mỗi rule một commit test đỏ (0388e54 … 9fba72e).
  - Server: lõi (0ee9585); một hàm kiểm tra trùng lịch dùng chung (8100b71); route theo resource (5b5fa04 … c2a04a1).
  - Client: VNPay, AuthImage, hết phiên (939b9b2).
  - BACKEND.md (dda9a24).
- Sai và đã sửa (assistant làm sai, phát hiện bằng gì):
  1. **Test S5 không gửi được đường dẫn `../../index.js`.** Test do subagent viết dùng `attach(..., { filename })`, mà form-data cắt bỏ phần đường dẫn của filename. Kết quả là server nhận "index.js", nên test kiểm tra một tấn công không hề được gửi. Phát hiện khi test đỏ ở `assert.equal(photo.name, '../../index.js')`: subagent C bắt gói request thô và thấy `filename="index.js"`. Sửa: đổi sang `filepath` để tên độc hại thật sự tới server. Test mạnh hơn chứ không yếu đi. Commit riêng fa19cd2, đã đọc `git diff -- server/test` (2 dòng).
  2. **Test S2 ".env.example lists every variable" đỏ.** Lý do: config.js đọc biến qua `env[name]`, nên regex của test không thấy tên biến. Sửa config.js để mỗi biến được đọc bằng `env.TÊN`, không có giá trị mặc định. Phát hiện bằng `npm test`.
  3. **Seed gọi `Promise.all` nhiều query trên một client trong transaction**, làm pg cảnh báo "already executing a query". Subagent A báo khi chạy test. Sửa thành chạy tuần tự (78dfcb7).
  4. **Ảnh mẫu bị loại khi đọc lại.** File JPEG nhỏ assistant viết bằng base64 từ trí nhớ không phải ảnh hợp lệ, và file thay thế `{{file:…}}` của contract-check toàn khoảng trắng, nên sẽ bị chính kiểm tra byte đầu từ chối. Sửa: tạo JPEG thật bằng System.Drawing, cho ví dụ 08 dùng file thật.
- Rejected: không có đề xuất nào của assistant bị từ chối trong việc này (các điểm subagent tự quyết, ví dụ không tạo job chỉnh ảnh lúc cọc, ghi trong BACKEND.md §9 để Duy xem lại).
- Đã kiểm tra:
  - `npm test`: 84/84 pass trên DB rỗng.
  - contract-check từng file 01–11, mỗi file trên seed mới: 182/182, 0 FAIL. Các NOTE còn lại chỉ là timestamp và body ảnh.
  - `JWT_SECRET= node src/index.js` dừng, exit 1, kèm thông báo.
  - Request có `Origin: http://attacker.example` không nhận header CORS nào.
  - Bản build qua proxy của vite preview: đăng nhập được, `/thanh-toan/ket-qua` chuyển sang `#/thanh-toan/ket-qua`.
  - Đã đọc `git diff -- server/test` trước khi commit route: thay đổi test duy nhất sau các commit test là mục 1.
- Chưa làm:
  - Chưa chạy thanh toán thật trên VNPay sandbox: chưa có TMN code và hash secret.
  - Chưa đi lại G1–G11 bằng trình duyệt trên server thật.

## 5. Chạy kiểm tra PA#4 như người chấm: G1–G11 trên server thật, dữ liệu bền, JWT, clone sạch, S2 — 20/12/2026
- Người làm: Nguyễn Thành Dự
- Tool: Claude Code (Claude Opus 5.5)
- Request: Prompt 6 trong brief.md. Chỉ kiểm tra, không sửa code, test, contract hay seed; gặp lỗi
  thì ghi lại rồi dừng và báo. Kết quả lưu vào checks/pa4-grader-run.md, không ghi secret.
- Kết quả: commit 81baf25 (`checks/pa4-grader-run.md`). Không sửa code, test, contract hay seed.
- Changed: không có (chỉ kiểm tra).
- Phát hiện: giờ ghi nhận (`sentAt`, `createdAt`, `uploadedAt`) dùng giờ thật, không theo `APP_NOW` →
  ghi chú, chờ nhóm chốt. Server không in log mỗi request. contract-check cả bộ trên một seed cho
  147/182, đúng như thiết kế "seed lại trước mỗi file" của README.
- Rejected: không có.
- Đã kiểm tra: `npm test` 84/84 trong 54 giây trên DB rỗng (clone sạch); contract-check 182/182;
  restart không seed; đổi `JWT_SECRET` → 401; S2; G1–G7 trên Chrome với VNPay sandbox thật; G8–G11
  bằng API; R9 qua Mailpit.
- Chưa làm: tắt mạng thật khi mở `dist` (VNPay cần mạng). G8–G11 trên giao diện, trả 70% và Nhận ảnh
  đã chạy thêm theo trả lời giữa chừng của Dự (commit 2e0e6cf).
- Trong cùng phiên, ngoài Prompt 6: merge PR #6 và mở rồi merge PR #7 (sau khi chạy `npm test`);
  đăng ký tài khoản VNPay sandbox (Dự bấm captcha); điền key vào `server/.env` và `server/marking.env`
  (không commit); chạy thử cọc trên cổng 5173.

## 6. SELF_ASSESSMENT_REPORT.md cho PA#4 và đóng gói zip — 20/12/2026
- Người làm: Nguyễn Thành Dự
- Tool: Claude Code (Claude Opus 5.5)
- Request: Prompt 7 trong brief.md. Push nhánh pa4-grader-run và mở PR; viết SELF_ASSESSMENT_REPORT.md
  cho PA#4 theo 10 tiêu chí của rubric, mỗi dòng có bằng chứng (file, test, check trong BACKEND.md,
  commit); build lại client/dist; nén zip theo mục "What you hand in" của rubric, marking.env để
  bên cạnh zip.
- Kết quả: PR #8; commit be5a394, 09ff5a9, 28f1ae6, e9346c7 (`SELF_ASSESSMENT_REPORT.md`,
  `checks/pa4-validation.*`, `BACKEND.md` §8 và §10); zip `24120288-24120294_91.zip`, `marking.env`
  để bên cạnh.
- Changed: bản tự đánh giá PA#4 (91/100, mỗi tiêu chí có bằng chứng); kiểm tra 400 cho 18 endpoint
  ghi dữ liệu (53/53); `BACKEND.md` §8 ghi lần chạy sandbox thật và URL trả về khi chạy dev, §10 ghi
  không có IPN và không có log mỗi request.
- Sai và đã sửa: assistant viết vào `BACKEND.md` §10 rằng phần kiểm tra "không có request lặp" đã
  làm qua tab mạng của trình duyệt, nhưng việc đó chưa hề làm. Phát hiện khi đọc lại trước khi
  commit, đã sửa thành câu đúng. Báo cáo kiểm tra ghi chuyện giờ ghi nhận là "chờ nhóm chốt", trong
  khi `BACKEND.md` §9 đã ghi là quyết định của nhóm. Đã sửa báo cáo cho khớp.
- Rejected: không viết lại `brief.md` của Prompt 4, không chia lại lịch sử commit, không thêm dòng
  `## Changes` cho test S5. Cả ba đều làm hồ sơ sai với sự thật, nên chấp nhận bị trừ ở tiêu chí
  7, 8, 10.
- Đã kiểm tra: tại mỗi commit thêm test (13 commit), test của rule đó đều đỏ; bản gốc của test S5
  chạy trên code cuối cho 5 pass, 1 fail; JWT (`alg: none`, payload bị sửa, secret khác, token hết
  hạn → 401); seed trên DB rỗng và seed lại trên DB có sẵn cho cùng kết quả; tổng điểm trong bảng =
  91 = số trong tên file zip.

## PA#5

## 1. Gate và CI: Prettier, ESLint, GitHub Actions — 25/12/2026
- Người làm: Nguyễn Thành Dự
- Tool: Claude Code (Claude Opus 5.6)
- Request: PA#5 Prompt 1 trong brief.md. Thêm format check, lint và CI thành 3 commit riêng, chưa sửa
  code, để CI đỏ thật trước.
- Kết quả: commit 1e62be0 (Prettier), 213bd2e (ESLint), c0ec48b (CI), nhánh pa5-gates. Run CI đầu
  tiên đỏ: https://github.com/DucDuyNguyen15-IT/ProjectWeb/actions/runs/51738380783
- Changed: thêm format:check, format, lint ở client/ và server/; .gitattributes ép LF; CI chạy ở mọi
  push, gate đỏ không che gate sau. Chưa sửa code: format đỏ 33 file client và 39 file server; lint đỏ
  4 lỗi (AuthContext.jsx 2, NhanVienViec.jsx 1, seed.js 1); test và build xanh.
- Sai và đã sửa: lúc soạn plan, assistant thử eslint-plugin-react, npm báo xung đột với ESLint 10
  (ERESOLVE) → bỏ, chỉ dùng eslint-plugin-react-hooks. Plan ghi server có 84 test; chạy theo nhóm chỉ
  ra 83, vì npm test đếm cả test/helpers.js là một test.
- Rejected: không có.
- Đã kiểm tra: chạy mọi gate ở máy trước khi push (83 test đạt trên PostgreSQL 17 tạm), kết quả khớp CI.

## 2. Làm CI xanh: format toàn bộ code, sửa lỗi lint — 25/12/2026
- Người làm: Nguyễn Thành Dự
- Tool: Claude Code (Claude Opus 5.6)
- Request: PA#5 Prompt 2 trong brief.md. Một commit chỉ format, một commit sửa 4 lỗi lint trong code;
  không nới gate, không đổi nội dung test.
- Kết quả: commit f1698e9 (chỉ format, 72 file), 5187939 (sửa lint), PR #10. CI: f1698e9 format xanh,
  lint đỏ (https://github.com/DucDuyNguyen15-IT/ProjectWeb/actions/runs/51744492100); 5187939 xanh hết
  (https://github.com/DucDuyNguyen15-IT/ProjectWeb/actions/runs/51744700606).
- Changed: AuthContext.jsx không còn gọi setState trong effect: 'checking' chuyển vào retry(), cờ
  signedOut tắt ngay lúc render khi đã về /. Bỏ import thừa FormError (NhanVienViec.jsx), pool (seed.js).
- Sai và đã sửa: 4 lỗi lint nằm trong code assistant viết ở PA#3 (dd8c840, 77a07f0, f55c5ba) và PA#4
  (0ee9585); gate lint mới bắt được.
- Rejected: không có.
- Đã kiểm tra: 83 test đạt; Chrome headless trên server thật: đăng xuất ở /tu-van về /, mở route bảo vệ
  sang /dang-nhap rồi Thảo quay lại đúng trang, reload còn phiên, server tắt thì Thử lại vào được.
  git diff c0ec48b..5187939 trên các file cấu hình gate: không đổi.

## 3. HARNESS.md mục 2, 3 và incident của Dự ở mục 5 — 25/12/2026
- Người làm: Nguyễn Thành Dự
- Tool: Claude Code (Claude Opus 5.6)
- Request: PA#5 Prompt 3 trong brief.md. Viết bảng gates, cách chạy từ bản clone sạch (chạy thử thật) và
  các incident của Dự; mọi commit nhắc tới phải có thật; không sửa phần của Duy.
- Kết quả: HARNESS.md mục 2, mục 3 và ba incident ở mục 5, mỗi phần một commit, nhánh pa5-harness.
- Changed: bảng 4 gate kèm commit và lần đỏ; hướng dẫn chạy từ bản clone sạch, chỉ phải đổi
  DATABASE_URL; incident c9aaca0, 77a07f0 (PA#3) và 5187939 (PA#5, gate lint bắt trên CI).
- Sai và đã sửa: Prompt 3 gợi ý lấy 72e740a làm lần đỏ của test; đổi sang 0388e54 và c2a04a1 vì đã
  chạy lại được và thấy test đỏ ở assertion, không chỉ vì chưa có code server.
- Rejected: không có.
- Đã kiểm tra: chạy từng dòng của mục 3 trên bản clone mới, 6 gate đạt (npm test báo 84); 0388e54 đỏ
  5/5 test R1, c2a04a1 đỏ 1 test S5, fa19cd2 xanh; mọi hash trong file đều nằm trên nhánh. Build chưa
  có lần đỏ nào trong lịch sử, ghi đúng như vậy.

## 4. File luật ngắn gọn và HARNESS.md mục 1, 4–7 — 25/12/2026
- Người làm: Nguyễn Đức Duy
- Tool: Claude Code (Claude Opus 5.6), 3 subagent chạy song song (incident; team và timeline; human
  gates và secret)
- Request (viết lại đầy đủ từ PA#5 Prompt 4 trong brief.md):
  > Bối cảnh: PA#5 GradStudio, rubric "Harness and AI dossier"; Dự đã chia việc ở PR #9.
  > Mục tiêu: lấy repo về thư mục PA5, đọc rubric, merge PR #9, làm PA#5 nhanh, nhắm 95+ điểm.
  > Yêu cầu: chia cho nhiều agent chạy cùng lúc, effort medium; ghép HARNESS.md, push, mở PR và merge;
  > mục 7 chỉ ghép sau khi Duy duyệt.
  > Ràng buộc: AI-LOG soạn nháp trước, Duy duyệt mới ghi.
- Kết quả: 11 commit (3ece4a6 … 302165f), PR #11, CI xanh (run 51745942448).
- Changed: CLAUDE.md từ khoảng 2.470 xuống 543 từ, chi tiết sang docs/RULES.md (3ece4a6); lệnh gate và
  luật cấm nới gate (8ae0e41); luật về bước không hoàn tác được (d208949); hai luật từ incident (42c89ab,
  8d8e2fe); HARNESS.md mục 1, 4, 5, 6, 7.
- Sai và đã sửa:
  1. Bản tách CLAUDE.md đầu tiên làm rơi mục Git, AI-LOG và lệnh mock; phát hiện khi so từng dòng với
     bản cũ, sửa trước khi commit.
  2. HARNESS.md mục 6 dẫn 22c80fd, commit không nằm trên main; phát hiện khi kiểm tra mọi hash, sửa ở
     302165f.
  3. Mục 6 ghi assistant merge PR #11 trước khi việc đó xảy ra, thực tế Duy merge; sửa ở b2fc17d.
- Rejected: xem mục 6. Incident 1230ab1 trong phân công không dùng: commit là của Dự, bản lỗi chưa từng
  được commit.
- Đã kiểm tra: timeline đủ mọi commit của CLAUDE.md; quét 165 commit không thấy secret; AI-LOG cũ khớp
  bản trong zip PA#2–PA#4.

## 5. Ruleset bảo vệ main — 25/12/2026
- Người làm: Nguyễn Đức Duy
- Tool: none (Duy tự cấu hình trên GitHub; bản soát ở mục 6 và assistant có gợi ý bật những gì)
- Kết quả: ruleset protect-main: bắt buộc qua PR, 1 approval, check client và server xanh, chỉ merge
  commit, chặn force-push và xóa main, admin không được bỏ qua.
- Vì sao không giao assistant: đây là khóa dùng để chặn chính assistant; để nó tự cài thì nó cũng có
  quyền sửa hoặc tắt khóa đó.
- Giới hạn: GitHub CLI trên máy Duy vẫn dùng tài khoản admin (HARNESS.md mục 6).
- Đã kiểm tra: assistant đọc lại ruleset qua API, không sửa.

## 6. Sửa theo bản soát PR #11 — 25/12/2026
- Người làm: Nguyễn Đức Duy
- Tool: Claude Code (Claude Opus 5.6). Bản soát do Duy dán vào, chưa ghi nguồn.
- Request: PA#5 Prompt 5 trong brief.md. Kiểm từng điểm của bản soát với repo rồi sửa, dừng cho Duy duyệt
  từng phần trước khi commit.
- Changed: bỏ eslint-disable không có lý do, còn từ PA#4 (5f37c51); luật query trong transaction vào
  CLAUDE.md (a3511a1); HARNESS.md mục 4, 5, 6 (2cce5a7, b2fc17d, ce75384).
- Rejected (của Duy với assistant):
  1. Đặt luật rút ra từ incident trong docs/RULES.md (8d8e2fe) → đưa vào CLAUDE.md để có dòng timeline.
  2. Gom nhiều commit chạy một lèo (d208949, b1fe881, 6bca568 cùng một giây) → dừng duyệt từng phần.
  3. Đổi quyết định: Duy từng yêu cầu assistant merge PR; từ nay chỉ người merge và gắn tag.
- Đã kiểm tra: trên bản clone sạch, format, lint, build xanh; 84/84 test đạt, chia 4 nhóm chạy song song.

## 7. gates-final.txt và SELF_ASSESSMENT_REPORT.md — 25/12/2026
- Người làm: Nguyễn Đức Duy
- Tool: Claude Code (Claude Opus 5.6)
- Request (viết lại từ PA#5 Prompt 6 trong brief.md): soạn bản tự chấm PA#5 theo 6 tiêu chí, có bằng chứng
  và lý do trừ điểm, cho Duy xem trước; chạy mọi gate trên bản clone sạch theo HARNESS.md mục 3; commit sau
  khi PR #14 merge.
- Kết quả: 07f673e (gates-final.txt), ce0a406 (tự chấm 85/100).
- Changed: SELF_ASSESSMENT_REPORT.md thay bản PA#4; thêm checks/gates-final.txt.
- Sai và đã sửa: assistant push hai commit (5f3cf03, c14432c) khi PR #13 vừa được merge nên chúng không vào
  main; phát hiện khi kiểm tra lại, đưa vào bằng PR #14.
- Rejected: không có. Duy muốn 95+ nhưng chốt 85 sau khi xem lý do trừ điểm.
- Đã kiểm tra: 6 gate exit 0 trên bản clone sạch của 5af2633, 84/84 test; mọi hash trong bản tự chấm có
  trên nhánh.

## PA#6

## 1. Đăng ký tài khoản khách, trang đăng nhập mới và ô nhập của form — 28/12/2026
- Người làm: Nguyễn Đức Duy
- Tool: Claude Code (Claude Opus 5.6)
- Request (viết lại đầy đủ):
  > Bối cảnh: web chỉ đăng nhập được bằng tài khoản demo, chưa có trang đăng ký.
  > Mục tiêu: khách tự tạo được tài khoản; thiết kế lại trang đăng nhập, đăng ký và các nút trong đó.
  > Yêu cầu: hai cột, một bên GradStudio, một bên form; bấm Đăng ký thì hai cột trượt đổi chỗ; hai form
  > cao bằng nhau; nút hiện / ẩn mật khẩu là icon tự vẽ; ô nhập có chữ mẫu. Ở mọi form: mũi tên của ô
  > chọn không sát viền, nút chọn ngày và giờ nhìn là biết bấm được và có hiệu ứng khi rê chuột.
  > Ràng buộc: contract → test đỏ → code; vai trò không lấy từ body; không thêm thư viện.
- Kết quả: 3a7e84f (contract), ad49805 (test đỏ), 912219b (server), cd49664, cdde787, c635f69, 3adac78,
  dacdd1d, 7ed0311 (client).
- Changed: thêm POST /api/auth/register, tài khoản mới luôn là customer; route /dang-ky; Field.jsx,
  Icons.jsx, ui.jsx, index.css; FRONTEND.md, BACKEND.md.
- Phát hiện khi làm: khách mới không có hội thoại nào và không API nào tạo được, nên không chat được. Đăng
  ký tạo luôn một hội thoại trống; admin chỉ thấy từ tin nhắn đầu tiên.
- Sai và đã sửa: hiệu ứng rê chuột của nút lịch và nút giờ lúc đầu không chạy trên Chrome; phát hiện khi
  xem ảnh chụp, sửa trước khi commit (7ed0311).
- Rejected (của Duy với assistant):
  1. Một thẻ hai tab (cd49664) → hai cột trượt đổi chỗ (cdde787).
  2. Thẻ đăng ký cao hơn thẻ đăng nhập → cùng chiều cao từ 768px (c635f69).
  3. Icon mắt nhắm có mi → con mắt nét mảnh có gạch chéo (3adac78).
- Đã kiểm tra: test server 102/102 (thêm 5 test); contract-check 01-auth 14/14, 03-conversations 28/28;
  trình duyệt ở 360 / 768 / 1280: 32/32. Bộ thử chat realtime lần đầu 12/13, chạy lại 13/13, chưa rõ
  nguyên nhân.
- Đọc `git diff -- server/test`: Duy chưa xác nhận đã đọc (register.test.js, 5 test mới).
- Giới hạn: chưa xác minh e-mail, quên mật khẩu, giới hạn số lần đăng ký; mock PA#3 không có endpoint này;
  nút lịch và nút giờ kiểu mới không áp dụng cho Firefox.

## 2. Hiệu ứng loading: skeleton và dải lụa — 28/12/2026
- Người làm: Nguyễn Đức Duy
- Tool: Claude Code (Claude Opus 5.6). Prompt Silk Stream do Duy dán vào; mẫu gốc: Fragma UI (MIT).
- Request (viết lại đầy đủ):
  > Bối cảnh: các màn đã có trạng thái đang tải nhưng chỉ là vòng xoay kèm chữ.
  > Mục tiêu: thêm hiệu ứng Silk Stream và loading skeleton cho cả app.
  > Yêu cầu: chữ tiếng Trung trong mẫu đổi sang tiếng Việt; lấy phong cách của mẫu (vibe), dùng màu của
  > GradStudio; tôn trọng chế độ giảm chuyển động; kiểm tra ở 360, 768 và 1280.
  > Ràng buộc: JavaScript, không thêm thư viện.
- Kết quả: dae4dae, 893332b.
- Changed: thêm Loading.jsx; LoadingState có thêm shape để chọn khung theo bố cục từng màn; index.css.
- Khác mẫu: không dùng TypeScript, không có nút tạm dừng, màu nâu vàng thay tím hồng.
- Rejected (của Duy với assistant): ngôi sao bốn cánh của mẫu → mũ tốt nghiệp tự vẽ (893332b).
- Đã kiểm tra: giữ API lại rồi chụp mọi màn, 94/94; dữ liệu về nhanh thì khung chờ không nháy.
- Giới hạn: chưa thử dải lụa lúc nhân viên tải ảnh lên; chưa so từng điểm ảnh với demo gốc.

## 3. Rà soát bảo mật và sửa ba lỗi ở đăng nhập, mã e-mail — 28/12/2026
- Người làm: Nguyễn Đức Duy
- Tool: Claude Code (Claude Opus 5.6), skill security-audit (chế độ hướng dẫn, không chạy đủ quy trình audit)
- Request (viết lại đầy đủ):
  > Bối cảnh: main vừa gộp PR #17 và #18, có thêm mã xác minh e-mail, quên mật khẩu và giới hạn đăng
  > nhập sai.
  > Mục tiêu: rà soát bảo mật bản main này, báo lỗi thật kèm chỗ trong code, rồi sửa các lỗi đã duyệt.
  > Yêu cầu: sửa trên nhánh riêng; mỗi thay đổi một commit; chạy đủ gate rồi mở PR để Dự duyệt.
  > Ràng buộc: contract → test đỏ → code; không sửa test cũ; không thêm thư viện; không tự merge.
- Kết quả: c26f321 (contract), 13f798e (test đỏ), 4b18b85, 8c3f99b (code), 1660251 (Vite); PR #19.
- Lỗi tìm thấy và cách sửa:
  1. Sau proxy của Vite, server thấy mọi người cùng một địa chỉ, nên ai cũng có thể nhập sai để khóa đăng
     nhập của người khác → proxy chuyển địa chỉ thật, server chỉ tin proxy trên cùng máy.
  2. Một người có thể xin mã liên tục cho nhiều e-mail và dùng hết lượt gửi mail trong ngày → tối đa 20 mã
     trong 24 giờ cho mỗi địa chỉ mạng, tính chung đăng ký và quên mật khẩu.
  3. Đặt lại mật khẩu trả lời khác nhau khi e-mail có và không có tài khoản → trả lời giống nhau.
  4. Vite 8.3.x có lỗ hổng khi mở dev server ra mạng (GHSA-p4f5-76q4-ffq7) → 8.4.6.
- Changed: docs/api/01-auth.md, docs/api/README.md; app.js, attempts.js, emailCheck.js, routes/auth.js;
  vite.config.js, package-lock.json; thêm limits.test.js.
- Sai và đã sửa: báo cáo đầu của assistant nói lỗi 3 hẹp hơn thực tế; token sai cũng làm lộ e-mail nào có
  tài khoản. Phát hiện khi sửa, gộp phần kiểm tra vào checkCode.
- Assistant tự chọn: con số 20 mã trong 24 giờ; ghi trong PR để Dự xem.
- Rejected: không có.
- Đã kiểm tra: 4 test mới đỏ trước khi sửa; sau khi sửa, test server 155/155, format, lint, build và CI
  xanh; npm audit của client còn 0 lỗi. Trên Vite thật: địa chỉ người gọi được chuyển đúng, địa chỉ giả bị
  bỏ qua; 5 tài khoản demo đăng nhập được, chat realtime kết nối được.
- Đọc `git diff -- server/test`: Duy chưa xác nhận đã đọc (limits.test.js, 4 test mới).
- Giới hạn: người cùng mạng vẫn khóa được tài khoản của nhau 15 phút; cả Wi-Fi trường tính là một địa chỉ;
  nhiều mạng cùng lúc vẫn có thể dùng hết lượt mail; trang đăng ký vẫn cho biết e-mail đã được dùng; bộ đếm
  mất khi server khởi động lại. Chưa kiểm tra cấu hình AWS thật, chưa bấm lại đủ G1–G11.

## 4. Giao diện mới với ảnh thật: trang chủ, khách, quản lý (PR #17) — 25/12/2026
- Ghi ngày 31/12/2026, sau khi làm xong. Prompt của phần này không có trong `brief.md`.
- Người làm: Nguyễn Thành Dự
- Tool: Claude Code (không ghi lại tên model)
- Request (viết lại): web của studio ảnh mà không có ảnh nào; làm lại giao diện bằng ảnh có giấy phép, và cho khách biết bước tiếp theo.
- Kết quả: e25401a … dbeffec; PR #17.
- Changed: trang chủ, header, các màn booking, đăng nhập, tài khoản, quản lý, superadmin; ảnh mẫu đổi sang JPEG (contract 7a916ab, server 737caf4); luật dùng ảnh trong `docs/RULES.md`; `PROTOTYPE.md` mục 7 ghi nguồn ảnh.
- Rejected (của Dự với assistant): băng chuyền gói tự chuyển mỗi 4 giây, có nút tạm dừng (2b5b6cf) → trôi liên tục, không nút, đứng lại khi rê chuột hay chạm (f91a062).
- Sai và đã sửa: ảnh `ky-yeu.jpg` nhìn gần nhận ra khoảng mười khuôn mặt, trái luật ảnh → cắt chỉ còn trời và mũ (bdde70d).
- Đã kiểm tra (theo PR #17): 6 lệnh gate ở máy; 15 trang ở 360 / 768 / 1280; luồng từ trang chủ tới admin thấy yêu cầu.
- Giới hạn: mock PA#3 không có ảnh `.jpg`; ảnh preview trong seed vẫn là hình vẽ.

## 5. Làm lại màn khách và màn quản lý sau khi gộp với giao diện của Duy — 28/12/2026
- Ghi ngày 31/12/2026.
- Người làm: Nguyễn Thành Dự
- Tool: Claude Code (Claude Opus 5.6), sub-agent `front-end`
- Request: `brief.md` PA#6 Prompt 1 và 2.
- Kết quả: 40fc03e, bdb0802, 537fbad, ba1ba6c; PR #18. Prompt được commit trước khi giao: 5bc5804, 7186b18.
- Changed: trang chủ có ảnh gói; chi tiết booking một nút chính; bấm vào ảnh để chọn; màn quản lý có lại banner, ô đếm, thẻ booking; khách và quản lý dùng chung khung chat.
- Sai và đã sửa: gallery tải lỗi bị tính là chưa chọn ảnh, làm mất nút trả 70% (537fbad).
- Rejected: không ghi lại.
- Đã kiểm tra: gate ở máy (theo PR #18).

## 6. AWS: ảnh trên S3, e-mail sau cọc, mã xác minh e-mail — 28/12/2026
- Ghi ngày 31/12/2026.
- Người làm: Nguyễn Thành Dự
- Tool: Claude Code (Claude Opus 5.6)
- Request: `brief.md` PA#6 Prompt 3, 4, 5.
- Kết quả: test đỏ 70cab46, 5da3c62, a98a01f; code efbe835, 99e0e7e, c910a39; Terraform 93210c5; contract 6c26089; PR #18.
- Changed: có `S3_BUCKET` thì ảnh nhân viên tải lên vào bucket riêng tư; cọc xong gửi mail qua SQS → Lambda → SES; đăng ký phải nhập mã Cognito gửi về e-mail. Tắt AWS thì app vẫn chạy.
- Rejected:
  1. Bảng DynamoDB chống gửi mail trùng của assistant: Dự hỏi bảng này để làm gì, sau đó bỏ và dùng hàng đợi FIFO (Prompt 4).
  2. Ý ban đầu của Dự là OTP cho cả đăng nhập; sau trao đổi chỉ bắt buộc khi đăng ký (Prompt 5).
- Phát hiện sau: gửi mã không giới hạn theo địa chỉ mạng; Duy tìm ra khi rà soát bảo mật và sửa ở PR #19 (mục 3).
- Đã kiểm tra: test không gọi AWS thật; đăng ký bằng một địa chỉ Gmail thật (theo PR #18).
- Dependency mới: `@aws-sdk/client-s3`, `@aws-sdk/client-sqs`, cả hai đồng ý.
- Giới hạn: SES ở chế độ thử, chỉ gửi tới địa chỉ đã xác minh.

## 7. Giờ trống, xác nhận một nút, lịch tuần, sửa gói, tài khoản — 28/12/2026
- Ghi ngày 31/12/2026.
- Người làm: Nguyễn Thành Dự
- Tool: Claude Code (Claude Opus 5.6)
- Request: `brief.md` PA#6 Prompt 6 đến 10.
- Kết quả: giờ trống 982b4dd, 7b250e5, a843dbd, e3b6b46; lịch tuần, gói, tài khoản ca80e4b, 0c52d03, 3247280, be24f11; xác nhận một nút b8c8b2f, 5c5ae1c, ff5af26, 3cc261e; mô tả gói 0fdc0a5 … 2cfcfcb; PR #18.
- Rejected (của Dự với assistant):
  1. Form vừa gợi ý giờ trống vừa cho gõ ngày giờ → chỉ chọn từ giờ trống (e3b6b46).
  2. Khách chọn giờ trống rồi studio kiểm tra lại, khách đồng ý lần nữa → quản lý xác nhận bằng một nút, server tự xếp thợ và phòng (ff5af26).
- Sửa test: 3247280 đổi id một tài khoản thử vì trùng `u-khoa` của seed và thêm ca kiểm tra, chung commit với code; không nới assertion nào.
- Phát hiện sau: bộ đếm nhập sai mật khẩu khóa được người khác vì sau proxy mọi người chung một địa chỉ; Duy sửa ở PR #19 (mục 3).
- Đã kiểm tra: 151/151 test server; chạy tay trên Chrome, trả cọc và 70% qua VNPay sandbox (theo PR #18).

## 8. Phiên đăng nhập bằng cookie HttpOnly và refresh token — 28/12/2026
- Ghi ngày 31/12/2026.
- Người làm: Nguyễn Thành Dự
- Tool: Claude Code (Claude Opus 5.6)
- Request: `brief.md` PA#6 Prompt 11 (của Dự) và 12.
- Kết quả: contract 36eb2d1, f3de5b2; test đỏ 3303fa6, feaf4cb; code b9313b0, cdb4f90, 663cd58, 9346877; PR #20.
- Changed: token rời `localStorage` sang cookie `HttpOnly`; access token 15 phút; refresh token đổi mới mỗi lần dùng, dùng lại token cũ thì hủy phiên; đăng xuất hủy phiên ở server.
- Rejected: assistant cho rằng refresh token chưa đáng làm với web cỡ này; Dự yêu cầu làm đủ (Prompt 12).
- Sửa test: feaf4cb đổi tên cookie và thời hạn trong `session-cookie.test.js` theo contract mới; 663cd58 viết lại cách gọi request trong `refresh-token.test.js`, chung commit với code và message không nói tới. Không assertion nào bị nới.
- Đã kiểm tra: 182/182 test server; Chrome tự động: gia hạn phiên, nhiều tab, dùng lại token cũ (theo PR #20).
- Giới hạn: hai vai trò trên cùng trình duyệt phải dùng thêm cửa sổ ẩn danh.

## 9. Chống hai người cùng trả cọc một giờ, trả thử sandbox, hai lỗi server — 28/12/2026
- Ghi ngày 31/12/2026.
- Người làm: Nguyễn Thành Dự
- Tool: Claude Code (Claude Opus 5.6)
- Request: `brief.md` PA#6 Prompt 13 đến 16.
- Kết quả: kiểm tra lúc bấm cọc fb155ab, 4fed1fc, 06dfec4; cảnh báo c133625, b3b8a3b, dc1b5b4; mỗi lúc một người trả d42fc69, 0ad535c, e35d242; hỏi trước khi mở lại 7338e1a; lỗi server 68ad490, 9c97324; f570135, 5a57cdc; PR #20.
- Rejected (của Dự với assistant):
  1. Chỉ kiểm tra lịch khi tiền về → kiểm tra ngay lúc bấm Đặt cọc (06dfec4), vẫn kiểm tra lại khi tiền về (R4).
  2. Chỉ cảnh báo có người khác đang trả (dc1b5b4) → mỗi giờ một người trả, tối đa 15 phút (e35d242).
- Sai và đã sửa: e35d242 tự mở lại trang VNPay của giao dịch đang chờ. Trả thử trên sandbox thấy VNPay đóng trang ở tab kia, và nếu tab kia đã nhập thẻ thì không tab nào trả được → web hỏi khách trước (7338e1a). Test không bắt được vì test tự ký kết quả, không gọi VNPay.
- Sửa test: 0ad535c thay các test của phần cảnh báo, vì phần đó bị bỏ.
- Đã kiểm tra: 182/182 test server; trả cọc GS-1022 trên VNPay sandbox, assistant thao tác và Dự cho phép trước (`checks/pa6-vnpay-sandbox.md`).
- Giới hạn: không có IPN; khách nhập thẻ rồi bỏ đi phải chờ hết 15 phút.
- Đọc `git diff -- server/test`: Dự chưa xác nhận đã đọc (các test ở mục 6 đến 9).

## 10. Khoản cọc bị giữ, sửa lỗi giao diện và chat trực tiếp — 27/12/2026
- Người làm: Nguyễn Đức Duy
- Tool: Claude Code (Claude Opus 5.6), 4 subagent (2 chạy kịch bản, 1 soi giao diện 3 độ rộng, 1 tìm hiểu UX)
- Request (viết lại đầy đủ):
  > Bối cảnh: GradStudio đã nộp PA#5; cần tìm lỗi và nâng giao diện cho PA#6.
  > Mục tiêu: test mọi tính năng và mọi màn theo kịch bản, tự chụp và nhận xét màn hình, tìm UX phù hợp với
  > app đặt lịch studio, rồi sửa hết lỗi tìm được, kể cả lỗi server.
  > Yêu cầu: lên plan trước; chia cho nhiều agent; lỗi server thì sửa contract, viết test đỏ, rồi mới sửa code;
  > thêm hiệu ứng khi bấm nút và các cải tiến UX cần thiết; chuyển chat sang WebSocket để tin nhắn, đề xuất và
  > booking hiện ngay ở cả hai bên; quay video demo.
  > Ràng buộc: không đụng bản PA#5 đã nộp; làm trên nhánh riêng; chỉ dùng VNPay sandbox; không push hay merge.
- Kết quả: 23 commit (fab9da7 … 0c4f84e), nhánh pa6-ui-ux; vào main qua PR #18.
- Changed: contract 03, 05, 06 (fab9da7); 10 test đỏ (e9430d4); server giữ và dùng lại tiền cọc, chỉ đưa link file
  khi đã trả đủ, mở lại hội thoại khi có yêu cầu mới (a340149); sửa lỗi client (900526e … aa8635f); hiệu ứng nút và
  cải tiến UX (064fe4f … ba977ff); chat trực tiếp: contract (49b70bd), 4 test đỏ (515e9b4), server thêm gói ws
  (1140d61), client (0c4f84e).
- Sai và đã sửa:
  1. Trang kết quả mới ghi "Đã nhận tiền" cạnh nhãn "Thất bại"; thấy khi xem ảnh chụp, bỏ nhãn (900526e).
  2. Header ở 768 sửa lần đầu vẫn rớt hàng với tên dài; phép đo báo 117px, sửa trước khi commit (67aa8b3).
- Rejected: không ghi lại lần nào.
- Đã kiểm tra: test server 97/97; contract-check 11 file 0 lỗi (chạy trước phần UX và chat, chưa chạy lại lúc đó);
  cùng bộ kiểm tra trình duyệt cho PA#5 2/24 và PA#6 24/24; giao diện 3 độ rộng 24/27; cải tiến UX 18/18; chat trực
  tiếp 13/13; trả 70% qua VNPay sandbox.
- Đọc `git diff -- server/test`: Duy chưa xác nhận đã đọc (pa6-fixes.test.js 10 test, realtime.test.js 4 test).
- Giới hạn: chưa có người soát độc lập; chưa thử trình đọc màn hình, Safari, Firefox và điện thoại thật.

## 11. Booking tự cập nhật, bốn chỗ vướng về UX và CI chặn làm yếu test — 29/12/2026
- Người làm: Nguyễn Đức Duy
- Tool: Claude Code (Claude Opus 5.6), có dùng sub agent (không ghi lại số lượng)
- Request (viết lại đầy đủ):
  > Bối cảnh: main đã gộp PR #19 và #20; đi hết F1–F11 vẫn còn vài chỗ vướng, và luật cấm sửa test để pass chưa có
  > gì kiểm tra.
  > Mục tiêu: làm nốt các việc còn lại nằm ngoài bảng phân công của nhóm, chia cho sub agent để làm song song.
  > Yêu cầu: sửa bốn chỗ vướng về UX; thêm vào CI một bước chặn việc làm yếu test; cập nhật tài liệu theo code hiện
  > tại; admin gửi đề xuất thì hội thoại chuyển khỏi "Chưa trả lời".
  > Ràng buộc: contract → test đỏ → code; không sửa CLAUDE.md khi nhóm chưa đồng ý; mở PR để Dự duyệt.
- Kết quả: 17 commit (831e75e … 1c65e08), PR #21, CI xanh (run 52487162770). Dự duyệt và merge ngày 31/12 (f03ccb9).
- Changed:
  1. CI: bước "Tests not weakened", tools/test-guard.mjs (831e75e).
  2. Tài liệu: FRONTEND.md (af540a7), BACKEND.md (3bee11d), HARNESS.md mục 8 (36f199e).
  3. Trang tài khoản và các màn booking tự cập nhật, không cần F5: contract (5e770b6), test đỏ (cc82c2f), server
     (392266e), client (22cff22).
  4. Yêu cầu đầu tiên đặt tên cho hội thoại: contract (53f69cf), test đỏ (334296e), server (897f174).
  5. "Xem và chọn ảnh" chỉ hiện khi studio đã tải ảnh (8d23527); ô giá gói nhận "2.000.000" (cc6998d).
  6. Đề xuất chuyển hội thoại sang "Đang tư vấn": contract (c423f92), test đỏ (c3c4cbe), server (b117e5c). Câu "Đã gửi
     yêu cầu" mất đi khi studio đã trả lời (1c65e08).
- Sai và đã sửa: commit đỏ cc82c2f đổi một dòng import có sẵn mà lúc đầu thiếu dòng Test-change;
  viết lại message trước khi push.
- Rejected: không ghi lại lần nào.
- Đã kiểm tra: test server 187/187 (5 test mới, commit trước code), format, lint, build. Gate mới thử trên bản clone
  tạm: 6 ca hợp lệ xanh, 12 ca vi phạm đỏ. Trình duyệt thật: trọn luồng tới "Hoàn thành", trả cọc và 70% qua VNPay
  sandbox.
- Đọc `git diff -- server/test`: Duy chưa xác nhận đã đọc (5 test mới). Test cũ chỉ đổi một dòng import, có dòng Test-change trong cc82c2f.
- Giới hạn: gate mới chưa đỏ lần nào trên CI; không bắt được test mới viết yếu, hay dòng Test-change do assistant tự
  ghi. Lúc mở PR, giờ mở cửa (F11) chưa dùng khi kiểm tra trùng. Màn chọn ảnh, việc của nhân viên và lịch tuần vẫn cần
  F5. Chưa xem các màn vừa sửa ở 360 và 768.

## 12. Giờ mở cửa do superadmin đặt có tác dụng thật (F11) — 31/12/2026
- Người làm: Nguyễn Đức Duy
- Tool: Claude Code (Claude Opus 5.6)
- Request (viết lại đầy đủ):
  > Bối cảnh: superadmin lưu được giờ mở cửa ở màn Cài đặt nhưng kiểm tra lịch vẫn dùng 08:00–20:00 viết cứng, nên
  > F11 chưa đủ. docs/RULES.md dòng 76 còn ghi web gửi header Authorization, trong khi đã chuyển sang cookie.
  > Mục tiêu: mọi kiểm tra giờ dùng giờ đang lưu; tài liệu đúng với code.
  > Yêu cầu: sửa contract 03, 04 trước; viết test đỏ; rồi mới sửa server và client; kiểm tra trên trình duyệt; sửa
  > RULES.md dòng 76.
  > Ràng buộc: không sửa seed hay test cũ để pass; booking đã có giữ nguyên giờ; làm trên nhánh riêng.
- Kết quả: 6 commit (a3c648d … bb9435c), nhánh pa6-f11. PR #22, CI xanh. Dự duyệt và merge ngày 31/12 (8c12e31).
- Changed: contract 03, 04 và GET /api/opening-hours (a3c648d); 6 test, 5 đỏ trước khi sửa (d47f07c); server đọc giờ
  từ bảng settings (62f76b7); client bỏ giờ viết cứng (5aec4d3); RULES.md (ca30ed7); LAYOUT.md (bb9435c).
- Sai và đã sửa: hai test mới đọc sai tên trường trong câu trả lời, sửa trước khi commit; chú thích "Full hours only:"
  làm test-guard báo đỏ, sửa chữ, không nới gate.
- Rejected: không ghi lại lần nào.
- Đã kiểm tra: test server 193/193; contract-check 02, 03, 04, 05, 10 không lỗi; format, lint, build; trình duyệt thật
  với giờ 10:00–19:00 ở vai trò superadmin, admin, khách.
- Đọc `git diff -- server/test`: Duy chưa xác nhận đã đọc (opening-hours.test.js, 6 test mới).
- Giới hạn: một giờ mở cửa cho mọi ngày trong tuần; trang đang mở sẵn chỉ thấy giờ mới sau khi chuyển trang.

Đính chính 02/01/2027: Duy đã đọc `register.test.js`, `limits.test.js`, `pa6-fixes.test.js`, `realtime.test.js`,
`opening-hours.test.js` và 5 test mới của PR #21 (mục 1, 3, 10, 11, 12).
