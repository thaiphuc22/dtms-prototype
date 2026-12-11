# State — Thầu (MS18, MS19) (`thau`)

> State riêng của phân hệ, BA của phân hệ giữ. Cập nhật **Now** cuối mỗi pha (PLAN → BUILD → VERIFY) để phiên sau tiếp được.
> Hook đầu phiên chèn mục Now khi bạn ở nhánh `thau/<việc>`. Giữ ngắn: việc xong thì gom một dòng vào "Đã xong".

**Chủ phân hệ:** (chưa giao — người tích hợp giữ)
**Tiền tố số mới:** điểm treo `P-THAU-01`…, đề xuất `DX-THAU-01`…, quyết định chờ chốt `Q-THAU-01`…, màn mới `SCR-THAU-01`…

## Now

**2026-12-10 — Kho comment 10/12 ChauNNM1 (nhánh `thau/comment-1012b`, BA lxhuy193, VERIFY):** phần không cần làm rõ #610–#613, #615–#624, #628, #631, #632 + phần BA chốt 10/12: #626 (Gói thầu & Hạng mục ở Thêm mới, Tách / Gộp, bỏ bước 3 trên Việc của tôi — DX-THAU-02), #630 (gói sinh khi KHLCNT Hoàn thành, Chưa khởi tạo, nút Khởi tạo TC LCNT), #614 (cây đơn vị, không mặc định), #625, #627 (text), #629 (trình ký Phiếu trình + tệp đã ký ở bước 14 — DX-THAU-03), #609 (catalog.js, ngoài phân hệ); đồng nhất nhãn kế thừa KHLCNT → gói → MS18 / MS19. #232, #452, #454 kiểm lại đã xử lý → đã chuyển Đã xử lý trên kho comment. PR #51 (11/12), chờ người tích hợp merge + deploy. #609–#632 đã trả lời + chuyển Đã xử lý trên kho comment (11/12, ghi chú lên bản xem sau deploy); #458, #462–#464 cũng đã đóng. GIẢ LẬP: KĐT / ĐXMS không có bộ hạng mục riêng dùng bộ mẫu chung (tổng gói có thể lệch giá trị được duyệt).

**2026-12-10 — Kho comment 09/12 #591 (nhánh `thau/comment-1012`, người tích hợp, VERIFY):** bỏ Trạng thái phê duyệt hồ sơ nguồn ở Thêm mới / Chi tiết KHLCNT. Chờ PR / merge / deploy, trả lời + đóng comment.

**2026-12-03 — Kho comment 03/12 chiều #452–#472 (nhánh `thau/comment-0312b`, người tích hợp, VERIFY):** Việc của tôi (Mã / Tên hồ sơ, cột Người xử lý, thông tin hồ sơ đầy đủ ở màn xử lý), dải bước căn giữa bước hiện tại; MS18 bước 3 dạng khối gói thầu – hạng mục (#454), form KHLCNT (#455, #456, #458), tab TTr KHLCNT dựng lại đủ khối + Ghi lại (#452, đảo #442–#451), Phiếu trình GQCV (#453), Thông tin chung gộp (#470); MS19 bảng hạng mục ở bước 1 (#459), tách Phê duyệt HSMT (#472, DX-THAU-01, P-THAU-07). Chờ BA: Q-THAU-06 (cập nhật), Q-THAU-07, Q-THAU-08.

**2026-12-03 — Tab Tiến trình như ĐXMS + kho comment 03/12 (nhánh `thau/comment-0312`, người tích hợp, VERIFY):** Tiến trình KHLCNT = Quy trình (vht-steps) + Lịch sử xử lý như Chi tiết ĐXMS; hienvd #427–#435, ChauNNM1 #434, #436–#451. `npm test` xanh (1 ca review-nhi-0611b chập chờn khi tải nặng, chạy lại xanh). Cần BA xác nhận: #428 giá trị gồm thuế = đơn giá + 10% (không nhân SL) — tổng cột khác giá gói khi SL > 1.

**2026-12-03 — Hạng mục gói thầu từ ĐXMS / KĐT ở MS18 bước 3 (nhánh `thau/hang-muc-tu-nguon`, người tích hợp, VERIFY):** theo BA trả lời P-THAU-06 — eForm bước 3 điền sẵn hạng mục nguồn, bỏ bớt, chọn gói; xong bước 3 thì Phạm vi gói thầu và Danh mục mua sắm và phân bổ hạng mục đọc biến `khHangMuc`. Chờ BA: Q-THAU-06.

**2026-12-03 — Chi tiết KHLCNT 12 tab theo prototype Excel của BA (nhánh `thau/khlcnt-12-tab`, người tích hợp, VERIFY):** thêm 4 tab Căn cứ & Hạng mục, Tài liệu & Văn bản, Thành phần tham gia, Tiến trình; khối I Thông tin chung; ý kiến BM02 Tập đoàn; form thêm Người soạn thảo, Mật, Loại dự án nguồn, Đấu thầu trước. P-THAU-06 giả lập. Chờ BA trả lời Q-THAU-03…05.

**2026-12-02 — Luồng Thầu theo 2 tệp prototype BA + BA trả lời (nhánh `thau/proto-ba-0212`, người tích hợp, VERIFY):** MS18 9 → kiểm tra lại, > 2 lần Không đạt → 9.1 họp (DX-31, P-THAU-05); MS19 7.7 / 7.8 Mẫu 06A (DX-29), 6.1 thương thảo CGTT (DX-30); ký cứng từ chối. `npm test` xanh (chạy lại các ca chập chờn). Chờ BA: L9 (MSTT riêng hay biến thể CĐT rút gọn), bộ đếm sau họp có đặt lại không.

**2026-12-01 — Kho comment 30/11 (nhánh `thau/comment-1130`, người tích hợp, VERIFY):** 43 comment Thầu + 2 Hợp đồng (xem `changelog/thau.md`). `npm test` xanh. Chờ BA: bộ tab đấu thầu hạn chế, tab A-HSMT của mua sắm trực tiếp, trường chi tiết từng tab theo tệp Convert.

**2026-11-28 — Review hienvd #121, #122 (nhánh `thau/review-121-122`, VERIFY):** KHLCNT chọn nhiều đối tượng nguồn; tab Checklist KHLCNT thêm Checklist từng gói thầu, Mốc văn bản bổ sung mốc theo HT-THAU-VID §3.2. `npm test` xanh (trừ ca Gói thầu chập chờn). Chờ người tích hợp merge + deploy.


**2026-11-19 — T80 người đại diện nhà thầu vào biên bản thương thảo (nhánh `thau/t80-dai-dien`, chưa PR):** eForm 3.6 / 7.4 hiện Người đại diện, Chức vụ của nhà thầu đang chọn (đọc danh mục SCR-31, lọc FEEL `nccRep[item.ma = lcNhaThau]`), cảnh báo khi danh mục chưa khai báo; ghi `lcDaiDienNt`, `lcChucVuNt`; LC-BBTT in dòng Đại diện nhà thầu; bước 22 gợi ý Đầu mối nhà thầu = người đại diện. e2e `t80-trao-hd` mở rộng. Tiếp: L3 phần hợp đồng (phân hệ `hop-dong`) sau khi T79 merge.

## Việc đang làm

| Nhánh | Việc | Pha | PR |
|---|---|---|---|
| `thau/t80-dai-dien` | T80 — người đại diện / chức vụ nhà thầu vào biên bản thương thảo | BUILD xong, chưa PR | — |

## Quyết định chờ người tích hợp chốt

<!-- Q-THAU-01 — câu hỏi; phương án; đề xuất. Người tích hợp duyệt → thành D-xxx trong STATE.md của cds-vht, ghi mã D ở đây. -->

Lỗi trong tệp prototype Excel của BA (bản 03/12), hỏi lại BA, prototype không làm theo:

- **Q-THAU-03** — Tổng giá trị ĐXMS trong ví dụ của tệp chi tiết KHLCNT lệch 100 triệu đồng so với tổng các dòng. Prototype lấy giá trị được duyệt từ hồ sơ nguồn và tổng giá gói theo dữ liệu, không chép số trong tệp.
- **Q-THAU-04** — Ví dụ KHLCNT một gói thầu vẫn ghi "gói 02". Prototype đánh số gói theo danh sách gói thực có.
- **Q-THAU-06** — MS18 bước 3, hạng mục từ hồ sơ nguồn: có cho sửa SL (phân bổ một phần, phần còn lại sang KHLCNT khác) hoặc tách một hạng mục vào nhiều gói không? Đơn giá ĐXMS / KĐT là trước hay sau thuế? Prototype tạm (sau #454, 03/12): mỗi khối một gói – hạng mục, SL / đơn giá / thuế sửa được, một hạng mục có thể nằm ở nhiều khối; giá gói = tổng thành tiền sau thuế các khối cùng tên gói.
- **Q-THAU-07** — Tab TTr KHLCNT, Tên hội đồng đầu tư: nhập tay hay lấy từ danh mục? Prototype tạm điền sẵn theo cấp phê duyệt (Hội đồng Đầu tư Tập đoàn / Tổng Công ty), người lập sửa được.
- **Q-THAU-08** — #452 (03/12 chiều) yêu cầu tab TTr KHLCNT đủ các khối, ngược với #442–#451 (03/12 sáng: chỉ còn Thành viên Tổ thẩm định). Prototype theo comment mới nhất (#452); cần BA xác nhận.
- **Q-THAU-05** — Tệp luồng thao tác: luồng VHT sau bước 6a / 6b dẫn sang bước 5, nhưng bước 5 (giải trình, Phiếu trình) chỉ có ở luồng Tập đoàn. Prototype theo BPMN-MS18-TOBE: luồng VHT ký xong đi bước 7 (xác nhận công khai).

## Đã xong

- **2026-11-19 — T80 (PR #1, đã merge `bbbf9bc`):** bổ sung Thầu theo HT-THAU-VID, HT-THAU-CONV + QC-12869 — MSTT / CĐT rút gọn (Điều 15, 16.5; DX-19), BCĐG (Điều 32, 33), tình huống 01 HSDT (Điều 36.5; DX-20, P-THAU-01), Mốc văn bản (P-THAU-02), Tổ chuyên gia (P-THAU-03), HSMT ưu đãi / hiệu lực HSDT, gói mật, biên bản thương thảo dạng bảng, thư trao hợp đồng + thông tin chuyển giao (P-THAU-04). Chi tiết `changelog/thau.md`.

