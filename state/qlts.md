# State — Quản lý tài sản (`qlts`)

> State riêng của phân hệ, BA của phân hệ giữ. Cập nhật **Now** cuối mỗi pha (PLAN → BUILD → VERIFY) để phiên sau tiếp được.
> Hook đầu phiên chèn mục Now khi bạn ở nhánh `qlts/<việc>`. Giữ ngắn: việc xong thì gom một dòng vào "Đã xong".

**Chủ phân hệ:** người tích hợp (`thaiphuc22`)
**Tiền tố số mới:** điểm treo `P-QLTS-01`…, đề xuất `DX-QLTS-01`…, quyết định chờ chốt `Q-QLTS-01`…, màn mới `SCR-QLTS-01`…
**Căn cứ:** BBLV QLTS 01/12/2026 + Blueprint F01–F04 (bản tải Drive "06. Quản lý tài sản" ở `vht-knowledge/` của workspace gốc — chưa đăng ký INDEX, chỉ tham khảo). Ba luồng ngoài SAP: mượn trả, lấy hàng trước, nợ hàng theo phiếu NXK; báo cáo công nợ.

## Now

2026-12-02 — `qlts/cong-no-hang`: dựng phân hệ mới cho demo 03/12 — 3 luồng + 3 báo cáo, nối ĐTMS (lấy hàng trước ↔ ĐXMS / hợp đồng, nợ hàng nhập kho ↔ hợp đồng). E2E `qlts.spec.mjs` 6 ca xanh. VERIFY — chờ người tích hợp duyệt, merge, deploy.

## Việc đang làm

| Nhánh | Việc | Pha | PR |
|---|---|---|---|
| `qlts/cong-no-hang` | Phân hệ Quản lý tài sản: mượn trả, lấy hàng trước, nợ hàng NXK, báo cáo công nợ | VERIFY | (chưa mở) |

## Màn

| Mã | Màn | Route |
|---|---|---|
| SCR-QLTS-01…05 | Mượn trả: danh sách, thêm / sửa, chi tiết, cập nhật giao, cập nhật trả | `#/qlts/muon-tra`, `/create`, `/<mã>`, `/<mã>/edit` |
| SCR-QLTS-06…09 | Lấy hàng trước: danh sách, thêm / sửa (chọn ĐXMS / hợp đồng ĐTMS), chi tiết, cập nhật tiến độ | `#/qlts/lay-truoc`… |
| SCR-QLTS-10…13 | Nợ hàng NXK: danh sách, thêm / sửa, chi tiết, cập nhật giao / trả bổ sung | `#/qlts/no-hang`… |
| SCR-QLTS-14…16 | Báo cáo công nợ mượn trả / lấy hàng trước / theo phiếu NXK | `#/qlts/bao-cao/muon-tra`, `/lay-truoc`, `/no-hang` |

## Điểm treo

P-QLTS-01 vai trò / phạm vi · 02 mẫu export · 03 đóng thủ công · 04 nhập / xuất từng phần · 05 bên nợ / được nợ · 06 nối ĐTMS · 07 tên phân hệ · 08 mã phiếu / mã hàng (chi tiết ở `js/data-qlts.js`, (i) từng màn).

## Đã xong

(chưa có)
