# State — Quản lý tài sản (`qlts`)

> State riêng của phân hệ, BA của phân hệ giữ. Cập nhật **Now** cuối mỗi pha (PLAN → BUILD → VERIFY) để phiên sau tiếp được.
> Hook đầu phiên chèn mục Now khi bạn ở nhánh `qlts/<việc>`. Giữ ngắn: việc xong thì gom một dòng vào "Đã xong".

**Chủ phân hệ:** người tích hợp (`thaiphuc22`)
**Tiền tố số mới:** điểm treo `P-QLTS-01`…, đề xuất `DX-QLTS-01`…, quyết định chờ chốt `Q-QLTS-01`…, màn mới `SCR-QLTS-01`…
**Căn cứ:** BBLV QLTS 01/12/2026 + Blueprint F01–F04 (bản tải Drive "06. Quản lý tài sản" ở `vht-knowledge/` của workspace gốc — chưa đăng ký INDEX, chỉ tham khảo). Ba luồng ngoài SAP: mượn trả, lấy hàng trước, nợ hàng theo phiếu NXK; báo cáo công nợ.

## Now

2026-12-03 — `qlts/comment-0312`: kho comment 03/12 (20 comment #393–#426, mượn trả + tồn kho): 3 tab trạng thái, Tổng số lượng / Tổng tiền, tô đỏ dòng quá hạn; form Người nhận quản lý tài sản, Loại mượn, Trích yếu; Mã Sloc / tồn tại kho / đơn giá / Đề tài dự án theo dòng, tìm mã hàng; giao / trả có người, vị trí, chất lượng / tình trạng, loại trả từng dòng; biên bản theo ngày; tồn kho có đơn giá, giá trị. P-QLTS-13, 14 mới. `npm test` 723 xanh. VERIFY — chờ duyệt PR, merge, deploy, trả lời comment #387 + #393–#426.

## Việc đang làm

| Nhánh | Việc | Pha | PR |
|---|---|---|---|
| `qlts/comment-0312` | Kho comment 03/12 (#393–#426) | VERIFY | (mở khi push) |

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

## Điểm treo

P-QLTS-01 vai trò / phạm vi · 02 mẫu export · 03 đóng thủ công · 04 nhập / xuất từng phần · 05 PO / ASN / phiếu nhập kho khi chưa có SAP (viết lại 02/12) · 06 nối ĐTMS · 07 tên phân hệ · 08 mã phiếu / mã hàng · 09 còn theo dõi nợ hàng xuất kho? · 10 nguồn tồn kho · 11 việc của tôi · 12 danh mục kho · 13 nguồn đơn giá · 14 đơn vị theo người nhận, mã phiếu xuất bắt buộc (chi tiết ở `js/data-qlts.js`, (i) từng màn).

## Đã xong

- 2026-12-02 `qlts/seed-huong-dan` (PR #16, đã merge): dữ liệu mẫu thêm, tour QLTS, menu "Nợ hàng theo phiếu NXK", comment #387 — còn trả lời comment #387 sau deploy.
- 2026-12-02 `qlts/comment-0212` (PR #15, đã merge): kho comment 02/12 + PO – ASN – Nhập kho, kho, tồn kho, việc của tôi.
- 2026-12-02 `qlts/cong-no-hang` (PR #14, đã merge): dựng phân hệ cho demo 03/12.
