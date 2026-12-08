# State — Quản lý tài sản (`qlts`)

> State riêng của phân hệ, BA của phân hệ giữ. Cập nhật **Now** cuối mỗi pha (PLAN → BUILD → VERIFY) để phiên sau tiếp được.
> Hook đầu phiên chèn mục Now khi bạn ở nhánh `qlts/<việc>`. Giữ ngắn: việc xong thì gom một dòng vào "Đã xong".

**Chủ phân hệ:** người tích hợp (`thaiphuc22`)
**Tiền tố số mới:** điểm treo `P-QLTS-01`…, đề xuất `DX-QLTS-01`…, quyết định chờ chốt `Q-QLTS-01`…, màn mới `SCR-QLTS-01`…
**Căn cứ:** BBLV QLTS 01/12/2026 + Blueprint F01–F04 (bản tải Drive "06. Quản lý tài sản" ở `vht-knowledge/` của workspace gốc — chưa đăng ký INDEX, chỉ tham khảo). Ba luồng ngoài SAP: mượn trả, lấy hàng trước, nợ hàng theo phiếu NXK; báo cáo công nợ.

## Now

2026-12-08 — `qlts/comment-0712`: kho comment 07/12 (30 comment #523–#553): duyệt TTMS trên hệ thống cho mượn trả / lấy hàng trước / ký gửi (P-QLTS-16); lấy hàng trước Khác, bỏ Lý do, 3 cột dòng mới, tiến độ chỉ ngày + Mã ĐXMS, Cập nhật giao hàng, Bổ sung phụ lục; Nợ hàng NXK làm lại theo Blueprint F03 (bỏ PO – ASN); menu mới Theo dõi hàng ký gửi kho (P-QLTS-17); Công nợ đổi tên, mượn trả 2 tab, Công nợ theo phiếu NXK; bỏ Đơn vị tính (giữ Quản lý hàng hóa theo người dùng 08/12). `npm test` xanh. VERIFY — chờ duyệt PR, merge, deploy, trả lời comment.

## Việc đang làm

| Nhánh | Việc | Pha | PR |
|---|---|---|---|
| `qlts/comment-0712` | Kho comment 07/12 (#523–#553) | VERIFY | #37 |

## Màn

| Mã | Màn | Route |
|---|---|---|
| SCR-QLTS-01…05 | Mượn trả: danh sách, thêm / sửa, chi tiết, cập nhật giao, cập nhật trả | `#/qlts/muon-tra`, `/create`, `/<mã>`, `/<mã>/edit` |
| SCR-QLTS-06…09 | Lấy hàng trước: danh sách, thêm / sửa (chọn ĐXMS / hợp đồng ĐTMS), chi tiết (giao hàng, phụ lục, tiến độ, duyệt) | `#/qlts/lay-truoc`… |
| SCR-QLTS-10…13 | Nợ hàng theo phiếu NXK (Blueprint F03): danh sách giao dịch, thêm / sửa, chi tiết, giao / trả bổ sung | `#/qlts/no-hang`… (`#/qlts/po` chuyển hướng) |
| SCR-QLTS-14…16 | Công nợ mượn trả (tab đơn vị / hàng hoá) / lấy hàng trước / theo phiếu NXK | `#/qlts/bao-cao/muon-tra` (`/<đơn vị>`), `/lay-truoc`, `/no-hang` |
| SCR-QLTS-17…19 | Quản lý kho: danh sách, thêm / sửa, chi tiết | `#/qlts/kho`… |
| SCR-QLTS-20…21 | Quản lý tồn kho, thẻ kho | `#/qlts/ton-kho`, `/<kho + mã hàng>` |
| SCR-QLTS-22 | Việc của tôi | `#/qlts/viec-cua-toi` |
| SCR-QLTS-23 | Quản lý hàng hóa (giữ lại 08/12) | `#/qlts/hang-hoa` |
| SCR-QLTS-24 | (bỏ 07/12 #547) Quản lý đơn vị tính | chuyển hướng `#/qlts/ton-kho` |
| SCR-QLTS-25…27 | Theo dõi hàng ký gửi kho: danh sách, thêm / sửa, chi tiết (gửi / trả, duyệt) | `#/qlts/ky-gui`… |

## Điểm treo

P-QLTS-01 vai trò / phạm vi · 02 mẫu export · 03 đóng thủ công · 04 nhập / xuất từng phần · 05 PO / ASN / phiếu nhập kho khi chưa có SAP (viết lại 02/12) · 06 nối ĐTMS · 07 tên phân hệ · 08 mã phiếu / mã hàng · 09 còn theo dõi nợ hàng xuất kho? · 10 nguồn tồn kho · 11 việc của tôi · 12 danh mục kho · 13 nguồn đơn giá · 14 đơn vị theo người nhận, mã phiếu xuất bắt buộc · 15 danh mục dùng chung khi tích hợp SAP · 16 duyệt TTMS trên hệ thống (vênh MT-BR07 / LT-BR07) · 17 ký gửi kho không cộng tồn (chi tiết ở `js/data-qlts.js`, (i) từng màn).

## Đã xong

- 2026-12-04 `qlts/comment-0412` (PR #35, đã merge): kho comment 04/12 #485, #487–#495.
- 2026-12-03 `qlts/comment-0312` (PR #20, đã merge): kho comment 03/12 #393–#426.
- 2026-12-02 `qlts/seed-huong-dan` (PR #16, đã merge): dữ liệu mẫu thêm, tour QLTS, menu "Nợ hàng theo phiếu NXK", comment #387 — còn trả lời comment #387 sau deploy.
- 2026-12-02 `qlts/comment-0212` (PR #15, đã merge): kho comment 02/12 + PO – ASN – Nhập kho, kho, tồn kho, việc của tôi.
- 2026-12-02 `qlts/cong-no-hang` (PR #14, đã merge): dựng phân hệ cho demo 03/12.
