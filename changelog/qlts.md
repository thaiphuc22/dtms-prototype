# Nhật ký — Quản lý tài sản (`qlts`)

> Mỗi PR một mục, mới nhất trên cùng: `## YYYY-MM-DD — <việc> (#PR)` + 2–5 gạch đầu dòng (màn, thay đổi, nguồn, điểm treo mới).

## 2026-12-04 — Kho comment review 04/12: mượn trả, biên bản, Danh mục dùng chung (nhánh `qlts/comment-0412`, T111, D-172)

- **Danh sách / chi tiết mượn trả** (SCR-QLTS-01, 03): bỏ cột Kho, Đề tài dự án (#487, #488) và ô Kho ở Thông tin chung (#489) vì đã quản lý theo dòng hàng; Tìm kiếm nâng cao vẫn lọc theo kho, đề tài. **Bỏ nút Đóng phiếu** của phiếu mượn trả (#490); phiếu tự đóng khi mọi dòng trả vật lý / lập phiếu xuất; Lấy hàng trước, PO giữ đóng thủ công (Q1). Báo cáo công nợ mượn trả bỏ cột Kết thúc. Dữ liệu mẫu: phiếu đóng thủ công đổi thành lập phiếu xuất.
- **Chặn vượt tồn** (#485, Q4): Số lượng yêu cầu ≤ Tồn tại kho của mã hàng tại Mã Sloc (nhiều dòng cùng mã + Sloc so tổng) khi Lưu, Nhập Excel và khi Thủ kho **Cập nhật giao hàng** (cột Tồn tại kho trong hộp thoại; nút giao toàn bộ lấy theo tồn).
- **Biên bản** (#491–#494): tick ở hộp thoại giao / trả → Xác nhận → lưu rồi mở ngay **Biên bản bàn giao tài sản / Biên bản trả hàng** sửa được (số, ngày lập, địa điểm, đại diện hai bên, chất lượng / tình trạng, ghi chú từng dòng, ý kiến, số bản) → **Xuất biên bản** (tệp vào tab Hồ sơ, nội dung đã sửa lưu cho lần xuất sau). Thao tác khác › Xuất biên bản theo ngày dùng cùng hộp thoại (chọn ngày). Bố cục giả lập P-QLTS-02.
- **Nhóm menu Danh mục dùng chung** (#495, Q2, Q3): Quản lý hàng hóa (SCR-QLTS-23, mới), Quản lý đơn vị tính (SCR-QLTS-24, mới), Quản lý kho, Quản lý tồn kho — thêm / sửa bằng hộp thoại, xoá khi chưa dùng (đã dùng thì ngừng hoạt động). Ô Mã hàng hoá / Đơn vị tính / đơn giá của phiếu đọc danh mục. Tồn kho **Thêm mới / Sửa / Xoá số dư** kho × mã hàng (phát sinh vẫn tự tính; xoá khi chưa phát sinh). Điểm treo mới **P-QLTS-15** (khoá danh mục khi tích hợp SAP, gộp với SCR-68), viết lại P-QLTS-03, 12. Khoá lưu máy `qlts-proto-v4`.
- e2e `qlts.spec.mjs` 18 ca (sửa ca mượn trả / quá hạn / giao trả theo biên bản; thêm ca #485, #487–#489, #495); `qlts-tour.spec.mjs` khoá v4. File dùng chung: `js/tour.js` (khoá v4, bước Đóng phiếu → Biên bản, tour 4 thêm hàng hóa / đơn vị tính).

## 2026-12-03 — Kho comment review 03/12: mượn trả, tồn kho (nhánh `qlts/comment-0312`)

- **Danh sách mượn trả** (SCR-QLTS-01): 3 tab trạng thái Mở / Đang giao / Đóng, mặc định Mở (#393); bỏ Số dòng hàng hoá, Tiến độ giao, Tiến độ trả, thêm **Tổng số lượng**, **Tổng tiền** (#399–#401); phiếu quá hạn tô đỏ cả dòng (#403).
- **Thêm / sửa phiếu mượn** (SCR-QLTS-02): Đơn vị yêu cầu → **Người nhận quản lý tài sản** (đơn vị lấy theo người nhận, #409), Mục đích mượn → **Loại mượn** (#394), Ghi chú → **Trích yếu nội dung mượn** (#395); bỏ Kho, Đề tài / dự án ở đầu phiếu (#404, #406) — mỗi dòng hàng có **Mã Sloc** (#410), **Tồn tại kho** (#414), **Đơn giá / Thành tiền**, **Đề tài dự án** chọn nhiều thay Nguồn gốc hàng (#411); ô Mã hàng hoá tìm / lọc theo danh mục, tự điền tên, ĐVT, đơn giá, Sloc (#412). Nhập Excel theo cột mới.
- **Giao / trả** (SCR-QLTS-03): Cập nhật giao hàng có Người giao, Vị trí giao, Chất lượng tài sản từng dòng (#420); Cập nhật trả hàng có Người trả, Tình trạng lúc trả và **Loại trả từng dòng** — Trả hàng vật lý / Lập phiếu xuất kèm Mã phiếu (#423, #425); xuất **biên bản bàn giao / trả hàng theo ngày** — tick ở hộp thoại hoặc chọn ngày ở Thao tác khác (#422, #426).
- **Quản lý tồn kho** (SCR-QLTS-20, 21): thêm Đơn giá, Giá trị tồn, tổng giá trị tồn (#415). Điểm treo mới P-QLTS-13 (nguồn đơn giá), P-QLTS-14 (đơn vị theo người nhận; mã phiếu xuất bắt buộc). Khoá lưu máy `qlts-proto-v3`.
- e2e `qlts.spec.mjs` 15 ca (sửa ca mượn trả theo trường mới, thêm 4 ca 03/12). File dùng chung: `js/tour.js` (khoá dữ liệu v3, lời bước tour Mượn trả).

## 2026-12-02 — Dữ liệu mẫu, tour Hướng dẫn, tên menu, comment #387 (nhánh `qlts/seed-huong-dan`)

- **Dữ liệu mẫu** thêm cho demo 03/12: 16 phiếu mượn trả, 10 phiếu lấy hàng trước, 10 đơn hàng PO (12 ASN), 6 kho (thêm Kho sản phẩm mẫu — Nhà máy SXTN, Kho dự án vô tuyến — Tòa nhà R&D), 31 dòng tồn đầu kỳ; đủ trạng thái (mở, đang giao, quá hạn, trả một phần, tự đóng, đóng thủ công). Mã MT- / LT- / PO- / ASN- đánh theo ngày tạo khi sinh dữ liệu. Khoá lưu máy đổi thành `qlts-proto-v2` để người xem nhận bộ mới.
- **Nút Hướng dẫn**: tab tour mới **Quản lý tài sản** — 5 tour (Mượn trả, Lấy hàng trước, Nợ hàng theo phiếu NXK, Kho / tồn kho, Việc của tôi + báo cáo công nợ). Đang ở phân hệ QLTS thì danh sách tour mở sẵn tab này; tour nạp lại dữ liệu mẫu QLTS, hỏi trước nếu dữ liệu đã sửa. File dùng chung `js/tour.js`.
- **Tên menu**: "Đơn hàng PO – Giao hàng – Nhập kho" về tên cũ **Nợ hàng theo phiếu NXK** (người dùng 02/12: giữ màn PO, chỉ đổi tên menu).
- **Comment #387** (bỏ cột Mã PO vì không rõ nguồn): bỏ Mã PO nội bộ khỏi danh sách, form, chi tiết, báo cáo, việc của tôi, thẻ kho; số đơn hàng hiện là **Số PO SAP** (bắt buộc, không trùng). Mã nội bộ chỉ còn trong đường dẫn.
- e2e: `qlts.spec.mjs` 11 ca (mã mới, đếm báo cáo theo Tổng số bản ghi, ca #387 + menu + tồn không âm); `qlts-tour.spec.mjs` 6 ca.

## 2026-12-02 — Kho comment review 02/12 + PO – ASN – Nhập kho, Quản lý kho, Tồn kho, Việc của tôi (nhánh `qlts/comment-0212`)

- Kho comment 02/12: #332 Xuất Excel tab Danh mục hàng hoá; #333 nút **Xuất tờ trình** ở hàng nút chính (mượn trả, lấy hàng trước); #357 đính kèm tệp ở cả lần giao và lần trả (vào tab Hồ sơ + cột Tệp đính kèm ở Lịch sử giao trả); #360 form Lấy hàng trước theo thứ tự Đề tài / dự án → ĐXMS → Hợp đồng.
- Cập nhật tiến độ lấy hàng trước (#334–#336, #339–#341): bảng Danh mục hàng hoá có ô chọn để cập nhật một / nhiều dòng; Đã nhập kho / KCS / xuất kho chỉ **Có / Không**; Tình trạng bắt buộc, bỏ "Giữ nguyên" và "Chưa có đề xuất mua".
- **Nợ hàng theo phiếu NXK → chuỗi PO – ASN – Nhập kho** (chỉ đạo người dùng 02/12, P-QLTS-05 viết lại, P-QLTS-09 mới): PO lập từ hợp đồng ĐTMS (dòng hàng điền từ danh mục hàng của hợp đồng) → ghi nhận giao hàng của NCC (ASN) → phiếu nhập kho theo ASN (nhập đạt / không đạt + lý do); NCC còn nợ = đặt − nhập đạt; đóng PO thủ công; báo cáo **Công nợ nhà cung cấp theo PO**. Đường dẫn `#/qlts/no-hang` cũ chuyển sang `#/qlts/po`.
- #342 **Quản lý kho** (danh sách, thêm / sửa / xem / xoá, ngừng hoạt động; ô Kho của phiếu lấy từ danh mục) và **Quản lý tồn kho** (tồn theo kho × mã hàng: sổ sách, đang cho mượn, tại kho, đang về theo PO; thẻ kho) — P-QLTS-10, 12. #356 **Việc của tôi** sinh từ trạng thái phiếu (P-QLTS-11).
- Màn mới SCR-QLTS-17…22; e2e `qlts.spec.mjs` 10 ca (thay ca Nợ hàng NXK bằng ca PO, kho, tồn kho, việc của tôi). File dùng chung: `js/phan-he.js` (mô tả thẻ phân hệ), `modules.json` (nhãn) + `.github/CODEOWNERS` sinh lại.

## 2026-12-02 — Dựng phân hệ Quản lý tài sản cho demo 03/12 (nhánh `qlts/cong-no-hang`)

- Phân hệ mới, sidebar riêng; thẻ COMING_SOON "Quản lý hàng hóa đề tài dự án" ở Danh sách Phân hệ mở thành **Quản lý tài sản** (P-QLTS-07). Persona mới **Thủ kho** (Phùng Văn Đạt).
- **Mượn trả tài sản** (F01): phiếu đề xuất mượn, giao / trả hàng loạt nhiều dòng (trả thực / xuất kho kèm mã phiếu xuất), quá hạn, tự đóng khi trả đủ, đóng thủ công có lý do (P-QLTS-03), lịch sử giao trả, hồ sơ.
- **Lấy hàng trước** (F02): chọn ĐXMS / hợp đồng trên ĐTMS, gợi ý lý do theo hồ sơ, card "Hồ sơ mua sắm trên ĐTMS"; cập nhật tiến độ (tình trạng mua, nhập kho, KCS, xuất kho) theo dòng hoặc hàng loạt, tự đóng khi xuất hết (P-QLTS-04, 06).
- **Nợ hàng theo phiếu NXK** (F03): một phiếu một giao dịch, nợ ban đầu tự tính, giao / trả bổ sung nhiều lần đến Đã hoàn tất; nợ nhập kho chọn hợp đồng ĐTMS (P-QLTS-05, 06). **Báo cáo công nợ** (F04) 3 màn, mặc định chỉ dòng còn nợ.
- Điểm treo P-QLTS-01…08; e2e `qlts.spec.mjs` 6 ca; sửa `phan-he.spec.mjs` theo thẻ mới.
