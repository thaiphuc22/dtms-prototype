# Nhật ký — Khoản đầu tư (MS13, MS14) (`kdt`)

> Mỗi PR một mục, mới nhất trên cùng: `## YYYY-MM-DD — <việc> (#PR)` + 2–5 gạch đầu dòng (màn, thay đổi, nguồn, điểm treo mới).
> Lịch sử trước T77: [lich-su-chung.md](lich-su-chung.md).

## 2026-11-30 — Sửa theo kho comment review 30/11 huylx4, phuctd7 (nhánh `kdt/review-30-11`)

- **Danh sách KĐT** (#247, #248): ô Hồ sơ chủ trương / Hồ sơ phê duyệt có dòng 2 là trạng thái hồ sơ (Bản nháp / Đang xử lý / Hoàn thành / Đã chuyển quy trình / Dừng xử lý); "+n" và di chuột xem đủ giữ nguyên. #205 (placeholder): không sửa (người dùng 30/11).
- **Thêm mới / Chỉnh sửa KĐT** (#206, người dùng 30/11 "trong mọi trường hợp"): Loại khoản đầu tư luôn khoá, hệ thống điền theo Đề tài / dự án; các đề tài khác loại → theo đề tài đầu tiên (GIẢ LẬP Q-KDT-06). Bỏ lỗi "Bạn cần chọn Loại khoản đầu tư".
- **Thêm mới hồ sơ chủ trương KĐT** (#237): thêm Loại khoản đầu tư chỉ xem, theo KĐT (thay #138). **Hồ sơ phê duyệt KĐT** (#239, #240): thêm Loại khoản đầu tư, Hình thành tài sản cố định (chỉ xem, kế thừa); Tổng mức vốn KĐT khoá, lấy theo Tờ trình chủ trương đã phê duyệt (người dùng 30/11) — luồng lệch chủ trương không còn đường vào từ màn (luật D-103 giữ trong mã).
- **Chi tiết KĐT, Chi tiết hồ sơ KĐT** (#241, #242, #250): bỏ tab Kết quả & triển khai. **Chi tiết hồ sơ KĐT** (#243–#246, `js/screens.js` — file dùng chung, chỉ `kdtCaseTabs`): tab Thông tin chung bỏ Danh sách tài liệu, Văn bản đầu ra (xem ở tab Tài liệu & văn bản). Tab Tài liệu & văn bản: văn bản đầu ra kế thừa (BM-01 ở hồ sơ phê duyệt) không lặp dòng.
- **Bộ lọc ↔ bảng (người dùng 30/11):** Mức độ KĐT chưa xác định hiện "Chưa xác định" như bộ lọc / Excel (Danh sách KĐT, hai danh sách hồ sơ; trước "-", T56 Q9); lọc Đơn vị đề xuất của Danh sách KĐT chỉ còn đơn vị có trên bảng (trước gồm cả đơn vị của ĐXMS).
- E2E: sửa kdt, kdt-ho-so, kdt-luong, kdt-review-2711, b2-backlog, t56, t45 (ca lệch luồng → ca Tổng mức vốn KĐT khoá).

## 2026-11-28 — Chi tiết hồ sơ KĐT: tab Tiến trình (nhánh `kdt/tien-trinh-ho-so`)

- Người dùng 28/11: Chi tiết hồ sơ chủ trương / phê duyệt KĐT chuyển Quy trình + Lịch sử hồ sơ sang tab **Tiến trình** (sau Thông tin chung, như Chi tiết ĐXMS); Thông tin chung còn thông tin hồ sơ (3 cột), Danh sách tài liệu, Văn bản đầu ra. Xem BPMN → Xem quy trình quay về tab Tiến trình (`#/ho-so-kdt/<mã>/tien-trinh`); mở hồ sơ khác về Thông tin chung.
- File dùng chung: `js/screens.js` (chỉ nhánh hồ sơ KĐT), `js/ycbg.js` (thêm `Ycbg.setTab`).
- E2E: sửa kdt-ho-so, t45, kdt-review-2811.

## 2026-11-28 — Sửa theo kho comment review 28/11 huylx4 (nhánh `kdt/review-28-11`)

- **Danh sách KĐT** (#189, #203, #204): bỏ cột Ngày gửi thẩm định (cả CSV), bỏ lọc Khối đơn vị; Sửa khi Bản nháp / Chưa khởi tạo / Dừng xử lý chủ trương, Xoá khi Bản nháp / Chưa khởi tạo. `#/kdt/<mã>/edit` của KĐT không sửa được mở Chi tiết.
- **Chi tiết KĐT** (#207, #208, #210): bỏ Loại, Tổng mức vốn hiệu lực; thêm Cấp phê duyệt (dự kiến theo phân cấp thẩm quyền); nút Chỉnh sửa theo #203; KĐT không sửa được có nút Tạo hồ sơ ở Danh sách hồ sơ khi còn lập được hồ sơ.
- **Thêm mới / Chỉnh sửa KĐT** (#206, #209): bỏ Loại biểu mẫu; Loại khoản đầu tư tự điền, không sửa, theo Loại dự án / đề tài (GIẢ LẬP Q-KDT-06); không suy được thì chọn tay.
- #205 (placeholder): giữ quy tắc chung SRS Thiết kế dùng chung — không đổi.
- **Đợt 2 (#211–#225):** Danh sách hồ sơ chủ trương / phê duyệt bỏ lọc Khối đơn vị, danh sách chủ trương bỏ cột Nhánh hồ sơ; Thêm mới hồ sơ chủ trương — "Lĩnh vực đầu tư" → Lĩnh vực, Lĩnh vực / Tính chất tài sản chỉ xem theo KĐT, thêm Hình thành tài sản cố định (Có / Không, lưu vào KĐT; tab Phân loại hiện theo khai báo); tab Phân loại bỏ Nhánh hồ sơ; loại hồ sơ "Phê duyệt chủ trương KĐT" → **Chủ trương KĐT** (mọi màn). **Chi tiết hồ sơ KĐT** (`js/screens.js` — file dùng chung, chỉ nhánh hồ sơ KĐT): dải tab như Chi tiết KĐT; Thông tin chung bỏ Nhánh hồ sơ, Mã KĐT, Phạm vi; Người phụ trách → Người tạo; Tổng mức vốn thực tế → Tổng mức vốn dự kiến; thêm Lĩnh vực, Tính chất tài sản, Hình thành TSCĐ. #226: Chi tiết hồ sơ phê duyệt KĐT chỉ 3 tab Thông tin chung · Tài liệu & văn bản · Thành phần tham gia.
- **Đồng nhất (người dùng 28/11):** Chỉnh sửa KĐT bỏ card Tài liệu đính kèm (văn bản hồ sơ xem ở tab Tài liệu & văn bản) để cùng bố cục Thêm mới; chỉ còn Danh sách hồ sơ (nút Tạo hồ sơ). Đã rà nhãn lọc = nhãn cột ở Danh sách KĐT, hai danh sách hồ sơ; Thêm mới hồ sơ = Lập hồ sơ mở lại.
- E2E: sửa kdt, kdt-luong, kdt-ho-so, kdt-review-2711, t31-b1, t31-b3, t45, t56; mới `kdt-review-2811.spec.mjs` 3 ca.

## 2026-11-27 — Sửa theo kho comment review 27/11 (nhánh `kdt/review-27-11`)

- **Danh sách KĐT** (#123, #124, #147–#150): 8 trạng thái (Bản nháp · Chưa khởi tạo · Đang thực hiện / Hoàn thành / Dừng xử lý chủ trương · … phê duyệt), cột Hồ sơ chủ trương / Hồ sơ phê duyệt, Người tạo sau Đơn vị đề xuất; Nhóm KĐT đổi tên Loại KĐT; bỏ cột / bộ lọc Loại KĐT (danh mục) và bộ lọc Nhóm trạng thái.
- **Thêm mới / Chỉnh sửa KĐT** (#99, #102, #125–#128, #144): bỏ ô Loại, Hình thức trình ký; Loại biểu mẫu và Loại KĐT tách hai ô chỉ đọc; Thời gian thực hiện là khoảng ngày; Tổng mức vốn dự kiến tự tính = Σ Giá trị dự tính, hiện VNĐ; Hình thành gói thầu là ô chọn; thêm **Lưu nháp** (trạng thái Bản nháp).
- **Danh sách hồ sơ chủ trương / phê duyệt** (#142, #145, #151–#156): trạng thái Bản nháp / Đang xử lý / Hoàn thành / Dừng xử lý; cột, bộ lọc Loại KĐT; bỏ 5 bộ lọc (Nhánh hồ sơ, Người thẩm định, Trạng thái với người thẩm định, Ngày thẩm định, Ngày tờ trình).
- **Thêm mới hồ sơ chủ trương** (#129–#140, #146, #159): chọn Khoản đầu tư đã khai báo ở đầu card bóc tách (chỉ KĐT Chưa khởi tạo / Dừng xử lý chủ trương); bảng bóc tách kế thừa KĐT (khoá Số lượng, Giá trị; bỏ Thao tác, hàng chọn chi phí); bỏ Khoản đầu tư, Loại KĐT ở Thông tin chung; Tổng mức vốn tự điền (VNĐ); bỏ Phụ lục. **Hồ sơ phê duyệt** (Nhi #157, #158): bỏ Nội dung tờ trình KĐT, Phụ lục.
- **Đợt 2 (Nhi #160–#182):** Thêm mới hồ sơ phê duyệt — đầu card chọn Hồ sơ chủ trương (bỏ Khoản đầu tư, Loại, Luồng), bóc tách kế thừa khoá, Tổng mức vốn KĐT nhập VNĐ; bỏ dòng Tổng giá trị dự tính dưới bảng bóc tách (mọi màn). Danh sách hồ sơ phê duyệt — Mã phê duyệt KĐT (cột, bộ lọc, cả Tài liệu phê duyệt KĐT); bỏ cột Loại hồ sơ (cả danh sách chủ trương), Luồng khác chủ trương (cột, bộ lọc), Nhánh hồ sơ, Ngày gửi thẩm định; Tổng mức vốn KĐT theo VNĐ.
- **Đợt 3 (người dùng chốt 27/11):** #123 cột hồ sơ khi không có hồ sơ hiệu lực (mã gần nhất + trạng thái, "+n", danh sách khi di chuột); #149 bỏ hẳn trường danh mục Loại khoản đầu tư (DX-KDT-01); #172, #173 bỏ cột Số / Ngày tờ trình ở hai danh sách hồ sơ; #177 trạng thái hồ sơ theo ĐXMS — Đã chuyển quy trình (cả Chi tiết hồ sơ KĐT ở `js/screens.js` — file dùng chung, sửa 2 dòng).
- **Đợt 4 (người dùng chốt 28/11):** giữ trường **Loại khoản đầu tư** (khôi phục, bắt buộc ở Thêm mới KĐT; huỷ DX-KDT-01); Đơn giản / Thông thường / Phức tạp đổi tên **Mức độ KĐT** ở mọi màn (danh sách, bộ lọc, form, chi tiết, hồ sơ, tab Phân loại, Đề tài / dự án, Báo cáo); nhãn danh mục trong eForm / văn bản / `flow.js` / Chi tiết hồ sơ ghi Loại khoản đầu tư (file dùng chung: `js/screens.js`, `js/flow.js`, `js/eforms/vars.js`, `js/eforms/ms13.js`, `js/bao-cao.js`, `js/de-tai.js` — chỉ đổi nhãn).
- **Đợt 5 (người dùng chốt 28/11, Q-KDT-03):** mọi màn KĐT hiện / nhập tiền theo VNĐ — bóc tách (Giá trị dự tính nhập VNĐ; chấm là phân cách nghìn), Danh sách KĐT + CSV, Danh sách hồ sơ chủ trương, Chi tiết KĐT và các tab, Thông báo chuyển luồng, Chi tiết hồ sơ KĐT (`js/screens.js` — file dùng chung, chỉ nhánh KĐT); giá trị lưu vẫn tỷ đồng, eForm / văn bản / Báo cáo giữ tỷ đồng.
- E2E: sửa 11 spec theo màn mới, thêm `e2e/kdt-review-2711.spec.mjs`.
