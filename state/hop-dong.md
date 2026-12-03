# State — Hợp đồng (MS22–MS24) (`hop-dong`)

> State riêng của phân hệ, BA của phân hệ giữ. Cập nhật **Now** cuối mỗi pha (PLAN → BUILD → VERIFY) để phiên sau tiếp được.
> Hook đầu phiên chèn mục Now khi bạn ở nhánh `hop-dong/<việc>`. Giữ ngắn: việc xong thì gom một dòng vào "Đã xong".

**Chủ phân hệ:** (chưa giao — người tích hợp giữ)
**Tiền tố số mới:** điểm treo `P-HD-01`…, đề xuất `DX-HD-01`…, quyết định chờ chốt `Q-HD-01`…, màn mới `SCR-HD-01`…

## Now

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

## Đã xong

