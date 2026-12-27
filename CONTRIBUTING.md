# Hướng dẫn đóng góp

Tài liệu này quy định cách nhóm làm việc chung trên repo: đặt tên nhánh, viết commit, mở và review pull request, phân chia chủ file, đồng bộ thông tin. Quy ước áp dụng cho toàn bộ `backend/`, `frontend/`, `docs/` và `tests/`.

- **Phiên bản:** 1.0, ban hành chính thức 27/12/2026. Thay cho bản thống nhất trong buổi họp 07/10/2026.
- **Người duyệt:** Trường Sơn (FE Lead, chỉ huy giai đoạn hoàn thiện) và Triển (BE Lead).
- **Sửa đổi:** mở PR sửa file này, cần cả hai người duyệt đồng ý.

## Mục lục

- [1. Người đóng góp](#1-người-đóng-góp)
  - [1.1 Thành viên và phần phụ trách](#11-thành-viên-và-phần-phụ-trách)
  - [1.2 Cặp review chéo](#12-cặp-review-chéo)
- [2. Bắt đầu đóng góp](#2-bắt-đầu-đóng-góp)
  - [2.1 Chuẩn bị máy](#21-chuẩn-bị-máy)
  - [2.2 Quy trình một task](#22-quy-trình-một-task)
- [3. Nhánh](#3-nhánh)
  - [3.1 Các loại nhánh](#31-các-loại-nhánh)
  - [3.2 Đặt tên nhánh](#32-đặt-tên-nhánh)
  - [3.3 Quy tắc dùng nhánh](#33-quy-tắc-dùng-nhánh)
- [4. Commit](#4-commit)
  - [4.1 Định dạng](#41-định-dạng)
  - [4.2 Ví dụ](#42-ví-dụ)
  - [4.3 Kiểm tra tự động trước khi commit](#43-kiểm-tra-tự-động-trước-khi-commit)
- [5. Pull request](#5-pull-request)
  - [5.1 Mở PR](#51-mở-pr)
  - [5.2 Review](#52-review)
  - [5.3 Merge](#53-merge)
  - [5.4 Sau khi merge](#54-sau-khi-merge)
- [6. Thay đổi hợp đồng API](#6-thay-đổi-hợp-đồng-api)
- [7. Chủ file](#7-chủ-file)
- [8. Đồng bộ thông tin](#8-đồng-bộ-thông-tin)
  - [8.1 Nguyên tắc](#81-nguyên-tắc)
  - [8.2 Thứ tự ưu tiên tài liệu](#82-thứ-tự-ưu-tiên-tài-liệu)
  - [8.3 Xử lý mâu thuẫn](#83-xử-lý-mâu-thuẫn)
- [9. Làm việc với Claude Code](#9-làm-việc-với-claude-code)
- [10. Những điều không bao giờ làm](#10-những-điều-không-bao-giờ-làm)

---

## 1. Người đóng góp

### 1.1 Thành viên và phần phụ trách

| Thành viên | Vai trò | Đóng góp chính |
| --- | --- | --- |
| **Trường Sơn** | FE Lead | Kiến trúc frontend (router, guard, API client, query key); luồng hội viên, mua gói, lịch PT; rút gọn hệ thống còn 20 UC; sơ đồ tuần tự, sơ đồ trạng thái, ảnh màn hình, README |
| **Triển** | BE Lead | Hợp đồng API (`openapi.yaml`); xác thực, đơn hàng, thanh toán, lịch PT; seed demo, `INSTALL.md`, CI backend |
| **Hồng Anh** | BE | Cơ sở dữ liệu, migration; gói tập, hội viên, PT, check-in; tác vụ tự động; mã lỗi |
| **Thanh Bằng** | FE | Giao diện chung (theme, component dùng chung); màn quầy và màn quản trị |
| **Huy Trường** | PM | Phạm vi, use case, tiêu chí chấp nhận; kịch bản kiểm thử; báo cáo đồ án |

Phạm vi chi tiết của từng vai trò: [`docs/team/roles/`](docs/team/roles/).

### 1.2 Cặp review chéo

| Phần | Người viết | Người review |
| --- | --- | --- |
| Backend | Triển ↔ Hồng Anh | Người còn lại trong cặp |
| Frontend | Sơn ↔ Bằng | Người còn lại trong cặp |
| `docs/api/openapi.yaml` | Triển | Triển duyệt, Sơn phải được báo |
| `docs/spec/`, `tests/` | Huy Trường | Người có phần bị ảnh hưởng |

---

## 2. Bắt đầu đóng góp

### 2.1 Chuẩn bị máy

1. Cài Node.js 20, Git, Docker Desktop (hoặc PostgreSQL 16). Hướng dẫn đầy đủ: [`INSTALL.md`](INSTALL.md).
2. Clone repo và chuyển sang `develop`:
   ```powershell
   git clone https://github.com/neirt1712/gym-management-system.git
   cd gym-management-system
   git checkout develop
   ```
3. Chạy `npm install` trong `frontend/`. Người làm backend chạy thêm `npm install` trong `backend/`. Bước này bật kiểm tra tự động trước khi commit (mục 4.3).
4. Tạo `backend/.env` và `frontend/.env.local` từ file mẫu `.env.example`. Không commit hai file này.

### 2.2 Quy trình một task

1. Lấy `develop` mới nhất: `git checkout develop`, `git pull origin develop`.
2. Tạo nhánh mới theo mục 3.2.
3. Làm nhỏ: một task, một nhánh, một PR.
4. Trước khi mở PR, chạy đủ `lint`, `typecheck`, `test`, `build` của phần mình sửa.
5. Mở PR vào `develop` (mục 5).
6. Merge xong thì cập nhật `docs/handoff/STATUS.md` và báo người liên quan.

Định nghĩa "sẵn sàng làm" và "đã xong": [`docs/process/dor-dod.md`](docs/process/dor-dod.md).

---

## 3. Nhánh

### 3.1 Các loại nhánh

| Nhánh | Dùng cho | Ai merge vào |
| --- | --- | --- |
| `main` | Bản nộp và bản demo. Chỉ nhận merge từ `develop` khi đã chạy thử ổn | Sơn hoặc Triển |
| `develop` | Nhánh tích hợp, luôn chạy được | Qua PR, sau 1 review và CI xanh |
| `<ten>w<tuan>-<mo-ta>` | Một task: tính năng, sửa lỗi, cấu hình, tài liệu | Người làm task, qua PR |

### 3.2 Đặt tên nhánh

```
<ten>w<tuan>-<mo-ta>
```

- `<ten>`: tên viết tắt không dấu, mỗi người dùng cố định một tên: `tson`, `trien`, `honganh`, `tbang`, `htruong`.
- `<tuan>`: số tuần dự án, tuần 1 bắt đầu Thứ Hai 05/10/2026.
- `<mo-ta>`: vài chữ nói nhánh làm gì. Task gắn UC thì mở đầu bằng mã UC (`uc15-…`); sửa lỗi thì mở đầu bằng `fix-`.
- Viết thường, không dấu, nối bằng gạch ngang.

Ví dụ: `tsonw11-rut-gon-20uc`, `trienw11-openapi-030`, `tsonw12-so-do-tuan-tu`.

### 3.3 Quy tắc dùng nhánh

- Luôn tách nhánh từ `develop` mới nhất.
- Không commit thẳng lên `main` hay `develop`.
- Không `push --force` lên nhánh người khác đang dùng.
- Nhánh nên sống tối đa khoảng 3 ngày. Lâu hơn thì chia nhỏ task.
- Nhánh tụt xa `develop` thì merge `develop` vào nhánh của mình rồi mới mở PR.

---

## 4. Commit

### 4.1 Định dạng

Theo [Conventional Commits](https://www.conventionalcommits.org):

```
<type>(<phạm vi>): <UCxx> <mô tả ngắn tiếng Việt>
```

| Phần | Giá trị |
| --- | --- |
| `type` | `feat`, `fix`, `refactor`, `test`, `docs`, `chore`, `style`, `perf` |
| `phạm vi` | `fe`, `be`, `db`, `api` (openapi.yaml), `docs`, `design`, `ci`, `test` |
| `UCxx` | Mã use case trong bản 20 UC (UC01–UC20); bỏ trống nếu không gắn UC |

- Mỗi commit phải build được.
- Không commit `.env`, khóa, token hay thư mục build (`dist/`, `node_modules/`).

### 4.2 Ví dụ

- `feat(fe): UC15 đặt lịch PT`
- `fix(be): UC18 chỉ xác nhận buổi tập sau giờ kết thúc`
- `docs(api): UC08 thêm mã lỗi CASH_AMOUNT_MISMATCH`
- `docs(design): vẽ lại 5 sơ đồ trạng thái đen trắng`

### 4.3 Kiểm tra tự động trước khi commit

husky và lint-staged chạy Prettier và ESLint trên các file đã stage:

- Hook nằm ở `.husky/pre-commit`, luôn kiểm file trong `frontend/`.
- Commit có file trong `backend/` thì kiểm thêm phần backend. Commit chỉ có `docs/` đi qua bình thường.
- Không dùng `--no-verify` để bỏ qua bước này.

---

## 5. Pull request

### 5.1 Mở PR

1. Base là `develop`. Riêng PR đưa bản nộp lên thì base là `main` và compare là `develop`.
2. Điền đúng mẫu [`.github/PULL_REQUEST_TEMPLATE.md`](.github/PULL_REQUEST_TEMPLATE.md): đã làm gì, mã UC, cách kiểm tra, kết quả lệnh thật.
3. Tiêu đề PR viết theo quy ước commit.

### 5.2 Review

- **Bắt buộc 1 review** theo cặp ở mục 1.2.
- **CI phải xanh:** GitHub Actions chạy lint, typecheck, test, build cho cả backend (có test e2e với PostgreSQL) và frontend.
- Người review trả lời trong 24 giờ làm việc. Quá hạn thì nhắc trong nhóm chat.
- Góp ý ghi rõ là "chặn merge" hay "góp ý nhỏ".

### 5.3 Merge

- Chọn **Create a merge commit**.
- Sau khi merge thì xóa nhánh trên GitHub.
- Đưa `develop` lên `main` chỉ sau khi đã chạy thử theo [`docs/handoff/kich-ban-demo.md`](docs/handoff/kich-ban-demo.md) và không còn lỗi chặn.

### 5.4 Sau khi merge

- Cập nhật dòng của mình trong [`docs/handoff/STATUS.md`](docs/handoff/STATUS.md).
- Đổi hợp đồng API thì cập nhật [`docs/handoff/CONTRACT_STATUS.md`](docs/handoff/CONTRACT_STATUS.md).
- Báo Huy Trường để kiểm thử, và báo người khác nếu họ phụ thuộc vào phần vừa merge.

---

## 6. Thay đổi hợp đồng API

Dự án làm theo kiểu contract-first: hợp đồng đi trước, code đi sau.

1. Ai thấy API lệch với nhu cầu thì tạo yêu cầu thay đổi (CR) trong [`docs/handoff/api-change-requests/`](docs/handoff/api-change-requests/).
2. Triển duyệt CR, sửa `docs/api/openapi.yaml` và ghi vào `docs/api/CHANGELOG.md`.
3. Backend cài đặt theo hợp đồng mới.
4. Frontend chạy `npm run gen:api` để sinh lại kiểu dữ liệu, rồi chạy `npm run typecheck` để thấy chỗ cần sửa.

Không code theo CR chưa duyệt. Không tự thêm endpoint, field hay mã lỗi chưa có trong hợp đồng.

---

## 7. Chủ file

Muốn sửa file của người khác: nhờ chủ file, hoặc mở PR rồi gắn chủ file vào review.

| File hoặc thư mục | Chủ |
| --- | --- |
| `docs/spec/*` | Huy Trường, sửa sau khi nhóm đồng ý |
| `docs/handoff/rut-gon-20uc.md` | Sơn |
| `docs/api/openapi.yaml`, `docs/api/CHANGELOG.md`, `docs/plan/be-plan.md` | Triển |
| `docs/api/error-codes.md`, `backend/prisma/` | Hồng Anh và Triển |
| `docs/plan/fe-plan.md`, `docs/design/fe-*.md`, `docs/design/so-do/`, `docs/design/anh-man-hinh/`, `docs/reports/` | Sơn |
| `frontend/src/theme/`, `frontend/src/components/` | Bằng |
| `docs/process/dor-dod.md`, `tests/` | Huy Trường |
| `docs/handoff/OPEN_QUESTIONS.md` | Ai cũng thêm câu hỏi; người được hỏi trả lời; Huy Trường quản lý |
| `docs/handoff/STATUS.md` | Mỗi người sửa dòng của mình |
| `README.md`, `CONTRIBUTING.md`, ADR 0002 | Sơn và Triển |

---

## 8. Đồng bộ thông tin

### 8.1 Nguyên tắc

1. **Repo (nhánh `develop`) là nguồn sự thật duy nhất.** Điều gì chưa vào repo qua PR thì chưa chốt, kể cả đã nói trong chat hay trên Claude web.
2. **Lấy code mới trước khi làm.** Mỗi ngày bắt đầu bằng `git pull origin develop`.
3. **Ai chốt câu hỏi thì báo người bị ảnh hưởng.** Xem cột "Ảnh hưởng ai" trong `docs/handoff/OPEN_QUESTIONS.md`.
4. **Người mới không cần đọc lịch sử chat.** Đọc `README.md`, `docs/handoff/STATUS.md`, `docs/handoff/OPEN_QUESTIONS.md` và file vai trò của mình.

### 8.2 Thứ tự ưu tiên tài liệu

Khi hai nguồn nói khác nhau, nguồn đứng trước thắng:

1. Phạm vi bản 20 UC: [`docs/handoff/rut-gon-20uc.md`](docs/handoff/rut-gon-20uc.md).
2. Spec gốc và quyết định nghiệp vụ: `docs/spec/` (phần không bị bản 20 UC thay thế).
3. Kế hoạch: `docs/plan/`.
4. Hợp đồng API: `docs/api/openapi.yaml`, `docs/api/error-codes.md`.
5. Code.

Chat và Claude web chỉ là đề xuất, đứng sau tất cả.

### 8.3 Xử lý mâu thuẫn

| Tình huống | Ai thắng | Cách xử lý |
| --- | --- | --- |
| Báo "xong" nhưng repo không có PR, commit hay file | Repo | Ghi "cần xác nhận", hỏi lại người đó |
| Muốn đổi điều đã chốt trong `OPEN_QUESTIONS.md` | Điều đã chốt | Mở câu hỏi mới; không ghi đè lặng lẽ |
| Đề xuất trái phạm vi hoặc ngoài phạm vi | Tài liệu phạm vi | Bỏ; muốn đổi thì sửa tài liệu phạm vi qua PR trước |
| Nhắc tới API, field, mã lỗi không có trong tài liệu | `openapi.yaml` | Bỏ; cần thật thì tạo CR (mục 6) |
| Hai người cùng sửa một file, PR báo xung đột | Chủ file | Giữ cả hai thay đổi khi được; chủ file quyết chỗ không chắc |
| Thông tin cũ từ tuần trước | Repo hiện tại | Lấy bản mới từ repo rồi hỏi lại |

---

## 9. Làm việc với Claude Code

Nhóm dùng Claude Code. Quy ước chung nằm ở [`CLAUDE.md`](CLAUDE.md). Mỗi người khai vai trò trong `CLAUDE.local.md` (không commit); mẫu cho từng người ở [`docs/team/claude-local/`](docs/team/claude-local/).

- Bắt đầu task bằng `/team-start`, kết thúc bằng `/team-finish`.
- Bàn giao cho người khác: `/team-handoff`. Cần đổi API: `/team-api-cr`.
- Đổi sang task khác thì gõ `/clear`.
- Claude Code không được push. Người làm tự push bằng `git push` hoặc nút **Push origin** trong GitHub Desktop.
- Báo kết quả lệnh thật. Lệnh chưa chạy thì phải nói rõ là chưa chạy.

---

## 10. Những điều không bao giờ làm

- Commit hay chia sẻ file `.env`, khóa, mật khẩu, token.
- `push --force` lên nhánh chung, hoặc commit thẳng lên `main`, `develop`.
- Tắt lint, bỏ test hay dùng `--no-verify` để cho qua.
- Xóa hàng loạt file hay dữ liệu của người khác.
- Thêm thư viện, đổi cấu trúc thư mục hay cấu hình build mà không báo trước cho nhóm.
- Tự làm tính năng ngoài phạm vi: nâng cấp gói, mã giảm giá, điểm thưởng, hoàn tiền, SMS, hóa đơn điện tử, đánh giá PT.
