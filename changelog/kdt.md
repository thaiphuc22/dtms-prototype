# Nhật ký — Khoản đầu tư (MS13, MS14) (`kdt`)

> Mỗi PR một mục, mới nhất trên cùng: `## YYYY-MM-DD — <việc> (#PR)` + 2–5 gạch đầu dòng (màn, thay đổi, nguồn, điểm treo mới).
> Lịch sử trước T77: [lich-su-chung.md](lich-su-chung.md).

## 2026-11-27 — Sửa theo kho comment review 27/11 (nhánh `kdt/review-27-11`)

- **Danh sách KĐT** (#123, #124, #147–#150): 8 trạng thái (Bản nháp · Chưa khởi tạo · Đang thực hiện / Hoàn thành / Dừng xử lý chủ trương · … phê duyệt), cột Hồ sơ chủ trương / Hồ sơ phê duyệt, Người tạo sau Đơn vị đề xuất; Nhóm KĐT đổi tên Loại KĐT; bỏ cột / bộ lọc Loại KĐT (danh mục) và bộ lọc Nhóm trạng thái.
- **Thêm mới / Chỉnh sửa KĐT** (#99, #102, #125–#128, #144): bỏ ô Loại, Hình thức trình ký; Loại biểu mẫu và Loại KĐT tách hai ô chỉ đọc; Thời gian thực hiện là khoảng ngày; Tổng mức vốn dự kiến tự tính = Σ Giá trị dự tính, hiện VNĐ; Hình thành gói thầu là ô chọn; thêm **Lưu nháp** (trạng thái Bản nháp).
- **Danh sách hồ sơ chủ trương / phê duyệt** (#142, #145, #151–#156): trạng thái Bản nháp / Đang xử lý / Hoàn thành / Dừng xử lý; cột, bộ lọc Loại KĐT; bỏ 5 bộ lọc (Nhánh hồ sơ, Người thẩm định, Trạng thái với người thẩm định, Ngày thẩm định, Ngày tờ trình).
- **Thêm mới hồ sơ chủ trương** (#129–#140, #146, #159): chọn Khoản đầu tư đã khai báo ở đầu card bóc tách (chỉ KĐT Chưa khởi tạo / Dừng xử lý chủ trương); bảng bóc tách kế thừa KĐT (khoá Số lượng, Giá trị; bỏ Thao tác, hàng chọn chi phí); bỏ Khoản đầu tư, Loại KĐT ở Thông tin chung; Tổng mức vốn tự điền (VNĐ); bỏ Phụ lục. **Hồ sơ phê duyệt** (Nhi #157, #158): bỏ Nội dung tờ trình KĐT, Phụ lục.
- **Đợt 2 (Nhi #160–#182):** Thêm mới hồ sơ phê duyệt — đầu card chọn Hồ sơ chủ trương (bỏ Khoản đầu tư, Loại, Luồng), bóc tách kế thừa khoá, Tổng mức vốn KĐT nhập VNĐ; bỏ dòng Tổng giá trị dự tính dưới bảng bóc tách (mọi màn). Danh sách hồ sơ phê duyệt — Mã phê duyệt KĐT (cột, bộ lọc, cả Tài liệu phê duyệt KĐT); bỏ cột Loại hồ sơ (cả danh sách chủ trương), Luồng khác chủ trương (cột, bộ lọc), Nhánh hồ sơ, Ngày gửi thẩm định; Tổng mức vốn KĐT theo VNĐ.
- **Đợt 3 (người dùng chốt 27/11):** #123 cột hồ sơ khi không có hồ sơ hiệu lực (mã gần nhất + trạng thái, "+n", danh sách khi di chuột); #149 bỏ hẳn trường danh mục Loại khoản đầu tư (DX-KDT-01); #172, #173 bỏ cột Số / Ngày tờ trình ở hai danh sách hồ sơ; #177 trạng thái hồ sơ theo ĐXMS — Đã chuyển quy trình (cả Chi tiết hồ sơ KĐT ở `js/screens.js` — file dùng chung, sửa 2 dòng).
- Chờ chốt: **Q-KDT-03** (đơn vị VNĐ toàn phân hệ), **DX-KDT-01** (quy tắc thẩm quyền / gộp khi bỏ Loại khoản đầu tư) — xem `state/kdt.md`. E2E: sửa 9 spec theo màn mới, thêm `e2e/kdt-review-2711.spec.mjs`.
