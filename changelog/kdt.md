# Nhật ký — Khoản đầu tư (MS13, MS14) (`kdt`)

> Mỗi PR một mục, mới nhất trên cùng: `## YYYY-MM-DD — <việc> (#PR)` + 2–5 gạch đầu dòng (màn, thay đổi, nguồn, điểm treo mới).
> Lịch sử trước T77: [lich-su-chung.md](lich-su-chung.md).

## 2026-12-09 — Kho comment KĐT đợt 2: bỏ cột Hồ sơ gốc, bỏ Đã chuyển quy trình, Tên khoản đầu tư (nhánh `kdt/dieu-chinh`)

- **Người dùng 09/12 "Đồng ý toàn bộ theo đề xuất"** (Nhi #592–#596, huylx4 #279, #206).
- **#592, #593:** bỏ cột **Hồ sơ gốc** ở Danh sách hồ sơ chủ trương / phê duyệt KĐT (cả Xuất Excel) — hồ sơ gốc, lần điều chỉnh xem ở card Thông tin điều chỉnh của Chi tiết hồ sơ.
- **#595, #596, #279:** bỏ trạng thái **Đã chuyển quy trình** (thay #177 / Q-KDT-04) — hồ sơ kết thúc do chuyển quy trình hiện **Dừng xử lý** ở danh sách, bộ lọc, Chi tiết KĐT, Chi tiết hồ sơ (`js/screens.js` dùng chung — chỉ `kdtGeneralInfo`), Thông báo chuyển luồng (kèm "Chuyển quy trình"); lý do ở Bước hiện tại "Kết thúc — đã chuyển quy trình (mã mới)". Hồ sơ ĐXMS giữ nguyên.
- **#594:** Thêm mới hồ sơ chủ trương — ô **Tên khoản đầu tư** bắt buộc, người lập nhập (thay "Tên KĐT = Tên hồ sơ" của Q10, D-175); Mã KĐT vẫn sinh khi Gửi; hồ sơ điều chỉnh chỉ xem KĐT của hồ sơ gốc.
- **#206:** giữ Loại khoản đầu tư (khóa, tự điền theo đề tài — quyết định 28/11), chỉ trả lời. E2E: kdt-comment-0912 thêm 2 ca; sửa 8 spec theo ô Tên khoản đầu tư / trạng thái.

## 2026-12-09 — Điều chỉnh KĐT: bỏ card Kết quả đã thực hiện, popup Thầu / Hợp đồng khi Gửi (nhánh `kdt/dieu-chinh`)

- **Kho comment Nhi #579, #588–#590, người dùng 09/12 đồng ý toàn bộ đề xuất** (thay plan T113 §4.2 T1): màn Thêm mới điều chỉnh hồ sơ chủ trương / phê duyệt KĐT **bỏ card Kết quả đã thực hiện**.
- "Đã vào luồng Thầu / Hợp đồng" = KĐT có **KHLCNT đã khởi tạo trở đi** (không Nháp, Chưa khởi tạo, Đã hủy); KHLCNT Nháp / Chưa khởi tạo tự cập nhật theo giá trị mới (T5), không tính. `thucHien` thêm `act`, `actCommitted`.
- Chọn hồ sơ gốc → **dòng nhắc** dưới Thông tin điều chỉnh ("đã sang Thầu / Hợp đồng: n KHLCNT, m gói thầu, k hợp đồng").
- **Gửi** → popup liệt kê KHLCNT / gói thầu / hợp đồng (mã mở hồ sơ): Tổng mức vốn sau điều chỉnh < giá trị đã cam kết → **chặn**, chỉ Đóng (T3, thay lỗi đỏ trong card cũ); còn lại → **cảnh báo**, Tiếp tục gửi / Hủy. Lưu nháp không hiện popup.
- E2E: kdt-comment-0912 thêm 3 ca (cảnh báo, chặn, Lưu nháp); kdt-dieu-chinh (`adjPd` qua popup, không còn card).

## 2026-12-09 — Kho comment KĐT: cột Thao tác, Mã HS phê duyệt, "Chưa xác định", khung màn điều chỉnh (nhánh `kdt/dieu-chinh`)

- **#330, #362 (Chint29, huylx4) — người dùng 09/12, thay D-43 ở hai danh sách hồ sơ KĐT:** cột **Thao tác** đầu bảng như profile-list nguồn — **Sửa** (mở lại việc lập hồ sơ; hồ sơ mẫu nạp vào luồng bằng `Flow.runSample`) và **Xóa** (hộp xác nhận, xóa mềm) chỉ hồ sơ **Bản nháp**. File dùng chung `js/flow.js`: `kdtCaseDel` + `Flow.deleteKdtCase` (như `deleteLuong`; hồ sơ đang chạy bị huỷ; KĐT chưa hiện mất hồ sơ cuối thì xoá theo). Xuất Excel bỏ cột Thao tác.
- **#361 (huylx4):** "Mã phê duyệt KĐT" đổi **Mã HS phê duyệt** (cột, bộ lọc, ô tìm kiếm; cả Tài liệu phê duyệt KĐT).
- **#291, #580 (Nhi):** trường do luồng xác định chỉ ghi **Chưa xác định** — bỏ "— hệ thống xác định sau bước 12" (Quy trình, Loại biểu mẫu, Mức độ KĐT) và "Chưa xác định nhóm (MS13 · MS14 · MS15)" (Chi tiết hồ sơ, Việc của tôi). File dùng chung `js/screens.js`, `js/flow.js` (chuỗi nhãn).
- **#275:** Thêm mới hồ sơ phê duyệt — Hình thành gói thầu chỉ xem (kế thừa hồ sơ chủ trương). **#364:** ⓘ tooltip cạnh Loại hồ sơ (`field` thêm `o.tip`, CSS `.ftip` trong `assets/app.css`). **#587:** Thêm mới điều chỉnh chưa chọn hồ sơ đã hiện đủ đầu mục (trống), chọn hồ sơ mới điền.
- E2E mới `kdt-comment-0912`; sửa theo cột / tên mới: kdt, kdt-dieu-chinh, kdt-luong, kdt-review-2711, t45, ui-rules (ca D-43 chỉ còn Hợp đồng). Còn treo: #579 / #588 / #589 / #590 (card Kết quả đã thực hiện, cảnh báo Thầu / HĐ khi Gửi điều chỉnh) — đang đánh giá; #279, #206.

## 2026-12-09 — Cột Loại hồ sơ Tạo mới / Điều chỉnh ở hai danh sách hồ sơ KĐT (nhánh `kdt/dieu-chinh`)

- **Danh sách hồ sơ chủ trương / phê duyệt KĐT** (người dùng 09/12, như Loại ĐXMS T37): cột **Loại hồ sơ** sau Mã hồ sơ / Mã phê duyệt KĐT, giá trị **Tạo mới** / **Điều chỉnh** (Điều chỉnh = hồ sơ có Hồ sơ gốc, T113); bộ lọc cùng tên ở Tìm kiếm nâng cao; Xuất Excel có cột. Suy từ trường có sẵn, không lưu thêm.
- Khác cột Loại hồ sơ đã bỏ ở review 27/11 #167 (chủ trương / phê duyệt — mỗi danh sách một loại); ghi ở (i).
- E2E: t45 (vị trí cột), kdt (Mã KĐT dời sang cột 5), kdt-dieu-chinh (giá trị cột + ca lọc mới).

## 2026-12-08 — KĐT mỏng: KĐT sinh từ hồ sơ chủ trương (nhánh `kdt/dieu-chinh`, T113 B1b, D-175)

- **Bỏ card Nội dung điều chỉnh** (người dùng 08/12, "ĐXMS cũng không có khối này"): màn Thêm mới điều chỉnh hồ sơ chủ trương / phê duyệt KĐT không còn bảng so trước / sau; Chi tiết hồ sơ KĐT bỏ bảng này trong card Thông tin điều chỉnh (còn Hồ sơ gốc, Lần, Loại hồ sơ, Lý do). Hồ sơ điều chỉnh không lưu `adj.before` / `adj.diff` (mẫu HS-2026-0150 bỏ theo).
- **Quyết định D-175 (cds-vht, người dùng 08/12):** KĐT là đối tượng nguồn, không thao tác trực tiếp; KĐT **sinh khi Gửi** hồ sơ chủ trương đầu tiên (Q10). Thay D-7 "Thêm mới chỉ tạo KĐT", comment 27/11 #129–#140 (chọn KĐT đã khai báo), #214 / #215 (Lĩnh vực, Tính chất tài sản chỉ xem ở hồ sơ).
- **Danh sách KĐT** (Q13): chỉ xem — bỏ nút Thêm mới, cột Thao tác (Sửa / Xoá); chỉ hiện KĐT có hồ sơ đã gửi; bỏ trạng thái Bản nháp / Chưa khởi tạo ở bộ lọc. **Chi tiết KĐT:** bỏ Chỉnh sửa, bỏ Tạo hồ sơ. Màn SCR-55 Thêm mới / Chỉnh sửa KĐT bỏ — `#/kdt/create` chuyển sang Thêm mới hồ sơ chủ trương, `#/kdt/<mã>/edit` sang Chi tiết KĐT.
- **Thêm mới hồ sơ chủ trương KĐT:** không chọn KĐT nữa — nhập thẳng Đề tài / dự án (chọn nhiều), bóc tách hạng mục (sửa được), Đơn vị đề xuất, Lĩnh vực, Tính chất tài sản, Loại khoản đầu tư (theo đề tài, Q-KDT-06); ô **Khoản đầu tư** chỉ xem "Hệ thống sinh khi Gửi". Hồ sơ phê duyệt giữ chọn hồ sơ chủ trương làm căn cứ. Dừng xử lý rồi Thêm mới → KĐT mới (Q12).
- **GIẢ LẬP:** prototype tạo bản ghi KĐT ngay khi Lưu nháp nhưng ẩn tới khi Gửi (khi phát triển: BE tạo KĐT lúc Gửi). Danh sách hồ sơ chủ trương: Mã KĐT "-" khi KĐT chưa hiện. KĐT ẩn có thể vẫn hiện ở Báo cáo / Đề tài (đọc `D.kdts` trực tiếp) — để B4.
- Dữ liệu mẫu (Q11): KĐT-2026-0040 (chưa có hồ sơ) thành KĐT của hồ sơ chủ trương Bản nháp **HS-2026-0040**; KĐT-2026-0033 giữ không hồ sơ (điểm bắt đầu nhánh "vượt ngưỡng MS13 → MS14" của Công cụ demo) nên ẩn. File dùng chung: `js/app.js` (Bắt đầu quy trình KĐT mở Thêm mới hồ sơ chủ trương), `js/tour.js` (bước tour KĐT theo form hồ sơ).
- E2E sửa theo hành vi mới: kdt (viết lại; ca mới Lưu nháp ẩn / Gửi sinh KĐT-2026-0032), kdt-luong, kdt-review-2711, kdt-review-2811, t45, t63, t72, t29-b8, t31-b1, t31-b2, t56, b2-backlog (22 hồ sơ chủ trương), quy-trinh (giám sát có hồ sơ Bản nháp — bước 01 là việc Camunda; ca chọn dòng hồ sơ KĐT). npm test: unit 132, e2e 770 đạt.

## 2026-12-08 — Điều chỉnh hồ sơ chủ trương / phê duyệt KĐT (nhánh `kdt/dieu-chinh`, T113 B1)

- **Tài liệu:** YC-DC-KDT (BA Nhi, 08/12) + QT-8.6.5 "Điều chỉnh KĐT"; quyết định D-174 (cds-vht), plan T113 §4.1 trạng thái, §4.2 Thầu / Hợp đồng.
- **Danh sách hồ sơ chủ trương / phê duyệt KĐT:** nút **Điều chỉnh** (cạnh Thêm mới), cột **Hồ sơ gốc** (mã + lần); trạng thái hồ sơ thêm **Đang được điều chỉnh** / **Đã được điều chỉnh** (cả bộ lọc).
- **Màn mới Thêm mới điều chỉnh** `#/ho-so-ct-kdt/dieu-chinh`, `#/ho-so-pd-kdt/dieu-chinh` (SCR-KDT-01, 02): chọn hồ sơ gốc (không đủ điều kiện hiện mờ kèm lý do), form như Tạo mới điền sẵn, card Thông tin điều chỉnh (Lần, Lý do *), Nội dung điều chỉnh (trước / sau, tự so), Kết quả đã thực hiện (KHLCNT, gói thầu, hợp đồng của KĐT; chặn Gửi khi tổng mức vốn < giá trị đã cam kết). Gửi = khởi tạo cùng quy trình, hồ sơ mang `adj`.
- **Trạng thái suy từ hồ sơ hiệu lực:** hồ sơ đã được điều chỉnh không còn hiệu lực; chủ trương điều chỉnh sau phê duyệt → KĐT về Hoàn thành chủ trương, phải điều chỉnh phê duyệt; KĐT đang điều chỉnh không làm nguồn KHLCNT mới. Chi tiết hồ sơ KĐT: card Thông tin điều chỉnh / Lịch sử điều chỉnh. Chi tiết KĐT: Loại hồ sơ "Điều chỉnh …".
- File dùng chung: `js/flow.js` (adj trên hồ sơ đang chạy, căn cứ chủ trương hiệu lực khi điều chỉnh phê duyệt; hậu tố `-n` của hồ sơ phê duyệt không đếm hồ sơ điều chỉnh chủ trương), `js/screens.js` (một dòng ở `kdtCaseTabs`), `js/thau.js` (T4: `srcInfo.adjusting`; Lập KHLCNT hiện mờ KĐT đang điều chỉnh, kèm lý do — như ĐXMS đã điều chỉnh). `Kdt.meta`: `approved` giữ nghĩa "đã có phê duyệt" (KHLCNT đã lập vẫn hợp lệ), thêm cờ `adjusting`.
- Dữ liệu mẫu: HS-2026-0150 (điều chỉnh chủ trương HS-2026-0023, Hoàn thành; lấy số trống như hồ sơ điều chỉnh khi chạy). Điều chỉnh phê duyệt không để mẫu — KĐT-2026-0012 là KĐT đã duyệt duy nhất, căn cứ của nhiều test Thầu; e2e tự tạo qua màn.
- Test cũ cập nhật theo hành vi mới: `b2-backlog` (21 hồ sơ chủ trương), `t45` (câu báo Điều chỉnh; phê duyệt KĐT-2026-0023 kế thừa chủ trương hiệu lực HS-2026-0150), `kdt-ho-so` (card điều chỉnh; giới hạn 60 giây); điểm treo mới **P-KDT-01** (GIẢ LẬP: KĐT nhận giá trị ngay khi Gửi). E2E mới `kdt-dieu-chinh`.

## 2026-11-30 — Sửa theo kho comment review 30/11 huylx4, phuctd7 (nhánh `kdt/review-30-11`)

- **Danh sách KĐT** (#247, #248): ô Hồ sơ chủ trương / Hồ sơ phê duyệt có dòng 2 là trạng thái hồ sơ (Bản nháp / Đang xử lý / Hoàn thành / Đã chuyển quy trình / Dừng xử lý); "+n" và di chuột xem đủ giữ nguyên. #205 (placeholder): không sửa (người dùng 30/11).
- **Thêm mới / Chỉnh sửa KĐT** (#206, người dùng 30/11 "trong mọi trường hợp"): Loại khoản đầu tư luôn khoá, hệ thống điền theo Đề tài / dự án; các đề tài khác loại → theo đề tài đầu tiên (GIẢ LẬP Q-KDT-06). Bỏ lỗi "Bạn cần chọn Loại khoản đầu tư".
- **Thêm mới hồ sơ chủ trương KĐT** (#237): thêm Loại khoản đầu tư chỉ xem, theo KĐT (thay #138). **Hồ sơ phê duyệt KĐT** (#239, #240): thêm Loại khoản đầu tư, Hình thành tài sản cố định (chỉ xem, kế thừa); Tổng mức vốn KĐT khoá, lấy theo Tờ trình chủ trương đã phê duyệt (người dùng 30/11) — luồng lệch chủ trương không còn đường vào từ màn (luật D-103 giữ trong mã).
- **Chi tiết KĐT, Chi tiết hồ sơ KĐT** (#241, #242, #250): bỏ tab Kết quả & triển khai. **Chi tiết hồ sơ KĐT** (#243–#246, `js/screens.js` — file dùng chung, chỉ `kdtCaseTabs`): tab Thông tin chung bỏ Danh sách tài liệu, Văn bản đầu ra (xem ở tab Tài liệu & văn bản). Tab Tài liệu & văn bản: văn bản đầu ra kế thừa (BM-01 ở hồ sơ phê duyệt) không lặp dòng.
- **Bộ lọc ↔ bảng (người dùng 30/11):** Mức độ KĐT chưa xác định hiện "Chưa xác định" như bộ lọc / Excel (Danh sách KĐT, hai danh sách hồ sơ; trước "-", T56 Q9); lọc Đơn vị đề xuất của Danh sách KĐT chỉ còn đơn vị có trên bảng (trước gồm cả đơn vị của ĐXMS).
- E2E: sửa kdt, kdt-ho-so, kdt-luong, kdt-review-2711, b2-backlog, t56, t45 (ca lệch luồng → ca Tổng mức vốn KĐT khoá).

## 2026-11-28 — Chi tiết hồ sơ KĐT: tab Tiến trình (nhánh `kdt/tien-trinh-ho-so`)

- Người dùng 28/11: Chi tiết hồ sơ chủ trương / phê duyệt KĐT chuyển Quy trình + Lịch sử hồ sơ sang tab **Tiến trình** (sau Thông tin chung, như Chi tiết ĐXMS); Thông tin chung còn thông tin hồ sơ (3 cột), Danh sách tài liệu, Văn bản đầu ra. Xem BPMN → Xem quy trình quay về tab Tiến trình (`#/ho-so-kdt/<mã>/tien-trinh`); mở hồ sơ khác về Thông tin chung.
- File dùng chung: `js/screens.js` (chỉ nhánh hồ sơ KĐT), `js/ycbg.js` (thêm `Ycbg.setTab`).
- E2E: sửa kdt-ho-so, t45, kdt-review-2811.

## 2026-11-28 — Sửa theo kho comment review 28/11 huylx4 (nhánh `kdt/review-28-11`)

- **Danh sách KĐT** (#189, #203, #204): bỏ cột Ngày gửi thẩm định (cả CSV), bỏ lọc Khối đơn vị; Sửa khi Bản nháp / Chưa khởi tạo / Dừng xử lý chủ trương, Xoá khi Bản nháp / Chưa khởi tạo. `#/kdt/<mã>/edit` của KĐT không sửa được mở Chi tiết.
- **Chi tiết KĐT** (#207, #208, #210): bỏ Loại, Tổng mức vốn hiệu lực; thêm Cấp phê duyệt (dự kiến theo phân cấp thẩm quyền); nút Chỉnh sửa theo #203; KĐT không sửa được có nút Tạo hồ sơ ở Danh sách hồ sơ khi còn lập được hồ sơ.
- **Thêm mới / Chỉnh sửa KĐT** (#206, #209): bỏ Loại biểu mẫu; Loại khoản đầu tư tự điền, không sửa, theo Loại dự án / đề tài (GIẢ LẬP Q-KDT-06); không suy được thì chọn tay.
- #205 (placeholder): giữ quy tắc chung SRS Thiết kế dùng chung — không đổi.
- **Đợt 2 (#211–#225):** Danh sách hồ sơ chủ trương / phê duyệt bỏ lọc Khối đơn vị, danh sách chủ trương bỏ cột Nhánh hồ sơ; Thêm mới hồ sơ chủ trương — "Lĩnh vực đầu tư" → Lĩnh vực, Lĩnh vực / Tính chất tài sản chỉ xem theo KĐT, thêm Hình thành tài sản cố định (Có / Không, lưu vào KĐT; tab Phân loại hiện theo khai báo); tab Phân loại bỏ Nhánh hồ sơ; loại hồ sơ "Phê duyệt chủ trương KĐT" → **Chủ trương KĐT** (mọi màn). **Chi tiết hồ sơ KĐT** (`js/screens.js` — file dùng chung, chỉ nhánh hồ sơ KĐT): dải tab như Chi tiết KĐT; Thông tin chung bỏ Nhánh hồ sơ, Mã KĐT, Phạm vi; Người phụ trách → Người tạo; Tổng mức vốn thực tế → Tổng mức vốn dự kiến; thêm Lĩnh vực, Tính chất tài sản, Hình thành TSCĐ. #226: Chi tiết hồ sơ phê duyệt KĐT chỉ 3 tab Thông tin chung · Tài liệu & văn bản · Thành phần tham gia.
- **Đồng nhất (người dùng 28/11):** Chỉnh sửa KĐT bỏ card Tài liệu đính kèm (văn bản hồ sơ xem ở tab Tài liệu & văn bản) để cùng bố cục Thêm mới; chỉ còn Danh sách hồ sơ (nút Tạo hồ sơ). Đã rà nhãn lọc = nhãn cột ở Danh sách KĐT, hai danh sách hồ sơ; Thêm mới hồ sơ = Lập hồ sơ mở lại.
- E2E: sửa kdt, kdt-luong, kdt-ho-so, kdt-review-2711, t31-b1, t31-b3, t45, t56; mới `kdt-review-2811.spec.mjs` 3 ca.

## 2026-11-27 — Sửa theo kho comment review 27/11 (nhánh `kdt/review-27-11`)

- **Danh sách KĐT** (#123, #124, #147–#150): 8 trạng thái (Bản nháp · Chưa khởi tạo · Đang thực hiện / Hoàn thành / Dừng xử lý chủ trương · … phê duyệt), cột Hồ sơ chủ trương / Hồ sơ phê duyệt, Người tạo sau Đơn vị đề xuất; Nhóm KĐT đổi tên Loại KĐT; bỏ cột / bộ lọc Loại KĐT (danh mục) và bộ lọc Nhóm trạng thái.
- **Thêm mới / Chỉnh sửa KĐT** (#99, #102, #125–#128, #144): bỏ ô Loại, Hình thức trình ký; Loại biểu mẫu và Loại KĐT tách hai ô chỉ đọc; Thời gian thực hiện là khoảng ngày; Tổng mức vốn dự kiến tự tính = Σ Giá trị dự tính, hiện VNĐ; Hình thành gói thầu là ô chọn; thêm **Lưu nháp** (trạng thái Bản nháp).
- **Danh sách hồ sơ chủ trương / phê duyệt** (#142, #145, #151–#156): trạng thái Bản nháp / Đang xử lý / Hoàn thành / Dừng xử lý; cột, bộ lọc Loại KĐT; bỏ 5 bộ lọc (Nhánh hồ sơ, Người thẩm định, Trạng thái với người thẩm định, Ngày thẩm định, Ngày tờ trình).
- **Thêm mới hồ sơ chủ trương** (#129–#140, #146, #159): chọn Khoản đầu tư đã khai báo ở đầu card bóc tách (chỉ KĐT Chưa khởi tạo / Dừng xử lý chủ trương); bảng bóc tách kế thừa KĐT (khoá Số lượng, Giá trị; bỏ Thao tác, hàng chọn chi phí); bỏ Khoản đầu tư, Loại KĐT ở Thông tin chung; Tổng mức vốn tự điền (VNĐ); bỏ Phụ lục. **Hồ sơ phê duyệt** (Nhi #157, #158): bỏ Nội dung tờ trình KĐT, Phụ lục.
- **Đợt 2 (Nhi #160–#182):** Thêm mới hồ sơ phê duyệt — đầu card chọn Hồ sơ chủ trương (bỏ Khoản đầu tư, Loại, Luồng), bóc tách kế thừa khoá, Tổng mức vốn KĐT nhập VNĐ; bỏ dòng Tổng giá trị dự tính dưới bảng bóc tách (mọi màn). Danh sách hồ sơ phê duyệt — Mã phê duyệt KĐT (cột, bộ lọc, cả Tài liệu phê duyệt KĐT); bỏ cột Loại hồ sơ (cả danh sách chủ trương), Luồng khác chủ trương (cột, bộ lọc), Nhánh hồ sơ, Ngày gửi thẩm định; Tổng mức vốn KĐT theo VNĐ.
- **Đợt 3 (người dùng chốt 27/11):** #123 cột hồ sơ khi không có hồ sơ hiệu lực (mã gần nhất + trạng thái, "+n", danh sách khi di chuột); #149 bỏ hẳn trường danh mục Loại khoản đầu tư (DX-KDT-01); #172, #173 bỏ cột Số / Ngày tờ trình ở hai danh sách hồ sơ; #177 trạng thái hồ sơ theo ĐXMS — Đã chuyển quy trình (cả Chi tiết hồ sơ KĐT ở `js/screens.js` — file dùng chung, sửa 2 dòng).
- **Đợt 4 (người dùng chốt 28/11):** giữ trường **Loại khoản đầu tư** (khôi phục, bắt buộc ở Thêm mới KĐT; huỷ DX-KDT-01); Đơn giản / Thông thường / Phức tạp đổi tên **Mức độ KĐT** ở mọi màn (danh sách, bộ lọc, form, chi tiết, hồ sơ, tab Phân loại, Đề tài / dự án, Báo cáo); nhãn danh mục trong eForm / văn bản / `flow.js` / Chi tiết hồ sơ ghi Loại khoản đầu tư (file dùng chung: `js/screens.js`, `js/flow.js`, `js/eforms/vars.js`, `js/eforms/ms13.js`, `js/bao-cao.js`, `js/de-tai.js` — chỉ đổi nhãn).
- **Đợt 5 (người dùng chốt 28/11, Q-KDT-03):** mọi màn KĐT hiện / nhập tiền theo VNĐ — bóc tách (Giá trị dự tính nhập VNĐ; chấm là phân cách nghìn), Danh sách KĐT + CSV, Danh sách hồ sơ chủ trương, Chi tiết KĐT và các tab, Thông báo chuyển luồng, Chi tiết hồ sơ KĐT (`js/screens.js` — file dùng chung, chỉ nhánh KĐT); giá trị lưu vẫn tỷ đồng, eForm / văn bản / Báo cáo giữ tỷ đồng.
- E2E: sửa 11 spec theo màn mới, thêm `e2e/kdt-review-2711.spec.mjs`.
