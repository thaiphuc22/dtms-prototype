# State — Quản trị (quy trình, ma trận, eForm, DMDC, thông báo, trình ký) (`quan-tri`)

> State riêng của phân hệ, BA của phân hệ giữ. Cập nhật **Now** cuối mỗi pha (PLAN → BUILD → VERIFY) để phiên sau tiếp được.
> Hook đầu phiên chèn mục Now khi bạn ở nhánh `quan-tri/<việc>`. Giữ ngắn: việc xong thì gom một dòng vào "Đã xong".

**Chủ phân hệ:** (chưa giao — người tích hợp giữ)
**Tiền tố số mới:** điểm treo `P-QT-01`…, đề xuất `DX-QT-01`…, quyết định chờ chốt `Q-QT-01`…, màn mới `SCR-QT-01`…

## Now

**2026-12-08 — Quản trị quy trình dùng chung (nhánh `quan-tri/quy-trinh-dung-chung`, worktree `prototype/_wt-qt-chung`):** khung `qt`, SCR-QT-01…04, bộ chọn quy trình hai tầng (tầng 1 ở service chung, tầng 2 cổng / DMN trong BPMN); P-QT-03…09. Chờ người tích hợp duyệt push + PR.

**2026-12-01 — Mẫu thông báo một mẫu Đang hoạt động (nhánh `quan-tri/mau-mot-active`, worktree `prototype/_wt-thong-bao`):** Phân hệ → Kênh → Sự kiện; mỗi Kênh + Sự kiện một mẫu Đang hoạt động (tạo thêm → Dừng hoạt động, kích hoạt lại bị chặn); chuông chọn mẫu theo bộ, không theo mã. npm test 690 xanh. SRS 49 V0.5.

**2026-12-01 — Thông báo dùng chung toàn VHT (nhánh `quan-tri/thong-bao-dung-chung`, worktree `prototype/_wt-thong-bao`):** SCR-88 / 89 mẫu theo (phân hệ, sự kiện, kênh), chuông hộp thư theo `vht-notification-bell`; P-QT-01, P-QT-02. Chờ `npm test` toàn bộ, rồi commit + PR. Cần BA cập nhật SRS Mẫu thông báo (DTMS_CN_0098, 0099) theo ô Phân hệ / Sự kiện.

**2026-11-19 — T80 L7 xong (nhánh `quan-tri/t80-ncc`, PR #2):** SCR-31 Nhà cung cấp thêm liên danh (Điều 24 khoản 4) và người đại diện, chức vụ, đăng ký kinh doanh, ngày thành lập, tài khoản ngân hàng, fax (HT-THAU-VID §5). Chờ người tích hợp review / merge.

## Việc đang làm

| Nhánh | Việc | Pha | PR |
|---|---|---|---|
| `quan-tri/t80-ncc` | T80 L7 — SCR-31 Nhà cung cấp: liên danh, người đại diện, trường hệ thống cũ | PR #2 chờ review | #2 |

## Quyết định chờ người tích hợp chốt

<!-- Q-QT-01 — câu hỏi; phương án; đề xuất. Người tích hợp duyệt → thành D-xxx trong STATE.md của cds-vht, ghi mã D ở đây. -->

## Đã xong

