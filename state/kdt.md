# State — Khoản đầu tư (MS13, MS14) (`kdt`)

> State riêng của phân hệ, BA của phân hệ giữ. Cập nhật **Now** cuối mỗi pha (PLAN → BUILD → VERIFY) để phiên sau tiếp được.
> Hook đầu phiên chèn mục Now khi bạn ở nhánh `kdt/<việc>`. Giữ ngắn: việc xong thì gom một dòng vào "Đã xong".

**Chủ phân hệ:** (chờ login GitHub — BA minhnguyen; người tích hợp giữ tới khi có)
**Tiền tố số mới:** điểm treo `P-KDT-01`…, đề xuất `DX-KDT-01`…, quyết định chờ chốt `Q-KDT-01`…, màn mới `SCR-KDT-01`…

## Now

2026-11-27 — `kdt/review-27-11`: sửa xong 37 comment mở của kho review (27/11) cụm KĐT; VERIFY — `npm test`, chờ người tích hợp xem / merge / deploy.

## Việc đang làm

| Nhánh | Việc | Pha | PR |
|---|---|---|---|
| `kdt/review-27-11` | Kho comment review 27/11: Danh sách / Thêm mới KĐT, Danh sách / Thêm mới hồ sơ chủ trương, phê duyệt | VERIFY | (chưa mở) |

## Quyết định chờ người tích hợp chốt

<!-- Q-KDT-01 — câu hỏi; phương án; đề xuất. Người tích hợp duyệt → thành D-xxx trong STATE.md của cds-vht, ghi mã D ở đây. -->
- **Q-KDT-01** — ĐÃ CHỐT (người dùng 27/11): "Loại KĐT" = Đơn giản / Thông thường / Phức tạp; **bỏ hẳn** trường danh mục "Loại khoản đầu tư" khỏi Thêm mới / Chi tiết KĐT, hồ sơ chủ trương / phê duyệt, tab Phân loại. Ảnh hưởng quy trình → DX-KDT-01.
- **Q-KDT-02** — ĐÃ CHỐT (người dùng 27/11): cột Hồ sơ chủ trương / phê duyệt hiện hồ sơ hiệu lực (đang xử lý → hoàn thành). Không có hồ sơ hiệu lực (một hay nhiều hồ sơ, đều Dừng xử lý / Đã chuyển quy trình) → mã hồ sơ gần nhất kèm trạng thái "(Dừng xử lý)"; nhiều hồ sơ cùng loại → "+n", di chuột xem đủ danh sách; chưa có hồ sơ → "-".
- **Q-KDT-03** — #126, #140, #164, #170 VNĐ ở ô Tổng mức vốn của các form và cột Tổng mức vốn KĐT của Danh sách hồ sơ phê duyệt; bảng bóc tách, Danh sách KĐT, Danh sách hồ sơ chủ trương, báo cáo vẫn tỷ đồng. Có đổi đơn vị toàn phân hệ không? (chờ)
- **Q-KDT-04** — ĐÃ CHỐT (người dùng 27/11): trạng thái hồ sơ KĐT thống nhất theo ĐXMS — hồ sơ kết thúc do chuyển luồng là **Đã chuyển quy trình** (Bước hiện tại "Kết thúc — đã chuyển quy trình"); giữ thêm Bản nháp (#142).
- **Q-KDT-05** — ĐÃ CHỐT (người dùng 27/11): bỏ cột Số tờ trình, Ngày tờ trình ở cả hai danh sách hồ sơ (bộ lọc đã bỏ).

## Đề xuất đổi quy trình

- **DX-KDT-01** — Bỏ trường danh mục "Loại khoản đầu tư" (người dùng 27/11, #149). **Hiện trạng:** trường này là một trong 04 yếu tố định danh (bước 12 "Xác nhận 04 yếu tố định danh"), dùng cho: thẩm quyền phê duyệt (danh mục Phân cấp thẩm quyền KĐT — BĐS, PTVT, Kinh doanh luôn cấp Tập đoàn), điều kiện gộp BM-00 ("Loại KĐT: Trang bị nội bộ"), eForm bước 4 / 12, văn bản BM-01 / BM-03 / BM-14 / BM-18 ("Phân loại KĐT"), báo cáo KĐT ("Giá trị theo loại khoản đầu tư"). **Đề xuất:** còn 03 yếu tố + mức giá trị; BA chốt (a) thẩm quyền cấp Tập đoàn cho BĐS / PTVT / Kinh doanh lấy theo gì (Lĩnh vực? Tính chất tài sản?), (b) điều kiện gộp thứ ba thay "Trang bị nội bộ", (c) đổi tên bước 12 / mục văn bản. **Prototype hiện tại:** màn KĐT không còn trường; engine, eForm, văn bản, báo cáo (file dùng chung / phân hệ khác) chưa đổi — KĐT mới tạo không có giá trị nên thẩm quyền mặc định VHT, điều kiện gộp thứ ba luôn Không.

## Đã xong

