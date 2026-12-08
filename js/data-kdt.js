/* Dữ liệu MỚI của phân hệ Khoản đầu tư (MS13, MS14) (`kdt`) — T77 S3 (D-129). BA của phân hệ sửa tệp này, không thêm vào js/data.js.
   Nạp ngay sau data.js / sx-data.js (index.html), trước flow.js và các màn: đọc / bổ sung window.D được.
   Mẫu:
     D.menu.find((g) => g.label === "<nhóm menu>").children.push({ label: "<mục mới>", path: "<route>" });
     D.openPoints["P-KDT-01"] = { scr: "SCR-…", q: "<câu hỏi>", def: "GIẢ LẬP …" };
   Màn mới đăng ký route ở tệp màn của phân hệ: (window.AppRoutes = window.AppRoutes || []).push({ match, active, render }) — xem js/app.js. */
(function () {
  const D = window.D;

  /* T113 (D-174, YC-DC-KDT): hồ sơ điều chỉnh mẫu — hồ sơ mới cùng loại, adj = { of: hồ sơ gốc, no: lần, reason, before, diff } (plan T113 §4.1).
     KĐT-2026-0023: chủ trương đã điều chỉnh xong (gốc HS-2026-0023 Đã được điều chỉnh). KĐT-2026-0012: phê duyệt đang điều chỉnh (gốc HS-2026-0012-2
     Đang được điều chỉnh; có KHLCNT-2026-0013, 3 gói thầu đang lựa chọn nhà thầu). KĐT-2026-0021 (chủ trương Dừng xử lý) điều chỉnh được;
     KĐT-2026-0039 (phê duyệt đang xử lý) không điều chỉnh được chủ trương. */
  D.kdtCases.unshift(
    { code: 'HS-2026-0150', kdt: 'KĐT-2026-0023', kind: 'CT', scope: 'CT', flow: 'MS13', branch: '2GD', stage: 'CT_OK', st: 'done', est: 58.9, total: 58.9, created: '12/10/2026', updated: '27/11/2026', creator: 'Nguyễn Văn Minh',
      title: 'Đầu tư hệ thống đo kiểm thiết bị 5G mmWave (điều chỉnh)', docs: [['BM-01', '27/11/2026']],
      adj: { of: 'HS-2026-0023', no: 1, reason: 'Bổ sung bộ thu phát dải 39 GHz theo yêu cầu đo kiểm của nhà mạng; tổng mức vốn tăng do tỷ giá nhập khẩu thiết bị đo.',
        diff: [['Tổng mức vốn dự kiến (VNĐ)', '52.600.000.000', '58.900.000.000'], ['Thời gian thực hiện', '01/2027 – 10/2027', '01/2027 – 12/2027'], ['Bóc tách hạng mục', '4 dòng · 52.600.000.000 VNĐ', '5 dòng · 58.900.000.000 VNĐ']] } });

  /* T113 B1b (D-175 KĐT mỏng, Q11): KĐT mẫu chưa có hồ sơ — KĐT-2026-0040 thành KĐT của một hồ sơ chủ trương Bản nháp (việc bước 01 chưa Gửi), nên chưa hiện
     ở Danh sách KĐT (KĐT sinh khi Gửi). KĐT-2026-0033 giữ không hồ sơ: là điểm bắt đầu nhánh phụ "vượt ngưỡng MS13 → MS14" của Công cụ demo (hồ sơ tạo khi chạy). */
  D.kdtCases.push({ code: 'HS-2026-0040', kdt: 'KĐT-2026-0040', kind: 'CT', scope: 'CT', flow: null, stage: 'LAP', st: 'processing', task: 1, created: '02/10/2026', updated: '02/10/2026',
    creator: 'Phan Văn Lộc', title: 'Đầu tư trung tâm dữ liệu sản xuất thông minh' });

  /* Điểm treo của phân hệ (nút (i) của màn, trang #/cho-chot). */
  D.openPoints['P-KDT-01'] = { scr: 'SCR-KDT-01, SCR-KDT-02', q: 'Khi nào trường của KĐT (mục tiêu, thời gian, bóc tách, tổng mức vốn) nhận giá trị của hồ sơ điều chỉnh?',
    def: 'GIẢ LẬP: prototype ghi trường KĐT ngay khi Lưu / Gửi hồ sơ điều chỉnh (như Tạo mới). Thật (plan T113 §4.1): KĐT giữ giá trị hiện hành tới khi hồ sơ điều chỉnh Hoàn thành.' };
})();
