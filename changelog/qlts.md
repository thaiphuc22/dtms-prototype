# Nhật ký — Quản lý tài sản (`qlts`)

> Mỗi PR một mục, mới nhất trên cùng: `## YYYY-MM-DD — <việc> (#PR)` + 2–5 gạch đầu dòng (màn, thay đổi, nguồn, điểm treo mới).

## 2026-12-02 — Dựng phân hệ Quản lý tài sản cho demo 03/12 (nhánh `qlts/cong-no-hang`)

- Phân hệ mới, sidebar riêng; thẻ COMING_SOON "Quản lý hàng hóa đề tài dự án" ở Danh sách Phân hệ mở thành **Quản lý tài sản** (P-QLTS-07). Persona mới **Thủ kho** (Phùng Văn Đạt).
- **Mượn trả tài sản** (F01): phiếu đề xuất mượn, giao / trả hàng loạt nhiều dòng (trả thực / xuất kho kèm mã phiếu xuất), quá hạn, tự đóng khi trả đủ, đóng thủ công có lý do (P-QLTS-03), lịch sử giao trả, hồ sơ.
- **Lấy hàng trước** (F02): chọn ĐXMS / hợp đồng trên ĐTMS, gợi ý lý do theo hồ sơ, card "Hồ sơ mua sắm trên ĐTMS"; cập nhật tiến độ (tình trạng mua, nhập kho, KCS, xuất kho) theo dòng hoặc hàng loạt, tự đóng khi xuất hết (P-QLTS-04, 06).
- **Nợ hàng theo phiếu NXK** (F03): một phiếu một giao dịch, nợ ban đầu tự tính, giao / trả bổ sung nhiều lần đến Đã hoàn tất; nợ nhập kho chọn hợp đồng ĐTMS (P-QLTS-05, 06). **Báo cáo công nợ** (F04) 3 màn, mặc định chỉ dòng còn nợ.
- Điểm treo P-QLTS-01…08; e2e `qlts.spec.mjs` 6 ca; sửa `phan-he.spec.mjs` theo thẻ mới.
