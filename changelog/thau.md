# Nhật ký — Thầu (MS18, MS19) (`thau`)

> Mỗi PR một mục, mới nhất trên cùng: `## YYYY-MM-DD — <việc> (#PR)` + 2–5 gạch đầu dòng (màn, thay đổi, nguồn, điểm treo mới).
> Lịch sử trước T77: [lich-su-chung.md](lich-su-chung.md).

## 2026-12-10 — Kho comment 10/12 ChauNNM1, phần BA Thầu chốt 10/12 + đồng nhất nhãn kế thừa (nhánh `thau/comment-1012b`)

- **#626 Thêm mới KHLCNT — khối Gói thầu & Hạng mục:** bảng phân bổ (Tên gói thầu, Hạng mục phân bổ, SL tối đa / phân bổ, Đơn giá, Thành tiền trước / sau thuế tự tính, Thuế GTGT, Hình thức / Phương thức LCNT, Loại hợp đồng chọn từ danh mục, Thời gian bắt đầu LCNT, Thời gian thực hiện gói thầu + đơn vị Ngày / Tháng / Năm ở tiêu đề); **Tách** (dòng mới SL 1, dòng gốc trừ 1), **Gộp** (popup các dòng cùng hạng mục, cộng SL vào dòng gốc). Lưu → sinh gói (gom theo Tên gói thầu). **Bỏ MS18 bước 3 trên Việc của tôi:** Khởi tạo KHLCNT ghi nhận bước 1–3, mở bước 4 — đề xuất **DX-THAU-02** (bỏ task "Tạo gói & phân bổ hạng mục" khỏi BPMN-MS18).
- **#630:** gói chỉ có ở Danh sách gói thầu khi KHLCNT **Hoàn thành**; gói mới sinh trạng thái **Chưa khởi tạo** (chưa vào Việc của tôi), Chi tiết gói thầu có nút **Khởi tạo TC LCNT**.
- **#614:** Đơn vị lập KHLCNT chọn từ cây đơn vị (danh mục dùng chung, Người dùng tập trung), bắt buộc, không mặc định. **#625:** tab Thành phần tham gia — bảng Tổ thẩm định là bảng cam kết (CCCD, trạng thái, minh chứng, Xuất Word / PDF), bỏ tab Cam kết TTĐ. **#627:** MS18 bước 13 — Người cho ý kiến, Chức vụ nhập text từng ý kiến (Ban ĐTXD không có tài khoản SSO). **#629:** MS18 bước 14 — trình ký Phiếu trình GQCV (Trình ký VOffice / Ký cứng, Số, Ngày ký) + tệp Phiếu trình đã ký bắt buộc mới hoàn thành bước (GIẢ LẬP, tách task riêng → **DX-THAU-03**). **#609 (`catalog.js`, ngoài phân hệ):** Nguồn vốn thêm Vốn ngân sách nhà nước.
- **Đồng nhất nhãn trường kế thừa KHLCNT → gói thầu → MS18 / MS19:** Hồ sơ nguồn / Loại hồ sơ nguồn (thay "Đối tượng nguồn"), Đơn vị lập KHLCNT (thay "Đơn vị", "Đơn vị sử dụng" ở gói thầu — bỏ ô trùng), Số lượng gói thầu (đếm) ≠ Số gói thầu (số hiệu), Tổng giá các gói thầu (VNĐ), Giá gói thầu (VNĐ) (Danh sách gói thầu, Cập nhật gói, eForm MS18 cũng theo VNĐ), Hình thức LCNT / Phương thức LCNT, Thời gian bắt đầu LCNT, Thời gian LCNT, Thời gian thực hiện gói thầu, Thời gian thực hiện HĐ theo KHLCNT, Loại hợp đồng. Chưa đổi (dùng chung `screens.js`): "Đơn vị quản lý", "Đầu mối theo dõi" ở Thông tin hồ sơ xử lý.
- e2e mới `t80-comment-1012b`; sửa `t67-ms18`, `t67-t3-tabs`, `t67-t5-ms19-hop-dong`, `t80-review-3011`, `thau-khlcnt-12-tab` (bỏ ca bước 3), `b2-backlog`, `thau-review-2711`, `t80-comment-1012`, `dmdc` (Nguồn vốn thêm một dòng).

## 2026-12-10 — Kho comment 10/12 ChauNNM1, phần không cần làm rõ (nhánh `thau/comment-1012b`)

- **Đơn vị VNĐ ở KHLCNT:** Danh sách (cột Tổng giá gói thầu, #610), Thêm mới (Giá trị kinh phí còn lại), Chi tiết KHLCNT — Thông tin chung, Kiểm soát giá trị (#616–#620), Danh mục mua sắm và phân bổ hạng mục (dòng tổng thêm "(VNĐ)", #621), Văn bản phê duyệt (#622), các bảng giá trị của tab TTr KHLCNT (đồng bộ cả màn).
- **Thêm mới KHLCNT:** khối Hồ sơ nguồn đổi thứ tự — Đấu thầu trước → Hồ sơ chủ trương đấu thầu trước đã phê duyệt → Giá trị kinh phí được phép phân bổ còn lại → Loại hồ sơ nguồn, Hồ sơ nguồn, Loại dự án nguồn (#611–#613).
- **Chi tiết KHLCNT:** Hồ sơ nguồn là liên kết cả "mã - tên" (#615); Văn bản phê duyệt — cột Đối tượng nguồn hiện tên ĐXMS / KĐT, mã khi rê chuột (#623); tab Thành phần tham gia — card **Tổ thẩm định** thay "Phân công và trình ký" (#624).
- **Danh sách gói thầu:** cột Hình thức LCNT, Phương thức LCNT ngay sau Tên gói thầu (#631, #632).
- **eForm (dùng chung `eform-run.js`):** ô ngày (`datetime`) là vht-calendar — ô DD/MM/YYYY + icon chọn ngày (#628, áp dụng mọi eForm). e2e mới `t80-comment-1012`; sửa `b2-backlog`, `thau-khlcnt-12-tab`, `thau-review-2711` theo đơn vị / tên card / cột mới.

## 2026-12-10 — Kho comment 09/12 ChauNNM1 #591 (nhánh `thau/comment-1012`)

- **Thêm mới / Chỉnh sửa KHLCNT (SCR-79), Chi tiết KHLCNT:** bỏ **Trạng thái phê duyệt hồ sơ nguồn** (đảo một phần #458) — ô Hồ sơ nguồn chỉ cho chọn hồ sơ đã phê duyệt nên trạng thái này luôn Đã phê duyệt.

## 2026-12-03 — Kho comment 03/12 chiều #452–#472 (nhánh `thau/comment-0312b`)

- **Việc của tôi** (`screens.js`, dùng chung): #462, #463 cột **Mã hồ sơ**, **Tên hồ sơ**; #464 thêm cột **Người xử lý**; #457 màn xử lý hồ sơ Thầu hiện đủ Thông tin hồ sơ (Mã / Tên KHLCNT, hồ sơ nguồn, đơn vị lập, cấp phê duyệt, số gói, tổng giá…). #465 dải bước (`.vsteps`) tự căn giữa bước hiện tại, lăn chuột cuộn ngang (`ui.js`, `app.css`).
- **MS18 eForm:** #454 bước 3 thành danh sách khối **gói thầu – hạng mục** (hạng mục chọn từ hồ sơ nguồn, SL, đơn giá VNĐ, thuế, thành tiền trước / sau thuế, hình thức, phương thức, loại hợp đồng, thời gian bắt đầu, thời gian thực hiện); xong bước 3 thì thông tin gói lấy theo khối. #461 nút bước 8 **Xác nhận cam kết**; #466 tiêu đề popup kết quả bước 10 / 12; #467 bảng trống không cao quá; #468 tên BM02 theo cấp; #469 bước đăng tải hiện Số và **Ngày ký** Quyết định.
- **Chi tiết KHLCNT:** #455 Người soạn thảo chỉ xem (người đăng nhập); #456 bỏ Người lập; #458 Loại hồ sơ nguồn / Hồ sơ nguồn chuyển vào khối Hồ sơ nguồn, thêm Trạng thái phê duyệt và Kinh phí còn được phân bổ; #470 gộp một khối **Thông tin chung KHLCNT**; #471 tab **Kiểm tra KHLCNT** (cấp VHT). #452 tab **TTr KHLCNT** dựng lại đủ khối (thành viên tổ thẩm định, hội đồng đầu tư và căn cứ, công việc đã thực hiện / không áp dụng / chưa đủ điều kiện, cơ sở phân chia gói, giải trình, văn bản kèm, chi tiết danh mục) + nút **Ghi lại**, Xuất Word / Pdf — đảo #442–#451 (Q-THAU-08). #453 tab **Phiếu trình GQCV** theo khối Vấn đề trình, Nội dung trình, Phiếu nhận xét Ban ĐTXD Tập đoàn, Ý kiến và giải trình.
- **MS19:** #459 bước 1 Khởi tạo tổ chức LCNT có bảng **Hạng mục của gói thầu**; #472 tách **3.2 Thẩm định HSMT** (Tổ thẩm định) và **3.7 Phê duyệt HSMT** (Người có thẩm quyền) — đề xuất **DX-THAU-01**, điểm treo **P-THAU-07**.
- Câu hỏi mới Q-THAU-07 (Tên hội đồng đầu tư), Q-THAU-08 (#452 đảo #442–#451); Q-THAU-06 cập nhật theo #454.

## 2026-12-03 — Tab Tiến trình như ĐXMS + kho comment 03/12 KHLCNT (nhánh `thau/comment-0312`)

- Chi tiết KHLCNT, tab **Tiến trình** cùng khuôn Chi tiết ĐXMS (người dùng 03/12): card **Quy trình** (vht-steps, bước người dùng MS18 theo số task, chip +N) + cột phải **Lịch sử xử lý** (timeline). Bỏ dải bước gộp PROTO-THAU-LUONG và card Dữ liệu điều khiển chuyển bước. `Screens.historyCard` xuất ra để dùng chung.
- hienvd #427, #430: bỏ cột STT thêm tay (4 bảng). #428, #432: Giá trị phân bổ gồm thuế = Đơn giá dự kiến trước thuế + 10%. #429, #433: dòng Tổng dưới cột Giá trị phân bổ gồm thuế. #431: lăn chuột trên thanh tab cuộn ngang (mọi màn có `.tabs`, `ui.js`).
- ChauNNM1 #436–#441: tab Gói thầu chỉ còn Danh sách gói thầu; bấm **Số gói thầu** mở popup Danh mục mua sắm và phân bổ hạng mục của gói. #442–#449, #451 (+ hienvd #435): tab TTr KHLCNT chỉ còn Thành viên Tổ thẩm định.
- ChauNNM1 #434: Mốc văn bản (Chi tiết gói thầu, tab CheckList) cột Ngày → **Ngày văn bản** + **Ngày soạn thảo** (ngày soạn thảo chưa có dữ liệu riêng — lấy ngày hoàn thành bước, GIẢ LẬP).
- e2e: `thau-khlcnt-12-tab` thêm 2 ca (Tiến trình chạy luồng, kho comment 03/12); sửa `b2-backlog`, `t67-t3-tabs`, `t80-review-3011` theo khối đã bỏ.

## 2026-12-03 — Hạng mục gói thầu lấy từ ĐXMS / KĐT ở MS18 bước 3 (nhánh `thau/hang-muc-tu-nguon`)

- BA trả lời P-THAU-06: danh sách hạng mục quyết định khi chạy quy trình, ở Việc của tôi — mặc định lấy hạng mục của ĐXMS / KĐT, người dùng xoá bớt.
- eForm MS18 bước 3 (Tạo gói & phân bổ hạng mục) thêm bảng lặp **Hạng mục mua sắm từ hồ sơ nguồn** (`khHangMuc`): điền sẵn tên, ĐVT, SL mua, đơn giá dự kiến của hồ sơ nguồn; mỗi dòng chọn **Gói thầu** hoặc tích **Bỏ khỏi KHLCNT**.
- Xong bước 3: **Phạm vi gói thầu** (Chi tiết gói thầu), **Danh mục mua sắm và phân bổ hạng mục** (Chi tiết KHLCNT), tóm tắt công việc, danh mục ở Tờ trình đọc biến này thay dữ liệu mẫu (`pkM` trong `thau.js`); đơn giá theo hạng mục lấy từ hồ sơ nguồn (thuế 10% — GIẢ LẬP P-THAU-06).
- Câu hỏi mới **Q-THAU-06**: có cho sửa SL / tách một hạng mục vào nhiều gói không. e2e `thau-khlcnt-12-tab` thêm ca bỏ một hạng mục.

## 2026-12-03 — Menu KHLCNT (nhánh `thau/menu-khlcnt`)

- Menu Quản lý thầu: "Kế hoạch lựa chọn nhà thầu" → **KHLCNT** cho dễ nhìn (kho comment 03/12 hienvd #413; sửa `js/data.js`, lời dẫn tour). e2e `quy-trinh` sửa nhãn.

## 2026-12-03 — Chi tiết KHLCNT 12 tab theo prototype Excel của BA (nhánh `thau/khlcnt-12-tab`)

- Chi tiết KHLCNT (SCR-80) 12 tab theo thứ tự tệp BA: thêm **Căn cứ & Hạng mục** (căn cứ pháp lý theo mẫu BM01 của cấp phê duyệt + văn bản nguồn; hồ sơ nguồn, loại dự án, đấu thầu trước, kinh phí còn được phân bổ; phân bổ hạng mục vào gói), **Tài liệu & Văn bản** (khối Văn bản phê duyệt chuyển sang đây + danh mục tài liệu pháp lý), **Thành phần tham gia**, **Tiến trình** (bước gộp 1 / 2 / 3a–4a hoặc 3b–4b–5 / 6a–6b / 7, lịch sử xử lý, dữ liệu điều khiển chuyển bước).
- Thông tin chung thêm khối I (Mật / Không mật, Người soạn thảo). Tab Gói thầu thêm phân bổ hạng mục và các phần công việc. TĐ KHLCNT thêm Kết quả tổng thể; cấp Tập đoàn thêm ý kiến theo BM02 (căn cứ pháp lý, phân chia gói, ba phần công việc, tổng giá trị, bảo lưu); VHT thêm Kiến nghị — eForm MS18 bước 10, 12.
- Form Thêm mới / Chỉnh sửa KHLCNT: Người soạn thảo, Mật / Không mật, Loại dự án nguồn, Đấu thầu trước (+ Hồ sơ chủ trương, bắt buộc khi Có).
- Điểm treo mới **P-THAU-06** (GIẢ LẬP: kinh phí / SL còn được phân bổ, đơn giá theo hạng mục). Câu hỏi BA Q-THAU-03…05 (lỗi trong tệp BA, không làm theo).
- e2e mới `thau-khlcnt-12-tab`; sửa `t67-t3-tabs` (12 tab, ý kiến BM02, Tiến trình khi chạy luồng), `t80-comment-0112`, `thau-review-2711` (Văn bản phê duyệt ở tab Tài liệu & Văn bản).

## 2026-12-02 — Luồng Thầu theo 2 tệp prototype của BA + BA trả lời L2, L3, DX-29, DX-30 (nhánh `thau/proto-ba-0212`)

- **MS18:** kiểm tra / thẩm định Không đạt → bước 9 sửa → về thẳng kiểm tra / thẩm định, không chọn lại / cam kết lại Tổ thẩm định (BA trả lời L2). Không đạt **quá 2 lần** → bước mới **9.1 Họp thống nhất** (ngày, chủ trì, thành phần, kết luận; Thông qua → đi tiếp như Đạt, Chỉnh sửa → 9) — DX-31, điểm treo P-THAU-05. Bước 20 ký cứng có nút **Người ký từ chối** → 19.
- **MS19 chỉ định thầu rút gọn:** bước mới 7.7 Chọn nhà thầu được chỉ định → (tùy chọn) 7.8 Phê duyệt nhà thầu, sinh **Mẫu 06A** → 7.5 thư mời (06B) — DX-29. Bước 18 có nhánh người ký từ chối.
- **MS19 chào giá trực tuyến:** bước mới 6.1 Thương thảo hợp đồng bắt buộc sau phiên (Mẫu 14 / 16; trường hợp: sau phiên / nhà thầu xếp hạng tiếp theo / về giá); không thành → lặp 6.1 với nhà thầu xếp hạng tiếp theo (điền sẵn) — DX-30.
- e2e: `t67-ms18` (ca DX-31 mới: họp thống nhất + ký cứng từ chối), `t80-mstt` (7.7 / 7.8, 6.1). Đối chiếu chi tiết: `docs/dtms/camunda/thau/doi-chieu-proto-ba-0212.md` ở repo tích hợp.

## 2026-12-02 — Kho comment 02/12 ChauNNM1 #331 (nhánh `hop-dong/comment-1202`)

- Chi tiết KHLCNT (SCR-80), tab Gói thầu: hộp thoại **Cập nhật gói thầu** thành popup ngang — vht-modal rộng (xl), lưới 4 cột, radio nằm ngang, nút Huỷ / Lưu kiểu vbtn. Trường và kiểm lỗi giữ nguyên. e2e `hop-dong-review-0112` ca #331.

## 2026-12-01 — Kho comment 01/12 hienvd #293, #294, #295 (nhánh `thau/comment-1201`)

- Thêm mới / Chỉnh sửa KHLCNT (SCR-79): bỏ ô **Giá trị được duyệt**, **Văn bản phê duyệt** (#293, #294).
- Chi tiết KHLCNT, tab Thông tin chung: thêm khối **Văn bản phê duyệt** — mỗi đối tượng nguồn một dòng (văn bản, ngày ban hành, giá trị được duyệt, Tải);
  khối Kiểm soát giá trị bỏ dòng Văn bản phê duyệt (#294).
- **Người phụ trách** tìm trên người dùng SSO theo họ tên / tên đăng nhập, nhãn "Họ tên (tên đăng nhập) - Đơn vị" (#295; thật: API tìm người dùng IAM).
- Cùng nhánh: hợp đồng #296–#298 (xem `changelog/hop-dong.md`). e2e mới `e2e/t80-comment-0112.spec.mjs`; sửa `b2-backlog`, `thau-review-2711` theo #293.

## 2026-12-01 — Trường chi tiết từng tab Chi tiết gói thầu theo 4 tệp Convert (hienvd #227, #229, #231, #232) — nhánh `thau/comment-1130`

- Thông tin chung thêm thẻ Văn bản và kết quả (QĐ KHLCNT, ngày phát hành, QĐ KQLCNT, nhà thầu / giá trúng thầu, người / ngày tạo) và Thông tin hợp đồng.
- TTr DSNT (yêu cầu năng lực tài chính, HĐ tương tự, bảng kết quả đánh giá năng lực), QĐ DSNT, BBBG Thư mời TT (đại diện bên giao), Thư mời TT (phạm vi cung cấp; chỉ định thầu: tiến độ, địa điểm, thanh toán, nghiệm thu, bảo hành), BB TT (thông tin nhà thầu; rút gọn: bảng nội dung thương thảo; chỉ định thầu: giá trúng thầu), BCKQ TT (rút gọn: căn cứ, đặc thù HĐ, điều kiện thanh toán, tiến độ, giá).
- TTr / BCTD / QĐ A-HSMT, BCĐG (ngày, loại quy trình, phương pháp giá), BB Thương thảo, TTr TĐ KQLCNT, QĐ KQ, TB KQ (nhà thầu không đạt + lý do), Trao HĐ, TT Ký HĐ (đầu mối, giá trúng thầu phân bổ, hết hiệu lực HSDT) theo trường tệp Convert; HĐ mẫu thêm loại hàng hoá, thông tin đối tác.
- Mốc văn bản thêm mốc chỉ định thầu (TTr / QĐ danh sách nhà thầu, ngày phát hành dự thảo, BC kết quả thương thảo) và Thư mời thầu (mua sắm trực tiếp). Ghi nhận: tệp Convert MSTT có tab A-HSMT rút gọn — vẫn để Không áp dụng theo D-132, chờ BA.

## 2026-12-01 — Sửa theo kho comment review 30/11 (hienvd, ChauNNM1) — nhánh `thau/comment-1130`

- **Danh sách KHLCNT (SCR-78):** cột Thao tác Sửa / Xoá cho KHLCNT Nháp (#284, thay D-43 cho màn này); trạng thái rút gọn Nháp · Chưa khởi tạo · Đang xử lý · Hoàn thành (+ Đã hủy), KHL chi tiết ở tooltip (#285); bỏ Giai đoạn, Bước hiện tại, Thời gian tại bước, Vướng mắc, Người phụ trách (#286, #287); Đối tượng nguồn hiện tên + mã (#258).
- **Thêm mới / Chỉnh sửa KHLCNT (SCR-79):** Lưu nháp (#282); nhãn Đơn vị lập KHLCNT (#281); ĐXMS đã có bản điều chỉnh được duyệt không chọn được (#265); route `#/khlcnt/edit/<mã>` (Sửa ở dòng Nháp, Cập nhật ở Chi tiết — #235).
- **Chi tiết KHLCNT (SCR-80):** Tổng giá các gói thầu (#269); tab Gói thầu theo cột mới, VNĐ, mm/yyyy, bỏ Cơ sở phân chia, Chỉnh sửa gói thầu khi chưa phê duyệt (#253–#255, #271–#273); Checklist chỉ KHLCNT (#270, bỏ phần #122); Tờ trình: Mô tả tóm tắt lên đầu, văn bản nguồn mở thẳng ĐXMS / KĐT (#274, #276); Cam kết TTĐ Minh chứng cam kết (#277); Xuất Word / PDF (#236); Xem quyết định đã ký (#278).
- **Gói thầu (SCR-81, SCR-82):** bỏ menu Nhà thầu & kiểm soát rủi ro, Công khai & tích hợp đấu thầu (#288, #289 — route giữ); dòng tổng giá trị theo bộ lọc (#249); Tên KHLCNT thay Mã (#256); trạng thái rút gọn (#292); Hình thức LCNT ở Thông tin chung (#228, #230, #257, #290); **bộ tab theo hình thức LCNT** (#227, #229, #231, #232 — đấu thầu hạn chế dùng bộ rộng rãi, MSTT có A-HSMT ghi Không áp dụng: chờ BA); Xuất Word / PDF ở Thành phần tham gia (#238). eForm MS18 bước 3 thêm được gói (#283).
- E2E: thêm `e2e/t80-review-3011.spec.mjs`; sửa `b2-backlog`, `t67-t4-tien-do`, `t67-t5-ms19-hop-dong`, `t80-moc-van-ban`, `t80-mot-hsdt`, `t80-trao-hd`, `t80-mstt`, `thau-review-2711`, `cong-khai`, `ui-rules` (D-43 bỏ KHLCNT). File dùng chung: `js/tour.js` (bước Mốc văn bản sang tab CheckList; câu chữ Nhà thầu).

## 2026-11-28 — Review hienvd #121, #122: KHLCNT nhiều nguồn, Checklist gói thầu (nhánh `thau/review-121-122`)

- **#121 Thêm mới KHLCNT (SCR-79):** Đối tượng nguồn chọn nhiều ĐXMS (hoặc nhiều KĐT) đã phê duyệt cùng loại; Giá trị được duyệt = tổng, Văn bản phê duyệt theo từng nguồn; nguồn đã có KHLCNT chặn khi Lưu (báo mã nguồn). Lưu `srcs`; `src` giữ nguồn đầu (Hợp đồng, Báo cáo đọc như cũ). Chi tiết KHLCNT, danh sách liệt kê mọi nguồn. Sửa thêm: đổi ô chọn không còn xoá Tên KHLCNT đang gõ.
- **#122 Chi tiết KHLCNT › Checklist (SCR-80):** dưới Checklist KHLCNT thêm **Checklist gói thầu** cho từng gói (cùng bảng Mốc văn bản của Chi tiết gói thầu). Mốc văn bản thêm theo Checklist gói thầu hệ thống cũ (HT-THAU-VID §3.2): TTr thành lập Tổ chuyên gia, TTr phê duyệt / HSMT (*) / QĐ phê duyệt HSMT, Đăng tải TBMT (lần đầu), Ngày phát hành HSMT, Thời điểm đóng thầu (lần đầu), Biên bản bàn giao HSDT, Thư mời thương thảo hợp đồng, TTr thẩm định và xin phê duyệt KQLCNT, Thông báo KQLCNT, TTr đề xuất huỷ thầu.
- E2E: thêm `e2e/thau-review-2711.spec.mjs`; sửa `t80-moc-van-ban`, `b2-backlog` theo nhãn / ô chọn mới.

## 2026-11-26 — Review ChauNNM1 #111–#120: Danh sách KHLCNT (SCR-78) gọn cột

- Bỏ cột Mã KHLCNT, Số QĐ KHLCNT, Ngày QĐ KHLCNT, Ngày đăng tải KHLCNT, Ngày cập nhật; bỏ lọc Ngày QĐ KHLCNT ở Tìm kiếm nâng cao (#111–#114, #118, #119). Số / Ngày QĐ, Ngày đăng tải vẫn xem ở Chi tiết KHLCNT.
- Cột Mã đối tượng nguồn → **Đối tượng nguồn** (tên ĐXMS / KĐT, bấm mở hồ sơ nguồn, mã hiện khi rê chuột); ô lọc → Tên đối tượng nguồn; ô tìm nhanh tìm theo mã, tên KHLCNT, tên đối tượng nguồn (#115–#117).
- Bấm vào dòng mở Chi tiết KHLCNT (#120); mã KHLCNT hiện khi rê chuột lên Tên KHLCNT.
- e2e `b2-backlog` (T24 B3), `t67-t4-tien-do` theo cột mới, chọn dòng theo `data-code`.

## 2026-11-19 — T80: người đại diện nhà thầu vào biên bản thương thảo

- eForm thương thảo (3.6 / 7.4): bảng chỉ xem **Đại diện nhà thầu** (Người đại diện, Chức vụ) đọc danh mục Nhà cung cấp SCR-31 (trường thêm ở T80 L7, HT-THAU-VID §5) theo nhà thầu đang chọn — lọc FEEL trên biến `nccRep`, đổi nhà thầu thì đổi theo; danh mục chưa khai báo thì cảnh báo, không chặn.
- Xác nhận ghi `lcDaiDienNt`, `lcChucVuNt` vào hồ sơ; văn bản LC-BBTT in dòng "Đại diện nhà thầu: Ông/bà … — Chức vụ: …".
- Bước 22: Đầu mối nhà thầu ở Thông tin chuyển giao gợi ý sẵn người đại diện (sửa được). Hai biến này để phần Hợp đồng điền sẵn Người đại diện / Chức vụ nhà thầu ở MS22.
- e2e `t80-trao-hd` thêm kiểm bảng đại diện, biến ghi hồ sơ, gợi ý đầu mối.

## 2026-11-19 — T80 L3 (phần thầu): biên bản thương thảo dạng bảng, thư trao hợp đồng, thông tin chuyển giao

- eForm thương thảo (3.6 / 7.4): bảng **Biên bản thương thảo** (Nội dung thương thảo · Ý kiến nhà thầu · Nội dung hai bên thống nhất đưa vào hợp đồng — theo tab BB Thương thảo của hệ thống cũ, HT-THAU-CONV), dòng gợi ý từ mẫu hợp đồng, phạm vi, tiến độ, thanh toán; thêm dòng được. Thêm **Thời gian thực hiện hợp đồng sau thương thảo**; ô nội dung tự do thành "Nội dung khác" (không bắt buộc). Văn bản LC-BBTT in bảng.
- Bước 22 (cùng đăng tải KQLCNT): **Thư chấp thuận HSDT và trao hợp đồng** (ngày thư, thời hạn hoàn thiện — gợi ý 10 / 20 ngày theo Điều 27 khoản 8 điểm e, thời hạn ký kết, bảo đảm thực hiện hợp đồng 2%–10% — Điều 44 khoản 3, gói tư vấn không yêu cầu — khoản 1) và **Thông tin chuyển giao để ký hợp đồng** (ngày bàn giao, ngày hết hiệu lực HSDT = đóng thầu + hiệu lực, đầu mối, thời gian giao hàng, điều kiện thanh toán, phân bổ giá trúng thầu theo nguồn gói). Văn bản đầu ra LC-TCT, LC-CG. GIẢ LẬP P-THAU-04.
- Chi tiết gói thầu: tab Đánh giá & KQLCNT thêm hai thẻ trên (cảnh báo khi hạn ký hợp đồng sau ngày hết hiệu lực HSDT); thẻ Mốc văn bản thêm dòng Thư chấp thuận, Bàn giao thông tin để ký hợp đồng. `Thau.lcTrao` dùng chung cho phần hợp đồng (L3 sau T79).
- e2e mới `t80-trao-hd` 2 ca.

## 2026-11-19 — T80 L4b + L5b: gói mật, tờ trình xử lý tình huống

- Gói **Mật** không đăng tải (QC-12869 Điều 7 khoản 1): SCR-94 Công khai không sinh tin cho gói mật; thẻ Mốc văn bản ghi "Không đăng tải — gói mật" (KHLCNT, TBMT, KQLCNT) và "Không tạo — gói mật" ở mã SAP (theo hệ thống cũ, GIẢ LẬP — P-THAU-02).
- Dữ liệu mẫu: cờ Mật chuyển từ GT-2026-0024 (đã có tin đăng trên mạng đấu thầu quốc gia — mâu thuẫn Điều 7) sang GT-2026-0031 (chỉ định thầu rút gọn, cùng KHLCNT anten mảng pha — Điều 16 khoản 1 điểm d).
- Bước 3.4 chỉ 01 HSDT: thêm **Số tờ trình xử lý tình huống** (cả gia hạn và mở thầu ngay) và **Số công văn gia hạn đóng thầu** (tách khỏi số thông báo gia hạn TBMT); văn bản đầu ra mới **LC-XLTH Tờ trình xử lý tình huống**; tab Tình huống & kiến nghị và thẻ Mốc văn bản ghi các số này.
- e2e: `t80-moc-van-ban` thêm ca gói mật; `t80-mot-hsdt` cập nhật.

## 2026-11-19 — T80 L9 + L2b: trường HSMT, hiệu lực HSDT, ưu đãi

- eForm Lập HSMT / HSYC (3.1 / 7.1): Thời gian có hiệu lực của HSDT (bộ xử lý hành động kiểm 1–180 ngày — QC-12869 Điều 30 khoản 4), giá trị bảo đảm dự thầu quy ra tiền và **hiệu lực bảo đảm = hiệu lực HSDT + 30 ngày** (Điều 27 khoản 4, tính trên form), giá trị HĐ tương tự, số năm tính doanh thu, doanh thu bình quân tối thiểu, tỷ lệ tăng / giảm khối lượng, thời gian sử dụng dự kiến (theo tab A-HSMT hệ thống cũ — HT-THAU-CONV; giá trị gợi ý GIẢ LẬP).
- Tab Hồ sơ mời thầu (gói chạy MS19): hiệu lực HSDT, hiệu lực bảo đảm, thời gian sử dụng; card Yêu cầu năng lực, kinh nghiệm và khối lượng.
- eForm đánh giá: hiệu lực HSDT của nhà thầu mặc định theo HSMT; ngắn hơn yêu cầu mà đánh giá hợp lệ Đạt thì bị chặn (Phụ lục 2). Ô **Thuộc đối tượng được hưởng ưu đãi** (chỉ đấu thầu rộng rãi / hạn chế): đánh giá ngang nhau thì xếp hạng cao hơn (Điều 31 khoản 5) — không cộng / trừ giá như cột "Delta ưu đãi" của hệ thống cũ.
- Tab Đánh giá & KQLCNT: cột Ưu đãi, cảnh báo hiệu lực HSDT ngắn hơn yêu cầu. e2e `t80-hsmt-uu-dai` 2 ca.

## 2026-11-19 — T80 L6: Tổ chuyên gia, Tổ thẩm định — vị trí, phân công, chứng chỉ đào tạo về đấu thầu

- SCR-82 tab Thành phần tham gia: vị trí trong Tổ theo hệ thống cũ (HT-THAU-CONV: Tổ trưởng / Tổ phó phụ trách kỹ thuật / Thành viên – Phụ trách kỹ thuật / pháp lý), **Phân công công việc**, **Chứng chỉ đào tạo về đấu thầu**; chuyên gia chuyên ngành đánh giá kỹ thuật không yêu cầu (QC-12869 Điều 2 khoản 27); card Kiểm tra thành phần tính trùng người hai Tổ và đủ chứng chỉ.
- MS19 bước 1: bảng Tổ chuyên gia và Tổ thẩm định; bộ xử lý hành động chặn khi thành viên chưa có chứng chỉ. MS18 bước 6 (Tổ thẩm định KHLCNT): chặn thành viên chưa có chứng chỉ (khoản 28); SCR-80 bảng Thành viên Tổ thẩm định thêm cột chứng chỉ.
- Dữ liệu chứng chỉ theo người `D.lcCert` (`data-thau.js`, GIẢ LẬP **P-THAU-03**); `Thau.lcTeam` dùng chung cho tab và eForm.
- e2e `t80-to-chuyen-gia` 3 ca.

## 2026-11-19 — T80 L4: thẻ Mốc văn bản (SCR-82, tab Thông tin chung)

- Bảng chỉ xem theo khung Checklist 25 mốc của hệ thống cũ (HT-THAU-VID §3.2), chỉ giữ mốc quy trình TO-BE có: QĐ / đăng tải KHLCNT, mã KHLCNT và mã gói trên SAP, phê duyệt HSMT / HSYC, đăng tải TBMT / gửi HSYC, đóng thầu (kèm lần gia hạn), biên bản mở thầu, báo cáo đánh giá, thư mời thương thảo (rút gọn / mua sắm trực tiếp), biên bản thương thảo, QĐ / đăng tải KQLCNT, quyết định huỷ thầu.
- Số / ngày đọc lại từ KHLCNT (MS18), biến hồ sơ MS19, tin công khai (SCR-94), KQLCNT, sự kiện huỷ thầu; cột Nguồn ghi bước sinh ra (bước gộp với hình thức chưa tách quy trình con). Mốc chưa tới để trống.
- Mã gói thầu trên SAP: đồng bộ SAP (GIẢ LẬP, **P-THAU-02**); dữ liệu mẫu GT-2026-0021, GT-2026-0027.
- e2e `t80-moc-van-ban` 3 ca.

## 2026-11-19 — T80 L5: chỉ có 01 HSDT khi đóng thầu (QC-12869 Điều 36 khoản 5)

- eForm 3.4: đấu thầu rộng rãi / hạn chế chỉ 01 HSDT → nhóm **Xử lý tình huống**: Gia hạn thời điểm đóng thầu (lý do, thời điểm đóng / mở thầu mới, số văn bản gia hạn TBMT) hoặc Mở thầu ngay. Bộ xử lý hành động kiểm đóng thầu mới ≥ 03 ngày làm việc, mở thầu không trước đóng thầu.
- `data.js` (dùng chung): cổng `g34` sau 3.4 — gia hạn thì mở lại 3.4, mở thầu ngay thì 3.5. BPMN-MS19 chưa có → đề xuất **DX-20**, điểm treo **P-THAU-01** (GIẢ LẬP).
- SCR-82 tab Tình huống & kiến nghị ghi dòng gia hạn / mở thầu ngay (tình huống mẫu cùng loại chuyển Đã xử lý); tiến độ gói ghi "Gia hạn đóng thầu đến …".
- e2e `t80-mot-hsdt` 2 ca.

## 2026-11-19 — T80 L2: báo cáo đánh giá hồ sơ theo QC-12869 Điều 32, 33

- eForm đánh giá 3.5 / 7.3: thêm năng lực kinh nghiệm, điểm kỹ thuật (phương pháp có điểm), sửa lỗi, hiệu chỉnh sai lệch, giá trị giảm giá, chi phí quy đổi (giá đánh giá), hiệu lực HSDT; **giá sau sửa lỗi, hiệu chỉnh sai lệch, trừ giảm giá** tính lại trên form (trường expression).
- Bộ xử lý hành động: xếp hạng nhà thầu đạt theo phương pháp của HSMT (`Thau.lcXepHang`, 5 phương pháp Điều 32; HSYC / HSMCG chỉ giá thấp nhất — khoản 7); nhà thầu không đạt bắt buộc lý do (Điều 33 khoản 3); HSMT kết hợp kỹ thuật và giá kiểm tỷ trọng điểm kỹ thuật (khoản 4 điểm b). Cách quy điểm giá của phương pháp kết hợp GIẢ LẬP.
- Thương thảo 3.6 / 7.4: mặc định nhà thầu xếp hạng 1, giá đề nghị trúng thầu = giá sau hiệu chỉnh. Văn bản LC-BCDG ghi phương pháp, giá sau hiệu chỉnh, xếp hạng / lý do.
- SCR-82 tab Đánh giá & KQLCNT (gói chạy MS19 và gói tĩnh): cột Xếp hạng, giá sau hiệu chỉnh, sửa lỗi / hiệu chỉnh / giảm giá; cảnh báo vượt giá gói theo giá sau hiệu chỉnh; card Nhà thầu không đạt và lý do. Dữ liệu mẫu thêm sửa lỗi / giảm giá cho GT-2026-0045 và 2 gói đã có KQLCNT.
- e2e `t80-bcdg` 3 ca.

## 2026-11-19 — T80 L1: mua sắm trực tiếp và chỉ định thầu rút gọn theo QC-12869 (D-132)

- MS19 quy trình con 7 tách theo hình thức: chỉ định thầu thông thường giữ 7.1–7.4 (HSYC → HSĐX); **chỉ định thầu rút gọn** 7.5 Gửi thư mời thương thảo kèm dự thảo hợp đồng → 7.4 (Điều 16 khoản 5); **mua sắm trực tiếp** 7.6 Kiểm tra điều kiện → 7.5 → 7.4, cổng G7 thương thảo không thành → mời nhà thầu xếp hạng tiếp theo của gói tham chiếu (Điều 15 khoản 2–4).
- 7.6: chọn Gói thầu tham chiếu (gói có KQLCNT trong ĐTMS + gói 2025 chuyển đổi `D.lcPriorPkgs`), bảng so sánh khối lượng / đơn giá; bộ xử lý hành động tính 4 điều kiện, không đạt thì không chuyển bước.
- SCR-82: card Gói thầu tham chiếu + kết quả kiểm tra (tab Phương án LCNT), tab Hồ sơ mời hiện Thư mời thương thảo và dự thảo hợp đồng; trình tự MSTT / CĐT RG sửa theo quy chế. Văn bản mới LC-TM.
- Dữ liệu: GT-2026-0048 đổi sang mua sắm trực tiếp (gói tham chiếu GT-2025-0207), luồng mẫu dừng ở 7.6; GT-2026-0031 luồng mẫu dừng ở 7.5.
- Đề xuất **DX-19** (BPMN-MS19 chưa có nhánh) — số bước 7.5 / 7.6 GIẢ LẬP, sửa P-235. e2e `t80-mstt` 2 ca; `t67-du-lieu-mau` cập nhật mẫu.
