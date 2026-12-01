# Nhật ký — Luồng / ĐXMS (MS01, MS02), YCBG (`luong-dxms`)

> Mỗi PR một mục, mới nhất trên cùng: `## YYYY-MM-DD — <việc> (#PR)` + 2–5 gạch đầu dòng (màn, thay đổi, nguồn, điểm treo mới).
> Lịch sử trước T77: [lich-su-chung.md](lich-su-chung.md).

## 2026-12-01 — Tab Thẩm định: cột Tài liệu thẩm định sau STT, Xem / Tải là nút icon

- Người dùng 01/12: cột **Phiếu BM-04** đổi tên **Tài liệu thẩm định**, đứng ngay sau STT; Xem / Tải đổi từ liên kết chữ sang nút icon như cột Thao tác (`vbtn icon ghost`; Xem = con mắt theo
  `pi-eye` của source, Tải = icon download). e2e `luong-tham-dinh` kiểm vị trí cột và hai nút.

## 2026-12-01 — Tab Thẩm định ở Chi tiết ĐXMS

- Chi tiết ĐXMS (`#/luong/<mã>/tham-dinh`, cả màn xử lý việc ĐXMS) thêm tab **Thẩm định**, sau Yêu cầu báo giá: lịch sử thẩm định CQCM theo lần
  (Lần thẩm định hồ sơ: 17 → 18; Lần kiểm tra lại hồ sơ hoàn chỉnh: 27 → 35–36), lần mới nhất mở, lần cũ thu gọn; lọc theo CQCM, Trạng thái xử lý.
- Cột: CQCM · Người thẩm định · Trạng thái xử lý · Kết luận (tách riêng) · Ngày thẩm định · Số ngày xử lý (quá hạn tô đỏ) · Phiếu BM-04 (Xem / Tải);
  bấm mũi tên ở CQCM xem nội dung chưa đạt, lý do chỉ huy trả lại. CQCM không được gửi lại ở lần sau vẫn có dòng "Không gửi lại", giữ kết quả lần trước.
- Ai thấy gì: TTMS / quản trị thấy hết; CQCM thấy đủ phần mình, CQCM khác chỉ trạng thái + kết luận khi đã ký (BR-DXMS-07-04); ĐVĐX thấy kết luận, phiếu
  khi BM-04 đã ký. Áp cho MS01 và MS02 điều chỉnh (cùng số bước). Chi tiết hồ sơ KĐT: chưa làm (người dùng 01/12).
- Mã: `js/tham-dinh.js` (`ThamDinh.tab`, dùng chung nguồn card thẩm định ở màn việc), `js/luong.js` (đăng ký tab, ghi chú (i)); e2e `e2e/luong-tham-dinh.spec.mjs`.
