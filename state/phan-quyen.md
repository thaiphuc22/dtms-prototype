# State — Người dùng tập trung — Phân quyền (`phan-quyen`)

> State riêng của phân hệ, BA của phân hệ giữ. Cập nhật **Now** cuối mỗi pha (PLAN → BUILD → VERIFY) để phiên sau tiếp được.
> Hook đầu phiên chèn mục Now khi bạn ở nhánh `phan-quyen/<việc>`. Giữ ngắn: việc xong thì gom một dòng vào "Đã xong".

**Chủ phân hệ:** người tích hợp (`thaiphuc22`)
**Tiền tố số mới:** điểm treo `P-PQ-01`…, đề xuất `DX-PQ-01`…, quyết định chờ chốt `Q-PQ-01`…, màn mới `SCR-PQ-01`…
**Căn cứ:** SRS Phân quyền hệ thống V0.3 (`docs/SRS/43-srs-phan-quyen` ở workspace gốc), mockup khách 26/11/2026. Câu hỏi mở của SRS (1–20) ghi ở (i) từng màn.

## Now

2026-11-30 — `phan-quyen/prototype`: dựng 6 màn SCR-PQ-01…06 theo SRS V0.3; sửa theo comment Trang Đặng #259–#267 (bỏ Thao tác được phép khỏi phạm vi dữ liệu, Độ mật, Loại hồ sơ, cột người dùng, xóa Local, đơn vị Local). VERIFY — chờ người tích hợp duyệt, commit, merge / deploy; SRS 43 cần cập nhật theo (BR-PQ-02-01, 02-07, thành phần 16, AC-0354-06/13, AC-0355-03/04, mức nhạy → độ mật).

## Việc đang làm

| Nhánh | Việc | Pha | PR |
|---|---|---|---|
| `phan-quyen/prototype` | Quản lý người dùng, Chỉnh sửa người dùng (nhóm quyền + phạm vi dữ liệu), Danh sách / Chỉnh sửa nhóm quyền | VERIFY | (chưa mở) |

## Màn

| Mã | Màn | Route | SRS |
|---|---|---|---|
| SCR-PQ-01 | Quản lý người dùng | `#/iam/nguoi-dung` | DTMS_CN_0352 |
| SCR-PQ-02 | Chỉnh sửa người dùng + hộp thoại Thêm / Sửa phạm vi dữ liệu | `#/iam/nguoi-dung/<id>` | DTMS_CN_0353…0356 |
| SCR-PQ-03 | Quản lý nhóm quyền + hộp thoại Thêm mới | `#/iam/nhom-quyen` | DTMS_CN_0357 |
| SCR-PQ-04 | Chỉnh sửa nhóm quyền + hộp thoại Gán người dùng | `#/iam/nhom-quyen/<mã>` | DTMS_CN_0358, 0359 |
| SCR-PQ-05 | Danh sách vai trò + panel chi tiết (Xóa, Chỉnh sửa) | `#/iam/vai-tro` | mục 1.2 — màn hiện hành, dùng lại |
| SCR-PQ-06 | Thêm mới / Chỉnh sửa vai trò | `#/iam/vai-tro/them-moi`, `/<mã>` | mục 1.2 — màn hiện hành, dùng lại |

## Quyết định chờ người tích hợp chốt

- ❓ P-PQ-01: xóa vai trò đang thuộc nhóm quyền — source không chặn; prototype GIẢ LẬP chặn, báo tên nhóm. Cần chốt với khách / dev.

- ❓ Q-PQ-02 (#260, #262): bỏ Thao tác được phép trên dòng phạm vi → không còn cấu hình "đơn vị A được sửa, đơn vị B chỉ xem" cho cùng một người; người có vai trò Sửa sửa được mọi bản ghi thấy được (trong giới hạn luật nghiệp vụ). Cần khách xác nhận chấp nhận; nếu khách vẫn cần phân biệt thì phải đưa lại thao tác theo dòng.

- DTMS_CN_0360 (áp quyền ở các phân hệ) không có màn riêng — prototype chưa lọc danh sách ĐXMS / KĐT theo dòng phạm vi đã cấu hình.

## Đã xong

(chưa có)
