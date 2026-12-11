# State — Quản lý tài sản (`qlts`)

> State riêng của phân hệ, BA của phân hệ giữ. Cập nhật **Now** cuối mỗi pha (PLAN → BUILD → VERIFY) để phiên sau tiếp được.
> Hook đầu phiên chèn mục Now khi bạn ở nhánh `qlts/<việc>`. Giữ ngắn: việc xong thì gom một dòng vào "Đã xong".

**Chủ phân hệ:** người tích hợp (`thaiphuc22`)
**Tiền tố số mới:** điểm treo `P-QLTS-01`…, đề xuất `DX-QLTS-01`…, quyết định chờ chốt `Q-QLTS-01`…, màn mới `SCR-QLTS-01`…
**Căn cứ:** BBLV QLTS 01/12/2026 + Blueprint F01–F04 (bản tải Drive "06. Quản lý tài sản" ở `vht-knowledge/` của workspace gốc — chưa đăng ký INDEX, chỉ tham khảo). Ba luồng ngoài SAP: mượn trả, lấy hàng trước, nợ hàng theo phiếu NXK; báo cáo công nợ.

## Now

2026-12-11 — `qlts/truong-tool-rstk` (T127 B0, D-193 / D-194 — bổ sung **trường dữ liệu** Tool Rà soát tồn kho đang có, giữ nguyên tính năng): **BUILD + VERIFY xong.** Hàng hóa: Loại hạch toán, Mã hệ thống cũ, Mã tương đương; kho: Plant; dòng hàng mượn (Batch, WBS, Vị trí cụ thể, Trạng thái hàng hóa), lấy hàng trước (Batch, WBS), ký gửi (Batch, WBS, Số hợp đồng, Vị trí cụ thể, Trạng thái hàng hóa); P-QLTS-21, P-QLTS-22. `npm test` 807 đạt, 1 đỏ có sẵn trên `main` (`review-nhi-0611b` #34 — gợi ý AI, không thuộc QLTS). Chờ người tích hợp duyệt, push / PR.

2026-12-10 — `qlts/comment-1012b`: kho comment 10/12 (11 comment #633–#644, đều "Giao diện"). **BUILD + VERIFY xong:** 3 trường Part number / Hãng sản xuất và xuất xứ / Số serial ở hàng hóa + dòng mượn, lấy hàng trước, ký gửi (#633, #636, #639, #643); form mượn Lưu nháp / Gửi duyệt, Xuất biên bản mượn ở chi tiết (#634, #635); biên bản theo lần giao / trả mượn trả, ký gửi (#637, #644); Bổ sung phụ lục phiếu mượn (#638); tab theo trạng thái lấy hàng trước, ký gửi (#640, #642). `npm test` 797 đạt. Chờ người tích hợp merge, deploy, trả lời comment.

2026-12-10 — `qlts/tra-loi-khach-1012` (T125 B0, D-191 — khách trả lời 54/58 câu SRS 54–59, 43): **đợt 1** `d39ecaa` bỏ đóng thủ công cả 4 loại phiếu (K1, thay D-179 / D-181 Q2 / D-185 / D-186), tải bản ký trước Gửi duyệt mượn trả / lấy hàng trước (K2), **Hủy phiếu** khi tab Mở → Đã hủy (K3, ❓ hiểu "trạng thái Mở" = chưa giao), đơn giá lấy theo danh mục, khoá (K8); **đợt 2** Số serial từng dòng khi giao / trả mượn trả + ký gửi (K4), Nhập Excel danh mục hàng hóa + số dư tồn (K5), Người giao gõ tay ở nợ hàng / ký gửi (K6), nợ hàng bên kho theo Loại nợ (K7). **VERIFY:** `npm test` 795 xanh (1 ca phân quyền chập chờn, chạy riêng xanh); e2e QLTS 25/25. Chưa push / PR.

2026-12-10 — `qlts/bo-viec-cua-toi` (T124 B0, D-188 — SRS 58 Báo cáo công nợ): báo cáo phân biệt dữ liệu đóng thủ công (RP-BR11) — mượn trả chi tiết thêm SL hỏng / mất, Hình thức đóng; lấy hàng trước chỉ phiếu đã duyệt, Ngày xuất kho ghi "(đóng thủ công)", Hình thức đóng; nợ hàng NXK thêm SL không giao (đóng). **VERIFY:** npm test 793 đạt; commit cục bộ, chưa push.

2026-12-09 — `qlts/danh-muc-srs` (T119 B0, D-182 — người dùng "Đồng ý toàn bộ theo đề xuất"): Q5 số dư tồn kho không làm tồn âm, lý do + lịch sử điều chỉnh, ràng buộc ngày chốt; Q6 kho đã dùng / còn phiếu chưa đóng xét đủ 4 loại phiếu, tab Phiếu liên quan đủ 4 loại; Q4 nhãn Kho (Mã Sloc). Làm nền cho SRS 56 Danh mục dùng chung QLTS.

2026-12-09 — `qlts/lt-dong-thu-cong` (T117 Q2, Q3 — người dùng "Đồng ý theo đề xuất"): đóng phiếu lấy hàng trước thủ công bắt buộc Số chứng từ xử lý cho hàng đã giao chưa nhập kho; phiếu có Hợp đồng liên quan nhập kho không cần Mã ĐXMS. **VERIFY:** e2e QLTS 27/27 đạt.

2026-12-09 — `qlts/dong-xu-ly-no` (T115, D-179 — người dùng chọn phương án B): đóng phiếu mượn thủ công khi còn nợ phải xử lý **từng dòng còn nợ** — Lập phiếu xuất (Mã phiếu xuất) hoặc **Hỏng / mất** (số biên bản, loại giao dịch mới `HM`); hệ thống ghi giao dịch đủ số còn nợ (tồn sổ sách giảm, hết Đang cho mượn, thẻ kho "Ghi giảm hàng mượn hỏng / mất") rồi mới đóng; Ghi chú bắt buộc khi Lý do khác; khoá `qlts-proto-v8`. **VERIFY:** e2e QLTS 26/26 đạt.

2026-12-09 — `qlts/dong-thu-cong` (T115 B0b, D-178): **xong, PR #42 merge `039f768`**.

2026-12-09 — `qlts/comment-0812`: kho comment 08/12 (29 comment #554–#586). PLAN (người dùng 09/12: **không cho tồn kho âm**, thẻ kho ghi
theo số lượng từng lần nhập / xuất, được thêm trường ghi nhận rồi kết số). **BUILD xong, VERIFY:** `npm test` 771 xanh (1 ca eForm KĐT chập chờn khi chạy cả bộ, chạy riêng xanh); PR #40 (chưa merge main), deploy dtms-prototype-v2 bản 2026-12-09 (gộp tạm với PR #39 KĐT, bản đăng kiểm 0 lỗi console); đã trả lời + đóng 29 comment (#577 theo câu P-QLTS-18). Còn: người tích hợp merge #40:
- **Tồn kho (#577, #578 → P-QLTS-18):** tồn thực tế luôn ≥ 0. Mượn trả giữ chặn vượt tồn. Lấy hàng trước: giao cho đơn vị **không trừ tồn**;
  tiến độ ghi **SL nhập kho / SL xuất kho từng lần** (xuất ≤ nhập) → thẻ kho có Nhập / Xuất kho hàng lấy trước; dòng có thêm Mã Sloc (kho nhập).
  Nợ hàng nhập kho: lần giao bổ sung cộng tồn kho nhận; nợ hàng xuất kho: lần giao trừ tồn kho giao, chặn vượt tồn. Ký gửi không tác động.
  Màn tồn kho thêm cột Giao trước chờ nhập kho, Giao trước chờ xuất kho, Nợ chờ nhập, Nợ chờ xuất.
- **Danh sách 3 tab Mở / Đang giao / Đóng** (#554, #556, #557): lấy hàng trước, ký gửi, nợ hàng NXK; nút Xuất danh sách hàng hóa (#554).
- **Lấy hàng trước:** ĐXMS / Hợp đồng / Đề tài chọn hoặc nhập tay (#558, #560, #561), trường Đối tác (#559), bỏ "Nhận từ đơn hàng nào"
  (#562); form Lưu nháp / Xuất biên bản / Gửi duyệt (#563–#565, trạng thái Dự thảo); biên bản theo từng lần giao (#568); tiến độ 4 mục tuần tự
  (#569); sửa SL nhập / xuất kho (#570); cột Người nhận cuối sửa được (#571).
- **Nợ hàng NXK:** "SL yêu cầu" → "Số lượng theo phiếu" (#572); chỉ giao, không trả (#574, #581–#586); biên bản theo từng lần giao (#573);
  giao hết → Đóng.
- **Ký gửi:** Lưu nháp → Xuất tờ trình → tải bản ký → Gửi duyệt (#575); "Cập nhật gửi hàng" → "Cập nhật giao hàng" (#576).
- **Mượn trả #566:** phiếu Đóng chỉ TTMS / kho xem; đơn vị không thấy.

2026-12-08 — `qlts/comment-0712`: kho comment 07/12 (30 comment #523–#553): duyệt TTMS trên hệ thống cho mượn trả / lấy hàng trước / ký gửi (P-QLTS-16); lấy hàng trước Khác, bỏ Lý do, 3 cột dòng mới, tiến độ chỉ ngày + Mã ĐXMS, Cập nhật giao hàng, Bổ sung phụ lục; Nợ hàng NXK làm lại theo Blueprint F03 (bỏ PO – ASN); menu mới Theo dõi hàng ký gửi kho (P-QLTS-17); Công nợ đổi tên, mượn trả 2 tab, Công nợ theo phiếu NXK; bỏ Đơn vị tính (giữ Quản lý hàng hóa theo người dùng 08/12). `npm test` xanh. VERIFY — chờ duyệt PR, merge, deploy, trả lời comment.

## Việc đang làm

| Nhánh | Việc | Pha | PR |
|---|---|---|---|
| `qlts/dong-thu-cong` | Đóng phiếu mượn thủ công (D-178, T115 B0b) | VERIFY | — |

## Màn

| Mã | Màn | Route |
|---|---|---|
| SCR-QLTS-01…05 | Mượn trả: danh sách, thêm / sửa, chi tiết, cập nhật giao, cập nhật trả | `#/qlts/muon-tra`, `/create`, `/<mã>`, `/<mã>/edit` |
| SCR-QLTS-06…09 | Lấy hàng trước: danh sách, thêm / sửa (chọn ĐXMS / hợp đồng ĐTMS), chi tiết (giao hàng, phụ lục, tiến độ, duyệt) | `#/qlts/lay-truoc`… |
| SCR-QLTS-10…13 | Nợ hàng theo phiếu NXK (Blueprint F03): danh sách giao dịch, thêm / sửa, chi tiết, giao / trả bổ sung | `#/qlts/no-hang`… (`#/qlts/po` chuyển hướng) |
| SCR-QLTS-14…16 | Công nợ mượn trả (tab đơn vị / hàng hoá) / lấy hàng trước / theo phiếu NXK | `#/qlts/bao-cao/muon-tra` (`/<đơn vị>`), `/lay-truoc`, `/no-hang` |
| SCR-QLTS-17…19 | Quản lý kho: danh sách, thêm / sửa, chi tiết | `#/qlts/kho`… |
| SCR-QLTS-20…21 | Quản lý tồn kho, thẻ kho | `#/qlts/ton-kho`, `/<kho + mã hàng>` |
| SCR-QLTS-22 | (bỏ 10/12 D-183) Việc của tôi — QLTS không chạy BPMN | chuyển hướng `#/qlts/muon-tra` |
| SCR-QLTS-23 | Quản lý hàng hóa (giữ lại 08/12) | `#/qlts/hang-hoa` |
| SCR-QLTS-24 | (bỏ 07/12 #547) Quản lý đơn vị tính | chuyển hướng `#/qlts/ton-kho` |
| SCR-QLTS-25…27 | Theo dõi hàng ký gửi kho: danh sách, thêm / sửa, chi tiết (giao / trả, duyệt, đóng thủ công D-186) | `#/qlts/ky-gui`… |

## Điểm treo

P-QLTS-01 vai trò / phạm vi · 02 mẫu export · 03 đóng thủ công · 04 nhập / xuất từng phần · 05 PO / ASN / phiếu nhập kho khi chưa có SAP (viết lại 02/12) · 06 nối ĐTMS · 07 tên phân hệ · 08 mã phiếu / mã hàng · 09 còn theo dõi nợ hàng xuất kho? · 10 nguồn tồn kho · 11 việc của tôi (đã chốt D-183: không làm) · 12 danh mục kho · 13 nguồn đơn giá · 14 đơn vị theo người nhận, mã phiếu xuất bắt buộc · 15 danh mục dùng chung khi tích hợp SAP · 16 duyệt TTMS trên hệ thống (vênh MT-BR07 / LT-BR07; thao tác trạng thái của ứng dụng, không BPMN — D-183) · 17 ký gửi kho không cộng tồn · 18 không cho tồn âm, cột giao trước / nợ riêng · 19 đóng thủ công giao dịch nợ hàng (D-185 — **bỏ** T125, khách 10/12 không đóng thủ công) · 20 đóng thủ công phiếu ký gửi (D-186 — **bỏ** T125) · 03 đóng thủ công: **chốt** T125 không có, thay bằng Hủy phiếu khi chưa giao (chi tiết ở `js/data-qlts.js`, (i) từng màn).

## Đã xong

- 2026-12-09 `qlts/comment-0812` (PR #40, đã merge): kho comment 08/12 #554–#586, tồn không âm P-QLTS-18.
- 2026-12-08 `qlts/comment-0712` (PR #37, đã merge): kho comment 07/12 #523–#553.
- 2026-12-04 `qlts/comment-0412` (PR #35, đã merge): kho comment 04/12 #485, #487–#495.
- 2026-12-03 `qlts/comment-0312` (PR #20, đã merge): kho comment 03/12 #393–#426.
- 2026-12-02 `qlts/seed-huong-dan` (PR #16, đã merge): dữ liệu mẫu thêm, tour QLTS, menu "Nợ hàng theo phiếu NXK", comment #387 — còn trả lời comment #387 sau deploy.
- 2026-12-02 `qlts/comment-0212` (PR #15, đã merge): kho comment 02/12 + PO – ASN – Nhập kho, kho, tồn kho, việc của tôi.
- 2026-12-02 `qlts/cong-no-hang` (PR #14, đã merge): dựng phân hệ cho demo 03/12.
