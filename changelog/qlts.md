# Nhật ký — Quản lý tài sản (`qlts`)

> Mỗi PR một mục, mới nhất trên cùng: `## YYYY-MM-DD — <việc> (#PR)` + 2–5 gạch đầu dòng (màn, thay đổi, nguồn, điểm treo mới).

## 2026-12-11 — Mã WBS mẫu trong file Nhập Excel phiếu mượn (T127)

- **Mượn trả — file mẫu Nhập Excel:** giá trị mẫu cột Mã WBS đổi `WBS-KHCN-014.01` → `WBS-DT-014.01`, khớp ví dụ trong tài liệu đặc tả Mượn trả tài sản V0.5 (AC-0002-17).

## 2026-12-11 — Trường dữ liệu theo Tool Rà soát tồn kho (T127, D-194)

- **Quản lý hàng hóa:** thêm Loại hạch toán (chọn từ danh mục, lọc nâng cao), Mã hệ thống cũ, Mã tương đương (nhiều mã, không trùng mã hàng, tự bỏ trùng) — bảng, hộp thoại, tìm kiếm, file Nhập Excel.
- **Quản lý kho:** thêm Plant (mã nhà máy SAP của Sloc) ở danh sách, form, chi tiết.
- **Dòng hàng** (form, chi tiết, file Nhập Excel): phiếu mượn thêm Batch, Mã WBS, Vị trí cụ thể, Trạng thái hàng hóa; lấy hàng trước thêm Batch, Mã WBS (Đề tài, Hợp đồng đã có ở đầu phiếu); ký gửi thêm Batch, Mã WBS, Số hợp đồng, Vị trí cụ thể, Trạng thái hàng hóa. Đều tùy chọn, chỉ ghi nhận — không đổi cách tính tồn.
- Không thêm tính năng (D-193). Điểm treo mới **P-QLTS-21** (bộ giá trị Loại hạch toán, Mã tương đương), **P-QLTS-22** (Trạng thái hàng hóa, danh mục vị trí, số dư theo đề tài / WBS / batch / hợp đồng).
- Khoá dữ liệu `qlts-proto-v10`. e2e: thêm 1 ca T127.

## 2026-12-10 — Kho comment 10/12 (11 comment #633–#644)

- **Thêm 3 trường nhập tay** Part number / Ký mã hiệu NSX, Hãng sản xuất và xuất xứ, Số serial: Quản lý hàng hóa (#633 — bảng, hộp thoại, Nhập Excel), dòng hàng phiếu mượn (#636), lấy hàng trước (#639, đổi nhãn Ký mã hiệu nhà sản xuất), ký gửi (#643) — chọn mã hàng điền sẵn 2 trường đầu theo danh mục; hiện ở bảng Danh mục hàng hoá của chi tiết, file Nhập Excel cùng cột.
- **Phiếu mượn:** form chỉ **Lưu nháp** / **Gửi duyệt** (#634); **Xuất biên bản mượn** (đổi tên từ Xuất tờ trình) ở màn chi tiết ngay sau khi lưu (#635); **Bổ sung phụ lục** giống lấy hàng trước — tab Phụ lục, cột SL phụ lục, SL được giao = yêu cầu + phụ lục (#638).
- **Biên bản bàn giao theo từng lần giao / trả** (mã lần …-G01 / …-T01, nút ở từng lần trong tab Lịch sử giao trả; bỏ xuất theo ngày ở Thao tác khác): mượn trả (#637), ký gửi (#644).
- **Danh sách lấy hàng trước, ký gửi chia tab theo từng trạng thái** giống Mượn trả (#640, #642; thay 3 tab Mở / Đang giao / Đóng của #554, #557); TTMS mở sẵn Chờ duyệt.
- Khoá dữ liệu `qlts-proto-v9`. e2e: sửa 5 ca theo màn mới, thêm 1 ca (#633, #636, #638).

## 2026-12-10 — Theo trả lời khách 10/12 (T125, D-191)

- **Bỏ đóng thủ công** ở mượn trả, lấy hàng trước, nợ hàng NXK, ký gửi (QLTS_Q_0003, 0015, 0029, 0041): gỡ Đóng phiếu / Đóng giao dịch, Hỏng / mất, cột SL hỏng / mất, Hình thức đóng, SL không giao (đóng) ở báo cáo (thay T115, T117 Q2, T121, T122, T124).
- **Hủy phiếu** (Thao tác khác) khi phiếu ở tab Mở — chưa giao / chưa cập nhật tiến độ; bắt buộc lý do → trạng thái **Đã hủy** ở tab Đóng (❓ cách hiểu "trạng thái Mở" hỏi lại khách).
- Mượn trả, lấy hàng trước: **phải tải bản ký** tờ trình / biên bản đề xuất trước khi Gửi duyệt; đơn giá mượn trả lấy theo danh mục hàng hóa, không sửa (QLTS_Q_0008).
- **Số serial** từng dòng khi giao / trả (mượn trả, ký gửi — Q_0004, Q_0044); **Người giao** chọn người dùng hoặc gõ tay (nợ hàng, ký gửi — Q_0031, Q_0040); nợ hàng: **kho ở bên nhận** (nợ nhập kho) / **bên giao** (nợ xuất kho) (Q_0032).
- **Nhập Excel** danh mục hàng hóa và số dư tồn kho (Q_0024). e2e: bỏ 5 ca đóng thủ công, thêm 2 ca T125.

## 2026-12-10 — Báo cáo công nợ: phân biệt đóng thủ công (T124, D-188)

- SCR-QLTS báo cáo mượn trả (Chi tiết theo hàng hóa): thêm cột **SL hỏng / mất** và **Hình thức đóng** (Thủ công / Tự động).
- Báo cáo lấy hàng trước: chỉ phiếu **đã duyệt**; Ngày xuất kho ghi "(đóng thủ công)" khi xuất do đóng; cột **Hình thức đóng**.
- Báo cáo nợ hàng theo phiếu NXK: cột **SL không giao (đóng)**. Căn cứ BP-QLTS RP-BR11; e2e thêm 1 ca T124.

## 2026-12-10 — Ký gửi kho: đóng phiếu thủ công (T122, D-186)

- SCR-QLTS-27: Thao tác khác > **Đóng phiếu** (Thủ kho, phiếu đã duyệt chưa trả hết): hộp thoại liệt kê dòng chưa giao / đang ký gửi; bắt buộc **Lý do đóng** (danh mục `kgCloseReasons`); còn hàng đang ký gửi tại kho thì bắt buộc **Số chứng từ xử lý**; Ghi chú bắt buộc khi Lý do khác.
- Sau khi đóng: trạng thái **Đóng thủ công** (tab Đóng), dòng "Đóng thủ công", cột **SL xử lý khi đóng**, SL đang ký gửi về 0; không cập nhật giao / trả; không tác động tồn kho; kho hết phiếu chưa đóng thì ngừng hoạt động được.
- P-QLTS-20 mới (giả lập, chờ khách). e2e thêm 2 ca T122.

## 2026-12-10 — Nợ hàng theo phiếu NXK: đóng giao dịch thủ công (T121 Q2, D-185)

- SCR-QLTS-12: Thao tác khác > **Đóng giao dịch** (Thủ kho, giao dịch chưa Đóng): hộp thoại liệt kê dòng còn nợ; bắt buộc **Lý do đóng** (danh mục `nhCloseReasons`) và **Số chứng từ xử lý**, Ghi chú bắt buộc khi Lý do khác.
- Sau khi đóng: còn nợ về 0, dòng "Đóng thủ công", cột **SL không giao (đóng)**; không ghi thẻ kho, hết Nợ chờ nhập / chờ xuất; không sửa, không cập nhật giao; thông báo đầu màn + các ô Hình thức / Người / Thời điểm / Lý do / Số chứng từ đóng. Danh sách tab Đóng thêm cột **Hình thức đóng**.
- P-QLTS-19 mới (giả lập, chờ khách). e2e thêm ca T121 Q2.

## 2026-12-10 — Bỏ Việc của tôi QLTS, duyệt TTMS không chạy BPMN (D-183)

- Bỏ menu + màn **Việc của tôi** (SCR-QLTS-22); route `#/qlts/viec-cua-toi` chuyển về Mượn trả. QLTS không chạy quy trình BPMN nên không sinh công việc.
- Duyệt / Từ chối của TTMS giữ nguyên trên Chi tiết phiếu, là **thao tác trạng thái của ứng dụng** (không eForm, không luật nút); TTMS tìm phiếu ở tab Chờ duyệt (mượn trả) hoặc bộ lọc Trạng thái (lấy hàng trước, ký gửi). P-QLTS-11 chốt, P-QLTS-16 cập nhật phần "Thật".
- Tour cụm 5 đổi "Việc của tôi" → "Phiếu chờ duyệt"; e2e thay ca Việc của tôi bằng ca D-183, ca từ chối lấy hàng trước mở lại phiếu từ đường dẫn sửa.

## 2026-12-09 — Danh mục dùng chung: số dư tồn kho không làm tồn âm + lịch sử điều chỉnh; kho đã dùng xét đủ 4 loại phiếu; nhãn Kho (Mã Sloc) (T119 Q4–Q6)

- T119 Q5 (D-182): SCR-QLTS-20 / 21 hộp thoại Sửa số dư bắt buộc **Lý do điều chỉnh**; chặn khi số dư mới làm **tồn sổ sách âm** ở bất kỳ ngày phát sinh nào hoặc **tồn thực tế tại kho âm** (đang cho mượn, giao trước chờ xuất kho); ngày chốt không sau hôm nay, không sau ngày phát sinh đầu tiên (mặc định = ngày đó khi tạo số dư cho dòng đã có phát sinh). Thẻ kho thêm thẻ **Lịch sử điều chỉnh số dư**.
- T119 Q6: kho **đã dùng** (chặn xoá) và **còn phiếu chưa đóng** (chặn ngừng hoạt động) xét đủ mượn trả, **lấy hàng trước**, **nợ hàng NXK**, ký gửi (trước chỉ mượn trả + ký gửi); đổi tên kho lan sang phiếu lấy hàng trước, nợ hàng; SCR-QLTS-19 tab Phiếu liên quan hiện đủ 4 loại.
- T119 Q4: nhãn dòng hàng "Mã Sloc" → **Kho (Mã Sloc)** (phiếu mượn), "Mã Sloc (kho nhập)" → **Kho nhập (Mã Sloc)** (lấy hàng trước); danh mục kho "Mã kho SAP" → **Mã kho SAP (Sloc)**.
- e2e `qlts.spec.mjs` thêm 2 ca T119 (số dư, kho); ca Danh mục dùng chung nhập lý do khi sửa số dư.

## 2026-12-09 — Lấy hàng trước: đóng thủ công cần chứng từ cho hàng giao trước chưa nhập kho; có Hợp đồng thì nhập kho không cần Mã ĐXMS (T117 Q2, Q3)

- Người dùng chốt 09/12 (T117 Q2, cùng hướng D-179): SCR-QLTS-08 popup Đóng phiếu liệt kê các dòng **đã giao cho đơn vị nhưng chưa nhập kho** (SL đã giao, đã nhập kho, giao trước chưa nhập) và bắt buộc **Số chứng từ xử lý** từng dòng (phiếu nhập / xuất SAP hoặc biên bản); ghi vào Lịch sử cập nhật ("Xử lý giao trước chưa nhập kho"), cột Ngày xuất kho hiện "Đóng thủ công · CT …". Ghi chú bắt buộc khi Lý do khác. Phần đã nhập chưa xuất vẫn ghi một lần xuất kho (P-QLTS-18).
- Sửa lỗi cùng chỗ: đóng thủ công trước đây ghi xuất kho **mọi** số đã nhập chưa xuất, kể cả hàng còn nằm trong kho (chưa giao đơn vị) → tồn sổ sách giảm sai. Nay chỉ ghi xuất kho phần **đã nhập, đã giao, chưa xuất** (= Giao trước chờ xuất kho); hàng đã nhập chưa giao vẫn trong tồn. P-QLTS-03 sửa câu.
- T117 Q3: Cập nhật tiến độ — phiếu có **Hợp đồng liên quan** coi như đã có Mã ĐXMS (hợp đồng luôn đi sau ĐXMS), nhập kho được; dữ liệu mẫu LT-000006 hết trái luật. P-QLTS-03, P-QLTS-04 sửa câu.
- e2e `qlts.spec.mjs` thêm ca T117 (nhập kho phiếu chỉ có hợp đồng, giao vượt số đã nhập rồi đóng thủ công — chặn khi thiếu chứng từ, ghi lịch sử).

## 2026-12-09 — Đóng phiếu mượn thủ công phải xử lý phần còn nợ (D-179, T115 phương án B) (#43)

- Người dùng chốt 09/12: đóng thủ công không được để hàng còn ở đơn vị mà tồn tại kho vẫn tính (D-178 để phần còn nợ "thôi theo dõi", tồn sổ sách không đổi → tồn tại kho cao hơn thực tế).
- SCR-QLTS-03 popup Đóng phiếu: bảng các dòng còn nợ, mỗi dòng chọn **Lập phiếu xuất** (Mã phiếu xuất) hoặc **Hỏng / mất** (số biên bản), bắt buộc; hệ thống ghi giao dịch `XK` / `HM` đủ số còn nợ rồi đóng. Phần chưa giao chỉ khép lại. Ghi chú bắt buộc khi Lý do khác; danh sách lý do đổi câu.
- Loại giao dịch mới **Hỏng / mất** (`HM`): tính như đã trả, giảm tồn sổ sách, thẻ kho "Ghi giảm hàng mượn hỏng / mất". Tab Lịch sử giao trả cột "Mã phiếu xuất / số biên bản".
- Dữ liệu mẫu: phiếu bàn đo ESD đóng thủ công có 1 dòng Lập phiếu xuất + 1 dòng Hỏng / mất. Khoá lưu máy `qlts-proto-v8` (`js/tour.js`, `e2e/qlts-tour.spec.mjs`); e2e ca đóng thủ công kiểm chặn khi thiếu chứng từ, tồn sổ sách giảm đúng số còn nợ.

## 2026-12-09 — Phiếu mượn trả có lại đóng thủ công (D-178, T115 B0b) (#42)

- Người dùng chốt 09/12 (T115 Q5): phiếu mượn trả **vừa tự đóng vừa đóng thủ công** (BBLV 01/12 §2.2, MT-BR19, CM-BR08/09) — thay review 04/12 #490 / D-172 phần phiếu mượn.
- SCR-QLTS-03: **Đóng phiếu** ở Thao tác khác khi phiếu Đã duyệt / Đang giao, chỉ TTMS + Thủ kho; popup nêu số dòng chưa trả đủ, SL chưa giao / còn nợ, lý do bắt buộc (danh sách mới `mtCloseReasons`) + ghi chú. Sau đóng: dòng **Đã trả đủ**, số lượng thực tế giữ nguyên, không sinh giao dịch trả; phần còn nợ thôi tính **Đang cho mượn** (tồn sổ sách không đổi). Thông tin chung thêm **Hình thức đóng** Tự động / Thủ công; tab Lịch sử giao trả có dòng Đóng thủ công.
- SCR-QLTS-01: tab Đóng thêm cột **Hình thức đóng**. Dữ liệu mẫu: phiếu bàn đo ESD đổi thành đóng thủ công. P-QLTS-03 sửa câu. Khoá lưu máy `qlts-proto-v7`.
- e2e `qlts.spec.mjs` viết lại ca #490 thành ca đóng thủ công (người lập không thấy nút, lý do bắt buộc, trạng thái dòng, số lượng, tồn kho, lịch sử, cột danh sách); `qlts-tour.spec.mjs` khoá v7. File dùng chung: `js/tour.js` (khoá v7).

## 2026-12-09 — Kho comment review 08/12: không cho tồn kho âm, lấy hàng trước nhập / xuất theo số lượng, 3 tab, dự thảo (#40)

- **Tồn kho không âm** (#577, #578 → **P-QLTS-18** mới, người dùng 09/12): giao hàng lấy trước cho đơn vị không trừ tồn; tồn chỉ tăng khi nhập kho, giảm khi xuất kho. Quản lý tồn kho thêm cột **Giao trước chờ xuất kho** (trừ Tồn thực tế tại kho), **Giao trước chờ nhập kho**, **Nợ chờ nhập**, **Nợ chờ xuất**; thẻ kho ghi Nhập / Xuất kho hàng lấy trước, Nhập / Xuất kho hàng nợ theo số lượng từng lần. Nợ hàng xuất kho chặn giao vượt tồn tại kho; mượn trả giữ chặn vượt tồn.
- **Lấy hàng trước** (#558–#571): Đề tài / dự án, ĐXMS, Hợp đồng chọn hoặc nhập tay (bỏ Khác + Mã đề tài); thêm **Đối tác** (danh mục nhà cung cấp hoặc nhập tay); bỏ Nhận từ đơn hàng nào; dòng thêm Mã hàng hoá (tự điền tên, ĐVT) và **Mã Sloc (kho nhập)**; form **Lưu nháp → Xuất biên bản → Gửi duyệt** (trạng thái Dự thảo); **Cập nhật tiến độ** tuần tự Mã ĐXMS → nhập kho → KCS → xuất kho, **số lượng nhập / xuất kho từng lần** (xuất ≤ đã nhập), dòng xuất đủ → Ngày xuất kho, mọi dòng xuất đủ → tự đóng; đóng thủ công ghi một lần xuất phần đã nhập; **Người nhận cuối** từng lần giao, sửa được; **biên bản giao hàng theo từng lần giao**. Viết lại P-QLTS-03, 04.
- **Nợ hàng theo phiếu NXK** (#572–#574, #581–#586): "SL yêu cầu" → **Số lượng theo phiếu**; chỉ còn **giao** (bỏ trả) — Cập nhật giao hàng, Lịch sử giao hàng, trạng thái dòng Chưa giao / Đã giao một phần / Đã giao đủ; trạng thái Mở / Đang giao / Đóng; biên bản giao hàng theo từng lần giao (#573); Công nợ theo phiếu NXK đổi nhãn theo.
- **Ký gửi kho** (#575, #576): Lưu nháp → Xuất tờ trình → tải tờ trình đã ký → Gửi duyệt (chưa có tệp tải lên thì không gửi được); "gửi hàng" → **giao hàng**. **Danh sách 3 tab Mở / Đang giao / Đóng** + **Xuất danh sách hàng hóa** cho lấy hàng trước, nợ hàng NXK, ký gửi (#554, #556, #557). **Mượn trả** (#566): phiếu Đóng chỉ TTMS / kho xem, đơn vị không thấy tab Đóng. Việc của tôi thêm việc gửi duyệt phiếu dự thảo. Viết lại P-QLTS-10, 11, 16, 17. Khoá lưu máy `qlts-proto-v6`.
- e2e `qlts.spec.mjs` 20 ca (viết lại ca lấy hàng trước — nhập tay, dự thảo, giao trước, tiến độ tuần tự, tồn kho; nợ hàng — chỉ giao, chặn vượt tồn; ký gửi — tờ trình đã ký; thêm ca 3 tab + #566); `qlts-tour.spec.mjs` khoá v6. File dùng chung: `js/tour.js` (khoá v6, lời tour 2–4 theo màn mới, bước 1 tour 2 chỉ ô Đề tài / dự án nhập tay).

## 2026-12-08 — Kho comment review 07/12: duyệt TTMS, lấy hàng trước, Nợ hàng NXK theo Blueprint, ký gửi kho, công nợ (nhánh `qlts/comment-0712`, PR #37)

- **Duyệt trên hệ thống** (#538, #551, #552): phiếu mượn, lấy hàng trước, ký gửi — Lưu là gửi Trung tâm Mua sắm duyệt (**Chờ duyệt**); TTMS **Duyệt / Từ chối** (bắt buộc lý do) ngay ở chi tiết; bị từ chối thì người lập sửa và gửi lại; chỉ phiếu **Đã duyệt** mới giao hàng / cập nhật tiến độ. Tab Lịch sử phê duyệt; mượn trả 5 tab (Chờ duyệt · Đã duyệt · Đang giao · Đóng · Từ chối, TTMS mặc định Chờ duyệt); Việc của tôi có việc duyệt (TTMS) và sửa gửi lại (người lập). Phạm vi dữ liệu hai cấp TTMS + đơn vị. Điểm treo mới **P-QLTS-16** (vênh MT-BR07 / LT-BR07 "trình ký ngoài hệ thống"; thật: BPMN một bước TTMS duyệt).
- **Lấy hàng trước** (#533–#545): Đề tài / dự án thêm **Khác** + ô mã đề tài (#533); bỏ Lý do (#534) — tình trạng mua tự suy; dòng hàng thêm Ký mã hiệu nhà sản xuất, Đối tác giao, Ngày giao hàng dự kiến (#535–#537, cả Nhập Excel); tiến độ chỉ ghi **Ngày nhập kho / Ngày KCS / Ngày xuất kho** + **Mã ĐXMS** (#539–#543); nút **Cập nhật giao hàng** (ngày, đơn vị nhận, SL từng dòng, không vượt SL yêu cầu + phụ lục, #544) và **Bổ sung phụ lục** (#545); Đóng phiếu vào Thao tác khác.
- **Nợ hàng theo phiếu NXK làm lại theo Blueprint F03** (#549, #550): giao dịch nợ hàng gắn một phiếu nhập / xuất kho (không trùng phiếu), dòng có SL yêu cầu / đã giao ban đầu / nợ ban đầu, Đơn vị giao / nhận theo dòng; giao / trả bổ sung theo đợt → Chưa xử lý / Đang xử lý / Đã hoàn tất; biên bản bàn giao. **Bỏ màn PO – ASN – nhập kho** (đường dẫn cũ chuyển hướng; tồn kho bỏ cột Đang về theo PO). Viết lại P-QLTS-05, 09.
- **Theo dõi hàng ký gửi kho** (menu mới, #553): phiếu ký gửi (thời gian ký gửi, kho, danh mục hàng gõ tay / Nhập Excel) → Chờ duyệt → Đã duyệt → Đã gửi hàng → Trả một phần / Trả hết; cập nhật gửi / trả theo đợt, quá hạn, xuất tờ trình, biên bản bàn giao. Không cộng tồn kho (P-QLTS-17 mới).
- **Công nợ** (#523–#532): nhóm menu "Báo cáo công nợ" → **Công nợ**, bỏ chữ "Báo cáo" ở tên (#523, #524); Công nợ mượn trả 2 tab — **Tổng hợp theo đơn vị** (mặc định; giá trị còn nợ, lần trả gần nhất, nợ lâu nhất — bấm đơn vị xem chi tiết) và **Chi tiết theo hàng hóa** (Trạng thái phiếu cột đầu, bỏ Kho; thêm ngày giao, ngày trả gần nhất, số ngày nợ) (#530–#532); **Công nợ theo phiếu NXK** thay công nợ PO: chỉ ô tìm kiếm (đơn vị, trạng thái hàng hoá…), bỏ NCC / hợp đồng, thêm mã giao dịch, nội dung, ngày tạo, ngày cập nhật (#525–#529). Bỏ menu Quản lý đơn vị tính (#547; P-QLTS-15); **giữ lại Quản lý hàng hóa** theo người dùng 08/12 (#546 không làm). Khoá lưu máy `qlts-proto-v5`.
- e2e `qlts.spec.mjs` 19 ca (thêm duyệt, lấy hàng trước ngày / giao / phụ lục / từ chối, Nợ hàng NXK, ký gửi, tab công nợ; bỏ ca PO, ĐVT; ca hàng hóa giữ); `qlts-tour.spec.mjs` khoá v5. Sửa lỗi ô ngày nhận ngày không có thật (35/12). File dùng chung: `js/tour.js` (khoá v5, viết lại 5 tour QLTS theo màn mới, tour 4 có bước Quản lý hàng hóa).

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
