/* Dữ liệu MỚI của phân hệ Quản trị (quy trình, ma trận, eForm, DMDC, thông báo, trình ký) (`quan-tri`) — T77 S3 (D-129). BA của phân hệ sửa tệp này, không thêm vào js/data.js.
   Nạp ngay sau data.js / sx-data.js (index.html), trước flow.js và các màn: đọc / bổ sung window.D được.
   Mẫu:
     D.menu.find((g) => g.label === "<nhóm menu>").children.push({ label: "<mục mới>", path: "<route>" });
     D.openPoints["P-QT-01"] = { scr: "SCR-…", q: "<câu hỏi>", def: "GIẢ LẬP …" };
   Màn mới đăng ký route ở tệp màn của phân hệ: (window.AppRoutes = window.AppRoutes || []).push({ match, active, render }) — xem js/app.js. */
(function () {
  const D = window.D; // eslint-disable-line no-unused-vars
  /* 01/12/2026 — service thông báo dùng chung toàn VHT (thiết kế docs/thong-bao/thiet-ke-service-thong-bao.md của cds-vht, câu Q-3, Q-6). */
  Object.assign(D.openPoints, {
    'P-QT-01': { q: 'Chuông thông báo ở mỗi ứng dụng (ĐTMS, Sản xuất, KHCN, Quản lý nhân công) hiện thông báo của mọi phân hệ hay chỉ của phân hệ đang mở', src: 'Thiết kế service thông báo dùng chung, câu Q-3; vht-notification-bell (core-fe) hiện không lọc appCode',
      def: 'GIẢ LẬP — hiện thông báo của mọi phân hệ trong một danh sách như vht-notification-bell hiện có; bấm thông báo của phân hệ khác thì mở ứng dụng đó (ctaLink). Prototype sinh thông báo giao việc / nhắc hạn từ việc đang chờ của phân hệ đang mở theo mẫu In-app, thông báo phân hệ khác là dữ liệu mẫu đã đọc; số trên chuông giữ bằng số việc chờ (thật: số chưa đọc của hộp thư)', scr: 'Chuông (topbar), SCR-88' },
    'P-QT-02': { q: 'Ai quản trị mẫu thông báo của phân hệ nào: một Quản trị hệ thống chung cho toàn VHT hay quản trị riêng từng phân hệ', src: 'Thiết kế service thông báo dùng chung, câu Q-6; quyền MTB00–MTB05 của repo-khcn-bpmn-fe',
      def: 'GIẢ LẬP — Quản trị hệ thống thấy và sửa mẫu của mọi phân hệ (cột, bộ lọc Phân hệ); người dùng khác chỉ phân hệ đang mở (Sản xuất trong phân hệ Sản xuất, ĐTMS ở các màn còn lại). Thật: quyền MTB00–MTB05 + phạm vi phân hệ gán cho người dùng, BE lọc app_code', scr: 'SCR-88, SCR-89' },
  });
})();
