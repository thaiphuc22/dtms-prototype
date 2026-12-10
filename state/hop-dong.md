# State — Hợp đồng (MS22–MS24) (`hop-dong`)

> State riêng của phân hệ, BA của phân hệ giữ. Cập nhật **Now** cuối mỗi pha (PLAN → BUILD → VERIFY) để phiên sau tiếp được.
> Hook đầu phiên chèn mục Now khi bạn ở nhánh `hop-dong/<việc>`. Giữ ngắn: việc xong thì gom một dòng vào "Đã xong".

**Chủ phân hệ:** (chưa giao — người tích hợp giữ)
**Tiền tố số mới:** điểm treo `P-HD-01`…, đề xuất `DX-HD-01`…, quyết định chờ chốt `Q-HD-01`…, màn mới `SCR-HD-01`…

## Now

2026-12-10 — `hop-dong/comment-1012` (người tích hợp): 10 comment Nhi 04/12 còn mở #513–#522 (SCR-87 tên cột; Chi tiết hợp đồng: Tài liệu bỏ Xuất Excel, Thanh lý — Thông tin thanh lý theo hợp đồng, Tạo yêu cầu thanh lý, Trạng thái hồ sơ). P-HD-17 mới. VERIFY — npm test, PR / merge / deploy, trả lời + đóng comment.
2026-12-04 — `hop-dong/comment-0412b` (người tích hợp): 16 comment Nhi 04/12 #496–#511 (SCR-84, 85, 86, 87) theo người dùng "làm như Nhi comment" + quy tắc song song bàn giao / nghiệm thu / thanh toán, thanh lý khi tất cả xong. Q-HD-02 mới. VERIFY — npm test, PR / merge / deploy, rồi trả lời + đóng 16 comment trên kho chung.
2026-12-04 — `hop-dong/comment-0412` (người tích hợp): 12 comment Nhi còn mở trên kho chung (#421, #424, #473–#478, #480, #481 SCR-86; #483 đơn hàng cũ = HĐ PO; #484 ẩn Mẫu hợp đồng áp dụng — người dùng duyệt 04/12). P-HD-14, 15, 16 mới. VERIFY — chờ npm test, PR / merge / deploy, rồi trả lời + đóng 12 comment trên kho chung.
2026-12-03 — `hop-dong/mau-theo-hsmt` (người tích hợp, T109 B0c): mẫu hợp đồng theo HSMT khi tạo từ gói thầu (D-169); tờ trình giữ bộ ba. VERIFY — npm test 751 xanh, chờ PR / merge.
2026-12-03 — `hop-dong/c20-l6-0312` (người tích hợp, T108 L6): sổ điểm treo P-81, P-147 + (i) MS23 / MS23.02 / MS24; HĐ PO lấy lĩnh vực theo khung; đơn hàng ĐH-… chỉ xem. SCR-87 làm ở nhánh `hop-dong/scr87-hd-khung` (chồng trên L6): 5 TTK-… thành HĐ Khung, đơn hàng cũ chỉ xem ở tab Danh sách HĐ PO, đổi tên "HĐ khung & HĐ PO". VERIFY — chờ merge L6 rồi PR này.
2026-12-03 — `hop-dong/c20-l4-0312` (người tích hợp, T108 L4 + L5; từ main sau PR #28): **L4** nhắc giao hàng email + cc + lịch sử (P-136), người nhận thông báo theo lĩnh vực (P-138), hạn bổ sung 7 ngày lịch (P-122). **L5** MS22 bước 3 Căn cứ hợp đồng, Phụ lục 1 Số lô + thuế theo dòng, Phụ lục 5; danh mục mẫu 33 dòng (11.x chưa có tệp). VERIFY — chờ người tích hợp merge / deploy. Còn L6 (sổ điểm treo P-144/147/155/160/161 trong data.js, ảnh SRS).
2026-12-03 — `hop-dong/c20-0312` (người tích hợp, T108): **L1 xong** — MS24 Đơn vị đề xuất lập hồ sơ thanh toán, nhắc đến đợt (CONTRACT_PAYMENT_DUE), đợt cuối chờ biên bản thanh lý, comment #479, #450; P-HD-13. **L2 xong** — trường Yêu cầu biên bản thanh lý của hợp đồng quyết định cổng G3 MS23.03 (bước 6 chỉ chọn ký chung / riêng), P-160, P-155 theo C20 a, b. Tiếp L4–L6 (L3 ở nhánh `hop-dong/c20-l3-0312`); PR một lần cuối. Worktree `prototype/dtms-c20` (tách từ `hop-dong/tai-lieu-0312`, nhánh `hop-dong/tao-moi-0312` chưa merge).
2026-12-03 — `hop-dong/c20-l3-0312` (người tích hợp, T108 L3 song song L2; tách từ L1 đã rebase lên tao-moi `8c47824`): MS23.01 chỉ sau ký (chú thích tab Văn bản phát sinh), P-161 căn cứ BA 03/12, nút **Sửa thông tin** + Lịch sử tác động. Gộp với L2: xung đột nhẹ ở changelog / state.
2026-12-03 — `hop-dong/tao-moi-0312` (người tích hợp): luồng Thêm mới hợp đồng theo bộ Hợp đồng 03/12 (HD-NOTE, BM-HD-DS, BM-HD-2026-2) và comment #460, #482, #185, #306, #297.
BUILD: (1) gói thầu chia nhiều hợp đồng, Giá trị HĐ phân bổ sửa được ≤ Giá trị thầu phân bổ; (2) Loại HĐ: HĐ Khung sinh thỏa thuận khung, HĐ PO chọn HĐ khung, chặn vượt giá trị khung;
(3) Điều kiện thanh toán + mẫu hợp đồng tự chọn theo Loại HĐ × Hàng hóa × Điều kiện thanh toán; (4) Lưu xong MS22 chờ khởi tạo (GIẢ LẬP, giữ D-48); (5) nhãn trạng thái 7 trạng thái hệ thống cũ; bỏ lọc Gói thầu/Tờ trình.
Q-HD-01 — đã chốt (người dùng 03/12): HĐ Khung chạy Thương thảo, Ký, Thanh lý, không chạy thực hiện; HĐ PO chạy thực hiện, không chạy Thương thảo, Ký, Thanh lý; khung ↔ PO kế thừa / phản ánh dữ liệu. Khung sau ký = Đôn đốc giao hàng; PO Lưu → Đôn đốc giao hàng; SCR-87 giữ menu, mở Chi tiết hợp đồng.
VERIFY xong: npm test xanh (e2e 738, unit 132), bấm thử 4 màn. Chờ người tích hợp merge / deploy / trả lời comment #185, #306, #297, #358, #367, #407, #460, #482. Còn: 14 comment Chi tiết hợp đồng.

2026-12-03 — `hop-dong/comment-0312` (người tích hợp): sửa 18 comment Nhi 03/12 #388–#419 (SCR-85 Hàng hóa dropdown, chọn từng gói + Thêm mới, bảng Hạng mục; SCR-86 Giá trị, Hạng mục, tab Hàng hóa theo lô, Lô hàng phạt, Thương thảo & ký kết chỉ còn dự thảo đã gửi + bản ký cuối). VERIFY — chờ merge / deploy / trả lời comment.

2026-12-02 — `hop-dong/comment-0212` (người tích hợp): sửa 37 comment Nhi 02/12 #343–#386 (SCR-85 nhiều gói thầu, bảng Hạng mục, trường mới; SCR-86 tab, Thông tin chung, Giá trị, Lô hàng theo HĐ). VERIFY — chờ BA trả lời P-HD-08, P-HD-09; chờ merge / deploy.

2026-12-02 — `hop-dong/comment-1202` (người tích hợp): sửa comment Nhi 01/12 #304–#329 (SCR-84 cột / lọc, SCR-85 Khoản mục chi phí, Thành phần tham gia, file đính kèm) + ChauNNM1 #331 (popup Cập nhật gói thầu ngang); P-HD-07 (Ký MSC / Đặc biệt). VERIFY — chờ người tích hợp merge / deploy / trả lời comment. #306 ("bỏ" ô Gói thầu / ĐXMS, trùng chỗ #305 "sửa thành Gói thầu/Tờ trình") làm theo #305, hỏi lại.

2026-11-28 — `hop-dong/review-28-11` (người tích hợp): sửa 20 comment Nhi 28/11 (#183–#202) + cả phân hệ theo VNĐ; VERIFY — chờ merge / deploy.

T80 L3 phần hợp đồng BUILD xong (2026-11-19, người tích hợp) — nhánh `hop-dong/t80-chuyen-giao` tách từ `hop-dong/t79-ht-cu` (PR #4, chưa merge — PR này chồng lên #4): SCR-85 sao chép thông tin chuyển giao MS19 bước 22, SCR-86 người đại diện bên bán, MS22 bước 4 gợi ý đại diện. T79 (PR #4) chờ merge.

## Việc đang làm

| Nhánh | Việc | Pha | PR |
|---|---|---|---|

## Quyết định chờ người tích hợp chốt

<!-- Q-HD-01 — câu hỏi; phương án; đề xuất. Người tích hợp duyệt → thành D-xxx trong STATE.md của cds-vht, ghi mã D ở đây. -->

- **Q-HD-02** (04/12) — Điều kiện thanh lý: người dùng 04/12 "thanh lý khi tất cả các đợt bàn giao, nghiệm thu, thanh toán đã hoàn tất"; P-160 / BM-HD-2026 cho đợt thanh toán cuối trả **sau** biên bản thanh lý. Phương án: (a) bắt buộc thanh toán đủ mọi đợt — đang làm trên prototype; (b) trừ đợt có điều kiện "sau biên bản thanh lý". Đề xuất (b) nếu VHT còn dùng mẫu có đợt cuối sau thanh lý.

## Đã xong

