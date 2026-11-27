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
- **Q-KDT-01** — Comment #145, #149, #156 đổi "Nhóm KĐT" (Đơn giản / Thông thường / Phức tạp) thành "Loại KĐT", trong khi KĐT đã có trường danh mục "Loại khoản đầu tư" (SCR-34, một trong 04 yếu tố phân luồng); #148, #138 bỏ trường danh mục ở bộ lọc và hồ sơ chủ trương. **Giả lập:** "Loại KĐT" = Đơn giản / Thông thường / Phức tạp; trường danh mục đổi nhãn "Phân loại KĐT", chỉ còn ở Thêm mới / Chi tiết KĐT. Cần BA / huylx4 xác nhận tên trường danh mục (hoặc bỏ hẳn trường đó khỏi phân luồng).
- **Q-KDT-02** — Comment #123 (cột luồng Chủ trương / Phê duyệt) kèm câu hỏi "nếu có nhiều hơn 1 hồ sơ chủ trương / phê duyệt thì sao?". **Giả lập:** cột hiện hồ sơ hiệu lực của loại đó (đang xử lý → đã chuyển luồng → hoàn thành → gần nhất); đủ danh sách ở Chi tiết KĐT › Danh sách hồ sơ.
- **Q-KDT-03** — #126, #140, #164, #170 VNĐ ở ô Tổng mức vốn của các form và cột Tổng mức vốn KĐT của Danh sách hồ sơ phê duyệt; bảng bóc tách, Danh sách KĐT, Danh sách hồ sơ chủ trương, báo cáo vẫn tỷ đồng. Có đổi đơn vị toàn phân hệ không?
- **Q-KDT-04** — #177 trạng thái hồ sơ: KĐT bỏ "Đã chuyển luồng" (→ Dừng xử lý, theo #142), còn hồ sơ ĐXMS có "Đã chuyển quy trình". Cần thống nhất một cách cho cả hai phân hệ.
- **Q-KDT-05** — #172, #173 Số / Ngày tờ trình ở Danh sách hồ sơ phê duyệt: nguồn = Tờ trình BM-03 đã ký (văn bản đầu ra, VOffice); giữ hay bỏ cột — chờ Nhi.

## Đã xong

