# State — Khoản đầu tư (MS13, MS14) (`kdt`)

> State riêng của phân hệ, BA của phân hệ giữ. Cập nhật **Now** cuối mỗi pha (PLAN → BUILD → VERIFY) để phiên sau tiếp được.
> Hook đầu phiên chèn mục Now khi bạn ở nhánh `kdt/<việc>`. Giữ ngắn: việc xong thì gom một dòng vào "Đã xong".

**Chủ phân hệ:** (chờ login GitHub — BA minhnguyen; người tích hợp giữ tới khi có)
**Tiền tố số mới:** điểm treo `P-KDT-01`…, đề xuất `DX-KDT-01`…, quyết định chờ chốt `Q-KDT-01`…, màn mới `SCR-KDT-01`…

## Now

2026-12-09 — `kdt/dieu-chinh` kho comment KĐT đợt 2 (người dùng đồng ý toàn bộ): bỏ cột Hồ sơ gốc (#592, #593), hồ sơ chuyển quy trình là Dừng xử lý (#595, #596, #279), Tên khoản đầu tư bắt buộc ở Thêm mới hồ sơ chủ trương (#594); #206 giữ Loại khoản đầu tư.

2026-12-09 — `kdt/dieu-chinh` mở PR (T113 B1, B1b + kho comment KĐT 09/12): cột Loại hồ sơ, cột Thao tác (D-176), Mã HS phê duyệt, "Chưa xác định", popup Thầu / Hợp đồng khi Gửi điều chỉnh (thay card Kết quả đã thực hiện). npm test 783 đạt. Còn treo comment #279 (4 trạng thái), #206 (ẩn Loại khoản đầu tư); tiếp B2 (P6 Việc của tôi, eForm trước / sau).

2026-12-08 — `kdt/dieu-chinh` (T113 B1, D-174): Điều chỉnh hồ sơ chủ trương / phê duyệt KĐT — danh sách, màn Thêm mới điều chỉnh, trạng thái gốc, Thông tin / Lịch sử điều chỉnh ở Chi tiết hồ sơ. B1 xong (9a62fa3). **B1b xong** (D-175 KĐT mỏng: KĐT sinh khi Gửi hồ sơ chủ trương đầu tiên, Danh sách / Chi tiết KĐT chỉ xem, bỏ SCR-55; npm test: unit 132, e2e 770 đạt). Còn B2: eForm bước đầu / thẩm định hiện khối trước / sau (P6). (`kdt/review-30-11` đã merge 0c1d788.)

## Việc đang làm

| Nhánh | Việc | Pha | PR |
|---|---|---|---|
| `kdt/dieu-chinh` | T113 Điều chỉnh chủ trương / phê duyệt KĐT (YC-DC-KDT, D-174) + kho comment KĐT 09/12 | B1, B1b xong, PR mở; B2 sau | (PR mở 09/12) |

## Quyết định chờ người tích hợp chốt

<!-- Q-KDT-01 — câu hỏi; phương án; đề xuất. Người tích hợp duyệt → thành D-xxx trong STATE.md của cds-vht, ghi mã D ở đây. -->
- **Q-KDT-01** — ĐÃ CHỐT (người dùng 28/11): Đơn giản / Thông thường / Phức tạp tên **Mức độ KĐT** (trước Nhóm KĐT; không dùng "Loại KĐT" vì trùng nghĩa); trường danh mục giữ tên QT-8.6.5 **Loại khoản đầu tư** (5 loại — dùng cho cấp xử lý BB-1509 §2.5 / UQ-GUQ §1.2.2, CQCM thẩm định, điều kiện gộp, báo cáo), bắt buộc ở Thêm mới KĐT; không hiện ở hồ sơ (#138), không cột / bộ lọc ở danh sách (#148). Đổi nhãn cả eForm, văn bản, Chi tiết hồ sơ, Báo cáo, Đề tài / dự án.
- **Q-KDT-02** — ĐÃ CHỐT (người dùng 27/11): cột Hồ sơ chủ trương / phê duyệt hiện hồ sơ hiệu lực (đang xử lý → hoàn thành). Không có hồ sơ hiệu lực (một hay nhiều hồ sơ, đều Dừng xử lý / Đã chuyển quy trình) → mã hồ sơ gần nhất kèm trạng thái "(Dừng xử lý)"; nhiều hồ sơ cùng loại → "+n", di chuột xem đủ danh sách; chưa có hồ sơ → "-".
- **Q-KDT-03** — ĐÃ CHỐT (người dùng 28/11): mọi màn KĐT hiện / nhập tiền theo **VNĐ** — form KĐT và hai loại hồ sơ, bảng bóc tách (Giá trị dự tính nhập VNĐ, Còn lại khả dụng, Giá trị dự toán), Danh sách KĐT, hai danh sách hồ sơ, Chi tiết KĐT, các tab, Chi tiết hồ sơ KĐT, Thông báo chuyển luồng, CSV. Giá trị lưu vẫn tỷ đồng; eForm, văn bản, Báo cáo giữ tỷ đồng (#126, #140, #164, #170).
- **Q-KDT-04** — THAY 09/12 (kho comment Nhi #595, #596, huylx4 #279, người dùng "Đồng ý toàn bộ"): hồ sơ chuyển quy trình hiện **Dừng xử lý**, bỏ trạng thái Đã chuyển quy trình ở KĐT. Bản cũ — ĐÃ CHỐT (người dùng 27/11): trạng thái hồ sơ KĐT thống nhất theo ĐXMS — hồ sơ kết thúc do chuyển luồng là **Đã chuyển quy trình** (Bước hiện tại "Kết thúc — đã chuyển quy trình"); giữ thêm Bản nháp (#142).
- **Q-KDT-06** — GIẢ LẬP, sửa 30/11 (người dùng "khoá trong mọi trường hợp"): các đề tài khác loại → theo đề tài đầu tiên, không chọn tay. Bản 28/11 (người dùng 28/11 "theo đề xuất", #206): Loại khoản đầu tư tự điền theo Loại dự án / đề tài — KHCN → Khoa học công nghệ; SXKD → Kinh doanh; Hoạt động TX, Dự án đầu tư mua sắm tài sản → Trang bị nội bộ; Dự án đầu tư xây dựng → Bất động sản; không suy được / các đề tài khác loại → chọn tay. Cần BA xác nhận bảng ánh xạ (đề tài không có trường Loại khoản đầu tư).
- **Q-KDT-05** — ĐÃ CHỐT (người dùng 27/11): bỏ cột Số tờ trình, Ngày tờ trình ở cả hai danh sách hồ sơ (bộ lọc đã bỏ).

## Đề xuất đổi quy trình

- ~~DX-KDT-01~~ — bỏ trường Loại khoản đầu tư: **huỷ** (người dùng 28/11 giữ trường).

## Đã xong

