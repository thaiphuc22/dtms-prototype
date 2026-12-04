# State — Quản lý tài sản (`qlts`)

> State riêng của phân hệ, BA của phân hệ giữ. Cập nhật **Now** cuối mỗi pha (PLAN → BUILD → VERIFY) để phiên sau tiếp được.
> Hook đầu phiên chèn mục Now khi bạn ở nhánh `qlts/<việc>`. Giữ ngắn: việc xong thì gom một dòng vào "Đã xong".

**Chủ phân hệ:** người tích hợp (`thaiphuc22`)
**Tiền tố số mới:** điểm treo `P-QLTS-01`…, đề xuất `DX-QLTS-01`…, quyết định chờ chốt `Q-QLTS-01`…, màn mới `SCR-QLTS-01`…
**Căn cứ:** BBLV QLTS 01/12/2026 + Blueprint F01–F04 (bản tải Drive "06. Quản lý tài sản" ở `vht-knowledge/` của workspace gốc — chưa đăng ký INDEX, chỉ tham khảo). Ba luồng ngoài SAP: mượn trả, lấy hàng trước, nợ hàng theo phiếu NXK; báo cáo công nợ.

## Now

2026-12-04 — `qlts/comment-0412` (T111, D-172): kho comment 04/12 (10 comment #485, #487–#495): bỏ Kho / Đề tài ở danh sách, ô Kho ở chi tiết, nút Đóng phiếu phiếu mượn; chặn SL vượt tồn tại kho lúc lập phiếu + lúc giao; tick → Xác nhận → biên bản sửa được → Xuất; nhóm menu Danh mục dùng chung (hàng hóa, đơn vị tính mới; kho; tồn kho CRUD số dư). P-QLTS-15 mới. `npm test` 756 xanh (1 ca chập chờn phân hệ khác, chạy lại xanh). VERIFY — chờ duyệt PR, merge, deploy, trả lời comment.

## Việc đang làm

| Nhánh | Việc | Pha | PR |
|---|---|---|---|
| `qlts/comment-0412` | Kho comment 04/12 (#485, #487–#495) | VERIFY | (mở) |

## Màn

| Mã | Màn | Route |
|---|---|---|
| SCR-QLTS-01…05 | Mượn trả: danh sách, thêm / sửa, chi tiết, cập nhật giao, cập nhật trả | `#/qlts/muon-tra`, `/create`, `/<mã>`, `/<mã>/edit` |
| SCR-QLTS-06…09 | Lấy hàng trước: danh sách, thêm / sửa (chọn ĐXMS / hợp đồng ĐTMS), chi tiết, cập nhật tiến độ | `#/qlts/lay-truoc`… |
| SCR-QLTS-10…13 | Đơn hàng PO — menu "Nợ hàng theo phiếu NXK": danh sách, thêm / sửa từ hợp đồng, chi tiết (tab hàng hoá / ASN / phiếu nhập kho / hồ sơ), ghi nhận ASN, nhập kho | `#/qlts/po`… (`#/qlts/no-hang` chuyển hướng) |
| SCR-QLTS-14…16 | Báo cáo công nợ mượn trả / lấy hàng trước / nhà cung cấp theo PO | `#/qlts/bao-cao/muon-tra`, `/lay-truoc`, `/po` |
| SCR-QLTS-17…19 | Quản lý kho: danh sách, thêm / sửa, chi tiết | `#/qlts/kho`… |
| SCR-QLTS-20…21 | Quản lý tồn kho, thẻ kho | `#/qlts/ton-kho`, `/<kho + mã hàng>` |
| SCR-QLTS-22 | Việc của tôi | `#/qlts/viec-cua-toi` |
| SCR-QLTS-23, 24 | Danh mục dùng chung: Quản lý hàng hóa, Quản lý đơn vị tính (hộp thoại thêm / sửa) | `#/qlts/hang-hoa`, `#/qlts/don-vi-tinh` |

## Điểm treo

P-QLTS-01 vai trò / phạm vi · 02 mẫu export · 03 đóng thủ công · 04 nhập / xuất từng phần · 05 PO / ASN / phiếu nhập kho khi chưa có SAP (viết lại 02/12) · 06 nối ĐTMS · 07 tên phân hệ · 08 mã phiếu / mã hàng · 09 còn theo dõi nợ hàng xuất kho? · 10 nguồn tồn kho · 11 việc của tôi · 12 danh mục kho · 13 nguồn đơn giá · 14 đơn vị theo người nhận, mã phiếu xuất bắt buộc · 15 danh mục dùng chung khi tích hợp SAP (chi tiết ở `js/data-qlts.js`, (i) từng màn).

## Đã xong

- 2026-12-03 `qlts/comment-0312` (PR #20, đã merge): kho comment 03/12 #393–#426.
- 2026-12-02 `qlts/seed-huong-dan` (PR #16, đã merge): dữ liệu mẫu thêm, tour QLTS, menu "Nợ hàng theo phiếu NXK", comment #387 — còn trả lời comment #387 sau deploy.
- 2026-12-02 `qlts/comment-0212` (PR #15, đã merge): kho comment 02/12 + PO – ASN – Nhập kho, kho, tồn kho, việc của tôi.
- 2026-12-02 `qlts/cong-no-hang` (PR #14, đã merge): dựng phân hệ cho demo 03/12.
