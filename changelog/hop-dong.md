# Nhật ký — Hợp đồng (MS22–MS24) (`hop-dong`)

> Mỗi PR một mục, mới nhất trên cùng: `## YYYY-MM-DD — <việc> (#PR)` + 2–5 gạch đầu dòng (màn, thay đổi, nguồn, điểm treo mới).
> Lịch sử trước T77: [lich-su-chung.md](lich-su-chung.md).

## 2026-12-10 — Kho comment Nhi 04/12 còn mở: SCR-87 tên cột, Chi tiết hợp đồng tab Tài liệu / Thanh lý (#513–#522, nhánh `hop-dong/comment-1012`)

- **SCR-87:** cột Đã gọi — HĐ PO → **Giá trị PO đã ký (VNĐ)**, Còn lại → **Giá trị còn lại (VNĐ)** (#513, #514; cả tab Danh sách HĐ PO). #515 (lọc 5 trạng thái), #516 (Thông tin chung HĐ khung), #517 (phân trang Hàng hóa) đã có từ PR #36 — chỉ thêm test.
- **SCR-86 Tài liệu:** bỏ nút Xuất Excel (#518).
- **SCR-86 Thanh lý:** bỏ bảng nghĩa vụ cố định — card **Thông tin thanh lý**: Yêu cầu lập biên bản thanh lý, Thời hạn thanh lý, **Điều kiện thanh lý** theo điều khoản hợp đồng (#522, GIẢ LẬP **P-HD-17**); hệ thống vẫn kiểm bàn giao / nghiệm thu / thanh toán xong (#509) và ghi điều còn thiếu. Nút **Tạo yêu cầu thanh lý** cho cả HĐ khung (mờ tới khi mọi HĐ PO xong) → hồ sơ MS23.04 vào Việc của tôi (#519). Hồ sơ thanh lý: Mã hồ sơ, **Trạng thái hồ sơ**, **Bước hiện tại**; bỏ Tình trạng, Trạng thái dữ liệu (#520, #521).
- e2e `hop-dong-comment-1012.spec.mjs`; sửa 3 ca cũ theo tên cột / nút mới.

## 2026-12-04 — Kho comment Nhi 04/12: 16 comment Danh sách / Thêm mới / Chi tiết hợp đồng, HĐ khung (#496–#511, nhánh `hop-dong/comment-0412b`)

- **Người dùng 04/12:** làm theo comment Nhi; bàn giao, nghiệm thu, thanh toán của một hợp đồng chạy **song song**, thanh toán (tạm ứng) lập được ngay sau ký; thanh lý chỉ khi mọi đợt bàn giao, nghiệm thu, thanh toán đã xong.
- **Danh sách hợp đồng (SCR-84), HĐ khung (SCR-87):** 5 trạng thái Dự thảo · Chờ ký · Đang thực hiện · Đã hoàn thành · Huỷ hợp đồng thay 7 trạng thái hệ thống cũ (#501, #511); lọc **Loại hàng hóa** dropdown 15 loại (#497, #500); SCR-87 thêm cột Hiệu lực, lọc Trạng thái.
- **Thêm mới hợp đồng (SCR-85):** trường **Phạm vi hợp đồng** (HĐ trong nước / quốc tế, mặc định theo đối tác — HĐ quốc tế dùng mẫu 9 / 10) sau Loại HĐ (#498); Điều kiện thanh toán trước Hình thức ký (#499); Hàng hóa 15 loại khớp nhóm mẫu BM-HD-DS 1.x / 7.x / 3.x / 5 / 11.x, giá trị cũ quy đổi (#500).
- **Chi tiết hợp đồng (SCR-86):** Hàng hóa phân trang, bỏ chú thích (#496); **Tạo yêu cầu bàn giao** theo đợt dự kiến → hồ sơ MS23.02, Mã hồ sơ + Trạng thái Chưa bàn giao / Sắp đến hạn / Quá hạn / Đang bàn giao / Đã bàn giao (#502); tab **Hàng hóa đã nhận** riêng, phân trang (#503); KCS theo đợt + File kết quả KCS (#504); Xuất nhập khẩu **Cập nhật** (#505); **Tạo đợt nghiệm thu** theo đợt bàn giao → MS23.03 (#506); **Tạo hồ sơ thanh toán** theo đợt dự kiến, không chờ nghiệm thu → MS24 (#507); **Tạo văn bản phát sinh** → MS23.01, cột Mã hồ sơ / Trạng thái (#508); Thanh lý: bảng điều kiện + **Tạo hồ sơ thanh lý** khi đủ điều kiện → MS23.04 (#509); Tài liệu: cột Quy trình, lọc Quy trình / Loại / Từ khóa (#510). Hồ sơ khởi tạo ở hợp đồng không chạy luồng là GIẢ LẬP (D-48).
- Chờ chốt **Q-HD-02**: điều kiện thanh lý đòi thanh toán đủ mọi đợt (người dùng 04/12) vênh P-160 / BM-HD-2026 (đợt cuối trả sau biên bản thanh lý).
- Ngoài phân hệ: `js/bao-cao.js` `stOrder` bỏ nhãn trùng (nhiều mã trạng thái HĐ cùng nhãn Đang thực hiện). e2e mới `hop-dong-comment-0412b`; sửa `hop-dong-comment-0412` (bỏ ca #480, #481 đã thay), `b3-backlog`, `t65-bao-cao`, các spec `hop-dong-*` theo nhãn trạng thái / hàng hóa / thứ tự trường mới.

## 2026-12-04 — Kho comment Nhi 03–04/12: 12 comment Chi tiết / Thêm mới hợp đồng (nhánh `hop-dong/comment-0412`)

- **Chi tiết hợp đồng (SCR-86):** tab Bảo đảm & bảo hành — một bảng **Bảo lãnh** (thực hiện HĐ / tạm ứng / bảo hành; Tỷ lệ, Số tiền, Số văn bản, Ngày phát hành, Ngày hết hiệu lực, Ngân hàng) (#421); Tiến độ bỏ "(theo khối lượng mốc)" (#424), KCS chuyển sang tab Bàn giao theo từng lần bàn giao (#473); Bàn giao: bảng **Đợt bàn giao** theo cột hệ thống cũ (#478), bỏ Phần còn phải bàn giao (#474), nút **Thêm mới đợt bàn giao** (#480 — có MS23 thì vào MS23 bước 3, chưa có thì ghi đợt theo thông báo); Văn bản phát sinh bỏ Kiểm soát điều chỉnh (#475); Tài liệu bỏ chú thích (#476); Hàng hóa **Xuất Excel** thay Tải mẫu Phụ lục 1 (#477); Thanh lý nút **Tạo BB thanh lý** (#481).
- **Thêm mới hợp đồng (SCR-85):** ẩn Mẫu hợp đồng áp dụng — hệ thống tự xác định và lưu khi Lưu (#484, người dùng duyệt 04/12).
- **Đơn hàng ĐH-… của hệ thống cũ = HĐ PO** của HĐ khung (#483, người dùng duyệt 04/12): 14 đơn hàng mở Chi tiết hợp đồng, trạng thái theo bảng chuyển đổi; bỏ card "Đơn hàng nhập từ hệ thống cũ"; đơn Đã thanh toán / Đã hoàn thành có một dòng thanh toán đủ giá trị. Tổng số hợp đồng 28 → 42 (Tổng quan, Báo cáo); đã thanh toán 124,99 → 126,12 tỷ, còn phải thanh toán 326,881 → 362,561 tỷ. Hợp đồng Hoàn thành không có biên bản thanh lý (HĐ PO) báo "đã hoàn thành" thay vì "đã thanh lý".
- Điểm treo mới **P-HD-14** (Tạo BB thanh lý / đợt bàn giao cho hợp đồng nhập từ hệ thống cũ), **P-HD-15** (đổi mẫu khi tự xác định sai), **P-HD-16** (chuyển đổi đơn hàng cũ).
- Ngoài phân hệ (người tích hợp xem): `js/tour.js` tour hd-5 bỏ bước Kiểm soát điều chỉnh (gộp câu vào bước tab Văn bản phát sinh).
- e2e mới `hop-dong-comment-0412`; sửa `b3-backlog`, `hop-dong-ms23`, `hop-dong-ms23-02`, `hop-dong-review-0212`, `hop-dong-t108-l6`, `hop-dong-tao-moi-0312`, `t49-bao-cao`, `t69-tong-quan-srs34` theo số hợp đồng / cột / trường mới.

## 2026-12-03 — T109 B0c: mẫu hợp đồng theo HSMT khi tạo từ gói thầu (nhánh `hop-dong/mau-theo-hsmt`)

- **Thêm mới hợp đồng:** Nguồn hình thành = Gói thầu thì Mẫu hợp đồng áp dụng = mẫu của HSMT gói (mẫu chốt ở MS19 / gợi ý theo loại gói), ghi "(theo HSMT gói …)", không đổi theo Hàng hóa / Điều kiện thanh toán (quyết định D-169 của người tích hợp). Tờ trình vẫn tự chọn theo Loại HĐ × Hàng hóa × Điều kiện thanh toán; HĐ PO giữ mẫu đơn hàng.
- HĐ Khung từ gói thầu mà HSMT không dùng mẫu khung (2 / 4 / 6): chọn mẫu khung theo Hàng hóa — GIẢ LẬP, chờ trả lời khung 1 hay 3 mẫu.
- e2e `hop-dong-tao-moi-0312`: ca mẫu tự chọn tách tờ trình / gói thầu.

## 2026-12-03 — SCR-87 HĐ khung & HĐ PO: khung nhập từ hệ thống cũ thành HĐ Khung (nhánh `hop-dong/scr87-hd-khung`, chồng trên L6)

- **5 thỏa thuận khung TTK-… → HĐ Khung** (mã cũ giữ nguyên): có trong Danh sách hợp đồng (Loại HĐ Khung), mở **Chi tiết hợp đồng** như HĐ-2026-0060 — bỏ màn chi tiết thỏa thuận khung riêng. Lĩnh vực suy từ nội dung (dịch vụ → mẫu 4, hàng hóa → mẫu 2); một hạng mục "Toàn bộ phạm vi".
- **Đơn hàng ĐH-… cũ** ở tab Danh sách HĐ PO, card "Đơn hàng nhập từ hệ thống cũ" (chỉ xem), tính vào Đã gọi và vào phần đã gọi của hạng mục khung; HĐ PO mới gắn khung cũ chọn hạng mục như khung mới.
- **Đổi tên:** menu "HĐ khung & HĐ PO" (`js/data.js`, người dùng đồng ý), Danh sách HĐ khung, cột Mã / Tên HĐ khung, "Đã gọi — HĐ PO".
- Số hợp đồng mẫu 23 → 28: sửa `b3-backlog`, `t49-bao-cao`, `hop-dong-t79`, `hop-dong-tao-moi-0312` (#460 theo luồng HĐ PO mới); e2e `hop-dong-t108-l6` thêm ca SCR-87.

## 2026-12-03 — T108 L6: sổ điểm treo, (i) theo bộ 03/12; HĐ PO theo lĩnh vực khung; đơn hàng cũ chỉ xem (nhánh `hop-dong/c20-l6-0312`)

- **HĐ PO lấy lĩnh vực theo HĐ khung** (sửa lỗi L4): PO của khung dịch vụ (mẫu 4, 6) gửi thông báo giao hàng cho Đơn vị sử dụng, không phải Phòng Quản lý tài sản.
- **P-81 đóng** theo quyết định 03/12: đơn hàng = HĐ PO (MS23, MS23.02, MS23.03, MS24). Đơn hàng ĐH-… của thỏa thuận khung TTK-… là dữ liệu hệ thống cũ, hộp thoại chỉ xem — bỏ nút Chuyển trạng thái; (i) SCR-87 cập nhật.
- **(i) eForm:** MS23 bước 3 (P-136, P-138 có nguồn), MS23.02 bước 7, 8 (P-122: 7 ngày từ ngày lập biên bản không đạt, tạm ngày lịch), MS24 bước 1 (P-144: Đơn vị đề xuất lập, P-HD-13), bước 2 (P-147). **P-147** thêm căn cứ BB-0110 §2.8, BB-2909 §2.4, C20 c.
- e2e mới `hop-dong-t108-l6`; sửa `b3-backlog` (đơn hàng cũ không chuyển trạng thái).

## 2026-12-03 — T108 L4, L5: MS23 / MS23.02 và MS22, mẫu hợp đồng theo bộ 03/12 (INDEX C20 e, f, g; C21) (nhánh `hop-dong/c20-l4-0312`)

- **L4 — MS23 nhắc giao hàng** (BB-0110 §2.3): card **Lịch sử nhắc giao hàng** ở tab Tiến độ — email cho nhà thầu trước hạn 7 ngày, đồng gửi Đầu mối theo dõi, Đơn vị sử dụng (hàng hóa thêm Phòng Quản lý tài sản), trạng thái Đã gửi; P-136 có nguồn.
- **L4 — người nhận thông báo giao hàng theo lĩnh vực** (BA 03/12, C20 e; QT-10.2.5 bước 3a): hàng hóa → Phòng Quản lý tài sản; dịch vụ → Đơn vị sử dụng, bản sao Phòng Thầu; Hỗn hợp → cả hai (P-138). **Hạn bổ sung / thay thế MS23.02** = 7 ngày lịch từ ngày lập biên bản không đạt, eForm bước 8 ghi rõ (P-122, ❓ C20 g).
- **L5 — MS22 bước 3:** khối **Căn cứ hợp đồng** (QĐ KQLCNT, thư trao, biên bản thương thảo từ gói thầu; HĐ không qua thầu chỉ còn biên bản thương thảo — ❓ C21 e); **Phụ lục 1** thêm Số lô (= đợt giao), Thuế GTGT theo dòng (mặc định 8%), dòng tổng theo mức thuế (❓ C21 g); Phụ lục 5 mẫu bảo lãnh chỉ gửi kèm. (i) bước 3, 9 gộp nguồn C20 f.
- **L5 — danh mục Mẫu hợp đồng (SCR-103):** + 11.0–11.2 chưa có tệp (Ngừng áp dụng), 7.3 / 7.4 / 7.5 / 7.7 / 8.x ghi chờ VHT xác nhận, mẫu 2 / 4 / 6 bản 18/11 (C21 b–d; P-HD-10). Văn bản đầu ra = tab Tài liệu (chỉ ghi (i), không thêm tab).
- e2e mới `hop-dong-t108-l5`; sửa `hop-dong-ms23`, `hop-dong-ms23-02`, `t67-t5-ms19-hop-dong` (33 mẫu, 30 đang áp dụng).

## 2026-12-03 — T108 L3: MS23.01 theo trả lời BA 03/12 (INDEX C20 d) (nhánh `hop-dong/c20-l3-0312`, song song L2)

- **Văn bản phát sinh (MS23.01) chỉ sau ký:** hợp đồng Soạn Hợp đồng / Trình ký không có Tạo hồ sơ, Thêm phụ lục; tab Văn bản phát sinh hiện chú thích "lập được sau khi hợp đồng đã ký" (luật hiện nút theo trạng thái, BPMN không kiểm).
- **Sửa đổi hợp đồng** = loại Phụ lục hợp đồng của MS23.01 qua đề xuất duyệt (QT-10.2.4 bước 9) — P-161 thêm căn cứ BA 03/12; (i) SCR-86, eForm MS23.01 bước 1.
- **Sửa thông tin** (Chi tiết hợp đồng, Phòng Hợp đồng, hợp đồng đã ký chưa đóng): sửa dữ liệu nhập sai của Tên hợp đồng, Hàng hóa, Người chuyển tiền, Đầu mối dự án, Đầu mối KCS, Ghi chú; bắt buộc lý do; ghi **Lịch sử tác động** giá trị cũ → mới. Giá trị, tiến độ, hạng mục, điều khoản chỉ đổi qua phụ lục.
- e2e mới `hop-dong-t108-l3`.

## 2026-12-03 — T108 L2: MS23.03 / MS23.04 nghiệm thu – thanh lý (INDEX C20 a, b) (nhánh `hop-dong/c20-0312`)

- **Yêu cầu biên bản thanh lý** là trường của hợp đồng (HD-NOTE Q&A 10): Thông tin chung hiện Có / Không — AI trích ở MS23, sửa được tới khi MS23.03 chốt phương án ký (có Lịch sử tác động); mặc định theo mẫu: 9, 10 không có thanh lý, 28 mẫu trong nước có (BM-HD-2026).
- **MS23.03 cổng G3** đọc trường này thay cho lựa chọn tay: bước 6 chỉ còn Ký chung / Ký riêng; hợp đồng không yêu cầu thanh lý thì bước 6 báo chỉ ký nghiệm thu, MS23.04 kết thúc "Không thực hiện thanh lý"; Mốc biên bản dòng Thanh lý ghi "Hợp đồng không yêu cầu thanh lý". Bước 7 ghi rõ ký chung chỉ khi biên bản thanh lý đã hoàn thiện (C20 b).
- **P-160** đổi định nghĩa: không chặn thanh lý khi chưa thanh toán đủ — thanh lý khởi tạo tại G1, đợt thanh toán cuối chờ biên bản thanh lý (nối L1); ❓ C20 a còn hỏi BA. **P-155** thêm nguồn C20 b. Điều kiện thanh lý "Thanh toán các đợt trước thanh lý (đợt cuối trả sau biên bản thanh lý)".
- e2e: 2 ca mới trong `hop-dong-ms23-nt-tl`; nhánh demo "Hợp đồng không yêu cầu thanh lý" đặt trường thay cho phương án KHONG.

## 2026-12-03 — T108 L1: MS24 theo trả lời BA 03/12 (INDEX C20 c) + kho comment #479, #450 (nhánh `hop-dong/c20-0312`)

- **MS24:** bước 1, 3 (lập / bổ sung hồ sơ thanh toán) giao **Đơn vị đề xuất mua sắm** — GIẢ LẬP P-HD-13 = Đơn vị sử dụng (persona `dvsd`); P-144 đóng bằng BA 03/12. Nút Tạo hồ sơ thanh toán chỉ hiện với đơn vị đề xuất.
- **Nhắc đến đợt:** kế hoạch thanh toán có cột **Nhắc đến đợt** (Đã nhắc ngày … / Chưa đến đợt / Chờ biên bản thanh lý / Đã lập hồ sơ); sự kiện thông báo mới `CONTRACT_PAYMENT_DUE` (mẫu Email + In-app) — chuông của đơn vị đề xuất hiện nhắc.
- **Đợt cuối** (HĐ-2026-0052 đợt 2) mở khi biên bản thanh lý đã ký nếu hợp đồng có yêu cầu thanh lý (BM-HD-2026 trong nước, BB-2909 §2.4); hợp đồng Đã thanh lý vẫn lập được đợt còn lại.
- **#479** nút **Bổ sung đợt thanh toán** (Phòng Hợp đồng) ở card Kế hoạch thanh toán — căn cứ hợp đồng / phụ lục đã ký, kiểm tỷ lệ, ghi Lịch sử tác động. **#450** card **Thông tin SAP** (Số HĐ, PO, hoá đơn, bảng tổng hợp thanh toán) chuyển sang tab Thông tin chung.
- Ngoài phân hệ: `js/thong-bao.js` (sự kiện + 2 mẫu + nguồn chuông), `js/tour.js` (tour hd-6). e2e mới `hop-dong-t108`; sửa `hop-dong-ms24`, `hop-dong-ms23-nt-tl`, `hop-dong-ms23-02`.
## 2026-12-03 — Luồng Thêm mới hợp đồng theo bộ Hợp đồng 03/12 (nhánh `hop-dong/tao-moi-0312`)

- **Thêm mới hợp đồng (SCR-85) — một gói thầu chia nhiều hợp đồng** (HD-NOTE Q&A 3, #482): gói còn khoản mục chưa phân bổ hết vẫn chọn được; bảng Hạng mục thêm **Giá trị thầu phân bổ** (giá trị khoản mục theo giá trúng thầu − phần hợp đồng khác đã phân bổ), **Giá trị HĐ phân bổ** là ô nhập (mặc định = Giá trị thầu phân bổ, không vượt — lỗi theo dòng khi Lưu); Giá trị HĐ sau thuế = tổng.
- **HĐ Khung / HĐ PO** (HD-NOTE Q&A 2, #460; người dùng chốt 03/12): **HĐ Khung** là hợp đồng chạy Thương thảo & ký (MS22) + Thanh lý (MS23.04), không chạy thực hiện — tab Danh sách HĐ PO (đã gọi / còn lại theo tổng và theo hạng mục khung, nghiệm thu, thanh toán, trạng thái từng PO), Thanh lý mở khi mọi PO Hoàn thành / Hủy; trạng thái sau ký Đôn đốc giao hàng; hiệu lực 24 tháng (P-HD-11). SCR-87 lọc sẵn HĐ khung, mở Chi tiết hợp đồng.
- **HĐ PO** chạy thực hiện (MS23, .01–.03, MS24), không thương thảo / ký / thanh lý: chọn HĐ khung đã ký, **kế thừa** đối tác, căn cứ, hình thức HĐ, hàng hóa, điều kiện thanh toán, đồng tiền, VAT (chỉ xem); chọn **Hạng mục HĐ khung**, Giá trị HĐ phân bổ ≤ **Giá trị khung còn lại**; Lưu → Đôn đốc giao hàng (MS23 chờ khởi tạo); tab **Theo HĐ khung** thay Thương thảo & ký kết, không có Thanh lý. Dữ liệu mẫu HĐ-2026-0060 (khung đã ký) + HĐ-2026-0061 (PO). Bỏ P-HD-12.
- **Điều kiện thanh toán** 10-30-60 / 10-90 / 100 (bắt buộc) + **Mẫu hợp đồng áp dụng** tự chọn theo Loại HĐ × Hàng hóa × Điều kiện thanh toán (BM-HD-DS, P-HD-10); tab Thanh toán lấy kế hoạch theo điều kiện này. Lưu xong tab Thương thảo & ký kết ghi **MS22 đang chờ khởi tạo** (GIẢ LẬP — giữ D-48).
- **Trạng thái** = 7 trạng thái hệ thống cũ (#185): Soạn Hợp đồng · Trình ký · Đôn đốc giao hàng · Nghiệm thu (suy ra: mọi đợt bàn giao có ngày thực tế) · Thanh lý · Hoàn thành · Hủy hợp đồng; bản nháp = Soạn Hợp đồng; Nhập hợp đồng giữ nguyên trạng thái. **Danh sách** bỏ lọc Gói thầu/Tờ trình (#306).
- Ngoài phân hệ (hệ quả của #185, người tích hợp xem): `js/bao-cao.js` 2 dòng — Báo cáo tình hình hợp đồng đếm theo trạng thái hiển thị (có Nghiệm thu); `js/tour.js` 1 câu. e2e mới `hop-dong-tao-moi-0312` (6 ca); sửa `hop-dong-ms22`, `-ms23`, `-ms23-02`, `-ms23-nt-tl`, `-review-0112`, `-0212`, `-0312`, `-2811`, `-t79`, `-t80-chuyen-giao`, `b3-backlog`, `t65-bao-cao`, `t70-bao-cao-srs` theo nhãn / trường mới.

## 2026-12-03 — Kho comment 03/12 Nhi #388–#419 (nhánh `hop-dong/comment-0312`)

- **Thêm mới hợp đồng (SCR-85):** **Hàng hóa** là dropdown một lựa chọn 11 loại (#388); chọn **từng gói thầu** (tờ trình) như khối Đề tài / dự án của ĐXMS — Khoản mục chi phí theo gói đang chọn, nút **Thêm mới** đưa vào bảng Hạng mục, xoá từng dòng; gói khác đối tác trúng thầu báo lỗi ngay khi Thêm mới (#389, thay ô chọn nhiều gói của #343). Bảng **Hạng mục hợp đồng** bỏ phần trong ngoặc (#390), bỏ cột Hàng hoá / dịch vụ / công việc (#391), thêm **Loại chi phí**, **Khoản mục chi phí** sau Tên dự án / đề tài (#392).
- **Chi tiết hợp đồng (SCR-86):** bỏ Giá trị ban đầu (#396), bỏ Phân bổ nguồn vốn (#398); Hạng mục cùng cột màn Thêm mới (#397). Tab **Hàng hóa**: tiêu đề Danh sách hàng hoá (#408), cột / lọc theo tab Hàng hoá theo PL HĐ hệ thống cũ — Lô hàng, Mã & tên hàng hoá; mỗi dòng là hàng hoá trong một lô (#416). Tab **Lô hàng theo HĐ**: Số lô (#402), bỏ Hàng hoá trong lô (#405), thêm Giá trị phạt chưa / có VAT (#407, P-HD-08).
- Tab **Thương thảo & ký kết** (#417–#419): chỉ còn hồ sơ MS22, **Dự thảo hợp đồng đã gửi đối tác**, **Bản hợp đồng ký cuối cùng gửi đối tác** (+ Liên danh nhà thầu khi có); bỏ Đại diện ký, Hợp đồng đã ký, Đối tác ký, thông tin chuyển giao, vòng thương thảo / đối chiếu / trình ký (xem trong hồ sơ MS22).
- e2e mới `hop-dong-review-0312`; sửa `b3-backlog`, `hop-dong-ms22`, `hop-dong-ms23-01`, `hop-dong-review-0112`, `hop-dong-review-0212`, `hop-dong-review-2811`, `hop-dong-t79`, `hop-dong-t80-chuyen-giao`, `t80-comment-0112` theo màn mới.

## 2026-12-02 — Kho comment 02/12 Nhi #343–#386 (nhánh `hop-dong/comment-0212`)

- **Thêm mới hợp đồng (SCR-85):** Gói thầu **chọn nhiều** (cùng đối tác trúng thầu, kiểm khi Lưu — #343); bảng Hạng mục bỏ ĐVT / Số lượng / Đơn giá / ghi chú, thêm Số · Tên gói thầu, Hình thức, Giá gói, Giá trúng thầu, Người phụ trách, Số · Tên tờ trình, Tên dự án / đề tài, **Giá trị HĐ phân bổ** (#344–#348, #350); bỏ bảng Phân bổ nguồn vốn, Hình thức LCNT, QĐ KQLCNT (#349, #351–#353).
- SCR-85: thêm **Loại hợp đồng** (HĐ thường / PO / Khung), **Hàng hóa**, **Hình thức ký** sau Nguồn hình thành (#366, #367); Số hợp đồng, Ngày ký, Lĩnh vực, Giá trị HĐ trước / sau thuế, VAT, Giá trị tiết kiệm (#354); Loại hợp đồng (danh mục) → **Hình thức hợp đồng** (#365, cả Danh sách); Tiền tệ → **Đồng tiền ký** (#381).
- **Chi tiết hợp đồng (SCR-86):** bỏ tab Đối tác (nội dung sang Thương thảo & ký kết — #355), Hạng mục → **Hàng hóa** (#359), thêm tab **Lô hàng theo HĐ** (#358, P-HD-08); Thông tin chung theo màn Thêm mới, bỏ 11 trường (#368–#374, #377–#380, #384), Đơn vị "đơn vị - đơn vị cha" (#375), Người chuyển tiền sau Người thực hiện (#376), Trạng thái / Tiến độ lên Thông tin chung, bỏ khối Thời gian (#385); Giá trị chỉ trước / sau thuế (#382, #383); thêm bảng **Hạng mục hợp đồng** (#386).
- Điểm treo mới P-HD-08 (lô hàng), P-HD-09 (Hàng hóa, gộp gói, HĐ Khung / PO). e2e mới `hop-dong-review-0212`; sửa `b3-backlog`, `hop-dong-review-0112`, `hop-dong-t79`, `hop-dong-t80-chuyen-giao`, `t67-t5-ms19-hop-dong`, `t80-comment-0112`.

## 2026-12-02 — Kho comment 01/12 Nhi #304–#329 (nhánh `hop-dong/comment-1202`)

- **Danh sách hợp đồng (SCR-84):** bỏ lọc Nguồn hình thành (#304), Ngày ký PAC (#307); lọc Gói thầu / ĐXMS → **Gói thầu/Tờ trình** (#305); **Hình thức ký** 4 loại Ký cứng · Ký điện tử · Ký MSC · Đặc biệt (#184, #309 — GIẢ LẬP P-HD-07); **Người thực hiện** mặc định là người đăng nhập (#315, chỉ áp cho dòng hợp đồng); cột Ngày ký hợp đồng sau Số hợp đồng (#308); bỏ cột Gói thầu / ĐXMS, Tiến độ, Đã thanh toán, Còn phải thanh toán, Tỷ lệ thanh toán (#310–#314).
- **Thêm mới hợp đồng (SCR-85):** ẩn Mã hợp đồng (#316); Nguồn hình thành **Gói thầu** · **Tờ trình** (#317); thêm **Khoản mục chi phí** (chọn nhiều) = các dòng của gói thầu / tờ trình (tờ trình phần không áp dụng LCNT: các dòng của phần đó), dòng được chọn thành hạng mục hợp đồng, giá trị = tổng dòng (#318); bảng Hạng mục và Phân bổ nguồn vốn ngay dưới Khoản mục chi phí (#319, #320).
- SCR-85: khối **Thành phần tham gia** (vai trò MS22–MS24 + người, khuôn Lập ĐXMS D-75) thay Đầu mối dự án, đơn vị / Đầu mối KCS (#325–#327); bỏ File CTKT, Ghi chú (#328, #329); file đính kèm bỏ ghi chú, cột Dung lượng, Ngày tải lên, tên tệp là liên kết tải (#321–#324). Chi tiết hợp đồng hiện card Thành phần tham gia; Hình thức ký Ký giấy → Ký cứng.
- e2e: `hop-dong-review-0112` (mới); `hop-dong-review-2811`, `hop-dong-t79`, `hop-dong-t80-chuyen-giao`, `t80-review-3011` sửa theo luật mới.

## 2026-12-01 — Kho comment 01/12 hienvd #296, #297, #298 (nhánh `thau/comment-1201`)

- Thêm mới hợp đồng (SCR-85), nguồn Tờ trình ĐXMS: thêm bảng **Danh sách hàng hoá / dịch vụ / công việc** sao chép từ bảng bóc tách chi phí của ĐXMS
  (ĐVT, Số lượng, Đơn giá, Thành tiền); Lưu ghi thành hạng mục hợp đồng thay một dòng "Gói" (#296).
- Chi tiết thỏa thuận khung (SCR-87): bỏ nút **Thêm đơn hàng** — đơn hàng sinh từ nhà cung cấp của gói thầu ở Căn cứ (#297; kênh nhận vẫn GIẢ LẬP P-81).
- Hộp thoại Chi tiết đơn hàng: thêm bảng **Hàng hoá** (Part number, ĐVT, Số lượng, Đơn giá, Thành tiền, Tổng cộng = giá trị đơn hàng), rộng 980px (#298).
- e2e: `b3-backlog` ca P-81 viết lại theo #297, #298; `t80-comment-0112` ca #296.

## 2026-12-01 — Review 30/11 Nhi #251, #252 (nhánh `thau/comment-1130`)

- **Thêm mới hợp đồng (SCR-85):** Nguồn hình thành hai loại **Gói thầu** / **Tờ trình ĐXMS**; ô Gói thầu (bỏ "(đã có KQLCNT)"). Nhập từ dữ liệu cũ chỉ còn ở bộ lọc danh sách. E2E `hop-dong-t79` sửa nhãn.

## 2026-11-28 — Sửa theo kho comment review 28/11 Nhi #183–#202 (nhánh `hop-dong/review-28-11`)

- **Danh sách hợp đồng**: Phân loại HĐ thường / HĐ PO / HĐ Khung (#183); Nhà thầu → Đối tác (#192, #193 — cả form Thêm mới, card Đối tác ký hợp đồng ở Chi tiết, danh sách / chi tiết Thỏa thuận khung cho đồng nhất nhãn lọc / cột / form); lọc / cột Gói thầu / ĐXMS, tìm cả mã ĐXMS đã phê duyệt (#187, #194); cột Giá trị HĐ trước thuế rồi sau thuế (#195, #196); bỏ cột Hiệu lực (#200); Ngày ký → Ngày ký hợp đồng (#191), Ngày ký FAC / nghiệm thu → Ngày ký FAC (#190).
- **Cả phân hệ Hợp đồng theo VNĐ** (người dùng 28/11 "theo đề xuất", như Q-KDT-03): danh sách, Thêm mới, Chi tiết và các tab, hộp thoại thanh toán / phụ lục / đơn hàng, Thỏa thuận khung; ô nhập Giá trị hợp đồng / Giá trị điều chỉnh / Giá trị đơn hàng nhập VNĐ. Giá trị lưu vẫn tỷ đồng; eForm, văn bản (phụ lục, biên bản), Báo cáo giữ tỷ đồng.
- **Thêm mới hợp đồng**: khối Danh sách file đính kèm (#201, tệp sang tab Tài liệu khi Lưu); nút Lưu nháp (#202) — chỉ cần Tên, dòng Bản nháp ở danh sách, mở lại / Lưu thành hợp đồng; bản nháp lưu riêng, không tính ở Tổng quan / Báo cáo.
- Giữ, trả lời kèm nguồn: Nguồn hình thành (#186), Ngày ký PAC (#188), Đã / Còn phải thanh toán, Tỷ lệ thanh toán (#197–#199); Hình thức ký giữ D-128 B1 (#184); Trạng thái giữ theo quy trình mới + bảng chuyển đổi (D-131, #185).
- E2E: mới `hop-dong-review-2811.spec.mjs` 2 ca; sửa b3-backlog, hop-dong-ms23-01, hop-dong-ms24, hop-dong-t79, t67-t5 theo VNĐ / nhãn mới.

## 2026-11-19 — T80 L3 (phần hợp đồng): tạo hợp đồng từ thông tin chuyển giao của gói thầu

- SCR-85 (nguồn Gói thầu): gói đã qua MS19 bước 22 → thẻ chỉ xem **Thông tin chuyển giao để ký hợp đồng (từ gói thầu)**: ngày thư chấp thuận HSDT và trao hợp đồng, ký hợp đồng trước ngày, ngày hết hiệu lực HSDT, bảo đảm thực hiện hợp đồng, thời gian giao hàng, điều kiện thanh toán, người đại diện nhà thầu, bảng đầu mối (đọc `Thau.lcTrao`; GIẢ LẬP P-THAU-04 theo tab Trao HĐ / TT Ký HĐ hệ thống cũ — HT-THAU-CONV). Gói chưa có thư trao: không hiện.
- Điền sẵn: Đầu mối dự án, đơn vị = đầu mối đơn vị sử dụng của thư trao; thời gian thực hiện hợp đồng = thời gian giao hàng. Lưu bản sao `trao` vào hợp đồng.
- SCR-86 tab Đối tác: Người đại diện bên bán (thư trao → danh mục Nhà cung cấp SCR-31) + thẻ chuyển giao khi hợp đồng tạo từ gói có thư trao.
- eForm MS22: bước 4 gợi ý Người đại diện / Chức vụ nhà thầu (thư trao / biên bản thương thảo → SCR-31, vẫn sửa được — H-Q5 = B); trường trộn `so_thu_trao_hd` đọc ngày thư trao.
- e2e mới `hop-dong-t80-chuyen-giao.spec.mjs` 2 ca.

## 2026-11-19 — T79 phần còn lại so với hệ thống cũ (file Convert 19/11, D-131)

- SCR-84: cột Số hợp đồng, Đồng tiền ký; lọc Phân loại (Hợp đồng · Đơn hàng PO · Thỏa thuận khung — gộp dòng SCR-87), Nguồn hình thành, ngày ký PAC / FAC tách riêng.
- SCR-85: Nguồn hình thành Tờ trình / ĐXMS theo đề xuất DX-17 (ĐXMS chưa vào KHLCNT hoặc phần không áp dụng LCNT của KHLCNT); Người chuyển tiền, Đầu mối dự án / KCS, File CTKT, Ghi chú (sửa ở MS22 bước 1).
- SCR-86: PAC / FAC có nguồn (QT-10.2.5, DG-MS23.03 — đóng P-272), Mốc biên bản 4 dòng + Thời hạn theo hợp đồng; Loại chi phí; ID hàng hóa, Mô tả; card Hóa đơn (MS24 bước 5); card Xuất nhập khẩu (DX-18); Hàng hóa đã nhận lọc đợt / từ khóa + hãng, xuất xứ, đơn giá, Mã tài sản (SAP); Tài liệu thêm Ngày sao CC/CT, Ghi chú, Xuất Excel.
- eForm: MS22 bước 1 (người phụ trách), MS23.02 bước 3 (nhóm XNK, ẩn khi không nhập khẩu), MS24 bước 5 (ngày hoá đơn, nhiều hoá đơn).
- Điểm treo mới P-HD-01…P-HD-06 (`js/data-hop-dong.js`); e2e mới `hop-dong-t79.spec.mjs`. Giữ D-43 (không cột Thao tác).
