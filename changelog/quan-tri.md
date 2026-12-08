# Nhật ký — Quản trị (quy trình, ma trận, eForm, DMDC, thông báo, trình ký) (`quan-tri`)

> Mỗi PR một mục, mới nhất trên cùng: `## YYYY-MM-DD — <việc> (#PR)` + 2–5 gạch đầu dòng (màn, thay đổi, nguồn, điểm treo mới).
> Lịch sử trước T77: [lich-su-chung.md](lich-su-chung.md).

## 2026-12-08 — Quản trị quy trình thành phân hệ dùng chung (khung `qt`)

- Người dùng chọn "chuyển hẳn" như Quản lý thông báo: thẻ **Quản trị quy trình** ở SCR-101 (`js/phan-he.js`), khung `qt` (`js/qt-chung.js`). Menu: Quản lý quy trình, Danh mục nghiệp vụ, Thử chọn quy trình, Ma trận hành động, Giám sát tiến trình, Phân hệ đăng ký. Bỏ nhóm Quản lý quy trình khỏi menu ĐTMS; route cũ `#/quy-trinh…`, `#/ma-tran…`, `#/giam-sat-tien-trinh` chuyển sang `#/qt/…`.
- Màn mới SCR-QT-01 / 02 Danh mục nghiệp vụ (khoá phân hệ + mã, biến ngữ cảnh, quy tắc chọn quy trình bằng điều kiện FEEL, ưu tiên, hiệu lực từ, ghim phiên bản, lịch sử thay đổi), SCR-QT-03 Thử chọn quy trình (yêu cầu / phản hồi `POST /resolve`, xét từng quy tắc, nhật ký), SCR-QT-04 Phân hệ đăng ký (tenant Camunda, client gọi API).
- SCR-41 / 48 thêm cột + lọc Phân hệ; dữ liệu mẫu thêm 23 quy trình KHCN (RD01–RD09, RD02.01 thí điểm Khối 1, RD02.02 có v2) và 5 hồ sơ KHCN ở Giám sát. Ma trận chỉ liệt kê quy trình có sơ đồ trong bản xem.
- Nguồn: thiết kế `docs/quy-trinh-chung/thiet-ke-service-quy-trinh.md` (cds-vht, 08/12). Điểm treo mới P-QT-03…09 (kiến trúc, mã quyền, phạm vi, mã KHCN, RD08, quy trình dùng chung, phê duyệt quy tắc).
- Tệp dùng chung: `index.html` (nạp `qt-chung.js`), `js/phan-he.js` (thẻ), `js/screens.js` (`backOf` nhận `qt/giam-sat-tien-trinh`), `modules.json` + CODEOWNERS. e2e mới `quy-trinh-dung-chung`; sửa spec cũ theo route mới.

## 2026-12-01 — Mẫu thông báo: Phân hệ → Kênh → Sự kiện; một mẫu Đang hoạt động mỗi Kênh + Sự kiện

- Tạo mới chọn Phân hệ → Kênh → Sự kiện (người dùng 01/12): Kênh là ba kênh Email, In-app, SMS; Sự kiện không cho chọn đến khi chọn Kênh, liệt kê sự kiện Đang hoạt động của phân hệ có bật kênh (enabled_channels), dòng đã có mẫu đang hoạt động ghi "(đang dùng mẫu …)". Mã vẫn tự điền <SỰ KIỆN>_<KÊNH>.
- Mỗi (phân hệ, sự kiện, kênh) chỉ một mẫu Đang hoạt động: tạo khi đã có mẫu đang hoạt động → mẫu mới lưu Dừng hoạt động, báo mã đang hoạt động; kích hoạt lại khi đã có mẫu khác đang hoạt động → không cho, nêu mã cần dừng trước.
- Chuông chọn mẫu theo (phân hệ, sự kiện, kênh, Đang hoạt động), không theo mã — thêm mẫu cũ `GIAO_VIEC_EMAIL_2025` (mã tự đặt, Dừng hoạt động) minh họa. SRS 49 V0.5.

## 2026-12-01 — Tạo mới mẫu thông báo: chọn Phân hệ → Sự kiện → Kênh trong form

- Bỏ menu chọn kênh của [Thêm mới]; nút mở thẳng màn Tạo mới như notification-template (onAddNew). Kênh là ô chọn sau Sự kiện: chỉ kênh sự kiện bật mà chưa có mẫu, chọn sự kiện thì điền sẵn kênh trống đầu tiên; Sự kiện chỉ còn sự kiện có kênh trống.
- Lý do: kênh phụ thuộc sự kiện (người dùng 01/12 duyệt đề xuất; đổi quyết định DTMS_Q_0038 chọn kênh ở danh sách). SRS 49 V0.3.

## 2026-12-01 — Kênh thông báo theo comment #299–#302: bỏ cấu hình, bỏ kênh App

- SCR-90: ba thẻ Email, In-app, SMS, chỉ bật / tắt; bỏ nút Chỉnh sửa cấu hình và hộp thoại cấu hình (#299–#301), bỏ thẻ App (#302); thẻ Web đổi tên In-app (mã `IN_APP`) như kênh của mẫu. Dữ liệu lưu cũ (WEB / APP) tự chuyển.
- Mẫu KHCN: biến theo code job (`pauseStartDate`, `pauseEndDate`, `overdueDuration`… thay `pauseFrom`).
- Mẫu thông báo khớp SRS 49 V0.2: [Thêm mới] ▾ chọn kênh trước (Email / In-app / SMS, `#/tb/mau-thong-bao/create/<KÊNH>`), Kênh chỉ hiển thị; Sự kiện chỉ còn sự kiện bật kênh đó và chưa có mẫu; màn Sửa: Phân hệ, Sự kiện, Kênh, Mã chỉ hiển thị; Biến hỗ trợ theo sự kiện (biến riêng + biến chung recipientName / ctaLink / ctaButton, rê chuột thấy ý nghĩa, ví dụ), lưu kiểm biến lạ; câu lỗi, nhãn, tiêu đề "Chi tiết mẫu thông báo" theo SRS; SMS nội dung 255.
- SRS 49 Quản lý thông báo V0.2 cập nhật theo (cds-vht). e2e `b3-backlog` sửa ca Kênh thông báo, ca phân hệ (3 thẻ).

## 2026-12-01 — Quản lý thông báo thành phân hệ riêng ở Danh sách Phân hệ

- Người dùng chọn "chuyển hẳn": thẻ **Quản lý thông báo** ở SCR-101 Danh sách Phân hệ (`js/phan-he.js`), khung riêng `tb` (`AppShells`, `AppRoutes` trong `js/thong-bao.js`) — menu Mẫu thông báo `#/tb/mau-thong-bao`, Kênh thông báo `#/tb/kenh-thong-bao`.
- Bỏ nhóm Thông báo khỏi menu ĐTMS (`js/data.js`) và mục Mẫu thông báo khỏi menu Sản xuất (`js/sx-data.js`); route cũ `#/mau-thong-bao…`, `#/kenh-thong-bao`, `#/sx/mau-thong-bao…` chuyển sang route mới (giữ create / edit / detail).
- Phạm vi mẫu theo vai: persona Sản xuất chỉ mẫu SX, Quản trị hệ thống mọi phân hệ, còn lại ĐTMS (GIẢ LẬP P-QT-02).
- e2e: ca mới "Phân hệ Quản lý thông báo"; sửa `phan-he` (8 thẻ), `quy-trinh` (menu ĐTMS), `t71-sx-s0` (menu SX), `b3-backlog`, `t71-sx-s12` theo route mới. README cập nhật route.

## 2026-12-01 — Thông báo dùng chung toàn VHT: mẫu theo phân hệ + sự kiện, chuông hộp thư

- Nguồn: thiết kế service thông báo dùng chung v0.1 (cds-vht `docs/thong-bao/thiet-ke-service-thong-bao.md` §6, §8, §13 Q-3 / Q-6); BE `be/messages`, FE `notification-template`, core-fe `vht-notification-bell`.
- SCR-88 / SX-21 Mẫu thông báo: cột + bộ lọc **Phân hệ**; Quản trị hệ thống thấy mẫu mọi phân hệ (ĐTMS, Sản xuất, KHCN, Quản lý nhân công), người khác chỉ phân hệ đang mở; thêm 6 mẫu KHCN / HR Tool, 1 mẫu `SX_WORK_OVERDUE_IN_APP`.
- SCR-89 Tạo mới / Chỉnh sửa / Chi tiết: ô **Phân hệ** (khoá khi sửa) + **Sự kiện** bắt buộc; Kênh chỉ trong kênh sự kiện bật; mã tự điền `<SỰ KIỆN>_<KÊNH>`; khoá (phân hệ, sự kiện, kênh) duy nhất, mã duy nhất trong phân hệ; biến hỗ trợ theo phân hệ.
- Chuông topbar: bảng **Thông báo** theo `vht-notification-bell` (Đánh dấu tất cả đã đọc, chấm chưa đọc, ngày | giờ); thông báo giao việc / nhắc hạn dựng từ mẫu In-app; bấm mở đúng màn hoặc phân hệ khác. `js/app.js` (dùng chung) đổi một dòng: chuông `data-go` → `data-tb-bell`.
- Điểm treo mới **P-QT-01** (chuông hiện mọi phân hệ), **P-QT-02** (phạm vi quản trị mẫu theo phân hệ). e2e `b3-backlog` sửa + 2 ca mới, `t71-sx-s12` sửa kỳ vọng.

## 2026-11-19 — T80 L7: SCR-31 Nhà cung cấp — liên danh, người đại diện

- Hộp thoại Thêm mới / Chỉnh sửa / Xem: **Nhà thầu liên danh** (Không / Có) → **Thành viên liên danh** (ít nhất 02, chọn từ chính danh mục, không chọn nhà thầu liên danh khác) và **Thành viên đứng đầu liên danh** (trong số thành viên) — QC-12869 Điều 24 khoản 4; liên danh không bắt buộc mã số thuế riêng.
- Trường theo Danh mục Đối tác hệ thống cũ (HT-THAU-VID §5): Người đại diện, Chức vụ người đại diện (mặc định "Giám đốc"), Số đăng ký kinh doanh, Ngày thành lập, Tài khoản ngân hàng, Fax; dữ liệu giả cho 12 nhà cung cấp mẫu.
- Danh sách thêm cột Người đại diện (kèm chức vụ), Liên danh.
- Khuôn hộp thoại DMDC: ô chọn phụ thuộc ô khác được vẽ lại cả khi có `onChange` (trừ ô vừa đổi); ẩn ô chọn ngày gốc của trình duyệt (trước lộ dưới trường ngày, cả ở Ngưỡng phân luồng).
- e2e mới `dmdc-t80-ncc` 2 ca; `dmdc` cập nhật cột.
