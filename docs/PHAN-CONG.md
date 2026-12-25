# PA#5 — Phân chia công việc (Harness and AI dossier)

**Nhóm:** Nguyễn Đức Duy (24120294) · Nguyễn Thành Dự (24120288)
**Repo:** https://github.com/DucDuyNguyen15-IT/ProjectWeb
**Hạn nộp:** 22:00 thứ Tư 30/12/2026 (mốc 23/12 trong đề không còn áp dụng). Nhóm nộp trước 20:00. Tên file `24120288-24120294_<tổng điểm>.zip`.
**Đề:** `PA5-rubric-harness-and-ai-dossier.pdf` (giữ ở máy, không commit). Bảng phân công PA#4 vẫn còn trong lịch sử git.

---

## 1. Hiện trạng (25/12)

| # | Tiêu chí | Điểm | Đã có | Còn thiếu | Người lo chính |
|---|---|---|---|---|---|
| 1 | File luật và cách nó thay đổi | 15 | `CLAUDE.md`, 6 commit từ 04/11 | Dài khoảng 2.500 từ, đề yêu cầu đọc xong trong 2 phút | Duy |
| 2 | Gates chạy được và có thể đỏ | 25 | `npm test` trong `server/` | Formatter, linter, CI | Dự |
| 3 | Self-review | 25 | Lỗi thật ở PA#2–PA#4, có commit sửa | Viết lại thành incident | Cả hai |
| 4 | `AI-LOG.md` cả dự án | 20 | Đủ PA#2–PA#4, cả hai đều có mục | Mục PA#5 | Cả hai |
| 5 | Human gates | 10 | Never list, `.env.example` | Danh sách bước do người làm, một việc không giao AI kèm mục `Tool: none` | Duy |
| 6 | Lịch sử commit của harness | 5 | Commit tách theo phần | Giữ mỗi phần một commit | Cả hai |

Repo chưa từng có CI, nên không có run từ các milestone trước. Ghi thật điều này trong `HARNESS.md` và khi tự chấm tiêu chí 2, không dựng lại lịch sử.

## 2. Cần chốt trước khi làm (cả hai)

- [ ] Đồng ý thêm **ESLint** và **Prettier** vào `devDependencies` của `client/` và `server/` (luật dự án: hỏi nhóm trước khi thêm dependency).
- [ ] Đồng ý rút gọn `CLAUDE.md` (luật dự án: không sửa file này nếu nhóm chưa đồng ý).

## 3. Việc của Dự: gates và CI

| Hạn | Việc |
|---|---|
| 26/12 | Thêm ESLint và Prettier cho `client/` và `server/`, mỗi gate một commit, mỗi gate một lệnh |
| 26/12 | `.github/workflows/`: format check, lint, test (PostgreSQL 17), build, chạy ở mọi push, cùng lệnh với `HARNESS.md`. Push **trước khi** sửa code: nếu code chưa đạt thì có run đỏ thật, rồi commit sửa cho xanh |
| 28/12 | `HARNESS.md` mục 2 (gates: lệnh, nơi chạy, commit thêm vào, một lần đỏ) và mục 3 (cách chạy từ bản clone sạch, link Actions) |
| 28/12 | `HARNESS.md` mục 5: incident PA#3 (`c9aaca0`, `77a07f0`) và một incident từ CI nếu có |
| 29/12 | Chụp `checks/ci-runs.png`, soát phần của Duy |

## 4. Việc của Duy: file luật và human gates

| Hạn | Việc |
|---|---|
| 26/12 | Bật branch protection cho `main` (Dự chỉ có quyền write) |
| 27/12 | Rút gọn `CLAUDE.md`, chuyển chi tiết sang `docs/`, thêm lệnh gate và luật rút ra từ incident. Mỗi thay đổi một commit |
| 28/12 | `HARNESS.md` mục 1 (team), 4 (timeline của file luật, ít nhất 2 dòng dẫn về incident hoặc AI-LOG), 6 (human gates) |
| 28/12 | `HARNESS.md` mục 5: incident PA#2 (`1230ab1`, W3C checker bắt được) và PA#4 (`fa19cd2`, `npm test` bắt được) |
| 29/12 | Clone sạch, chạy mọi gate theo đúng mục 3 của Dự, báo chỗ nào thiếu |

## 5. Việc chung

| Hạn | Người | Việc |
|---|---|---|
| Ngay hôm làm | Cả hai | Tự ghi mục của mình dưới `## PA#5` trong `AI-LOG.md` (Changed, Rejected cụ thể). Việc không dùng AI ghi `Tool: none` |
| 29/12 | Cả hai | `HARNESS.md` mục 7 (gate sẽ dựng đầu tiên ở dự án sau) và `SELF_ASSESSMENT_REPORT.md` |
| 30/12 | Duy | Chạy gate trên bản clone sạch của commit code cuối, lưu `checks/gates-final.txt` (ghi rõ hash đã chạy), commit, `git tag final`, push tag, nén zip, nộp trước 20:00 |
| 30/12 | Dự | Checkout `final` trong thư mục mới, chạy lại gate, kiểm tra zip trước khi nộp |

**Phụ thuộc:** Dự format toàn bộ code trong một commit riêng ngày 26/12; Duy không sửa code trong lúc đó. Duy thêm lệnh gate vào `CLAUDE.md` sau khi gate của Dự đã được push.

## 6. Cần tránh

- Không tắt rule, `.skip` test, nới assertion hay dùng `eslint-disable` để CI xanh: tiêu chí 2 bị hạ một bậc. Nếu thật sự cần nới, ghi lý do trong commit.
- Không sửa mục AI-LOG cũ. Đính chính bằng một dòng mới có ngày.
- Không chia lại hay viết lại lịch sử commit. Ai làm thì người đó commit trên máy mình.
- Không trộn thay đổi của harness vào commit tính năng.

## 7. Trước khi nén zip

- [ ] Mọi lệnh gate trong `HARNESS.md` chạy được trên bản clone sạch của `final`, kết quả khớp `checks/gates-final.txt`
- [ ] Mọi commit được nhắc trong `HARNESS.md` đều tồn tại và đúng nội dung đã ghi
- [ ] Có `HARNESS.md` (đủ 7 mục), `CLAUDE.md`, `AI-LOG.md`, `checks/ci-runs.png`, `SELF_ASSESSMENT_REPORT.md`
- [ ] Zip có `.git` và tag `final`; không có `node_modules/`, `server/.env`, `server/marking.env`
- [ ] Tổng điểm trong `SELF_ASSESSMENT_REPORT.md` trùng với số trong tên file zip
- [ ] Nộp từ tài khoản `<MSSV>@student.hcmus.edu.vn`
